import { open, realpath, stat } from "node:fs/promises";
import { basename, dirname, isAbsolute, relative, resolve, sep } from "node:path";
import { fileURLToPath } from "node:url";
import { parseArgs } from "node:util";
import { planContentIntake } from "./content-intake/plan.ts";

const root = await realpath(fileURLToPath(new URL("../", import.meta.url)));
const limit = 10 * 1024 * 1024;
function outsideRepository(path) {
  const rel = relative(root, path);
  if (rel === "" || (!isAbsolute(rel) && rel !== ".." && !rel.startsWith(`..${sep}`)))
    throw new Error("repository-path");
  return path;
}
async function readInput(path) {
  const actual = outsideRepository(await realpath(resolve(path)));
  const info = await stat(actual);
  if (!info.isFile() || info.size > limit) throw new Error("input-size");
  const handle = await open(actual, "r");
  try {
    // Bounded read even if a file grows after stat().
    const buffer = Buffer.alloc(limit + 1);
    let count = 0;
    while (count < buffer.length) {
      const { bytesRead } = await handle.read(buffer, count, buffer.length - count, null);
      if (!bytesRead) break;
      count += bytesRead;
    }
    if (count > limit) throw new Error("input-size");
    return JSON.parse(
      buffer
        .subarray(0, count)
        .toString("utf8")
        .replace(/^\uFEFF/u, ""),
    );
  } finally {
    await handle.close();
  }
}

try {
  const { values } = parseArgs({
    options: {
      batch: { type: "string" },
      snapshot: { type: "string" },
      report: { type: "string" },
      help: { type: "boolean" },
    },
    strict: true,
    allowPositionals: false,
  });
  if (values.help) {
    console.log(
      "npm run content:plan -- --batch <JSON> --snapshot <JSON> --report <new JSON>\nOffline only. Files must be outside the repository; Node 22.18+ (22.x) or 24+ required. No apply mode.",
    );
  } else {
    if (!values.batch || !values.snapshot || !values.report) throw new Error("missing-options");
    const reportPath = outsideRepository(
      resolve(await realpath(dirname(resolve(values.report))), basename(values.report)),
    );
    const batch = await readInput(values.batch);
    const snapshot = await readInput(values.snapshot);
    const report = planContentIntake(batch, snapshot);
    // Exclusive creation: never overwrite a prior review or either source file.
    const file = await open(reportPath, "wx", 0o600);
    try {
      await file.writeFile(`${JSON.stringify(report, null, 2)}\n`);
    } finally {
      await file.close();
    }
    console.log(
      JSON.stringify({
        status: report.status,
        can_apply: false,
        summary: report.summary,
        issue_count: report.issues.length,
        review_count: report.reviews.length,
      }),
    );
    process.exitCode = report.issues.length ? 1 : 0;
  }
} catch {
  // Files may contain private content; never print exception text, JSON or input paths.
  console.error(
    "Content plan failed: check options, JSON, 10 MiB input limit, outside-repository paths and a new report filename. No remote changes were made.",
  );
  process.exitCode = 2;
}
