export function getSupabaseCookieOptions(
  isProduction = process.env.NODE_ENV === "production",
  httpOnly = true,
) {
  return {
    path: "/",
    sameSite: "lax" as const,
    httpOnly,
    secure: isProduction,
  };
}
