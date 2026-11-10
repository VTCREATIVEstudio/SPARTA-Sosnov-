import { z } from "zod";
import { isoDateTimeSchema, slugSchema, uuidSchema } from "../../lib/application/contracts.ts";
import { digest, planContentIntake } from "./plan.ts";
import { batchSchema, snapshotSchema, tables } from "./schema.ts";
import type { Snapshot } from "./schema.ts";

// T031-01 is contract-only. These types never grant access, perform exports, or apply changes.
const sha256 = z.string().regex(/^[a-f0-9]{64}$/u);
const host = z
  .string()
  .min(1)
  .max(253)
  .regex(/^[a-z0-9]+(?:[a-z0-9.-]*[a-z0-9])?$/u);
const storageOrigin = z
  .url()
  .max(2048)
  .refine((value) => {
    const url = URL.parse(value);
    return (
      url !== null &&
      (url.protocol === "https:" || url.protocol === "http:") &&
      !url.username &&
      !url.password &&
      url.pathname === "/" &&
      !url.search &&
      !url.hash
    );
  });

export const targetIdentitySchema = z
  .strictObject({
    target: slugSchema,
    environment: z.enum(["local", "preview"]),
    project_ref: z
      .string()
      .min(3)
      .max(120)
      .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/u),
    db_host: host,
    db_port: z.number().int().min(1).max(65535),
    db_name: z
      .string()
      .min(1)
      .max(63)
      .regex(/^[a-zA-Z_][a-zA-Z0-9_]*$/u),
    storage_origin: storageOrigin,
  })
  .refine(
    (identity) => {
      const url = URL.parse(identity.storage_origin);
      if (!url) return false;
      return identity.environment === "preview"
        ? url.protocol === "https:"
        : url.protocol === "https:" ||
            (url.protocol === "http:" &&
              ["localhost", "127.0.0.1"].includes(url.hostname) &&
              ["localhost", "127.0.0.1"].includes(identity.db_host));
    },
    { path: ["storage_origin"] },
  );

export const projectionNames = [
  ...tables,
  "profiles",
  "teams",
  "seasons",
  "team_seasons",
  "competition_editions",
  "competition_team_entries",
  "opponents",
  "venues",
  "article_categories",
] as const;

export type ProjectionName = (typeof projectionNames)[number];
const projections = <T extends z.ZodType>(schema: T) =>
  z.strictObject(
    Object.fromEntries(projectionNames.map((name) => [name, schema])) as Record<ProjectionName, T>,
  );

export const exportProtocolSchema = z.strictObject({
  schema_version: z.literal(1),
  target: targetIdentitySchema,
  export_ref: slugSchema,
  snapshot_schema_version: z.literal(2),
  captured_at: isoDateTimeSchema,
  scope: z.literal("complete-admin-export"),
  transaction_isolation: z.literal("repeatable-read-read-only"),
  operator_access: z.literal("requires-owner-decision"),
  completeness_attestation: z.literal("not-yet-proven"),
  migration_fingerprint: sha256,
  table_counts: projections(z.number().int().min(0).max(10_000)),
  projection_sha256: projections(sha256),
  snapshot_sha256: sha256,
});

export const envelopeSchema = z.strictObject({
  schema_version: z.literal(1),
  run_id: uuidSchema,
  batch_id: slugSchema,
  target: targetIdentitySchema,
  source_git_sha: z.string().regex(/^[a-f0-9]{40}$/u),
  tool_version: z
    .string()
    .min(1)
    .max(80)
    .regex(/^[a-zA-Z0-9][a-zA-Z0-9._-]*$/u),
  migration_fingerprint: sha256,
  hashes: z.strictObject({
    batch: sha256,
    snapshot: sha256,
    offline_report: sha256,
    media_manifest: sha256,
    export_protocol: sha256,
  }),
  review: z.strictObject({
    ref: slugSchema,
    reviewed_at: isoDateTimeSchema,
    expires_at: isoDateTimeSchema,
    subject_sha256: sha256,
  }),
});

const offlineReportSchema = z
  .object({
    schema_version: z.literal(1),
    status: z.enum(["OFFLINE_PLAN", "BLOCKED"]),
    can_apply: z.literal(false),
    checked_at: isoDateTimeSchema,
    batch_sha256: sha256,
    snapshot_sha256: sha256,
    issues: z.array(z.object({ path: z.string(), code: z.string() })),
  })
  .passthrough();

export type TargetIdentity = z.infer<typeof targetIdentitySchema>;
export type ExportProtocol = z.infer<typeof exportProtocolSchema>;
export type PlanningEnvelope = z.infer<typeof envelopeSchema>;

export type ContractTrust = {
  // Vetted outside this module; never obtained from the supplied envelope or snapshot.
  allowedTargets: readonly TargetIdentity[];
  productionProjectRefs: readonly string[];
  productionDbHosts: readonly string[];
  review: {
    ref: string;
    reviewed_at: string;
    expires_at: string;
    subject_sha256: string;
    state: "accepted-for-planning" | "revoked";
  } | null;
};

function rows(snapshot: Snapshot, name: ProjectionName): unknown {
  if (name in snapshot.records) return snapshot.records[name as keyof Snapshot["records"]];
  return snapshot.catalogue[name as keyof Snapshot["catalogue"]];
}

/** Bind all envelope inputs; excludes only the independently reviewed receipt. */
type EnvelopeSubject = Omit<PlanningEnvelope, "review">;

export function envelopeSubject(envelope: EnvelopeSubject): string {
  return digest(envelope);
}

export function inspectT031Contracts(
  input: {
    batch: unknown;
    snapshot: unknown;
    offlineReport: unknown;
    mediaManifest: unknown;
    exportProtocol: unknown;
    envelope: unknown;
  },
  trust: ContractTrust,
  now: Date = new Date(),
) {
  const issues: string[] = [];
  const batch = batchSchema.safeParse(input.batch);
  const snapshot = snapshotSchema.safeParse(input.snapshot);
  const report = offlineReportSchema.safeParse(input.offlineReport);
  const protocol = exportProtocolSchema.safeParse(input.exportProtocol);
  const envelope = envelopeSchema.safeParse(input.envelope);
  const manifest = z
    .json()
    .refine((value) => value !== null && typeof value === "object" && !Array.isArray(value))
    .safeParse(input.mediaManifest);
  if (!manifest.success) issues.push("invalid-media-manifest");
  if (!batch.success) issues.push("invalid-batch");
  if (!snapshot.success) issues.push("invalid-snapshot");
  if (!report.success) issues.push("invalid-offline-report");
  if (!protocol.success) issues.push("invalid-export-protocol");
  if (!envelope.success) issues.push("invalid-envelope");
  if (
    !batch.success ||
    !snapshot.success ||
    !report.success ||
    !protocol.success ||
    !envelope.success ||
    !manifest.success
  ) {
    return { status: "BLOCKED" as const, can_apply: false as const, issues };
  }

  // Parse success is explicit. Never return private submitted content.
  const b = batch.data;
  const s = snapshot.data;
  const r = report.data;
  const p = protocol.data;
  const e = envelope.data;
  const target = e.target;
  // T030 hashes canonical JSON of the supplied file, before Zod normalizes dates/UUIDs.
  const batchHash = digest(input.batch);
  const snapshotHash = digest(input.snapshot);

  const knownTarget = trust.allowedTargets.some(
    (candidate) =>
      targetIdentitySchema.safeParse(candidate).success && digest(candidate) === digest(target),
  );
  if (!knownTarget) issues.push("unknown-target");
  if (
    trust.productionProjectRefs.length === 0 ||
    trust.productionDbHosts.length === 0 ||
    trust.productionProjectRefs.includes(target.project_ref) ||
    trust.productionDbHosts.includes(target.db_host) ||
    /^(?:prod|production)(?:-|$)/u.test(target.target)
  )
    issues.push("production-target-or-denylist-unverified");
  if (
    digest(p.target) !== digest(target) ||
    s.target !== target.target ||
    s.environment !== target.environment ||
    b.target !== target.target
  )
    issues.push("target-mismatch");

  if (
    p.export_ref !== s.export_ref ||
    Date.parse(p.captured_at) !== Date.parse(s.captured_at) ||
    p.snapshot_sha256 !== snapshotHash
  )
    issues.push("snapshot-binding-mismatch");
  for (const name of projectionNames) {
    const projection = rows(input.snapshot as Snapshot, name) as readonly unknown[];
    if (
      p.table_counts[name] !== projection.length ||
      p.projection_sha256[name] !== digest(projection)
    )
      issues.push("projection-mismatch:" + name);
  }
  if (
    e.batch_id !== b.batch_id ||
    e.migration_fingerprint !== p.migration_fingerprint ||
    e.hashes.batch !== batchHash ||
    e.hashes.snapshot !== snapshotHash ||
    e.hashes.offline_report !== digest(input.offlineReport) ||
    e.hashes.media_manifest !== digest(manifest.data) ||
    e.hashes.export_protocol !== digest(p)
  )
    issues.push("envelope-hash-mismatch");
  if (
    r.status !== "OFFLINE_PLAN" ||
    r.issues.length > 0 ||
    r.batch_sha256 !== batchHash ||
    r.snapshot_sha256 !== snapshotHash
  )
    issues.push("offline-report-not-clean");

  // A self-consistent SHA-256 envelope cannot prove that a submitted T030
  // report came from the actual offline planner. Recompute before accepting.
  const recomputed = planContentIntake(input.batch, input.snapshot, new Date(r.checked_at));
  if (digest(recomputed) !== digest(input.offlineReport))
    issues.push("offline-report-planner-mismatch");
  // Resolution of actual source/rights reviews is a later, separately
  // approved gate: this contract-only checker has no verified review evidence.
  if (recomputed.reviews.length > 0) issues.push("offline-report-pending-reviews");

  const { review, ...subject } = e;
  const computedSubject = envelopeSubject(subject);
  const trusted = trust.review;
  if (
    !trusted ||
    trusted.state !== "accepted-for-planning" ||
    review.ref !== trusted.ref ||
    review.reviewed_at !== trusted.reviewed_at ||
    review.expires_at !== trusted.expires_at ||
    review.subject_sha256 !== computedSubject ||
    trusted.subject_sha256 !== computedSubject
  )
    issues.push("missing-or-changed-review");

  const currentTime = now.getTime();
  if (
    !Number.isFinite(currentTime) ||
    [b.prepared_at, s.captured_at, r.checked_at, p.captured_at, review.reviewed_at].some(
      (value) => Date.parse(value) > currentTime,
    ) ||
    Date.parse(s.captured_at) < currentTime - 86_400_000 ||
    Date.parse(review.expires_at) <= currentTime ||
    Date.parse(review.expires_at) <= Date.parse(review.reviewed_at)
  ) {
    issues.push("invalid-or-stale-times");
  }

  const status = issues.length ? "BLOCKED" : "CONTRACT_CHECK_ONLY";
  return { status, can_apply: false as const, issues };
}
