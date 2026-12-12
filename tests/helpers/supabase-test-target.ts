export function requireLocalSupabaseTestTarget(
  url: string | undefined,
  publishableKey: string | undefined,
): boolean {
  if (url === undefined && publishableKey === undefined) return false;

  if (!url || !publishableKey) {
    throw new Error("Supabase integration configuration requires both a URL and publishable key.");
  }

  const expectedTarget =
    process.env.SPARTA_TEST_TARGET === "fd01-local"
      ? "http://127.0.0.1:59121"
      : "http://127.0.0.1:54321";

  let target: URL;
  try {
    target = new URL(url);
  } catch {
    throw new Error(
      `Supabase integration tests require the approved local target ${expectedTarget}.`,
    );
  }

  if (
    target.protocol !== "http:" ||
    url !== expectedTarget ||
    target.hostname !== "127.0.0.1" ||
    target.port !== (process.env.SPARTA_TEST_TARGET === "fd01-local" ? "59121" : "54321") ||
    target.username !== "" ||
    target.password !== "" ||
    target.pathname !== "/" ||
    target.search !== "" ||
    target.hash !== ""
  ) {
    throw new Error(
      `Supabase integration tests require the approved local target ${expectedTarget}.`,
    );
  }

  return true;
}
