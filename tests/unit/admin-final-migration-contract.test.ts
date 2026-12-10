import { readFileSync, readdirSync } from "node:fs";
import { describe, expect, it } from "vitest";

describe("ADMIN FINAL migration version contract", () => {
  it("keeps CI replay and synthetic recovery aligned with the migration filename", () => {
    const migrationName = readdirSync("supabase/migrations").find((name) =>
      name.endsWith("_admin_final_atomic_audit_and_hard_delete.sql"),
    );

    expect(migrationName).toBeDefined();
    const version = migrationName!.slice(0, 14);
    const workflow = readFileSync(".github/workflows/ci.yml", "utf8");
    const recovery = readFileSync("scripts/t031-recovery-synthetic.mjs", "utf8");

    expect(workflow).toContain(`supabase/migrations/${migrationName}`);
    expect(recovery).toContain(`POST_CANDIDATE_MIGRATIONS = [\"${migrationName}\"]`);
    expect(recovery).toContain(`migration.version === \"${version}\"`);
    expect(recovery).toContain(`migration history is missing ${version}`);
  });
});
