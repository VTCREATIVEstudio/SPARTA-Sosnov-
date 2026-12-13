import {
  appendFileSync,
  copyFileSync,
  existsSync,
  mkdirSync,
  readdirSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve, sep } from "node:path";
import { createHash, randomBytes, randomUUID } from "node:crypto";
import { createServer } from "node:net";
import { spawnSync } from "node:child_process";
import {
  buildRestoreList,
  buildAuthRestoreArgs,
  buildAuthDumpArgs,
  prepareRestoreTarget,
  restoreInDependencyOrder,
  classifyRecoveryCommandFailure,
  summarizeRecoveryFailureOutput,
  missingLocalStatusFields,
  formatLocalServiceSummary,
  stoppedNonDatabaseContainers,
  schemaObjectDifferences,
  normalizeSchemaDump,
  assertFullRecoveryApproval,
  assertRecoveryClean,
  isolatedRecoveryEnvironment,
  parseRecoveryJson,
  canonicalRecoverySnapshot,
  recoverySnapshotDifferencePaths,
  recoveryGrantDifferenceSummary,
  buildDefaultAclRestoreSql,
  restoreWithTemporaryDefaultAcl,
  recoveryManifest,
  recoveryServiceImages,
  validateRecoveryContainer,
  validateRecoveryKong,
  verifyRecoveryManifest,
} from "./t031-recovery-restore.mjs";
import { BUCKET, OBJECT, runRecoveryApi, storagePolicySql } from "./t031-recovery-api.mjs";

const LOCAL_SYNTHETIC = process.env.T035_LOCAL_SYNTHETIC === "true";
const RUNNER_TEMP = resolve(
  LOCAL_SYNTHETIC
    ? process.env.T035_LOCAL_RUNNER_TEMP || tmpdir()
    : process.env.RUNNER_TEMP || tmpdir(),
);
const RUN_ID = process.env.GITHUB_RUN_ID || (LOCAL_SYNTHETIC ? String(Date.now()) : undefined);
const RUN_ATTEMPT = process.env.GITHUB_RUN_ATTEMPT || "1";
const SOURCE_ID =
  (LOCAL_SYNTHETIC ? "t035-local-src-" : "t031-syn-src-") + RUN_ID + "-" + RUN_ATTEMPT;
const RESTORE_ID =
  (LOCAL_SYNTHETIC ? "t035-local-restore-" : "t031-syn-restore-") + RUN_ID + "-" + RUN_ATTEMPT;
const TEST_ROLE = "t031_restore_reader";
const MIGRATION_VERSION = "20261109000000";
const MIGRATION_NAME = "t031_synthetic_recovery_probe";
const BASELINE_SEED_MIGRATION = "20260831164000_seed_confirmed_club_data.sql";
const CANDIDATE_MIGRATIONS = [
  "20261202041307_master02_confirmed_leadership.sql",
  "20261202123000_master02_historical_standing_snapshots.sql",
  "20261202170000_master03_correct_confirmed_leadership.sql",
];
const POST_CANDIDATE_MIGRATIONS = [
  "20261209210442_admin_final_atomic_audit_and_hard_delete.sql",
  "20261210084820_goal01_restrict_service_role_admin_rpc.sql",
  "20261210120000_goal01_active_partner_tier_media.sql",
  "20261212163000_goal01_media_proxy_only.sql",
];
const SYNTHETIC_DATA_TABLES = [
  "audit_log",
  "redirects",
  "site_settings",
  "events",
  "partners",
  "gallery_media",
  "galleries",
  "articles",
  "club_pages",
  "standing_entries",
  "matches",
  "competition_team_entries",
  "competition_editions",
  "team_staff_memberships",
  "player_team_memberships",
  "team_seasons",
  "teams",
  "players",
  "staff_members",
  "article_categories",
  "partner_tiers",
  "seasons",
  "competitions",
  "opponents",
  "venues",
  "media_assets",
];
const PROJECT_ROOT = process.cwd();
const WORK_ROOT = resolve(
  RUNNER_TEMP,
  (LOCAL_SYNTHETIC ? "t035-local-recovery-" : "t031-recovery-") + RUN_ID + "-" + RUN_ATTEMPT,
);
const BACKUP_ROOT = join(WORK_ROOT, "backup");
const DIAGNOSTIC_ROOT = join(WORK_ROOT, "diagnostics");
const STORAGE_ROOT = join(BACKUP_ROOT, "storage");
const MANIFEST_NAME = "SHA256SUMS";

let activeStage = "preflight";
let sourceProject;
let restoreProject;
let manifestDigest;
let workspaceCreated = false;
let localPortBase;

function recoveryEnvironment(env) {
  const isolated = isolatedRecoveryEnvironment(env);
  if (!LOCAL_SYNTHETIC) return isolated;
  for (const name of [
    "USERPROFILE",
    "APPDATA",
    "LOCALAPPDATA",
    "SystemRoot",
    "WINDIR",
    "COMSPEC",
    "PATHEXT",
    "TEMP",
    "TMP",
  ]) {
    if (env[name] !== undefined) isolated[name] = env[name];
  }
  return isolated;
}

function setTomlValue(config, section, key, value) {
  const lines = config.split(/\r?\n/u);
  let inSection = false;
  let changed = false;
  const heading = `[${section}]`;
  const matcher = new RegExp(`^(\\s*${key}\\s*=\\s*).*$`, "u");
  const next = lines.map((line) => {
    if (/^\s*\[[^\]]+\]\s*$/u.test(line)) inSection = line.trim() === heading;
    if (inSection && matcher.test(line)) {
      changed = true;
      return line.replace(matcher, `$1${value}`);
    }
    return line;
  });
  assert(changed, `local config is missing ${heading}.${key}`);
  return next.join("\n");
}

function canBindLoopback(port) {
  return new Promise((resolvePort) => {
    const server = createServer();
    server.once("error", () => resolvePort(false));
    server.listen({ host: "127.0.0.1", port, exclusive: true }, () => {
      server.close(() => resolvePort(true));
    });
  });
}

async function chooseLocalPortBase() {
  for (let attempt = 0; attempt < 200; attempt += 1) {
    const randomValue = randomBytes(2).readUInt16BE(0);
    const base = 50000 + (randomValue % 10000);
    const ports = [base, base + 1, base + 2, base + 3];
    const availability = await Promise.all(ports.map(canBindLoopback));
    if (availability.every(Boolean)) return base;
  }
  throw new Error("could not find an unused local Supabase port block");
}

function assert(condition, message) {
  if (!condition) throw new Error(message);
}

function run(command, args, options = {}) {
  const result = spawnSync(command, args, {
    cwd: options.cwd || PROJECT_ROOT,
    env: options.env || recoveryEnvironment(process.env),
    encoding: "utf8",
    maxBuffer: 16 * 1024 * 1024,
    windowsHide: true,
    stdio: [options.input === undefined ? "ignore" : "pipe", "pipe", "pipe"],
    input: options.input,
    timeout: options.timeout ?? 300000,
  });
  const label = options.label || command;
  if (result.error || result.status !== 0) {
    const category = classifyRecoveryCommandFailure(
      [result.stderr, result.stdout].filter(Boolean).join("\n"),
      result.error?.code,
    );
    const output = /supabase startup|restart supabase|migration/iu.test(label)
      ? summarizeRecoveryFailureOutput([result.stderr, result.stdout].filter(Boolean).join("\n"))
      : "";
    throw new Error(
      label +
        " failed; exit=" +
        String(result.status) +
        "; diagnostic=" +
        category +
        (output ? "; details=" + output : ""),
    );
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
  const inspected = parseRecoveryJson(
    docker(["network", "inspect", project.networkId]),
    "network inspection",
  );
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
    "-- Keep the synthetic probe at its declared least-privilege contract.",
    "revoke all privileges on table public.t031_recovery_probe from anon, authenticated;",
    "grant select on public.t031_recovery_probe to anon, authenticated;",
    "",
    "create policy t031_recovery_probe_owner_read",
    "  on public.t031_recovery_probe",
    "  for select",
    "  to authenticated",
    "  using ((select auth.uid()) = owner_id);",
    "",
    storagePolicySql(),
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

function stageCandidateMigrations(project) {
  for (const migration of CANDIDATE_MIGRATIONS) {
    copyFileSync(
      join(PROJECT_ROOT, "supabase", "migrations", migration),
      join(project.dir, "supabase", "migrations", migration),
    );
  }
}

function stagePostCandidateMigrations(project) {
  for (const migration of POST_CANDIDATE_MIGRATIONS) {
    copyFileSync(
      join(PROJECT_ROOT, "supabase", "migrations", migration),
      join(project.dir, "supabase", "migrations", migration),
    );
  }
}

function removeCandidateMigrations(project) {
  for (const migration of [...CANDIDATE_MIGRATIONS, ...POST_CANDIDATE_MIGRATIONS]) {
    const path = join(project.dir, "supabase", "migrations", migration);
    if (existsSync(path)) rmSync(path);
  }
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
  if (LOCAL_SYNTHETIC) {
    config = setTomlValue(config, "api", "port", localPortBase);
    config = setTomlValue(config, "db", "port", localPortBase + 1);
    config = setTomlValue(config, "db", "shadow_port", localPortBase + 2);
    config = setTomlValue(config, "studio", "port", localPortBase + 3);
  }
  assert(
    !/https:\/\/[a-z0-9-]+\.supabase\.co/i.test(config),
    "unexpected hosted Supabase URL in local config",
  );

  writeFileSync(join(supabaseDir, "config.toml"), config, "utf8");

  const baselineMigrations = readdirSync(join(PROJECT_ROOT, "supabase", "migrations"))
    .filter((name) => name.endsWith(".sql"))
    .filter(
      (name) =>
        name !== BASELINE_SEED_MIGRATION &&
        !CANDIDATE_MIGRATIONS.includes(name) &&
        !POST_CANDIDATE_MIGRATIONS.includes(name),
    )
    .sort();
  for (const migration of baselineMigrations) {
    copyFileSync(
      join(PROJECT_ROOT, "supabase", "migrations", migration),
      join(migrationsDir, migration),
    );
  }

  const project = {
    id: projectId,
    dir,
    cliEnv: recoveryEnvironment(process.env),
    networkId: projectId + "-net",
    networkCreated: false,
    startAttempted: false,
    volumes: new Set(),
  };
  if (includeSyntheticMigration) writeSyntheticMigration(project);
  return project;
}

function applySql(project, sql, label) {
  docker(
    [
      "exec",
      "-i",
      databaseContainer(project.id),
      "psql",
      "-X",
      "-v",
      "ON_ERROR_STOP=1",
      "-U",
      "postgres",
      "-d",
      "postgres",
      "-f",
      "-",
    ],
    { input: sql, label },
  );
}

function getStatus(project) {
  const raw = cli(project, ["status", "-o", "json"], "Supabase status for " + project.id);
  const status = parseRecoveryJson(raw, "local Supabase status");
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
    .filter((name) => name.endsWith("_" + projectId) || name === "t031-api-" + projectId);
}

function databaseContainer(projectId) {
  const name = projectContainers(projectId).find(
    (container) => container.includes("supabase_db_") && container.endsWith(projectId),
  );
  assert(name, "PostgreSQL container missing for " + projectId);
  return name;
}

function inspectContainer(name) {
  const parsed = parseRecoveryJson(docker(["inspect", name]), "container inspection");
  assert(parsed.length === 1, "container inspection did not return one container");
  return parsed[0];
}

function collectTopology(project) {
  const names = projectContainers(project.id);
  assert(names.length > 0, "no Supabase containers found for " + project.id);
  const volumes = new Set();
  const services = new Map();
  let bindingCount = 0;
  for (const name of names) {
    const container = inspectContainer(name);
    bindingCount += validateRecoveryContainer(container, project.networkId).length;
    services.set(name.match(/^supabase_([^_]+)_/)?.[1], container);
    for (const mount of container.Mounts || []) {
      if (mount.Type === "volume" && mount.Name) volumes.add(mount.Name);
    }
  }
  validateRecoveryKong(services.get("kong") || {}, project.networkId);
  const images = recoveryServiceImages(services);
  const dbVolumes = services.get("db").Mounts.filter((mount) => mount.Type === "volume");
  const storageVolumes = services.get("storage").Mounts.filter((mount) => mount.Type === "volume");
  assert(dbVolumes.length && storageVolumes.length, "DB or Storage volume is missing");
  assert(
    !dbVolumes.some(({ Name }) => storageVolumes.some((mount) => mount.Name === Name)),
    "DB and Storage volumes overlap",
  );
  for (const volume of volumes) project.volumes.add(volume);
  console.log("[T031] topology PASS for " + project.id + "; loopback bindings=" + bindingCount);
  console.log("[T031] service image IDs " + JSON.stringify(images));
  return { containers: names, networks: [project.networkId], volumes: [...volumes], images };
}

function projectResources(project) {
  const labeledVolumes = docker([
    "volume",
    "ls",
    "--filter",
    "label=com.supabase.cli.project=" + project.id,
    "--format",
    "{{.Name}}",
  ])
    .split(/\r?\n/)
    .filter(Boolean);
  const namedVolumes = docker(["volume", "ls", "--format", "{{.Name}}"])
    .split(/\r?\n/)
    .filter((name) => name.endsWith("_" + project.id) || project.volumes.has(name));
  return {
    directory: false,
    containers: projectContainers(project.id),
    network: docker(["network", "ls", "--format", "{{.Name}}"])
      .split(/\r?\n/)
      .includes(project.networkId),
    volumes: [...new Set([...labeledVolumes, ...namedVolumes])],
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

function logSnapshotDifferences(stage, source, target) {
  const canonicalSource = canonicalRecoverySnapshot(source);
  const canonicalTarget = canonicalRecoverySnapshot(target);
  const differences = recoverySnapshotDifferencePaths(canonicalSource, canonicalTarget);
  if (differences.count === 0) return;
  console.error(
    `[T031] ${stage} differences=${differences.count}; paths=${differences.paths.join(", ")}` +
      (differences.count > differences.paths.length
        ? `, and ${differences.count - differences.paths.length} more`
        : ""),
  );
  const grantDifferences = recoveryGrantDifferenceSummary(source?.grants, target?.grants);
  if (grantDifferences.sourceOnlyCount || grantDifferences.targetOnlyCount) {
    console.error(
      `[T031] ${stage} grant-set source=${grantDifferences.sourceCount}; target=${grantDifferences.targetCount}; ` +
        `source-only=${grantDifferences.sourceOnlyCount}; target-only=${grantDifferences.targetOnlyCount}; ` +
        `safe-identities=${JSON.stringify({
          sourceOnly: grantDifferences.sourceOnlyExamples,
          targetOnly: grantDifferences.targetOnlyExamples,
        })}`,
    );
  }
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
  return parseRecoveryJson(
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
  snapshot.roles = parseRecoveryJson(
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
  snapshot.grants = parseRecoveryJson(
    query(
      project,
      [
        "SELECT coalesce(jsonb_agg(to_jsonb(g) ORDER BY to_jsonb(g)::text COLLATE \"C\"),'[]'::jsonb)::text",
        "FROM information_schema.role_table_grants g WHERE g.table_schema IN ('public','storage')",
        "AND g.grantee IN (" + roleList + ");",
      ].join("\n"),
    ),
  );
  snapshot.defaultAcls = parseRecoveryJson(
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
  snapshot.policies = parseRecoveryJson(
    query(
      project,
      [
        "SELECT coalesce(jsonb_agg(to_jsonb(p) ORDER BY p.schemaname,p.tablename,p.policyname),'[]'::jsonb)::text",
        "FROM pg_policies p WHERE p.schemaname IN ('public','storage');",
      ].join("\n"),
    ),
  );
  snapshot.eventTriggers = eventTriggerSnapshot(project);
  snapshot.migrations = parseRecoveryJson(
    query(
      project,
      [
        "SELECT coalesce(jsonb_agg(to_jsonb(m) ORDER BY m.version),'[]'::jsonb)::text",
        "FROM supabase_migrations.schema_migrations m;",
      ].join("\n"),
    ),
  );
  snapshot.authMigrations = parseRecoveryJson(
    query(
      project,
      [
        "SELECT coalesce(jsonb_agg(to_jsonb(m) ORDER BY m.version),'[]'::jsonb)::text",
        "FROM auth.schema_migrations m;",
      ].join("\n"),
    ),
  );
  snapshot.probeRows = parseRecoveryJson(
    query(
      project,
      "SELECT coalesce(jsonb_agg(to_jsonb(probe) ORDER BY probe.id), '[]'::jsonb)::text FROM public.t031_recovery_probe AS probe;",
    ),
    "synthetic PostgreSQL row inventory",
  );
  return canonical(snapshot);
}

function rollbackSnapshot(project) {
  const sql = readFileSync(
    join(PROJECT_ROOT, "supabase", "audit", "t035_sec_04_rollback_snapshot.sql"),
    "utf8",
  );
  return parseRecoveryJson(query(project, sql), "fresh ACL rollback snapshot");
}

function normalizedRollbackSnapshot(snapshot) {
  if (Array.isArray(snapshot)) return snapshot.map(normalizedRollbackSnapshot);
  if (snapshot && typeof snapshot === "object") {
    return Object.fromEntries(
      Object.entries(snapshot)
        .filter(([key]) => key !== "raw_acl")
        .map(([key, value]) => [key, normalizedRollbackSnapshot(value)]),
    );
  }
  return snapshot;
}

function rollbackAclDifferenceSummary(source, target, maxObjects = 20) {
  const sections = [
    ["tables", "object"],
    ["column_acls", "object"],
    ["owned_sequences", "object"],
    ["functions", "signature"],
    ["default_acls", null],
  ];
  const differences = [];

  for (const [section, keyField] of sections) {
    const keyOf = (entry) =>
      keyField ? entry[keyField] : [entry.creator, entry.schema, entry.object_type].join("/");
    const sourceByKey = new Map((source[section] || []).map((entry) => [keyOf(entry), entry]));
    const targetByKey = new Map((target[section] || []).map((entry) => [keyOf(entry), entry]));
    const keys = [...new Set([...sourceByKey.keys(), ...targetByKey.keys()])].sort();

    for (const key of keys) {
      const sourceEntry = sourceByKey.get(key);
      const targetEntry = targetByKey.get(key);
      const sourceGrants = sourceEntry?.entries || [];
      const targetGrants = targetEntry?.entries || [];
      const entriesEqual = JSON.stringify(sourceGrants) === JSON.stringify(targetGrants);
      const rawAclEqual = sourceEntry?.raw_acl === targetEntry?.raw_acl;
      if (entriesEqual && rawAclEqual) continue;

      differences.push({
        section,
        key,
        sourcePresent: Boolean(sourceEntry),
        targetPresent: Boolean(targetEntry),
        entriesEqual,
        rawAclEqual,
        ...(entriesEqual
          ? {}
          : {
              sourceEntries: sourceGrants,
              targetEntries: targetGrants,
            }),
      });
    }
  }

  differences.sort((left, right) => Number(left.entriesEqual) - Number(right.entriesEqual));
  const semanticDifferences = differences.filter(
    (difference) =>
      !difference.entriesEqual || !difference.sourcePresent || !difference.targetPresent,
  );
  return {
    count: differences.length,
    semanticCount: semanticDifferences.length,
    rawTextOnlyCount: differences.length - semanticDifferences.length,
    objects: semanticDifferences.slice(0, maxObjects),
  };
}

function roleNames(project) {
  return new Set(
    parseRecoveryJson(
      query(
        project,
        "SELECT coalesce(jsonb_agg(rolname ORDER BY rolname),'[]'::jsonb)::text FROM pg_roles;",
      ),
      "catalog role inventory",
    ),
  );
}

function catalogInventory(project) {
  const inventory = query(
    project,
    [
      "with objects as (",
      " select 'relation'::text as kind, n.nspname::text as schema_name, c.relname::text as object_name,",
      "   c.relkind::text as detail, pg_get_userbyid(c.relowner)::text as owner",
      " from pg_class c join pg_namespace n on n.oid=c.relnamespace",
      " where n.nspname <> 'information_schema' and n.nspname !~ '^pg_'",
      " union all",
      " select 'routine', n.nspname::text, p.oid::regprocedure::text, p.prokind::text, pg_get_userbyid(p.proowner)::text",
      " from pg_proc p join pg_namespace n on n.oid=p.pronamespace",
      " where n.nspname <> 'information_schema' and n.nspname !~ '^pg_' and p.prokind in ('f','p')",
      " union all",
      " select 'type', n.nspname::text, t.typname::text, t.typtype::text, pg_get_userbyid(t.typowner)::text",
      " from pg_type t join pg_namespace n on n.oid=t.typnamespace",
      " where n.nspname <> 'information_schema' and n.nspname !~ '^pg_' and t.typisdefined",
      ") select coalesce(jsonb_agg(to_jsonb(o) order by o.kind,o.schema_name,o.object_name,o.detail,o.owner),'[]'::jsonb)::text from objects o;",
    ].join("\n"),
  );
  return parseRecoveryJson(inventory, "non-system catalog inventory");
}

function catalogKey(object) {
  return [object.kind, object.schema_name, object.object_name, object.detail, object.owner].join(
    "\u0000",
  );
}

function assertCandidateCatalogDelta(before, after) {
  const beforeByKey = new Map(before.map((object) => [catalogKey(object), object]));
  const afterByKey = new Map(after.map((object) => [catalogKey(object), object]));
  const additions = [...afterByKey.keys()].filter((key) => !beforeByKey.has(key));
  const removals = [...beforeByKey.keys()].filter((key) => !afterByKey.has(key));
  const removedStandingIndexes = new Set([
    "standing_entries_competition_edition_id_position_key",
    "standings_edition_position_idx",
    "standing_entries_internal_team_idx",
    "standing_entries_opponent_idx",
  ]);
  const importedTables = [
    "data_import_batches",
    "standing_snapshots",
    "standing_participant_crosswalk",
  ];
  const importedRelationPrefixes = [
    ...importedTables.map((table) => table + "_"),
    "standing_entries_snapshot_",
    "standing_crosswalk_",
    "standing_participant_crosswal_",
  ];
  const importedFunctions = [
    "guard_published_standing_entry_mutation(",
    "clone_standing_snapshot(",
    "publish_standing_snapshot(",
    "admin_create_roster_player(",
    "admin_update_roster_membership(",
    "admin_create_match(",
    "admin_update_match(",
  ];
  const routineObjectName = (object) =>
    object.object_name.startsWith(object.schema_name + ".")
      ? object.object_name.slice(object.schema_name.length + 1)
      : object.object_name;
  const allowedAddition = (object) =>
    (object.kind === "relation" &&
      object.schema_name === "public" &&
      (importedTables.includes(object.object_name) ||
        importedRelationPrefixes.some((prefix) => object.object_name.startsWith(prefix)))) ||
    (object.kind === "type" &&
      object.schema_name === "public" &&
      (object.detail === "c" || object.detail === "b") &&
      importedTables.some(
        (table) => object.object_name === table || object.object_name === "_" + table,
      )) ||
    (object.kind === "routine" &&
      object.schema_name === "public" &&
      importedFunctions.some((name) => routineObjectName(object).startsWith(name)));
  const allowedRemoval = (object) =>
    object.kind === "relation" &&
    object.schema_name === "public" &&
    object.detail === "i" &&
    removedStandingIndexes.has(object.object_name);
  for (const table of importedTables) {
    assert(
      afterByKey.has("relation\u0000public\u0000" + table + "\u0000r\u0000postgres"),
      "candidate migration omitted expected imported table " + table,
    );
  }
  for (const name of importedFunctions) {
    assert(
      [...afterByKey.values()].some(
        (object) =>
          object.kind === "routine" &&
          object.schema_name === "public" &&
          routineObjectName(object).startsWith(name),
      ),
      "candidate migration omitted expected imported function " + name,
    );
  }
  const unexpectedAdditions = additions
    .map((key) => afterByKey.get(key))
    .filter((object) => !allowedAddition(object));
  const unexpectedRemovals = removals
    .map((key) => beforeByKey.get(key))
    .filter((object) => !allowedRemoval(object));
  assert(
    additions.length > 0 && unexpectedAdditions.length === 0 && unexpectedRemovals.length === 0,
    "candidate migration catalog delta includes an object outside the reviewed MASTER 02 tables, indexes, and functions: " +
      JSON.stringify({ unexpectedAdditions, unexpectedRemovals }),
  );
  return additions.map((key) => afterByKey.get(key));
}

function assertSnapshotGrantors(snapshot, roleNames) {
  const missing = new Set();
  for (const section of ["tables", "column_acls", "owned_sequences", "functions", "default_acls"]) {
    for (const object of snapshot[section] || []) {
      for (const entry of object.entries || []) {
        if (!roleNames.has(entry.grantor)) missing.add(entry.grantor);
      }
    }
  }
  assert(
    missing.size === 0,
    "snapshot references missing ACL grantor roles: " + [...missing].join(", "),
  );
}

function assertEffectivePermissions(project) {
  const signature =
    "public.get_public_matches(text,public.match_status,uuid,uuid,timestamptz,timestamptz,text,integer,integer)";
  const result = query(
    project,
    [
      "select",
      " has_function_privilege('anon', '" + signature + "', 'EXECUTE'),",
      " has_function_privilege('authenticated', '" + signature + "', 'EXECUTE'),",
      " has_function_privilege('service_role', '" + signature + "', 'EXECUTE'),",
      " has_table_privilege('anon', 'public.t031_recovery_probe', 'SELECT'),",
      " has_table_privilege('authenticated', 'public.t031_recovery_probe', 'SELECT'),",
      " coalesce(p.proconfig @> array['statement_timeout=2s'], false)",
      "from pg_proc p where p.oid = '" + signature + "'::regprocedure;",
    ].join("\n"),
  );
  assert(
    result === "t|f|t|t|t|t",
    "effective function, test-table, or 2s timeout contract changed after candidate migration",
  );
}

function assertAdminFinalDatabaseState(project) {
  const protectedTables = [
    "media_assets",
    "seasons",
    "teams",
    "players",
    "staff_members",
    "competitions",
    "opponents",
    "venues",
    "article_categories",
    "partner_tiers",
    "team_seasons",
    "player_team_memberships",
    "team_staff_memberships",
    "competition_editions",
    "competition_team_entries",
    "matches",
    "standing_entries",
    "club_pages",
    "articles",
    "galleries",
    "gallery_media",
    "partners",
    "events",
    "site_settings",
    "redirects",
    "profiles",
    "roles",
    "capabilities",
    "role_capabilities",
    "user_roles",
    "data_import_batches",
    "standing_snapshots",
    "standing_participant_crosswalk",
    "homepage_versions",
    "admin_external_workflows",
  ];
  const tableArray =
    "array[" + protectedTables.map((table) => "'" + table + "'").join(",") + "]::text[]";
  const result = query(
    project,
    [
      "select",
      "  to_regclass('public.admin_external_workflows') is not null,",
      "  to_regclass('public.homepage_versions') is not null,",
      "  to_regprocedure('public.admin_hard_delete_record(text,uuid,text)') is not null,",
      "  has_function_privilege('authenticated', 'public.admin_hard_delete_record(text,uuid,text)', 'EXECUTE'),",
      "  not has_function_privilege('anon', 'public.admin_hard_delete_record(text,uuid,text)', 'EXECUTE'),",
      "  not exists (",
      "    select 1 from unnest(" + tableArray + ") as protected(table_name)",
      "    where has_table_privilege('service_role', 'public.' || quote_ident(table_name), 'DELETE')",
      "       or has_table_privilege('service_role', 'public.' || quote_ident(table_name), 'TRUNCATE')",
      "  ),",
      "  not has_table_privilege('service_role', 'public.audit_log', 'INSERT'),",
      "  not has_table_privilege('service_role', 'public.audit_log', 'UPDATE'),",
      "  not has_table_privilege('service_role', 'public.audit_log', 'DELETE'),",
      "  not has_table_privilege('service_role', 'public.audit_log', 'TRUNCATE'),",
      "  exists (select 1 from pg_trigger where tgrelid='public.matches'::regclass and tgname='matches_audit_mutation' and tgenabled <> 'D'),",
      "  exists (select 1 from pg_trigger where tgrelid='public.homepage_versions'::regclass and tgname='homepage_versions_audit_mutation' and tgenabled <> 'D'),",
      "  exists (select 1 from pg_trigger where tgrelid='public.admin_external_workflows'::regclass and tgname='admin_external_workflows_audit_mutation' and tgenabled <> 'D'),",
      "  exists (select 1 from pg_trigger where tgrelid='public.audit_log'::regclass and tgname='audit_log_immutable' and tgenabled <> 'D'),",
      "  exists (select 1 from pg_trigger where tgrelid='public.standing_entries'::regclass and tgname='standing_entries_immutable_published' and tgenabled <> 'D'),",
      "  exists (select 1 from pg_trigger where tgrelid='public.standing_entries'::regclass and tgname='standing_entries_set_updated_at' and tgenabled <> 'D');",
    ].join("\n"),
  );
  assert(
    result === "t|t|t|t|t|t|t|t|t|t|t|t|t|t|t|t",
    "ADMIN FINAL migration history, hard-delete boundary, or append-only audit contract failed: " +
      result,
  );
}

function assertPublishedStandingRemainsImmutable(project) {
  let commandError;
  try {
    dockerExec(
      databaseContainer(project.id),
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
        [
          "begin;",
          "update public.standing_entries set position = position",
          "where id = (",
          "  select se.id from public.standing_entries se",
          "  join public.standing_snapshots ss on ss.id = se.snapshot_id",
          "  where ss.is_published limit 1",
          ");",
          "rollback;",
        ].join("\n"),
      ],
      { label: "migration probe of published snapshot immutability" },
    );
  } catch (error) {
    commandError = String(error);
  }
  assert(
    commandError?.includes("published standing snapshots are immutable"),
    "ADMIN FINAL weakened the published standing snapshot immutability guard",
  );
}

function syntheticDataSnapshot(project) {
  const migrationColumns = {
    standing_entries: ["snapshot_id", "updated_at"],
    matches: ["import_batch_id"],
    player_team_memberships: ["import_batch_id"],
    partners: ["import_batch_id"],
  };
  const rows = SYNTHETIC_DATA_TABLES.map((table) => {
    const rowData = (migrationColumns[table] || []).reduce(
      (expression, column) => "(" + expression + " - '" + column + "')",
      "to_jsonb(row_data)",
    );
    const expectedLeadershipFilter =
      table === "staff_members"
        ? " where slug not in ('pavel-kosik', 'otakar-nemecek', 'otomar-nemecek')"
        : table === "team_staff_memberships"
          ? " where not exists (select 1 from public.staff_members as imported_staff where imported_staff.id = row_data.staff_member_id and imported_staff.slug in ('pavel-kosik', 'otakar-nemecek', 'otomar-nemecek'))"
          : "";
    return (
      "select 'public." +
      table +
      "'::text as table_name, count(*)::bigint as row_count, " +
      "md5(coalesce(jsonb_agg(" +
      rowData +
      " order by " +
      rowData +
      "::text)::text, '[]')) as digest " +
      "from public." +
      table +
      " as row_data" +
      expectedLeadershipFilter
    );
  });
  return parseRecoveryJson(
    query(
      project,
      "select coalesce(jsonb_agg(to_jsonb(snapshot) order by table_name), '[]'::jsonb)::text from (" +
        rows.join(" union all ") +
        ") as snapshot;",
    ),
    "synthetic application data integrity snapshot",
  );
}

function assertMaster03ContentState(project) {
  const result = parseRecoveryJson(
    query(
      project,
      [
        "select jsonb_build_object(",
        " 'leadership_staff', (select count(*) from public.staff_members where slug in ('pavel-kosik', 'otomar-nemecek') and publication_status = 'published'),",
        " 'leadership_mapping', (select count(*) from public.team_staff_memberships membership join public.staff_members staff on staff.id = membership.staff_member_id join public.team_seasons team_season on team_season.id = membership.team_season_id join public.teams team on team.id = team_season.team_id join public.seasons season on season.id = team_season.season_id where ((staff.slug = 'pavel-kosik' and membership.role_key = 'president') or (staff.slug = 'otomar-nemecek' and membership.role_key = 'honorary_president')) and membership.status = 'active' and team.slug = 'a-tym' and season.slug = '2026-27'),",
        " 'archived_typo', (select count(*) from public.staff_members where slug = 'otakar-nemecek' and publication_status = 'archived'),",
        " 'active_typo_memberships', (select count(*) from public.team_staff_memberships membership join public.staff_members staff on staff.id = membership.staff_member_id where staff.slug = 'otakar-nemecek' and membership.status = 'active'),",
        " 'preserved_legacy_entries', (select count(*) from public.standing_entries where competition_edition_id = '30000000-0000-4000-8000-000000000006' and team_season_id = '30000000-0000-4000-8000-000000000003' and position = 1 and played = 2 and won = 1 and drawn = 0 and lost = 1 and goals_for = 3 and goals_against = 2 and points = 3 and is_public and snapshot_id is not null),",
        " 'legacy_batches', (select count(*) from public.data_import_batches where source_key = 'legacy-standing-entries-30000000-0000-4000-8000-000000000006' and source_file_name = 'UNKNOWN legacy standing_entries' and source_sha256 is null and source_captured_at_local is null and source_timezone is null and review_status = 'legacy_unknown' and not independently_verified and not live_synchronized),",
        " 'legacy_snapshots', (select count(*) from public.standing_snapshots snapshot join public.data_import_batches batch on batch.id = snapshot.import_batch_id where snapshot.competition_edition_id = '30000000-0000-4000-8000-000000000006' and snapshot.contract_version = 1 and snapshot.is_published and not snapshot.is_archived and batch.source_key = 'legacy-standing-entries-30000000-0000-4000-8000-000000000006')",
        ")::text;",
      ].join("\n"),
    ),
    "MASTER 02 migration data contract",
  );
  assert(
    result.leadership_staff === 2 &&
      result.leadership_mapping === 2 &&
      result.archived_typo === 1 &&
      result.active_typo_memberships === 0 &&
      result.preserved_legacy_entries === 1 &&
      result.legacy_batches === 1 &&
      result.legacy_snapshots === 1,
    "MASTER 03 migrations did not preserve legacy standing data and apply the owner-confirmed leadership mapping",
  );
}

function schemaDigest(project, localName) {
  const dbName = databaseContainer(project.id);
  const remote = "/tmp/" + localName;
  // ACLs are compared from structured catalog snapshots before this DDL-only fingerprint.
  dockerExec(
    dbName,
    [
      "pg_dump",
      "-U",
      "postgres",
      "-d",
      "postgres",
      "--schema-only",
      "--no-owner",
      "--no-privileges",
      "-f",
      remote,
    ],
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

function restoreSnapshotInto(restoreDb, sourceRollbackSnapshot) {
  // The archive emits positive ACL grants but no revokes against custom defaults.
  // Suppress inherited defaults while pg_restore creates objects, then restore the captured ACLs.
  const suppressInheritedDefaults = () =>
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
        "-c",
        [
          "ALTER DEFAULT PRIVILEGES FOR ROLE postgres REVOKE ALL ON TABLES FROM PUBLIC, anon, authenticated, service_role;",
          "ALTER DEFAULT PRIVILEGES FOR ROLE postgres REVOKE ALL ON SEQUENCES FROM PUBLIC, anon, authenticated, service_role;",
          "ALTER DEFAULT PRIVILEGES FOR ROLE postgres REVOKE ALL ON FUNCTIONS FROM PUBLIC, anon, authenticated, service_role;",
          "ALTER DEFAULT PRIVILEGES FOR ROLE postgres IN SCHEMA public REVOKE ALL ON TABLES FROM PUBLIC, anon, authenticated, service_role;",
          "ALTER DEFAULT PRIVILEGES FOR ROLE postgres IN SCHEMA public REVOKE ALL ON SEQUENCES FROM PUBLIC, anon, authenticated, service_role;",
          "ALTER DEFAULT PRIVILEGES FOR ROLE postgres IN SCHEMA public REVOKE ALL ON FUNCTIONS FROM PUBLIC, anon, authenticated, service_role;",
        ].join("\n"),
      ],
      { label: "suppress inherited application defaults during archive restore" },
    );
  const restoreSourceDefaults = () => {
    const sql = buildDefaultAclRestoreSql(sourceRollbackSnapshot.default_acls);
    if (!sql) return;
    dockerExec(
      restoreDb,
      ["psql", "-X", "-v", "ON_ERROR_STOP=1", "-U", "postgres", "-d", "postgres", "-c", sql],
      { label: "restore source application defaults after archive restore" },
    );
  };

  restoreInDependencyOrder({
    restoreRoles: () => {
      activeStage = "restore synthetic PostgreSQL role from baseline snapshot";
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
        { label: "restore synthetic PostgreSQL role from baseline snapshot" },
      );
    },
    restoreAuth: () => {
      activeStage = "restore Auth from baseline snapshot";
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
      activeStage = "restore PostgreSQL from baseline snapshot";
      copyIntoContainer(
        restoreDb,
        join(BACKUP_ROOT, "restore.list"),
        "/tmp/restore.list",
        "copy PostgreSQL restore selection",
      );
      restoreWithTemporaryDefaultAcl({
        prepare: suppressInheritedDefaults,
        restore: () =>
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
            { label: "restore PostgreSQL schema, grants, RLS, and data from snapshot" },
          ),
        restoreDefaults: restoreSourceDefaults,
      });
    },
  });
}

const hashBackupFile = (name) => hashFile(join(BACKUP_ROOT, name));

function verifyManifest() {
  verifyRecoveryManifest(
    readFileSync(join(BACKUP_ROOT, MANIFEST_NAME), "utf8"),
    manifestDigest,
    hashBackupFile,
  );
}

function writeManifest() {
  const contents = recoveryManifest(hashBackupFile);
  manifestDigest = createHash("sha256").update(contents).digest("hex");
  writeFileSync(join(BACKUP_ROOT, MANIFEST_NAME), contents, "utf8");
  verifyManifest();
}

function runRlsProbe(project, userId) {
  const queryRows =
    "SELECT count(*) FROM public.t031_recovery_probe WHERE payload='synthetic-only';";
  const nonOwner = randomUUID();
  const setIdentity = (id) => [
    "SET LOCAL request.jwt.claim.sub='" + id + "';",
    "SET LOCAL request.jwt.claims='" + JSON.stringify({ sub: id, role: "authenticated" }) + "';",
  ];
  const sql = [
    "BEGIN;",
    "SET LOCAL request.jwt.claim.sub='';",
    "SET LOCAL request.jwt.claims='{}';",
    "SET LOCAL ROLE anon;",
    queryRows,
    "RESET ROLE;",
    ...setIdentity(userId),
    "SET LOCAL ROLE authenticated;",
    queryRows,
    "RESET ROLE;",
    ...setIdentity(nonOwner),
    "SET LOCAL ROLE authenticated;",
    queryRows,
    "ROLLBACK;",
  ].join("\n");
  const values = query(project, sql).split(/\s+/).filter(Boolean);
  assert(
    values.join(",") === "0,1,0",
    "RLS row visibility mismatch for anonymous, owner, or non-owner",
  );
}

function api(project, mode, input) {
  return runRecoveryApi({
    docker,
    projectId: project.id,
    networkId: project.networkId,
    mode,
    input,
  });
}

function publishSummary(lines) {
  if (LOCAL_SYNTHETIC) return;
  const summary = process.env.GITHUB_STEP_SUMMARY;
  if (summary) appendFileSync(summary, lines.join("\n") + "\n", "utf8");
}

async function main() {
  if (LOCAL_SYNTHETIC) {
    assert(
      process.env.GITHUB_ACTIONS !== "true",
      "local synthetic mode cannot run inside GitHub Actions",
    );
    assert(!process.env.GITHUB_EVENT_PATH, "local synthetic mode cannot consume a GitHub event");
    assert(
      /^\d+$/.test(RUN_ID || "") && /^\d+$/.test(RUN_ATTEMPT),
      "invalid local synthetic run identity",
    );
    localPortBase = await chooseLocalPortBase();
    console.log(
      `[T035] local synthetic recovery uses loopback port block ${localPortBase}-${localPortBase + 3}`,
    );
  } else {
    assert(
      process.env.GITHUB_ACTIONS === "true" && process.env.RUNNER_ENVIRONMENT === "github-hosted",
      "recovery script must run on a GitHub Actions runner",
    );
    assert(
      /^\d+$/.test(RUN_ID || "") && /^\d+$/.test(RUN_ATTEMPT),
      "invalid GitHub Actions run identity",
    );
    assert(process.env.GITHUB_EVENT_NAME === "pull_request", "unexpected recovery workflow event");
    const checkoutSha = run("git", ["rev-parse", "HEAD"]).trim();
    const event = parseRecoveryJson(
      readFileSync(process.env.GITHUB_EVENT_PATH, "utf8"),
      "workflow event",
    );
    assertFullRecoveryApproval(event, checkoutSha);
    console.log("[T031] approved checkout SHA=" + checkoutSha);
  }
  assert(!existsSync(WORK_ROOT), "isolated runner work directory already exists");
  assert(WORK_ROOT.startsWith(RUNNER_TEMP + sep), "temporary directory escaped RUNNER_TEMP");
  mkdirSync(WORK_ROOT);
  workspaceCreated = true;
  mkdirSync(STORAGE_ROOT, { recursive: true });
  mkdirSync(DIAGNOSTIC_ROOT, { recursive: true });

  console.log("[T031] Supabase CLI " + run("supabase", ["--version"]).trim());
  sourceProject = writeProject(SOURCE_ID);
  restoreProject = writeProject(RESTORE_ID, false);
  assertRecoveryClean(projectResources(sourceProject));
  assertRecoveryClean(projectResources(restoreProject));
  activeStage = "loopback-bound source and restore network creation";
  createLoopbackNetwork(sourceProject);
  createLoopbackNetwork(restoreProject);

  activeStage = "source Supabase stack startup and migration initialization";
  sourceProject.startAttempted = true;
  // The recovery gate exercises PostgreSQL, Kong, Auth, REST, and Storage only.
  // Keep unrelated services out of both source and restore startup to reduce CI load.
  const startArgs = [
    "start",
    "--exclude",
    "studio,mailpit,realtime,edge-runtime,logflare,vector,postgres-meta,supavisor",
    "--debug",
  ];
  try {
    cli(sourceProject, startArgs, "source Supabase startup");
  } catch (error) {
    let serviceSummary = "unavailable";
    try {
      serviceSummary = getLocalServiceSummary(sourceProject.id) || "no containers found";
    } catch {
      // Keep diagnostic failures separate from the startup error.
    }
    throw new Error(
      (error?.message || "source Supabase startup failed") + "; service states: " + serviceSummary,
    );
  }
  activeStage = "source network and loopback verification";
  collectTopology(sourceProject);

  activeStage = "synthetic schema migration";
  cli(sourceProject, ["db", "reset", "--local", "--yes"], "synthetic source migration reset");
  assert(
    query(sourceProject, "SELECT to_regclass('public.t031_recovery_probe') IS NOT NULL;") === "t",
    "synthetic source migration did not create its probe table",
  );
  applySql(
    sourceProject,
    readFileSync(
      join(PROJECT_ROOT, "supabase", "fixtures", "t031_master02_recovery_pre_migration.sql"),
      "utf8",
    ),
    "load representative pre-MASTER-02 recovery data before export",
  );

  activeStage = "synthetic Auth and Storage source";
  const email = "t031-" + RUN_ID + "-" + RUN_ATTEMPT + "@example.invalid";
  const password = randomBytes(36).toString("base64url") + "aA7!";
  const sourceTopology = collectTopology(sourceProject);
  const { userId, bytes, sha256 } = api(sourceProject, "source", {
    ...getStatus(sourceProject),
    email,
    password,
  });
  const fixturePath = join(STORAGE_ROOT, OBJECT);
  writeFileSync(fixturePath, Buffer.from(bytes, "base64"));
  assert(hashFile(fixturePath) === sha256, "source SDK bytes did not match the downloaded SHA-256");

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

  const storageRecord = parseRecoveryJson(
    query(sourceProject, storageMetadataSql()),
    "source Storage inventory",
  );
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
  const sourceRollbackSnapshot = rollbackSnapshot(sourceProject);
  assert(
    !sourceSnapshot.defaultAcls.some(
      (entry) =>
        entry.owner === "postgres" &&
        entry.schema === "public" &&
        entry.objectType === "r" &&
        /(?:^|,)(?:anon|authenticated)=/.test(entry.acl || ""),
    ),
    "main baseline unexpectedly retained postgres public-table defaults for anon or authenticated",
  );
  assert(
    sourceRollbackSnapshot.tables.every((table) => table.owner === "postgres"),
    "synthetic application table ACL normalization expects postgres ownership",
  );
  const sourceRoleNames = roleNames(sourceProject);
  const sourceCatalog = catalogInventory(sourceProject);
  const sourceSyntheticData = syntheticDataSnapshot(sourceProject);
  assertSnapshotGrantors(sourceRollbackSnapshot, sourceRoleNames);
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
  restoreProject.startAttempted = true;
  cli(restoreProject, startArgs, "isolated restore Supabase startup");
  const restoreTopology = collectTopology(restoreProject);
  assert(
    JSON.stringify(sourceTopology.images) === JSON.stringify(restoreTopology.images),
    "source and target service image identities differ",
  );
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
  restoreSnapshotInto(restoreDb, sourceRollbackSnapshot);

  activeStage = "restart and verify restored services";
  cli(restoreProject, ["start"], "restart restored Supabase services");
  const restartedServices = startStoppedServices(RESTORE_ID);
  console.log("[T031] explicitly restarted stopped non-database containers=" + restartedServices);
  const restoreRuntime = await waitForLocalStatus(restoreProject);
  activeStage = "verify restored PostgreSQL parity";
  const afterRestart = collectTopology(restoreProject);
  assert(
    JSON.stringify(restoreTopology.images) === JSON.stringify(afterRestart.images),
    "target service images changed after restart",
  );
  assert(
    !sourceTopology.volumes.some((name) => afterRestart.volumes.includes(name)),
    "restored stack shares a source volume",
  );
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
  logSnapshotDifferences("restored PostgreSQL parity", sourceSnapshot, targetSnapshot);
  assert(
    JSON.stringify(canonicalRecoverySnapshot(sourceSnapshot)) ===
      JSON.stringify(canonicalRecoverySnapshot(targetSnapshot)),
    "PostgreSQL role, table/default grant, RLS, event-trigger, Auth/app migration-history, or probe-row parity mismatch",
  );
  const restoredRollbackSnapshot = rollbackSnapshot(restoreProject);
  const earlyAclDifferences = recoverySnapshotDifferencePaths(
    sourceRollbackSnapshot,
    restoredRollbackSnapshot,
    16,
  );
  if (earlyAclDifferences.count > 0) {
    const aclSummary = rollbackAclDifferenceSummary(
      sourceRollbackSnapshot,
      restoredRollbackSnapshot,
    );
    console.error(
      `[T035] ACL catalog differences=${earlyAclDifferences.count}; decoded entry differences=${aclSummary.semanticCount}; raw ACL serialization-only=${aclSummary.rawTextOnlyCount}; semantic details=${JSON.stringify(aclSummary.objects)}`,
    );
  }
  assert(
    JSON.stringify(normalizedRollbackSnapshot(sourceRollbackSnapshot)) ===
      JSON.stringify(normalizedRollbackSnapshot(restoredRollbackSnapshot)),
    "restored normalized owners, ACL entries, memberships, default ACL, or grantors differ from the fresh baseline",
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

  runRlsProbe(restoreProject, userId);
  activeStage = "verify restored Auth and restore Storage through internal Kong";
  const result = api(restoreProject, "restore", {
    ...restoreRuntime,
    email,
    password,
    userId,
    storage: { ...storageRecord, bytes: readFileSync(fixturePath).toString("base64") },
  });
  console.log(
    "[T031] internal Kong readiness samples=" +
      result.ready.samples +
      " elapsed=" +
      result.ready.elapsedMs +
      "ms",
  );
  console.log("[T031] Auth lookup, password login and sign-out PASS");
  console.log(
    "[T031] anonymous Storage download denied; HTTP=" +
      result.denial.status +
      " code=" +
      result.denial.code,
  );
  const targetStorage = parseRecoveryJson(
    query(restoreProject, storageMetadataSql()),
    "target Storage inventory",
  );
  assert(
    JSON.stringify(stableBucket(storageRecord)) === JSON.stringify(stableBucket(targetStorage)),
    "Storage bucket metadata parity mismatch",
  );
  assert(
    JSON.stringify(stableObject(storageRecord)) === JSON.stringify(stableObject(targetStorage)),
    "Storage object metadata or owner parity mismatch",
  );
  assert(hashFile(fixturePath) === result.sha256, "Storage object SHA-256 changed after restore");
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

  activeStage = "fresh rollback baseline and restored data verification";
  const restoredRoleNames = roleNames(restoreProject);
  assert(
    JSON.stringify([...sourceRoleNames].sort()) === JSON.stringify([...restoredRoleNames].sort()),
    "restored role catalog differs from the fresh synthetic baseline",
  );
  assertSnapshotGrantors(restoredRollbackSnapshot, restoredRoleNames);
  const restoredCatalog = catalogInventory(restoreProject);
  assert(
    JSON.stringify(sourceCatalog) === JSON.stringify(restoredCatalog),
    "restored non-system catalog differs from the fresh baseline",
  );
  const restoredSyntheticData = syntheticDataSnapshot(restoreProject);
  assert(
    JSON.stringify(sourceSyntheticData) === JSON.stringify(restoredSyntheticData),
    "restored synthetic application fixture data failed count/digest integrity",
  );
  console.log(
    "[T035] fresh rollback baseline, normalized grants/grantors, role catalog, and synthetic application data integrity=PASS",
  );

  activeStage =
    "apply MASTER 02 and MASTER 03 migrations through Supabase CLI to the restored main baseline";
  stageCandidateMigrations(restoreProject);
  cli(restoreProject, ["migration", "up", "--local"], "apply candidate MASTER 02/03 migrations");
  const migratedSnapshot = snapshotSql(restoreProject);
  const migratedVersions = new Set(
    migratedSnapshot.migrations.map((migration) => migration.version),
  );
  for (const migration of CANDIDATE_MIGRATIONS) {
    assert(
      migratedVersions.has(migration.slice(0, 14)),
      "candidate migration history is missing " + migration.slice(0, 14),
    );
  }
  const migratedRoles = roleNames(restoreProject);
  assert(
    JSON.stringify([...sourceRoleNames].sort()) === JSON.stringify([...migratedRoles].sort()),
    "candidate migrations unexpectedly changed the role catalog",
  );
  const migratedRollbackSnapshot = rollbackSnapshot(restoreProject);
  assertSnapshotGrantors(migratedRollbackSnapshot, migratedRoles);
  const migratedCatalog = catalogInventory(restoreProject);
  assertCandidateCatalogDelta(restoredCatalog, migratedCatalog);
  assertEffectivePermissions(restoreProject);
  runRlsProbe(restoreProject, userId);
  const postMigrationApi = api(restoreProject, "verify", {
    ...restoreRuntime,
    email,
    password,
    userId,
    storage: { ...storageRecord, bytes: readFileSync(fixturePath).toString("base64") },
  });
  assert(
    postMigrationApi.sha256 === sha256,
    "synthetic identity login or Storage owner/anonymous permission check failed after candidate migrations",
  );
  const migratedSyntheticData = syntheticDataSnapshot(restoreProject);
  const changedSyntheticTables = sourceSyntheticData.flatMap((sourceTable, index) => {
    const migratedTable = migratedSyntheticData[index];
    return sourceTable.row_count === migratedTable.row_count &&
      sourceTable.digest === migratedTable.digest
      ? []
      : [
          {
            table: sourceTable.table_name,
            sourceRows: sourceTable.row_count,
            migratedRows: migratedTable.row_count,
          },
        ];
  });
  assert(
    changedSyntheticTables.length === 0,
    "candidate migrations changed synthetic application data: " +
      JSON.stringify(changedSyntheticTables),
  );
  assertMaster03ContentState(restoreProject);
  console.log(
    "[MASTER 03] corrected public leadership, explicit legacy provenance, RLS/Auth/Storage, and unrelated data preservation=PASS",
  );

  activeStage = "apply ADMIN FINAL migration after its MASTER 02/03 dependencies";
  stagePostCandidateMigrations(restoreProject);
  cli(restoreProject, ["migration", "up", "--local"], "apply ADMIN FINAL migration");
  const adminFinalSnapshot = snapshotSql(restoreProject);
  assert(
    adminFinalSnapshot.migrations.some((migration) => migration.version === "20261209210442"),
    "ADMIN FINAL migration history is missing 20261209210442",
  );
  for (const migrationName of POST_CANDIDATE_MIGRATIONS) {
    const version = migrationName.slice(0, 14);
    assert(
      adminFinalSnapshot.migrations.some((migration) => migration.version === version),
      "post-candidate migration history is missing " + version,
    );
  }
  assertAdminFinalDatabaseState(restoreProject);
  assertPublishedStandingRemainsImmutable(restoreProject);
  assertEffectivePermissions(restoreProject);
  runRlsProbe(restoreProject, userId);
  const adminFinalApi = api(restoreProject, "verify", {
    ...restoreRuntime,
    email,
    password,
    userId,
    storage: { ...storageRecord, bytes: readFileSync(fixturePath).toString("base64") },
  });
  assert(
    adminFinalApi.sha256 === sha256,
    "synthetic identity login or Storage owner/anonymous permission check failed after ADMIN FINAL",
  );
  const adminBackfillAuditCount = Number(
    query(
      restoreProject,
      [
        "select count(*) from public.audit_log",
        "where resource_type in ('competition_team_entries', 'matches', 'standing_entries', 'standing_participant_crosswalk')",
        "  and action = 'update' and metadata->'changed_columns' ? 'season_id';",
      ].join("\n"),
    ),
  );
  assert(
    adminBackfillAuditCount > 0,
    "ADMIN FINAL season-link backfill did not write transaction-coupled audit rows",
  );
  const adminFinalData = syntheticDataSnapshot(restoreProject);
  const changedAdminFinalCounts = migratedSyntheticData.flatMap((sourceTable, index) => {
    const migratedTable = adminFinalData[index];
    return sourceTable.table_name === "public.audit_log" ||
      sourceTable.row_count === migratedTable.row_count
      ? []
      : [
          {
            table: sourceTable.table_name,
            beforeRows: sourceTable.row_count,
            afterRows: migratedTable.row_count,
          },
        ];
  });
  assert(
    changedAdminFinalCounts.length === 0,
    "ADMIN FINAL migration changed synthetic application row counts: " +
      JSON.stringify(changedAdminFinalCounts),
  );
  console.log(
    "[ADMIN FINAL] ordered migration replay, service-role DELETE/TRUNCATE denial, atomic backfill audit, and synthetic row preservation=PASS",
  );

  activeStage = "prepare synthetic snapshot rollback";
  verifyManifest();
  api(restoreProject, "purge-storage", {
    ...restoreRuntime,
    email,
    password,
    userId,
  });
  assert(
    query(restoreProject, "SELECT count(*) FROM storage.buckets WHERE id='" + BUCKET + "';") ===
      "0" &&
      query(
        restoreProject,
        "SELECT count(*) FROM storage.objects WHERE bucket_id='" + BUCKET + "';",
      ) === "0",
    "synthetic Storage fixture was not safely removed before snapshot rollback",
  );
  removeCandidateMigrations(restoreProject);
  activeStage = "reset candidate stack to the captured baseline";
  const rollbackDb = prepareRestoreTarget({
    writeMigration: () => writeSyntheticMigration(restoreProject),
    resetDatabase: () =>
      cli(
        restoreProject,
        ["db", "reset", "--local", "--yes"],
        "reset isolated target to the captured pre-candidate baseline",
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
        "copy fresh synthetic baseline archive for snapshot rollback",
      ),
  });
  const rollbackTargetTriggers = eventTriggerSnapshot(restoreProject);
  writeRestoreList(rollbackDb, sourceSnapshot.eventTriggers, rollbackTargetTriggers);
  verifyManifest();
  restoreSnapshotInto(rollbackDb, sourceRollbackSnapshot);
  cli(restoreProject, ["start"], "restart Supabase services after snapshot rollback");
  startStoppedServices(RESTORE_ID);
  const rollbackRuntime = await waitForLocalStatus(restoreProject);

  activeStage = "verify synthetic snapshot rollback integrity and access";
  const rolledBackSnapshot = snapshotSql(restoreProject);
  logSnapshotDifferences("snapshot rollback parity", sourceSnapshot, rolledBackSnapshot);
  assert(
    JSON.stringify(canonicalRecoverySnapshot(sourceSnapshot)) ===
      JSON.stringify(canonicalRecoverySnapshot(rolledBackSnapshot)),
    "snapshot rollback did not restore the exact fresh baseline role, grant, RLS, migration, and probe state",
  );
  assert(
    sourceSchemaDigest === schemaDigest(restoreProject, "rollback-schema.sql"),
    "snapshot rollback schema fingerprint differs from the fresh baseline",
  );
  const rolledBackRoles = roleNames(restoreProject);
  assert(
    JSON.stringify([...sourceRoleNames].sort()) === JSON.stringify([...rolledBackRoles].sort()),
    "snapshot rollback left a role created after the captured baseline",
  );
  const rolledBackAclSnapshot = rollbackSnapshot(restoreProject);
  assertSnapshotGrantors(rolledBackAclSnapshot, rolledBackRoles);
  assert(
    JSON.stringify(normalizedRollbackSnapshot(sourceRollbackSnapshot)) ===
      JSON.stringify(normalizedRollbackSnapshot(rolledBackAclSnapshot)),
    "snapshot rollback ACL/default ACL/grantor state differs from the fresh baseline",
  );
  const rolledBackCatalog = catalogInventory(restoreProject);
  assert(
    JSON.stringify(sourceCatalog) === JSON.stringify(rolledBackCatalog),
    "snapshot rollback left candidate indexes or unexpected catalog objects",
  );
  const rolledBackSyntheticData = syntheticDataSnapshot(restoreProject);
  assert(
    JSON.stringify(sourceSyntheticData) === JSON.stringify(rolledBackSyntheticData),
    "snapshot rollback synthetic application data failed count/digest integrity",
  );
  runRlsProbe(restoreProject, userId);
  const rolledBackApi = api(restoreProject, "restore", {
    ...rollbackRuntime,
    email,
    password,
    userId,
    storage: { ...storageRecord, bytes: readFileSync(fixturePath).toString("base64") },
  });
  assert(rolledBackApi.sha256 === sha256, "Storage bytes changed after snapshot rollback");
  const rolledBackStorage = parseRecoveryJson(
    query(restoreProject, storageMetadataSql()),
    "post-rollback Storage inventory",
  );
  assert(
    JSON.stringify(stableBucket(storageRecord)) ===
      JSON.stringify(stableBucket(rolledBackStorage)) &&
      JSON.stringify(stableObject(storageRecord)) ===
        JSON.stringify(stableObject(rolledBackStorage)),
    "Storage metadata, owner, or permissions changed after snapshot rollback",
  );
  verifyManifest();
  console.log(
    "[T035] snapshot rollback: fresh baseline, no new roles/catalog objects, grantors valid, Auth login, RLS, Storage bytes/owner/anonymous denial=PASS",
  );

  activeStage = "final manifest verification";
  verifyManifest();
  console.log(
    "[T031] Auth, Storage API, PostgreSQL schema, roles, table/default grants, RLS, and migration history parity=PASS",
  );
  console.log(
    "[T031] Storage bytes, bucket settings, owner, MIME, size, cache-control, and user metadata parity=PASS",
  );
  console.log("[T031] source project=" + SOURCE_ID + " restore project=" + RESTORE_ID);
  console.log("[T031] backup artifacts were temporary; no artifact upload is configured");
}

function cleanup() {
  const failures = [];
  const step = (label, action) => {
    try {
      action();
    } catch {
      failures.push(label);
    }
  };
  for (const project of [restoreProject, sourceProject]) {
    if (!project?.networkCreated) continue;
    if (project.startAttempted) {
      step("SDK worker", () => {
        const name = "t031-api-" + project.id;
        if (projectContainers(project.id).includes(name)) docker(["rm", "-f", name]);
      });
      step("Supabase stop", () =>
        cli(project, ["stop", "--no-backup", "--project-id", project.id], "cleanup isolated stack"),
      );
    }
    step("project network", () => {
      if (projectResources(project).network) docker(["network", "rm", project.networkId]);
    });
    step("Docker inventory", () => assertRecoveryClean(projectResources(project)));
  }
  if (workspaceCreated) {
    step("work directory", () => {
      assert(WORK_ROOT.startsWith(RUNNER_TEMP + sep), "cleanup path outside runner");
      rmSync(WORK_ROOT, { recursive: true, force: true });
      assert(!existsSync(WORK_ROOT), "work directory remains");
    });
  }
  assert(failures.length === 0, "cleanup failed for " + failures.join(", "));
}

let failure;
try {
  await main();
} catch (error) {
  failure = activeStage + ": " + (error?.message || "unknown failure");
}
try {
  cleanup();
  if (workspaceCreated)
    console.log("[T031] cleanup PASS: containers, networks, volumes and work directory absent");
} catch (error) {
  failure = [failure, error.message].filter(Boolean).join(" | ");
}

if (failure) {
  console.error("[T031] BLOCKED at " + failure);
  publishSummary(["## T031 synthetic backup/restore", "", "- Result: **BLOCKED** at " + failure]);
  process.exitCode = 1;
} else {
  publishSummary([
    "## T031 synthetic backup/restore",
    "",
    "- Result: **PASS** for the synthetic CI scope.",
    "- Source and target Docker resources were disjoint. All published ports bound to loopback.",
    "- PostgreSQL schema, roles, grants, RLS, policies, triggers, migration history and data matched.",
    "- Restored Auth identity, password login and sign-out worked through internal Kong.",
    "- Private Storage bytes and metadata matched. Anonymous download was denied.",
    "- SHA-256 manifest verified before and after restore: " + manifestDigest + ".",
    "- Cleanup verified for Docker resources and the temporary work directory.",
    "- Scope: synthetic CI only. Production recovery is a separate gate.",
  ]);
}
