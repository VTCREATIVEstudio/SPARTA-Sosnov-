import { createClient } from "@supabase/supabase-js";
import { existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve, sep } from "node:path";
import { randomBytes } from "node:crypto";
import { spawnSync } from "node:child_process";
import {
  captureFetchError,
  formatApiTransportFailure,
  formatLocalServiceSummary,
  runApiCall,
  stoppedNonDatabaseContainers,
} from "./t031-recovery-restore.mjs";

const RUN_ID = process.env.GITHUB_RUN_ID;
const RUN_ATTEMPT = process.env.GITHUB_RUN_ATTEMPT || "1";
const PROJECT_ID = "t031-auth-ready-" + RUN_ID + "-" + RUN_ATTEMPT;
const NETWORK_ID = PROJECT_ID + "-net";
const RUNNER_TEMP = resolve(process.env.RUNNER_TEMP || tmpdir());
const PROJECT_DIR = resolve(RUNNER_TEMP, PROJECT_ID);
const PROJECT_ROOT = process.cwd();
const SENSITIVE_ENV = /^(SUPABASE_|DATABASE_URL$|PG|POSTGRES_)/i;

let networkCreated = false;
let projectCreated = false;
let lastFetchError;
let activeStage = "preflight";

function isolatedCliEnvironment() {
  const env = { ...process.env };
  for (const key of Object.keys(env)) if (SENSITIVE_ENV.test(key)) delete env[key];
  return env;
}

function assert(condition, message) {
  if (!condition) throw new Error(message);
}

function run(command, args, options = {}) {
  const env = options.env || process.env;
  const result = spawnSync(command, args, {
    cwd: options.cwd || PROJECT_ROOT,
    env,
    encoding: "utf8",
    maxBuffer: 16 * 1024 * 1024,
    windowsHide: true,
    stdio: ["ignore", "pipe", "pipe"],
  });
  if (result.error || result.status !== 0) {
    throw new Error((options.label || command) + " failed; exit=" + String(result.status));
  }
  return result.stdout || "";
}

function docker(args, options = {}) {
  return run("docker", args, { ...options, label: options.label || "Docker " + args[0] });
}

function makeProject() {
  assert(/^\d+$/.test(RUN_ID || ""), "GitHub Actions run id is missing");
  assert(!existsSync(PROJECT_DIR), "isolated Auth readiness directory already exists");
  assert(PROJECT_DIR.startsWith(RUNNER_TEMP + sep), "temporary directory escaped RUNNER_TEMP");
  const migrationsDir = join(PROJECT_DIR, "supabase", "migrations");
  mkdirSync(migrationsDir, { recursive: true });
  projectCreated = true;

  let config = readFileSync(join(PROJECT_ROOT, "supabase", "config.toml"), "utf8");
  config = config.replace(/^project_id\s*=.*$/m, 'project_id = "' + PROJECT_ID + '"');
  const seedPattern = /(\[db\.seed\][\s\S]*?\nenabled\s*=\s*)true/;
  assert(
    seedPattern.test(config),
    "repository local config did not contain the expected seed guard",
  );
  config = config.replace(seedPattern, "$1false");
  assert(!/https:\/\/[a-z0-9-]+\.supabase\.co/i.test(config), "hosted URL found in local config");
  writeFileSync(join(PROJECT_DIR, "supabase", "config.toml"), config, "utf8");

  const cliEnv = isolatedCliEnvironment();
  return { dir: PROJECT_DIR, env: cliEnv };
}

function cli(project, args, label) {
  return run("supabase", [...args, "--network-id", NETWORK_ID], {
    cwd: project.dir,
    env: project.env,
    label,
  });
}

function createNetwork() {
  docker(
    [
      "network",
      "create",
      "--driver",
      "bridge",
      "--opt",
      "com.docker.network.bridge.host_binding_ipv4=127.0.0.1",
      NETWORK_ID,
    ],
    { label: "create loopback-only Auth readiness network" },
  );
  networkCreated = true;
  const network = JSON.parse(docker(["network", "inspect", NETWORK_ID]))[0];
  assert(
    network.Driver === "bridge" &&
      network.Options?.["com.docker.network.bridge.host_binding_ipv4"] === "127.0.0.1",
    "Auth readiness network is not loopback-only",
  );
}

function projectContainers() {
  return docker(["ps", "-a", "--format", "{{.Names}}"])
    .split(/\r?\n/)
    .map((name) => name.trim())
    .filter((name) => name && name.includes(PROJECT_ID));
}

function inspectContainer(name) {
  const parsed = JSON.parse(docker(["inspect", name]));
  assert(parsed.length === 1, "container inspection did not return one container");
  return parsed[0];
}

function serviceName(name) {
  return name.match(/^supabase_([^_]+)_/)?.[1] || "other";
}

function serviceSummary() {
  const services = projectContainers().map((name) => {
    const state = inspectContainer(name).State || {};
    return {
      service: serviceName(name),
      status: state.Status || "unknown",
      health: state.Health?.Status,
      exitCode: Number.isInteger(state.ExitCode) ? state.ExitCode : null,
    };
  });
  return formatLocalServiceSummary(services);
}

function databaseContainerName(names) {
  const name = names.find(
    (candidate) => candidate.includes("supabase_db_") && candidate.endsWith(PROJECT_ID),
  );
  assert(name, "PostgreSQL container missing from isolated Auth stack");
  return name;
}

function verifyTopology() {
  const names = projectContainers();
  assert(names.length > 0, "isolated Auth stack has no containers");
  const networkNames = new Set();
  const bindings = [];
  const mounts = new Map();

  for (const name of names) {
    const container = inspectContainer(name);
    for (const networkName of Object.keys(container.NetworkSettings?.Networks || {}))
      networkNames.add(networkName);
    for (const entries of Object.values(container.NetworkSettings?.Ports || {})) {
      for (const entry of entries || []) {
        if (entry?.HostPort) bindings.push(entry.HostIp || "");
      }
    }
    mounts.set(
      name,
      (container.Mounts || [])
        .filter((mount) => mount.Type === "volume" && mount.Name)
        .map((mount) => mount.Name),
    );
  }

  assert(
    networkNames.size === 1 && networkNames.has(NETWORK_ID),
    "Auth stack network isolation failed",
  );
  assert(
    bindings.every((hostIp) => hostIp === "127.0.0.1" || hostIp === "::1"),
    "Auth stack published a non-loopback host binding",
  );

  const dbName = databaseContainerName(names);
  const storageName = names.find(
    (candidate) => candidate.includes("supabase_storage_") && candidate.endsWith(PROJECT_ID),
  );
  assert(storageName, "Storage container missing from isolated Auth stack");
  const dbVolumes = mounts.get(dbName) || [];
  const storageVolumes = mounts.get(storageName) || [];
  assert(dbVolumes.length > 0 && storageVolumes.length > 0, "DB or Storage volume is missing");
  assert(
    !dbVolumes.some((volume) => storageVolumes.includes(volume)),
    "DB and Storage volumes overlap",
  );

  console.log(
    "[T031 Auth] topology PASS: one project network, distinct DB/Storage volumes, loopback bindings=" +
      bindings.length,
  );
  return { names, dbName };
}

function getStatus(project) {
  const status = JSON.parse(cli(project, ["status", "-o", "json"], "read local Supabase status"));
  const missing = ["API_URL", "DB_URL", "SERVICE_ROLE_KEY", "ANON_KEY"].filter(
    (field) => typeof status?.[field] !== "string" || !status[field].trim(),
  );
  assert(missing.length === 0, "Supabase status fields missing: " + missing.join(", "));

  const api = new URL(status.API_URL);
  const database = new URL(status.DB_URL);
  const isLoopback = (hostname) => ["127.0.0.1", "::1", "localhost"].includes(hostname);
  assert(isLoopback(api.hostname), "Auth API endpoint is not loopback");
  assert(isLoopback(database.hostname), "database endpoint is not loopback");
  return {
    apiUrl: status.API_URL,
    anonKey: status.ANON_KEY,
    serviceRoleKey: status.SERVICE_ROLE_KEY,
  };
}

function wait(delayMs) {
  return new Promise((resolveDelay) => setTimeout(resolveDelay, delayMs));
}

async function probeAuthHealth(runtime) {
  lastFetchError = undefined;
  const guardedFetch = captureFetchError(globalThis.fetch, (error) => {
    lastFetchError = error;
  });
  try {
    const response = await guardedFetch(runtime.apiUrl + "/auth/v1/health", {
      headers: { apikey: runtime.anonKey },
      signal: AbortSignal.timeout(3000),
    });
    return { kind: "http", status: response.status, ok: response.ok };
  } catch (error) {
    return {
      kind: "transport",
      detail: formatApiTransportFailure(lastFetchError || error),
    };
  }
}

function formatHealth(result) {
  return result.kind === "http"
    ? "HTTP status=" + result.status + " ok=" + result.ok
    : "transport " + result.detail;
}

function apiClient(runtime, key) {
  return createClient(runtime.apiUrl, key, {
    global: {
      fetch: captureFetchError(globalThis.fetch, (error) => {
        lastFetchError = error;
      }),
    },
    auth: { autoRefreshToken: false, persistSession: false, detectSessionInUrl: false },
  });
}

function apiTransportDiagnostic(error) {
  let services = "";
  try {
    services = serviceSummary();
  } catch {
    services = "unavailable";
  }
  return formatApiTransportFailure(lastFetchError || error, services);
}

function serviceStateText() {
  try {
    return serviceSummary();
  } catch {
    return "unavailable";
  }
}

function formatApiError(error) {
  return [
    error?.name || "Auth error",
    Number.isInteger(error?.status) ? "status=" + error.status : "",
    typeof error?.code === "string" && /^[A-Za-z0-9_-]+$/.test(error.code)
      ? "code=" + error.code
      : "",
    "container states=" + serviceStateText(),
  ]
    .filter(Boolean)
    .join(" ");
}

function isTransientAuthFailure(message) {
  return (
    message.includes("fetch failed") ||
    message.includes("AuthRetryableFetchError") ||
    /status=50[234]\b/.test(message)
  );
}

function apiCall(label, operation) {
  lastFetchError = undefined;
  return runApiCall(label, operation, {
    formatTransportFailure: apiTransportDiagnostic,
    formatApiError,
  });
}

async function lookupUser(runtime, userId) {
  const admin = apiClient(runtime, runtime.serviceRoleKey);
  const result = await apiCall("restored Auth user lookup", () =>
    admin.auth.admin.getUserById(userId),
  );
  assert(result?.user?.id === userId, "Auth admin lookup returned the wrong synthetic identity");
}

async function loginUser(runtime, email, password, userId) {
  const anon = apiClient(runtime, runtime.anonKey);
  const result = await apiCall("restored Auth password login", () =>
    anon.auth.signInWithPassword({ email, password }),
  );
  assert(
    result?.user?.id === userId && result?.session,
    "Auth password login did not return a session",
  );
  await apiCall("Auth sign-out after readiness probe", () =>
    anon.auth.signOut({ scope: "global" }),
  );
}

async function awaitAuthHttpResponse(runtime, firstProbe) {
  if (firstProbe.kind === "http") return firstProbe;
  const deadline = Date.now() + 20000;
  let last = firstProbe;
  while (Date.now() < deadline) {
    await wait(1000);
    last = await probeAuthHealth(runtime);
    if (last.kind === "http") return last;
  }
  throw new Error("Auth endpoint did not return HTTP after 20 seconds; last=" + formatHealth(last));
}

async function lookupAfterRestart(runtime, userId) {
  try {
    await lookupUser(runtime, userId);
    console.log("[T031 Auth] immediate post-restart admin lookup: PASS");
    return;
  } catch (error) {
    console.log("[T031 Auth] immediate post-restart admin lookup: " + error.message);
    if (!isTransientAuthFailure(error.message)) throw error;
  }

  let lastError;
  for (let attempt = 1; attempt <= 20; attempt += 1) {
    await wait(1000);
    const health = await probeAuthHealth(runtime);
    if (attempt === 1 || attempt === 20 || health.kind === "http")
      console.log("[T031 Auth] readiness retry " + attempt + ": " + formatHealth(health));
    try {
      await lookupUser(runtime, userId);
      console.log("[T031 Auth] admin lookup after readiness retry " + attempt + ": PASS");
      return;
    } catch (error) {
      lastError = error;
      if (!isTransientAuthFailure(error.message)) throw error;
    }
  }
  const probe = await probeAuthHealth(runtime);
  throw new Error(
    "Auth admin lookup did not recover after 20 retries; last=" +
      (lastError?.message || "unknown Auth failure") +
      "; last health=" +
      formatHealth(probe) +
      "; container states=" +
      serviceStateText(),
  );
}

async function main() {
  assert(process.env.GITHUB_ACTIONS === "true", "Auth readiness probe must run in GitHub Actions");
  assert(!existsSync(PROJECT_DIR), "generated Auth project identity already exists");
  assert(
    !docker(["ps", "-a", "--format", "{{.Names}}"]).includes(PROJECT_ID),
    "generated Auth containers exist",
  );
  assert(
    !docker(["network", "ls", "--format", "{{.Name}}"]).includes(NETWORK_ID),
    "generated Auth network exists",
  );

  const project = makeProject();
  createNetwork();
  activeStage = "initial isolated Supabase startup";
  cli(project, ["start"], "start isolated Auth stack");
  let runtime = getStatus(project);
  let topology = verifyTopology();
  const initialHealth = await probeAuthHealth(runtime);
  console.log("[T031 Auth] initial endpoint probe: " + formatHealth(initialHealth));
  const initialHttp = await awaitAuthHttpResponse(runtime, initialHealth);
  if (initialHealth.kind !== "http")
    console.log("[T031 Auth] initial endpoint returned HTTP: " + formatHealth(initialHttp));

  activeStage = "create synthetic Auth identity before service restart";
  const email = "t031-auth-ready-" + RUN_ID + "-" + RUN_ATTEMPT + "@example.invalid";
  const password = randomBytes(32).toString("base64url") + "aA7!";
  const admin = apiClient(runtime, runtime.serviceRoleKey);
  const created = await apiCall("create synthetic Auth readiness user", () =>
    admin.auth.admin.createUser({
      email,
      password,
      email_confirm: true,
      user_metadata: { t031_fixture: "synthetic-readiness-only" },
    }),
  );
  assert(created?.user?.id, "Auth API did not create the synthetic readiness identity");
  const userId = created.user.id;

  activeStage = "emulate DB-only restore service lifecycle";
  const nonDatabase = topology.names.filter((name) => name !== topology.dbName);
  assert(nonDatabase.length > 0, "Auth stack has no non-database services to restart");
  docker(["stop", ...nonDatabase], { label: "stop non-database synthetic services" });
  assert(
    inspectContainer(topology.dbName).State?.Status === "running",
    "PostgreSQL stopped during non-database service lifecycle test",
  );
  cli(project, ["start"], "run Supabase start with the database already running");
  const stopped = projectContainers().map((name) => ({
    name,
    status: inspectContainer(name).State?.Status || "unknown",
  }));
  const restartNames = stoppedNonDatabaseContainers(stopped, topology.dbName);
  if (restartNames.length)
    docker(["start", ...restartNames], {
      label: "restart stopped non-database synthetic services",
    });
  console.log("[T031 Auth] explicit non-database restarts=" + restartNames.length);

  activeStage = "probe Auth HTTP, transport, service, and authentication state after restart";
  runtime = getStatus(project);
  topology = verifyTopology();
  console.log("[T031 Auth] service states after restart: " + serviceSummary());
  const immediateHealth = await probeAuthHealth(runtime);
  console.log("[T031 Auth] immediate post-restart endpoint: " + formatHealth(immediateHealth));
  await lookupAfterRestart(runtime, userId);

  activeStage = "verify synthetic Auth password login after restart";
  await loginUser(runtime, email, password, userId);
  console.log("[T031 Auth] synthetic password login after restart: PASS; session omitted");
  console.log(
    "[T031 Auth] DIAGNOSTIC PASS; post-restart Auth admin lookup and password login verified",
  );
}

try {
  assert(process.env.GITHUB_ACTIONS === "true", "Auth readiness probe must run in GitHub Actions");
  console.log("[T031 Auth] Supabase CLI " + run("supabase", ["--version"]).trim());
  await main();
} catch (error) {
  console.error(
    "[T031 Auth] BLOCKED at " + activeStage + ": " + (error?.message || "unknown failure"),
  );
  process.exitCode = 1;
} finally {
  try {
    if (projectCreated) {
      run("supabase", ["stop", "--network-id", NETWORK_ID], {
        cwd: PROJECT_DIR,
        env: isolatedCliEnvironment(),
        label: "stop isolated Auth readiness stack",
      });
    }
  } catch {
    // Runner teardown discards this isolated synthetic stack.
  }
  try {
    const volumes = docker(["volume", "ls", "--format", "{{.Name}}"])
      .split(/\r?\n/)
      .map((name) => name.trim())
      .filter((name) => name && name.includes(PROJECT_ID));
    if (volumes.length)
      docker(["volume", "rm", ...volumes], { label: "remove Auth readiness volumes" });
  } catch {
    // Runner teardown discards any volume that remains mounted.
  }
  try {
    if (networkCreated)
      docker(["network", "rm", NETWORK_ID], { label: "remove Auth readiness network" });
  } catch {
    // Runner teardown discards a network that still has attachments.
  }
  try {
    if (projectCreated && PROJECT_DIR.startsWith(RUNNER_TEMP + sep))
      rmSync(PROJECT_DIR, { recursive: true, force: true });
  } catch {
    // The runner is ephemeral; the workspace is not uploaded.
  }
  if (networkCreated || projectCreated)
    console.log("[T031 Auth] temporary project resources cleaned");
}
