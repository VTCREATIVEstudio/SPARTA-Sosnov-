import { describe, expect, it } from "vitest";

import { isSameOriginRequest } from "@/features/admin/is-same-origin-request";

function createRequest(headers: Record<string, string> = {}) {
  return new Request("http://next-internal:3000/api/admin/media/upload", {
    method: "POST",
    headers: {
      host: "127.0.0.1:3000",
      origin: "http://127.0.0.1:3000",
      "sec-fetch-site": "same-origin",
      ...headers,
    },
  });
}

describe("isSameOriginRequest", () => {
  it("matches the incoming Host when Next's request URL uses an internal host", () => {
    expect(isSameOriginRequest(createRequest())).toBe(true);
  });

  it("uses the forwarded protocol for an HTTPS request behind a proxy", () => {
    expect(
      isSameOriginRequest(
        createRequest({
          host: "admin.example.test",
          origin: "https://admin.example.test",
          "x-forwarded-proto": "https",
        }),
      ),
    ).toBe(true);
  });

  const unsafeRequests: Array<{ name: string; headers: Record<string, string> }> = [
    { name: "cross-origin Origin", headers: { origin: "https://attacker.example" } },
    { name: "null Origin", headers: { origin: "null" } },
    { name: "Origin with a path", headers: { origin: "http://127.0.0.1:3000/extra" } },
    { name: "missing Origin", headers: { origin: "" } },
    { name: "mismatching Host", headers: { host: "attacker.example" } },
    { name: "same-site Fetch Metadata", headers: { "sec-fetch-site": "same-site" } },
    { name: "cross-site Fetch Metadata", headers: { "sec-fetch-site": "cross-site" } },
    { name: "unsupported forwarded protocol", headers: { "x-forwarded-proto": "javascript" } },
  ];

  it.each(unsafeRequests)("rejects $name", ({ headers }) => {
    expect(isSameOriginRequest(createRequest(headers))).toBe(false);
  });

  it("fails closed when Origin or Host is missing", () => {
    expect(isSameOriginRequest(createRequest({ origin: "" }))).toBe(false);
    expect(isSameOriginRequest(createRequest({ host: "" }))).toBe(false);
  });
});
