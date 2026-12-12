import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { requireLocalSupabaseTestTarget } from "@/tests/helpers/supabase-test-target";

describe("Supabase contract-test target guard", () => {
  beforeEach(() => {
    vi.stubEnv("SPARTA_TEST_TARGET", "");
  });

  afterEach(() => {
    vi.unstubAllEnvs();
  });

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
    "http://127.0.0.1:59121",
    "http://127.0.0.1.evil.example:54321",
    "http://user:password@127.0.0.1:54321",
    "http://127.0.0.1:54321/proxy",
    "http://127.0.0.1:54321/?target=production",
  ])("rejects unsafe target %s", (url) => {
    expect(() => requireLocalSupabaseTestTarget(url, "sb_publishable_local-test-key")).toThrow(
      "integration tests require the approved local target",
    );
  });

  it("rejects partial environment configuration", () => {
    expect(() => requireLocalSupabaseTestTarget("http://127.0.0.1:54321", undefined)).toThrow(
      "requires both a URL and publishable key",
    );
  });

  it("allows the dedicated FD-01 local stack only with its explicit marker", () => {
    vi.stubEnv("SPARTA_TEST_TARGET", "fd01-local");
    expect(
      requireLocalSupabaseTestTarget("http://127.0.0.1:59121", "sb_publishable_local-test-key"),
    ).toBe(true);
  });

  it("still rejects hosted and mismatched targets with the FD-01 marker", () => {
    vi.stubEnv("SPARTA_TEST_TARGET", "fd01-local");
    expect(() =>
      requireLocalSupabaseTestTarget(
        "https://production-project.supabase.co",
        "sb_publishable_local-test-key",
      ),
    ).toThrow("integration tests require the approved local target");
    expect(() =>
      requireLocalSupabaseTestTarget("http://127.0.0.1:54321", "sb_publishable_local-test-key"),
    ).toThrow("integration tests require the approved local target");
  });
});
