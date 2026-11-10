import { createHash } from "node:crypto";
import { z } from "zod";
import { isoDateTimeSchema, slugSchema, uuidSchema } from "../../lib/application/contracts.ts";
import { digest } from "./plan.ts";
import { catalogueSchemas, officialUrl } from "./schema.ts";
import { targetIdentitySchema } from "./t031-contracts.ts";

const id = uuidSchema.transform((value) => value.toLowerCase());
const sha256 = z.string().regex(/^[a-f0-9]{64}$/u);
const count = z.number().int().min(0).max(32767);
const sourceText = z
  .string()
  .min(1)
  .max(180)
  .refine((value) => value === value.trim() && !value.includes("\0"));
const localTime = z.iso
  .datetime({ local: true, precision: -1 })
  .refine((value) => value.length === 16);

const standingRowSchema = z
  .strictObject({
    id,
    competition_edition_id: id,
    team_season_id: id.nullable(),
    opponent_id: id.nullable(),
    position: count.min(1),
    played: count,
    won: count,
    drawn: count,
    lost: count,
    goals_for: count,
    goals_against: count,
    points: count,
    is_public: z.boolean(),
  })
  .refine((row) => (row.team_season_id === null) !== (row.opponent_id === null), {
    path: ["team_season_id"],
  })
  .refine((row) => row.played === row.won + row.drawn + row.lost, { path: ["played"] });

export const standingEntriesBatchV1 = z.strictObject({
  contract: z.literal("standing-entries"),
  schema_version: z.literal(1),
  batch_id: slugSchema,
  target: targetIdentitySchema,
  competition_edition_id: id,
  season_id: id,
  prepared_at: isoDateTimeSchema,
  source: z.strictObject({
    source_url: officialUrl,
    competition_external_id: sourceText,
    table_sha256: sha256,
    primary_sha256: z.array(sha256).min(1).max(4),
    participant_count: count.min(2).max(500),
    local_at: localTime,
    time_zone: z
      .string()
      .min(1)
      .max(80)
      .regex(/^[A-Za-z]/u),
    valid_at: z.iso
      .datetime({ offset: true, precision: -1 })
      .refine((value) => !value.endsWith("-00:00")),
  }),
  rows: z
    .array(
      z.strictObject({
        source_participant_id: sourceText,
        source_team_name: sourceText,
        entry: standingRowSchema,
      }),
    )
    .min(2)
    .max(500),
});

const catalogue = z.strictObject({
  teams: z.array(catalogueSchemas.teams).max(10000),
  seasons: z.array(catalogueSchemas.seasons).max(10000),
  team_seasons: z.array(catalogueSchemas.team_seasons).max(10000),
  competition_editions: z
    .array(catalogueSchemas.competition_editions.extend({ external_id: sourceText.nullable() }))
    .max(10000),
  competition_team_entries: z.array(catalogueSchemas.competition_team_entries).max(10000),
  opponents: z.array(catalogueSchemas.opponents).max(10000),
});

export const standingEntriesBaselineV1 = z.strictObject({
  contract: z.literal("standing-entries-baseline"),
  schema_version: z.literal(1),
  target: targetIdentitySchema,
  captured_at: isoDateTimeSchema,
  export_ref: slugSchema,
  scope: z.literal("complete-standings-and-catalogue"),
  catalogue,
  standing_entries: z.array(standingRowSchema).max(10000),
});

const trustSchema = z.strictObject({
  allowedTargets: z.array(targetIdentitySchema).min(1).max(50),
  productionProjectRefs: z.array(z.string().min(1)).min(1).max(50),
  productionDbHosts: z.array(z.string().min(1)).min(1).max(50),
  review: z
    .strictObject({
      ref: slugSchema,
      state: z.enum(["accepted-for-planning", "revoked"]),
      reviewed_at: isoDateTimeSchema,
      expires_at: isoDateTimeSchema,
      subject_sha256: sha256,
    })
    .nullable(),
});

type Row = z.infer<typeof standingRowSchema>;
type Issue = { path: string; code: string };
type Fail = (path: string, code: string) => void;
const byId = <T extends { id: string }>(rows: readonly T[]) =>
  new Map(rows.map((row) => [row.id, row]));
const participant = (row: Row) =>
  row.competition_edition_id +
  (row.team_season_id ? "/team/" + row.team_season_id : "/opponent/" + row.opponent_id);

function unique<T>(
  rows: readonly T[],
  key: (row: T) => string,
  path: string,
  code: string,
  fail: Fail,
) {
  const seen = new Set<string>();
  for (const [index, row] of rows.entries()) {
    const value = key(row);
    if (seen.has(value)) fail(path + "." + index, code);
    seen.add(value);
  }
}

function checkRowIdentities(rows: readonly Row[], path: string, fail: Fail) {
  unique(rows, (row) => row.id, path, "duplicate-row-id", fail);
  unique(
    rows,
    (row) => row.competition_edition_id + "/" + row.position,
    path,
    "duplicate-position",
    fail,
  );
  unique(rows, participant, path, "duplicate-target-participant", fail);
}

function matchesSourceTime(source: z.infer<typeof standingEntriesBatchV1>["source"]) {
  try {
    const formatter = new Intl.DateTimeFormat("sv-SE", {
      timeZone: source.time_zone,
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
      hourCycle: "h23",
    });
    const parts = Object.fromEntries(
      formatter.formatToParts(new Date(source.valid_at)).map(({ type, value }) => [type, value]),
    );
    return (
      parts.year + "-" + parts.month + "-" + parts.day + "T" + parts.hour + ":" + parts.minute ===
      source.local_at
    );
  } catch {
    return false;
  }
}

export const standingEntriesReviewSubject = (batch: unknown, baseline: unknown) =>
  digest({ batch, baseline });

/** Pure, offline and fail-closed. Review and artefacts are supplied by the caller. */
export function inspectStandingEntries(
  input: {
    batch: unknown;
    baseline: unknown;
    tableBytes: Uint8Array;
    primaryBytes: readonly Uint8Array[];
  },
  independentTrust: unknown,
  now = new Date(),
) {
  const issues: Issue[] = [];
  const fail: Fail = (path, code) => void issues.push({ path, code });
  const batch = standingEntriesBatchV1.safeParse(input.batch);
  const baseline = standingEntriesBaselineV1.safeParse(input.baseline);
  const trust = trustSchema.safeParse(independentTrust);
  for (const [prefix, result] of [
    ["batch", batch],
    ["baseline", baseline],
    ["trust", trust],
  ] as const) {
    if (!result.success) {
      for (const issue of result.error.issues) {
        fail([prefix, ...issue.path.map(String)].join("."), issue.code);
      }
    }
  }
  if (!trust.success || !trust.data.review) fail("trust.review", "missing-approval");

  const subject =
    batch.success && baseline.success
      ? standingEntriesReviewSubject(input.batch, input.baseline)
      : null;
  const report = () => ({
    schema_version: 1 as const,
    status: issues.length ? ("BLOCKED" as const) : ("CONTRACT_CHECK_ONLY" as const),
    can_apply: false as const,
    subject_sha256: subject,
    issues,
  });
  if (!batch.success || !baseline.success) return report();

  const b = batch.data;
  const s = baseline.data;
  const nowMs = now.getTime();
  const validAt = Date.parse(b.source.valid_at);
  const preparedAt = Date.parse(b.prepared_at);
  const capturedAt = Date.parse(s.captured_at);
  if (!matchesSourceTime(b.source) || validAt > preparedAt)
    fail("batch.source.valid_at", "invalid-source-snapshot");
  if (!Number.isFinite(nowMs) || !Number.isFinite(preparedAt) || preparedAt > nowMs)
    fail("batch.prepared_at", "invalid-preparation-time");
  if (!Number.isFinite(capturedAt) || capturedAt > nowMs || capturedAt < nowMs - 86_400_000)
    fail("baseline.captured_at", "invalid-or-stale-baseline");

  if (digest(b.target) !== digest(s.target)) fail("baseline.target", "target-mismatch");
  if (trust.success) {
    const t = trust.data;
    if (
      !t.allowedTargets.some((target) => digest(target) === digest(b.target)) ||
      t.productionProjectRefs.some((ref) => ref.toLowerCase() === b.target.project_ref) ||
      t.productionDbHosts.some((host) => host.toLowerCase() === b.target.db_host) ||
      /^(?:prod|production)(?:-|$)/u.test(b.target.target)
    )
      fail("batch.target", "unapproved-or-production-target");

    const review = t.review;
    if (review) {
      const reviewedAt = Date.parse(review.reviewed_at);
      const expiresAt = Date.parse(review.expires_at);
      if (
        review.state !== "accepted-for-planning" ||
        !Number.isFinite(reviewedAt) ||
        !Number.isFinite(expiresAt) ||
        review.subject_sha256 !== subject ||
        reviewedAt < Math.max(preparedAt, capturedAt) ||
        reviewedAt > nowMs ||
        expiresAt <= Math.max(reviewedAt, nowMs)
      )
        fail("trust.review", "invalid-or-changed-approval");
    }
  }

  const hashBytes = (bytes: Uint8Array) => createHash("sha256").update(bytes).digest("hex");
  if (!input.tableBytes.length || hashBytes(input.tableBytes) !== b.source.table_sha256)
    fail("batch.source.table_sha256", "source-hash-mismatch");
  unique(
    b.source.primary_sha256,
    (hash) => hash,
    "batch.source.primary_sha256",
    "duplicate-primary-evidence",
    fail,
  );
  if (input.primaryBytes.length !== b.source.primary_sha256.length)
    fail("batch.source.primary_sha256", "primary-evidence-count-mismatch");
  for (const [index, expected] of b.source.primary_sha256.entries()) {
    const bytes = input.primaryBytes[index];
    if (!bytes?.length || hashBytes(bytes) !== expected)
      fail("batch.source.primary_sha256." + index, "primary-evidence-hash-mismatch");
  }

  const c = s.catalogue;
  for (const [name, rows] of Object.entries(c))
    unique<{ id: string }>(
      rows,
      (row) => row.id,
      "baseline.catalogue." + name,
      "duplicate-catalogue-id",
      fail,
    );
  const seasons = byId(c.seasons);
  const editions = byId(c.competition_editions);
  const teams = byId(c.teams);
  const teamSeasons = byId(c.team_seasons);
  const opponents = byId(c.opponents);
  const participation = (editionId: string, teamSeasonId: string) => editionId + "/" + teamSeasonId;
  const participationKey = (entry: { competition_edition_id: string; team_season_id: string }) =>
    participation(entry.competition_edition_id, entry.team_season_id);
  const participationPath = "baseline.catalogue.competition_team_entries";
  unique(
    c.competition_team_entries,
    participationKey,
    participationPath,
    "duplicate-competition-entry",
    fail,
  );
  const entries = new Set(c.competition_team_entries.map(participationKey));
  unique(
    c.team_seasons,
    (row) => row.team_id + "/" + row.season_id,
    "baseline.catalogue.team_seasons",
    "duplicate-team-season",
    fail,
  );
  for (const [index, row] of c.team_seasons.entries()) {
    if (!seasons.has(row.season_id) || !teams.has(row.team_id))
      fail("baseline.catalogue.team_seasons." + index, "invalid-team-season");
  }
  for (const [index, row] of c.competition_editions.entries()) {
    if (!seasons.has(row.season_id))
      fail("baseline.catalogue.competition_editions." + index, "invalid-edition-season");
  }

  const season = seasons.get(b.season_id);
  const edition = editions.get(b.competition_edition_id);
  if (!season || season.status !== "active" || season.starts_on >= season.ends_on)
    fail("batch.season_id", "missing-or-invalid-season");
  if (!edition || edition.status !== "active" || edition.season_id !== b.season_id)
    fail("batch.competition_edition_id", "missing-or-wrong-edition");
  if (edition && edition.external_id !== b.source.competition_external_id)
    fail("batch.source.competition_external_id", "official-edition-mismatch");
  const date = b.source.local_at.slice(0, 10);
  if (season && (date < season.starts_on || date > season.ends_on))
    fail("batch.source.local_at", "snapshot-outside-season");

  for (const [index, entry] of c.competition_team_entries.entries()) {
    const entryEdition = editions.get(entry.competition_edition_id);
    const teamSeason = teamSeasons.get(entry.team_season_id);
    if (
      !entryEdition ||
      !teamSeason ||
      !seasons.has(entryEdition.season_id) ||
      teamSeason.season_id !== entryEdition.season_id ||
      !teams.has(teamSeason.team_id)
    )
      fail(participationPath + "." + index, "invalid-competition-entry");
  }

  const checkLinks = (row: Row, path: string, active: boolean) => {
    const rowEdition = editions.get(row.competition_edition_id);
    if (!rowEdition || !seasons.has(rowEdition.season_id)) fail(path, "missing-edition-link");
    if (row.team_season_id) {
      const teamSeason = teamSeasons.get(row.team_season_id);
      const team = teamSeason && teams.get(teamSeason.team_id);
      if (
        !teamSeason ||
        !team ||
        teamSeason.season_id !== rowEdition?.season_id ||
        !entries.has(participation(row.competition_edition_id, row.team_season_id)) ||
        (active && (!teamSeason.is_active || team.status !== "active"))
      )
        fail(path, "missing-or-inactive-team-participation");
    }
    if (row.opponent_id) {
      const opponent = opponents.get(row.opponent_id);
      if (!opponent || (active && opponent.status !== "active"))
        fail(path, "missing-or-inactive-opponent");
    }
  };

  checkRowIdentities(s.standing_entries, "baseline.standing_entries", fail);
  for (const [index, row] of s.standing_entries.entries())
    checkLinks(row, "baseline.standing_entries." + index, false);

  const rows = b.rows.map(({ entry }) => entry);
  checkRowIdentities(rows, "batch.rows", fail);
  unique(
    b.rows,
    (row) => row.source_participant_id.toLowerCase(),
    "batch.rows",
    "duplicate-source-participant",
    fail,
  );
  if (rows.length !== b.source.participant_count) fail("batch.rows", "incomplete-source-table");
  if (rows.some((row) => row.position > b.source.participant_count))
    fail("batch.rows", "position-outside-source-table");

  const previousById = byId(s.standing_entries);
  const previousByParticipant = new Map(s.standing_entries.map((row) => [participant(row), row]));
  const includedIds = new Set(rows.map((row) => row.id));
  const includedTeams = new Set(rows.map((row) => row.team_season_id));
  for (const [index, row] of s.standing_entries.entries()) {
    if (row.competition_edition_id === b.competition_edition_id && !includedIds.has(row.id))
      fail("baseline.standing_entries." + index, "existing-row-omitted");
  }
  for (const [index, entry] of c.competition_team_entries.entries()) {
    if (
      entry.competition_edition_id === b.competition_edition_id &&
      !includedTeams.has(entry.team_season_id)
    )
      fail(participationPath + "." + index, "competition-team-omitted");
  }

  let wins = 0;
  let draws = 0;
  let losses = 0;
  let goalsFor = 0;
  let goalsAgainst = 0;
  for (const [index, row] of rows.entries()) {
    const path = "batch.rows." + index + ".entry";
    if (row.competition_edition_id !== b.competition_edition_id) fail(path, "row-edition-mismatch");
    checkLinks(row, path, true);
    const key = participant(row);
    const previous = previousById.get(row.id);
    const previousParticipant = previousByParticipant.get(key);
    if (
      (previous && participant(previous) !== key) ||
      (previousParticipant && previousParticipant.id !== row.id)
    )
      fail(path, "existing-identity-conflict");

    if (row.points !== 3 * row.won + row.drawn) fail(path + ".points", "points-mismatch");
    if (!row.played && (row.goals_for || row.goals_against)) fail(path, "goals-without-matches");
    if (
      row.goals_for < row.won ||
      row.goals_against < row.lost ||
      (!row.won && row.goals_against - row.goals_for < row.lost) ||
      (!row.lost && row.goals_for - row.goals_against < row.won)
    )
      fail(path, "goals-inconsistent-with-outcomes");
    wins += row.won;
    draws += row.drawn;
    losses += row.lost;
    goalsFor += row.goals_for;
    goalsAgainst += row.goals_against;
  }
  if (wins !== losses || draws % 2 || goalsFor !== goalsAgainst)
    fail("batch.rows", "unbalanced-league-statistics");

  return report();
}
