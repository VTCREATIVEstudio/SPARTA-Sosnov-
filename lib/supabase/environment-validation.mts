export type SupabaseApiKeyKind = "publishable" | "secret" | "anon" | "service_role";

// This classifies configuration only. Supabase must still verify the key itself.
export function getSupabaseApiKeyKind(value: string): SupabaseApiKeyKind | null {
  if (value.length > 4096) return null;
  if (/^sb_publishable_[A-Za-z0-9_-]+$/.test(value)) return "publishable";
  if (/^sb_secret_[A-Za-z0-9_-]+$/.test(value)) return "secret";

  const parts = value.split(".");
  if (parts.length !== 3 || parts.some((part) => !/^[A-Za-z0-9_-]+$/.test(part))) return null;

  try {
    const decode = (part: string) => {
      const base64 = part.replace(/-/g, "+").replace(/_/g, "/");
      return JSON.parse(atob(base64.padEnd(Math.ceil(base64.length / 4) * 4, "=")));
    };
    const header = decode(parts[0]);
    const payload = decode(parts[1]);
    if (header?.alg !== "HS256" || !["supabase", "supabase-demo"].includes(payload?.iss)) {
      return null;
    }
    return payload.role === "anon" || payload.role === "service_role" ? payload.role : null;
  } catch {
    return null;
  }
}

export function isPublicSupabaseApiKey(value: string) {
  const kind = getSupabaseApiKeyKind(value);
  return kind === "publishable" || kind === "anon";
}

export function isServerSupabaseApiKey(value: string) {
  const kind = getSupabaseApiKeyKind(value);
  return kind === "secret" || kind === "service_role";
}

export function isSafeSupabaseApiOrigin(value: string, allowLocalHttp = true) {
  try {
    const url = new URL(value);
    const loopback = ["localhost", "127.0.0.1", "[::1]"].includes(url.hostname);
    return (
      value === value.trim() &&
      (url.protocol === "https:" || (allowLocalHttp && loopback && url.protocol === "http:")) &&
      !url.username &&
      !url.password &&
      url.pathname === "/" &&
      !url.search &&
      !url.hash
    );
  } catch {
    return false;
  }
}
