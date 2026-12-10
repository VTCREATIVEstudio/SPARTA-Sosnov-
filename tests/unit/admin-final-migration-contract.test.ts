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

    expect(adminFinalMigrationName).toBeDefined();
    expect(goal01MigrationName).toBeDefined();
    const version = adminFinalMigrationName!.slice(0, 14);
    const workflow = readFileSync(".github/workflows/ci.yml", "utf8");
    const recovery = readFileSync("scripts/t031-recovery-synthetic.mjs", "utf8");

    expect(workflow).toContain(`supabase/migrations/${adminFinalMigrationName}`);
    expect(workflow).toContain(`supabase/migrations/${goal01MigrationName}`);
    const postCandidateMigrations = recovery.match(
      /const POST_CANDIDATE_MIGRATIONS = \[([\s\S]*?)\];/,
    )?.[1];
    expect(postCandidateMigrations).toContain(`\"${adminFinalMigrationName}\"`);
    expect(postCandidateMigrations).toContain(`\"${goal01MigrationName}\"`);
    expect(postCandidateMigrations!.indexOf(adminFinalMigrationName!)).toBeLessThan(
      postCandidateMigrations!.indexOf(goal01MigrationName!),
    );
    expect(recovery).toContain(`migration.version === \"${version}\"`);
    expect(recovery).toContain(`migration history is missing ${version}`);
  });
});
