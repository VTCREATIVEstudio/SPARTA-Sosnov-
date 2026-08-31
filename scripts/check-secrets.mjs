import { execFile } from "node:child_process";
import { readFile } from "node:fs/promises";
import { promisify } from "node:util";
import { join, relative } from "node:path";

const ignoredFiles = new Set([".env.example"]);
const execFileAsync = promisify(execFile);
const checks = [
  {
    name: "private key",
    pattern: /-----BEGIN (?:EC |ENCRYPTED |OPENSSH |RSA )?PRIVATE KEY-----/,
  },
  {
    name: "GitHub token",
    pattern: /gh[pousr]_[A-Za-z0-9_]{20,}/,
  },
  {
    name: "Supabase elevated key value",
    pattern: /SUPABASE_(?:SECRET|SERVICE_ROLE)_KEY\s*=\s*(?!["']?\s*["']?\s*(?:$|#))/m,
  },
];

async function collectTrackedTextFiles(directory) {
  const { stdout } = await execFileAsync("git", ["ls-files", "-z"], {
    cwd: directory,
    encoding: "buffer",
  });

  return stdout
    .toString("utf8")
    .split("\0")
    .filter(Boolean)
    .map((file) => join(directory, file))
    .filter((file) => !ignoredFiles.has(file.split(/[\\/]/).at(-1)));
}

const root = process.cwd();
const findings = [];

for (const file of await collectTrackedTextFiles(root)) {
  const content = await readFile(file, "utf8");

  if (content.includes("\0")) {
    continue;
  }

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
