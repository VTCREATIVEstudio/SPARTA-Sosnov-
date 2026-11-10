import { open, realpath } from "node:fs/promises";
import { isAbsolute, relative, sep } from "node:path";
import { fileURLToPath } from "node:url";
import { parseArgs } from "node:util";
import { inspectStandingEntries } from "./content-intake/standing-entries.ts";

const root = await realpath(fileURLToPath(new URL("../", import.meta.url)));
const limit = 10 * 1024 * 1024;

async function read(path) {
  const actual = await realpath(path);
  const location = relative(root, actual);
  if (!location || (!isAbsolute(location) && !location.startsWith(".." + sep)))
    throw new Error("repository-path");
  const file = await open(actual, "r");
  try {
    const info = await file.stat();
    if (!info.isFile() || info.size > limit) throw new Error("input-size");
    const buffer = Buffer.alloc(limit + 1);
    let length = 0;
    while (length < buffer.length) {
      const { bytesRead } = await file.read(buffer, length, buffer.length - length, null);
      if (!bytesRead) break;
      length += bytesRead;
    }
    if (length > limit) throw new Error("input-size");
    return buffer.subarray(0, length);
  } finally {
    await file.close();
  }
}

async function readJson(path) {
  return JSON.parse((await read(path)).toString("utf8").replace(/^\uFEFF/u, ""));
}

try {
  const { values } = parseArgs({
    options: {
      batch: { type: "string" },
      baseline: { type: "string" },
      table: { type: "string" },
      primary: { type: "string", multiple: true, default: [] },
      trust: { type: "string" },
      help: { type: "boolean" },
    },
    strict: true,
    allowPositionals: false,
  });
  if (values.help) {
    console.log(
      "npm run content:standings:check -- --batch <JSON> --baseline <JSON> --table <file> [--primary <file>]... [--trust <JSON>]\nOffline only. Files must be outside the repository. Report is written to stdout. No apply mode.",
    );
  } else {
    if (!values.batch || !values.baseline || !values.table || values.primary.length > 4)
      throw new Error("invalid-options");
    const input = {
      batch: await readJson(values.batch),
      baseline: await readJson(values.baseline),
      tableBytes: await read(values.table),
      primaryBytes: await Promise.all(values.primary.map(read)),
    };
    const report = inspectStandingEntries(
      input,
      values.trust ? await readJson(values.trust) : null,
    );
    console.log(JSON.stringify(report, null, 2));
    process.exitCode = report.issues.length ? 1 : 0;
  }
} catch {
  console.error(
    "Standing entries check failed. Check the options, JSON, 10 MiB file limit and outside-repository paths.",
  );
  process.exitCode = 2;
}
