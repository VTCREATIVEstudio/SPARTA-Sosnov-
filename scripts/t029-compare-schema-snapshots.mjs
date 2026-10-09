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

console.log(
  JSON.stringify(
    {
      baseline_vs_production: {
        classification:
          productionDrift.length === 0 ? "NO_SCHEMA_DRIFT" : "SCHEMA_DRIFT_REQUIRES_REVIEW",
        difference_count: productionDrift.length,
        differences: productionDrift,
      },
      baseline_vs_f4_01_candidate: {
        classification: "UNAPPLIED_F4_01_CANDIDATE_DELTA_REQUIRES_SCOPE_REVIEW",
        difference_count: unappliedMigrationDelta.length,
        differences: unappliedMigrationDelta,
      },
    },
    null,
    2,
  ),
);

if (productionDrift.length > 0) process.exitCode = 1;
