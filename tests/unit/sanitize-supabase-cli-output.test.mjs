import { describe, expect, it } from "vitest";
import { sanitizeSupabaseCliOutput } from "../../scripts/sanitize-supabase-cli-output.mjs";

describe("sanitizeSupabaseCliOutput", () => {
  it("redacts current Supabase secret and publishable keys", () => {
    const secretKey = ["sb", "secret", "test-local-secret-123456"].join("_");
    const publishableKey = ["sb", "publishable", "test-local-publishable-123456"].join("_");
    const output = `Secret key: ${secretKey}\n` + `Publishable key: ${publishableKey}\n`;

    const sanitized = sanitizeSupabaseCliOutput(output);

    expect(sanitized).toContain("[REDACTED SUPABASE SECRET KEY]");
    expect(sanitized).toContain("[REDACTED SUPABASE PUBLISHABLE KEY]");
    expect(sanitized).not.toContain(secretKey);
    expect(sanitized).not.toContain(publishableKey);
  });

  it("redacts legacy JWTs and credentials in database URLs", () => {
    const legacyJwt = [
      Buffer.from('{"alg":"HS256"}').toString("base64url"),
      Buffer.from('{"sub":"local"}').toString("base64url"),
      "signatureValue123456",
    ].join(".");
    const output =
      `service_role key: ${legacyJwt}\n` +
      "DB URL: postgresql://postgres:local-password@127.0.0.1:54322/postgres\n";

    const sanitized = sanitizeSupabaseCliOutput(output);

    expect(sanitized).toContain("[REDACTED JWT]");
    expect(sanitized).toContain("postgresql://postgres:[REDACTED]@127.0.0.1");
    expect(sanitized).not.toContain(legacyJwt);
    expect(sanitized).not.toContain("local-password");
  });

  it("redacts labeled credentials in startup errors while keeping safe diagnostics", () => {
    const output =
      "failed to start: SUPABASE_DB_PASSWORD=local-test-password\n" +
      "container readiness timed out after 30 seconds\n";

    const sanitized = sanitizeSupabaseCliOutput(output);

    expect(sanitized).toContain("container readiness timed out after 30 seconds");
    expect(sanitized).toContain("SUPABASE_DB_PASSWORD=[REDACTED]");
    expect(sanitized).not.toContain("local-test-password");
  });

  it("leaves ordinary diagnostics unchanged", () => {
    const output = "Started local development setup.\nAPI URL: http://127.0.0.1:54321\n";

    expect(sanitizeSupabaseCliOutput(output)).toBe(output);
  });
});
