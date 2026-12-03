import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import {
  parseCsv,
  SOURCE_HASHES,
  validateMaster02Data,
} from "../../scripts/master02/source-contract.mjs";
import { requireLocalTarget } from "../../scripts/master02/import-local.mjs";

const root = process.cwd();
const source = (name: string) => path.join(root, "deliverables", "sources", name);
const asset = (name: string) => path.join(root, "public", "partners", name);

function fixture() {
  const scheduleBytes = readFileSync(source("Sparta_Sosnova_Rozpis_ChatGPT.csv"));
  const standingsBytes = readFileSync(
    source("SPARTA_SOSNOVA_Tabulka_souteze_2026-2027_AUDIT(1).xlsx"),
  );
  const manifest = JSON.parse(readFileSync(source("standings_2026-2027.json"), "utf8")) as Record<
    string,
    unknown
  >;
  const rosterBytes = readFileSync(source("approved_roster_snapshot_players.csv"));
  const partnerBytes = readFileSync(source("approved_partner_records.csv"));
  const partnerAssets = [
    { slug: "avej-vending", bytes: readFileSync(asset("avej-vending.svg")) },
    { slug: "obec-sosnova", bytes: readFileSync(asset("obec-sosnova.svg")) },
    { slug: "vt-creative-studio", bytes: readFileSync(asset("vt-creative.svg")) },
  ];
  return {
    input: {
      scheduleText: scheduleBytes.toString("utf8"),
      scheduleBytes,
      standingsManifest: manifest,
      standingsBytes,
      rosterRows: parseCsv(rosterBytes.toString("utf8")),
      rosterBytes,
      partnerRows: parseCsv(partnerBytes.toString("utf8")),
      partnerBytes,
      partnerAssets,
    },
  };
}

describe("MASTER 02 approved source contract", () => {
  it("accepts the approved source files and reconciles the schedule, table, roster and partner assets", () => {
    const { input } = fixture();
    const result = validateMaster02Data(input);

    expect(result.counts).toEqual({ matches: 26, results: 13, teams: 14 });
    expect(result.roster).toHaveLength(36);
    expect(result.partners).toHaveLength(3);
    expect(result.standings.sourceTimezone).toBeNull();
    expect(result.standings.independentlyVerified).toBe(false);
    expect(result.standings.liveSynchronized).toBe(false);
    expect(SOURCE_HASHES.standings).toBe(result.standings.sourceWorkbookSha256);
  });

  it("rejects a changed schedule source even when the parsed rows remain plausible", () => {
    const { input } = fixture();
    input.scheduleBytes = Buffer.from(input.scheduleText + "\n");
    input.scheduleText = input.scheduleBytes.toString("utf8");
    expect(() => validateMaster02Data(input)).toThrow("schedule-source-hash-mismatch");
  });

  it("rejects an internally inconsistent historical table row", () => {
    const { input } = fixture();
    const manifest = structuredClone(input.standingsManifest);
    const rows = manifest.rows as { points: number }[];
    rows[9].points = 16;
    input.standingsManifest = manifest;
    expect(() => validateMaster02Data(input)).toThrow("standings-points-invalid");
  });

  it("rejects a partner logo whose bytes do not match the recorded approved asset", () => {
    const { input } = fixture();
    input.partnerAssets[0].bytes = Buffer.from("<svg>different logo</svg>");
    expect(() => validateMaster02Data(input)).toThrow("partner-logo-hash-mismatch-avej-vending");
  });

  it("keeps approved SVG hashes stable across Windows and Git line endings", () => {
    const { input } = fixture();
    input.partnerAssets = input.partnerAssets.map(({ slug, bytes }) => ({
      slug,
      bytes: Buffer.from(bytes.toString("utf8").replace(/\r?\n/gu, "\r\n")),
    }));
    expect(() => validateMaster02Data(input)).not.toThrow();
  });

  it("keeps approved CSV source hashes stable across Windows and Git line endings", () => {
    const { input } = fixture();
    const windowsBytes = (bytes: Buffer) =>
      Buffer.from(bytes.toString("utf8").replace(/\r?\n/gu, "\r\n"));
    input.scheduleBytes = windowsBytes(input.scheduleBytes);
    input.scheduleText = input.scheduleBytes.toString("utf8");
    input.rosterBytes = windowsBytes(input.rosterBytes);
    input.partnerBytes = windowsBytes(input.partnerBytes);
    expect(() => validateMaster02Data(input)).not.toThrow();
  });

  it("parses quoted CSV commas and escaped quotes without splitting a record", () => {
    expect(parseCsv('name,note\n"Club, A","Said ""yes"""\n')).toEqual([
      { name: "Club, A", note: 'Said "yes"' },
    ]);
  });

  it("accepts only an explicit local target on an allowlisted loopback Supabase port", () => {
    expect(
      requireLocalTarget(
        ["--target", "local"],
        "postgresql://postgres:postgres@127.0.0.1:55322/postgres",
      ),
    ).toContain("127.0.0.1:55322");
    expect(() =>
      requireLocalTarget(
        ["--target", "local"],
        "postgresql://postgres:secret@example.com:54322/postgres",
      ),
    ).toThrow("database-target-must-be-local-supabase");
    expect(() =>
      requireLocalTarget(
        ["--target", "remote"],
        "postgresql://postgres:postgres@127.0.0.1:54322/postgres",
      ),
    ).toThrow("target-local-required");
  });
});
