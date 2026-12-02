import { spawn, spawnSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { randomUUID } from "node:crypto";
import { performance } from "node:perf_hooks";
import { setTimeout as delay } from "node:timers/promises";
import { fileURLToPath } from "node:url";
import { dirname, resolve } from "node:path";

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..");
// Pin the official Supabase Postgres image on GHCR. This manifest digest is
// identical to the ECR 17.6.1.166 image but avoids shared-runner ECR throttling.
const IMAGE =
  "ghcr.io/supabase/postgres@sha256:b3bfedb107413abb3b8cb0d0874b0414a1dceb3d55bc0c778de6ad22d1f7dc86";
const TOKEN = randomUUID().replaceAll("-", "").slice(0, 12);
const CONTAINER = "t035-matches-" + TOKEN;
const FIXTURE = readFileSync(
  resolve(ROOT, "supabase/fixtures/t035_public_matches_benchmark.sql"),
  "utf8",
);
const BASELINE_MIGRATION = readFileSync(
  resolve(ROOT, "supabase/migrations/20260928153205_t024_match_historical_name_snapshots.sql"),
  "utf8",
);
const CANDIDATE_MIGRATION = readFileSync(
  resolve(ROOT, "supabase/migrations/20261201042152_t035_public_matches_resource_bounds.sql"),
  "utf8",
);

const CASES = [
  { name: "desc-first", args: "null,null,null,null,null,null,'desc',20,0" },
  { name: "asc-first", args: "null,null,null,null,null,null,'asc',20,0" },
  { name: "tie-desc", args: "null,null,null,null,null,null,'desc',20,10" },
  { name: "tie-asc", args: "null,null,null,null,null,null,'asc',20,10" },
  {
    name: "status-and-date-range",
    args: "null,'played'::public.match_status,null,null,'2020-01-03 00:00:00+00','2020-01-08 00:00:00+00','asc',25,20",
  },
  { name: "team-season", args: "null,null,md5('team-season:7')::uuid,null,null,null,'desc',25,5" },
  { name: "competition", args: "null,null,null,md5('competition:3')::uuid,null,null,'asc',25,10" },
  { name: "exact-slug", args: "'match-1234',null,null,null,null,null,'desc',20,0" },
  { name: "page-boundary-100", args: "null,null,null,null,null,null,'desc',100,100" },
  { name: "empty-large-offset", args: "null,null,null,null,null,null,'desc',20,1000000" },
  { name: "invalid-direction-fallback", args: "null,null,null,null,null,null,'sideways',20,0" },
];

const PERF_CASES = [
  "desc-first",
  "asc-first",
  "team-season",
  "competition",
  "status-and-date-range",
  "exact-slug",
  "page-boundary-100",
];

function run(args, { input, timeout = 120000, allowFailure = false } = {}) {
  const result = spawnSync("docker", args, {
    cwd: ROOT,
    encoding: "utf8",
    input,
    timeout,
    windowsHide: true,
    maxBuffer: 8 * 1024 * 1024,
    stdio: [input === undefined ? "ignore" : "pipe", "pipe", "pipe"],
  });
  if (!allowFailure && (result.error || result.status !== 0)) {
    const detail = (result.stderr || "").trim().slice(-1200);
    throw new Error(
      "Docker command failed: docker " +
        args[0] +
        " (exit " +
        String(result.status) +
        ")" +
        (detail ? ": " + detail : ""),
    );
  }
  return { stdout: result.stdout || "", stderr: result.stderr || "", status: result.status };
}

function sql(sqlText, timeout = 120000) {
  return run(
    [
      "exec",
      "-i",
      CONTAINER,
      "psql",
      "-X",
      "-q",
      "-h",
      "127.0.0.1",
      "-U",
      "postgres",
      "-d",
      "postgres",
      "-v",
      "ON_ERROR_STOP=1",
      "-A",
      "-t",
    ],
    { input: sqlText, timeout },
  ).stdout.trim();
}

function functionDdl(source) {
  const match = source.match(
    /create or replace function public\.get_public_matches\([\s\S]*?\n\$\$;/iu,
  );
  if (!match) throw new Error("Could not locate public.get_public_matches function DDL");
  return match[0];
}

function functionBody(source) {
  const body = functionDdl(source).match(/\bas\s+\$\$([\s\S]*?)\$\$;/iu)?.[1];
  if (!body) throw new Error("Could not locate public.get_public_matches SQL body");
  return body.trim();
}

const baselineBody = functionBody(BASELINE_MIGRATION);
const candidateBody = functionBody(CANDIDATE_MIGRATION);

const baselineDdl = [
  functionDdl(BASELINE_MIGRATION),
  "revoke all on function public.get_public_matches(text, public.match_status, uuid, uuid, timestamptz, timestamptz, text, integer, integer) from public, anon, authenticated;",
  "grant execute on function public.get_public_matches(text, public.match_status, uuid, uuid, timestamptz, timestamptz, text, integer, integer) to anon;",
].join("\n");

function callSql(args, explain = false) {
  const body = `select public.get_public_matches(${args})`;
  return `${explain ? "explain (analyze, buffers, format json) " : ""}${body};`;
}

function parsePlan(planText) {
  const result = JSON.parse(planText);
  const executionTime = result?.[0]?.["Execution Time"];
  if (!Number.isFinite(executionTime)) throw new Error("EXPLAIN ANALYZE omitted execution time");
  return executionTime;
}

function responseMap() {
  return Object.fromEntries(
    CASES.map(({ name, args }) => {
      const value = sql("set role anon;\n" + callSql(args) + "\nreset role;");
      if (!value) throw new Error("RPC returned no value for " + name);
      return [name, JSON.stringify(JSON.parse(value))];
    }),
  );
}

function assertEqualResponses(expected, actual, label) {
  for (const { name } of CASES) {
    if (expected[name] !== actual[name])
      throw new Error(label + " changed RPC response for " + name);
  }
}

function performanceSamples() {
  const samples = Object.fromEntries(PERF_CASES.map((name) => [name, []]));
  for (let warmup = 0; warmup < 1; warmup += 1) {
    for (const { args } of CASES) sql("set role anon;\n" + callSql(args) + "\nreset role;");
  }
  for (let sample = 0; sample < 5; sample += 1) {
    for (const { name, args } of CASES) {
      if (!samples[name]) continue;
      const output = sql("set role anon;\n" + callSql(args, true) + "\nreset role;");
      samples[name].push(parsePlan(output));
    }
  }
  return samples;
}

function median(values) {
  const ordered = [...values].sort((a, b) => a - b);
  return ordered[Math.floor(ordered.length / 2)];
}

function printTimings(label, samples) {
  return Object.fromEntries(
    Object.entries(samples).map(([name, values]) => [name, Number(median(values).toFixed(2))]),
  );
}

async function runConcurrentDeep(offset = 200000) {
  const started = performance.now();
  const args = "null,null,null,null,null,null,'desc',20," + offset;
  const clients = await Promise.all(
    Array.from({ length: 4 }, async () => {
      const clientStarted = performance.now();
      const output = await dockerAsync(
        [
          "exec",
          "-i",
          CONTAINER,
          "psql",
          "-X",
          "-q",
          "-h",
          "127.0.0.1",
          "-U",
          "postgres",
          "-d",
          "postgres",
          "-v",
          "ON_ERROR_STOP=1",
          "-A",
          "-t",
        ],
        "set role anon;\n" + callSql(args) + "\nreset role;",
      );
      const elapsedMs = performance.now() - clientStarted;
      const response = JSON.parse(output.trim());
      if (response.total !== 270000 || response.items.length !== 20)
        throw new Error("concurrent deep-page RPC returned unexpected data");
      return Number(elapsedMs.toFixed(2));
    }),
  );
  return { wallMs: Number((performance.now() - started).toFixed(2)), clientMs: clients };
}

function dockerAsync(args, input) {
  return new Promise((resolvePromise, rejectPromise) => {
    const child = spawn("docker", args, {
      cwd: ROOT,
      windowsHide: true,
      stdio: ["pipe", "pipe", "pipe"],
    });
    let stdout = "";
    let stderr = "";
    child.stdout.setEncoding("utf8").on("data", (part) => (stdout += part));
    child.stderr.setEncoding("utf8").on("data", (part) => (stderr += part));
    child.once("error", () => rejectPromise(new Error("Docker client could not start")));
    child.once("close", (code) => {
      if (code !== 0)
        rejectPromise(new Error("Concurrent Docker command failed with exit " + code));
      else resolvePromise(stdout);
    });
    child.stdin.end(input);
  });
}

function planIoDelta(planText) {
  const diskBytes = [...planText.matchAll(/Sort Method: external merge\s+Disk: (\d+)kB/giu)].map(
    (match) => Number(match[1]) * 1024,
  );
  const tempPages = [...planText.matchAll(/Buffers: [^\r\n]*temp read=(\d+) written=(\d+)/giu)].map(
    (match) => ({ readPages: Number(match[1]), writtenPages: Number(match[2]) }),
  );
  const times = [...planText.matchAll(/Execution Time: ([\d.]+) ms/giu)].map((match) =>
    Number(match[1]),
  );
  if (!times.length) throw new Error("EXPLAIN ANALYZE omitted execution time");
  return {
    externalSortDiskBytes: diskBytes.reduce((sum, item) => sum + item, 0),
    tempBufferPages: tempPages.reduce(
      (max, item) => ({
        read: Math.max(max.read, item.readPages),
        written: Math.max(max.written, item.writtenPages),
      }),
      { read: 0, written: 0 },
    ),
    executionMs: Number(times.at(-1).toFixed(2)),
    sortLines: [...planText.matchAll(/Sort Method:/giu)].length,
    bufferLines: tempPages.length,
  };
}

function expandedBody(body, args) {
  const values = args.split(",");
  const names = [
    "p_match_slug",
    "p_status",
    "p_team_season_id",
    "p_competition_edition_id",
    "p_from",
    "p_to",
    "p_sort_direction",
    "p_page_size",
    "p_offset",
  ];
  if (values.length !== names.length) throw new Error("benchmark RPC argument count changed");
  let expanded = body;
  for (const [index, name] of names.entries()) {
    expanded = expanded.replace(new RegExp("\\b" + name + "\\b", "gu"), "(" + values[index] + ")");
  }
  return expanded;
}

function explainFunctionBody(body) {
  const query =
    "explain (analyze, buffers, format text) " +
    expandedBody(body, "null,null,null,null,null,null,'desc',20,200000") +
    ";";
  return sql(query, 30000);
}

async function initContainer(onCreated) {
  const prior = run(["container", "inspect", CONTAINER], { allowFailure: true, timeout: 10000 });
  if (prior.status === 0) throw new Error("refusing to reuse an existing Docker container name");
  run([
    "run",
    "--detach",
    "--name",
    CONTAINER,
    "--network",
    "none",
    "--cpus",
    "2",
    "--memory",
    "2g",
    "--tmpfs",
    "/var/lib/postgresql/data:rw,nosuid,size=2g",
    "-e",
    "POSTGRES_HOST_AUTH_METHOD=trust",
    IMAGE,
    "postgres",
    "-c",
    "shared_buffers=256MB",
    "-c",
    "work_mem=4MB",
    "-c",
    "max_parallel_workers=0",
    "-c",
    "max_parallel_maintenance_workers=2",
    "-c",
    "track_io_timing=on",
  ]);
  onCreated();
  for (let attempt = 0; attempt < 120; attempt += 1) {
    const result = run(["exec", CONTAINER, "pg_isready", "-h", "127.0.0.1", "-U", "postgres"], {
      allowFailure: true,
      timeout: 5000,
    });
    if (result.status === 0) return;
    await delay(1000);
  }
  throw new Error("isolated benchmark PostgreSQL did not become ready");
}

function snapshotPlan(tag) {
  const body = tag === "candidate" ? candidateBody : baselineBody;
  return planIoDelta(explainFunctionBody(body));
}

async function main() {
  let created = false;
  try {
    await initContainer(() => {
      created = true;
    });
    sql(FIXTURE);
    sql(
      [
        "do $$ begin create role anon nologin; exception when duplicate_object then null; end $$;",
        "do $$ begin create role authenticated nologin; exception when duplicate_object then null; end $$;",
        "do $$ begin create role service_role nologin bypassrls; exception when duplicate_object then null; end $$;",
        "grant usage on schema public to anon, authenticated, service_role;",
      ].join("\n"),
    );

    const evidence = [];
    let reference;
    for (const size of [10000, 100000, 300000]) {
      sql(
        "truncate public.matches; select public.t035_seed_matches(" +
          size +
          "); analyze public.matches;",
      );
      sql(
        "drop index if exists public.matches_public_kickoff_asc_id_idx; drop index if exists public.matches_public_kickoff_desc_id_idx;",
      );
      sql(baselineDdl);
      const baselineInitialResponses = responseMap();
      const baselineInitial = performanceSamples();

      sql(CANDIDATE_MIGRATION);
      const candidateTimeout = sql(
        "select coalesce(proconfig @> array['statement_timeout=2s'], false)::text from pg_proc where oid = 'public.get_public_matches(text,public.match_status,uuid,uuid,timestamptz,timestamptz,text,integer,integer)'::regprocedure;",
      );
      if (candidateTimeout !== "true")
        throw new Error("candidate RPC lacks its 2s function-level statement timeout");
      const candidateResponses = responseMap();
      assertEqualResponses(baselineInitialResponses, candidateResponses, "candidate");
      const candidate = performanceSamples();

      const candidateIo = snapshotPlan("candidate");

      sql(
        "drop index public.matches_public_kickoff_asc_id_idx; drop index public.matches_public_kickoff_desc_id_idx;",
      );
      sql(baselineDdl);
      const baselineRepeatResponses = responseMap();
      assertEqualResponses(baselineInitialResponses, baselineRepeatResponses, "baseline repeat");
      const baselineRepeat = performanceSamples();

      const merged = Object.fromEntries(
        PERF_CASES.map((name) => [name, [...baselineInitial[name], ...baselineRepeat[name]]]),
      );
      let candidateConcurrency;
      let baselineConcurrency;
      let baselineIo;
      if (size === 300000) {
        baselineConcurrency = await runConcurrentDeep();
        baselineIo = snapshotPlan("baseline");
        sql(CANDIDATE_MIGRATION);
        candidateConcurrency = await runConcurrentDeep();
        reference = baselineInitialResponses;
      }

      evidence.push({
        rows: size,
        publicRows: Math.floor(size * 0.9),
        responseParity: "PASS",
        baselineMedianMs: printTimings("before", merged),
        candidateMedianMs: printTimings("after", candidate),
        tempIoCandidateLargeOffset: candidateIo,
        ...(size === 300000
          ? {
              tempIoBaselineLargeOffset: baselineIo,
              concurrency4Baseline: baselineConcurrency,
              concurrency4Candidate: candidateConcurrency,
            }
          : {}),
      });
    }
    if (!reference) throw new Error("benchmark did not complete its large dataset");
    console.log(
      JSON.stringify(
        {
          result: "PASS",
          functionTimeout: "2s proconfig asserted on each candidate installation",
          sharedCondition:
            "PostgreSQL 17.6.1.166; 2 CPUs; 2 GiB memory ceiling; 4 MiB work_mem; network=none; no published ports; tmpfs-only data",
          datasets: evidence,
        },
        null,
        2,
      ),
    );
  } finally {
    if (created) run(["rm", "--force", CONTAINER], { timeout: 30000 });
  }
}

main().catch((error) => {
  console.error("T035 matches benchmark failed: " + (error?.message || "unknown error"));
  process.exitCode = 1;
});
