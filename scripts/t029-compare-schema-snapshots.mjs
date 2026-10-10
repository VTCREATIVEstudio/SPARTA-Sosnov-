import { readFile } from "node:fs/promises";

const [baselinePath, productionPath, candidatePath] = process.argv.slice(2);

if (!baselinePath || !productionPath || !candidatePath) {
  console.error(
    "Usage: node scripts/t029-compare-schema-snapshots.mjs <11-migration-baseline.json> <production.json> <f4-01-candidate.json>",
  );
  process.exit(2);
}

async function loadSnapshot(path) {
  const snapshot = JSON.parse(await readFile(path, "utf8"));
  if (snapshot.format_version !== 1) {
    throw new Error(`${path}: unsupported snapshot format_version`);
  }
  return snapshot;
}

function compare(left, right, path = "$", changes = []) {
  if (Object.is(left, right)) return changes;

  if (Array.isArray(left) && Array.isArray(right)) {
    if (
      left.every((item) => item !== null && typeof item === "object") &&
      right.every((item) => item !== null && typeof item === "object")
    ) {
      const leftItems = new Map(left.map((item) => [JSON.stringify(item), item]));
      const rightItems = new Map(right.map((item) => [JSON.stringify(item), item]));
      const removed = [...leftItems.keys()]
        .filter((key) => !rightItems.has(key))
        .map((key) => leftItems.get(key));
      const added = [...rightItems.keys()]
        .filter((key) => !leftItems.has(key))
        .map((key) => rightItems.get(key));

      if (added.length || removed.length) changes.push({ path, added, removed });
      return changes;
    }
  }

  if (
    left !== null &&
    right !== null &&
    typeof left === "object" &&
    typeof right === "object" &&
    !Array.isArray(left) &&
    !Array.isArray(right)
  ) {
    const keys = [...new Set([...Object.keys(left), ...Object.keys(right)])].sort();
    for (const key of keys) {
      compare(left[key], right[key], `${path}.${key}`, changes);
    }
    return changes;
  }

  if (JSON.stringify(left) !== JSON.stringify(right)) {
    changes.push({ path, baseline: left ?? null, compared: right ?? null });
  }
  return changes;
}

const [baseline, production, candidate] = await Promise.all([
  loadSnapshot(baselinePath),
  loadSnapshot(productionPath),
  loadSnapshot(candidatePath),
]);

const productionDrift = compare(baseline, production);
const unappliedMigrationDelta = compare(baseline, candidate);
const platformHelperKey = "rls_auto_enable()";
const platformHelper = production.functions[platformHelperKey];
const expectedHostedPlatformHelper =
  !baseline.functions[platformHelperKey] &&
  platformHelper?.result === "event_trigger" &&
  platformHelper?.language === "plpgsql" &&
  platformHelper?.volatility === "v" &&
  platformHelper?.security_definer === true &&
  platformHelper?.configuration?.join(",") === "search_path=pg_catalog" &&
  platformHelper?.body_md5 === "99be20677b456ea8d3be47bdd44fb369" &&
  platformHelper?.anon_execute === false &&
  platformHelper?.authenticated_execute === false &&
  JSON.stringify(platformHelper?.acl) ===
    JSON.stringify([
      { grantee: "postgres", grantable: false, privilege: "EXECUTE" },
      { grantee: "service_role", grantable: false, privilege: "EXECUTE" },
    ]);
const unexplainedProductionDrift = expectedHostedPlatformHelper
  ? productionDrift.filter((change) => change.path !== `$.functions.${platformHelperKey}`)
  : productionDrift;
const expectedCandidate = JSON.parse(JSON.stringify(baseline));
const expectedPublicColumnAllowlist = {
  media_assets: [
    "id",
    "bucket_id",
    "object_path",
    "mime_type",
    "width",
    "height",
    "alt_text",
    "status",
  ],
  articles: [
    "id",
    "title",
    "slug",
    "excerpt",
    "body",
    "publication_status",
    "published_at",
    "category_id",
    "cover_media_id",
    "team_id",
    "match_id",
    "meta_title",
    "meta_description",
  ],
  site_settings: [
    "singleton",
    "official_name",
    "founded_year",
    "default_meta_title",
    "default_meta_description",
    "contact",
    "social_links",
    "favicon_media_id",
    "featured_article_id",
    "featured_gallery_id",
  ],
};
const protectedColumns = [
  "articles.author_profile_id",
  "articles.created_at",
  "articles.updated_at",
  "media_assets.original_filename",
  "media_assets.size_bytes",
  "media_assets.source_note",
  "media_assets.uploaded_by",
  "media_assets.created_at",
  "media_assets.updated_at",
  "site_settings.updated_by",
  "site_settings.created_at",
  "site_settings.updated_at",
];
const baselineProtectedColumnsReadable = protectedColumns.every(
  (key) => baseline.anon_effective_column_select[key] === true,
);
const candidateProtectedColumnsBlocked = protectedColumns.every(
  (key) => candidate.anon_effective_column_select[key] === false,
);
for (const key of protectedColumns) {
  expectedCandidate.anon_effective_column_select[key] = false;
}
const protectedTables = new Set(["articles", "media_assets", "site_settings"]);
for (const row of expectedCandidate.anon_effective_table_privileges) {
  if (protectedTables.has(row.table)) row.select = false;
}
expectedCandidate.column_acl = expectedCandidate.column_acl.filter(
  (grant) => !protectedTables.has(grant.table),
);
for (const [table, columns] of Object.entries(expectedPublicColumnAllowlist)) {
  expectedCandidate.column_acl.push(
    ...columns.map((column) => ({
      table,
      column,
      grantee: "anon",
      grantable: false,
      privilege: "SELECT",
    })),
  );
}
expectedCandidate.table_acl = expectedCandidate.table_acl.filter(
  (grant) =>
    !protectedTables.has(grant.table) ||
    grant.privilege !== "SELECT" ||
    !["anon", "PUBLIC"].includes(grant.grantee),
);
const unexpectedCandidateDelta = compare(expectedCandidate, candidate);
if (!baselineProtectedColumnsReadable || !candidateProtectedColumnsBlocked) {
  unexpectedCandidateDelta.push({
    path: "$.anon_effective_column_select.<F4-01 protected-column pre/postcondition>",
    baseline_protected_columns_readable: baselineProtectedColumnsReadable,
    candidate_protected_columns_blocked: candidateProtectedColumnsBlocked,
  });
}

console.log(
  JSON.stringify(
    {
      baseline_vs_production: {
        classification: unexplainedProductionDrift.length
          ? "SCHEMA_DRIFT_REQUIRES_REVIEW"
          : "NO_UNEXPLAINED_SCHEMA_DRIFT",
        raw_difference_count: productionDrift.length,
        difference_count: unexplainedProductionDrift.length,
        expected_hosted_platform_delta: expectedHostedPlatformHelper
          ? { path: `$.functions.${platformHelperKey}`, function: platformHelper }
          : null,
        differences: unexplainedProductionDrift,
      },
      baseline_vs_f4_01_candidate: {
        classification: unexpectedCandidateDelta.length
          ? "UNEXPECTED_CANDIDATE_DELTA_REQUIRES_REVIEW"
          : "EXPECTED_F4_01_DELTA",
        difference_count: unappliedMigrationDelta.length,
        differences: unappliedMigrationDelta,
        unexpected_scope_differences: unexpectedCandidateDelta,
      },
    },
    null,
    2,
  ),
);

if (unexplainedProductionDrift.length > 0 || unexpectedCandidateDelta.length > 0) {
  process.exitCode = 1;
}
