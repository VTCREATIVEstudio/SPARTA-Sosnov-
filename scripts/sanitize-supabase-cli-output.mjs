import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";

const REDACTIONS = [
  [/\bsb_secret_[A-Za-z0-9_-]+\b/gu, "[REDACTED SUPABASE SECRET KEY]"],
  [/\bsb_publishable_[A-Za-z0-9_-]+\b/gu, "[REDACTED SUPABASE PUBLISHABLE KEY]"],
  [/\beyJ[A-Za-z0-9_-]{8,}\.[A-Za-z0-9_-]{8,}\.[A-Za-z0-9_-]{8,}\b/gu, "[REDACTED JWT]"],
  [/\b((?:postgres|postgresql):\/\/[^:/\s@]+:)[^@\s/]+(@)/giu, "$1[REDACTED]$2"],
  [
    /\b((?:SUPABASE_(?:ACCESS_TOKEN|DB_PASSWORD|SERVICE_ROLE_KEY|SECRET_KEY)|POSTGRES_PASSWORD)\s*[:=]\s*)(?:"[^"]*"|'[^']*'|[^\s,;]+)/giu,
    "$1[REDACTED]",
  ],
];

export function sanitizeSupabaseCliOutput(output) {
  if (typeof output !== "string") {
    throw new TypeError("Supabase CLI output must be a string.");
  }

  return REDACTIONS.reduce(
    (sanitized, [pattern, replacement]) => sanitized.replace(pattern, replacement),
    output,
  );
}

const isCliEntryPoint =
  process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href;

if (isCliEntryPoint) {
  const logPath = process.argv[2];

  if (!logPath) {
    process.stderr.write("Supabase CLI log path is required.\n");
    process.exitCode = 2;
  } else {
    try {
      process.stdout.write(sanitizeSupabaseCliOutput(readFileSync(logPath, "utf8")));
    } catch {
      process.stderr.write("Supabase CLI log could not be sanitized.\n");
      process.exitCode = 2;
    }
  }
}
