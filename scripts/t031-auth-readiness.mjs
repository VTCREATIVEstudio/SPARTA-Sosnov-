import { existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve, sep } from "node:path";
import { randomBytes } from "node:crypto";
import { performance } from "node:perf_hooks";
import { spawnSync } from "node:child_process";
import { stoppedNonDatabaseContainers } from "./t031-recovery-restore.mjs";
import { RECOVERY_CLIENT_IMAGE, runRecoveryApi, storagePolicySql } from "./t031-recovery-api.mjs";

const RUN_ID = process.env.GITHUB_RUN_ID;
const RUN_ATTEMPT = process.env.GITHUB_RUN_ATTEMPT || "1";
const PROJECT_ID = "t031-auth-ready-" + RUN_ID + "-" + RUN_ATTEMPT;
const NETWORK_ID = PROJECT_ID + "-net";
const RUNNER_TEMP = resolve(process.env.RUNNER_TEMP || tmpdir());
const PROJECT_DIR = resolve(RUNNER_TEMP, PROJECT_ID);
const PROJECT_ROOT = process.cwd();
const DOCKER_PROJECT_LABEL = "com.supabase.cli.project=" + PROJECT_ID;
const SAFE_CLI_ENV = new Set(["PATH", "HOME", "LANG", "LC_ALL", "TMPDIR", "CI", "GITHUB_ACTIONS"]);
let networkCreated = false;
let projectCreated = false;
let activeStage = "preflight";

function isolatedCliEnvironment() {
  return Object.fromEntries(Object.entries(process.env).filter(([key]) => SAFE_CLI_ENV.has(key)));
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
    timeout: options.timeout ?? 300000,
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
    .filter(
      (name) => name && (name.endsWith("_" + PROJECT_ID) || name === "t031-api-" + PROJECT_ID),
    );
}

function inspectContainer(name) {
  const parsed = JSON.parse(docker(["inspect", name]));
  assert(parsed.length === 1, "container inspection did not return one container");
  return parsed[0];
}

function serviceName(name) {
  return name.match(/^supabase_([^_]+)_/)?.[1] || "other";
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
    const networks = Object.keys(container.NetworkSettings?.Networks || {});
    assert(
      networks.length === 1 && networks[0] === NETWORK_ID,
      "container outside project network",
    );
    networkNames.add(networks[0]);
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
  const kongName = containerForService(names, "kong");
  const kongContainer = inspectContainer(kongName);
  assert(
    kongContainer.Config?.ExposedPorts?.["8000/tcp"],
    "Kong internal HTTP port is unavailable",
  );
  internalServiceAlias(kongName, "kong");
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
  const images = Object.fromEntries(
    ["db", "kong", "auth", "storage"].map((service) => {
      const id = inspectContainer(containerForService(names, service)).Image;
      assert(/^sha256:[a-f0-9]{64}$/.test(id), "invalid image identity for " + service);
      return [service, id];
    }),
  );
  return { names, dbName, images, volumes: [...new Set([...mounts.values()].flat())] };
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
    anonKey: status.ANON_KEY,
    serviceRoleKey: status.SERVICE_ROLE_KEY,
  };
}

function projectVolumes() {
  return docker(["volume", "ls", "--format", "{{.Name}}"])
    .split(/\r?\n/)
    .filter((name) => name.endsWith("_" + PROJECT_ID));
}

function labeledVolumes() {
  return docker([
    "volume",
    "ls",
    "--filter",
    "label=" + DOCKER_PROJECT_LABEL,
    "--format",
    "{{.Name}}",
  ])
    .split(/\r?\n/)
    .filter(Boolean);
}

function cleanup(volumes) {
  const failures = [];
  const step = (name, action) => {
    try {
      action();
    } catch {
      failures.push(name);
    }
  };
  if (projectCreated) {
    step("worker", () => {
      const name = "t031-api-" + PROJECT_ID;
      if (projectContainers().includes(name)) docker(["rm", "-f", name]);
    });
    step("Supabase stop", () =>
      run(
        "supabase",
        ["stop", "--no-backup", "--project-id", PROJECT_ID, "--network-id", NETWORK_ID],
        {
          cwd: PROJECT_DIR,
          env: isolatedCliEnvironment(),
        },
      ),
    );
    step("project directory", () => rmSync(PROJECT_DIR, { recursive: true, force: true }));
  }
  if (networkCreated) {
    step("network", () => {
      if (networkExists()) docker(["network", "rm", NETWORK_ID]);
    });
  }
  step("verification", () => {
    const remainingVolumes = docker(["volume", "ls", "--format", "{{.Name}}"]).split(/\r?\n/);
    assert(
      !existsSync(PROJECT_DIR) &&
        !networkExists() &&
        projectContainers().length === 0 &&
        projectVolumes().length === 0 &&
        labeledVolumes().length === 0 &&
        volumes.every((name) => !remainingVolumes.includes(name)),
      "remaining isolated resources",
    );
  });
  assert(failures.length === 0, "cleanup failed for " + failures.join(", "));
}

function networkExists() {
  return docker(["network", "ls", "--format", "{{.Name}}"]).split(/\r?\n/).includes(NETWORK_ID);
}

function main() {
  assert(process.env.GITHUB_ACTIONS === "true", "Auth readiness probe must run in GitHub Actions");
  assert(!existsSync(PROJECT_DIR), "generated Auth project identity already exists");
  assert(/^\d+$/.test(RUN_ID || "") && /^\d+$/.test(RUN_ATTEMPT), "invalid run identity");
  assert(projectContainers().length === 0, "generated Auth containers exist");
  assert(!networkExists(), "generated Auth network exists");
  assert(projectVolumes().length === 0 && labeledVolumes().length === 0, "generated volumes exist");

  let volumes = [];
  let result;
  try {
    const project = makeProject();
    createNetwork();
    activeStage = "initial isolated Supabase startup";
    cli(project, ["start"], "start isolated Auth and Storage stack");
    const topology = verifyTopology();
    volumes = topology.volumes;
    const runtime = getStatus(project);
    console.log("[T031] service image IDs " + JSON.stringify(topology.images));
    console.log("[T031] SDK client image " + RECOVERY_CLIENT_IMAGE);

    activeStage = "create synthetic fixture policies and Auth identity";
    docker(
      [
        "exec",
        topology.dbName,
        "psql",
        "-X",
        "-v",
        "ON_ERROR_STOP=1",
        "-U",
        "postgres",
        "-d",
        "postgres",
        "-c",
        storagePolicySql(),
      ],
      { label: "install synthetic Storage policies" },
    );
    const identity = {
      email: "t031-auth-ready-" + RUN_ID + "-" + RUN_ATTEMPT + "@example.invalid",
      password: randomBytes(32).toString("base64url") + "aA7!",
    };
    const runClient = (mode, input) =>
      runRecoveryApi({ docker, projectId: PROJECT_ID, networkId: NETWORK_ID, mode, input });
    const { userId } = runClient("seed", { ...runtime, ...identity });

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
    console.log(
      "[T031] restart completed in " + Math.round(performance.now() - restartStartedAt) + "ms",
    );
    activeStage = "internal Kong SDK Auth and Storage after restart";
    const restarted = verifyTopology();
    volumes = [...new Set([...volumes, ...restarted.volumes])];
    assert(
      JSON.stringify(topology.images) === JSON.stringify(restarted.images),
      "image identity changed",
    );
    result = runClient("probe", { ...getStatus(project), ...identity, userId });
  } catch (error) {
    if (activeStage === "internal Kong SDK Auth and Storage after restart") {
      try {
        const states = projectContainers()
          .filter((name) => ["kong", "auth", "storage"].includes(serviceName(name)))
          .map((name) => {
            const state = inspectContainer(name).State;
            return (
              serviceName(name) +
              "=" +
              state.Status +
              "/" +
              (state.Health?.Status ?? "no-healthcheck")
            );
          });
        console.log("[T031] service states at failure " + states.join(" "));
      } catch {
        console.log("[T031] service states unavailable");
      }
    }
    throw error;
  } finally {
    cleanup(volumes);
    console.log("[T031] cleanup PASS: containers, network, volumes and directory absent");
  }
  console.log(
    "[T031] internal Kong readiness PASS samples=" +
      result.ready.samples +
      " elapsed=" +
      result.ready.elapsedMs +
      "ms",
  );
  console.log("[T031] Auth lookup, password login and sign-out PASS");
  console.log(
    "[T031] Storage upload/download SHA-256=" +
      result.sha256 +
      " anonymous HTTP=" +
      result.denialStatus,
  );
}

try {
  assert(process.env.GITHUB_ACTIONS === "true", "Auth readiness probe must run in GitHub Actions");
  assert(
    process.env.RUNNER_ENVIRONMENT === "github-hosted",
    "synthetic probe requires a GitHub-hosted runner",
  );
  console.log("[T031] Supabase CLI " + run("supabase", ["--version"]).trim());
  main();
} catch (error) {
  console.error("[T031] BLOCKED at " + activeStage + ": " + (error?.message || "unknown failure"));
  process.exitCode = 1;
}
