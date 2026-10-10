// @vitest-environment node
import { readFileSync } from "node:fs";
import { afterEach, describe, expect, it, vi } from "vitest";
import { planContentIntake } from "../../scripts/content-intake/plan.ts";
import type { Batch } from "../../scripts/content-intake/schema.ts";
import { intakeFixture, intakeId } from "../fixtures/content-intake.ts";

const run = (f = intakeFixture()) => planContentIntake(f.batch, f.snapshot, f.now);
type ArticleBody = Batch["records"]["articles"][number]["body"];
afterEach(() => vi.restoreAllMocks());

describe("T030 post-merge review regressions", () => {
  it("requires a v2 snapshot with an explicit competition entry catalogue", () => {
    const f = intakeFixture();
    expect(run(f).issues).toEqual([]);
    const { competition_team_entries: entries, ...catalogue } = f.snapshot.catalogue;
    expect(entries).toHaveLength(1);
    expect(planContentIntake(f.batch, { ...f.snapshot, catalogue }, f.now).status).toBe("BLOCKED");
    expect(planContentIntake(f.batch, { ...f.snapshot, schema_version: 1 }, f.now).status).toBe(
      "BLOCKED",
    );
  });

  it("accepts another team only when its exact competition entry is present", () => {
    const f = intakeFixture();
    f.snapshot.catalogue.team_seasons.push({
      ...f.snapshot.catalogue.team_seasons[0],
      id: intakeId(90),
    });
    f.snapshot.catalogue.competition_team_entries.push({
      id: intakeId(92),
      team_season_id: intakeId(90),
      competition_edition_id: intakeId(5),
    });
    f.batch.records.matches[0].team_season_id = intakeId(90);
    expect(run(f).issues).toEqual([]);
  });

  it("rejects duplicate competition pairs even with different row IDs", () => {
    const f = intakeFixture();
    f.snapshot.catalogue.competition_team_entries.push({
      ...f.snapshot.catalogue.competition_team_entries[0],
      id: intakeId(92),
    });
    expect(run(f).issues).toContainEqual({
      path: "snapshot.catalogue.competition_team_entries.1",
      code: "duplicate-identity",
    });
  });

  it.each(["team_season_id", "competition_edition_id"] as const)(
    "rejects a competition entry with a missing %s",
    (field) => {
      const f = intakeFixture();
      f.snapshot.catalogue.competition_team_entries[0][field] = intakeId(90);
      expect(run(f).issues).toContainEqual({
        path: `snapshot.catalogue.competition_team_entries.0.${field}`,
        code: "missing-reference",
      });
    },
  );

  it("rejects an unregistered team even when its season matches the competition", () => {
    const f = intakeFixture();
    f.snapshot.catalogue.team_seasons.push({
      ...f.snapshot.catalogue.team_seasons[0],
      id: intakeId(90),
    });
    f.batch.records.matches[0].team_season_id = intakeId(90);
    expect(run(f).issues).toContainEqual({
      path: "result.matches.0",
      code: "missing-competition-entry",
    });
  });

  it.each(["played", "cancelled", "abandoned"] as const)(
    "blocks venue replacement for %s matches",
    (status) => {
      const f = intakeFixture();
      const match = f.batch.records.matches[0];
      match.status = status;
      if (status === "played") {
        match.home_score = 1;
        match.away_score = 0;
      }
      f.snapshot.records.matches = structuredClone(f.batch.records.matches);
      f.snapshot.catalogue.venues.push({ id: intakeId(91), slug: "other-venue", status: "active" });
      match.venue_id = intakeId(91);
      expect(run(f).issues).toContainEqual({
        path: "batch.records.matches.0",
        code: "immutable-historical-match",
      });
    },
  );

  it.each(["draft", "archived", "published"] as const)(
    "rejects every scalar body in %s articles",
    (state) => {
      for (const body of [null, true, 123, "scalar body"]) {
        const f = intakeFixture();
        f.batch.records.articles[0].publication_status = state;
        f.batch.records.articles[0].body = body;
        expect(run(f).status).toBe("BLOCKED");
      }
    },
  );

  it.each(["draft", "archived"] as const)(
    "accepts object and array bodies in %s state",
    (state) => {
      const bodies: ArticleBody[] = [{}, [], { nested: [null, true, 123] }];
      for (const body of bodies) {
        const f = intakeFixture();
        f.batch.records.articles[0].publication_status = state;
        f.batch.records.articles[0].body = body;
        expect(run(f).issues).toEqual([]);
      }
    },
  );

  it.each([null, intakeId(7)])(
    "blocks historical venue changes from %s including clearing/filling",
    (before) => {
      const f = intakeFixture();
      f.batch.records.matches[0].status = "cancelled";
      f.batch.records.matches[0].venue_id = before;
      f.snapshot.records.matches = structuredClone(f.batch.records.matches);
      f.batch.records.matches[0].venue_id = before === null ? intakeId(7) : null;
      expect(run(f).issues.map((issue) => issue.code)).toContain("immutable-historical-match");
    },
  );

  it("allows changing a scheduled venue while leaving a historical venue unchanged", () => {
    const f = intakeFixture();
    f.snapshot.records.matches = structuredClone(f.batch.records.matches);
    f.batch.records.matches[0].venue_id = null;
    expect(run(f).issues).toEqual([]);
    f.batch.records.matches[0].status = "cancelled";
    f.snapshot.records.matches = structuredClone(f.batch.records.matches);
    expect(run(f).issues).toEqual([]);
  });

  it.each(["title", "excerpt", "meta_title", "meta_description"] as const)(
    "rejects NUL in article %s without logging content",
    (field) => {
      const f = intakeFixture();
      f.batch.records.articles[0][field] = "PRIVATE_VALUE_WITH\u0000INVALID_TEXT";
      const result = run(f);
      expect(result.status).toBe("BLOCKED");
      expect(JSON.stringify(result)).not.toContain("PRIVATE_VALUE");
    },
  );

  it.each<ArticleBody>([{ nested: ["invalid\u0000text"] }, { ["invalid\u0000key"]: "text" }])(
    "rejects NUL within a JSON body",
    (body) => {
      const f = intakeFixture();
      f.batch.records.articles[0].publication_status = "draft";
      f.batch.records.articles[0].body = body;
      expect(run(f).status).toBe("BLOCKED");
    },
  );

  it("compares ISO dates even if the runtime uses US locale field order", () => {
    const NativeFormatter = Intl.DateTimeFormat;
    vi.spyOn(Intl, "DateTimeFormat").mockImplementation(function (_locales, options) {
      return new NativeFormatter("en-US", options);
    });
    expect(run().issues).toEqual([]);
  });

  it.each([
    ["2026-06-30T22:00:00.000Z", false],
    ["2026-06-30T21:59:59.000Z", true],
    ["2027-06-30T21:59:59.000Z", false],
    ["2027-06-30T22:00:00.000Z", true],
  ])("uses Prague-local season boundaries for %s", (kickoff, outside) => {
    const f = intakeFixture();
    f.batch.records.matches[0].kickoff_at = kickoff;
    expect(
      run(f).issues.some((issue) => issue.code === "kickoff-outside-season-review-required"),
    ).toBe(outside);
  });

  it("declares the same supported Node versions in the package and lockfile", () => {
    const pkg = JSON.parse(readFileSync("package.json", "utf8"));
    const lock = JSON.parse(readFileSync("package-lock.json", "utf8"));
    expect(pkg.engines.node).toBe("^22.18.0 || >=24.0.0");
    expect(lock.packages[""].engines.node).toBe(pkg.engines.node);
  });
});
