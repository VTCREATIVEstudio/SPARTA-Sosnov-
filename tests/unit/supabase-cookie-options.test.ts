import { describe, expect, it } from "vitest";

import { getSupabaseCookieOptions } from "@/lib/supabase/cookie-options";

describe("Supabase SSR cookie options", () => {
  it("uses HttpOnly, same-site cookies and secures production sessions", () => {
    expect(getSupabaseCookieOptions(true)).toEqual({
      path: "/",
      sameSite: "lax",
      httpOnly: true,
      secure: true,
    });
  });

  it("keeps development sessions HttpOnly while allowing local HTTP", () => {
    expect(getSupabaseCookieOptions(false)).toEqual({
      path: "/",
      sameSite: "lax",
      httpOnly: true,
      secure: false,
    });
  });

  it("allows readable cookies only for the explicit browser-session client", () => {
    expect(getSupabaseCookieOptions(true, false)).toEqual({
      path: "/",
      sameSite: "lax",
      httpOnly: false,
      secure: true,
    });
  });
});
