import { spawn } from "node:child_process";
import { access, readFile, rm, writeFile } from "node:fs/promises";
import { isAbsolute, relative, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const repositoryRoot = fileURLToPath(new URL("../", import.meta.url));
const nextEnvPath = fileURLToPath(new URL("../next-env.d.ts", import.meta.url));
const tsconfigPath = fileURLToPath(new URL("../tsconfig.json", import.meta.url));
const nextOutputPath = fileURLToPath(new URL("../.next", import.meta.url));
const nextCliPath = fileURLToPath(new URL("../node_modules/next/dist/bin/next", import.meta.url));
const fixtureScript = process.env.T035_E2E_FIXTURE_SCRIPT;
const publishableKey = process.env.T035_E2E_PUBLISHABLE_KEY;
const allowedFixtures = new Set([
  "tests/e2e/fixtures/t024-public-api.mjs",
  "tests/e2e/fixtures/t025-public-api.mjs",
  "tests/e2e/fixtures/t026-public-api.mjs",
  "tests/t028-e2e/public-api.mjs",
]);

if (!allowedFixtures.has(fixtureScript) || !publishableKey) {
  throw new Error("E2E fixture configuration is missing or unsupported");
}

const fixturePath = resolve(repositoryRoot, fixtureScript);
if (
  isAbsolute(relative(repositoryRoot, fixturePath)) ||
  relative(repositoryRoot, fixturePath).startsWith("..")
) {
  throw new Error("E2E fixture path escaped repository root");
}

const [originalNextEnv, originalTsconfig] = await Promise.all([
  readFile(nextEnvPath),
  readFile(tsconfigPath),
]);

let fixture;
let next;
let restored = false;
async function prepareNextOutput() {
  const isEphemeralGitHubRunner =
    process.env.GITHUB_ACTIONS === "true" && process.env.RUNNER_ENVIRONMENT === "github-hosted";

  if (isEphemeralGitHubRunner) {
    await rm(nextOutputPath, { force: true, recursive: true });
    return;
  }

  try {
    await access(nextOutputPath);
    throw new Error("refusing to replace an existing .next outside an ephemeral GitHub runner");
  } catch (error) {
    if (error?.code === "ENOENT") return;
    throw error;
  }
}

async function restoreGeneratedTypes() {
  if (restored) return;
  restored = true;
  await Promise.all([
    writeFile(nextEnvPath, originalNextEnv),
    writeFile(tsconfigPath, originalTsconfig),
  ]);
}

function stop(child) {
  if (child && child.exitCode === null && child.signalCode === null) child.kill("SIGTERM");
}

async function startFixture() {
  fixture = spawn(process.execPath, [fixturePath], {
    cwd: repositoryRoot,
    env: { ...process.env, T035_FIXTURE_PORT: "0" },
    stdio: ["ignore", "pipe", "inherit"],
  });

  return new Promise((resolvePort, reject) => {
    let output = "";
    const timer = setTimeout(
      () => reject(new Error("E2E fixture did not report a ready port")),
      20000,
    );
    fixture.stdout.setEncoding("utf8");
    fixture.stdout.on("data", (chunk) => {
      output += chunk;
      const match = output.match(/(?:^|\r?\n)T035_FIXTURE_READY=(\d+)(?:\r?\n|$)/u);
      if (match) {
        clearTimeout(timer);
        resolvePort(Number(match[1]));
      }
    });
    fixture.once("error", () => {
      clearTimeout(timer);
      reject(new Error("E2E fixture process could not start"));
    });
    fixture.once("exit", (code, signal) => {
      clearTimeout(timer);
      reject(new Error(`E2E fixture exited before readiness (${code ?? signal ?? "unknown"})`));
    });
  });
}

for (const signal of ["SIGINT", "SIGTERM"]) {
  process.once(signal, () => {
    stop(next);
    stop(fixture);
  });
}

try {
  await prepareNextOutput();
  const fixturePort = await startFixture();
  const nextEnv = {
    ...process.env,
    NEXT_PUBLIC_SUPABASE_URL: `http://127.0.0.1:${fixturePort}`,
    NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: publishableKey,
    SITE_URL: process.env.SITE_URL || "http://127.0.0.1:3000",
  };
  delete nextEnv.T035_E2E_PUBLISHABLE_KEY;
  delete nextEnv.T035_E2E_FIXTURE_SCRIPT;
  for (const name of Object.keys(nextEnv)) {
    if (
      /^SUPABASE_.*(?:KEY|TOKEN|PASSWORD|SECRET|ACCESS)$/iu.test(name) ||
      /^POSTGRES_/iu.test(name) ||
      /^(?:DATABASE_URL|VERCEL_.*(?:KEY|TOKEN|PASSWORD|SECRET|OIDC_TOKEN))$/iu.test(name) ||
      /^T035_/iu.test(name)
    ) {
      delete nextEnv[name];
    }
  }

  next = spawn(
    process.execPath,
    [nextCliPath, "dev", "--hostname", "127.0.0.1", "--port", "3000"],
    { cwd: repositoryRoot, env: nextEnv, stdio: "inherit" },
  );

  next.once("error", async () => {
    stop(fixture);
    await restoreGeneratedTypes();
    process.exitCode = 1;
  });
  next.once("exit", async (code, signal) => {
    stop(fixture);
    await restoreGeneratedTypes();
    process.exitCode = code ?? (signal ? 1 : 0);
  });
} catch (error) {
  stop(fixture);
  await restoreGeneratedTypes();
  console.error(error instanceof Error ? error.message : "E2E server startup failed");
  process.exitCode = 1;
}
