import { readFileSync, readdirSync } from "node:fs";
import { describe, expect, it } from "vitest";

describe("ADMIN FINAL migration version contract", () => {
  it("keeps CI replay and synthetic recovery migration order aligned", () => {
    const adminFinalMigrationName = readdirSync("supabase/migrations").find((name) =>
      name.endsWith("_admin_final_atomic_audit_and_hard_delete.sql"),
    );
    const goal01MigrationName = readdirSync("supabase/migrations").find((name) =>
      name.endsWith("_goal01_restrict_service_role_admin_rpc.sql"),
    );
    const partnerTierMigrationName = readdirSync("supabase/migrations").find((name) =>
      name.endsWith("_goal01_active_partner_tier_media.sql"),
    );

    expect(adminFinalMigrationName).toBeDefined();
    expect(goal01MigrationName).toBeDefined();
    expect(partnerTierMigrationName).toBeDefined();
    const workflow = readFileSync(".github/workflows/ci.yml", "utf8");
    const recovery = readFileSync("scripts/t031-recovery-synthetic.mjs", "utf8");

    expect(workflow).toContain(`supabase/migrations/${adminFinalMigrationName}`);
    expect(workflow).toContain(`supabase/migrations/${goal01MigrationName}`);
    expect(workflow).toContain(`supabase/migrations/${partnerTierMigrationName}`);
    expect(workflow).toContain('test "$candidate_count" = "20"');
    expect(workflow).toContain("candidate-20.json");
    const postCandidateMigrations = recovery.match(
      /const POST_CANDIDATE_MIGRATIONS = \[([\s\S]*?)\];/,
    )?.[1];
    expect(postCandidateMigrations).toContain(`\"${adminFinalMigrationName}\"`);
    expect(postCandidateMigrations).toContain(`\"${goal01MigrationName}\"`);
    expect(postCandidateMigrations).toContain(`\"${partnerTierMigrationName}\"`);
    expect(postCandidateMigrations!.indexOf(adminFinalMigrationName!)).toBeLessThan(
      postCandidateMigrations!.indexOf(goal01MigrationName!),
    );
    expect(postCandidateMigrations!.indexOf(goal01MigrationName!)).toBeLessThan(
      postCandidateMigrations!.indexOf(partnerTierMigrationName!),
    );
    expect(recovery).toContain("for (const migrationName of POST_CANDIDATE_MIGRATIONS)");
    expect(recovery).toContain('"post-candidate migration history is missing " + version');
  });
});
