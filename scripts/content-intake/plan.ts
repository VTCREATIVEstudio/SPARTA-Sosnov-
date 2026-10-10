import { createHash } from "node:crypto";
import { batchSchema, snapshotSchema, hasValidArticleBody, tables } from "./schema.ts";
import type { Records, Table } from "./schema.ts";

type Row = Records[Table][number];
type Issue = { path: string; code: string };
type Change = {
  table: Table;
  key: string;
  operation: "create" | "update" | "unchanged";
  fields: string[];
  before_sha256: string | null;
  after_sha256: string;
};

export function canonicalJson(value: unknown): string {
  if (Array.isArray(value)) return `[${value.map(canonicalJson).join(",")}]`;
  if (value !== null && typeof value === "object")
    return `{${Object.entries(value)
      .sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0))
      .map(([key, item]) => `${JSON.stringify(key)}:${canonicalJson(item)}`)
      .join(",")}}`;
  return JSON.stringify(value);
}
export function digest(value: unknown) {
  return createHash("sha256").update(canonicalJson(value)).digest("hex");
}
function key(row: Row) {
  return "id" in row ? row.id : `${row.gallery_id}/${row.media_id}`;
}

/** Pure offline planning. It cannot attest snapshot completeness, rights or file bytes. */
export function planContentIntake(input: unknown, baseline: unknown, now = new Date()) {
  const issues: Issue[] = [];
  const reviews: Issue[] = [];
  const changes: Change[] = [];
  const fail = (path: string, code: string) => issues.push({ path, code });
  const batchResult = batchSchema.safeParse(input);
  const snapshotResult = snapshotSchema.safeParse(baseline);
  const report = () => ({
    schema_version: 1,
    status: issues.length ? "BLOCKED" : "OFFLINE_PLAN",
    can_apply: false,
    checked_at: now.toISOString(),
    batch_sha256: digest(input),
    snapshot_sha256: digest(baseline),
    issues,
    reviews,
    changes,
    summary: {
      create: changes.filter((c) => c.operation === "create").length,
      update: changes.filter((c) => c.operation === "update").length,
      unchanged: changes.filter((c) => c.operation === "unchanged").length,
    },
    pending_gates: [
      "snapshot-live-verification",
      "source-and-rights-review",
      "media-file-verification",
      "nonproduction-import-and-preview",
      "owner-approval",
      "production-preflight-and-postflight",
    ],
  });
  if (!batchResult.success || !snapshotResult.success) {
    for (const [prefix, result] of [
      ["batch", batchResult],
      ["snapshot", snapshotResult],
    ] as const) {
      if (!result.success)
        for (const issue of result.error.issues) {
          // Do not echo submitted text or Zod messages (which can contain user values).
          fail(`${prefix}.${issue.path.join(".")}`, issue.code);
        }
    }
    return report();
  }
  const batch = batchResult.data;
  const snapshot = snapshotResult.data;
  const future = (value: string) => Date.parse(value) > now.getTime();
  if (batch.target !== snapshot.target) fail("batch.target", "target-mismatch");
  if (future(batch.prepared_at)) fail("batch.prepared_at", "future-preparation");
  if (future(snapshot.captured_at)) fail("snapshot.captured_at", "future-snapshot");
  if (now.getTime() - Date.parse(snapshot.captured_at) > 86400000)
    fail("snapshot.captured_at", "snapshot-older-than-24h");
  const count = tables.reduce((sum, table) => sum + batch.records[table].length, 0);
  if (count === 0 || count > 500) fail("batch.records", "batch-must-contain-1-to-500-rows");

  const unique = <T>(rows: readonly T[], getKey: (row: T) => string | null, path: string) => {
    const seen = new Set<string>();
    for (const [index, row] of rows.entries()) {
      const value = getKey(row);
      if (value === null) continue;
      if (seen.has(value)) fail(`${path}.${index}`, "duplicate-identity");
      seen.add(value);
    }
  };
  for (const table of tables) {
    unique<Row>(batch.records[table], key, `batch.records.${table}`);
    unique<Row>(snapshot.records[table], key, `snapshot.records.${table}`);
  }
  for (const [name, rows] of Object.entries(snapshot.catalogue))
    unique(rows, (r) => r.id, `snapshot.catalogue.${name}`);
  unique(
    snapshot.catalogue.competition_team_entries,
    (r) => `${r.competition_edition_id}/${r.team_season_id}`,
    "snapshot.catalogue.competition_team_entries",
  );
  // Never collapse duplicate IDs into a map and silently choose a winner.
  if (issues.length) return report();
  const final = Object.fromEntries(
    tables.map((table) => {
      const rows = new Map<string, Row>(snapshot.records[table].map((row) => [key(row), row]));
      for (const row of batch.records[table]) rows.set(key(row), row);
      return [table, [...rows.values()]];
    }),
  ) as Records;
  for (const table of ["matches", "articles", "galleries"] as const)
    unique<{ slug: string }>(final[table], (r) => r.slug, `result.${table}.slug`);
  unique(
    final.matches,
    (r) => (r.external_id === null ? null : `${r.competition_edition_id}/${r.external_id}`),
    "result.matches.external_id",
  );
  unique(final.articles, (r) => r.match_id, "result.articles.match_id");
  unique(
    final.media_assets,
    (r) => `${r.bucket_id}/${r.object_path}`,
    "result.media_assets.object_path",
  );
  unique(
    final.gallery_media,
    (r) => `${r.gallery_id}/${r.display_order}`,
    "result.gallery_media.display_order",
  );

  const catalogue = snapshot.catalogue;
  const has = (rows: readonly { id: string }[], id: string | null, path: string) => {
    if (id !== null && !rows.some((row) => row.id === id)) fail(path, "missing-reference");
  };
  for (const [index, ts] of catalogue.team_seasons.entries()) {
    has(catalogue.teams, ts.team_id, `snapshot.catalogue.team_seasons.${index}.team_id`);
    has(catalogue.seasons, ts.season_id, `snapshot.catalogue.team_seasons.${index}.season_id`);
  }
  for (const [index, edition] of catalogue.competition_editions.entries())
    has(
      catalogue.seasons,
      edition.season_id,
      `snapshot.catalogue.competition_editions.${index}.season_id`,
    );
  for (const [index, season] of catalogue.seasons.entries())
    if (season.starts_on >= season.ends_on)
      fail(`snapshot.catalogue.seasons.${index}`, "invalid-season-range");
  for (const [index, entry] of catalogue.competition_team_entries.entries()) {
    const path = `snapshot.catalogue.competition_team_entries.${index}`;
    has(catalogue.team_seasons, entry.team_season_id, `${path}.team_season_id`);
    has(
      catalogue.competition_editions,
      entry.competition_edition_id,
      `${path}.competition_edition_id`,
    );
    const team = catalogue.team_seasons.find((r) => r.id === entry.team_season_id);
    const edition = catalogue.competition_editions.find(
      (r) => r.id === entry.competition_edition_id,
    );
    if (team && edition && team.season_id !== edition.season_id) fail(path, "season-mismatch");
  }
  const publicMedia = (id: string | null, path: string) => {
    has(final.media_assets, id, path);
    const media = final.media_assets.find((m) => m.id === id);
    if (
      media &&
      (media.bucket_id !== "club-public" ||
        media.status !== "active" ||
        !media.alt_text ||
        !media.width ||
        !media.height)
    )
      fail(path, "requires-active-public-media-with-alt-and-dimensions");
  };
  for (const table of ["matches", "articles", "galleries", "media_assets"] as const) {
    const evidence = batch.evidence[table];
    unique(evidence, (r) => r.id, `batch.evidence.${table}`);
    for (const [index, row] of batch.records[table].entries()) {
      const proof = evidence.find((e) => e.id === row.id);
      if (!proof) fail(`batch.records.${table}.${index}`, "missing-approval-evidence");
    }
    for (const [index, proof] of evidence.entries()) {
      if (!batch.records[table].some((r) => r.id === proof.id))
        fail(`batch.evidence.${table}.${index}`, "orphan-evidence");
      if (
        future(proof.approved_at) ||
        Date.parse(proof.approved_at) > Date.parse(batch.prepared_at)
      )
        fail(`batch.evidence.${table}.${index}.approved_at`, "approval-after-preparation");
    }
  }
  for (const [index, match] of final.matches.entries()) {
    const path = `result.matches.${index}`;
    has(catalogue.team_seasons, match.team_season_id, `${path}.team_season_id`);
    has(catalogue.opponents, match.opponent_id, `${path}.opponent_id`);
    has(
      catalogue.competition_editions,
      match.competition_edition_id,
      `${path}.competition_edition_id`,
    );
    has(catalogue.venues, match.venue_id, `${path}.venue_id`);
    const ts = catalogue.team_seasons.find((r) => r.id === match.team_season_id);
    const ce = catalogue.competition_editions.find((r) => r.id === match.competition_edition_id);
    if (ts && ce && ts.season_id !== ce.season_id) fail(path, "season-mismatch");
    if (
      !catalogue.competition_team_entries.some(
        (r) =>
          r.team_season_id === match.team_season_id &&
          r.competition_edition_id === match.competition_edition_id,
      )
    )
      fail(path, "missing-competition-entry");
    const season = catalogue.seasons.find((r) => r.id === ce?.season_id);
    const parts = new Intl.DateTimeFormat("en", {
      timeZone: "Europe/Prague",
      calendar: "gregory",
      numberingSystem: "latn",
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
    }).formatToParts(new Date(match.kickoff_at));
    const date = Object.fromEntries(parts.map((part) => [part.type, part.value]));
    const day = `${date.year.padStart(4, "0")}-${date.month}-${date.day}`;
    if (season && (day < season.starts_on || day > season.ends_on))
      fail(path, "kickoff-outside-season-review-required");
    if (
      match.status === "played"
        ? match.home_score === null || match.away_score === null
        : match.home_score !== null || match.away_score !== null
    )
      fail(path, "score-status-mismatch");
    const half = [match.halftime_home_score, match.halftime_away_score];
    if (half.some((v) => v !== null) && (half.some((v) => v === null) || match.status !== "played"))
      fail(path, "invalid-halftime-pair");
  }
  const terminal = new Set(["played", "cancelled", "abandoned"]);
  for (const [index, match] of batch.records.matches.entries()) {
    const path = `batch.records.matches.${index}`;
    const proof = batch.evidence.matches.find((r) => r.id === match.id);
    if (match.external_id === null) fail(path, "requires-official-match-id");
    if (
      proof &&
      (future(proof.verified_at) || Date.parse(proof.verified_at) > Date.parse(proof.approved_at))
    )
      fail(path, "source-verification-after-approval");
    const previous = snapshot.records.matches.find((r) => r.id === match.id);
    if (previous && terminal.has(previous.status)) {
      if (
        !terminal.has(match.status) ||
        ["team_season_id", "opponent_id", "competition_edition_id", "club_side", "venue_id"].some(
          (field) =>
            previous[field as keyof typeof previous] !== match[field as keyof typeof match],
        )
      )
        fail(path, "immutable-historical-match");
    }
    if (
      previous &&
      [
        "kickoff_at",
        "status",
        "home_score",
        "away_score",
        "halftime_home_score",
        "halftime_away_score",
      ].some(
        (field) => previous[field as keyof typeof previous] !== match[field as keyof typeof match],
      )
    )
      reviews.push({ path, code: "official-term-or-result-change" });
  }
  for (const table of ["articles", "galleries"] as const) {
    for (const [index, row] of final[table].entries()) {
      const path = `result.${table}.${index}`;
      has(catalogue.teams, row.team_id, `${path}.team_id`);
      has(final.matches, row.match_id, `${path}.match_id`);
      has(final.media_assets, row.cover_media_id, `${path}.cover_media_id`);
      if ("category_id" in row) {
        has(catalogue.article_categories, row.category_id, `${path}.category_id`);
        has(catalogue.profiles, row.author_profile_id, `${path}.author_profile_id`);
      }
      if (row.publication_status === "published") {
        if (row.published_at === null) fail(path, "published-date-required");
        publicMedia(row.cover_media_id, `${path}.cover_media_id`);
        if ("body" in row) {
          if (!hasValidArticleBody(row.body)) fail(`${path}.body`, "invalid-public-article-body");
          if (!catalogue.article_categories.find((c) => c.id === row.category_id)?.is_active)
            fail(path, "inactive-article-category");
        } else if (!final.gallery_media.some((item) => item.gallery_id === row.id))
          fail(path, "published-gallery-needs-photo");
      }
    }
  }
  for (const [index, item] of final.gallery_media.entries()) {
    const path = `result.gallery_media.${index}`;
    has(final.galleries, item.gallery_id, `${path}.gallery_id`);
    publicMedia(item.media_id, `${path}.media_id`);
  }
  // Gallery membership edits need approval of the complete resulting gallery too.
  for (const [index, item] of batch.records.gallery_media.entries())
    if (!batch.records.galleries.some((r) => r.id === item.gallery_id))
      fail(
        `batch.records.gallery_media.${index}`,
        "gallery-approval-required-for-membership-change",
      );
  for (const [index, gallery] of final.galleries.entries())
    if (
      gallery.cover_media_id !== null &&
      !final.gallery_media.some(
        (r) => r.gallery_id === gallery.id && r.media_id === gallery.cover_media_id,
      )
    )
      fail(`result.galleries.${index}.cover_media_id`, "cover-must-belong-to-gallery");
  for (const [index, media] of final.media_assets.entries())
    has(catalogue.profiles, media.uploaded_by, `result.media_assets.${index}.uploaded_by`);
  for (const [index, media] of batch.records.media_assets.entries()) {
    const path = `batch.records.media_assets.${index}`;
    const proof = batch.evidence.media_assets.find((r) => r.id === media.id);
    // MVP photographic intake only; SVGs require their separate sanitization workflow.
    if (media.mime_type === "image/svg+xml") fail(path, "photo-intake-does-not-accept-svg");
    const previous = snapshot.records.media_assets.find((r) => r.id === media.id);
    if (
      previous &&
      [
        "bucket_id",
        "object_path",
        "mime_type",
        "size_bytes",
        "width",
        "height",
        "original_filename",
      ].some(
        (field) => previous[field as keyof typeof previous] !== media[field as keyof typeof media],
      )
    )
      fail(path, "media-bytes-need-new-asset-and-path");
    if (media.bucket_id === "club-public") {
      publicMedia(media.id, path);
      const original = final.media_assets.find((r) => r.id === proof?.original_media_id);
      if (
        !proof?.metadata_stripped ||
        !original ||
        original.bucket_id !== "club-originals" ||
        original.status !== "active" ||
        original.object_path.split("/")[0] !== media.object_path.split("/")[0]
      )
        fail(path, "requires-private-original-and-stripped-public-variant");
    } else if (proof?.original_media_id !== null)
      fail(path, "original-cannot-reference-another-original");
  }
  for (const table of tables)
    for (const row of batch.records[table]) {
      const previous = snapshot.records[table].find((r) => key(r) === key(row));
      if (previous && "slug" in previous && "slug" in row && previous.slug !== row.slug)
        fail(`batch.records.${table}.${key(row)}`, "slug-change-requires-redirect-workflow");
      if (
        previous &&
        "external_id" in previous &&
        "external_id" in row &&
        (previous.external_id !== row.external_id ||
          previous.competition_edition_id !== row.competition_edition_id)
      )
        fail(
          `batch.records.${table}.${key(row)}`,
          "official-identity-change-requires-separate-review",
        );
      const fields = Object.keys(row)
        .filter(
          (field) =>
            !previous ||
            canonicalJson(previous[field as keyof typeof previous]) !==
              canonicalJson(row[field as keyof typeof row]),
        )
        .sort();
      changes.push({
        table,
        key: key(row),
        operation: !previous ? "create" : fields.length ? "update" : "unchanged",
        fields,
        before_sha256: previous ? digest(previous) : null,
        after_sha256: digest(row),
      });
    }
  return report();
}
