import { createHash } from "node:crypto";
import { request as httpRequest } from "node:http";
import { request as httpsRequest } from "node:https";
import { performance } from "node:perf_hooks";

const APPLICATION_SCHEMAS = new Set(["public", "supabase_migrations"]);
export const T031_AUTH_READINESS_SAMPLE_OFFSETS_MS = Object.freeze([
  0, 100, 250, 500, 1000, 2000, 4000, 8000,
]);
export const T031_AUTH_READINESS_TIMEOUT_MS = 1200;
const MULTI_WORD_DESCRIPTIONS = [
  "MATERIALIZED VIEW DATA",
  "FOREIGN DATA WRAPPER",
  "FK CONSTRAINT",
  "TABLE DATA",
  "SEQUENCE SET",
  "EVENT TRIGGER",
  "ROW SECURITY",
  "DEFAULT ACL",
  "BLOB COMMENTS",
  "BLOB DATA",
];

function canonical(value) {
  if (Array.isArray(value)) return value.map(canonical);
  if (value && typeof value === "object") {
    return Object.fromEntries(
      Object.keys(value)
        .sort()
        .map((key) => [key, canonical(value[key])]),
    );
  }
  return value;
}

const SAFE_GRANT_DIAGNOSTIC_FIELDS = Object.freeze([
  "table_catalog",
  "table_schema",
  "table_name",
  "grantee",
  "grantor",
  "privilege_type",
  "is_grantable",
  "with_hierarchy",
]);

export function canonicalRecoverySnapshot(snapshot) {
  const result = canonical(snapshot);
  if (result && Array.isArray(result.grants)) {
    result.grants.sort((left, right) => {
      const leftKey = JSON.stringify(left);
      const rightKey = JSON.stringify(right);
      return leftKey < rightKey ? -1 : leftKey > rightKey ? 1 : 0;
    });
  }
  return result;
}

function grantDiagnosticDescriptor(row) {
  if (!row || typeof row !== "object" || Array.isArray(row)) return {};
  return Object.fromEntries(
    SAFE_GRANT_DIAGNOSTIC_FIELDS.filter((field) => Object.hasOwn(row, field)).map((field) => [
      field,
      row[field],
    ]),
  );
}

function countGrantRows(rows) {
  const counts = new Map();
  for (const row of Array.isArray(rows) ? rows : []) {
    const key = JSON.stringify(canonical(row));
    const current = counts.get(key);
    if (current) current.count += 1;
    else counts.set(key, { row, count: 1 });
  }
  return counts;
}

export function recoveryGrantDifferenceSummary(sourceGrants, targetGrants, maxExamples = 8) {
  const source = Array.isArray(sourceGrants) ? sourceGrants : [];
  const target = Array.isArray(targetGrants) ? targetGrants : [];
  const sourceRows = countGrantRows(source);
  const targetRows = countGrantRows(target);
  let sourceOnlyCount = 0;
  let targetOnlyCount = 0;
  const sourceOnlyExamples = [];
  const targetOnlyExamples = [];

  for (const key of [...new Set([...sourceRows.keys(), ...targetRows.keys()])].sort()) {
    const sourceEntry = sourceRows.get(key);
    const targetEntry = targetRows.get(key);
    const sourceCount = sourceEntry?.count || 0;
    const targetCount = targetEntry?.count || 0;
    if (sourceCount > targetCount) {
      const count = sourceCount - targetCount;
      sourceOnlyCount += count;
      if (sourceOnlyExamples.length < maxExamples) {
        sourceOnlyExamples.push({ grant: grantDiagnosticDescriptor(sourceEntry.row), count });
      }
    } else if (targetCount > sourceCount) {
      const count = targetCount - sourceCount;
      targetOnlyCount += count;
      if (targetOnlyExamples.length < maxExamples) {
        targetOnlyExamples.push({ grant: grantDiagnosticDescriptor(targetEntry.row), count });
      }
    }
  }

  return {
    sourceCount: source.length,
    targetCount: target.length,
    sourceOnlyCount,
    targetOnlyCount,
    sourceOnlyExamples,
    targetOnlyExamples,
  };
}

export function recoverySnapshotDifferencePaths(source, target, maxPaths = 12) {
  const paths = [];
  let count = 0;
  const add = (path) => {
    count += 1;
    if (paths.length < maxPaths) paths.push(path);
  };

  const visit = (left, right, path) => {
    if (Object.is(left, right)) return;
    if (Array.isArray(left) || Array.isArray(right)) {
      if (!Array.isArray(left) || !Array.isArray(right)) {
        add(path + ":type");
        return;
      }
      if (left.length !== right.length) add(path + ".length");
      for (let index = 0; index < Math.min(left.length, right.length); index += 1) {
        visit(left[index], right[index], path + "[" + index + "]");
      }
      return;
    }
    if (left !== null && right !== null && typeof left === "object" && typeof right === "object") {
      const keys = [...new Set([...Object.keys(left), ...Object.keys(right)])].sort();
      for (const key of keys) {
        const leftHasKey = Object.hasOwn(left, key);
        const rightHasKey = Object.hasOwn(right, key);
        if (!leftHasKey || !rightHasKey) {
          add(path + "." + key + (leftHasKey ? ":target-missing" : ":source-missing"));
        } else {
          visit(left[key], right[key], path + "." + key);
        }
      }
      return;
    }
    add(path);
  };

  visit(source, target, "$snapshot");
  return { count, paths };
}

function parseTocEntry(line) {
  if (!line.trim() || line.startsWith(";")) return null;
  const match = line.match(/^\s*\d+;\s+\d+\s+\d+\s+(.+)$/);
  if (!match) throw new Error("Unable to parse PostgreSQL archive TOC entry");

  const tokens = match[1].trim().split(/\s+/);
  const description =
    MULTI_WORD_DESCRIPTIONS.find((candidate) => tokens.join(" ").startsWith(candidate + " ")) ||
    tokens[0];
  const descriptionTokens = description.split(" ");
  const objectTokens = tokens.slice(descriptionTokens.length);
  let namespace = objectTokens[0] || null;
  let tag = objectTokens[1] || null;
  let name = objectTokens[2] || null;

  if (description === "SCHEMA" && namespace === "-") {
    namespace = tag;
    tag = namespace;
    name = null;
  } else if (description === "ACL" && namespace === "-" && tag === "SCHEMA") {
    namespace = name;
    tag = "SCHEMA";
    name = null;
  } else if (description === "EVENT TRIGGER") {
    namespace = null;
    tag = objectTokens[1] || null;
    name = tag;
  }

  return {
    line,
    description,
    namespace,
    tag,
    name,
    tokens,
  };
}

function isRestoreEntry(entry) {
  if (entry.description === "DEFAULT ACL") return false;
  return APPLICATION_SCHEMAS.has(entry.namespace);
}

function hasEntry(entries, description, namespace, tag, name) {
  return entries.some(
    (entry) =>
      entry.description === description &&
      entry.namespace === namespace &&
      entry.tag === tag &&
      (name === undefined || entry.name === name),
  );
}

export function buildRestoreList(list, sourceEventTriggers, targetEventTriggers) {
  const lines = list.split(/\r?\n/);
  const entries = lines.map(parseTocEntry).filter(Boolean);
  const eventTriggerEntries = entries.filter((entry) => entry.description === "EVENT TRIGGER");
  const sourceByName = new Map(sourceEventTriggers.map((trigger) => [trigger.name, trigger]));
  const targetByName = new Map(targetEventTriggers.map((trigger) => [trigger.name, trigger]));
  const unexpectedTargetTriggers = targetEventTriggers
    .filter((trigger) => !sourceByName.has(trigger.name))
    .map((trigger) => trigger.name);
  if (unexpectedTargetTriggers.length) {
    throw new Error(
      "restore target has event triggers absent from source: " +
        unexpectedTargetTriggers.join(", "),
    );
  }

  const conflictingSharedTriggers = sourceEventTriggers
    .filter((trigger) => {
      const targetTrigger = targetByName.get(trigger.name);
      return (
        targetTrigger &&
        JSON.stringify(canonical(trigger)) !== JSON.stringify(canonical(targetTrigger))
      );
    })
    .map((trigger) => trigger.name);
  if (conflictingSharedTriggers.length) {
    throw new Error(
      "source and clean target event triggers differ: " + conflictingSharedTriggers.join(", "),
    );
  }
  if (eventTriggerEntries.length !== sourceEventTriggers.length) {
    throw new Error(
      "PostgreSQL archive event trigger count does not match source catalog: archive=" +
        eventTriggerEntries.length +
        ", source=" +
        sourceEventTriggers.length,
    );
  }

  for (const trigger of sourceEventTriggers) {
    const matches = eventTriggerEntries.filter((entry) => entry.name === trigger.name);
    if (matches.length !== 1) {
      throw new Error(
        "PostgreSQL archive must contain exactly one event trigger entry for " + trigger.name,
      );
    }
  }

  const selectedLines = new Set();
  const targetManagedTriggerLines = new Set();
  for (const entry of entries) {
    if (entry.description === "EVENT TRIGGER") {
      if (targetByName.has(entry.name)) targetManagedTriggerLines.add(entry.line);
      else selectedLines.add(entry.line);
      continue;
    }
    if (isRestoreEntry(entry)) selectedLines.add(entry.line);
  }

  const requiredEntries = [
    ["TABLE", "public", "t031_recovery_probe"],
    ["TABLE DATA", "public", "t031_recovery_probe"],
    ["ACL", "public", "TABLE", "t031_recovery_probe"],
    ["ROW SECURITY", "public", "t031_recovery_probe"],
    ["POLICY", "public", "t031_recovery_probe", "t031_recovery_probe_owner_read"],
    ["TABLE", "supabase_migrations", "schema_migrations"],
    ["TABLE DATA", "supabase_migrations", "schema_migrations"],
  ];
  const selectedEntries = entries.filter((entry) => selectedLines.has(entry.line));
  for (const [description, namespace, tag, name] of requiredEntries) {
    if (!hasEntry(selectedEntries, description, namespace, tag, name)) {
      throw new Error(
        "PostgreSQL archive is missing required synthetic restore entry: " +
          [description, namespace, tag, name].filter(Boolean).join(" "),
      );
    }
  }

  const output = lines.map((line) => {
    if (!line.trim() || line.startsWith(";")) return line;
    if (targetManagedTriggerLines.has(line)) {
      return "; T031 retains and verifies identical target-managed event trigger\n; " + line;
    }
    if (selectedLines.has(line)) return line;
    return "; T031 retains target-provisioned Supabase platform baseline\n; " + line;
  });
  return {
    text: output.join("\n") + "\n",
    selectedCount: selectedLines.size,
    targetManagedTriggerCount: targetManagedTriggerLines.size,
    platformBaselineCount: entries.length - selectedLines.size - targetManagedTriggerLines.size,
  };
}

export function prepareRestoreTarget({
  writeMigration,
  resetDatabase,
  baselineExists,
  stopServices,
  copyArchive,
}) {
  writeMigration();
  resetDatabase();
  if (!baselineExists()) {
    throw new Error("synthetic restore baseline did not create its probe table");
  }
  const databaseContainer = stopServices();
  copyArchive(databaseContainer);
  return databaseContainer;
}

export function restoreInDependencyOrder({ restoreRoles, restoreAuth, restorePostgres }) {
  restoreRoles();
  restoreAuth();
  restorePostgres();
}

export function restoreWithTemporaryDefaultAcl({ prepare, restore, restoreDefaults }) {
  try {
    prepare();
    return restore();
  } finally {
    restoreDefaults();
  }
}

export function buildDefaultAclRestoreSql(defaultAcls) {
  const objectTypes = {
    r: {
      sql: "TABLES",
      privileges: new Set([
        "DELETE",
        "INSERT",
        "MAINTAIN",
        "REFERENCES",
        "SELECT",
        "TRIGGER",
        "TRUNCATE",
        "UPDATE",
      ]),
    },
    S: { sql: "SEQUENCES", privileges: new Set(["SELECT", "USAGE", "UPDATE"]) },
    f: { sql: "FUNCTIONS", privileges: new Set(["EXECUTE"]) },
  };
  const commands = [];

  for (const acl of defaultAcls) {
    if (
      acl.creator !== "postgres" ||
      !["<global>", "public"].includes(acl.schema) ||
      !Object.hasOwn(objectTypes, acl.object_type)
    )
      continue;

    const objectType = objectTypes[acl.object_type];
    const schemaClause = acl.schema === "public" ? "IN SCHEMA public " : "";
    for (const grantee of ["anon", "authenticated", "service_role", "PUBLIC"]) {
      const byGrantable = new Map([
        [false, new Set()],
        [true, new Set()],
      ]);
      for (const entry of acl.entries || []) {
        if (entry.grantee !== grantee) continue;
        if (entry.grantor !== "postgres" || !objectType.privileges.has(entry.privilege))
          throw new Error(
            "unsupported source default ACL identity: " +
              JSON.stringify({
                creator: acl.creator,
                schema: acl.schema,
                objectType: acl.object_type,
                grantee: entry.grantee,
                grantor: entry.grantor,
                privilege: entry.privilege,
              }),
          );
        byGrantable.get(Boolean(entry.grantable)).add(entry.privilege);
      }

      for (const [grantable, privileges] of byGrantable) {
        if (privileges.size === 0) continue;
        const privilegeList = [...privileges].sort().join(", ");
        const grantOption = grantable ? " WITH GRANT OPTION" : "";
        commands.push(
          `ALTER DEFAULT PRIVILEGES FOR ROLE postgres ${schemaClause}GRANT ${privilegeList} ON ${objectType.sql} TO ${grantee}${grantOption};`,
        );
      }
    }
  }

  return [...new Set(commands)].sort().join("\n");
}

export function buildAuthRestoreArgs() {
  return [
    "pg_restore",
    "--data-only",
    "--single-transaction",
    "--exit-on-error",
    "-U",
    "postgres",
    "-d",
    "postgres",
    "/tmp/auth.dump",
  ];
}

export function buildAuthDumpArgs() {
  return [
    "pg_dump",
    "-U",
    "postgres",
    "-d",
    "postgres",
    "--format=custom",
    "--compress=6",
    "--schema=auth",
    "--data-only",
    "--exclude-table-data=auth.schema_migrations",
    "-f",
    "/tmp/auth.dump",
  ];
}

export function missingLocalStatusFields(status) {
  return ["API_URL", "DB_URL", "SERVICE_ROLE_KEY", "ANON_KEY"].filter(
    (field) => typeof status?.[field] !== "string" || status[field].trim() === "",
  );
}

export function formatLocalServiceSummary(services) {
  return services
    .map(({ service, status, health, exitCode }) => {
      let summary = service + ":" + status;
      if (health) summary += "/" + health;
      if (Number.isInteger(exitCode)) summary += "/exit-" + exitCode;
      return summary;
    })
    .join(", ");
}

export function classifyRecoveryCommandFailure(output, errorCode = "") {
  const text = String(output || "").toLowerCase();
  const patterns = [
    [
      "docker-daemon-unavailable",
      /cannot connect to (the )?docker daemon|docker daemon is not running/u,
    ],
    ["port-conflict", /address already in use|port is already allocated|bind:.*in use/u],
    ["disk-capacity", /no space left on device|enospc/u],
    ["memory-pressure", /out of memory|oomkill|exit code 137/u],
    ["image-pull", /pull access denied|failed to pull|manifest unknown|toomanyrequests/u],
    ["network-setup", /failed to create network|network .* not found|error creating network/u],
    ["invalid-config", /failed to parse.*(toml|config)|invalid.*config|unknown config field/u],
    ["service-health", /health check|unhealthy|service .* failed to start/u],
    [
      "service-connectivity",
      /connection refused|temporary failure in name resolution|no such host/u,
    ],
    ["permission-denied", /permission denied|access is denied/u],
    ["command-timeout", /timed out|timeout/u],
  ];
  for (const [category, pattern] of patterns) {
    if (pattern.test(text)) return category;
  }
  if (["EACCES", "ENOENT", "ENOSPC", "ETIMEDOUT"].includes(String(errorCode))) {
    return "spawn-" + String(errorCode).toLowerCase();
  }
  return text.trim() ? "unclassified-command-output" : "no-command-output";
}

export function summarizeRecoveryFailureOutput(output) {
  const secretField =
    /((?:password|passwd|secret|token|api[_-]?key|service[_-]?role[_-]?key|anon[_-]?(?:key|token)|jwt[_-]?secret|private[_-]?key|client[_-]?secret|database[_-]?url|db[_-]?url|supabase[_-]?url|authorization)\s*["']?\s*[:=]\s*)(?:"[^"]*"|'[^']*'|[^\s,;]+)/giu;
  const safeLines = String(output || "")
    .split(/\r?\n/u)
    .filter((line) =>
      /\b(error|failed|fatal|unable|cannot|denied|timed|panic|exception|unhealthy)\b/iu.test(line),
    )
    .map((line) =>
      line
        .replace(secretField, "$1[REDACTED]")
        .replace(/\bBearer\s+[^\s,;]+/giu, "Bearer [REDACTED]")
        .replace(/\beyJ[A-Za-z0-9_-]{8,}\.[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+\b/gu, "[JWT]")
        .replace(/(?:postgres(?:ql)?|https?):\/\/[^\s"'<>]+/giu, "[URL]")
        .replace(/[\w.+-]+@[\w.-]+\.[A-Za-z]{2,}/gu, "[EMAIL]")
        .replace(/[A-Za-z0-9+/=_-]{48,}/gu, "[OPAQUE_VALUE]"),
    )
    .map((line) => line.trim().slice(0, 240))
    .filter(Boolean);
  return safeLines.slice(-3).join(" | ");
}

export function captureFetchError(fetchImplementation, onFailure) {
  return async (...args) => {
    try {
      return await fetchImplementation(...args);
    } catch (error) {
      onFailure(error);
      throw error;
    }
  };
}

export function formatHttpProbeResult(result) {
  return result?.kind === "http"
    ? "HTTP status=" + result.status + " duration=" + result.durationMs + "ms"
    : "transport code=" +
        (result?.code || "UNKNOWN") +
        " duration=" +
        (result?.durationMs ?? 0) +
        "ms";
}

export async function waitForHttpReadiness(
  probe,
  {
    sampleOffsetsMs = T031_AUTH_READINESS_SAMPLE_OFFSETS_MS,
    isReady = (result) => result?.kind === "http" && result.status === 200,
    onSample = () => {},
    now = () => performance.now(),
    sleep = (delayMs) => new Promise((resolve) => setTimeout(resolve, delayMs)),
    startedAt = now(),
  } = {},
) {
  let result;
  let samples = 0;
  let elapsedMs = Math.max(0, Math.round(now() - startedAt));

  for (const offsetMs of sampleOffsetsMs) {
    const elapsedBeforeSample = now() - startedAt;
    if (offsetMs > 0 && elapsedBeforeSample >= offsetMs) continue;
    const remainingMs = offsetMs - elapsedBeforeSample;
    if (remainingMs > 0) await sleep(remainingMs);

    result = await probe();
    samples += 1;
    elapsedMs = Math.max(0, Math.round(now() - startedAt));
    onSample(result, elapsedMs);
    if (isReady(result)) return { ready: true, result, elapsedMs, samples };
  }

  return { ready: false, result, elapsedMs, samples };
}

export async function runAfterHttpReadiness(probe, operation, options = {}) {
  const { formatFailure, ...readinessOptions } = options;
  const readiness = await waitForHttpReadiness(probe, readinessOptions);
  if (!readiness.ready) {
    const detail = formatFailure
      ? formatFailure(readiness)
      : "HTTP readiness not reached; last=" + formatHttpProbeResult(readiness.result);
    throw new Error(detail);
  }

  return { ...readiness, value: await operation(readiness.result) };
}

function safeTransportCode(code) {
  return typeof code === "string" && /^[A-Z0-9_]+$/.test(code) ? code : "UNKNOWN";
}

function normalizedHeaders(headers) {
  const result = {};
  new Headers(headers).forEach((value, name) => {
    result[name] = value;
  });
  result.connection = "close";
  return result;
}

export function probeHttpFresh(url, { headers = {}, timeoutMs = 2000 } = {}) {
  const startedAt = performance.now();
  return new Promise((resolveProbe) => {
    let request;
    let timeout;
    let completed = false;
    const finish = (result) => {
      if (completed) return;
      completed = true;
      clearTimeout(timeout);
      resolveProbe({
        ...result,
        durationMs: Math.max(0, Math.round(performance.now() - startedAt)),
      });
    };

    try {
      const parsedUrl = new URL(url);
      const requestFunction =
        parsedUrl.protocol === "http:"
          ? httpRequest
          : parsedUrl.protocol === "https:"
            ? httpsRequest
            : undefined;
      if (!requestFunction)
        throw Object.assign(new Error("unsupported protocol"), { code: "EPROTONOSUPPORT" });

      request = requestFunction(
        parsedUrl,
        { method: "GET", headers: normalizedHeaders(headers), agent: false },
        (response) => {
          response.resume();
          response.once("end", () => finish({ kind: "http", status: response.statusCode || 0 }));
        },
      );
      request.once("error", (error) =>
        finish({ kind: "transport", code: safeTransportCode(error?.code) }),
      );
      timeout = setTimeout(
        () => {
          request.destroy(Object.assign(new Error("probe timed out"), { code: "ETIMEDOUT" }));
        },
        Math.max(1, timeoutMs),
      );
      request.end();
    } catch (error) {
      finish({ kind: "transport", code: safeTransportCode(error?.code) });
    }
  });
}

export function createFreshFetch(onFailure = () => {}, timeoutMs = 10000, onResponse = () => {}) {
  return async (input, init = {}) => {
    const requestInput = typeof Request !== "undefined" && input instanceof Request ? input : null;
    const url = requestInput ? requestInput.url : String(input);
    const method = init.method || requestInput?.method || "GET";
    const headers = normalizedHeaders(init.headers || requestInput?.headers);
    headers["accept-encoding"] ||= "identity";
    let body = init.body;
    if (body === undefined && requestInput?.body) {
      body = Buffer.from(await requestInput.clone().arrayBuffer());
    }
    const signal = init.signal || requestInput?.signal;
    const parsedUrl = new URL(url);
    const requestFunction =
      parsedUrl.protocol === "http:"
        ? httpRequest
        : parsedUrl.protocol === "https:"
          ? httpsRequest
          : undefined;
    if (!requestFunction)
      throw Object.assign(new Error("unsupported protocol"), { code: "EPROTONOSUPPORT" });
    if (
      body != null &&
      typeof body !== "string" &&
      !Buffer.isBuffer(body) &&
      !(body instanceof Uint8Array) &&
      !(body instanceof ArrayBuffer)
    ) {
      throw new TypeError("fresh fetch supports only string or byte request bodies");
    }

    return new Promise((resolveResponse, rejectResponse) => {
      let timeout;
      let completed = false;
      const complete = (callback, value) => {
        if (completed) return;
        completed = true;
        clearTimeout(timeout);
        callback(value);
      };
      const fail = (error) => {
        if (completed) return;
        onFailure(error);
        complete(rejectResponse, error);
      };

      try {
        const request = requestFunction(
          parsedUrl,
          { method, headers, agent: false, signal },
          (response) => {
            const chunks = [];
            response.on("data", (chunk) => chunks.push(Buffer.from(chunk)));
            response.once("error", fail);
            response.once("end", () => {
              const status = response.statusCode || 0;
              const responseBody = [204, 205, 304].includes(status) ? null : Buffer.concat(chunks);
              const responseHeaders = new Headers();
              for (let index = 0; index < response.rawHeaders.length; index += 2)
                responseHeaders.append(response.rawHeaders[index], response.rawHeaders[index + 1]);
              const result = new Response(responseBody, {
                status,
                statusText: response.statusMessage,
                headers: responseHeaders,
              });
              onResponse(status);
              complete(resolveResponse, result);
            });
          },
        );
        request.once("error", fail);
        timeout = setTimeout(
          () => {
            request.destroy(Object.assign(new Error("request timed out"), { code: "ETIMEDOUT" }));
          },
          Math.max(1, timeoutMs),
        );
        if (body instanceof ArrayBuffer) request.write(Buffer.from(body));
        else if (body != null) request.write(body);
        request.end();
      } catch (error) {
        fail(error);
      }
    });
  };
}

export function createSupabaseFetchWithFreshAuth(
  apiUrl,
  {
    onFailure = () => {},
    timeoutMs = 10000,
    onAuthResponse = () => {},
    fallbackFetch = globalThis.fetch,
  } = {},
) {
  const apiBase = apiUrl.endsWith("/") ? apiUrl : apiUrl + "/";
  const authPath = new URL("auth/v1", apiBase).pathname.replace(/\/$/, "");
  const reportFetchError = (error) => onFailure(error);
  const nativeFetch = captureFetchError(fallbackFetch, reportFetchError);
  const freshAuthFetch = createFreshFetch(reportFetchError, timeoutMs, onAuthResponse);

  return (input, init) => {
    const url = input instanceof Request ? input.url : String(input);
    const pathname = new URL(url, apiBase).pathname;
    return pathname === authPath || pathname.startsWith(authPath + "/")
      ? freshAuthFetch(input, init)
      : nativeFetch(input, init);
  };
}

export function formatApiTransportFailure(error, serviceSummary = "") {
  const cause = error?.cause || error;
  const errorName =
    typeof error?.name === "string" && /^[A-Za-z][A-Za-z0-9]*Error$/.test(error.name)
      ? error.name
      : "request error";
  const parts = [
    errorName,
    error?.message === "fetch failed" ? "fetch failed" : "transport failure",
  ];
  if (typeof cause?.code === "string" && /^[A-Z0-9_]+$/.test(cause.code))
    parts.push("causeCode=" + cause.code);
  if (Number.isInteger(cause?.errno)) parts.push("errno=" + cause.errno);
  if (Number.isInteger(error?.status)) parts.push("status=" + error.status);
  if (typeof cause?.syscall === "string" && /^[a-z_]+$/.test(cause.syscall))
    parts.push("syscall=" + cause.syscall);
  if (serviceSummary) parts.push("container states: " + serviceSummary);
  return parts.join(" ");
}

export async function runApiCall(label, operation, { formatTransportFailure, formatApiError }) {
  try {
    const result = await operation();
    if (result?.error) {
      if (
        result.error.message === "fetch failed" ||
        (result.error.name === "AuthRetryableFetchError" && result.error.status === 0)
      ) {
        throw new Error(label + " request failed: " + formatTransportFailure(result.error));
      }
      const detail = formatApiError(result.error);
      throw new Error(label + " failed" + (detail ? ": " + detail : ""));
    }
    return result?.data;
  } catch (error) {
    const message = String(error?.message || "");
    if (message.startsWith(label + " failed") || message.startsWith(label + " request failed"))
      throw error;
    throw new Error(label + " request failed: " + formatTransportFailure(error));
  }
}

export function stoppedNonDatabaseContainers(containers, databaseName) {
  return containers
    .filter(
      ({ name, status }) => name !== databaseName && (status === "exited" || status === "created"),
    )
    .map(({ name }) => name);
}

function schemaObjectBlocks(sql) {
  const blocks = new Map();
  let key = "preamble";
  let lines = [];
  const save = () => {
    const value = lines.join("\n").trim();
    if (value) blocks.set(key, [...(blocks.get(key) || []), value]);
  };

  for (const line of normalizeSchemaDump(sql).split(/\r?\n/)) {
    const match = line.match(/^-- Name: (.*); Type: ([^;]+); Schema: (.*); Owner: (.*)$/);
    if (match) {
      save();
      key = [match[2].trim(), match[3].trim(), match[1].trim()].join(" ");
      lines = [line];
    } else {
      lines.push(line);
    }
  }
  save();
  return blocks;
}

export function normalizeSchemaDump(sql) {
  return (
    sql
      .split(/\r?\n/)
      .filter(
        (line) =>
          !/^-- (?:Dumped from|Dumped by|Started on|Completed on)/.test(line) &&
          !/^\\(?:un)?restrict [A-Za-z0-9]+$/.test(line),
      )
      .join("\n")
      .replace(/\n{3,}/g, "\n\n")
      .trim() + "\n"
  );
}

export function schemaObjectDifferences(sourceSql, targetSql) {
  const source = schemaObjectBlocks(sourceSql);
  const target = schemaObjectBlocks(targetSql);
  const keys = new Set([...source.keys(), ...target.keys()]);
  const differences = [];

  for (const key of [...keys].sort()) {
    const sourceBlocks = source.get(key);
    const targetBlocks = target.get(key);
    if (sourceBlocks === undefined) differences.push("target-only: " + key);
    else if (targetBlocks === undefined) differences.push("source-only: " + key);
    else {
      const sourceDigest = createHash("sha256")
        .update(sourceBlocks.sort().join("\0"))
        .digest("hex");
      const targetDigest = createHash("sha256")
        .update(targetBlocks.sort().join("\0"))
        .digest("hex");
      if (sourceDigest !== targetDigest) {
        const category =
          sourceBlocks.length === targetBlocks.length ? "definition-diff" : "multiplicity-diff";
        differences.push(category + ": " + key);
      }
    }
  }
  return differences;
}

export const RECOVERY_MANIFEST_FILES = Object.freeze([
  "auth.dump",
  "database.dump",
  "roles.sql",
  "restore.list",
  "storage-metadata.json",
  "storage/fixture.bin",
]);

export function recoveryManifest(hashFor) {
  return RECOVERY_MANIFEST_FILES.map((name) => hashFor(name) + "  " + name).join("\n") + "\n";
}

export function verifyRecoveryManifest(contents, expectedDigest, hashFor) {
  if (createHash("sha256").update(contents).digest("hex") !== expectedDigest)
    throw new Error("backup manifest digest changed");
  if (contents !== recoveryManifest(hashFor))
    throw new Error("backup manifest does not match the six expected files");
}

export function parseRecoveryJson(output, label = "recovery command") {
  try {
    return JSON.parse(output);
  } catch {
    throw new Error(label + " returned invalid JSON");
  }
}

export function isolatedRecoveryEnvironment(env) {
  const allowed = ["PATH", "HOME", "LANG", "LC_ALL", "TMPDIR", "CI", "GITHUB_ACTIONS"];
  return Object.fromEntries(
    allowed.filter((name) => env[name] !== undefined).map((name) => [name, env[name]]),
  );
}

export function validateRecoveryContainer(container, networkId) {
  const networks = Object.keys(container.NetworkSettings?.Networks || {});
  if (networks.length !== 1 || networks[0] !== networkId)
    throw new Error("container outside its isolated project network");
  const bindings = Object.entries(container.NetworkSettings?.Ports || {}).flatMap(
    ([port, entries]) =>
      (entries || [])
        .filter((entry) => entry?.HostPort)
        .map((entry) => ({
          port,
          hostIp: entry.HostIp,
          hostPort: entry.HostPort,
        })),
  );
  if (bindings.some(({ hostIp }) => !["127.0.0.1", "::1"].includes(hostIp))) {
    const unsafeBindings = bindings
      .filter(({ hostIp }) => !["127.0.0.1", "::1"].includes(hostIp))
      .map(({ port, hostIp }) => `${port}@${hostIp}`)
      .join(", ");
    throw new Error("published service port is not loopback-only: " + unsafeBindings);
  }
  return bindings;
}

export function validateRecoveryKong(container, networkId) {
  if (
    !container.Config?.ExposedPorts?.["8000/tcp"] ||
    !container.NetworkSettings?.Networks?.[networkId]?.Aliases?.includes("kong")
  )
    throw new Error("internal Kong alias or HTTP port unavailable");
}

export function recoveryServiceImages(services) {
  return Object.fromEntries(
    ["db", "kong", "auth", "storage"].map((service) => {
      const image = services.get(service)?.Image;
      if (!/^sha256:[a-f0-9]{64}$/.test(image ?? ""))
        throw new Error("invalid image identity for " + service);
      return [service, image];
    }),
  );
}

export function assertRecoveryClean({ directory, network, containers, volumes }) {
  if (directory || network || containers.length || volumes.length)
    throw new Error("synthetic recovery resources remain");
}

export function assertFullRecoveryApproval(event, checkoutSha) {
  const repository = "VTCREATIVEstudio/SPARTA-Sosnov-";
  const pr = event?.pull_request;
  const sha = pr?.head?.sha;
  const automaticAction = ["opened", "synchronize", "reopened"].includes(event?.action);
  const ownerLabeledAction =
    event?.action === "labeled" &&
    event.sender?.login === "VTCREATIVEstudio" &&
    event.label?.name === "t031-full-recovery" &&
    event.label.description === sha;
  if (
    !Number.isInteger(event?.number) ||
    event.number < 1 ||
    event.repository?.full_name !== repository ||
    pr?.head?.repo?.full_name !== repository ||
    pr?.base?.repo?.full_name !== repository ||
    pr.base.ref !== "main" ||
    !/^[a-f0-9]{40}$/.test(sha ?? "") ||
    checkoutSha !== sha ||
    (!automaticAction && !ownerLabeledAction)
  )
    throw new Error(
      "synthetic recovery requires a same-repository PR into main at the checked-out SHA and an automatic PR event or exact-SHA owner label",
    );
}
