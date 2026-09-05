import type { MetadataRoute } from "next";

import { getSiteUrl } from "@/lib/env";

export default function sitemap(): MetadataRoute.Sitemap {
  return [
    {
      changeFrequency: "daily",
      priority: 1,
      url: new URL("/", getSiteUrl()).toString(),
    },
  ];
}
