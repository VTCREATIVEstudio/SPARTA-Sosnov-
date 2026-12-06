import { describe, expect, it, vi } from "vitest";
import { createClient } from "@supabase/supabase-js";
import { createServer } from "node:http";
import { createHash } from "node:crypto";
import {
  internalKongFetch,
  isStorageDenial,
  runRecoveryApi,
} from "../../scripts/t031-recovery-api.mjs";
import {
  buildRestoreList,
  buildAuthRestoreArgs,
  buildAuthDumpArgs,
  buildDefaultAclRestoreSql,
  prepareRestoreTarget,
  restoreInDependencyOrder,
  restoreWithTemporaryDefaultAcl,
  classifyRecoveryCommandFailure,
  summarizeRecoveryFailureOutput,
  missingLocalStatusFields,
  formatLocalServiceSummary,
  formatApiTransportFailure,
  captureFetchError,
  createFreshFetch,
  createSupabaseFetchWithFreshAuth,
  formatHttpProbeResult,
  probeHttpFresh,
  runAfterHttpReadiness,
  runApiCall,
  stoppedNonDatabaseContainers,
  schemaObjectDifferences,
  normalizeSchemaDump,
  assertFullRecoveryApproval,
  assertRecoveryClean,
  recoverySnapshotDifferencePaths,
  canonicalRecoverySnapshot,
  recoveryGrantDifferenceSummary,
  isolatedRecoveryEnvironment,
  recoveryManifest,
  validateRecoveryContainer,
  verifyRecoveryManifest,
} from "../../scripts/t031-recovery-restore.mjs";

async function withHttpServer(handler, operation) {
  const server = createServer(handler);
  await new Promise((resolve, reject) => {
    server.once("error", reject);
    server.listen(0, "127.0.0.1", resolve);
  });
  const address = server.address();
  try {
    await operation("http://127.0.0.1:" + address.port, server);
  } finally {
    server.closeAllConnections();
    await new Promise((resolve) => server.close(resolve));
  }
}

async function closedLocalUrl() {
  const server = createServer();
  await new Promise((resolve, reject) => {
    server.once("error", reject);
    server.listen(0, "127.0.0.1", resolve);
  });
  const address = server.address();
  await new Promise((resolve) => server.close(resolve));
  return "http://127.0.0.1:" + address.port;
}

const eventTriggers = [
  {
    name: "pgrst_ddl_watch",
    event: "ddl_command_end",
    enabled: "O",
    owner: "postgres",
    function: "extensions.pgrst_ddl_watch()",
    tags: ["CREATE TABLE"],
  },
  {
    name: "t031_source_only_trigger",
    event: "ddl_command_end",
    enabled: "O",
    owner: "postgres",
    function: "public.t031_source_only()",
    tags: ["CREATE TABLE"],
  },
];

const toc = [
  "; PostgreSQL archive list",
  "1; 2615 100 SCHEMA - supabase_migrations postgres",
  "2; 0 0 ACL - SCHEMA supabase_migrations postgres",
  "3; 1259 101 TABLE public t031_recovery_probe postgres",
  "4; 0 101 ACL public TABLE t031_recovery_probe postgres",
  "5; 1259 102 TABLE supabase_migrations schema_migrations postgres",
  "6; 0 101 TABLE DATA public t031_recovery_probe postgres",
  "7; 0 102 TABLE DATA supabase_migrations schema_migrations postgres",
  "8; 2606 103 CONSTRAINT public t031_recovery_probe t031_recovery_probe_pkey postgres",
  "9; 0 101 ROW SECURITY public t031_recovery_probe postgres",
  "10; 3256 104 POLICY public t031_recovery_probe t031_recovery_probe_owner_read postgres",
  "11; 1259 105 TABLE storage vector_indexes supabase_storage_admin",
  "12; 0 105 TABLE DATA storage vector_indexes supabase_storage_admin",
  "13; 2606 106 FK CONSTRAINT storage vector_indexes vector_indexes_bucket_id_fkey supabase_storage_admin",
  "14; 1259 107 TABLE storage objects t031_restore_reader",
  "15; 0 107 ACL storage TABLE objects t031_restore_reader",
  "16; 0 107 ROW SECURITY storage objects t031_restore_reader",
  "17; 3256 108 POLICY storage objects t031_recovery_storage_owner_insert t031_restore_reader",
  "18; 3256 108 POLICY storage objects t031_recovery_storage_owner_read t031_restore_reader",
  "19; 0 0 EVENT TRIGGER - pgrst_ddl_watch postgres",
  "20; 0 0 EVENT TRIGGER - t031_source_only_trigger postgres",
  "21; 826 16454 DEFAULT ACL DEFAULT PRIVILEGES FOR SEQUENCES public supabase_admin",
].join("\n");

describe("T031 recovery snapshot diagnostics", () => {
  it("compares grant rows as an unordered multiset without weakening row parity", () => {
    const anonSelect = {
      table_catalog: "postgres",
      table_schema: "public",
      table_name: "t031_recovery_probe",
      grantee: "anon",
      grantor: "postgres",
      privilege_type: "SELECT",
      is_grantable: "NO",
      with_hierarchy: "YES",
    };
    const readerSelect = {
      ...anonSelect,
      grantee: "t031_restore_reader",
      with_hierarchy: "YES",
    };

    expect(canonicalRecoverySnapshot({ grants: [anonSelect, readerSelect] })).toEqual(
      canonicalRecoverySnapshot({ grants: [readerSelect, anonSelect] }),
    );
    expect(canonicalRecoverySnapshot({ grants: [anonSelect, anonSelect] })).not.toEqual(
      canonicalRecoverySnapshot({ grants: [anonSelect] }),
    );
    expect(
      recoveryGrantDifferenceSummary([anonSelect, anonSelect], [anonSelect]).sourceOnlyCount,
    ).toBe(1);

    const differences = recoveryGrantDifferenceSummary(
      [{ ...anonSelect, password: "synthetic-source-secret" }, readerSelect],
      [
        { ...anonSelect, grantor: "target-role", password: "synthetic-target-secret" },
        readerSelect,
      ],
      1,
    );

    expect(differences).toEqual({
      sourceCount: 2,
      targetCount: 2,
      sourceOnlyCount: 1,
      targetOnlyCount: 1,
      sourceOnlyExamples: [
        {
          grant: {
            table_catalog: "postgres",
            table_schema: "public",
            table_name: "t031_recovery_probe",
            grantee: "anon",
            grantor: "postgres",
            privilege_type: "SELECT",
            is_grantable: "NO",
            with_hierarchy: "YES",
          },
          count: 1,
        },
      ],
      targetOnlyExamples: [
        {
          grant: {
            table_catalog: "postgres",
            table_schema: "public",
            table_name: "t031_recovery_probe",
            grantee: "anon",
            grantor: "target-role",
            privilege_type: "SELECT",
            is_grantable: "NO",
            with_hierarchy: "YES",
          },
          count: 1,
        },
      ],
    });
    expect(JSON.stringify(differences)).not.toContain("synthetic-");
  });

  it("reports exact mismatch paths without printing snapshot values", () => {
    const differences = recoverySnapshotDifferencePaths(
      {
        grants: [{ grantee: "anon", grantor: "source-role", password: "synthetic-source-secret" }],
      },
      {
        grants: [{ grantee: "anon", grantor: "target-role", password: "synthetic-target-secret" }],
      },
      1,
    );

    expect(differences).toEqual({
      count: 2,
      paths: ["$snapshot.grants[0].grantor"],
    });
    expect(JSON.stringify(differences)).not.toContain("synthetic-");
  });
});

describe("T031 synthetic PostgreSQL restore preparation", () => {
  it("restores application RLS and migration history while retaining ownership-restricted Storage baseline", () => {
    const result = buildRestoreList(toc, eventTriggers, [eventTriggers[0]]);
    const activeLines = result.text.split(/\r?\n/).filter((line) => line && !line.startsWith(";"));

    expect(activeLines).toContain("3; 1259 101 TABLE public t031_recovery_probe postgres");
    expect(activeLines).toContain(
      "7; 0 102 TABLE DATA supabase_migrations schema_migrations postgres",
    );
    expect(activeLines).not.toContain("15; 0 107 ACL storage TABLE objects t031_restore_reader");
    expect(activeLines).not.toContain("16; 0 107 ROW SECURITY storage objects t031_restore_reader");
    expect(activeLines).not.toContain(
      "17; 3256 108 POLICY storage objects t031_recovery_storage_owner_insert t031_restore_reader",
    );
    expect(activeLines).not.toContain(
      "18; 3256 108 POLICY storage objects t031_recovery_storage_owner_read t031_restore_reader",
    );
    expect(activeLines).not.toContain(
      "21; 826 16454 DEFAULT ACL DEFAULT PRIVILEGES FOR SEQUENCES public supabase_admin",
    );
    expect(activeLines).not.toContain(
      "11; 1259 105 TABLE storage vector_indexes supabase_storage_admin",
    );
    expect(activeLines).not.toContain(
      "13; 2606 106 FK CONSTRAINT storage vector_indexes vector_indexes_bucket_id_fkey supabase_storage_admin",
    );
    expect(activeLines).not.toContain("14; 1259 107 TABLE storage objects t031_restore_reader");
    expect(activeLines).not.toContain("19; 0 0 EVENT TRIGGER - pgrst_ddl_watch postgres");
    expect(activeLines).toContain("20; 0 0 EVENT TRIGGER - t031_source_only_trigger postgres");
    expect(result.targetManagedTriggerCount).toBe(1);
    expect(result.platformBaselineCount).toBe(9);
    expect(result.selectedCount).toBe(11);
    expect(
      result.selectedCount + result.targetManagedTriggerCount + result.platformBaselineCount,
    ).toBe(21);
  });

  it("stops if a target-only or mismatched managed event trigger could alter restore behavior", () => {
    expect(() =>
      buildRestoreList(toc, eventTriggers, [
        eventTriggers[0],
        { ...eventTriggers[0], name: "target_only" },
      ]),
    ).toThrow("event triggers absent from source");

    expect(() =>
      buildRestoreList(toc, eventTriggers, [{ ...eventTriggers[0], enabled: "D" }]),
    ).toThrow("event triggers differ");
  });

  it("rejects a missing archive entry needed to restore the synthetic fixture", () => {
    const withoutHistory = toc
      .split("\n")
      .filter((line) => !line.includes("TABLE DATA supabase_migrations schema_migrations"))
      .join("\n");

    expect(() => buildRestoreList(withoutHistory, eventTriggers, [eventTriggers[0]])).toThrow(
      "missing required synthetic restore entry: TABLE DATA supabase_migrations schema_migrations",
    );
  });

  it("resets the target before checking its baseline and copying the archive", () => {
    const calls = [];
    const databaseContainer = prepareRestoreTarget({
      writeMigration: () => calls.push("write-migration"),
      resetDatabase: () => calls.push("reset-target"),
      baselineExists: () => {
        calls.push("check-baseline");
        return true;
      },
      stopServices: () => {
        calls.push("stop-services");
        return "target-db-container";
      },
      copyArchive: (container) => calls.push("copy-archive:" + container),
    });

    expect(databaseContainer).toBe("target-db-container");
    expect(calls).toEqual([
      "write-migration",
      "reset-target",
      "check-baseline",
      "stop-services",
      "copy-archive:target-db-container",
    ]);
  });

  it("does not copy into a reset target when the policy-dependent baseline table is absent", () => {
    const calls = [];

    expect(() =>
      prepareRestoreTarget({
        writeMigration: () => calls.push("write-migration"),
        resetDatabase: () => calls.push("reset-target"),
        baselineExists: () => {
          calls.push("check-baseline");
          return false;
        },
        stopServices: () => calls.push("stop-services"),
        copyArchive: () => calls.push("copy-archive"),
      }),
    ).toThrow("synthetic restore baseline did not create its probe table");

    expect(calls).toEqual(["write-migration", "reset-target", "check-baseline"]);
  });

  it("restores Auth identities before PostgreSQL rows and constraints that reference them", () => {
    const calls = [];
    restoreInDependencyOrder({
      restoreRoles: () => calls.push("roles"),
      restoreAuth: () => calls.push("auth-users"),
      restorePostgres: () => calls.push("app-schema-data-and-foreign-keys"),
    });

    expect(calls).toEqual(["roles", "auth-users", "app-schema-data-and-foreign-keys"]);
  });

  it("restores target defaults after the archive step, including when restore fails", () => {
    const calls = [];
    expect(
      restoreWithTemporaryDefaultAcl({
        prepare: () => calls.push("suppress-target-defaults"),
        restore: () => {
          calls.push("restore-archive");
          return "restored";
        },
        restoreDefaults: () => calls.push("restore-source-defaults"),
      }),
    ).toBe("restored");
    expect(calls).toEqual([
      "suppress-target-defaults",
      "restore-archive",
      "restore-source-defaults",
    ]);

    const failedCalls = [];
    expect(() =>
      restoreWithTemporaryDefaultAcl({
        prepare: () => failedCalls.push("suppress-target-defaults"),
        restore: () => {
          failedCalls.push("restore-archive");
          throw new Error("synthetic restore failure");
        },
        restoreDefaults: () => failedCalls.push("restore-source-defaults"),
      }),
    ).toThrow("synthetic restore failure");
    expect(failedCalls).toEqual([
      "suppress-target-defaults",
      "restore-archive",
      "restore-source-defaults",
    ]);

    const failedPrepareCalls = [];
    expect(() =>
      restoreWithTemporaryDefaultAcl({
        prepare: () => {
          failedPrepareCalls.push("partially-suppress-target-defaults");
          throw new Error("synthetic prepare failure");
        },
        restore: () => failedPrepareCalls.push("restore-archive"),
        restoreDefaults: () => failedPrepareCalls.push("restore-source-defaults"),
      }),
    ).toThrow("synthetic prepare failure");
    expect(failedPrepareCalls).toEqual([
      "partially-suppress-target-defaults",
      "restore-source-defaults",
    ]);
  });

  it("replays snapshotted application default ACLs in global and public scopes", () => {
    const sql = buildDefaultAclRestoreSql([
      {
        creator: "postgres",
        schema: "<global>",
        object_type: "r",
        entries: [
          { grantee: "anon", grantor: "postgres", privilege: "MAINTAIN", grantable: false },
          { grantee: "service_role", grantor: "postgres", privilege: "SELECT", grantable: false },
        ],
      },
      {
        creator: "postgres",
        schema: "<global>",
        object_type: "S",
        entries: [
          { grantee: "anon", grantor: "postgres", privilege: "USAGE", grantable: true },
          { grantee: "anon", grantor: "postgres", privilege: "SELECT", grantable: true },
          { grantee: "authenticated", grantor: "postgres", privilege: "UPDATE", grantable: false },
        ],
      },
      {
        creator: "postgres",
        schema: "public",
        object_type: "f",
        entries: [
          { grantee: "authenticated", grantor: "postgres", privilege: "EXECUTE", grantable: false },
          { grantee: "PUBLIC", grantor: "postgres", privilege: "EXECUTE", grantable: false },
        ],
      },
      {
        creator: "supabase_auth_admin",
        schema: "public",
        object_type: "r",
        entries: [
          {
            grantee: "anon",
            grantor: "supabase_auth_admin",
            privilege: "SELECT",
            grantable: false,
          },
        ],
      },
      {
        creator: "postgres",
        schema: "private",
        object_type: "r",
        entries: [{ grantee: "anon", grantor: "postgres", privilege: "SELECT", grantable: false }],
      },
    ]);

    expect(sql.split("\n")).toEqual([
      "ALTER DEFAULT PRIVILEGES FOR ROLE postgres GRANT MAINTAIN ON TABLES TO anon;",
      "ALTER DEFAULT PRIVILEGES FOR ROLE postgres GRANT SELECT ON TABLES TO service_role;",
      "ALTER DEFAULT PRIVILEGES FOR ROLE postgres GRANT SELECT, USAGE ON SEQUENCES TO anon WITH GRANT OPTION;",
      "ALTER DEFAULT PRIVILEGES FOR ROLE postgres GRANT UPDATE ON SEQUENCES TO authenticated;",
      "ALTER DEFAULT PRIVILEGES FOR ROLE postgres IN SCHEMA public GRANT EXECUTE ON FUNCTIONS TO PUBLIC;",
      "ALTER DEFAULT PRIVILEGES FOR ROLE postgres IN SCHEMA public GRANT EXECUTE ON FUNCTIONS TO authenticated;",
    ]);
    expect(sql).not.toContain("supabase_auth_admin");
    expect(sql).not.toContain("private");
    expect(() =>
      buildDefaultAclRestoreSql([
        {
          creator: "postgres",
          schema: "public",
          object_type: "f",
          entries: [
            { grantee: "anon", grantor: "other_role", privilege: "EXECUTE", grantable: false },
          ],
        },
      ]),
    ).toThrow("unsupported source default ACL identity");
  });

  it("restores Auth data without disabling triggers owned by the Supabase Auth role", () => {
    const args = buildAuthRestoreArgs();

    expect(args).toContain("--data-only");
    expect(args).toContain("--single-transaction");
    expect(args).toContain("--exit-on-error");
    expect(args).not.toContain("--disable-triggers");
  });

  it("leaves platform-owned Auth migration state on the matching target baseline", () => {
    const args = buildAuthDumpArgs();

    expect(args).toContain("--data-only");
    expect(args).toContain("--schema=auth");
    expect(args).toContain("--exclude-table-data=auth.schema_migrations");
  });

  it("reports missing local status field names without exposing status values", () => {
    expect(
      missingLocalStatusFields({
        API_URL: "http://127.0.0.1:54321",
        DB_URL: "postgresql://synthetic-user@127.0.0.1:54322/postgres",
        SERVICE_ROLE_KEY: "synthetic-service-key",
        ANON_KEY: "synthetic-anon-key",
      }),
    ).toEqual([]);

    expect(missingLocalStatusFields({ API_URL: "http://127.0.0.1:54321" })).toEqual([
      "DB_URL",
      "SERVICE_ROLE_KEY",
      "ANON_KEY",
    ]);
    expect(missingLocalStatusFields(null)).toEqual([
      "API_URL",
      "DB_URL",
      "SERVICE_ROLE_KEY",
      "ANON_KEY",
    ]);
  });

  it("limits restart diagnostics to service state fields and excludes container environment", () => {
    const summary = formatLocalServiceSummary([
      {
        service: "kong",
        status: "exited",
        health: "unhealthy",
        exitCode: 1,
        environment: { SERVICE_ROLE_KEY: "synthetic-secret" },
      },
    ]);

    expect(summary).toBe("kong:exited/unhealthy/exit-1");
    expect(summary).not.toContain("synthetic-secret");
  });

  it("classifies recovery command failures without returning their output", () => {
    expect(
      classifyRecoveryCommandFailure(
        "Error: port is already allocated for secret=synthetic-secret",
      ),
    ).toBe("port-conflict");
    expect(classifyRecoveryCommandFailure("Supabase startup failed for project=synthetic")).toBe(
      "unclassified-command-output",
    );
    expect(classifyRecoveryCommandFailure("", "ETIMEDOUT")).toBe("spawn-etimedout");
  });

  it("redacts credentials, URLs, JWTs, and emails from startup failure summaries", () => {
    const summary = summarizeRecoveryFailureOutput(
      "ERROR: startup failed password=synthetic-secret url=https://user:pass@example.test " +
        "session eyJhbGciOiJIUzI1NiJ9.eyJzdWI.signature tester@example.test",
    );

    expect(summary).toContain("ERROR: startup failed");
    expect(summary).toContain("[REDACTED]");
    expect(summary).toContain("[URL]");
    expect(summary).toContain("[JWT]");
    expect(summary).toContain("[EMAIL]");
    expect(summary).not.toContain("synthetic-secret");
    expect(summary).not.toContain("tester@example.test");
    expect(summary).not.toContain("user:pass");
  });

  it("restarts only stopped target services and never restarts the restored database", () => {
    expect(
      stoppedNonDatabaseContainers(
        [
          { name: "target-db", status: "running" },
          { name: "target-kong", status: "exited" },
          { name: "target-auth", status: "created" },
          { name: "target-storage", status: "running" },
          { name: "target-dead", status: "dead" },
        ],
        "target-db",
      ),
    ).toEqual(["target-kong", "target-auth"]);
  });

  it("summarizes schema differences by object name without returning DDL bodies", () => {
    const source = [
      "-- PostgreSQL schema dump",
      "-- Name: t031_probe; Type: TABLE; Schema: public; Owner: postgres",
      "CREATE TABLE public.t031_probe (id integer);",
      "-- Name: id; Type: CONSTRAINT; Schema: public; Owner: postgres",
      "ALTER TABLE public.t031_probe ADD CONSTRAINT id CHECK (id > 0);",
      "-- Name: id; Type: CONSTRAINT; Schema: public; Owner: postgres",
      "ALTER TABLE public.t031_other ADD CONSTRAINT id CHECK (id < 100);",
      "-- Name: t031_probe_fn(); Type: FUNCTION; Schema: public; Owner: postgres",
      "CREATE FUNCTION public.t031_probe_fn() RETURNS text AS $$synthetic-source-body$$;",
      "-- Name: t031_source_only; Type: TABLE; Schema: public; Owner: postgres",
      "CREATE TABLE public.t031_source_only (id integer);",
    ].join("\n");
    const target = [
      "-- PostgreSQL schema dump",
      "-- Name: t031_probe; Type: TABLE; Schema: public; Owner: postgres",
      "CREATE TABLE public.t031_probe (id integer);",
      "-- Name: id; Type: CONSTRAINT; Schema: public; Owner: postgres",
      "ALTER TABLE public.t031_probe ADD CONSTRAINT id CHECK (id > 0);",
      "-- Name: t031_probe_fn(); Type: FUNCTION; Schema: public; Owner: postgres",
      "CREATE FUNCTION public.t031_probe_fn() RETURNS text AS $$synthetic-target-body$$;",
      "-- Name: t031_target_only; Type: TABLE; Schema: public; Owner: postgres",
      "CREATE TABLE public.t031_target_only (id integer);",
    ].join("\n");
    const differences = schemaObjectDifferences(source, target);

    expect(differences).toEqual([
      "multiplicity-diff: CONSTRAINT public id",
      "definition-diff: FUNCTION public t031_probe_fn()",
      "source-only: TABLE public t031_source_only",
      "target-only: TABLE public t031_target_only",
    ]);
    expect(differences.join(" ")).not.toContain("synthetic-");
  });

  it("normalizes PostgreSQL's per-dump psql restrict key before schema comparison", () => {
    const source = [
      "-- PostgreSQL database dump",
      "\\restrict sourceKey123",
      "-- Name: pgrst_drop_watch; Type: EVENT TRIGGER; Schema: -; Owner: postgres",
      "CREATE EVENT TRIGGER pgrst_drop_watch ON ddl_command_end EXECUTE FUNCTION pgrst_watch();",
      "\\unrestrict sourceKey123",
    ].join("\n");
    const target = [
      "-- PostgreSQL database dump",
      "\\restrict targetKey456",
      "-- Name: pgrst_drop_watch; Type: EVENT TRIGGER; Schema: -; Owner: postgres",
      "CREATE EVENT TRIGGER pgrst_drop_watch ON ddl_command_end EXECUTE FUNCTION pgrst_watch();",
      "\\unrestrict targetKey456",
    ].join("\n");

    expect(normalizeSchemaDump(source)).toBe(normalizeSchemaDump(target));
    expect(schemaObjectDifferences(source, target)).toEqual([]);
  });

  it("reports safe fetch failure codes without URLs or credentials", () => {
    const cause = Object.assign(new Error("connect ECONNREFUSED token=synthetic-secret"), {
      code: "ECONNREFUSED",
      errno: -111,
      syscall: "connect",
    });
    const error = Object.assign(new TypeError("fetch failed"), { cause });
    const detail = formatApiTransportFailure(error);

    expect(detail).toBe("TypeError fetch failed causeCode=ECONNREFUSED errno=-111 syscall=connect");
    expect(detail).not.toContain("synthetic-secret");
    expect(detail).not.toContain("http");
  });

  it("probes HTTP status over a fresh socket and omits response bodies and request secrets", async () => {
    const sockets = new Set();
    const seenKeys = [];
    const syntheticKey = "synthetic-probe-key-do-not-log";

    await withHttpServer(
      (request, response) => {
        sockets.add(request.socket);
        seenKeys.push(request.headers.apikey);
        response.writeHead(503, { "content-type": "application/json" });
        response.end('{"error":"synthetic response body must not escape"}');
      },
      async (url) => {
        const first = await probeHttpFresh(url + "/auth/v1/health", {
          headers: { apikey: syntheticKey },
        });
        const second = await probeHttpFresh(url + "/auth/v1/health", {
          headers: { apikey: syntheticKey },
        });

        expect(first).toMatchObject({ kind: "http", status: 503 });
        expect(second).toMatchObject({ kind: "http", status: 503 });
        expect(seenKeys).toEqual([syntheticKey, syntheticKey]);
        expect(first.durationMs).toEqual(expect.any(Number));
        expect(sockets.size).toBe(2);
        expect(JSON.stringify([first, second])).not.toContain(syntheticKey);
        expect(JSON.stringify([first, second])).not.toContain("synthetic response body");
        expect(JSON.stringify([first, second])).not.toContain(url);
      },
    );
  });

  it("uses a distinct socket per fetch while preserving HTTP response semantics", async () => {
    const sockets = new Set();
    const requestBodies = [];
    const responseStatuses = [];

    await withHttpServer(
      (request, response) => {
        sockets.add(request.socket);
        const chunks = [];
        request.on("data", (chunk) => chunks.push(chunk));
        request.on("end", () => {
          requestBodies.push(Buffer.concat(chunks).toString("utf8"));
          response.writeHead(200, { "content-type": "application/json" });
          response.end('{"ok":true}');
        });
      },
      async (url) => {
        const fetch = createFreshFetch(
          () => {},
          10000,
          (status) => responseStatuses.push(status),
        );
        for (let index = 0; index < 2; index += 1) {
          const response = await fetch(url + "/auth/v1/token", {
            method: "POST",
            headers: { "content-type": "application/json" },
            body: JSON.stringify({ fixture: "synthetic", index }),
          });
          expect(response.status).toBe(200);
          await expect(response.json()).resolves.toEqual({ ok: true });
        }

        expect(sockets.size).toBe(2);
        expect(responseStatuses).toEqual([200, 200]);
        expect(requestBodies).toEqual([
          '{"fixture":"synthetic","index":0}',
          '{"fixture":"synthetic","index":1}',
        ]);
      },
    );
  });

  it("does not start the Auth lookup until the HTTP readiness probe returns 200", async () => {
    let elapsedMs = 0;
    const events = [];
    const probes = [
      { kind: "transport", code: "ECONNREFUSED", durationMs: 4 },
      { kind: "http", status: 200, durationMs: 3 },
    ];

    const result = await runAfterHttpReadiness(
      async () => {
        events.push("probe");
        return probes.shift();
      },
      async () => {
        events.push("Auth lookup");
        return "synthetic-user";
      },
      {
        sampleOffsetsMs: [0, 25],
        now: () => elapsedMs,
        sleep: async (delayMs) => {
          elapsedMs += delayMs;
        },
      },
    );

    expect(events).toEqual(["probe", "probe", "Auth lookup"]);
    expect(result.value).toBe("synthetic-user");
    expect(result.result).toMatchObject({ kind: "http", status: 200 });
    expect(result.elapsedMs).toBe(25);
  });

  it("fails closed without starting Auth when HTTP readiness never returns 200", async () => {
    let elapsedMs = 0;
    const lookup = vi.fn(async () => "synthetic-user");

    await expect(
      runAfterHttpReadiness(async () => ({ kind: "http", status: 503, durationMs: 2 }), lookup, {
        sampleOffsetsMs: [0, 5],
        now: () => elapsedMs,
        sleep: async (delayMs) => {
          elapsedMs += delayMs;
        },
        formatFailure: ({ result }) => "HTTP not ready: " + formatHttpProbeResult(result),
      }),
    ).rejects.toThrow("HTTP not ready: HTTP status=503 duration=2ms");
    expect(lookup).not.toHaveBeenCalled();
  });

  it("uses fresh sockets for actual Supabase SDK Auth calls and native fetch for Storage", async () => {
    const authSockets = new Set();
    const authPaths = [];
    let fallbackCalls = 0;
    const userId = "00000000-0000-0000-0000-000000000001";

    await withHttpServer(
      (request, response) => {
        if (request.url.startsWith("/auth/v1/")) {
          authSockets.add(request.socket);
          authPaths.push(request.url);
          response.writeHead(200, { "content-type": "application/json" });
          response.end(JSON.stringify({ user: { id: userId } }));
          return;
        }
        response.writeHead(200, { "content-type": "application/json" });
        response.end("[]");
      },
      async (url) => {
        const fetch = createSupabaseFetchWithFreshAuth(url, {
          fallbackFetch: async (...args) => {
            fallbackCalls += 1;
            return globalThis.fetch(...args);
          },
        });
        const client = createClient(url, "synthetic-test-key", {
          global: { fetch },
          auth: { autoRefreshToken: false, persistSession: false, detectSessionInUrl: false },
        });

        for (let index = 0; index < 2; index += 1) {
          const result = await client.auth.admin.getUserById(userId);
          expect(result.error).toBeNull();
          expect(result.data.user.id).toBe(userId);
        }
        const buckets = await client.storage.listBuckets();
        expect(buckets.error).toBeNull();
        expect(buckets.data).toEqual([]);

        expect(authPaths).toEqual([
          "/auth/v1/admin/users/" + userId,
          "/auth/v1/admin/users/" + userId,
        ]);
        expect(authSockets.size).toBe(2);
        expect(fallbackCalls).toBe(1);
      },
    );
  });

  it("reports a thrown fresh-fetch transport failure without exposing its URL", async () => {
    const url = await closedLocalUrl();
    let transportError;
    const fetch = createFreshFetch((error) => {
      transportError = error;
    });

    await expect(
      runApiCall("fresh Auth HTTP request", () => fetch(url + "/auth/v1/health"), {
        formatTransportFailure: (error) => formatApiTransportFailure(transportError || error),
        formatApiError: () => "unexpected HTTP/Auth response",
      }),
    ).rejects.toThrow(/fresh Auth HTTP request request failed: .*causeCode=ECONNREFUSED/);

    const diagnostic = formatApiTransportFailure(transportError);
    expect(diagnostic).not.toContain(url);
    expect(diagnostic).not.toContain("auth/v1");
  });

  it("routes Supabase SDK {error} fetch failures through transport diagnostics", async () => {
    const cause = Object.assign(new Error("connect ECONNREFUSED token=synthetic-secret"), {
      code: "ECONNREFUSED",
      errno: -111,
      syscall: "connect",
    });
    const fetchError = Object.assign(new TypeError("fetch failed"), { cause });
    let capturedError;
    const fetch = captureFetchError(
      async () => {
        throw fetchError;
      },
      (error) => {
        capturedError = error;
      },
    );
    const client = createClient("http://127.0.0.1:54321", "synthetic-test-key", {
      global: { fetch },
      auth: { autoRefreshToken: false, persistSession: false, detectSessionInUrl: false },
    });
    const result = await client.auth.admin.getUserById("00000000-0000-0000-0000-000000000001");

    expect(result.error?.name).toBe("AuthRetryableFetchError");
    expect(result.error?.cause).toBeUndefined();
    expect(capturedError).toBe(fetchError);
    await expect(
      runApiCall("restored Auth user lookup", async () => result, {
        formatTransportFailure: (error) =>
          formatApiTransportFailure(capturedError || error, "auth:running/healthy/exit-0"),
        formatApiError: () => "unexpected HTTP/Auth response",
      }),
    ).rejects.toThrow(
      "restored Auth user lookup request failed: TypeError fetch failed causeCode=ECONNREFUSED errno=-111 syscall=connect container states: auth:running/healthy/exit-0",
    );
  });

  it("routes thrown fetch failures through transport diagnostics", async () => {
    const cause = Object.assign(new Error("connect ECONNREFUSED token=synthetic-secret"), {
      code: "ECONNREFUSED",
      errno: -111,
      syscall: "connect",
    });
    const error = Object.assign(new TypeError("fetch failed"), { cause });

    await expect(
      runApiCall(
        "restored Auth health probe",
        async () => {
          throw error;
        },
        {
          formatTransportFailure: formatApiTransportFailure,
          formatApiError: () => "unexpected HTTP/Auth response",
        },
      ),
    ).rejects.toThrow(
      "restored Auth health probe request failed: TypeError fetch failed causeCode=ECONNREFUSED errno=-111 syscall=connect",
    );
  });

  it("keeps HTTP/Auth response errors distinct from transport failures", async () => {
    await expect(
      runApiCall(
        "restored Auth user lookup",
        async () => ({
          data: null,
          error: {
            name: "AuthApiError",
            status: 401,
            code: "invalid_jwt",
            message: "Invalid synthetic credential",
          },
        }),
        {
          formatTransportFailure: formatApiTransportFailure,
          formatApiError: (error) =>
            [
              error.name,
              "status=" + error.status,
              "code=" + error.code,
              "container states: auth:exited/unhealthy/exit-1",
            ].join(" "),
        },
      ),
    ).rejects.toThrow(
      "restored Auth user lookup failed: AuthApiError status=401 code=invalid_jwt container states: auth:exited/unhealthy/exit-1",
    );
  });
});

describe("T031 internal Kong SDK client", () => {
  it("allows only internal Auth and Storage routes and refuses redirects", () => {
    const transport = vi.fn();
    const fetchFromKong = internalKongFetch(transport);
    fetchFromKong("http://kong:8000/auth/v1/user", { method: "GET" });
    expect(transport).toHaveBeenCalledWith("http://kong:8000/auth/v1/user", {
      method: "GET",
      redirect: "error",
    });
    expect(() => fetchFromKong("http://127.0.0.1:54321/auth/v1/user")).toThrow();
    expect(() => fetchFromKong("http://kong:8000/rest/v1/example")).toThrow();
    expect(transport).toHaveBeenCalledTimes(1);
  });

  it("distinguishes a private object denial from generic API and transport errors", () => {
    const apiError = (status, statusCode) => ({ name: "StorageApiError", status, statusCode });
    expect(isStorageDenial(apiError(404, "NoSuchKey"))).toBe(true);
    expect(isStorageDenial(apiError(400, "404"))).toBe(true);
    expect(isStorageDenial(apiError(400, "InvalidRequest"))).toBe(false);
    expect(isStorageDenial(apiError(503, "404"))).toBe(false);
    expect(isStorageDenial({ name: "StorageUnknownError", status: 403 })).toBe(false);
    expect(isStorageDenial(null)).toBe(false);
  });
});

describe("T031 integrated recovery boundaries", () => {
  it("hands credentials to a single network client only via stdin", () => {
    const userId = "00000000-0000-0000-0000-000000000001";
    const projectId = "t031-syn-src-42-1";
    const input = { anonKey: "synthetic-anon", serviceRoleKey: "synthetic-admin" };
    const docker = vi.fn(() => JSON.stringify({ ok: true, userId }));
    expect(
      runRecoveryApi({ docker, projectId, networkId: projectId + "-net", mode: "source", input })
        .userId,
    ).toBe(userId);
    const [args, settings] = docker.mock.calls[0];
    expect(args[args.indexOf("--network") + 1]).toBe(projectId + "-net");
    expect(args).not.toContain("--env");
    expect(args.join(" ")).not.toContain(input.serviceRoleKey);
    expect(JSON.parse(settings.input)).toEqual(input);
    expect(() =>
      runRecoveryApi({ docker, projectId, networkId: "foreign-net", mode: "source", input }),
    ).toThrow();
    expect(docker).toHaveBeenCalledTimes(1);
  });

  it("routes synthetic Storage cleanup only through the isolated recovery client", () => {
    const userId = "00000000-0000-0000-0000-000000000001";
    const projectId = "t031-syn-restore-42-1";
    const input = {
      anonKey: "synthetic-anon",
      email: "t031-42-1@example.invalid",
      password: "synthetic-password",
      serviceRoleKey: "synthetic-admin",
      userId,
    };
    const docker = vi.fn(() => JSON.stringify({ ok: true }));

    expect(
      runRecoveryApi({
        docker,
        projectId,
        networkId: projectId + "-net",
        mode: "purge-storage",
        input,
      }),
    ).toEqual({ ok: true });
    const [args, settings] = docker.mock.calls[0];
    expect(args[args.indexOf("--network") + 1]).toBe(projectId + "-net");
    expect(args).toContain("--read-only");
    expect(args).not.toContain("--env");
    expect(args.join(" ")).not.toContain(input.serviceRoleKey);
    expect(JSON.parse(settings.input)).toEqual(input);
  });

  it("rejects foreign networks and wildcard ports before any API work", () => {
    const network = "t031-net";
    const container = (networks, hostIp) => ({
      NetworkSettings: {
        Networks: networks,
        Ports: { "8000/tcp": [{ HostIp: hostIp, HostPort: "54321" }] },
      },
    });
    expect(
      validateRecoveryContainer(container({ [network]: {} }, "127.0.0.1"), network),
    ).toHaveLength(1);
    expect(() =>
      validateRecoveryContainer(container({ [network]: {}, bridge: {} }, "127.0.0.1"), network),
    ).toThrow(/network/);
    expect(() =>
      validateRecoveryContainer(container({ [network]: {} }, "0.0.0.0"), network),
    ).toThrow(/loopback/);
    expect(() => validateRecoveryContainer(container({ [network]: {} }, "::"), network)).toThrow(
      /loopback/,
    );
  });

  it("detects a modified manifest, a missing entry, and a changed backup file", () => {
    const hash = (value) => createHash("sha256").update(value).digest("hex");
    const manifest = recoveryManifest(hash);
    const digest = hash(manifest);
    expect(() => verifyRecoveryManifest(manifest, digest, hash)).not.toThrow();
    expect(() => verifyRecoveryManifest(manifest + "\n", digest, hash)).toThrow(/digest/);
    const shortened = manifest.split("\n").slice(1).join("\n");
    expect(() => verifyRecoveryManifest(shortened, hash(shortened), hash)).toThrow(
      /expected files/,
    );
    expect(() => verifyRecoveryManifest(manifest, digest, (name) => hash(name + "!"))).toThrow(
      /expected files/,
    );
  });

  it("requires no Docker or work-directory residue and strips inherited credentials", () => {
    const empty = { directory: false, network: false, containers: [], volumes: [] };
    expect(() => assertRecoveryClean(empty)).not.toThrow();
    expect(() => assertRecoveryClean({ ...empty, volumes: ["remaining"] })).toThrow(/remain/);
    expect(() => assertRecoveryClean({ ...empty, directory: true })).toThrow(/remain/);
    expect(
      isolatedRecoveryEnvironment({
        PATH: "bin",
        SUPABASE_URL: "forbidden",
        PGHOST: "forbidden",
        DOCKER_HOST: "forbidden",
        GITHUB_TOKEN: "forbidden",
      }),
    ).toEqual({ PATH: "bin" });
  });
});

describe("T031 full recovery approval", () => {
  const sha = "a".repeat(40);
  const repository = { full_name: "VTCREATIVEstudio/SPARTA-Sosnov-" };
  const validEvent = (action = "labeled") => ({
    action,
    number: 73,
    repository,
    sender: { login: "VTCREATIVEstudio" },
    label: { name: "t031-full-recovery", description: sha },
    pull_request: {
      head: { sha, repo: repository, ref: "codex/master-02-data-integration" },
      base: { repo: repository, ref: "main" },
    },
  });

  it("automatically accepts same-repository opened, synchronized, and reopened PR events", () => {
    for (const action of ["opened", "synchronize", "reopened"]) {
      const event = validEvent(action);
      event.sender = { login: "internal-contributor" };
      delete event.label;
      expect(() => assertFullRecoveryApproval(event, sha)).not.toThrow();
    }
  });

  it("accepts an exact-SHA owner label for any same-repository PR number", () => {
    const event = validEvent();
    expect(() => assertFullRecoveryApproval(event, sha)).not.toThrow();
    expect(() => assertFullRecoveryApproval(event, "b".repeat(40))).toThrow(/approval|owner label/);
  });

  it("rejects unapproved labels, unexpected actors and fork heads", () => {
    const event = validEvent();
    expect(() =>
      assertFullRecoveryApproval(
        { ...event, label: { ...event.label, description: "b".repeat(40) } },
        sha,
      ),
    ).toThrow();
    expect(() =>
      assertFullRecoveryApproval({ ...event, sender: { login: "other" } }, sha),
    ).toThrow();
    const forkEvent = validEvent();
    forkEvent.pull_request.head.repo = { full_name: "fork/SPARTA-Sosnov-" };
    expect(() => assertFullRecoveryApproval(forkEvent, sha)).toThrow();
    expect(() => assertFullRecoveryApproval({ ...event, action: "closed" }, sha)).toThrow();
  });
});
