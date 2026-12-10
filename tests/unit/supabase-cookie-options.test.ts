import { describe, expect, it } from "vitest";

import { getSupabaseCookieOptions } from "@/lib/supabase/cookie-options";

describe("Supabase SSR cookie options", () => {
  it("keeps browser-readable, same-site cookies and secures production cookies", () => {
    expect(getSupabaseCookieOptions(true)).toEqual({
      path: "/",
      sameSite: "lax",
      httpOnly: false,
      secure: true,
    });
  });

  it("allows local HTTP development without changing cookie visibility", () => {
    expect(getSupabaseCookieOptions(false)).toEqual({
      path: "/",
      sameSite: "lax",
      httpOnly: false,
      secure: false,
    });
  });
});
