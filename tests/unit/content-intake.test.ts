// @vitest-environment node
import { describe, expect, it } from "vitest";
import { digest, planContentIntake } from "../../scripts/content-intake/plan.ts";
import { intakeFixture, intakeId } from "../fixtures/content-intake.ts";

function plan(fixture = intakeFixture()) {
  return planContentIntake(fixture.batch, fixture.snapshot, fixture.now);
}
describe("offline content intake", () => {
  it("plans a complete synthetic batch without granting apply/release permission", () => {
    const result = plan();
    expect(result.issues).toEqual([]);
    expect(result.status).toBe("OFFLINE_PLAN");
    expect(result.can_apply).toBe(false);
    expect(result.summary).toEqual({ create: 6, update: 0, unchanged: 0 });
    expect(result.pending_gates).toContain("media-file-verification");
  });
  it("reports the same rows as unchanged on repeat without mutating inputs", () => {
    const fixture = intakeFixture();
    fixture.snapshot.records = structuredClone(fixture.batch.records);
    const before = JSON.stringify(fixture);
    expect(plan(fixture).summary).toEqual({ create: 0, update: 0, unchanged: 6 });
    expect(JSON.stringify(fixture)).toBe(before);
  });
  it("binds all input and snapshot content to hashes, independent of property order", () => {
    expect(digest({ a: 1, b: 2 })).toBe(digest({ b: 2, a: 1 }));
    const fixture = intakeFixture();
    const first = plan(fixture);
    fixture.batch.records.articles[0].title = "Změněný testovací název";
    expect(plan(fixture).batch_sha256).not.toBe(first.batch_sha256);
    expect(plan(fixture).snapshot_sha256).toBe(first.snapshot_sha256);
  });
  it("reports changed field names and hashes without leaking article text or evidence", () => {
    const fixture = intakeFixture();
    fixture.snapshot.records = structuredClone(fixture.batch.records);
    fixture.batch.records.articles[0].body = {
      version: 1,
      blocks: [{ type: "paragraph", text: "PRIVATE_TEST_TEXT" }],
    };
    const result = plan(fixture);
    expect(result.changes.find((r) => r.table === "articles")).toMatchObject({
      operation: "update",
      fields: ["body"],
    });
    expect(JSON.stringify(result)).not.toContain("PRIVATE_TEST_TEXT");
    expect(JSON.stringify(result)).not.toContain("synthetic-rights");
  });
  it.each([
    [
      "duplicate UUID",
      (f: ReturnType<typeof intakeFixture>) =>
        f.batch.records.matches.push({
          ...f.batch.records.matches[0],
          id: f.batch.records.matches[0].id.toUpperCase(),
        }),
      "duplicate-identity",
    ],
    [
      "different UUID same slug",
      (f: ReturnType<typeof intakeFixture>) =>
        f.snapshot.records.matches.push({ ...f.batch.records.matches[0], id: intakeId(99) }),
      "duplicate-identity",
    ],
    [
      "different slug same official ID",
      (f: ReturnType<typeof intakeFixture>) =>
        f.snapshot.records.matches.push({
          ...f.batch.records.matches[0],
          id: intakeId(99),
          slug: "another-match",
        }),
      "duplicate-identity",
    ],
    [
      "duplicate match report",
      (f: ReturnType<typeof intakeFixture>) =>
        f.snapshot.records.articles.push({
          ...f.batch.records.articles[0],
          id: intakeId(99),
          slug: "another-report",
        }),
      "duplicate-identity",
    ],
    [
      "missing opponent",
      (f: ReturnType<typeof intakeFixture>) => {
        f.snapshot.catalogue.opponents = [];
      },
      "missing-reference",
    ],
    [
      "unknown author",
      (f: ReturnType<typeof intakeFixture>) => {
        f.batch.records.articles[0].author_profile_id = intakeId(99);
      },
      "missing-reference",
    ],
    [
      "missing approval",
      (f: ReturnType<typeof intakeFixture>) => {
        f.batch.evidence.articles = [];
      },
      "missing-approval-evidence",
    ],
    [
      "score without played",
      (f: ReturnType<typeof intakeFixture>) => {
        f.batch.records.matches[0].home_score = 2;
      },
      "score-status-mismatch",
    ],
    [
      "played without score",
      (f: ReturnType<typeof intakeFixture>) => {
        f.batch.records.matches[0].status = "played";
      },
      "score-status-mismatch",
    ],
    [
      "half score without pair",
      (f: ReturnType<typeof intakeFixture>) => {
        f.batch.records.matches[0].halftime_home_score = 1;
      },
      "invalid-halftime-pair",
    ],
    [
      "private cover",
      (f: ReturnType<typeof intakeFixture>) => {
        f.batch.records.articles[0].cover_media_id = intakeId(10);
      },
      "requires-active-public-media-with-alt-and-dimensions",
    ],
    [
      "missing alt",
      (f: ReturnType<typeof intakeFixture>) => {
        f.batch.records.media_assets[1].alt_text = "";
      },
      "requires-active-public-media-with-alt-and-dimensions",
    ],
    [
      "unstripped photo",
      (f: ReturnType<typeof intakeFixture>) => {
        f.batch.evidence.media_assets[1].metadata_stripped = false;
      },
      "requires-private-original-and-stripped-public-variant",
    ],
    [
      "unrelated original prefix",
      (f: ReturnType<typeof intakeFixture>) => {
        f.batch.records.media_assets[0].object_path = "another/original.jpg";
      },
      "requires-private-original-and-stripped-public-variant",
    ],
    [
      "SVG intake",
      (f: ReturnType<typeof intakeFixture>) => {
        f.batch.records.media_assets[1].mime_type = "image/svg+xml";
      },
      "photo-intake-does-not-accept-svg",
    ],
    [
      "gallery without photos",
      (f: ReturnType<typeof intakeFixture>) => {
        f.batch.records.gallery_media = [];
      },
      "published-gallery-needs-photo",
    ],
    [
      "inactive category",
      (f: ReturnType<typeof intakeFixture>) => {
        f.snapshot.catalogue.article_categories[0].is_active = false;
      },
      "inactive-article-category",
    ],
    [
      "missing publication date",
      (f: ReturnType<typeof intakeFixture>) => {
        f.batch.records.articles[0].published_at = null;
      },
      "published-date-required",
    ],
    [
      "unsafe article body",
      (f: ReturnType<typeof intakeFixture>) => {
        f.batch.records.articles[0].body = {
          version: 1,
          blocks: [{ type: "link", label: "Unsafe", href: "javascript:alert(1)" }],
        };
      },
      "invalid-public-article-body",
    ],
    [
      "source check after approval",
      (f: ReturnType<typeof intakeFixture>) => {
        f.batch.evidence.matches[0].verified_at = "2026-10-11T00:00:00Z";
      },
      "source-verification-after-approval",
    ],
    [
      "stale snapshot",
      (f: ReturnType<typeof intakeFixture>) => {
        f.snapshot.captured_at = "2026-10-08T00:00:00Z";
      },
      "snapshot-older-than-24h",
    ],
    [
      "target mismatch",
      (f: ReturnType<typeof intakeFixture>) => {
        f.batch.target = "another-target";
      },
      "target-mismatch",
    ],
  ])("blocks %s", (_name, mutate, code) => {
    const fixture = intakeFixture();
    mutate(fixture);
    const result = plan(fixture);
    expect(result.status).toBe("BLOCKED");
    expect(result.can_apply).toBe(false);
    expect(result.issues.map((i) => i.code)).toContain(code);
  });
  it.each([
    "http://www.fotbal.cz/souteze/a",
    "https://www.fotbal.cz.evil.test/souteze/a",
    "https://fotbal.cz@evil.test/souteze/a",
    "https://www.fotbal.cz/",
  ])("rejects unapproved source %s", (source_url) => {
    const fixture = intakeFixture();
    fixture.batch.evidence.matches[0].source_url = source_url;
    expect(plan(fixture).status).toBe("BLOCKED");
  });
  it("rejects unknown fields, private managed timestamps and direct historical snapshot writes", () => {
    const fixture = intakeFixture();
    const input = {
      ...fixture.batch,
      records: {
        ...fixture.batch.records,
        matches: [
          {
            ...fixture.batch.records.matches[0],
            team_name_snapshot: "FORGED",
            created_at: "SECRET_TEST",
          },
        ],
      },
    };
    const result = planContentIntake(input, fixture.snapshot, fixture.now);
    expect(result.status).toBe("BLOCKED");
    expect(JSON.stringify(result)).not.toContain("SECRET_TEST");
    expect(result.changes).toEqual([]);
  });
  it("refuses production snapshot metadata", () => {
    const fixture = intakeFixture();
    expect(
      planContentIntake(
        fixture.batch,
        { ...fixture.snapshot, environment: "production" },
        fixture.now,
      ).status,
    ).toBe("BLOCKED");
  });
  it("preserves historical identities while flagging an official score correction for review", () => {
    const fixture = intakeFixture();
    Object.assign(fixture.batch.records.matches[0], {
      status: "played",
      home_score: 1,
      away_score: 0,
    });
    fixture.snapshot.records.matches = structuredClone(fixture.batch.records.matches);
    fixture.batch.records.matches[0].home_score = 2;
    expect(plan(fixture).reviews).toContainEqual({
      path: "batch.records.matches.0",
      code: "official-term-or-result-change",
    });
    expect(plan(fixture).issues).toEqual([]);
    fixture.batch.records.matches[0].club_side = "away";
    expect(plan(fixture).issues.map((i) => i.code)).toContain("immutable-historical-match");
  });
  it("rejects a terminal match returning to scheduled", () => {
    const fixture = intakeFixture();
    fixture.snapshot.records.matches = [
      { ...fixture.batch.records.matches[0], status: "cancelled" },
    ];
    expect(plan(fixture).issues.map((i) => i.code)).toContain("immutable-historical-match");
  });
  it("checks consistent season relations and Prague local calendar date", () => {
    const fixture = intakeFixture();
    fixture.batch.records.matches[0].kickoff_at = "2026-06-30T22:30:00Z"; // July 1 in Prague.
    expect(plan(fixture).issues).toEqual([]);
    fixture.batch.records.matches[0].kickoff_at = "2026-06-30T20:00:00Z";
    expect(plan(fixture).issues.map((i) => i.code)).toContain(
      "kickoff-outside-season-review-required",
    );
    fixture.snapshot.catalogue.competition_editions[0].season_id = intakeId(99);
    expect(plan(fixture).issues.map((i) => i.code)).toContain("season-mismatch");
  });
  it("does not silently overwrite an existing media object", () => {
    const fixture = intakeFixture();
    fixture.snapshot.records.media_assets = structuredClone(fixture.batch.records.media_assets);
    fixture.batch.records.media_assets[1].size_bytes++;
    expect(plan(fixture).issues.map((i) => i.code)).toContain(
      "media-bytes-need-new-asset-and-path",
    );
  });
  it("requires gallery approval even for membership-only changes", () => {
    const fixture = intakeFixture();
    fixture.snapshot.records.galleries = structuredClone(fixture.batch.records.galleries);
    fixture.batch.records.galleries = [];
    fixture.batch.evidence.galleries = [];
    expect(plan(fixture).issues.map((i) => i.code)).toContain(
      "gallery-approval-required-for-membership-change",
    );
  });
  it("rejects an empty batch", () => {
    const fixture = intakeFixture();
    fixture.batch.records = structuredClone(fixture.snapshot.records);
    expect(plan(fixture).issues.map((i) => i.code)).toContain("batch-must-contain-1-to-500-rows");
  });
  it("does not change a public URL or official match identity in place", () => {
    const fixture = intakeFixture();
    fixture.snapshot.records = structuredClone(fixture.batch.records);
    fixture.batch.records.matches[0].external_id = "another-official-id";
    fixture.batch.records.articles[0].slug = "different-public-url";
    expect(plan(fixture).issues.map((i) => i.code)).toEqual(
      expect.arrayContaining([
        "official-identity-change-requires-separate-review",
        "slug-change-requires-redirect-workflow",
      ]),
    );
  });
  it("matches PostgreSQL integer limits for dimensions and display order", () => {
    const fixture = intakeFixture();
    fixture.batch.records.media_assets[0].width = 2147483648;
    fixture.batch.records.gallery_media[0].display_order = 2147483648;
    expect(plan(fixture).status).toBe("BLOCKED");
  });
  it("treats equivalent UUID case and ISO offsets as unchanged", () => {
    const fixture = intakeFixture();
    fixture.snapshot.records = structuredClone(fixture.batch.records);
    fixture.batch.records.matches[0].id = fixture.batch.records.matches[0].id.toUpperCase();
    fixture.batch.records.matches[0].kickoff_at = "2026-10-11T16:00:00+02:00";
    const result = plan(fixture);
    expect(result.issues).toEqual([]);
    expect(result.summary).toEqual({ create: 0, update: 0, unchanged: 6 });
  });
  it.each(["../outside.jpg", "/absolute.jpg", "photo/../outside.jpg", "photo\\outside.jpg"])(
    "rejects unsafe object path %s",
    (path) => {
      const fixture = intakeFixture();
      fixture.batch.records.media_assets[0].object_path = path;
      expect(plan(fixture).status).toBe("BLOCKED");
    },
  );
});
