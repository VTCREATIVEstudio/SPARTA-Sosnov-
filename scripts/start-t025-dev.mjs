import { spawn } from "node:child_process";
import { readFile, rm, writeFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";

const repositoryRoot = fileURLToPath(new URL("../", import.meta.url));
const nextEnvPath = fileURLToPath(new URL("../next-env.d.ts", import.meta.url));
const tsconfigPath = fileURLToPath(new URL("../tsconfig.json", import.meta.url));
const nextCliPath = fileURLToPath(new URL("../node_modules/next/dist/bin/next", import.meta.url));
const [originalNextEnv, originalTsconfig] = await Promise.all([
  readFile(nextEnvPath),
  readFile(tsconfigPath),
]);

await rm(fileURLToPath(new URL("../.next", import.meta.url)), { force: true, recursive: true });

const server = spawn(
  process.execPath,
  [nextCliPath, "dev", "--hostname", "127.0.0.1", "--port", "3000"],
  { cwd: repositoryRoot, env: process.env, stdio: "inherit" },
);

async function restoreGeneratedTypes() {
  await Promise.all([
    writeFile(nextEnvPath, originalNextEnv),
    writeFile(tsconfigPath, originalTsconfig),
  ]);
}

process.once("SIGINT", () => server.kill("SIGINT"));
process.once("SIGTERM", () => server.kill("SIGTERM"));

server.once("error", async (error) => {
  console.error(error);
  await restoreGeneratedTypes();
  process.exitCode = 1;
});

server.once("exit", async (code, signal) => {
  await restoreGeneratedTypes();
  process.exitCode = code ?? (signal ? 1 : 0);
});
