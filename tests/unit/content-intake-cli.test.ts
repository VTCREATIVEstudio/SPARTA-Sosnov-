// @vitest-environment node
import { execFileSync, spawnSync } from "node:child_process";
import { mkdtempSync, readFileSync, rmSync, symlinkSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import { intakeFixture } from "../fixtures/content-intake.ts";

const folders: string[] = [];
function files() {
  const directory = mkdtempSync(join(tmpdir(), "sparta-intake-test-"));
  folders.push(directory);
  const batch = join(directory, "batch.json");
  const snapshot = join(directory, "snapshot.json");
  const report = join(directory, "report.json");
  const fixture = intakeFixture();
  const time = new Date(Date.now() - 1000).toISOString();
  fixture.snapshot.captured_at = time;
  fixture.batch.prepared_at = time;
  for (const evidence of Object.values(fixture.batch.evidence)) {
    for (const proof of evidence) proof.approved_at = time;
  }
  fixture.batch.evidence.matches[0].verified_at = time;
  writeFileSync(batch, JSON.stringify(fixture.batch));
  writeFileSync(snapshot, JSON.stringify(fixture.snapshot));
  return {
    directory,
    batch,
    snapshot,
    report,
    args: ["--batch", batch, "--snapshot", snapshot, "--report", report],
  };
}
function run(args: string[]) {
  return spawnSync(process.execPath, [resolve("scripts/content-intake.mjs"), ...args], {
    encoding: "utf8",
    timeout: 15000,
  });
}
afterEach(() => {
  for (const directory of folders.splice(0)) rmSync(directory, { recursive: true, force: true });
});
describe("offline intake CLI safety boundary", () => {
  it("creates a private report outside the repository and prints only counts", () => {
    const input = files();
    const result = run(input.args);
    expect(result.status).toBe(0);
    expect(JSON.parse(result.stdout)).toMatchObject({
      status: "OFFLINE_PLAN",
      can_apply: false,
      summary: { create: 6 },
    });
    expect(result.stdout).not.toContain("synthetic");
    expect(JSON.parse(readFileSync(input.report, "utf8")).batch_sha256).toMatch(/^[a-f0-9]{64}$/u);
  });
  it("returns exit 1 and a report for validation failures", () => {
    const input = files();
    writeFileSync(input.batch, "{}");
    expect(run(input.args).status).toBe(1);
    expect(JSON.parse(readFileSync(input.report, "utf8")).status).toBe("BLOCKED");
  });
  it("never overwrites an earlier report", () => {
    const input = files();
    writeFileSync(input.report, "REVIEW_ALREADY_SAVED");
    expect(run(input.args).status).toBe(2);
    expect(readFileSync(input.report, "utf8")).toBe("REVIEW_ALREADY_SAVED");
  });
  it("never overwrites either input", () => {
    const input = files();
    const original = readFileSync(input.batch, "utf8");
    expect(
      run(["--batch", input.batch, "--snapshot", input.snapshot, "--report", input.batch]).status,
    ).toBe(2);
    expect(readFileSync(input.batch, "utf8")).toBe(original);
  });
  it("rejects malformed private JSON without echoing it", () => {
    const input = files();
    writeFileSync(input.batch, '{"PRIVATE_SECRET_SENTINEL"');
    const result = run(input.args);
    expect(result.status).toBe(2);
    expect(result.stdout + result.stderr).not.toContain("PRIVATE_SECRET_SENTINEL");
    expect(result.stdout + result.stderr).not.toContain(input.batch);
  });
  it("rejects input files over 10 MiB", () => {
    const input = files();
    writeFileSync(input.batch, " ".repeat(10 * 1024 * 1024 + 1));
    expect(run(input.args).status).toBe(2);
  });
  it("rejects repository input and output paths", () => {
    const input = files();
    expect(
      run([
        "--batch",
        resolve("package.json"),
        "--snapshot",
        input.snapshot,
        "--report",
        input.report,
      ]).status,
    ).toBe(2);
    expect(
      run([
        "--batch",
        input.batch,
        "--snapshot",
        input.snapshot,
        "--report",
        resolve("forbidden-private-intake.json"),
      ]).status,
    ).toBe(2);
  });
  it("resolves a directory junction/symlink before accepting an output path", () => {
    const input = files();
    const link = join(input.directory, "repo-link");
    symlinkSync(process.cwd(), link, process.platform === "win32" ? "junction" : "dir");
    expect(
      run([
        "--batch",
        input.batch,
        "--snapshot",
        input.snapshot,
        "--report",
        join(link, "forbidden-private-intake.json"),
      ]).status,
    ).toBe(2);
  });
  it("refuses apply, credentials and unknown options", () => {
    expect(run(["--apply"]).status).toBe(2);
    expect(run(["--token", "PRIVATE_SECRET_SENTINEL"]).status).toBe(2);
    expect(run(["--token", "PRIVATE_SECRET_SENTINEL"]).stderr).not.toContain(
      "PRIVATE_SECRET_SENTINEL",
    );
  });
  it("documents its offline-only invocation", () => {
    const output = execFileSync(
      process.execPath,
      [resolve("scripts/content-intake.mjs"), "--help"],
      { encoding: "utf8", stdio: ["ignore", "pipe", "pipe"] },
    );
    expect(output).toContain("No apply mode");
  });
});
