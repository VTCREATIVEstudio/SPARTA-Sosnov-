import { afterEach, describe, expect, it, vi } from "vitest";

import robots from "@/app/robots";
import nextConfig from "@/next.config";

afterEach(() => vi.unstubAllEnvs());

describe("hranice publikace Preview", () => {
  it("zakáže crawling Preview bez odkazu na produkční sitemap", () => {
    vi.stubEnv("VERCEL_ENV", "preview");

    expect(robots()).toEqual({ rules: { userAgent: "*", disallow: "/" } });
  });

  it("zakáže indexaci všech Preview odpovědí i při indexable route metadata", async () => {
    vi.stubEnv("VERCEL_ENV", "preview");

    expect(await nextConfig.headers?.()).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          source: "/:path*",
          headers: expect.arrayContaining([
            { key: "X-Robots-Tag", value: "noindex, nofollow" },
            { key: "X-Content-Type-Options", value: "nosniff" },
          ]),
        }),
      ]),
    );
  });

  it("zachová produkční robots a nepřidá produkci Preview zákaz indexace", async () => {
    vi.stubEnv("VERCEL_ENV", "production");
    vi.stubEnv("SITE_URL", "https://production.example");

    expect(robots()).toMatchObject({
      rules: { allow: "/", userAgent: "*" },
      sitemap: "https://production.example/sitemap.xml",
    });
    const headers = (await nextConfig.headers?.())?.flatMap((entry) => entry.headers);
    expect(headers).not.toEqual(
      expect.arrayContaining([expect.objectContaining({ key: "X-Robots-Tag" })]),
    );
  });
});
