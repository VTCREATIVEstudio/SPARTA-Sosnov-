import { afterEach, describe, expect, it } from "vitest";

import { getSiteUrl, hasPublicSupabaseEnvironment } from "@/lib/env";

const originalEnvironment = { ...process.env };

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

  it("ověří úplnou anonymní Supabase konfiguraci bez vrácení hodnot", () => {
    process.env.NEXT_PUBLIC_SUPABASE_URL = "https://example.supabase.co";
    delete process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
    expect(hasPublicSupabaseEnvironment()).toBe(false);

    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY = "public-key";
    expect(hasPublicSupabaseEnvironment()).toBe(true);
  });

  it("odmítne public Supabase URL mimo HTTP(S) nebo s přihlašovacími údaji", () => {
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY = "public-key";
    process.env.NEXT_PUBLIC_SUPABASE_URL = "ftp://example.supabase.co";
    expect(hasPublicSupabaseEnvironment()).toBe(false);

    process.env.NEXT_PUBLIC_SUPABASE_URL = "https://user:password@example.supabase.co";
    expect(hasPublicSupabaseEnvironment()).toBe(false);
  });
});
