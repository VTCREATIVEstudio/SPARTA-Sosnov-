export function isSameOriginRequest(request: Request) {
  const originHeader = request.headers.get("origin");
  const hostHeader = request.headers.get("host");
  if (!originHeader || !hostHeader) return false;

  let origin: URL;
  let requestUrl: URL;
  try {
    origin = new URL(originHeader);
    requestUrl = new URL(request.url);
  } catch {
    return false;
  }

  if (
    origin.origin !== originHeader ||
    !["http:", "https:"].includes(origin.protocol) ||
    /[\s,/\\?#@]/u.test(hostHeader)
  ) {
    return false;
  }

  const forwardedProtocol = request.headers.get("x-forwarded-proto")?.split(",", 1)[0]?.trim();
  const protocol = forwardedProtocol ? `${forwardedProtocol.toLowerCase()}:` : requestUrl.protocol;
  if (protocol !== "http:" && protocol !== "https:") return false;

  let requestOrigin: URL;
  try {
    requestOrigin = new URL(`${protocol}//${hostHeader}`);
  } catch {
    return false;
  }

  if (
    requestOrigin.username ||
    requestOrigin.password ||
    requestOrigin.pathname !== "/" ||
    requestOrigin.search ||
    requestOrigin.hash ||
    origin.origin !== requestOrigin.origin
  ) {
    return false;
  }

  const fetchSite = request.headers.get("sec-fetch-site");
  return fetchSite === null || fetchSite === "same-origin";
}
