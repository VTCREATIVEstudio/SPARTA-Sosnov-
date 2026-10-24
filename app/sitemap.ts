import type { MetadataRoute } from "next";

import { getSiteUrl, isPreviewDeployment } from "@/lib/env";
import { getClubAbout, getClubSettings } from "@/features/club/club-cache";
import { hasReadableClubText } from "@/features/club/club-presentation";
import { getPublicTeamsState } from "@/features/teams/teams-cache";
import { getPublicPlayersState } from "@/features/players/players-cache";
import { getCachedPublicMatchOverview } from "@/features/matches/matches-cache";
import { hasPublicMatchContent } from "@/features/matches/matches-seo";
import { getPublicStandingsSitemapSlug } from "@/features/standings/standings-cache";
import { getPublicNewsSitemapEntries } from "@/features/articles/articles-cache";
import { getPublicGallerySitemapEntries } from "@/features/galleries/galleries-cache";
import { getPublicPartnersState } from "@/features/partners/partners-cache";

export const revalidate = 300;

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  if (isPreviewDeployment()) return [];

  const [settings, teams, players, matches, standingsSlug, articles, galleries, partners] =
    await Promise.all([
      getClubSettings(),
      getPublicTeamsState(),
      getPublicPlayersState(),
      getCachedPublicMatchOverview(),
      getPublicStandingsSitemapSlug(),
      getPublicNewsSitemapEntries(),
      getPublicGallerySitemapEntries(),
      getPublicPartnersState(),
    ]);
  const hasSettings = settings.status === "ready";
  const about = hasSettings ? null : await getClubAbout();
  const hasAbout = about?.status === "ready" && hasReadableClubText(about.data);
  return [
    {
      changeFrequency: "daily",
      priority: 1,
      url: new URL("/", getSiteUrl()).toString(),
    },
    ...(hasPublicMatchContent(matches)
      ? [
          {
            changeFrequency: "daily" as const,
            priority: 0.8,
            url: new URL("/zapasy", getSiteUrl()).toString(),
          },
        ]
      : []),
    ...(standingsSlug
      ? [
          {
            changeFrequency: "weekly" as const,
            priority: 0.7,
            url: new URL(
              `/tabulka?soutez=${encodeURIComponent(standingsSlug)}`,
              getSiteUrl(),
            ).toString(),
          },
        ]
      : []),
    ...(articles.length
      ? [
          {
            changeFrequency: "daily" as const,
            priority: 0.8,
            url: new URL("/novinky", getSiteUrl()).toString(),
          },
          ...articles.map((article) => ({
            changeFrequency: "weekly" as const,
            lastModified: article.publishedAt,
            priority: 0.7,
            url: new URL(`/novinky/${encodeURIComponent(article.slug)}`, getSiteUrl()).toString(),
          })),
        ]
      : []),
    ...(galleries.length
      ? [
          {
            changeFrequency: "weekly" as const,
            priority: 0.7,
            url: new URL("/galerie", getSiteUrl()).toString(),
          },
          ...galleries.map((gallery) => ({
            changeFrequency: "weekly" as const,
            lastModified: gallery.publishedAt,
            priority: 0.6,
            url: new URL(`/galerie/${encodeURIComponent(gallery.slug)}`, getSiteUrl()).toString(),
          })),
        ]
      : []),
    ...(partners.status === "ready"
      ? [
          {
            changeFrequency: "monthly" as const,
            priority: 0.7,
            url: new URL("/partneri", getSiteUrl()).toString(),
          },
        ]
      : []),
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
    ...(teams.status === "ready" && teams.data.length
      ? [
          {
            changeFrequency: "weekly" as const,
            priority: 0.8,
            url: new URL("/tymy", getSiteUrl()).toString(),
          },
          ...teams.data.map((team) => ({
            changeFrequency: "weekly" as const,
            priority: 0.7,
            url: new URL(`/tymy/${encodeURIComponent(team.slug)}`, getSiteUrl()).toString(),
          })),
        ]
      : []),
    ...(players.status === "ready" && players.data.length
      ? [
          {
            changeFrequency: "weekly" as const,
            priority: 0.8,
            url: new URL("/hraci", getSiteUrl()).toString(),
          },
          ...players.data.map((player) => ({
            changeFrequency: "weekly" as const,
            priority: 0.7,
            url: new URL(`/hraci/${encodeURIComponent(player.slug)}`, getSiteUrl()).toString(),
          })),
        ]
      : []),
  ];
}
