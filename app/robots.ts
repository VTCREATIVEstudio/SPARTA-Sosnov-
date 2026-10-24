import type { MetadataRoute } from "next";

import { getSiteUrl, isPreviewDeployment } from "@/lib/env";

export default function robots(): MetadataRoute.Robots {
  if (isPreviewDeployment()) {
    return { rules: { userAgent: "*", disallow: "/" } };
  }

  const siteUrl = getSiteUrl();

  return {
    rules: {
      allow: "/",
      disallow: ["/admin", "/preview", "/foundation"],
      userAgent: "*",
    },
    sitemap: new URL("/sitemap.xml", siteUrl).toString(),
  };
}
