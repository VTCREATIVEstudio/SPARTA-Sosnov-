import { createClient } from "@supabase/supabase-js";
import {
  appendFileSync,
  existsSync,
  mkdirSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve, sep } from "node:path";
import { createHash, randomBytes } from "node:crypto";
import { spawnSync } from "node:child_process";
import {
  buildRestoreList,
  buildAuthRestoreArgs,
  buildAuthDumpArgs,
  prepareRestoreTarget,
  restoreInDependencyOrder,
  missingLocalStatusFields,
  formatLocalServiceSummary,
  formatApiTransportFailure,
  formatHttpProbeResult,
  probeHttpFresh,
  createSupabaseFetchWithFreshAuth,
  T031_AUTH_READINESS_SAMPLE_OFFSETS_MS,
  T031_AUTH_READINESS_TIMEOUT_MS,
  runAfterHttpReadiness,
  stoppedNonDatabaseContainers,
  schemaObjectDifferences,
  normalizeSchemaDump,
  runApiCall,
} from "./t031-recovery-restore.mjs";

const RUNNER_TEMP = resolve(process.env.RUNNER_TEMP || tmpdir());
const RUN_ID = process.env.GITHUB_RUN_ID;
const RUN_ATTEMPT = process.env.GITHUB_RUN_ATTEMPT || "1";
const SOURCE_ID = "t031-syn-src-" + RUN_ID + "-" + RUN_ATTEMPT;
const RESTORE_ID = "t031-syn-restore-" + RUN_ID + "-" + RUN_ATTEMPT;
const TEST_ROLE = "t031_restore_reader";
const BUCKET = "t031-recovery-private";
const OBJECT = "fixture.bin";
const MIGRATION_VERSION = "20261109000000";
const MIGRATION_NAME = "t031_synthetic_recovery_probe";
const PROJECT_ROOT = process.cwd();
const WORK_ROOT = resolve(RUNNER_TEMP, "t031-recovery-" + RUN_ID + "-" + RUN_ATTEMPT);
const BACKUP_ROOT = join(WORK_ROOT, "backup");
const DIAGNOSTIC_ROOT = join(WORK_ROOT, "diagnostics");
const STORAGE_ROOT = join(BACKUP_ROOT, "storage");
const MANIFEST_NAME = "SHA256SUMS";

let activeStage = "preflight";
let lastFetchError;
let sourceProject;
let restoreProject;
let manifestDigest;
let backupRemoved = false;
let workspaceCreated = false;

function assert(condition, message) {
  if (!condition) throw new Error(message);
}

function redact(value) {
  return String(value)
    .replace(/\beyJ[A-Za-z0-9_-]{20,}\.[A-Za-z0-9_-]{20,}\.[A-Za-z0-9_-]{20,}\b/g, "[REDACTED_JWT]")
    .replace(/postgres(?:ql)?:\/\/[^\s"'<>]+/gi, "[REDACTED_DATABASE_URL]")
    .replace(/\bBearer\s+[^\s,;]+/gi, "Bearer [REDACTED]")
    .replace(
      /(service[_ -]?role|anon|[A-Z0-9_]*(?:api[_ -]?key|publishable[_ -]?key|jwt[_ -]?secret|secret|password|token))(\s*[:=]\s*)([^\s,;]+)/gi,
      "$1$2[REDACTED]",
    )
    .replace(/[\r\n]+/g, " ");
}

function summarizeFailure(value) {
  const lines = String(value)
    .split(/\r?\n/)
    .map((line) => redact(line).trim())
    .filter(Boolean);
  const relevant = lines.filter(
    (line) =>
      /\b(error|failed|failure|denied|refused|timeout|timed out|unauthorized|forbidden|unavailable|deadline exceeded|connection reset|could not|unable|rate limit|no such|cannot)\b/i.test(
        line,
      ) || /\bcommand was:|pg_restore: (?:from TOC entry|creating|processing)\b/i.test(line),
  );
  return (relevant.length ? relevant.slice(-8) : lines.slice(-3))
    .map((line) => line.slice(-500))
    .join(" | ")
    .slice(-1500);
}

function run(command, args, options = {}) {
  const result = spawnSync(command, args, {
    cwd: options.cwd || PROJECT_ROOT,
    env: options.env || process.env,
    encoding: "utf8",
    maxBuffer: 16 * 1024 * 1024,
    windowsHide: true,
    stdio: ["ignore", "pipe", "pipe"],
  });
  const label = options.label || command;
  if (result.error) throw new Error(label + " could not start");
  if (result.status !== 0) {
    const detail = summarizeFailure((result.stderr || "") + "\n" + (result.stdout || ""));
    throw new Error(label + " exited with code " + result.status + (detail ? ": " + detail : ""));
  }
  return result.stdout || "";
}

function docker(args, options = {}) {
  return run("docker", args, { ...options, label: options.label || "Docker " + args[0] });
}

function dockerExec(container, args, options = {}) {
  return docker(["exec", container, ...args], {
    ...options,
    label: options.label || "container command " + args[0],
  });
}

function createLoopbackNetwork(project) {
  docker(
    [
      "network",
      "create",
      "--driver",
      "bridge",
      "--opt",
      "com.docker.network.bridge.host_binding_ipv4=127.0.0.1",
      project.networkId,
    ],
    { label: "create loopback-bound Docker network for " + project.id },
  );
  project.networkCreated = true;
  const inspected = JSON.parse(docker(["network", "inspect", project.networkId]));
  assert(inspected.length === 1, "Docker network inspection did not return one network");
  assert(
    inspected[0].Driver === "bridge" &&
      inspected[0].Options?.["com.docker.network.bridge.host_binding_ipv4"] === "127.0.0.1",
    "Docker network is not configured with an IPv4 loopback host binding",
  );
}

function cli(project, args, label) {
  return run("supabase", [...args, "--network-id", project.networkId], {
    cwd: project.dir,
    env: project.cliEnv,
    label,
  });
}

function syntheticMigrationSql() {
  return [
    "create table public.t031_recovery_probe (",
    "  id uuid primary key default gen_random_uuid(),",
    "  owner_id uuid not null references auth.users(id) on delete cascade,",
    "  payload text not null",
    ");",
    "",
    "alter table public.t031_recovery_probe enable row level security;",
    "grant select on public.t031_recovery_probe to anon, authenticated;",
    "",
    "create policy t031_recovery_probe_owner_read",
    "  on public.t031_recovery_probe",
    "  for select",
    "  to authenticated",
    "  using ((select auth.uid()) = owner_id);",
    "",
    "create policy t031_recovery_storage_owner_insert",
    "  on storage.objects",
    "  for insert",
    "  to authenticated",
    "  with check (bucket_id = '" + BUCKET + "' and owner_id::text = (select auth.uid())::text);",
    "",
    "create policy t031_recovery_storage_owner_read",
    "  on storage.objects",
    "  for select",
    "  to authenticated",
    "  using (bucket_id = '" + BUCKET + "' and owner_id::text = (select auth.uid())::text);",
    "",
  ].join("\n");
}

function writeSyntheticMigration(project) {
  const migrationPath = join(
    project.dir,
    "supabase",
    "migrations",
    MIGRATION_VERSION + "_" + MIGRATION_NAME + ".sql",
  );
  writeFileSync(migrationPath, syntheticMigrationSql(), "utf8");
}

function writeProject(projectId, includeSyntheticMigration = true) {
  const dir = join(WORK_ROOT, projectId);
  const supabaseDir = join(dir, "supabase");
  const migrationsDir = join(supabaseDir, "migrations");
  mkdirSync(migrationsDir, { recursive: true });

  let config = readFileSync(join(PROJECT_ROOT, "supabase", "config.toml"), "utf8");
  config = config.replace(/^project_id\s*=.*$/m, 'project_id = "' + projectId + '"');
  const seedPattern = /(\[db\.seed\][\s\S]*?\nenabled\s*=\s*)true/;
  assert(
    seedPattern.test(config),
    "repository local config did not contain the expected seed guard",
  );
  config = config.replace(seedPattern, "$1false");
  assert(
    !/https:\/\/[a-z0-9-]+\.supabase\.co/i.test(config),
    "unexpected hosted Supabase URL in local config",
  );

  writeFileSync(join(supabaseDir, "config.toml"), config, "utf8");

  const cliEnv = { ...process.env };
  for (const key of [
    "SUPABASE_ACCESS_TOKEN",
    "SUPABASE_DB_PASSWORD",
    "SUPABASE_SERVICE_ROLE_KEY",
    "SUPABASE_SECRET_KEY",
    "SUPABASE_URL",
    "SUPABASE_PROJECT_ID",
    "DATABASE_URL",
  ])
    delete cliEnv[key];

  const project = {
    id: projectId,
    dir,
    cliEnv,
    networkId: projectId + "-net",
    networkCreated: false,
  };
  if (includeSyntheticMigration) writeSyntheticMigration(project);
  return project;
}

function getStatus(project) {
  const raw = cli(project, ["status", "-o", "json"], "Supabase status for " + project.id);
  const status = JSON.parse(raw);
  const missingFields = missingLocalStatusFields(status);
  let serviceSummary = "";
  if (missingFields.length) {
    serviceSummary = getLocalServiceSummary(project.id);
  }
  assert(
    missingFields.length === 0,
    "local Supabase status omitted required fields: " +
      missingFields.join(", ") +
      (serviceSummary ? "; container states: " + serviceSummary : ""),
  );
  const api = new URL(status.API_URL);
  assert(
    ["127.0.0.1", "::1", "localhost"].includes(api.hostname),
    "local API endpoint is not loopback",
  );
  const database = new URL(status.DB_URL);
  assert(
    ["127.0.0.1", "::1", "localhost"].includes(database.hostname),
    "local database endpoint is not loopback",
  );
  return {
    apiUrl: status.API_URL,
    dbUrl: status.DB_URL,
    serviceRoleKey: status.SERVICE_ROLE_KEY,
    anonKey: status.ANON_KEY,
  };
}

function getLocalServiceSummary(projectId) {
  const services = projectContainers(projectId).map((name) => {
    const container = inspectContainer(name);
    const state = container.State || {};
    return {
      service: name.match(/supabase_([^_]+)_/)?.[1] || "other",
      status: state.Status || "unknown",
      health: state.Health?.Status,
      exitCode: Number.isInteger(state.ExitCode) ? state.ExitCode : null,
    };
  });
  return formatLocalServiceSummary(services);
}

function startStoppedServices(projectId) {
  const database = databaseContainer(projectId);
  const containers = projectContainers(projectId).map((name) => ({
    name,
    status: inspectContainer(name).State?.Status || "unknown",
  }));
  const stopped = stoppedNonDatabaseContainers(containers, database);
  if (stopped.length) {
    docker(["start", ...stopped], {
      label: "restart stopped non-database services after PostgreSQL restore",
    });
  }
  return stopped.length;
}

async function waitForLocalStatus(project, timeoutMs = 30000) {
  const deadline = Date.now() + timeoutMs;
  let lastStatusError;
  while (Date.now() <= deadline) {
    try {
      return getStatus(project);
    } catch (error) {
      const message = String(error?.message || error);
      if (!message.startsWith("local Supabase status omitted required fields:")) throw error;
      lastStatusError = error;
      if (Date.now() >= deadline) break;
      await new Promise((resolveDelay) => setTimeout(resolveDelay, 1000));
    }
  }
  throw lastStatusError || new Error("local Supabase status did not become ready");
}

function projectContainers(projectId) {
  return docker(["ps", "-a", "--format", "{{.Names}}"])
    .split(/\r?\n/)
    .map((name) => name.trim())
    .filter((name) => name && name.includes(projectId));
}

function databaseContainer(projectId) {
  const name = projectContainers(projectId).find(
    (container) => container.includes("supabase_db_") && container.endsWith(projectId),
  );
  assert(name, "PostgreSQL container missing for " + projectId);
  return name;
}

function inspectContainer(name) {
  const parsed = JSON.parse(docker(["inspect", name]));
  assert(parsed.length === 1, "container inspection did not return one container");
  return parsed[0];
}

function collectTopology(projectId, expectedNetwork) {
  const names = projectContainers(projectId);
  assert(names.length > 0, "no Supabase containers found for " + projectId);
  const findService = (service) =>
    names.find((name) => name.includes("supabase_" + service + "_") && name.endsWith(projectId));
  const dbName = findService("db");
  const storageName = findService("storage");
  assert(dbName, "local PostgreSQL container missing for " + projectId);
  assert(storageName, "local Storage container missing for " + projectId);

  const bindings = [];
  const networks = new Set();
  const volumes = new Set();
  const serviceMounts = new Map();
  for (const container of names.map(inspectContainer)) {
    const name = container.Name.replace(/^\//, "");
    for (const network of Object.keys(container.NetworkSettings?.Networks || {}))
      networks.add(network);
    const mounted = (container.Mounts || [])
      .filter((mount) => mount.Type === "volume" && mount.Name)
      .map((mount) => mount.Name);
    if (mounted.length) serviceMounts.set(name, mounted);
    for (const volume of mounted) volumes.add(volume);
    for (const [port, entries] of Object.entries(container.NetworkSettings?.Ports || {})) {
      for (const entry of entries || []) {
        if (entry?.HostPort)
          bindings.push({
            container: name,
            port,
            hostIp: entry.HostIp || "(implicit wildcard)",
            hostPort: entry.HostPort,
          });
      }
    }
  }
  assert(
    networks.size === 1 && networks.has(expectedNetwork),
    "Supabase containers are not isolated on the expected Docker network for " + projectId,
  );
  const dbVolumes = serviceMounts.get(dbName) || [];
  const storageVolumes = serviceMounts.get(storageName) || [];
  assert(dbVolumes.length > 0, "PostgreSQL container has no named volume");
  assert(storageVolumes.length > 0, "Storage container has no named volume");
  const nonLoopback = bindings.filter(
    (b) =>
      !/^127\./.test(b.hostIp) &&
      b.hostIp !== "::1" &&
      !/^::ffff:127(?:\.\d{1,3}){3}$/i.test(b.hostIp),
  );
  if (nonLoopback.length) {
    const summary = nonLoopback
      .map((b) => b.container + ":" + b.hostPort + "->" + b.port + "=" + b.hostIp)
      .join(", ");
    throw new Error("published service ports are not loopback-only: " + summary);
  }
  assert(
    bindings.some((b) => b.hostPort === "54321"),
    "Supabase API has no observed published loopback endpoint",
  );
  console.log(
    "[T031] " +
      projectId +
      " networks=" +
      [...networks].sort().join(",") +
      " db-volumes=" +
      dbVolumes.join(",") +
      " storage-volumes=" +
      storageVolumes.join(","),
  );
  console.log(
    "[T031] " +
      projectId +
      " published-bindings=" +
      (bindings.length
        ? bindings.map((b) => b.hostPort + "->" + b.port + "@" + b.hostIp).join(",")
        : "none"),
  );
  return {
    id: projectId,
    containers: names.sort(),
    networks: [...networks].sort(),
    volumes: [...volumes].sort(),
    dbVolumes: [...dbVolumes].sort(),
    storageVolumes: [...storageVolumes].sort(),
  };
}

function query(project, sql) {
  return dockerExec(
    databaseContainer(project.id),
    ["psql", "-X", "-qAt", "-v", "ON_ERROR_STOP=1", "-U", "postgres", "-d", "postgres", "-c", sql],
    { label: "PostgreSQL query on " + project.id },
  ).trim();
}

function stopNonDatabaseContainers(projectId) {
  const dbName = databaseContainer(projectId);
  const services = projectContainers(projectId).filter((name) => name !== dbName);
  if (services.length)
    docker(["stop", ...services], { label: "stop target services before database restore" });
  return dbName;
}

function copyIntoContainer(container, localPath, remotePath, label) {
  docker(["cp", localPath, container + ":" + remotePath], { label });
}

function canonical(value) {
  if (Array.isArray(value)) return value.map(canonical);
  if (value && typeof value === "object") {
    return Object.fromEntries(
      Object.keys(value)
        .sort()
        .map((key) => [key, canonical(value[key])]),
    );
  }
  return value;
}

function hashFile(filePath) {
  return createHash("sha256").update(readFileSync(filePath)).digest("hex");
}

function inspectRoleStatements(allRolesSql, sourceRole) {
  const statements = allRolesSql.match(/[^;]*;/gs) || [];
  const relevant = statements.filter((statement) => {
    const normalized = statement.replaceAll('"', "");
    return (
      /\b(?:CREATE ROLE|ALTER ROLE|COMMENT ON ROLE)\s+t031_restore_reader\b/i.test(normalized) ||
      /\b(?:GRANT|REVOKE)\b[\s\S]*\bt031_restore_reader\b[\s\S]*;/i.test(normalized)
    );
  });
  const output = relevant.map((statement) => statement.trim()).join("\n") + "\n";
  assert(
    /\bCREATE ROLE\s+t031_restore_reader\b/i.test(output),
    "synthetic role absent from role backup",
  );
  assert(
    /\bALTER ROLE\s+t031_restore_reader\b/i.test(output),
    "synthetic role attributes absent from role backup",
  );
  assert(
    !/\bPASSWORD\b|\bIDENTIFIED BY\b/i.test(output),
    "role backup unexpectedly contains password material",
  );
  assert(
    /\bNOLOGIN\b/i.test(output) && sourceRole?.canLogin === false,
    "synthetic role backup does not describe the expected NOLOGIN role",
  );
  assert(
    sourceRole.superuser === false &&
      sourceRole.createRole === false &&
      sourceRole.createDb === false &&
      sourceRole.replication === false &&
      sourceRole.bypassRls === false &&
      sourceRole.inherit === true &&
      sourceRole.connectionLimit === -1 &&
      sourceRole.config === null,
    "synthetic source role attributes require unsupported restore privileges",
  );
  writeFileSync(join(BACKUP_ROOT, "roles.sql"), "CREATE ROLE " + TEST_ROLE + " NOLOGIN;\n", "utf8");
}

function storageMetadataSql() {
  return [
    "SELECT jsonb_build_object(",
    " 'bucket', (SELECT jsonb_build_object('id',id,'name',name,'public',public,",
    "   'file_size_limit',file_size_limit,'allowed_mime_types',allowed_mime_types)",
    "   FROM storage.buckets WHERE id='" + BUCKET + "'),",
    " 'object', (SELECT jsonb_build_object('bucket_id',o.bucket_id,'name',o.name,",
    "   'metadata',o.metadata,'owner_id',to_jsonb(o)->'owner_id',",
    "   'owner',to_jsonb(o)->'owner','user_metadata',to_jsonb(o)->'user_metadata')",
    "   FROM storage.objects o WHERE o.bucket_id='" + BUCKET + "' AND o.name='" + OBJECT + "')",
    ")::text;",
  ].join("\n");
}

function stableBucket(record) {
  return canonical({
    id: record.bucket.id,
    name: record.bucket.name,
    public: record.bucket.public,
    file_size_limit: record.bucket.file_size_limit,
    allowed_mime_types: record.bucket.allowed_mime_types,
  });
}

function stableObject(record) {
  const metadata = record.object.metadata || {};
  return canonical({
    bucket_id: record.object.bucket_id,
    name: record.object.name,
    owner_id: record.object.owner_id ?? record.object.owner ?? null,
    mimetype: metadata.mimetype || metadata.contentType || null,
    size: metadata.size === undefined ? null : Number(metadata.size),
    cacheControl: metadata.cacheControl || null,
    user_metadata: record.object.user_metadata ?? null,
  });
}

function eventTriggerSnapshot(project) {
  return JSON.parse(
    query(
      project,
      [
        "SELECT coalesce(jsonb_agg(jsonb_build_object(",
        " 'name',e.evtname,'event',e.evtevent,'enabled',e.evtenabled,",
        " 'owner',r.rolname,'function',e.evtfoid::regprocedure::text,'tags',e.evttags",
        ") ORDER BY e.evtname),'[]'::jsonb)::text",
        "FROM pg_event_trigger e JOIN pg_roles r ON r.oid=e.evtowner;",
      ].join("\n"),
    ),
  );
}

function snapshotSql(project) {
  const roleNames = [
    "anon",
    "authenticated",
    "authenticator",
    "postgres",
    "service_role",
    "supabase_admin",
    TEST_ROLE,
  ];
  const roleList = roleNames.map((name) => "'" + name + "'").join(",");
  const snapshot = {};
  snapshot.roles = JSON.parse(
    query(
      project,
      [
        "SELECT coalesce(jsonb_agg(jsonb_build_object(",
        " 'name',rolname,'superuser',rolsuper,'inherit',rolinherit,'createRole',rolcreaterole,",
        " 'createDb',rolcreatedb,'canLogin',rolcanlogin,'replication',rolreplication,",
        " 'bypassRls',rolbypassrls,'connectionLimit',rolconnlimit,'config',rolconfig",
        ") ORDER BY rolname),'[]'::jsonb)::text FROM pg_roles WHERE rolname IN (" + roleList + ");",
      ].join("\n"),
    ),
  );
  snapshot.grants = JSON.parse(
    query(
      project,
      [
        "SELECT coalesce(jsonb_agg(to_jsonb(g) ORDER BY g.table_schema,g.table_name,g.grantee,g.privilege_type),'[]'::jsonb)::text",
        "FROM information_schema.role_table_grants g WHERE g.table_schema IN ('public','storage')",
        "AND g.grantee IN (" + roleList + ");",
      ].join("\n"),
    ),
  );
  snapshot.defaultAcls = JSON.parse(
    query(
      project,
      [
        "SELECT coalesce(jsonb_agg(jsonb_build_object(",
        " 'owner',owner_role.rolname,'schema',n.nspname,'objectType',d.defaclobjtype,",
        " 'acl',d.defaclacl::text",
        " ) ORDER BY owner_role.rolname,n.nspname,d.defaclobjtype),'[]'::jsonb)::text",
        "FROM pg_default_acl d",
        "JOIN pg_roles owner_role ON owner_role.oid=d.defaclrole",
        "LEFT JOIN pg_namespace n ON n.oid=d.defaclnamespace;",
      ].join("\n"),
    ),
  );
  snapshot.policies = JSON.parse(
    query(
      project,
      [
        "SELECT coalesce(jsonb_agg(to_jsonb(p) ORDER BY p.schemaname,p.tablename,p.policyname),'[]'::jsonb)::text",
        "FROM pg_policies p WHERE p.schemaname IN ('public','storage');",
      ].join("\n"),
    ),
  );
  snapshot.eventTriggers = eventTriggerSnapshot(project);
  snapshot.migrations = JSON.parse(
    query(
      project,
      [
        "SELECT coalesce(jsonb_agg(to_jsonb(m) ORDER BY m.version),'[]'::jsonb)::text",
        "FROM supabase_migrations.schema_migrations m;",
      ].join("\n"),
    ),
  );
  snapshot.authMigrations = JSON.parse(
    query(
      project,
      [
        "SELECT coalesce(jsonb_agg(to_jsonb(m) ORDER BY m.version),'[]'::jsonb)::text",
        "FROM auth.schema_migrations m;",
      ].join("\n"),
    ),
  );
  snapshot.probeRows = Number(
    query(
      project,
      "SELECT count(*) FROM public.t031_recovery_probe WHERE payload='synthetic-only';",
    ),
  );
  return canonical(snapshot);
}

function schemaDigest(project, localName) {
  const dbName = databaseContainer(project.id);
  const remote = "/tmp/" + localName;
  dockerExec(
    dbName,
    ["pg_dump", "-U", "postgres", "-d", "postgres", "--schema-only", "--no-owner", "-f", remote],
    { label: "schema-only parity capture on " + project.id },
  );
  const localPath = join(DIAGNOSTIC_ROOT, localName);
  docker(["cp", dbName + ":" + remote, localPath], { label: "copy schema fingerprint" });
  const normalized = normalizeSchemaDump(readFileSync(localPath, "utf8"));
  writeFileSync(localPath, normalized, "utf8");
  return createHash("sha256").update(normalized).digest("hex");
}

function exportSyntheticRole(project, sourceRoles) {
  const roles = dockerExec(
    databaseContainer(project.id),
    ["pg_dumpall", "-U", "postgres", "--roles-only", "--no-role-passwords"],
    { label: "password-free synthetic role export" },
  );
  inspectRoleStatements(
    roles,
    sourceRoles.find((role) => role.name === TEST_ROLE),
  );
}

function writeRestoreList(restoreDb, sourceEventTriggers, targetEventTriggers) {
  const list = dockerExec(restoreDb, ["pg_restore", "--list", "/tmp/database.dump"], {
    label: "list synthetic PostgreSQL archive entries",
  });
  const restoreList = buildRestoreList(list, sourceEventTriggers, targetEventTriggers);
  writeFileSync(join(BACKUP_ROOT, "restore.list"), restoreList.text, "utf8");
  console.log(
    "[T031] PostgreSQL TOC selected=" +
      restoreList.selectedCount +
      " target-managed event triggers retained=" +
      restoreList.targetManagedTriggerCount +
      " platform baseline entries skipped=" +
      restoreList.platformBaselineCount,
  );
}

function writeManifest() {
  const files = [
    "auth.dump",
    "database.dump",
    "roles.sql",
    "restore.list",
    "storage-metadata.json",
    "storage/fixture.bin",
  ];
  const lines = files.map((name) => hashFile(join(BACKUP_ROOT, name)) + "  " + name);
  writeFileSync(join(BACKUP_ROOT, "SHA256SUMS"), lines.join("\n") + "\n", "utf8");
  manifestDigest = hashFile(join(BACKUP_ROOT, "SHA256SUMS"));
  for (const line of lines) {
    const [expected, name] = line.split(/\s{2}/);
    assert(
      hashFile(join(BACKUP_ROOT, name)) === expected,
      "backup manifest verification failed for " + name,
    );
  }
}

function runRlsProbe(project, userId) {
  const sql = [
    "BEGIN;",
    "SET LOCAL request.jwt.claim.sub='" + userId + "';",
    'SET LOCAL request.jwt.claims=\'{"sub":"' + userId + '","role":"authenticated"}\';',
    "SET LOCAL ROLE anon;",
    "SELECT count(*) FROM public.t031_recovery_probe WHERE payload='synthetic-only';",
    "RESET ROLE;",
    "SET LOCAL ROLE authenticated;",
    "SELECT count(*) FROM public.t031_recovery_probe WHERE payload='synthetic-only';",
    "ROLLBACK;",
  ].join("\n");
  const values = query(project, sql).split(/\s+/).filter(Boolean);
  assert(
    values.length === 2 && values[0] === "0" && values[1] === "1",
    "RLS behavior mismatch: anonymous row visibility or authenticated owner access",
  );
}

async function apiCall(label, operation, projectId = "") {
  lastFetchError = undefined;
  return runApiCall(label, operation, {
    formatTransportFailure: (error) => apiTransportDiagnostic(lastFetchError || error, projectId),
    formatApiError: (error) => {
      const detail = redact(
        [
          error.status ? "status=" + error.status : "",
          error.code ? "code=" + error.code : "",
          error.message || "",
        ]
          .filter(Boolean)
          .join(" "),
      );
      let serviceSummary = "";
      if (projectId) {
        try {
          serviceSummary = getLocalServiceSummary(projectId);
        } catch {
          serviceSummary = "unavailable";
        }
      }
      return [detail, serviceSummary ? "container states: " + serviceSummary : ""]
        .filter(Boolean)
        .join("; ");
    },
  });
}

function apiTransportDiagnostic(error, projectId) {
  const serviceSummary = localServiceSummary(projectId);
  return formatApiTransportFailure(error, serviceSummary);
}

function localServiceSummary(projectId) {
  if (!projectId) return "";
  try {
    return getLocalServiceSummary(projectId);
  } catch {
    return "unavailable";
  }
}

function apiClient(runtime, key) {
  return createClient(runtime.apiUrl, key, {
    global: {
      fetch: createSupabaseFetchWithFreshAuth(runtime.apiUrl, {
        onFailure: (error) => {
          lastFetchError = error;
        },
      }),
    },
    auth: { autoRefreshToken: false, persistSession: false, detectSessionInUrl: false },
  });
}

async function createFixtureUser(runtime, email, password) {
  const admin = apiClient(runtime, runtime.serviceRoleKey);
  const data = await apiCall("synthetic Auth user creation", () =>
    admin.auth.admin.createUser({
      email,
      password,
      email_confirm: true,
      user_metadata: { t031_fixture: "synthetic-only" },
    }),
  );
  assert(data?.user?.id, "Auth API did not return the synthetic user identity");
  return data.user.id;
}

async function createSyntheticStorageFixture(runtime, email, password, localFile) {
  const admin = apiClient(runtime, runtime.serviceRoleKey);
  await apiCall("synthetic private Storage bucket creation", () =>
    admin.storage.createBucket(BUCKET, {
      public: false,
      fileSizeLimit: 4096,
      allowedMimeTypes: ["application/octet-stream"],
    }),
  );
  const user = apiClient(runtime, runtime.anonKey);
  await apiCall("synthetic Auth sign-in for Storage fixture", () =>
    user.auth.signInWithPassword({ email, password }),
  );
  const bytes = Buffer.from("T031 synthetic restore fixture\nbytes=only-test-data\n", "utf8");
  const uploaded = await apiCall("synthetic Storage API upload", () =>
    user.storage.from(BUCKET).upload(OBJECT, bytes, {
      cacheControl: "300",
      contentType: "application/octet-stream",
      metadata: { t031_fixture: "synthetic-only", format: 1 },
      upsert: false,
    }),
  );
  assert(uploaded?.path === OBJECT, "Storage API did not confirm the synthetic object path");
  const downloaded = await apiCall("synthetic Storage API download", () =>
    user.storage.from(BUCKET).download(OBJECT),
  );
  const fileBytes = Buffer.from(await downloaded.arrayBuffer());
  assert(fileBytes.equals(bytes), "source Storage API download differs from the uploaded fixture");
  writeFileSync(localFile, fileBytes);
  await apiCall("synthetic Auth sign-out before export", () =>
    user.auth.signOut({ scope: "global" }),
  );
}

async function restoreStorageFixture(
  runtime,
  email,
  password,
  sourceRecord,
  backupFile,
  projectId,
) {
  const bucket = sourceRecord.bucket;
  const admin = apiClient(runtime, runtime.serviceRoleKey);
  await apiCall(
    "restore Storage bucket through API",
    () =>
      admin.storage.createBucket(bucket.id, {
        public: bucket.public,
        fileSizeLimit: bucket.file_size_limit,
        allowedMimeTypes: bucket.allowed_mime_types,
      }),
    projectId,
  );
  const user = apiClient(runtime, runtime.anonKey);
  await apiCall(
    "restore Auth sign-in for Storage upload",
    () => user.auth.signInWithPassword({ email, password }),
    projectId,
  );
  const metadata = sourceRecord.object.metadata || {};
  const cacheMatch = String(metadata.cacheControl || "").match(/max-age=(\d+)/);
  assert(cacheMatch, "Storage cache-control metadata is missing or unsupported");
  const objectMetadata = sourceRecord.object.user_metadata;
  assert(
    objectMetadata?.t031_fixture === "synthetic-only",
    "Storage user metadata was not present in source inventory",
  );
  const bytes = readFileSync(backupFile);
  const uploaded = await apiCall(
    "restore Storage object through API",
    () =>
      user.storage.from(bucket.id).upload(sourceRecord.object.name, bytes, {
        cacheControl: cacheMatch[1],
        contentType: metadata.mimetype || "application/octet-stream",
        metadata: objectMetadata,
        upsert: false,
      }),
    projectId,
  );
  assert(
    uploaded?.path === sourceRecord.object.name,
    "Storage API did not confirm the restored object path",
  );
  const downloaded = await apiCall(
    "restored private Storage API download",
    () => user.storage.from(bucket.id).download(sourceRecord.object.name),
    projectId,
  );
  const restoredBytes = Buffer.from(await downloaded.arrayBuffer());
  assert(restoredBytes.equals(bytes), "restored Storage API bytes differ from backup file");
  const anonymous = apiClient(runtime, runtime.anonKey);
  const anonymousResult = await anonymous.storage
    .from(bucket.id)
    .download(sourceRecord.object.name);
  assert(anonymousResult?.error, "private synthetic Storage object was readable anonymously");
  await apiCall(
    "synthetic Auth sign-out after Storage verification",
    () => user.auth.signOut({ scope: "global" }),
    projectId,
  );
  return restoredBytes;
}

function publishSummary(lines) {
  const summary = process.env.GITHUB_STEP_SUMMARY;
  if (summary) appendFileSync(summary, lines.join("\n") + "\n", "utf8");
}

async function main() {
  assert(
    process.env.GITHUB_ACTIONS === "true",
    "recovery script must run on a GitHub Actions runner",
  );
  assert(/^\d+$/.test(RUN_ID || ""), "GitHub Actions run id is missing");
  assert(!existsSync(WORK_ROOT), "isolated runner work directory already exists");
  assert(WORK_ROOT.startsWith(RUNNER_TEMP + sep), "temporary directory escaped RUNNER_TEMP");
  mkdirSync(WORK_ROOT);
  workspaceCreated = true;
  mkdirSync(STORAGE_ROOT, { recursive: true });
  mkdirSync(DIAGNOSTIC_ROOT, { recursive: true });

  console.log("[T031] Supabase CLI " + run("supabase", ["--version"]).trim());
  sourceProject = writeProject(SOURCE_ID);
  restoreProject = writeProject(RESTORE_ID, false);
  const existingNames = docker(["ps", "-a", "--format", "{{.Names}}"]);
  assert(
    !existingNames.includes(SOURCE_ID) && !existingNames.includes(RESTORE_ID),
    "generated project identity already exists on this ephemeral runner",
  );
  const existingNetworkNames = docker(["network", "ls", "--format", "{{.Name}}"]);
  assert(
    !existingNetworkNames.includes(sourceProject.networkId) &&
      !existingNetworkNames.includes(restoreProject.networkId),
    "generated Docker network identity already exists on this ephemeral runner",
  );
  activeStage = "loopback-bound source and restore network creation";
  createLoopbackNetwork(sourceProject);
  createLoopbackNetwork(restoreProject);

  activeStage = "source Supabase stack startup and migration initialization";
  cli(sourceProject, ["start"], "source Supabase startup");
  activeStage = "source network and loopback verification";
  const sourceRuntime = getStatus(sourceProject);
  const sourceTopology = collectTopology(SOURCE_ID, sourceProject.networkId);

  activeStage = "synthetic schema migration";
  cli(sourceProject, ["db", "reset", "--local", "--yes"], "synthetic source migration reset");
  assert(
    query(sourceProject, "SELECT to_regclass('public.t031_recovery_probe') IS NOT NULL;") === "t",
    "synthetic source migration did not create its probe table",
  );

  activeStage = "synthetic Auth and Storage source";
  const email = "t031-" + RUN_ID + "-" + RUN_ATTEMPT + "@example.invalid";
  const password = randomBytes(36).toString("base64url") + "aA7!";
  const userId = await createFixtureUser(sourceRuntime, email, password);
  const fixturePath = join(STORAGE_ROOT, OBJECT);
  await createSyntheticStorageFixture(sourceRuntime, email, password, fixturePath);

  assert(
    Number(
      query(sourceProject, "SELECT count(*) FROM auth.sessions WHERE user_id='" + userId + "';"),
    ) === 0,
    "synthetic Auth sessions remained after sign-out; export stopped",
  );
  assert(
    Number(
      query(
        sourceProject,
        "SELECT count(*) FROM auth.refresh_tokens WHERE user_id='" + userId + "';",
      ),
    ) === 0,
    "synthetic Auth refresh tokens remained after sign-out; export stopped",
  );

  dockerExec(
    databaseContainer(SOURCE_ID),
    [
      "psql",
      "-X",
      "-v",
      "ON_ERROR_STOP=1",
      "-U",
      "postgres",
      "-d",
      "postgres",
      "-c",
      "CREATE ROLE " +
        TEST_ROLE +
        " NOLOGIN; GRANT SELECT ON public.t031_recovery_probe TO " +
        TEST_ROLE +
        ";",
    ],
    { label: "create non-login synthetic database role" },
  );
  dockerExec(
    databaseContainer(SOURCE_ID),
    [
      "psql",
      "-X",
      "-v",
      "ON_ERROR_STOP=1",
      "-U",
      "postgres",
      "-d",
      "postgres",
      "-c",
      "INSERT INTO public.t031_recovery_probe(owner_id,payload) VALUES ('" +
        userId +
        "'::uuid,'synthetic-only');",
    ],
    { label: "insert synthetic PostgreSQL row" },
  );

  const storageRecord = JSON.parse(query(sourceProject, storageMetadataSql()));
  assert(storageRecord.bucket?.id === BUCKET, "Storage bucket metadata inventory is incomplete");
  assert(storageRecord.object?.name === OBJECT, "Storage object metadata inventory is incomplete");
  assert(
    storageRecord.object?.user_metadata?.t031_fixture === "synthetic-only",
    "Storage API user metadata was not persisted",
  );
  writeFileSync(
    join(BACKUP_ROOT, "storage-metadata.json"),
    JSON.stringify(canonical(storageRecord), null, 2) + "\n",
    "utf8",
  );

  activeStage = "source PostgreSQL parity snapshot";
  const migrationCheck = cli(
    sourceProject,
    ["migration", "list", "--local"],
    "source migration history check",
  );
  assert(
    migrationCheck.includes(MIGRATION_VERSION),
    "source migration history omits the synthetic migration",
  );
  runRlsProbe(sourceProject, userId);
  const sourceSnapshot = snapshotSql(sourceProject);
  const sourceSchemaDigest = schemaDigest(sourceProject, "source-schema.sql");
  activeStage = "backup of synthetic PostgreSQL role";
  exportSyntheticRole(sourceProject, sourceSnapshot.roles);

  activeStage = "synthetic backup creation";
  const sourceDb = databaseContainer(SOURCE_ID);
  dockerExec(
    sourceDb,
    [
      "pg_dump",
      "-U",
      "postgres",
      "-d",
      "postgres",
      "--format=custom",
      "--compress=6",
      "--exclude-table-data=auth.*",
      "--exclude-table-data=storage.buckets",
      "--exclude-table-data=storage.objects",
      "-f",
      "/tmp/database.dump",
    ],
    { label: "full synthetic PostgreSQL schema/data export" },
  );
  docker(["cp", sourceDb + ":/tmp/database.dump", join(BACKUP_ROOT, "database.dump")], {
    label: "copy synthetic PostgreSQL backup",
  });
  dockerExec(sourceDb, buildAuthDumpArgs(), {
    label: "synthetic Auth user data export excluding platform migration state",
  });
  docker(["cp", sourceDb + ":/tmp/auth.dump", join(BACKUP_ROOT, "auth.dump")], {
    label: "copy synthetic Auth backup",
  });

  activeStage = "source shutdown and target isolation";
  cli(sourceProject, ["stop"], "stop synthetic source stack");
  const remainingVolumes = docker(["volume", "ls", "--format", "{{.Name}}"])
    .split(/\r?\n/)
    .map((name) => name.trim())
    .filter((name) => sourceTopology.volumes.includes(name));
  assert(
    remainingVolumes.length === sourceTopology.volumes.length,
    "source stack volumes did not remain present after stop",
  );

  activeStage = "isolated restore stack startup and topology verification";
  cli(restoreProject, ["start"], "isolated restore Supabase startup");
  const restoreTopology = collectTopology(RESTORE_ID, restoreProject.networkId);
  const overlap = {
    networks: sourceTopology.networks.filter((name) => restoreTopology.networks.includes(name)),
    volumes: sourceTopology.volumes.filter((name) => restoreTopology.volumes.includes(name)),
    containers: sourceTopology.containers.filter((name) =>
      restoreTopology.containers.includes(name),
    ),
  };
  assert(
    !overlap.networks.length && !overlap.volumes.length && !overlap.containers.length,
    "source and restore Docker identities, networks, or volumes overlap",
  );
  console.log("[T031] source and restore identities, networks, and volumes are disjoint");

  activeStage = "clean restore target preflight";
  assert(
    query(restoreProject, "SELECT to_regclass('public.t031_recovery_probe') IS NULL;") === "t",
    "restore target was not empty before restore",
  );
  assert(
    query(restoreProject, "SELECT count(*) FROM auth.users;") === "0",
    "restore target unexpectedly contains Auth users",
  );
  assert(
    query(restoreProject, "SELECT count(*) FROM storage.buckets WHERE id='" + BUCKET + "';") ===
      "0",
    "restore target unexpectedly contains the synthetic Storage bucket",
  );
  assert(
    query(
      restoreProject,
      "SELECT count(*) FROM storage.objects WHERE bucket_id='" + BUCKET + "';",
    ) === "0",
    "restore target unexpectedly contains synthetic Storage metadata",
  );

  activeStage = "clean target event-trigger inventory and PostgreSQL TOC selection";
  const restoreDbContainer = databaseContainer(RESTORE_ID);
  const targetEventTriggers = eventTriggerSnapshot(restoreProject);
  copyIntoContainer(
    restoreDbContainer,
    join(BACKUP_ROOT, "database.dump"),
    "/tmp/database.dump",
    "copy PostgreSQL backup for archive inventory",
  );
  writeRestoreList(restoreDbContainer, sourceSnapshot.eventTriggers, targetEventTriggers);
  writeManifest();
  console.log("[T031] SHA-256 manifest created and verified; digest=" + manifestDigest);

  activeStage = "prepare isolated restore target";
  const restoreDb = prepareRestoreTarget({
    writeMigration: () => writeSyntheticMigration(restoreProject),
    resetDatabase: () =>
      cli(
        restoreProject,
        ["db", "reset", "--local", "--yes"],
        "prepare synthetic target baseline for clean restore",
      ),
    baselineExists: () =>
      query(restoreProject, "SELECT to_regclass('public.t031_recovery_probe') IS NOT NULL;") ===
      "t",
    stopServices: () => stopNonDatabaseContainers(RESTORE_ID),
    copyArchive: (databaseContainer) =>
      copyIntoContainer(
        databaseContainer,
        join(BACKUP_ROOT, "database.dump"),
        "/tmp/database.dump",
        "copy PostgreSQL archive after target baseline reset",
      ),
  });
  restoreInDependencyOrder({
    restoreRoles: () => {
      activeStage = "restore synthetic PostgreSQL role";
      copyIntoContainer(
        restoreDb,
        join(BACKUP_ROOT, "roles.sql"),
        "/tmp/roles.sql",
        "copy role backup",
      );
      dockerExec(
        restoreDb,
        [
          "psql",
          "-X",
          "-v",
          "ON_ERROR_STOP=1",
          "-U",
          "postgres",
          "-d",
          "postgres",
          "-f",
          "/tmp/roles.sql",
        ],
        { label: "restore synthetic PostgreSQL role" },
      );
    },
    restoreAuth: () => {
      activeStage = "restore Auth";
      copyIntoContainer(
        restoreDb,
        join(BACKUP_ROOT, "auth.dump"),
        "/tmp/auth.dump",
        "copy Auth backup to isolated target",
      );
      dockerExec(restoreDb, buildAuthRestoreArgs(), {
        label: "restore synthetic Auth data before dependent app rows",
      });
    },
    restorePostgres: () => {
      activeStage = "restore PostgreSQL schema, grants, RLS, and data";
      copyIntoContainer(
        restoreDb,
        join(BACKUP_ROOT, "restore.list"),
        "/tmp/restore.list",
        "copy PostgreSQL restore selection",
      );
      dockerExec(
        restoreDb,
        [
          "pg_restore",
          "--verbose",
          "--clean",
          "--if-exists",
          "--use-list=/tmp/restore.list",
          "--single-transaction",
          "--exit-on-error",
          "-U",
          "postgres",
          "-d",
          "postgres",
          "/tmp/database.dump",
        ],
        { label: "restore PostgreSQL schema, grants, RLS, and data" },
      );
    },
  });

  activeStage = "restart and verify restored services";
  cli(restoreProject, ["start"], "restart restored Supabase services");
  const restartedServices = startStoppedServices(RESTORE_ID);
  console.log("[T031] explicitly restarted stopped non-database containers=" + restartedServices);
  const restoreRuntime = await waitForLocalStatus(restoreProject);
  activeStage = "verify restored PostgreSQL parity";
  const afterRestart = collectTopology(RESTORE_ID, restoreProject.networkId);
  assert(
    !sourceTopology.networks.some((name) => afterRestart.networks.includes(name)),
    "restored stack now shares a Docker network with source",
  );
  const targetMigrationCheck = cli(
    restoreProject,
    ["migration", "list", "--local"],
    "restored migration history check",
  );
  assert(
    targetMigrationCheck.includes(MIGRATION_VERSION),
    "restore target does not list synthetic migration as applied",
  );

  const targetSnapshot = snapshotSql(restoreProject);
  assert(
    JSON.stringify(sourceSnapshot) === JSON.stringify(targetSnapshot),
    "PostgreSQL role, table/default grant, RLS, event-trigger, Auth/app migration-history, or probe-row parity mismatch",
  );
  const targetSchemaDigest = schemaDigest(restoreProject, "restore-schema.sql");
  const schemaDifferences = schemaObjectDifferences(
    readFileSync(join(DIAGNOSTIC_ROOT, "source-schema.sql"), "utf8"),
    readFileSync(join(DIAGNOSTIC_ROOT, "restore-schema.sql"), "utf8"),
  );
  assert(
    sourceSchemaDigest === targetSchemaDigest,
    "PostgreSQL schema fingerprint mismatch after restore; differing DDL objects: " +
      (schemaDifferences.slice(0, 12).join("; ") || "unclassified SQL preamble") +
      (schemaDifferences.length > 12 ? "; and " + (schemaDifferences.length - 12) + " more" : ""),
  );

  activeStage = "restore Auth behavior";
  const targetAdmin = apiClient(restoreRuntime, restoreRuntime.serviceRoleKey);
  const readinessAndLookup = await runAfterHttpReadiness(
    () =>
      probeHttpFresh(restoreRuntime.apiUrl + "/auth/v1/health", {
        headers: { apikey: restoreRuntime.anonKey },
        timeoutMs: T031_AUTH_READINESS_TIMEOUT_MS,
      }),
    async (probe) => {
      try {
        return await apiCall(
          "restored Auth user lookup",
          () => targetAdmin.auth.admin.getUserById(userId),
          RESTORE_ID,
        );
      } catch (error) {
        throw new Error(
          error.message +
            "; immediately preceding host/Kong readiness: " +
            formatHttpProbeResult(probe),
        );
      }
    },
    {
      sampleOffsetsMs: T031_AUTH_READINESS_SAMPLE_OFFSETS_MS,
      onSample: (probe, elapsedMs) => {
        if (probe?.kind === "http" && probe.status === 200) return;
        console.log(
          "[T031] restored Auth host/Kong readiness sample elapsed=" +
            elapsedMs +
            "ms " +
            formatHttpProbeResult(probe),
        );
      },
      formatFailure: ({ result, elapsedMs }) =>
        "restored Auth host/Kong HTTP readiness not reached after " +
        elapsedMs +
        "ms; last=" +
        formatHttpProbeResult(result) +
        "; container states=" +
        localServiceSummary(RESTORE_ID),
    },
  );
  const authLookup = readinessAndLookup.value;
  console.log(
    "[T031] restored Auth host/Kong readiness confirmed immediately before lookup: " +
      formatHttpProbeResult(readinessAndLookup.result) +
      " elapsed=" +
      readinessAndLookup.elapsedMs +
      "ms",
  );
  assert(authLookup?.user?.id === userId, "restored Auth user identity mismatch");
  assert(
    authLookup.user.user_metadata?.t031_fixture === "synthetic-only",
    "restored Auth metadata mismatch",
  );
  const login = await apiCall(
    "restored synthetic Auth password login",
    () =>
      apiClient(restoreRuntime, restoreRuntime.anonKey).auth.signInWithPassword({
        email,
        password,
      }),
    RESTORE_ID,
  );
  assert(
    login?.user?.id === userId && login.session,
    "restored synthetic Auth password login failed",
  );

  activeStage = "restore Storage and verify behavior";
  const restoredBytes = await restoreStorageFixture(
    restoreRuntime,
    email,
    password,
    storageRecord,
    fixturePath,
    RESTORE_ID,
  );
  const targetStorage = JSON.parse(query(restoreProject, storageMetadataSql()));
  assert(
    JSON.stringify(stableBucket(storageRecord)) === JSON.stringify(stableBucket(targetStorage)),
    "Storage bucket metadata parity mismatch",
  );
  assert(
    JSON.stringify(stableObject(storageRecord)) === JSON.stringify(stableObject(targetStorage)),
    "Storage object metadata or owner parity mismatch",
  );
  assert(
    hashFile(fixturePath) === createHash("sha256").update(restoredBytes).digest("hex"),
    "Storage object SHA-256 changed after restore",
  );
  assert(
    Number(
      query(
        restoreProject,
        "SELECT count(*) FROM storage.objects WHERE bucket_id='" +
          BUCKET +
          "' AND name='" +
          OBJECT +
          "';",
      ),
    ) === 1,
    "restored Storage API object inventory mismatch",
  );

  activeStage = "final manifest verification";
  for (const line of readFileSync(join(BACKUP_ROOT, MANIFEST_NAME), "utf8").trim().split(/\r?\n/)) {
    const [expected, name] = line.split(/\s{2}/);
    assert(
      hashFile(join(BACKUP_ROOT, name)) === expected,
      "backup integrity changed during restore for " + name,
    );
  }

  console.log(
    "[T031] Auth, Storage API, PostgreSQL schema, roles, table/default grants, RLS, and migration history parity=PASS",
  );
  console.log(
    "[T031] Storage bytes, bucket settings, owner, MIME, size, cache-control, and user metadata parity=PASS",
  );
  console.log("[T031] source project=" + SOURCE_ID + " restore project=" + RESTORE_ID);
  console.log("[T031] backup artifacts were temporary; no artifact upload is configured");
  publishSummary([
    "## T031 synthetic backup/restore",
    "",
    "- Result: **PASS** for the synthetic CI scope.",
    "- Source and restore IDs are distinct; Docker networks and named volumes do not overlap.",
    "- All observed published service ports bind to loopback.",
    "- PostgreSQL schema, roles, table/default grants, RLS, app migration history, and synthetic row parity passed.",
    "- Auth schema data restored; synthetic account login works against the isolated target.",
    "- Storage metadata was recreated through the API and downloaded file SHA-256 matches.",
    "- SHA-256 manifest digest: " + manifestDigest + ".",
    "- No backup files or local API keys were uploaded as artifacts or printed.",
    "- This synthetic run does not verify production export/restore or the offline copy.",
  ]);
}

try {
  await main();
} catch (error) {
  const message = redact(error?.message || error);
  console.error("[T031] BLOCKED at " + activeStage + ": " + message);
  publishSummary([
    "## T031 synthetic backup/restore",
    "",
    "- Result: **BLOCKED** at " + activeStage + ".",
    "- Evidence: " + message,
    "- No backup artifacts were uploaded.",
  ]);
  process.exitCode = 1;
} finally {
  for (const project of [restoreProject, sourceProject]) {
    if (!project?.dir) continue;
    try {
      cli(project, ["stop"], "cleanup stop " + project.id);
    } catch {
      // The GitHub-hosted runner teardown discards this temporary Docker state.
    }
  }
  for (const project of [restoreProject, sourceProject]) {
    if (!project?.networkCreated) continue;
    try {
      docker(["network", "rm", project.networkId], {
        label: "cleanup remove Docker network " + project.networkId,
      });
    } catch {
      // Ephemeral runner teardown discards a network that still has attachments.
    }
  }
  try {
    if (workspaceCreated && WORK_ROOT.startsWith(RUNNER_TEMP + sep)) {
      rmSync(WORK_ROOT, { recursive: true, force: true });
      backupRemoved = true;
    }
  } catch {
    backupRemoved = false;
  }
  if (backupRemoved)
    console.log("[T031] temporary backup and isolated project files removed from runner");
}
