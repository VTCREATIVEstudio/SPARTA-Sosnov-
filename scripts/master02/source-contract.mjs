import { createHash } from "node:crypto";
import { z } from "zod";

export const SOURCE_HASHES = Object.freeze({
  schedule: "2d62bd831216ae5075837de47c03679103dcee55ca815f649720e795ddd5b104",
  standings: "7fff9722c55e017054a133fcd5147f9f3c2d92a0bff56ea0005a836628b3a5e4",
  roster: "ed04c6eab43aef249be450511c931b32167608f1300a5e870d0f847103878e06",
  partners: "830454fb60973451d095021b0811f358b04850ddcc55d98fb590ddf2297466b6",
  partnerLogos: {
    "avej-vending": "129a9ded41d0697884f92d90b05fd98d4d88d4c45a706bb4293860fd4f1018e7",
    "obec-sosnova": "053e455eb4d10826baea07b1a1853e684776816875829cd525bc08ac21dd0178",
    "vt-creative-studio": "057bebb51cf3bb4cf763fa061fb955ed09d79e462e2dbe7f0d44332634f8cdd8",
  },
});

const standingRowSchema = z
  .object({
    position: z.number().int().min(1).max(500),
    team: z.string().trim().min(2).max(180),
    played: z.number().int().min(0).max(32767),
    won: z.number().int().min(0).max(32767),
    drawn: z.number().int().min(0).max(32767),
    lost: z.number().int().min(0).max(32767),
    goalsFor: z.number().int().min(0).max(32767),
    goalsAgainst: z.number().int().min(0).max(32767),
    points: z.number().int().min(0).max(32767),
    sourceNote: z.string().max(1000).optional(),
  })
  .strict();

export const standingsManifestSchema = z
  .object({
    schemaVersion: z.literal(1),
    competition: z.string().min(2).max(180),
    season: z.literal("2026/2027"),
    capturedAtLocal: z.iso.datetime({ local: true, precision: -1 }),
    sourceTimezone: z.null(),
    sourceWorkbook: z.literal("SPARTA_SOSNOVA_Tabulka_souteze_2026-2027_AUDIT(1).xlsx"),
    sourceWorkbookSha256: z.literal(SOURCE_HASHES.standings),
    provenance: z.string().min(1).max(2000),
    ownerApproved: z.literal(true),
    independentlyVerified: z.literal(false),
    liveSynchronized: z.literal(false),
    rows: z.array(standingRowSchema).length(14),
    reportedChecks: z
      .object({
        teams: z.literal(14),
        teamStarts: z.literal(180),
        wins: z.literal(80),
        draws: z.literal(20),
        losses: z.literal(80),
        goalsFor: z.literal(439),
        goalsAgainst: z.literal(439),
        points: z.literal(260),
      })
      .strict(),
  })
  .strict();

export const rosterRowSchema = z
  .object({
    display_name: z.string().trim().min(2).max(160),
    slug: z.string().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/u),
    jersey_number: z.union([z.literal(""), z.string().regex(/^([1-9]|[1-9][0-9])$/u)]),
    position: z.enum(["goalkeeper", "defender", "midfielder", "forward"]),
    is_captain: z.enum(["true", "false"]),
    display_order: z.string().regex(/^[0-9]+$/u),
    record_status: z.literal("active"),
    source_status: z.literal("OWNER-CONFIRMED"),
    season: z.literal("2026/27"),
  })
  .strict();

export const partnerRowSchema = z
  .object({
    name: z.string().trim().min(2).max(160),
    slug: z.string().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/u),
    website_url: z.literal(""),
    is_active: z.literal("true"),
    display_order: z.string().regex(/^[0-9]+$/u),
    database_status: z.literal("OWNER-CONFIRMED"),
    logo_asset: z.literal(""),
    publication_rights: z.literal("NEEDS_REVIEW"),
    notes: z.string().max(500),
  })
  .strict();

export function parseCsv(text) {
  const rows = [];
  let row = [];
  let field = "";
  let quoted = false;
  for (let index = 0; index < text.length; index += 1) {
    const char = text[index];
    if (quoted) {
      if (char === '"' && text[index + 1] === '"') {
        field += '"';
        index += 1;
      } else if (char === '"') {
        quoted = false;
      } else {
        field += char;
      }
    } else if (char === '"' && field.length === 0) {
      quoted = true;
    } else if (char === ",") {
      row.push(field);
      field = "";
    } else if (char === "\n" || char === "\r") {
      if (char === "\r" && text[index + 1] === "\n") index += 1;
      row.push(field);
      field = "";
      if (row.some((cell) => cell !== "")) rows.push(row);
      row = [];
    } else {
      field += char;
    }
  }
  if (quoted) throw new Error("csv-unclosed-quote");
  if (field !== "" || row.length > 0) {
    row.push(field);
    if (row.some((cell) => cell !== "")) rows.push(row);
  }
  if (!rows.length) throw new Error("csv-empty");
  const [header, ...records] = rows;
  header[0] = header[0].replace(/^\uFEFF/u, "");
  if (new Set(header).size !== header.length || header.some((name) => !name)) {
    throw new Error("csv-invalid-header");
  }
  return records.map((cells, rowIndex) => {
    if (cells.length !== header.length) throw new Error("csv-invalid-width-" + (rowIndex + 2));
    return Object.fromEntries(header.map((name, index) => [name, cells[index]]));
  });
}

export function normalizeName(value) {
  return value.trim().toLocaleLowerCase("cs").normalize("NFC");
}

function fail(code) {
  throw new Error(code);
}

function expectHash(bytes, expected, code) {
  if (createHash("sha256").update(bytes).digest("hex") !== expected) fail(code);
}

function normalizeTextFile(bytes) {
  return Buffer.from(bytes.toString("utf8").replace(/\r\n?/gu, "\n"), "utf8");
}

export function validateMaster02Data({
  scheduleText,
  scheduleBytes,
  standingsManifest,
  standingsBytes,
  rosterRows,
  rosterBytes,
  partnerRows,
  partnerBytes,
  partnerAssets,
}) {
  const canonicalScheduleBytes = normalizeTextFile(scheduleBytes);
  const canonicalScheduleText = normalizeTextFile(Buffer.from(scheduleText, "utf8")).toString(
    "utf8",
  );
  if (canonicalScheduleText !== canonicalScheduleBytes.toString("utf8")) {
    fail("schedule-source-content-mismatch");
  }
  expectHash(canonicalScheduleBytes, SOURCE_HASHES.schedule, "schedule-source-hash-mismatch");
  expectHash(standingsBytes, SOURCE_HASHES.standings, "standings-source-hash-mismatch");
  expectHash(normalizeTextFile(rosterBytes), SOURCE_HASHES.roster, "roster-source-hash-mismatch");
  expectHash(
    normalizeTextFile(partnerBytes),
    SOURCE_HASHES.partners,
    "partner-source-hash-mismatch",
  );

  const manifestResult = standingsManifestSchema.safeParse(standingsManifest);
  if (!manifestResult.success) fail("standings-manifest-invalid");
  const manifest = manifestResult.data;
  if (manifest.provenance.includes("independent verification") && manifest.independentlyVerified) {
    fail("standings-verification-claim-mismatch");
  }
  if (manifest.provenance.includes("synchronization") && manifest.liveSynchronized) {
    fail("standings-live-sync-claim-mismatch");
  }

  const rows = parseCsv(canonicalScheduleText);
  const requiredHeaders = ["Kolo", "Datum", "Cas", "Domaci", "Hoste", "Vysledek"];
  if (Object.keys(rows[0] ?? {}).join("|") !== requiredHeaders.join("|")) {
    fail("schedule-header-invalid");
  }
  const schedule = rows.map((row, index) => {
    const round = Number(row.Kolo);
    const dateMatch = /^(\d{1,2})\.\s*(\d{1,2})\.\s*(\d{4})$/u.exec(row.Datum);
    const timeMatch = /^(\d{2}):(\d{2})$/u.exec(row.Cas);
    if (
      !Number.isInteger(round) ||
      round < 1 ||
      round > 30 ||
      !dateMatch ||
      !timeMatch ||
      Number(timeMatch[1]) > 23 ||
      Number(timeMatch[2]) > 59 ||
      !row.Domaci.trim() ||
      !row.Hoste.trim()
    ) {
      fail("schedule-row-invalid-" + (index + 2));
    }
    const result = row.Vysledek === "" ? null : /^(\d{1,2}):(\d{1,2})$/u.exec(row.Vysledek);
    if (row.Vysledek !== "" && !result) fail("schedule-score-invalid-" + (index + 2));
    return {
      round,
      date: `${dateMatch[3]}-${dateMatch[2].padStart(2, "0")}-${dateMatch[1].padStart(2, "0")}`,
      time: row.Cas,
      home: row.Domaci.trim(),
      away: row.Hoste.trim(),
      homeScore: result ? Number(result[1]) : null,
      awayScore: result ? Number(result[2]) : null,
    };
  });

  if (schedule.length !== 26 || schedule.filter((row) => row.homeScore !== null).length !== 13) {
    fail("schedule-count-mismatch");
  }
  if (new Set(schedule.map((row) => row.round)).size !== 26) fail("schedule-round-not-unique");
  const teams = new Set(schedule.flatMap((row) => [row.home, row.away]));
  if (teams.size !== 14 || !teams.has("Sparta Sosnová")) fail("schedule-team-set-invalid");

  const standingsTeams = new Set(manifest.rows.map((row) => row.team));
  if (standingsTeams.size !== 14 || [...standingsTeams].some((team) => !teams.has(team))) {
    fail("schedule-standings-crosswalk-set-mismatch");
  }
  const positions = manifest.rows.map((row) => row.position).sort((a, b) => a - b);
  if (positions.some((position, index) => position !== index + 1))
    fail("standings-position-invalid");
  for (const row of manifest.rows) {
    if (row.played !== row.won + row.drawn + row.lost) fail("standings-played-total-invalid");
    if (row.points !== row.won * 3 + row.drawn) fail("standings-points-invalid");
  }
  const totals = manifest.rows.reduce(
    (sum, row) => ({
      teamStarts: sum.teamStarts + row.played,
      wins: sum.wins + row.won,
      draws: sum.draws + row.drawn,
      losses: sum.losses + row.lost,
      goalsFor: sum.goalsFor + row.goalsFor,
      goalsAgainst: sum.goalsAgainst + row.goalsAgainst,
      points: sum.points + row.points,
    }),
    { teamStarts: 0, wins: 0, draws: 0, losses: 0, goalsFor: 0, goalsAgainst: 0, points: 0 },
  );
  for (const key of Object.keys(totals)) {
    if (totals[key] !== manifest.reportedChecks[key]) fail("standings-total-mismatch-" + key);
  }
  if (totals.teamStarts !== 180 || totals.goalsFor !== totals.goalsAgainst) {
    fail("standings-aggregate-invalid");
  }
  const sparta = manifest.rows.find((row) => row.team === "Sparta Sosnová");
  const spartaResults = schedule.filter(
    (row) => row.home === "Sparta Sosnová" || row.away === "Sparta Sosnová",
  );
  const spartaStats = spartaResults.reduce(
    (sum, match) => {
      const spartaHome = match.home === "Sparta Sosnová";
      const forGoals = spartaHome ? match.homeScore : match.awayScore;
      const againstGoals = spartaHome ? match.awayScore : match.homeScore;
      if (forGoals === null || againstGoals === null) return sum;
      sum.played += 1;
      sum.goalsFor += forGoals;
      sum.goalsAgainst += againstGoals;
      if (forGoals > againstGoals) sum.won += 1;
      else if (forGoals === againstGoals) sum.drawn += 1;
      else sum.lost += 1;
      return sum;
    },
    { played: 0, won: 0, drawn: 0, lost: 0, goalsFor: 0, goalsAgainst: 0 },
  );
  if (
    !sparta ||
    JSON.stringify(spartaStats) !==
      JSON.stringify({
        played: sparta.played,
        won: sparta.won,
        drawn: sparta.drawn,
        lost: sparta.lost,
        goalsFor: sparta.goalsFor,
        goalsAgainst: sparta.goalsAgainst,
      })
  )
    fail("schedule-standings-sparta-mismatch");

  if (rosterRows.length !== 36) fail("roster-count-mismatch");
  const parsedRoster = rosterRows.map((row) => {
    const parsed = rosterRowSchema.safeParse(row);
    if (!parsed.success) fail("roster-row-invalid");
    return parsed.data;
  });
  if (new Set(parsedRoster.map((row) => row.slug)).size !== 36) fail("roster-slug-not-unique");
  const jerseyNumbers = parsedRoster.map((row) => row.jersey_number).filter(Boolean);
  if (new Set(jerseyNumbers).size !== jerseyNumbers.length) fail("roster-jersey-not-unique");
  if (parsedRoster.filter((row) => row.is_captain === "true").length !== 1) {
    fail("roster-captain-count-invalid");
  }

  if (partnerRows.length !== 3) fail("partner-count-mismatch");
  const parsedPartners = partnerRows.map((row) => {
    const parsed = partnerRowSchema.safeParse(row);
    if (!parsed.success) fail("partner-row-invalid");
    return parsed.data;
  });
  const expectedPartnerAssets = ["avej-vending", "obec-sosnova", "vt-creative-studio"].sort();
  if (
    new Set(parsedPartners.map((row) => row.slug)).size !== 3 ||
    JSON.stringify(partnerAssets.map((asset) => asset.slug).sort()) !==
      JSON.stringify(expectedPartnerAssets) ||
    parsedPartners.some((row) => !expectedPartnerAssets.includes(row.slug))
  )
    fail("partner-asset-crosswalk-invalid");
  for (const asset of partnerAssets) {
    const expectedHash = SOURCE_HASHES.partnerLogos[asset.slug];
    if (!expectedHash) fail("partner-asset-crosswalk-invalid");
    const canonicalSvg = Buffer.from(asset.bytes.toString("utf8").replace(/\r\n?/gu, "\n"));
    expectHash(canonicalSvg, expectedHash, "partner-logo-hash-mismatch-" + asset.slug);
  }

  return Object.freeze({
    schedule,
    standings: manifest,
    roster: parsedRoster,
    partners: parsedPartners,
    counts: { matches: schedule.length, results: spartaStats.played, teams: teams.size },
  });
}
