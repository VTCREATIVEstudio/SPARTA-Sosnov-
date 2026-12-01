import { execFileSync } from "node:child_process";
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve, sep } from "node:path";
import { randomUUID } from "node:crypto";

const WORK_ROOT = mkdtempSync(join(tmpdir(), "t035-postgrest-timeout-"));
const SQL_FILE = join(WORK_ROOT, randomUUID() + ".sql");
const PROJECT_ROOT = resolve(import.meta.dirname, "..");
let probeCreated = false;

function safeSqlDiagnostic(error) {
  const stderr = Buffer.isBuffer(error?.stderr)
    ? error.stderr.toString("utf8")
    : typeof error?.stderr === "string"
      ? error.stderr
      : "";
  const lines = stderr
    .split(/\r?\n/)
    .filter((line) => /error|failed|invalid|unknown|sqlstate|usage:/i.test(line))
    .map((line) =>
      line
        .replace(/\b(?:postgres(?:ql)?:\/\/)[^\s]+/gi, "[connection redacted]")
        .replace(/\b(?:sb_publishable_|sb_secret_)[A-Za-z0-9_-]+/g, "[key redacted]")
        .replace(/\beyJ[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+/g, "[JWT redacted]")
        .replace(/(password\s*[=:]\s*)[^\s,;]+/gi, "$1[redacted]"),
    )
    .slice(-3)
    .join(" ")
    .slice(0, 400);
  const exitCode = Number.isInteger(error?.status) ? `exit ${error.status}` : "unknown exit";
  return lines ? `${exitCode}: ${lines}` : exitCode;
}

function runSupabaseQuery(sqlText) {
  writeFileSync(SQL_FILE, sqlText, { encoding: "utf8", flag: "w" });
  try {
    execFileSync("supabase", ["db", "query", "--local", "--file", SQL_FILE], {
      cwd: PROJECT_ROOT,
      stdio: ["ignore", "pipe", "pipe"],
      maxBuffer: 1024 * 1024,
      timeout: 30000,
      windowsHide: true,
    });
  } catch (error) {
    throw new Error(
      "local synthetic Supabase SQL setup/cleanup failed (" + safeSqlDiagnostic(error) + ")",
    );
  }
}

function status() {
  try {
    return JSON.parse(
      execFileSync("supabase", ["status", "--output", "json"], {
        cwd: PROJECT_ROOT,
        encoding: "utf8",
        stdio: ["ignore", "pipe", "ignore"],
        timeout: 30000,
        windowsHide: true,
      }),
    );
  } catch {
    throw new Error("could not read local synthetic Supabase API endpoint");
  }
}

async function postgrestProbe(apiUrl, anonKey) {
  const response = await fetch(apiUrl + "/rest/v1/rpc/t035_function_timeout_probe", {
    method: "POST",
    headers: {
      apikey: anonKey,
      authorization: "Bearer " + anonKey,
      "content-type": "application/json",
    },
    body: "{}",
  });
  let payload;
  try {
    payload = await response.json();
  } catch {
    throw new Error("timeout probe returned a non-JSON PostgREST response");
  }
  if (response.status < 400 || payload?.code !== "57014")
    throw new Error("PostgREST did not enforce the function-level timeout on direct anonymous RPC");
}

async function rpcContract(apiUrl, anonKey, method) {
  const url = new URL(apiUrl + "/rest/v1/rpc/get_public_matches");
  const headers = {
    apikey: anonKey,
    authorization: "Bearer " + anonKey,
    accept: "application/json",
  };
  let response;
  if (method === "POST") {
    headers["content-type"] = "application/json";
    response = await fetch(url, {
      method,
      headers,
      body: JSON.stringify({ p_page_size: 101, p_offset: 0, p_sort_direction: "desc" }),
    });
  } else {
    url.searchParams.set("p_page_size", "100");
    url.searchParams.set("p_offset", "0");
    url.searchParams.set("p_sort_direction", "desc");
    response = await fetch(url, { method, headers });
  }
  if (!response.ok) throw new Error("direct anonymous RPC returned HTTP " + response.status);
  const payload = await response.json();
  if (
    !payload ||
    typeof payload.total !== "number" ||
    !Array.isArray(payload.items) ||
    payload.items.length > 100
  ) {
    throw new Error("direct anonymous RPC violated the established result or page-size contract");
  }
}

try {
  const local = status();
  if (typeof local.API_URL !== "string" || typeof local.ANON_KEY !== "string")
    throw new Error("local Supabase status omitted required test connection fields");

  runSupabaseQuery(
    [
      "begin;",
      "create or replace function public.t035_function_timeout_probe()",
      "returns void language sql stable set search_path = '' set statement_timeout = '50ms'",
      "as $$ select pg_catalog.pg_sleep(0.5); $$;",
      "revoke all on function public.t035_function_timeout_probe() from public, authenticated;",
      "grant execute on function public.t035_function_timeout_probe() to anon;",
      "notify pgrst, 'reload schema';",
      "commit;",
    ].join("\n"),
  );
  probeCreated = true;

  await new Promise((resolvePromise) => setTimeout(resolvePromise, 500));
  await postgrestProbe(local.API_URL, local.ANON_KEY);
  await rpcContract(local.API_URL, local.ANON_KEY, "POST");
  await rpcContract(local.API_URL, local.ANON_KEY, "GET");
  console.log(
    "PASS: direct anonymous PostgREST POST/GET RPC contract and function-level timeout enforcement",
  );
} catch (error) {
  console.error("T035 PostgREST smoke failed: " + (error?.message || "unknown error"));
  process.exitCode = 1;
} finally {
  if (probeCreated) {
    try {
      runSupabaseQuery(
        [
          "begin;",
          "drop function if exists public.t035_function_timeout_probe();",
          "notify pgrst, 'reload schema';",
          "commit;",
        ].join("\n"),
      );
    } catch (error) {
      console.error("T035 PostgREST probe cleanup failed: " + (error?.message || "unknown error"));
      process.exitCode = 1;
    }
  }
  if (!resolve(WORK_ROOT).startsWith(resolve(tmpdir()) + sep)) {
    console.error("T035 PostgREST scratch cleanup refused an unexpected path");
    process.exitCode = 1;
  } else {
    rmSync(WORK_ROOT, { recursive: true, force: true });
  }
}
