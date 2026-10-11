import { lstat, mkdir, open, readFile, realpath, stat } from "node:fs/promises";
import { isAbsolute, relative, resolve, sep } from "node:path";
import { fileURLToPath } from "node:url";
import { execFileSync } from "node:child_process";
import { createHash, randomUUID } from "node:crypto";
import { Client } from "pg";
import {
  connectionConfig,
  createSnapshot,
  parseExportTrust,
  writePrivateExport,
} from "./content-intake/export.ts";

const root = await realpath(fileURLToPath(new URL("../", import.meta.url)));
const safe = (path) => {
  const rel = relative(root, path);
  if (rel === "" || (!isAbsolute(rel) && rel !== ".." && !rel.startsWith(`..${sep}`)))
    throw new Error("repository-path");
  return path;
};

async function readTrustFile(path) {
  if ((await lstat(resolve(path))).isSymbolicLink()) throw new Error("trust-file-symlink");
  const actual = safe(await realpath(resolve(path)));
  const info = await stat(actual);
  if (!info.isFile() || info.size > 1024 * 1024) throw new Error("trust-file-size");
  if (process.platform !== "win32" && (info.mode & 0o077) !== 0)
    throw new Error("trust-file-permissions");
  if (process.platform === "win32") {
    const encodedPath = Buffer.from(actual, "utf16le").toString("base64");
    const script = `$p=[Text.Encoding]::Unicode.GetString([Convert]::FromBase64String('${encodedPath}')); $u=[Security.Principal.WindowsIdentity]::GetCurrent().User; $a=Get-Acl -LiteralPath $p; $r=@($a.Access | Where-Object { -not $_.IsInherited }); if (-not $a.AreAccessRulesProtected -or $r.Count -ne 1 -or $r[0].IdentityReference.Translate([Security.Principal.SecurityIdentifier]).Value -ne $u.Value -or $r[0].AccessControlType -ne 'Allow' -or ($r[0].FileSystemRights -band [Security.AccessControl.FileSystemRights]::Read) -ne [Security.AccessControl.FileSystemRights]::Read) { exit 3 }; 'OK'`;
    const result = execFileSync(
      "powershell.exe",
      ["-NoProfile", "-NonInteractive", "-Command", script],
      { encoding: "utf8", windowsHide: true },
    );
    if (result.trim() !== "OK") throw new Error("trust-file-permissions");
  }
  const file = await open(actual, "r");
  try {
    return JSON.parse(await file.readFile("utf8"));
  } finally {
    await file.close();
  }
}

async function protectWindowsDirectory(path) {
  const encodedPath = Buffer.from(path, "utf16le").toString("base64");
  const script = `$p=[Text.Encoding]::Unicode.GetString([Convert]::FromBase64String('${encodedPath}')); $u=[Security.Principal.WindowsIdentity]::GetCurrent().User; & icacls.exe $p /inheritance:r /grant:r (\"*${"$($u.Value)"}:(OI)(CI)F\") /Q | Out-Null; if ($LASTEXITCODE -ne 0) { exit 2 }; $a=Get-Acl -LiteralPath $p; $rules=@($a.Access | Where-Object { -not $_.IsInherited }); if (-not $a.AreAccessRulesProtected -or $rules.Count -ne 1 -or $rules[0].IdentityReference.Translate([Security.Principal.SecurityIdentifier]).Value -ne $u.Value -or $rules[0].AccessControlType -ne 'Allow' -or ($rules[0].FileSystemRights -band [Security.AccessControl.FileSystemRights]::FullControl) -ne [Security.AccessControl.FileSystemRights]::FullControl) { exit 3 }; 'OK'`;
  const result = execFileSync(
    "powershell.exe",
    ["-NoProfile", "-NonInteractive", "-Command", script],
    { encoding: "utf8", windowsHide: true },
  );
  if (result.trim() !== "OK") throw new Error("output-acl-invalid");
}

try {
  const targetName = process.env.T031_EXPORT_TARGET;
  const trustFile = process.env.T031_EXPORT_TRUST_FILE;
  const outputParent = process.env.T031_EXPORT_OUTPUT_DIRECTORY;
  if (!targetName || !trustFile || !outputParent) throw new Error("missing-options");
  const { trust, target } = parseExportTrust(await readTrustFile(trustFile), targetName);
  const connection = connectionConfig(target, process.env, trust.approval.database_role);
  const parent = safe(await realpath(resolve(outputParent)));
  const outputDirectory = resolve(parent, `t031-export-${randomUUID()}`);
  await mkdir(outputDirectory, { mode: 0o700 });
  if (process.platform === "win32") await protectWindowsDirectory(outputDirectory);
  const migrationFiles = (
    await (await import("node:fs/promises")).readdir(resolve(root, "supabase/migrations"))
  )
    .filter((name) => /^\d+_.+\.sql$/u.test(name))
    .sort((a, b) => a.localeCompare(b));
  const expectedMigrations = await Promise.all(
    migrationFiles.map(async (fileName) => {
      const content = await readFile(resolve(root, "supabase/migrations", fileName));
      return {
        version: fileName.slice(0, fileName.indexOf("_")),
        name: fileName.slice(fileName.indexOf("_") + 1, -4),
        sha256: createHash("sha256").update(content).digest("hex"),
      };
    }),
  );
  const client = new Client(connection);
  try {
    await client.connect();
    const result = await createSnapshot(
      client,
      target,
      trust.approval.operator_ref,
      expectedMigrations,
    );
    const files = await writePrivateExport(outputDirectory, root, result);
    console.log(
      JSON.stringify({
        status: "EXPORT_COMPLETE",
        target: target.target,
        counts: result.protocol.table_counts,
        files: files.files,
      }),
    );
  } finally {
    await client.end().catch(() => undefined);
  }
} catch {
  console.error(
    "Content export stopped safely. Check the private trust file, approved target, read-only role, exact migrations, output directory and connection settings. No database writes were performed; an empty private output directory may remain.",
  );
  process.exitCode = 2;
}
