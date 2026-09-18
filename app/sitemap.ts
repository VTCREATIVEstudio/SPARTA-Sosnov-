import type { MetadataRoute } from "next";

import { getSiteUrl } from "@/lib/env";
import { getClubAbout, getClubSettings } from "@/features/club/club-cache";
import { hasReadableClubText } from "@/features/club/club-presentation";

export const revalidate = 300;

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const settings = await getClubSettings();
  const hasSettings = settings.status === "ready";
  const about = hasSettings ? null : await getClubAbout();
  const hasAbout = about?.status === "ready" && hasReadableClubText(about.data);
  return [
    {
      changeFrequency: "daily",
      priority: 1,
      url: new URL("/", getSiteUrl()).toString(),
    },
    ...(hasSettings || hasAbout
      ? [
          {
            changeFrequency: "monthly" as const,
            priority: 0.7,
            url: new URL("/klub", getSiteUrl()).toString(),
          },
        ]
      : []),
    ...(hasSettings
      ? [
          {
            changeFrequency: "monthly" as const,
            priority: 0.7,
            url: new URL("/kontakt", getSiteUrl()).toString(),
          },
        ]
      : []),
  ];
}
