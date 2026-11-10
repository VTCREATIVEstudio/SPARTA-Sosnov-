import { createHash } from "node:crypto";
import { describe, expect, it } from "vitest";
import {
  inspectStandingEntries,
  standingEntriesReviewSubject,
} from "../../scripts/content-intake/standing-entries.ts";
import { intakeFixture, intakeId } from "../fixtures/content-intake";

const now = new Date("2026-10-10T11:00:00Z");
const hash = (bytes: Uint8Array) => createHash("sha256").update(bytes).digest("hex");

function fixture() {
  const { snapshot } = intakeFixture();
  const {
    teams,
    seasons,
    team_seasons,
    competition_editions,
    competition_team_entries,
    opponents,
  } = snapshot.catalogue;
  const target = {
    target: snapshot.target,
    environment: snapshot.environment,
    project_ref: "synthetic-test",
    db_host: "127.0.0.1",
    db_port: 54322,
    db_name: "postgres",
    storage_origin: "http://127.0.0.1:54321",
  };
  const tableBytes = Buffer.from("test input bytes");
  const primaryBytes = [Buffer.from("test evidence bytes")];
  const row = {
    id: intakeId(50),
    competition_edition_id: competition_editions[0].id,
    team_season_id: team_seasons[0].id as string | null,
    opponent_id: null as string | null,
    position: 1,
    played: 1,
    won: 1,
    drawn: 0,
    lost: 0,
    goals_for: 2,
    goals_against: 1,
    points: 3,
    is_public: false,
  };
  const batch = {
    contract: "standing-entries",
    schema_version: 1,
    batch_id: "test-batch",
    target,
    competition_edition_id: row.competition_edition_id,
    season_id: seasons[0].id,
    prepared_at: "2026-10-10T10:00:00Z",
    source: {
      source_url: "https://www.fotbal.cz/souteze/synthetic-test",
      competition_external_id: "test-edition",
      table_sha256: hash(tableBytes),
      primary_sha256: primaryBytes.map(hash),
      participant_count: 2,
      local_at: "2026-10-10T07:18",
      time_zone: "Europe/Prague",
      valid_at: "2026-10-10T05:18Z",
    },
    rows: [
      { source_participant_id: "test-team-a", source_team_name: "Fixture A", entry: row },
      {
        source_participant_id: "test-team-b",
        source_team_name: "Fixture B",
        entry: {
          ...row,
          id: intakeId(51),
          team_season_id: null,
          opponent_id: opponents[0].id,
          position: 2,
          won: 0,
          lost: 1,
          goals_for: 1,
          goals_against: 2,
          points: 0,
        },
      },
    ],
  };
  const baseline = {
    contract: "standing-entries-baseline",
    schema_version: 1,
    target: { ...target },
    captured_at: snapshot.captured_at,
    export_ref: snapshot.export_ref,
    scope: "complete-standings-and-catalogue",
    catalogue: {
      teams,
      seasons,
      team_seasons,
      competition_editions: competition_editions.map((edition) => ({
        ...edition,
        external_id: "test-edition",
      })),
      competition_team_entries,
      opponents,
    },
    standing_entries: [] as (typeof row)[],
  };
  const input = { batch, baseline, tableBytes, primaryBytes };
  const trust = () => ({
    allowedTargets: [{ ...target }],
    productionProjectRefs: ["excluded-project"],
    productionDbHosts: ["excluded-db"],
    review: {
      ref: "test-review",
      state: "accepted-for-planning",
      reviewed_at: "2026-10-10T10:30:00Z",
      expires_at: "2026-10-10T12:00:00Z",
      subject_sha256: standingEntriesReviewSubject(batch, baseline),
    },
  });
  return { input, trust };
}

type Fixture = ReturnType<typeof fixture>;

describe("standing_entries v1 offline contract", () => {
  it("accepts exact source, provenance, target and independent planning approval", () => {
    const { input, trust } = fixture();
    const before = structuredClone(input.batch);
    expect(inspectStandingEntries(input, trust(), now)).toMatchObject({
      status: "CONTRACT_CHECK_ONLY",
      can_apply: false,
      issues: [],
    });
    expect(input.batch).toEqual(before);
  });

  it("preserves source rank even when it differs from sorting by points", () => {
    const { input, trust } = fixture();
    input.batch.rows[0].entry.position = 2;
    input.batch.rows[1].entry.position = 1;
    expect(inspectStandingEntries(input, trust(), now).issues).toEqual([]);
  });

  it.each<[string, (input: Fixture["input"]) => void, string]>([
    [
      "duplicate position",
      ({ batch }) => {
        batch.rows[1].entry.position = 1;
      },
      "duplicate-position",
    ],
    [
      "duplicate UUID with case variation",
      ({ batch }) => {
        batch.rows[1].entry.id = batch.rows[0].entry.id.toUpperCase();
      },
      "duplicate-row-id",
    ],
    [
      "duplicate external participant ID",
      ({ batch }) => {
        batch.rows[1].source_participant_id = batch.rows[0].source_participant_id.toUpperCase();
      },
      "duplicate-source-participant",
    ],
    [
      "duplicate internal participant",
      ({ batch }) => {
        batch.rows[1].entry.opponent_id = null;
        batch.rows[1].entry.team_season_id = batch.rows[0].entry.team_season_id;
      },
      "duplicate-target-participant",
    ],
    [
      "missing opponent",
      ({ baseline }) => {
        baseline.catalogue.opponents = [];
      },
      "missing-or-inactive-opponent",
    ],
    [
      "missing competition membership",
      ({ baseline }) => {
        baseline.catalogue.competition_team_entries = [];
      },
      "missing-or-inactive-team-participation",
    ],
    [
      "wrong season",
      ({ batch }) => {
        batch.season_id = intakeId(53);
      },
      "missing-or-wrong-edition",
    ],
    [
      "different official edition",
      ({ batch }) => {
        batch.source.competition_external_id = "different-edition";
      },
      "official-edition-mismatch",
    ],
    [
      "malformed target URL",
      ({ baseline }) => {
        baseline.target.storage_origin = "not a URL";
      },
      "invalid_format",
    ],
    [
      "changed row ID",
      ({ baseline, batch }) => {
        baseline.standing_entries.push({ ...batch.rows[1].entry, id: intakeId(53) });
      },
      "existing-identity-conflict",
    ],
    [
      "invalid played balance",
      ({ batch }) => {
        batch.rows[0].entry.played = 2;
      },
      "custom",
    ],
    [
      "invalid smallint",
      ({ batch }) => {
        batch.rows[0].entry.goals_for = 32768;
      },
      "too_big",
    ],
    [
      "invalid points",
      ({ batch }) => {
        batch.rows[0].entry.points = 2;
      },
      "points-mismatch",
    ],
    [
      "wins without goals",
      ({ batch }) => {
        batch.rows[0].entry.goals_for = 0;
      },
      "goals-inconsistent-with-outcomes",
    ],
    [
      "inconsistent league totals",
      ({ batch }) => {
        batch.rows[0].entry.goals_for = 3;
      },
      "unbalanced-league-statistics",
    ],
    [
      "incomplete table",
      ({ batch }) => {
        batch.source.participant_count = 3;
      },
      "incomplete-source-table",
    ],
    [
      "changed XLSX bytes",
      (input) => {
        input.tableBytes = Buffer.from("changed");
      },
      "source-hash-mismatch",
    ],
    [
      "changed primary bytes",
      (input) => {
        input.primaryBytes = [Buffer.from("changed")];
      },
      "primary-evidence-hash-mismatch",
    ],
    [
      "missing primary bytes",
      (input) => {
        input.primaryBytes = [];
      },
      "primary-evidence-count-mismatch",
    ],
    [
      "invalid snapshot timezone",
      ({ batch }) => {
        batch.source.time_zone = "Unknown/Timezone";
      },
      "invalid-source-snapshot",
    ],
    [
      "snapshot offset does not match local time",
      ({ batch }) => {
        batch.source.valid_at = "2026-10-10T06:18Z";
      },
      "invalid-source-snapshot",
    ],
    [
      "stale target snapshot",
      ({ baseline }) => {
        baseline.captured_at = "2026-10-08T10:00:00Z";
      },
      "invalid-or-stale-baseline",
    ],
    [
      "target mismatch",
      ({ baseline }) => {
        baseline.target.project_ref = "other-project";
      },
      "target-mismatch",
    ],
    [
      "non-FAČR source",
      ({ batch }) => {
        batch.source.source_url = "https://example.com/souteze/test";
      },
      "custom",
    ],
    [
      "malformed source URL",
      ({ batch }) => {
        batch.source.source_url = "not a URL";
      },
      "invalid_format",
    ],
  ])("blocks %s", (_label, mutate, code) => {
    const { input, trust } = fixture();
    mutate(input);
    const report = inspectStandingEntries(input, trust(), now);
    expect(report.status).toBe("BLOCKED");
    expect(report.can_apply).toBe(false);
    expect(report.issues.map((issue) => issue.code)).toContain(code);
  });

  it("rejects a submitted goal_difference at the database row boundary", () => {
    const { input, trust } = fixture();
    Object.assign(input.batch.rows[0].entry, { goal_difference: 1 });
    expect(inspectStandingEntries(input, trust(), now).issues).toContainEqual({
      path: "batch.rows.0.entry",
      code: "unrecognized_keys",
    });
  });

  it("requires independently supplied approval and denies listed production identities", () => {
    const { input, trust } = fixture();
    expect(inspectStandingEntries(input, { ...trust(), review: null }, now).issues).toContainEqual({
      path: "trust.review",
      code: "missing-approval",
    });
    expect(
      inspectStandingEntries(
        input,
        {
          ...trust(),
          productionDbHosts: [input.batch.target.db_host],
        },
        now,
      ).issues,
    ).toContainEqual({
      path: "batch.target",
      code: "unapproved-or-production-target",
    });
  });

  it("invalidates approval if the canonical subject changes after review", () => {
    const { input, trust } = fixture();
    const approved = trust();
    input.batch.rows[1].entry.is_public = true;
    expect(inspectStandingEntries(input, approved, now).issues).toContainEqual({
      path: "trust.review",
      code: "invalid-or-changed-approval",
    });
  });

  it.each([
    { state: "revoked" },
    { expires_at: "2026-10-10T10:59:00Z" },
    { reviewed_at: "2026-10-10T09:59:00Z" },
  ])("rejects an unusable approval %j", (patch) => {
    const { input, trust } = fixture();
    const approved = trust();
    Object.assign(approved.review, patch);
    expect(inspectStandingEntries(input, approved, now).issues).toContainEqual({
      path: "trust.review",
      code: "invalid-or-changed-approval",
    });
  });
});
