import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  createClient: vi.fn(),
  getPublicEnvironment: vi.fn(),
}));

vi.mock("@supabase/supabase-js", () => ({ createClient: mocks.createClient }));
vi.mock("@/lib/env", () => ({
  getPublicSupabaseEnvironment: mocks.getPublicEnvironment,
}));

import { createSupabasePublicClient } from "@/lib/supabase/public";

describe("anonymní public Supabase klient", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.getPublicEnvironment.mockReturnValue({
      NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: "sb_publishable_test_fixture",
      NEXT_PUBLIC_SUPABASE_URL: "https://example.supabase.co",
    });
    mocks.createClient.mockReturnValue({ kind: "public-client" });
  });

  it("použije pouze public URL a publishable key bez session persistence", () => {
    expect(createSupabasePublicClient()).toEqual({ kind: "public-client" });
    expect(mocks.createClient).toHaveBeenCalledWith(
      "https://example.supabase.co",
      "sb_publishable_test_fixture",
      {
        auth: {
          autoRefreshToken: false,
          detectSessionInUrl: false,
          persistSession: false,
        },
      },
    );
  });
});
