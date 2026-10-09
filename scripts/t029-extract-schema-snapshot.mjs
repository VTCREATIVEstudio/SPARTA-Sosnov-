import { readFile, writeFile } from "node:fs/promises";

const [inputPath, outputPath] = process.argv.slice(2);

if (!inputPath || !outputPath) {
  console.error(
    "Usage: node scripts/t029-extract-schema-snapshot.mjs <raw-query-result.json> <snapshot.json>",
  );
  process.exit(2);
}

function parseSnapshot(value, seen = new Set()) {
  if (value === null || value === undefined || seen.has(value)) return null;
  if (typeof value === "object") seen.add(value);

  if (typeof value === "string") {
    const bounded = value.match(
      /(?:^|\r?\n)<untrusted-data-([^>]+)>\s*([\s\S]*?)\s*<\/untrusted-data-\1>/,
    );
    const text = bounded?.[2] ?? value.trim();
    try {
      return parseSnapshot(JSON.parse(text), seen);
    } catch {
      return null;
    }
  }

  if (Array.isArray(value)) {
    for (const item of value) {
      const result = parseSnapshot(item, seen);
      if (result) return result;
    }
    return null;
  }

  if (typeof value !== "object") return null;
  if (value.format_version === 1 && value.tables && value.columns) return value;

  if (typeof value.jsonb_pretty === "string") {
    const result = parseSnapshot(value.jsonb_pretty, seen);
    if (result) return result;
  }

  for (const child of Object.values(value)) {
    const result = parseSnapshot(child, seen);
    if (result) return result;
  }
  return null;
}

const raw = await readFile(inputPath, "utf8");
const snapshot = parseSnapshot(raw);
if (!snapshot) throw new Error(`${inputPath}: no T029 format_version 1 snapshot found`);

await writeFile(outputPath, `${JSON.stringify(snapshot, null, 2)}\n`, "utf8");
