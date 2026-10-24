import { afterEach, describe, expect, it, vi } from "vitest";

import {
  getPublicSupabaseEnvironment,
  getServerSupabaseEnvironment,
  getSiteUrl,
  hasPublicSupabaseEnvironment,
} from "@/lib/env";
import {
  getSupabaseApiKeyKind,
  isPublicSupabaseApiKey,
  isSafeSupabaseApiOrigin,
  isServerSupabaseApiKey,
} from "@/lib/supabase/environment-validation.mts";

const publishable = "sb_publishable_test_fixture";
const secret = ["sb", "secret", "synthetic".repeat(4)].join("_");
const legacyKey = (role: string, issuer = "supabase", algorithm = "HS256") =>
  [
    Buffer.from(JSON.stringify({ alg: algorithm, typ: "JWT" })).toString("base64url"),
    Buffer.from(JSON.stringify({ iss: issuer, role })).toString("base64url"),
    "synthetic-signature",
  ].join(".");

afterEach(() => {
  vi.unstubAllEnvs();
  vi.resetModules();
});

describe("Supabase credential configuration boundary", () => {
  it.each([publishable, legacyKey("anon"), legacyKey("anon", "supabase-demo")])(
    "accepts current and legacy public key shapes without treating them as server keys",
    (key) => {
      expect(isPublicSupabaseApiKey(key)).toBe(true);
      expect(isServerSupabaseApiKey(key)).toBe(false);
    },
  );

  it.each([secret, legacyKey("service_role")])(
    "rejects elevated keys in the public runtime configuration",
    (key) => {
      vi.stubEnv("NEXT_PUBLIC_SUPABASE_URL", "https://project.supabase.co");
      vi.stubEnv("NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY", key);

      expect(isPublicSupabaseApiKey(key)).toBe(false);
      expect(hasPublicSupabaseEnvironment()).toBe(false);
      expect(() => getPublicSupabaseEnvironment()).toThrow("veřejná konfigurace");
      expect(isServerSupabaseApiKey(key)).toBe(true);
    },
  );

  it.each([
    "",
    "unknown-key",
    "sb_publishable_",
    legacyKey("authenticated"),
    legacyKey("anon", "another-issuer"),
    legacyKey("anon", "supabase", "none"),
    "a.b.c",
    "x".repeat(4097),
  ])("rejects malformed or user-session credentials", (key) => {
    expect(getSupabaseApiKeyKind(key)).toBeNull();
  });

  it("does not accept a public key as the privileged server credential", () => {
    vi.stubEnv("SUPABASE_SECRET_KEY", publishable);
    expect(() => getServerSupabaseEnvironment()).toThrow("serverová konfigurace");
    vi.stubEnv("SUPABASE_SECRET_KEY", secret);
    expect(getServerSupabaseEnvironment()).toEqual({ SUPABASE_SECRET_KEY: secret });
  });

  it.each([secret, legacyKey("service_role"), legacyKey("authenticated")])(
    "stops Next configuration before bundling even without a public API URL",
    async (key) => {
      vi.stubEnv("NEXT_PUBLIC_SUPABASE_URL", "");
      vi.stubEnv("NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY", key);

      const error = await import("@/next.config").catch((cause: unknown) => cause);
      expect(error).toBeInstanceOf(Error);
      expect((error as Error).message).toContain("Build zastaven");
      expect((error as Error).message).not.toContain(key);
    },
  );
});

describe("Supabase and production origin boundary", () => {
  it("accepts HTTPS and local HTTP, but not production loopback HTTP", () => {
    expect(isSafeSupabaseApiOrigin("https://project.supabase.co/")).toBe(true);
    expect(isSafeSupabaseApiOrigin("http://127.0.0.1:54321")).toBe(true);
    expect(isSafeSupabaseApiOrigin("http://[::1]:54321")).toBe(true);
    expect(isSafeSupabaseApiOrigin("http://127.0.0.1:54321", false)).toBe(false);
  });

  it.each([
    "http://project.supabase.co",
    "https://project.supabase.co/rest/v1",
    "https://project.supabase.co?token=synthetic",
    "https://project.supabase.co#fragment",
    "https://user:password@project.supabase.co",
    " https://project.supabase.co",
  ])("rejects ambiguous or unsafe API origins", (origin) => {
    expect(isSafeSupabaseApiOrigin(origin)).toBe(false);
  });

  it("requires HTTPS for the production canonical origin", () => {
    vi.stubEnv("VERCEL_ENV", "production");
    vi.stubEnv("SITE_URL", "http://production.example");
    expect(() => getSiteUrl()).toThrow("HTTPS");
    vi.stubEnv("SITE_URL", "https://production.example");
    expect(getSiteUrl().origin).toBe("https://production.example");
  });
});
