import { afterEach, beforeEach, describe, expect, it } from "vitest";

import { getSiteUrl, hasPublicSupabaseEnvironment } from "@/lib/env";

const originalEnvironment = { ...process.env };

beforeEach(() => {
  delete process.env.VERCEL_ENV;
  delete process.env.VERCEL_BRANCH_URL;
  delete process.env.VERCEL_URL;
});

afterEach(() => {
  process.env = { ...originalEnvironment };
});

describe("veřejná environment konfigurace", () => {
  it("normalizuje validní SITE_URL na origin", () => {
    process.env.SITE_URL = "https://www.sparta-sosnova.cz/cesta?preview=1";

    expect(getSiteUrl().toString()).toBe("https://www.sparta-sosnova.cz/");
  });

  it("odmítne protokol mimo HTTP(S)", () => {
    process.env.SITE_URL = "ftp://example.com";

    expect(() => getSiteUrl()).toThrow("SITE_URL");
  });

  it("použije v Preview URL větve místo produkční SITE_URL", () => {
    process.env.VERCEL_ENV = "preview";
    process.env.SITE_URL = "https://production.example";
    process.env.VERCEL_BRANCH_URL = "sparta-git-fix.vercel.app";
    process.env.VERCEL_URL = "sparta-unique.vercel.app";

    expect(getSiteUrl().origin).toBe("https://sparta-git-fix.vercel.app");
  });

  it("použije v Preview deployment URL, pokud URL větve chybí", () => {
    process.env.VERCEL_ENV = "preview";
    process.env.VERCEL_URL = "sparta-unique.vercel.app";
    delete process.env.SITE_URL;

    expect(getSiteUrl().origin).toBe("https://sparta-unique.vercel.app");
  });

  it.each([
    undefined,
    "https://sparta.vercel.app",
    "user:password@sparta.vercel.app",
    "sparta.vercel.app/path",
    "sparta.vercel.app?token=value",
    "sparta.vercel.app#fragment",
    "sparta.vercel.app:443",
  ])("odmítne v Preview chybějící nebo neplatný hostname: %s", (hostname) => {
    process.env.VERCEL_ENV = "preview";
    process.env.SITE_URL = "https://production.example";
    if (hostname !== undefined) process.env.VERCEL_BRANCH_URL = hostname;

    expect(() => getSiteUrl()).toThrow("Preview");
  });

  it("ponechá produkční SITE_URL i při přítomnosti Vercel hostname", () => {
    process.env.VERCEL_ENV = "production";
    process.env.SITE_URL = "https://production.example";
    process.env.VERCEL_BRANCH_URL = "sparta-git-main.vercel.app";
    process.env.VERCEL_URL = "sparta-unique.vercel.app";

    expect(getSiteUrl().origin).toBe("https://production.example");
  });

  it("ověří úplnou anonymní Supabase konfiguraci bez vrácení hodnot", () => {
    process.env.NEXT_PUBLIC_SUPABASE_URL = "https://example.supabase.co";
    delete process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
    expect(hasPublicSupabaseEnvironment()).toBe(false);

    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY = "sb_publishable_test_fixture";
    expect(hasPublicSupabaseEnvironment()).toBe(true);
  });

  it("odmítne public Supabase URL mimo HTTP(S) nebo s přihlašovacími údaji", () => {
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY = "sb_publishable_test_fixture";
    process.env.NEXT_PUBLIC_SUPABASE_URL = "ftp://example.supabase.co";
    expect(hasPublicSupabaseEnvironment()).toBe(false);

    process.env.NEXT_PUBLIC_SUPABASE_URL = "https://user:password@example.supabase.co";
    expect(hasPublicSupabaseEnvironment()).toBe(false);
  });
});
