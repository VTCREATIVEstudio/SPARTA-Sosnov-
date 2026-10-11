// @vitest-environment node
import { describe, expect, it } from "vitest";
import { mkdir, mkdtemp, readFile, readdir, rm, symlink } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join, resolve, sep } from "node:path";
import {
  connectionConfig,
  createSnapshot,
  parseExportTrust,
  writePrivateExport,
} from "../../scripts/content-intake/export.ts";
import { snapshotProjectionNames } from "../../scripts/content-intake/schema.ts";
import { digest } from "../../scripts/content-intake/plan.ts";
import type { TargetIdentity } from "../../scripts/content-intake/t031-contracts.ts";
import { intakeFixture } from "../fixtures/content-intake.ts";

const target: TargetIdentity = {
  target: "synthetic-local",
  environment: "local",
  project_ref: "synthetic-project",
  db_host: "127.0.0.1",
  db_port: 54322,
  db_name: "postgres",
  storage_origin: "http://127.0.0.1:54321",
};
const migrations = [
  { version: "20260831160000", name: "foundation_and_identity", sha256: "a".repeat(64) },
];
function id(index: number) {
  return `00000000-0000-4000-8000-${index.toString(16).padStart(12, "0")}`;
}
function trust() {
  return {
    allowed_targets: [target],
    production_project_refs: ["production-project"],
    production_db_hosts: ["prod.db.example"],
    approval: {
      state: "approved",
      live_export_approved: true,
      target: target.target,
      operator_ref: "synthetic-approval",
      database_role: "export_reader",
      approved_at: "2026-10-01T00:00:00Z",
      expires_at: "2026-11-01T00:00:00Z",
    },
  };
}

function fakeClient(
  teamCount = 1001,
  roleOverrides: Record<string, unknown> = {},
  migrationMismatch = false,
  concurrentInsert = false,
  privateContent = false,
) {
  const fixture = privateContent ? intakeFixture() : null;
  const teams = Array.from({ length: teamCount - (fixture ? 1 : 0) }, (_, index) => ({
    id: id(index + 1),
    slug: `team-${String(index + 1).padStart(4, "0")}`,
    status: "active",
  }));
  const projections: Record<string, unknown[]> = fixture
    ? {
        ...fixture.batch.records,
        ...fixture.snapshot.catalogue,
        teams: [...fixture.snapshot.catalogue.teams, ...teams],
        articles: fixture.batch.records.articles.map((article) => ({
          ...article,
          publication_status: "draft",
          published_at: null,
        })),
      }
    : { teams };
  const liveTeams = projections.teams;
  let snapshotTeams = [...liveTeams];
  let insertedConcurrently = false;
  const calls: string[] = [];
  const client = {
    calls,
    async query(sql: string, params: unknown[] = []) {
      calls.push(sql.trim().toLowerCase());
      if (/^begin$/iu.test(sql.trim())) snapshotTeams = [...liveTeams];
      if (/^select current_database/u.test(sql.trim()))
        return {
          rows: [
            {
              database_name: "postgres",
              role_name: "export_reader",
              is_superuser: false,
              bypasses_rls: true,
              can_select: true,
              can_create_database: false,
              can_create_roles: false,
              can_write_tables: false,
              can_write_sequences: false,
              can_create_schema_objects: false,
              can_create_database_objects: false,
              has_role_memberships: false,
              owns_database: false,
              owns_schema: false,
              owns_relations: false,
              owns_functions: false,
              owns_types: false,
              ...roleOverrides,
            },
          ],
        };
      if (/supabase_migrations/u.test(sql))
        return { rows: migrationMismatch ? [{ version: "1", name: "unexpected" }] : migrations };
      if (/transaction_timestamp/u.test(sql))
        return { rows: [{ captured_at: "2026-10-11T10:00:00.000Z" }] };
      const table = sql.match(/from public\.(\w+)/u)?.[1];
      if (!table) return { rows: [] };
      const rows = table === "teams" ? snapshotTeams : (projections[table] ?? []);
      if (/count\(\*\)/u.test(sql)) return { rows: [{ count: rows.length }] };
      const orderedRows = [...rows].sort((left, right) => {
        const a = left as Record<string, unknown>;
        const b = right as Record<string, unknown>;
        const aKey = "id" in a ? String(a.id) : `${a.gallery_id}/${a.media_id}`;
        const bKey = "id" in b ? String(b.id) : `${b.gallery_id}/${b.media_id}`;
        return aKey.localeCompare(bKey);
      });
      const cursor = params.length > 1 ? String(params[0]) : null;
      const limit = Number(params.at(-1));
      const selected = orderedRows
        .filter((row) => cursor === null || String((row as Record<string, unknown>).id) > cursor)
        .slice(0, limit);
      if (concurrentInsert && table === "teams" && !insertedConcurrently) {
        liveTeams.push({ id: id(20_000), slug: "concurrent-team", status: "active" });
        insertedConcurrently = true;
      }
      return { rows: selected.map((row) => ({ projected: row })) };
    },
  };
  return client;
}

describe("T031-02 read-only exporter", () => {
  it("requires a current explicit owner grant and exact nonproduction target", () => {
    const approved = parseExportTrust(trust(), target.target, new Date("2026-10-11T12:00:00Z"));
    expect(approved.target).toEqual(target);
    expect(() => parseExportTrust(trust(), "unknown", new Date("2026-10-11T12:00:00Z"))).toThrow(
      "unknown-target",
    );
    const prod = trust();
    prod.allowed_targets[0] = {
      ...target,
      target: "preview-prod",
      project_ref: "production-project",
    };
    prod.approval.target = "preview-prod";
    expect(() => parseExportTrust(prod, "preview-prod", new Date("2026-10-11T12:00:00Z"))).toThrow(
      "production-target",
    );
  });

  it("pins connection identity and demands verified TLS for preview", () => {
    const preview = connectionConfig(
      {
        ...target,
        environment: "preview",
        db_host: "preview.db.example",
        storage_origin: "https://preview.storage.example",
      },
      {
        PGHOST: "preview.db.example",
        PGPORT: "54322",
        PGDATABASE: "postgres",
        PGUSER: "export_reader",
        PGPASSWORD: "test",
        PGSSLMODE: "verify-full",
      },
      "export_reader",
    );
    expect(preview.ssl).toEqual({ rejectUnauthorized: true });
    expect(() =>
      connectionConfig(
        target,
        {
          PGHOST: "127.0.0.1",
          PGPORT: "54322",
          PGDATABASE: "postgres",
          PGUSER: "export_reader",
          PGPASSWORD: "test",
          PGSSLMODE: "disable",
        },
        "export_reader",
      ),
    ).not.toThrow();
    expect(() =>
      connectionConfig(
        target,
        {
          PGHOST: "127.0.0.1",
          PGPORT: "54322",
          PGDATABASE: "postgres",
          PGUSER: "postgres",
          PGPASSWORD: "test",
          PGSSLMODE: "disable",
        },
        "export_reader",
      ),
    ).toThrow("connection-target-mismatch");
    expect(() =>
      connectionConfig(
        {
          ...target,
          environment: "preview",
          db_host: "preview.db.example",
          storage_origin: "https://preview.storage.example",
        },
        {
          PGHOST: "preview.db.example",
          PGPORT: "54322",
          PGDATABASE: "postgres",
          PGUSER: "export_reader",
          PGPASSWORD: "test",
          PGSSLMODE: "require",
        },
        "export_reader",
      ),
    ).toThrow("connection-target-mismatch");
  });

  it("rejects non-loopback local hosts, aliases and ports before a connection can be created", () => {
    const env = {
      PGHOST: "127.0.0.1",
      PGPORT: "54322",
      PGDATABASE: "postgres",
      PGUSER: "export_reader",
      PGPASSWORD: "test",
      PGSSLMODE: "disable",
    };
    for (const db_host of ["db.example", "localhost", "10.0.0.5"]) {
      expect(() =>
        connectionConfig({ ...target, db_host }, { ...env, PGHOST: db_host }, "export_reader"),
      ).toThrow("connection-target-mismatch");
    }
    expect(() =>
      connectionConfig({ ...target, db_port: 54323 }, { ...env, PGPORT: "54323" }, "export_reader"),
    ).toThrow("connection-target-mismatch");
    expect(() => connectionConfig(target, { ...env, PGPORT: "054322" }, "export_reader")).toThrow(
      "connection-target-mismatch",
    );
  });

  it("exports all 14 exact projections over multiple keyset pages in one read-only transaction", async () => {
    const client = fakeClient(1001, {}, false, true, true);
    const output = await createSnapshot(client as never, target, "synthetic-approval", migrations);
    expect(snapshotProjectionNames).toHaveLength(14);
    expect(output.protocol.completeness_attestation).toBe("verified-by-exporter");
    expect(output.protocol.table_counts.teams).toBe(1001);
    expect(output.snapshot.catalogue.teams).toHaveLength(1001);
    expect(output.snapshot.records.articles[0].publication_status).toBe("draft");
    expect(
      output.snapshot.records.media_assets.some((row) => row.bucket_id === "club-originals"),
    ).toBe(true);
    expect(client.calls[0]).toBe("begin");
    expect(client.calls).toContain("set transaction isolation level repeatable read read only");
    expect(client.calls).toContain("set local row_security = off");
    expect(
      client.calls.filter((sql) => sql.includes("from public.teams as row_data")),
    ).toHaveLength(3);
    expect(client.calls.at(-1)).toBe("commit");
    expect(client.calls.some((sql) => /select \* /u.test(sql))).toBe(false);
    // This binds DB-recorded migration identities to local file hashes; it is
    // not a claim that the remote database schema matches those file contents.
    expect(output.protocol.migration_fingerprint).toBe(
      digest({
        applied: migrations.map(({ version, name }) => ({ version, name })),
        source: migrations,
      }),
    );
    const changedLocalSource = [{ ...migrations[0], sha256: "b".repeat(64) }];
    const changedSource = await createSnapshot(
      fakeClient(1001, {}, false, true, true) as never,
      target,
      "synthetic-approval",
      changedLocalSource,
    );
    expect(changedSource.protocol.migration_fingerprint).not.toBe(
      output.protocol.migration_fingerprint,
    );
  });

  it("fails closed on role, migration and row-count limits with transaction rollback", async () => {
    const badRole = fakeClient(1, { can_write_tables: true });
    await expect(createSnapshot(badRole as never, target, "approval", migrations)).rejects.toThrow(
      "role-privileges-invalid",
    );
    expect(badRole.calls.at(-1)).toBe("rollback");
    const roleWithoutRlsBypass = fakeClient(1, { bypasses_rls: false });
    await expect(
      createSnapshot(roleWithoutRlsBypass as never, target, "approval", migrations),
    ).rejects.toThrow("role-privileges-invalid");
    const roleWithDdlAccess = fakeClient(1, { can_create_schema_objects: true });
    await expect(
      createSnapshot(roleWithDdlAccess as never, target, "approval", migrations),
    ).rejects.toThrow("role-privileges-invalid");
    const badMigrations = fakeClient(1, {}, true);
    await expect(
      createSnapshot(badMigrations as never, target, "approval", migrations),
    ).rejects.toThrow("migration-history-mismatch");
    const tooMany = fakeClient(10_001);
    await expect(createSnapshot(tooMany as never, target, "approval", migrations)).rejects.toThrow(
      "row-limit",
    );
  });

  it("rejects a symlinked output directory before writing private files", async () => {
    const tempRoot = resolve(tmpdir());
    const scratch = await mkdtemp(join(tempRoot, "t031-export-test-"));
    expect(resolve(scratch).startsWith(`${tempRoot}${sep}`)).toBe(true);
    const real = join(scratch, "real");
    const linked = join(scratch, "linked");
    await mkdir(real);
    await symlink(real, linked, process.platform === "win32" ? "junction" : "dir");
    const output = await createSnapshot(
      fakeClient(0) as never,
      target,
      "synthetic-approval",
      migrations,
    );
    try {
      await expect(writePrivateExport(linked, process.cwd(), output)).rejects.toThrow(
        "symlink-output",
      );
    } finally {
      await rm(scratch, { recursive: true, force: true });
    }
  });

  it("writes a hash-bound export exclusively and refuses to overwrite it", async () => {
    const tempRoot = resolve(tmpdir());
    const scratch = await mkdtemp(join(tempRoot, "t031-export-test-"));
    expect(resolve(scratch).startsWith(`${tempRoot}${sep}`)).toBe(true);
    const outputDirectory = join(scratch, "export");
    try {
      const output = await createSnapshot(
        fakeClient(0) as never,
        target,
        "synthetic-approval",
        migrations,
      );
      const firstWrite = await writePrivateExport(outputDirectory, process.cwd(), output);
      expect(firstWrite.files).toEqual(["snapshot-v2.json", "export-protocol-v2.json"]);
      const original = await readFile(join(outputDirectory, "snapshot-v2.json"), "utf8");
      await expect(writePrivateExport(outputDirectory, process.cwd(), output)).rejects.toThrow();
      expect(await readFile(join(outputDirectory, "snapshot-v2.json"), "utf8")).toBe(original);
    } finally {
      await rm(scratch, { recursive: true, force: true });
    }
  });

  it("removes a newly published snapshot if the final protocol cannot be published", async () => {
    const tempRoot = resolve(tmpdir());
    const scratch = await mkdtemp(join(tempRoot, "t031-export-test-"));
    expect(resolve(scratch).startsWith(`${tempRoot}${sep}`)).toBe(true);
    const outputDirectory = join(scratch, "export");
    const protocolPath = join(outputDirectory, "export-protocol-v2.json");
    try {
      await mkdir(outputDirectory);
      await mkdir(protocolPath);
      const output = await createSnapshot(
        fakeClient(0) as never,
        target,
        "synthetic-approval",
        migrations,
      );
      await expect(writePrivateExport(outputDirectory, process.cwd(), output)).rejects.toThrow();
      await expect(readFile(join(outputDirectory, "snapshot-v2.json"), "utf8")).rejects.toThrow();
      expect(await readdir(outputDirectory)).toEqual(["export-protocol-v2.json"]);
      expect(await readdir(protocolPath)).toEqual([]);
    } finally {
      await rm(scratch, { recursive: true, force: true });
    }
  });
});
