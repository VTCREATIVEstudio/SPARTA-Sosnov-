import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { parseEnv } from "node:util";

import {
  isPublicSupabaseApiKey,
  isSafeSupabaseApiOrigin,
  isServerSupabaseApiKey,
} from "../lib/supabase/environment-validation.mts";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const checks = [];
const errors = [];
const warnings = [];

function check(label, valid) {
  checks.push({ label, valid });
  if (!valid) errors.push(label);
}

function isSafeUrl(value, allowLocalHttp = false) {
  try {
    const url = new URL(value);
    const local = ["localhost", "127.0.0.1", "::1", "[::1]"].includes(url.hostname);
    return (
      (url.protocol === "https:" || (allowLocalHttp && local && url.protocol === "http:")) &&
      !url.username &&
      !url.password &&
      !url.search &&
      !url.hash &&
      url.pathname === "/"
    );
  } catch {
    return false;
  }
}

function isIgnored(path) {
  try {
    execFileSync("git", ["check-ignore", "-q", "--", path], {
      cwd: root,
      stdio: "ignore",
    });
    return true;
  } catch {
    return false;
  }
}

function isTracked(path) {
  try {
    execFileSync("git", ["ls-files", "--error-unmatch", "--", path], {
      cwd: root,
      stdio: "ignore",
    });
    return true;
  } catch {
    return false;
  }
}

let env;
try {
  env = parseEnv(readFileSync(resolve(root, ".env.local"), "utf8"));
} catch {
  console.error("CHYBA: .env.local nelze přečíst. Zkopírujte .env.example do .env.local.");
  process.exitCode = 1;
}

if (env) {
  check(
    "NEXT_PUBLIC_SUPABASE_URL: platná adresa",
    isSafeSupabaseApiOrigin(env.NEXT_PUBLIC_SUPABASE_URL ?? ""),
  );
  check(
    "NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: očekávaný formát",
    isPublicSupabaseApiKey(env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ?? ""),
  );
  check("SITE_URL: platná adresa webu", isSafeUrl(env.SITE_URL, true));

  const secret = env.SUPABASE_SECRET_KEY ?? "";
  if (!secret) {
    warnings.push(
      "SUPABASE_SECRET_KEY není vyplněn (pro běžné veřejné lokální stránky není nutný).",
    );
  } else if (!isServerSupabaseApiKey(secret)) {
    check("SUPABASE_SECRET_KEY: očekávaný serverový formát", false);
  }
}

check(".env.local ignorován Gitem", isIgnored(".env.local") && !isTracked(".env.local"));
check(
  ".vercel/ ignorováno Gitem",
  isIgnored(".vercel/repo.json") && !isTracked(".vercel/repo.json"),
);

for (const item of checks) {
  console.log(`${item.valid ? "OK" : "CHYBA"}: ${item.label}`);
}
for (const warning of warnings) console.warn(`UPOZORNĚNÍ: ${warning}`);

if (errors.length > 0) {
  console.error("Konfigurace vyžaduje opravu. Nebyly vypsány žádné klíče ani hesla.");
  process.exitCode = 1;
} else if (env) {
  console.log("Místní konfigurace souborů: PASS (bez síťového testu).");
}
