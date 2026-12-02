import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { createClient } from "@supabase/supabase-js";
import {
  createSupabaseFetchWithFreshAuth,
  formatHttpProbeResult,
  parseRecoveryJson,
  probeHttpFresh,
  T031_AUTH_READINESS_TIMEOUT_MS,
  waitForHttpReadiness,
} from "./t031-recovery-restore.mjs";

export const KONG_ORIGIN = "http://kong:8000";
export const RECOVERY_CLIENT_IMAGE =
  "node:24-bookworm-slim@sha256:c0a93797ee78814ae6d32fcca2561fdbbe423149c3f5389aad32d86e9fd85bd4";
export const BUCKET = "t031-recovery-private";
export const OBJECT = "fixture.bin";

const UUID = /^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i;
const FIXTURE = Buffer.from("T031 synthetic restore fixture\nbytes=only-test-data\n", "utf8");
const METADATA = { t031_fixture: "synthetic-only", format: 1 };
const NETWORK_ERROR_CODES = new Set([
  "EAI_AGAIN",
  "ECONNREFUSED",
  "ECONNRESET",
  "EHOSTUNREACH",
  "ENETUNREACH",
  "ENOTFOUND",
  "EPIPE",
  "ETIMEDOUT",
  "UND_ERR_CONNECT_TIMEOUT",
  "UND_ERR_SOCKET",
]);

export function storagePolicySql() {
  return [
    "create policy t031_recovery_storage_owner_insert on storage.objects for insert",
    "  to authenticated",
    "  with check (bucket_id = '" + BUCKET + "' and owner_id::text = (select auth.uid())::text);",
    "",
    "create policy t031_recovery_storage_owner_read on storage.objects for select",
    "  to authenticated",
    "  using (bucket_id = '" + BUCKET + "' and owner_id::text = (select auth.uid())::text);",
  ].join("\n");
}

export function isStorageDenial(error) {
  if (error?.name !== "StorageApiError") return false;
  if ([401, 403, 404].includes(error.status)) return true;
  // Older Storage versions return HTTP 400 with a semantic 403 or 404 in the body.
  return (
    error.status === 400 &&
    ["403", "404", "AccessDenied", "NoSuchKey", "NoSuchObject"].includes(String(error.statusCode))
  );
}

export function internalKongFetch(fetchImplementation) {
  return (input, init) => {
    const url = new URL(input instanceof Request ? input.url : String(input));
    if (
      url.origin !== KONG_ORIGIN ||
      url.username ||
      url.password ||
      !/^\/(?:auth|storage)\/v1\//.test(url.pathname)
    )
      throw new Error("SDK request is outside the permitted internal Kong routes");
    return fetchImplementation(input, { ...init, redirect: "error" });
  };
}

export function runRecoveryApi({ docker, projectId, networkId, mode, input }) {
  if (
    !/^(?:t031-(?:auth-ready|syn-src|syn-restore)|t035-local-(?:src|restore))-\d+-\d+$/.test(
      projectId,
    ) ||
    networkId !== projectId + "-net"
  )
    throw new Error("SDK client requires its generated project network");

  const root = process.cwd();
  const args = [
    "run",
    "--rm",
    "--interactive",
    "--pull=never",
    "--name",
    "t031-api-" + projectId,
    "--network",
    networkId,
    "--read-only",
    "--user",
    "65534:65534",
    "--cap-drop",
    "ALL",
    "--security-opt",
    "no-new-privileges",
    "--mount",
    "type=bind,source=" + resolve(root, "node_modules") + ",target=/app/node_modules,readonly",
    ...["t031-recovery-api.mjs", "t031-recovery-restore.mjs"].flatMap((name) => [
      "--mount",
      "type=bind,source=" + resolve(root, "scripts", name) + ",target=/app/" + name + ",readonly",
    ]),
    RECOVERY_CLIENT_IMAGE,
    "node",
    "/app/t031-recovery-api.mjs",
    mode,
  ];
  const output = docker(args, {
    input: JSON.stringify(input),
    label: "internal Kong SDK client (" + mode + ")",
    timeout: 100000,
  });
  const result = parseRecoveryJson(output, "SDK worker");
  if (!result.ok) throw new Error("internal Kong SDK " + result.stage + ": " + result.detail);
  if (["seed", "source"].includes(mode) && !UUID.test(result.userId ?? ""))
    throw new Error("internal Kong SDK returned an invalid synthetic identity");
  return result;
}

async function runWorker(mode, input) {
  let stage = "input";
  let lastTransportError;
  try {
    if (
      !["seed", "probe", "source", "restore", "auth-probe", "verify", "purge-storage"].includes(
        mode,
      ) ||
      !/^t031-[a-z0-9-]+@example\.invalid$/.test(input.email) ||
      typeof input.password !== "string" ||
      !input.anonKey ||
      !input.serviceRoleKey ||
      (["probe", "restore", "auth-probe", "verify", "purge-storage"].includes(mode) &&
        !UUID.test(input.userId ?? ""))
    )
      throw new Error("invalid synthetic client input");

    const client = (key) =>
      createClient(KONG_ORIGIN, key, {
        auth: { autoRefreshToken: false, persistSession: false, detectSessionInUrl: false },
        global: {
          fetch: internalKongFetch(
            createSupabaseFetchWithFreshAuth(KONG_ORIGIN, {
              onFailure: (error) => {
                lastTransportError = error;
              },
              fallbackFetch: (url, options) => {
                const timeout = AbortSignal.timeout(10000);
                const signal = options.signal
                  ? AbortSignal.any([options.signal, timeout])
                  : timeout;
                return fetch(url, { ...options, signal });
              },
            }),
          ),
        },
      });
    const admin = client(input.serviceRoleKey);
    stage = "readiness";
    const readiness = await waitForHttpReadiness(
      async () => {
        const auth = probeHttpFresh(KONG_ORIGIN + "/auth/v1/health", {
          headers: { apikey: input.anonKey },
          timeoutMs: T031_AUTH_READINESS_TIMEOUT_MS,
        });
        if (mode === "seed") return { auth: await auth };
        // Check the same authenticated Storage route family used by the SDK before its first write.
        const storage = probeHttpFresh(KONG_ORIGIN + "/storage/v1/bucket", {
          headers: {
            apikey: input.serviceRoleKey,
            authorization: "Bearer " + input.serviceRoleKey,
          },
          timeoutMs: T031_AUTH_READINESS_TIMEOUT_MS,
        });
        const [authResult, storageResult] = await Promise.all([auth, storage]);
        return { auth: authResult, storage: storageResult };
      },
      {
        isReady: (result) =>
          Object.values(result).every((probe) => probe.kind === "http" && probe.status === 200),
      },
    );
    if (!readiness.ready) {
      const detail = Object.entries(readiness.result)
        .map(([name, probe]) => name + ": " + formatHttpProbeResult(probe))
        .join(" | ");
      return { ok: false, stage, detail };
    }
    const ready = { samples: readiness.samples, elapsedMs: readiness.elapsedMs };

    const call = async (name, operation) => {
      stage = name;
      lastTransportError = undefined;
      const { data, error } = await operation();
      if (error) throw error;
      return data;
    };

    let userId = input.userId;
    if (mode === "seed" || mode === "source") {
      const created = await call("create-user", () =>
        admin.auth.admin.createUser({
          email: input.email,
          password: input.password,
          email_confirm: true,
          user_metadata: { t031_fixture: "synthetic-only" },
        }),
      );
      userId = created?.user?.id;
      if (!UUID.test(userId ?? "")) throw new Error("missing identity");
      if (mode === "seed") return { ok: true, userId };
    } else {
      const lookup = await call("admin-lookup", () => admin.auth.admin.getUserById(userId));
      if (
        lookup?.user?.id !== userId ||
        lookup.user.user_metadata?.t031_fixture !== "synthetic-only"
      )
        throw new Error("identity mismatch");
    }

    const user = client(input.anonKey);
    const login = await call("password-login", () =>
      user.auth.signInWithPassword({ email: input.email, password: input.password }),
    );
    if (login?.user?.id !== userId || !login.session) throw new Error("session mismatch");

    if (mode === "auth-probe") {
      await call("sign-out", () => user.auth.signOut({ scope: "global" }));
      return { ok: true, ready, userId };
    }

    if (mode === "verify") {
      stage = "storage-verify";
      const fixture = Buffer.from(input.storage?.bytes || "", "base64");
      if (
        !fixture.length ||
        fixture.toString("base64") !== input.storage?.bytes ||
        input.storage?.bucket?.id !== BUCKET ||
        input.storage.bucket.public !== false ||
        input.storage?.object?.name !== OBJECT ||
        input.storage.object.bucket_id !== BUCKET ||
        input.storage.object.user_metadata?.t031_fixture !== "synthetic-only"
      )
        throw new Error("invalid synthetic storage verification inventory");
      const blob = await call("owner-download", () => user.storage.from(BUCKET).download(OBJECT));
      const downloaded = Buffer.from(await blob.arrayBuffer());
      if (!downloaded.equals(fixture)) throw new Error("restored Storage bytes changed");
      const sha256 = createHash("sha256").update(downloaded).digest("hex");
      let denial;
      stage = "anonymous-download";
      const anonymous = await client(input.anonKey).storage.from(BUCKET).download(OBJECT);
      if (!isStorageDenial(anonymous.error))
        throw anonymous.error || new Error("object was readable anonymously");
      denial = {
        status: anonymous.error.status,
        code:
          anonymous.error.status === 400
            ? String(anonymous.error.statusCode)
            : String(anonymous.error.status),
      };
      await call("sign-out", () => user.auth.signOut({ scope: "global" }));
      return { ok: true, ready, sha256, denial };
    }

    if (mode === "purge-storage") {
      await call("empty-synthetic-bucket", () => admin.storage.emptyBucket(BUCKET));
      await call("delete-synthetic-bucket", () => admin.storage.deleteBucket(BUCKET));
      await call("sign-out", () => user.auth.signOut({ scope: "global" }));
      return { ok: true, ready };
    }

    stage = "storage-fixture";
    const bucket = {
      public: false,
      fileSizeLimit: 4096,
      allowedMimeTypes: ["application/octet-stream"],
    };
    const options = {
      cacheControl: "300",
      contentType: "application/octet-stream",
      metadata: METADATA,
      upsert: false,
    };
    let fixture = FIXTURE;
    if (mode === "restore") {
      fixture = Buffer.from(input.storage.bytes, "base64");
      if (
        !fixture.length ||
        fixture.length > bucket.fileSizeLimit ||
        fixture.toString("base64") !== input.storage.bytes ||
        input.storage.bucket?.id !== BUCKET ||
        input.storage.bucket.public !== false ||
        input.storage.object?.name !== OBJECT ||
        input.storage.object.bucket_id !== BUCKET
      )
        throw new Error("invalid synthetic storage inventory");
      const metadata = input.storage.object.metadata;
      const cache = String(metadata?.cacheControl || "").match(/^max-age=(\d+)$/);
      if (
        !cache ||
        (metadata.mimetype || metadata.contentType) !== options.contentType ||
        input.storage.object.user_metadata?.t031_fixture !== "synthetic-only"
      )
        throw new Error("invalid synthetic storage metadata");
      bucket.fileSizeLimit = input.storage.bucket.file_size_limit;
      bucket.allowedMimeTypes = input.storage.bucket.allowed_mime_types;
      options.cacheControl = cache[1];
      options.metadata = input.storage.object.user_metadata;
    }

    await call("create-bucket", () => admin.storage.createBucket(BUCKET, bucket));
    const uploaded = await call("upload", () =>
      user.storage.from(BUCKET).upload(OBJECT, fixture, options),
    );
    if (uploaded?.path !== OBJECT) throw new Error("object path mismatch");

    const blob = await call("owner-download", () => user.storage.from(BUCKET).download(OBJECT));
    const downloaded = Buffer.from(await blob.arrayBuffer());
    if (!downloaded.equals(fixture)) throw new Error("object bytes mismatch");
    const sha256 = createHash("sha256").update(downloaded).digest("hex");

    let denial;
    if (mode !== "source") {
      stage = "anonymous-download";
      lastTransportError = undefined;
      const anonymous = await client(input.anonKey).storage.from(BUCKET).download(OBJECT);
      if (!isStorageDenial(anonymous.error))
        throw anonymous.error || new Error("object was readable");
      denial = {
        status: anonymous.error.status,
        code:
          anonymous.error.status === 400
            ? String(anonymous.error.statusCode)
            : String(anonymous.error.status),
      };
    }

    await call("sign-out", () => user.auth.signOut({ scope: "global" }));
    if (mode === "source")
      return { ok: true, userId, bytes: downloaded.toString("base64"), sha256 };
    return { ok: true, ready, sha256, denial };
  } catch (error) {
    const code = lastTransportError?.cause?.code || lastTransportError?.code || error?.cause?.code;
    const status = error?.status;
    const detail = NETWORK_ERROR_CODES.has(code)
      ? "transport=" + code
      : Number.isInteger(status) && status >= 100 && status <= 599
        ? "HTTP status=" + status
        : "operation or assertion failed";
    return { ok: false, stage, detail };
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  try {
    const input = JSON.parse(readFileSync(0, "utf8"));
    process.stdout.write(JSON.stringify(await runWorker(process.argv[2], input)));
  } catch {
    process.stdout.write(JSON.stringify({ ok: false, stage: "input", detail: "invalid payload" }));
  }
}
