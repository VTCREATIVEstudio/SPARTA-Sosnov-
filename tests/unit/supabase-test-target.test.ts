import { describe, expect, it } from "vitest";

import { requireLocalSupabaseTestTarget } from "@/tests/helpers/supabase-test-target";

describe("Supabase contract-test target guard", () => {
  it("skips when no remote-test environment is configured", () => {
    expect(requireLocalSupabaseTestTarget(undefined, undefined)).toBe(false);
  });

  it("allows the local Supabase API target", () => {
    expect(
      requireLocalSupabaseTestTarget("http://127.0.0.1:54321", "sb_publishable_local-test-key"),
    ).toBe(true);
  });

  it.each([
    "https://production-project.supabase.co",
    "http://127.0.0.1:54322",
    "http://127.0.0.1.evil.example:54321",
    "http://user:password@127.0.0.1:54321",
    "http://127.0.0.1:54321/proxy",
    "http://127.0.0.1:54321/?target=production",
  ])("rejects unsafe target %s", (url) => {
    expect(() => requireLocalSupabaseTestTarget(url, "sb_publishable_local-test-key")).toThrow(
      "integration tests require local Supabase",
    );
  });

  it("rejects partial environment configuration", () => {
    expect(() => requireLocalSupabaseTestTarget("http://127.0.0.1:54321", undefined)).toThrow(
      "requires both a URL and publishable key",
    );
  });
});
