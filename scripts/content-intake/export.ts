import { randomUUID } from "node:crypto";
import { lstat, link, mkdir, open, realpath, rm, stat } from "node:fs/promises";
import { basename, dirname, isAbsolute, relative, resolve, sep } from "node:path";
import type { Client } from "pg";
import { z } from "zod";
import { digest, planContentIntake } from "./plan.ts";
import { snapshotProjectionColumns, snapshotProjectionNames, snapshotSchema } from "./schema.ts";
import { targetIdentitySchema, type TargetIdentity } from "./t031-contracts.ts";
import { isoDateTimeSchema, slugSchema } from "../../lib/application/contracts.ts";

const MAX_ROWS = 10_000;
const PAGE_SIZE = 500;
const MAX_BYTES = 10 * 1024 * 1024;
const LOCAL_SUPABASE_DB_HOST = "127.0.0.1";
const LOCAL_SUPABASE_DB_PORT = 54322;
const projectionRecordSchema = z.strictObject(
  Object.fromEntries(
    snapshotProjectionNames.map((name) => [name, z.number().int().min(0).max(MAX_ROWS)]),
  ) as Record<Projection, z.ZodNumber>,
);
const projectionHashSchema = z.strictObject(
  Object.fromEntries(
    snapshotProjectionNames.map((name) => [name, z.string().regex(/^[a-f0-9]{64}$/u)]),
  ) as Record<Projection, z.ZodString>,
);
const exportProtocolV2Schema = z.strictObject({
  schema_version: z.literal(2),
  target: targetIdentitySchema,
  export_ref: slugSchema,
  snapshot_schema_version: z.literal(2),
  captured_at: isoDateTimeSchema,
  scope: z.literal("complete-admin-export"),
  transaction_isolation: z.literal("repeatable-read-read-only"),
  operator_access: z.strictObject({ role: z.string().min(1), approval_ref: slugSchema }),
  completeness_attestation: z.literal("verified-by-exporter"),
  migration_fingerprint: z.string().regex(/^[a-f0-9]{64}$/u),
  table_counts: projectionRecordSchema,
  projection_sha256: projectionHashSchema,
  snapshot_sha256: z.string().regex(/^[a-f0-9]{64}$/u),
});
const privateTrustSchema = z.strictObject({
  allowed_targets: z.array(targetIdentitySchema).min(1),
  production_project_refs: z.array(z.string().min(1)).min(1),
  production_db_hosts: z.array(z.string().min(1)).min(1),
  approval: z.strictObject({
    state: z.literal("approved"),
    live_export_approved: z.literal(true),
    target: z.string().min(1),
    operator_ref: z.string().min(1),
    database_role: z.string().min(1),
    approved_at: z.string().datetime({ offset: true }),
    expires_at: z.string().datetime({ offset: true }),
  }),
});

export type ExportTrust = z.infer<typeof privateTrustSchema>;
type Projection = (typeof snapshotProjectionNames)[number];
type ExportClient = Pick<Client, "query">;

export function parseExportTrust(value: unknown, targetName: string, now = new Date()) {
  const trust = privateTrustSchema.parse(value);
  const target = trust.allowed_targets.find((item) => item.target === targetName);
  if (!target) throw new Error("unknown-target");
  const approval = trust.approval;
  if (
    approval.state !== "approved" ||
    approval.target !== targetName ||
    Date.parse(approval.approved_at) > now.getTime() ||
    Date.parse(approval.expires_at) <= now.getTime() ||
    Date.parse(approval.expires_at) <= Date.parse(approval.approved_at)
  )
    throw new Error("approval-invalid");
  if (
    trust.production_project_refs.includes(target.project_ref) ||
    trust.production_db_hosts.includes(target.db_host) ||
    /^(?:prod|production)(?:-|$)/u.test(target.target)
  )
    throw new Error("production-target");
  return { trust, target };
}

type ExportEnvironment = Pick<
  NodeJS.ProcessEnv,
  "PGHOST" | "PGPORT" | "PGDATABASE" | "PGUSER" | "PGPASSWORD" | "PGSSLMODE"
>;

function validateConnection(target: TargetIdentity, env: ExportEnvironment, expectedRole: string) {
  const port = Number(env.PGPORT);
  if (
    env.PGHOST !== target.db_host ||
    env.PGPORT !== String(target.db_port) ||
    port !== target.db_port ||
    env.PGDATABASE !== target.db_name ||
    env.PGUSER !== expectedRole ||
    !env.PGPASSWORD ||
    (target.environment === "preview" && env.PGSSLMODE !== "verify-full") ||
    (target.environment === "local" &&
      (target.db_host !== LOCAL_SUPABASE_DB_HOST ||
        target.db_port !== LOCAL_SUPABASE_DB_PORT ||
        env.PGSSLMODE !== "disable"))
  )
    throw new Error("connection-target-mismatch");
  return {
    host: target.db_host,
    port,
    database: target.db_name,
    user: env.PGUSER,
    password: env.PGPASSWORD,
    ssl: target.environment === "preview" ? { rejectUnauthorized: true } : false,
    connectionTimeoutMillis: 5000,
    statement_timeout: 15000,
    application_name: "t031-02-read-only-export",
  };
}

const tables: Record<Projection, string> = Object.fromEntries(
  snapshotProjectionNames.map((name) => [name, `public.${name}`]),
) as Record<Projection, string>;

async function assertReadOnlyRole(client: ExportClient) {
  const result = await client.query(
    `
    select current_database() as database_name, current_user as role_name,
      r.rolsuper as is_superuser, r.rolbypassrls as bypasses_rls,
      r.rolreplication as can_replicate,
      not exists(
        select 1 from unnest($1::text[]) as item(table_name)
        where not has_table_privilege(current_user, 'public.' || item.table_name, 'SELECT')
      ) as can_select,
      r.rolcreatedb as can_create_database,
      r.rolcreaterole as can_create_roles,
      exists(select 1 from pg_class relation join pg_namespace ns on ns.oid = relation.relnamespace
        where left(ns.nspname, 3) <> 'pg_' and ns.nspname <> 'information_schema'
          and relation.relkind in ('r', 'p', 'v', 'm', 'f') and (
            has_table_privilege(current_user, relation.oid, 'INSERT') or
            has_table_privilege(current_user, relation.oid, 'UPDATE') or
            has_table_privilege(current_user, relation.oid, 'DELETE') or
            has_table_privilege(current_user, relation.oid, 'TRUNCATE') or
            has_table_privilege(current_user, relation.oid, 'REFERENCES') or
            has_table_privilege(current_user, relation.oid, 'TRIGGER')
          )) as can_write_tables,
      exists(select 1 from pg_class seq join pg_namespace ns on ns.oid = seq.relnamespace
        where left(ns.nspname, 3) <> 'pg_' and ns.nspname <> 'information_schema'
          and seq.relkind = 'S' and (
            has_sequence_privilege(current_user, seq.oid, 'USAGE') or
            has_sequence_privilege(current_user, seq.oid, 'UPDATE')
          )) as can_write_sequences,
      exists(select 1 from pg_namespace ns where left(ns.nspname, 3) <> 'pg_'
        and ns.nspname <> 'information_schema' and has_schema_privilege(current_user, ns.oid, 'CREATE')) as can_create_schema_objects,
      has_database_privilege(current_user, current_database(), 'CREATE') as can_create_database_objects,
      exists(select 1 from pg_auth_members where member = r.oid) as has_role_memberships,
      exists(select 1 from pg_database where datname = current_database() and datdba = r.oid) as owns_database,
      exists(select 1 from pg_namespace ns where left(ns.nspname, 3) <> 'pg_'
        and ns.nspname <> 'information_schema' and ns.nspowner = r.oid) as owns_schema,
      exists(select 1 from pg_class relation join pg_namespace ns on ns.oid = relation.relnamespace
        where left(ns.nspname, 3) <> 'pg_' and ns.nspname <> 'information_schema'
          and relation.relowner = r.oid) as owns_relations,
      exists(select 1 from pg_proc function_row join pg_namespace ns on ns.oid = function_row.pronamespace
        where left(ns.nspname, 3) <> 'pg_' and ns.nspname <> 'information_schema'
          and function_row.proowner = r.oid) as owns_functions,
      exists(select 1 from pg_type type_row join pg_namespace ns on ns.oid = type_row.typnamespace
        where left(ns.nspname, 3) <> 'pg_' and ns.nspname <> 'information_schema'
          and type_row.typowner = r.oid) as owns_types
    from pg_roles r
    where r.rolname = current_user`,
    [snapshotProjectionNames],
  );
  const row = result.rows[0];
  if (
    !row ||
    row.is_superuser ||
    row.can_replicate ||
    row.can_create_database ||
    row.can_create_roles ||
    !row.bypasses_rls ||
    !row.can_select ||
    row.can_write_tables ||
    row.can_write_sequences ||
    row.can_create_schema_objects ||
    row.can_create_database_objects ||
    row.has_role_memberships ||
    row.owns_database ||
    row.owns_schema ||
    row.owns_relations ||
    row.owns_functions ||
    row.owns_types
  )
    throw new Error("role-privileges-invalid");
  return { database: row.database_name as string, role: row.role_name as string };
}

function jsonProjection(columns: readonly string[]) {
  return `jsonb_build_object(${columns.map((column) => `'${column}', row_data."${column}"`).join(", ")})`;
}

async function readProjection(client: ExportClient, name: Projection) {
  const table = tables[name];
  const columns = snapshotProjectionColumns[name];
  const order = name === "gallery_media" ? ["gallery_id", "media_id"] : ["id"];
  const projection = jsonProjection(columns);
  const countResult = await client.query(`select count(*)::int as count from ${table}`);
  const count = Number(countResult.rows[0]?.count);
  if (!Number.isSafeInteger(count) || count < 0 || count > MAX_ROWS) throw new Error("row-limit");
  const rows: unknown[] = [];
  let cursor: unknown[] | null = null;
  while (rows.length < count) {
    const where =
      cursor === null
        ? ""
        : order.length === 1
          ? `where row_data."${order[0]}" > $1::uuid`
          : `where (row_data."${order[0]}", row_data."${order[1]}") > ($1::uuid, $2::uuid)`;
    const params = cursor === null ? [PAGE_SIZE] : [...cursor, PAGE_SIZE];
    const result = await client.query(
      `select ${projection} as projected from ${table} as row_data ${where} order by ${order.map((column) => `row_data."${column}"`).join(", ")} limit $${params.length}`,
      params,
    );
    if (!result.rows.length) break;
    for (const item of result.rows) rows.push(item.projected);
    const last = result.rows[result.rows.length - 1].projected as Record<string, unknown>;
    cursor = order.map((column) => last[column]);
    if (rows.length > count || rows.length > MAX_ROWS) throw new Error("row-count-mismatch");
  }
  if (rows.length !== count) throw new Error("row-count-mismatch");
  return { count, rows };
}

export async function createSnapshot(
  client: ExportClient,
  target: TargetIdentity,
  approvalRef: string,
  expectedMigrations: readonly { version: string; name: string; sha256: string }[],
) {
  await client.query("begin");
  try {
    await client.query("set transaction isolation level repeatable read read only");
    await client.query("set local statement_timeout = '15s'");
    await client.query("set local row_security = off");
    const identity = await assertReadOnlyRole(client);
    if (identity.database !== target.db_name) throw new Error("database-identity-mismatch");
    const migrations = await client.query(
      "select version, name from supabase_migrations.schema_migrations order by version",
    );
    const actualMigrations = migrations.rows.map(({ version, name }) => ({
      version: String(version),
      name: String(name),
    }));
    const sourceMigrations = expectedMigrations.map(({ version, name }) => ({ version, name }));
    if (digest(actualMigrations) !== digest(sourceMigrations))
      throw new Error("migration-history-mismatch");
    const captured = await client.query("select transaction_timestamp() as captured_at");
    const capturedAt = new Date(captured.rows[0]?.captured_at as string).toISOString();
    const records: Record<string, unknown> = {};
    const catalogue: Record<string, unknown> = {};
    const tableCounts: Record<string, number> = {};
    const projectionHashes: Record<string, string> = {};
    for (const name of snapshotProjectionNames) {
      const data = await readProjection(client, name);
      tableCounts[name] = data.count;
      if (
        [
          "profiles",
          "teams",
          "seasons",
          "team_seasons",
          "competition_editions",
          "competition_team_entries",
          "opponents",
          "venues",
          "article_categories",
        ].includes(name)
      )
        catalogue[name] = data.rows;
      else records[name] = data.rows;
    }
    const snapshot = snapshotSchema.parse({
      schema_version: 2,
      target: target.target,
      environment: target.environment,
      captured_at: capturedAt,
      export_ref: `export-${randomUUID()}`,
      scope: "complete-admin-export",
      records,
      catalogue,
    });
    for (const name of snapshotProjectionNames) {
      const projection =
        name in snapshot.records
          ? snapshot.records[name as keyof typeof snapshot.records]
          : snapshot.catalogue[name as keyof typeof snapshot.catalogue];
      projectionHashes[name] = digest(projection);
    }
    const probeId = randomUUID();
    const emptyBatch = {
      schema_version: 1,
      batch_id: "export-integrity-check",
      target: target.target,
      prepared_at: capturedAt,
      records: {
        matches: [],
        articles: [],
        media_assets: [
          {
            id: probeId,
            bucket_id: "club-originals",
            object_path: `synthetic/${probeId}.jpg`,
            original_filename: "probe.jpg",
            mime_type: "image/jpeg",
            size_bytes: 1,
            width: null,
            height: null,
            alt_text: null,
            source_note: null,
            uploaded_by: null,
            status: "inactive",
          },
        ],
        galleries: [],
        gallery_media: [],
      },
      evidence: {
        matches: [],
        articles: [],
        galleries: [],
        media_assets: [
          {
            id: probeId,
            approval_ref: "synthetic-probe",
            approved_at: capturedAt,
            sha256: "0".repeat(64),
            rights_ref: "synthetic-probe",
            restrictions_reviewed: true,
            original_media_id: null,
            metadata_stripped: false,
          },
        ],
      },
    };
    if (planContentIntake(emptyBatch, snapshot, new Date(capturedAt)).issues.length)
      throw new Error("snapshot-relations-invalid");
    const snapshotHash = digest(snapshot);
    const protocol = exportProtocolV2Schema.parse({
      schema_version: 2,
      target,
      export_ref: snapshot.export_ref,
      snapshot_schema_version: 2,
      captured_at: capturedAt,
      scope: "complete-admin-export",
      transaction_isolation: "repeatable-read-read-only",
      operator_access: { role: identity.role, approval_ref: approvalRef },
      completeness_attestation: "verified-by-exporter",
      migration_fingerprint: digest({ applied: actualMigrations, source: expectedMigrations }),
      table_counts: tableCounts,
      projection_sha256: projectionHashes,
      snapshot_sha256: snapshotHash,
    });
    await client.query("commit");
    return {
      snapshot,
      protocol,
    };
  } catch (error) {
    await client.query("rollback").catch(() => undefined);
    throw error;
  }
}

export async function writePrivateExport(
  directory: string,
  repoRoot: string,
  result: Awaited<ReturnType<typeof createSnapshot>>,
) {
  const snapshot = snapshotSchema.parse(result.snapshot);
  const protocol = exportProtocolV2Schema.parse(result.protocol);
  if (
    digest(snapshot) !== protocol.snapshot_sha256 ||
    protocol.target.target !== snapshot.target ||
    protocol.export_ref !== snapshot.export_ref ||
    protocol.captured_at !== snapshot.captured_at
  )
    throw new Error("export-binding-mismatch");
  for (const name of snapshotProjectionNames) {
    const projection =
      name in snapshot.records
        ? snapshot.records[name as keyof typeof snapshot.records]
        : snapshot.catalogue[name as keyof typeof snapshot.catalogue];
    if (
      protocol.table_counts[name] !== projection.length ||
      protocol.projection_sha256[name] !== digest(projection)
    )
      throw new Error("export-projection-mismatch");
  }
  const root = await realpath(repoRoot);
  const output = resolve(directory);
  await mkdir(output, { mode: 0o700, recursive: true });
  if ((await lstat(output)).isSymbolicLink()) throw new Error("symlink-output");
  const realOutput = await realpath(output);
  const rel = relative(root, realOutput);
  if (rel === "" || (!isAbsolute(rel) && rel !== ".." && !rel.startsWith(`..${sep}`)))
    throw new Error("repository-output");
  const directoryInfo = await stat(realOutput);
  if (
    !directoryInfo.isDirectory() ||
    (process.platform !== "win32" && (directoryInfo.mode & 0o077) !== 0)
  )
    throw new Error("output-permissions");
  const files = [
    ["snapshot-v2.json", snapshot],
    ["export-protocol-v2.json", protocol],
  ] as const;
  const written: string[] = [];
  const staged: string[] = [];
  const published: string[] = [];
  try {
    for (const [index, [name, value]] of files.entries()) {
      const content = `${JSON.stringify(value, null, 2)}\n`;
      if (Buffer.byteLength(content) > MAX_BYTES) throw new Error("export-size");
      const path = resolve(realOutput, name);
      const tempPath = resolve(realOutput, `.${name}.${index}.tmp`);
      if (
        dirname(path) !== realOutput ||
        basename(path) !== name ||
        dirname(tempPath) !== realOutput
      )
        throw new Error("output-path");
      const file = await open(tempPath, "wx", 0o600);
      try {
        await file.writeFile(content, "utf8");
      } finally {
        await file.close();
      }
      staged.push(tempPath);
      written.push(path);
    }
    await link(staged[0], written[0]);
    published.push(written[0]);
    await rm(staged[0]);
    staged.splice(0, 1);
    // The protocol is the completion marker, so publish it only after the
    // validated snapshot is in place. A crash before this leaves no attestation.
    await link(staged[0], written[1]);
    published.push(written[1]);
    await rm(staged[0]);
    staged.splice(0, 1);
    return {
      files: written.map((file) => basename(file)),
      snapshot_sha256: digest(snapshot),
    };
  } catch (error) {
    await Promise.all([...published, ...staged].map((path) => rm(path, { force: true })));
    throw error;
  }
}

export function connectionConfig(
  target: TargetIdentity,
  env: ExportEnvironment,
  expectedRole: string,
) {
  return validateConnection(target, env, expectedRole);
}
