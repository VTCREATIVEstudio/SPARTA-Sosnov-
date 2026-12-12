export function requireLocalSupabaseTestTarget(
  url: string | undefined,
  publishableKey: string | undefined,
): boolean {
  if (url === undefined && publishableKey === undefined) return false;

  if (!url || !publishableKey) {
    throw new Error("Supabase integration configuration requires both a URL and publishable key.");
  }

  let target: URL;
  try {
    target = new URL(url);
  } catch {
    throw new Error("Supabase integration tests require local Supabase on 127.0.0.1:54321.");
  }

  if (
    target.protocol !== "http:" ||
    target.hostname !== "127.0.0.1" ||
    target.port !== "54321" ||
    target.username !== "" ||
    target.password !== "" ||
    target.pathname !== "/" ||
    target.search !== "" ||
    target.hash !== ""
  ) {
    throw new Error("Supabase integration tests require local Supabase on 127.0.0.1:54321.");
  }

  return true;
}
