// @vitest-environment node
import { describe, expect, it } from "vitest";
import { digest, planContentIntake } from "../../scripts/content-intake/plan.ts";
import {
  envelopeSubject,
  inspectT031Contracts,
  projectionNames,
} from "../../scripts/content-intake/t031-contracts.ts";
import type {
  ContractTrust,
  ExportProtocol,
  PlanningEnvelope,
  ProjectionName,
  TargetIdentity,
} from "../../scripts/content-intake/t031-contracts.ts";
import { intakeFixture, intakeId } from "../fixtures/content-intake.ts";

function setup() {
  const fixture = intakeFixture();
  const identity: TargetIdentity = {
    target: fixture.snapshot.target,
    environment: "local",
    project_ref: "synthetic-local",
    db_host: "127.0.0.1",
    db_port: 54322,
    db_name: "postgres",
    storage_origin: "http://127.0.0.1:54321",
  };
  const projections: Record<ProjectionName, readonly unknown[]> = {
    ...fixture.snapshot.records,
    ...fixture.snapshot.catalogue,
  };
  const exportProtocol: ExportProtocol = {
    schema_version: 1,
    target: identity,
    export_ref: fixture.snapshot.export_ref,
    snapshot_schema_version: 2,
    captured_at: fixture.snapshot.captured_at,
    scope: "complete-admin-export",
    transaction_isolation: "repeatable-read-read-only",
    operator_access: "requires-owner-decision",
    completeness_attestation: "not-yet-proven",
    migration_fingerprint: "c".repeat(64),
    table_counts: Object.fromEntries(
      projectionNames.map((name) => [name, projections[name].length]),
    ) as ExportProtocol["table_counts"],
    projection_sha256: Object.fromEntries(
      projectionNames.map((name) => [name, digest(projections[name])]),
    ) as ExportProtocol["projection_sha256"],
    snapshot_sha256: digest(fixture.snapshot),
  };
  const offlineReport = planContentIntake(fixture.batch, fixture.snapshot, fixture.now);
  expect(offlineReport.issues).toEqual([]);
  const mediaManifest: { schema_version: number; synthetic_files: string[] } = {
    schema_version: 1,
    synthetic_files: [],
  };
  const base: Omit<PlanningEnvelope, "review"> = {
    schema_version: 1,
    run_id: intakeId(91),
    batch_id: fixture.batch.batch_id,
    target: identity,
    source_git_sha: "d".repeat(40),
    tool_version: "0.1.0",
    migration_fingerprint: exportProtocol.migration_fingerprint,
    hashes: {
      batch: digest(fixture.batch),
      snapshot: digest(fixture.snapshot),
      offline_report: digest(offlineReport),
      media_manifest: digest(mediaManifest),
      export_protocol: digest(exportProtocol),
    },
  };
  const reviewedAt = fixture.now.toISOString();
  const review = {
    ref: "synthetic-reviewed-contract",
    reviewed_at: reviewedAt,
    expires_at: "2026-10-11T10:00:00.000Z",
    subject_sha256: envelopeSubject(base),
  };
  const envelope: PlanningEnvelope = { ...base, review };
  const trust: ContractTrust = {
    allowedTargets: [identity],
    productionProjectRefs: ["real-production-project"],
    productionDbHosts: ["db.production.example"],
    review: { ...review, state: "accepted-for-planning" },
  };
  const input = {
    batch: fixture.batch,
    snapshot: fixture.snapshot,
    offlineReport,
    mediaManifest,
    exportProtocol,
    envelope,
  };
  return { input, trust, now: fixture.now };
}

function rebindSyntheticReceipt(
  input: ReturnType<typeof setup>["input"],
  trust: ContractTrust,
) {
  input.envelope.hashes.batch = digest(input.batch);
  input.envelope.hashes.snapshot = digest(input.snapshot);
  input.envelope.hashes.offline_report = digest(input.offlineReport);
  input.envelope.hashes.export_protocol = digest(input.exportProtocol);
  const { review, ...subject } = input.envelope;
  review.subject_sha256 = envelopeSubject(subject);
  if (trust.review) trust.review.subject_sha256 = review.subject_sha256;
}

describe("T031-01 offline contracts", () => {
  it("accepts a synthetic, locally consistent envelope without permitting apply", () => {
    const { input, trust, now } = setup();
    const before = JSON.stringify(input);
    expect(inspectT031Contracts(input, trust, now)).toEqual({
      status: "CONTRACT_CHECK_ONLY",
      can_apply: false,
      issues: [],
    });
    expect(JSON.stringify(input)).toBe(before);
  });

  it("binds the same raw canonical hashes as T030 for valid timezone offsets", () => {
    const { input, trust, now } = setup();
    input.snapshot.captured_at = "2026-10-10T12:00:00.000+02:00";
    input.exportProtocol.captured_at = input.snapshot.captured_at;
    input.exportProtocol.snapshot_sha256 = digest(input.snapshot);
    input.offlineReport = planContentIntake(input.batch, input.snapshot, now);
    input.envelope.hashes.snapshot = digest(input.snapshot);
    input.envelope.hashes.offline_report = digest(input.offlineReport);
    input.envelope.hashes.export_protocol = digest(input.exportProtocol);
    const { review, ...subject } = input.envelope;
    const subjectHash = envelopeSubject(subject);
    review.subject_sha256 = subjectHash;
    if (trust.review) trust.review.subject_sha256 = subjectHash;
    expect(inspectT031Contracts(input, trust, now)).toEqual({
      status: "CONTRACT_CHECK_ONLY",
      can_apply: false,
      issues: [],
    });
  });

  it("never treats the export protocol as evidence of DB completeness", () => {
    const { input, trust, now } = setup();
    expect(input.exportProtocol.completeness_attestation).toBe("not-yet-proven");
    expect(input.exportProtocol.operator_access).toBe("requires-owner-decision");
    expect(inspectT031Contracts(input, trust, now).can_apply).toBe(false);
  });

  it("rejects unknown and impersonated target identities", () => {
    const { input, trust, now } = setup();
    trust.allowedTargets = [];
    expect(inspectT031Contracts(input, trust, now).issues).toContain("unknown-target");
    trust.allowedTargets = [{ ...input.envelope.target, storage_origin: "https://other.example" }];
    expect(inspectT031Contracts(input, trust, now).issues).toContain("unknown-target");
  });

  it("denies known production project and missing production denylist", () => {
    const { input, trust, now } = setup();
    trust.productionProjectRefs = [input.envelope.target.project_ref];
    expect(inspectT031Contracts(input, trust, now).issues).toContain(
      "production-target-or-denylist-unverified",
    );
    trust.productionProjectRefs = [];
    expect(inspectT031Contracts(input, trust, now).status).toBe("BLOCKED");
  });

  it("rejects a production environment regardless of matching target", () => {
    const { input, trust, now } = setup();
    const forged = {
      ...input.envelope,
      target: { ...input.envelope.target, environment: "production" },
    };
    expect(inspectT031Contracts({ ...input, envelope: forged }, trust, now)).toMatchObject({
      status: "BLOCKED",
      can_apply: false,
    });
  });

  it("denies non-loopback HTTP endpoints even when allowlisted", () => {
    const { input, trust, now } = setup();
    input.envelope.target.storage_origin = "http://public.example";
    trust.allowedTargets = [input.envelope.target];
    expect(inspectT031Contracts(input, trust, now).issues).toContain("invalid-envelope");
  });

  it("rejects altered batch, media manifest, project and migration fingerprint", () => {
    const { input, trust, now } = setup();
    input.batch.records.matches[0].status = "postponed";
    expect(inspectT031Contracts(input, trust, now).issues).toContain("envelope-hash-mismatch");
    const other = setup();
    other.input.mediaManifest.synthetic_files.push("changed");
    expect(inspectT031Contracts(other.input, other.trust, other.now).issues).toContain(
      "envelope-hash-mismatch",
    );
    const third = setup();
    third.input.exportProtocol.migration_fingerprint = "f".repeat(64);
    expect(inspectT031Contracts(third.input, third.trust, third.now).issues).toContain(
      "envelope-hash-mismatch",
    );
  });

  it("rejects a forged clean report for a batch the T030 planner blocks", () => {
    const { input, trust, now } = setup();
    input.batch.records.matches[0].home_score = 2;
    expect(planContentIntake(input.batch, input.snapshot, now).status).toBe("BLOCKED");

    // Simulate a forged clean report with refreshed hashes and matching
    // independent planning receipt. Its T030 result has NOT been recomputed.
    input.offlineReport.batch_sha256 = digest(input.batch);
    rebindSyntheticReceipt(input, trust);
    const result = inspectT031Contracts(input, trust, now);
    expect(result.issues).toContain("offline-report-planner-mismatch");
    expect(result).toMatchObject({ status: "BLOCKED", can_apply: false });
  });

  it("stops at unresolved changes requiring a real T030 source review", () => {
    const { input, trust, now } = setup();
    input.snapshot.records.matches = structuredClone(input.batch.records.matches);
    input.batch.records.matches[0].kickoff_at = "2026-10-12T14:00:00.000Z";
    input.exportProtocol.table_counts.matches = 1;
    input.exportProtocol.projection_sha256.matches = digest(input.snapshot.records.matches);
    input.exportProtocol.snapshot_sha256 = digest(input.snapshot);
    input.offlineReport = planContentIntake(input.batch, input.snapshot, now);
    expect(input.offlineReport.issues).toEqual([]);
    expect(input.offlineReport.reviews.length).toBeGreaterThan(0);
    rebindSyntheticReceipt(input, trust);
    const result = inspectT031Contracts(input, trust, now);
    expect(result.issues).toContain("offline-report-pending-reviews");
    expect(result.can_apply).toBe(false);
  });

  it("requires complete, exact counts and hashes of all 14 projections", () => {
    const { input, trust, now } = setup();
    expect(projectionNames).toHaveLength(14);
    input.exportProtocol.table_counts.competition_team_entries = 0;
    expect(inspectT031Contracts(input, trust, now).issues).toContain(
      "projection-mismatch:competition_team_entries",
    );
    const other = setup();
    delete (
      other.input.exportProtocol.projection_sha256 as Partial<ExportProtocol["projection_sha256"]>
    ).venues;
    expect(inspectT031Contracts(other.input, other.trust, other.now).issues).toContain(
      "invalid-export-protocol",
    );
  });

  it("rejects a changed approval, missing independent receipt and revoked review", () => {
    const { input, trust, now } = setup();
    input.envelope.source_git_sha = "e".repeat(40);
    expect(inspectT031Contracts(input, trust, now).issues).toContain("missing-or-changed-review");
    const without = setup();
    without.trust.review = null;
    expect(inspectT031Contracts(without.input, without.trust, without.now).status).toBe("BLOCKED");
    const revoked = setup();
    if (revoked.trust.review) revoked.trust.review.state = "revoked";
    expect(inspectT031Contracts(revoked.input, revoked.trust, revoked.now).status).toBe("BLOCKED");
  });

  it("blocks stale snapshots and expired approvals", () => {
    const { input, trust, now } = setup();
    expect(
      inspectT031Contracts(input, trust, new Date(now.getTime() + 86_400_001)).issues,
    ).toContain("invalid-or-stale-times");
  });

  it("rejects a report that purports to authorize apply", () => {
    const { input, trust, now } = setup();
    const forged = { ...input.offlineReport, can_apply: true };
    expect(inspectT031Contracts({ ...input, offlineReport: forged }, trust, now).issues).toContain(
      "invalid-offline-report",
    );
  });

  it("rejects unknown fields and does not echo secret-like values", () => {
    const { input, trust, now } = setup();
    const forged = { ...input.envelope, service_role_key: "NEVER_PRINT_THIS_SECRET" };
    const result = inspectT031Contracts({ ...input, envelope: forged }, trust, now);
    expect(result.issues).toContain("invalid-envelope");
    expect(JSON.stringify(result)).not.toContain("NEVER_PRINT_THIS_SECRET");
  });
});
