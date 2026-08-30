import { readdir, readFile } from "node:fs/promises";
import { join, relative } from "node:path";

const ignoredDirectories = new Set([
  ".git",
  ".next",
  "coverage",
  "node_modules",
  "playwright-report",
  "test-results",
]);

const ignoredFiles = new Set([".env.example"]);
const scanExtensions = new Set([
  ".cjs",
  ".css",
  ".js",
  ".json",
  ".mjs",
  ".ts",
  ".tsx",
  ".yml",
  ".yaml",
]);
const checks = [
  {
    name: "private key",
    pattern: /-----BEGIN (?:EC |OPENSSH |RSA )?PRIVATE KEY-----/,
  },
  {
    name: "GitHub token",
    pattern: /gh[pousr]_[A-Za-z0-9_]{20,}/,
  },
  {
    name: "Supabase service role value",
    pattern: /SUPABASE_SERVICE_ROLE_KEY\s*=\s*(?!["']?\s*["']?\s*(?:$|#))/m,
  },
];

async function collectFiles(directory) {
  const entries = await readdir(directory, { withFileTypes: true });
  const files = [];

  for (const entry of entries) {
    if (entry.isDirectory()) {
      if (!ignoredDirectories.has(entry.name)) {
        files.push(...(await collectFiles(join(directory, entry.name))));
      }
      continue;
    }

    if (
      !ignoredFiles.has(entry.name) &&
      scanExtensions.has(entry.name.slice(entry.name.lastIndexOf(".")))
    ) {
      files.push(join(directory, entry.name));
    }
  }

  return files;
}

const root = process.cwd();
const findings = [];

for (const file of await collectFiles(root)) {
  const content = await readFile(file, "utf8");

  for (const check of checks) {
    if (check.pattern.test(content)) {
      findings.push(`${relative(root, file)}: possible ${check.name}`);
    }
  }
}

if (findings.length > 0) {
  console.error("Secret scan failed:\n" + findings.join("\n"));
  process.exit(1);
}

console.log("Secret scan passed.");
