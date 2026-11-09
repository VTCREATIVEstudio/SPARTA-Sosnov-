import { createClient } from "@supabase/supabase-js";
import { existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve, sep } from "node:path";
import { randomBytes } from "node:crypto";
import { performance } from "node:perf_hooks";
import { spawnSync } from "node:child_process";
import {
  createFreshFetch,
  formatApiTransportFailure,
  formatLocalServiceSummary,
  probeHttpFresh,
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
const READINESS_SAMPLE_OFFSETS_MS = [0, 100, 250, 500, 1000, 2000, 4000, 8000];
const TRANSPORT_TIMEOUT_MS = 1200;

let networkCreated = false;
let projectCreated = false;
let lastFetchError;
let lastApiHttpStatus;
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
    stdio: [options.input === undefined ? "ignore" : "pipe", "pipe", "pipe"],
    input: options.input,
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

function containerForService(names, expectedService) {
  const name = names.find((candidate) => serviceName(candidate) === expectedService);
  assert(name, expectedService + " container missing from isolated Auth stack");
  return name;
}

function internalServiceAlias(containerName, expectedService) {
  const container = inspectContainer(containerName);
  const connection = container.NetworkSettings?.Networks?.[NETWORK_ID];
  assert(connection, expectedService + " container is outside the isolated Auth network");
  const aliases = connection.Aliases || [];
  const alias = aliases.find((candidate) => candidate === expectedService);
  assert(alias, "expected internal network alias missing for " + expectedService);
  return alias;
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
  const studioName = containerForService(names, "studio");
  const kongName = containerForService(names, "kong");
  const authName = containerForService(names, "auth");
  const kongContainer = inspectContainer(kongName);
  const authContainer = inspectContainer(authName);
  assert(
    kongContainer.Config?.ExposedPorts?.["8000/tcp"],
    "Kong internal HTTP port is unavailable",
  );
  assert(
    authContainer.Config?.ExposedPorts?.["9999/tcp"],
    "Auth internal HTTP port is unavailable",
  );
  internalServiceAlias(studioName, "studio");
  const kongAlias = internalServiceAlias(kongName, "kong");
  const authAlias = internalServiceAlias(authName, "auth");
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
  return { names, dbName, studioName, kongAlias, authAlias };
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

function probeRoutes(runtime, topology) {
  const internalRoutes = [
    {
      name: "internal-kong",
      url: "http://" + topology.kongAlias + ":8000/auth/v1/health",
      headers: { apikey: runtime.anonKey },
    },
    {
      name: "direct-auth",
      url: "http://" + topology.authAlias + ":9999/health",
      headers: {},
    },
  ];
  const scriptOptions = JSON.stringify({ routes: internalRoutes, timeoutMs: TRANSPORT_TIMEOUT_MS });
  const internalScript = [
    'const { request } = require("node:http");',
    'const { performance } = require("node:perf_hooks");',
    "const options = " + scriptOptions + ";",
    "function probe(route) {",
    "  const started = performance.now();",
    "  return new Promise((resolve) => {",
    "    let settled = false;",
    "    let timer;",
    "    const finish = (result) => {",
    "      if (settled) return;",
    "      settled = true;",
    "      clearTimeout(timer);",
    "      resolve({ ...result, durationMs: Math.max(0, Math.round(performance.now() - started)) });",
    "    };",
    '    const req = request(route.url, { method: "GET", headers: { ...route.headers, connection: "close" }, agent: false }, (response) => {',
    "      response.resume();",
    '      response.once("end", () => finish({ name: route.name, kind: "http", status: response.statusCode || 0 }));',
    "    });",
    '    req.once("error", (error) => finish({ name: route.name, kind: "transport", code: typeof error?.code === "string" && /^[A-Z0-9_]+$/.test(error.code) ? error.code : "UNKNOWN" }));',
    '    timer = setTimeout(() => req.destroy(Object.assign(new Error("probe timed out"), { code: "ETIMEDOUT" })), options.timeoutMs);',
    "    req.end();",
    "  });",
    "}",
    "Promise.all(options.routes.map(probe)).then((results) => process.stdout.write(JSON.stringify(results)));",
  ].join("\n");

  const hostPromise = probeHttpFresh(runtime.apiUrl + "/auth/v1/health", {
    headers: { apikey: runtime.anonKey },
    timeoutMs: TRANSPORT_TIMEOUT_MS,
  }).then((result) => ({ name: "host-loopback", ...result }));
  const internalPromise = Promise.resolve().then(() => {
    const output = docker(["exec", "-i", topology.studioName, "node", "-"], {
      input: internalScript,
      label: "probe internal Kong and Auth health endpoints",
    });
    return JSON.parse(output);
  });

  return Promise.all([hostPromise, internalPromise]).then(([host, internal]) => {
    const results = [host, ...internal];
    const names = results.map((result) => result.name).sort();
    assert(
      names.join(",") === "direct-auth,host-loopback,internal-kong",
      "internal Auth probe returned an unexpected result set",
    );
    return Object.fromEntries(results.map((result) => [result.name, result]));
  });
}

function isHealthyProbe(result) {
  return result?.kind === "http" && result.status === 200;
}

function formatProbe(result) {
  return result.kind === "http"
    ? "HTTP status=" + result.status + " duration=" + result.durationMs + "ms"
    : "transport code=" + result.code + " duration=" + result.durationMs + "ms";
}

function logProbeSet(phase, elapsedMs, results) {
  const sampleTime = Number.isFinite(elapsedMs) ? " elapsed=" + elapsedMs + "ms" : "";
  for (const name of ["host-loopback", "internal-kong", "direct-auth"])
    console.log(
      "[T031 Auth] " + phase + sampleTime + " " + name + ": " + formatProbe(results[name]),
    );
}

async function probeAfterRestart(runtime, topology, serviceStartCompletedAt, restartStartedAt) {
  const firstReadyMs = Object.create(null);
  let lastResults = Object.create(null);
  let allReady = false;
  let lastElapsedMs = 0;

  for (const offsetMs of READINESS_SAMPLE_OFFSETS_MS) {
    const elapsedBeforeSample = performance.now() - serviceStartCompletedAt;
    if (offsetMs > 0 && elapsedBeforeSample >= offsetMs) continue;
    const remainingMs = offsetMs - elapsedBeforeSample;
    if (remainingMs > 0) await wait(remainingMs);
    lastResults = await probeRoutes(runtime, topology);
    const elapsedMs = Math.round(performance.now() - serviceStartCompletedAt);
    lastElapsedMs = elapsedMs;
    logProbeSet("post-restart", elapsedMs, lastResults);
    for (const name of ["host-loopback", "internal-kong", "direct-auth"])
      if (firstReadyMs[name] === undefined && isHealthyProbe(lastResults[name]))
        firstReadyMs[name] = elapsedMs;
    allReady = ["host-loopback", "internal-kong", "direct-auth"].every((name) =>
      isHealthyProbe(lastResults[name]),
    );
    if (allReady) break;
  }

  if (!allReady) {
    const last = ["host-loopback", "internal-kong", "direct-auth"]
      .map((name) => name + "=" + formatProbe(lastResults[name]))
      .join("; ");
    throw new Error(
      "Auth transport readiness not reached by final sample offset " +
        READINESS_SAMPLE_OFFSETS_MS.at(-1) +
        "ms; final sample elapsed=" +
        lastElapsedMs +
        "ms; last=" +
        last +
        "; container states=" +
        serviceStateText(),
    );
  }

  console.log(
    "[T031 Auth] readiness PASS; first HTTP 200 host-loopback=" +
      firstReadyMs["host-loopback"] +
      "ms internal-kong=" +
      firstReadyMs["internal-kong"] +
      "ms direct-auth=" +
      firstReadyMs["direct-auth"] +
      "ms; total since restart request=" +
      Math.round(performance.now() - restartStartedAt) +
      "ms",
  );
}

function apiClient(runtime, key) {
  return createClient(runtime.apiUrl, key, {
    global: {
      fetch: createFreshFetch(
        (error) => {
          lastFetchError = error;
        },
        10000,
        (status) => {
          lastApiHttpStatus = status;
        },
      ),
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

function apiCall(label, operation) {
  lastFetchError = undefined;
  lastApiHttpStatus = undefined;
  return runApiCall(label, operation, {
    formatTransportFailure: apiTransportDiagnostic,
    formatApiError,
  }).then(
    (result) => {
      if (Number.isInteger(lastApiHttpStatus))
        console.log("[T031 Auth] " + label + " HTTP status=" + lastApiHttpStatus);
      return result;
    },
    (error) => {
      if (Number.isInteger(lastApiHttpStatus))
        console.log("[T031 Auth] " + label + " HTTP status=" + lastApiHttpStatus);
      throw error;
    },
  );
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
  console.log("[T031 Auth] service states before restart: " + serviceSummary());
  const beforeRestart = await probeRoutes(runtime, topology);
  logProbeSet("before-restart", undefined, beforeRestart);
  assert(
    isHealthyProbe(beforeRestart["host-loopback"]),
    "host loopback Auth endpoint did not return HTTP 200 before restart",
  );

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
  const restartStartedAt = performance.now();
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
  const serviceStartCompletedAt = performance.now();
  console.log(
    "[T031 Auth] explicit non-database restarts=" +
      restartNames.length +
      "; restart operation elapsed=" +
      Math.round(serviceStartCompletedAt - restartStartedAt) +
      "ms",
  );

  activeStage = "probe Auth HTTP, transport, service, and authentication state after restart";
  console.log("[T031 Auth] service states after restart: " + serviceSummary());
  await probeAfterRestart(runtime, topology, serviceStartCompletedAt, restartStartedAt);
  runtime = getStatus(project);
  topology = verifyTopology();

  await lookupUser(runtime, userId);
  console.log("[T031 Auth] post-restart admin lookup: PASS");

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
