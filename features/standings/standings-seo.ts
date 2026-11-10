import type { Metadata } from "next";

import type { PublicStandingsState, PublicStatisticsState } from "./standings-data";

function openGraph(title: string, description: string, canonical: string, siteUrl: URL) {
  return {
    title,
    description,
    url: canonical,
    type: "website" as const,
    locale: "cs_CZ",
    siteName: "SPARTA Sosnová",
    images: [
      {
        alt: "SPARTA Sosnová",
        height: 630,
        width: 1200,
        url: new URL("/social/opengraph-image.jpg", siteUrl).toString(),
      },
    ],
  };
}

export function createStandingsMetadata(state: PublicStandingsState, siteUrl: URL): Metadata {
  const ready = state.status === "ready";
  const canonical = ready
    ? new URL(
        `/tabulka?soutez=${encodeURIComponent(state.data.competitionSlug)}`,
        siteUrl,
      ).toString()
    : new URL("/tabulka", siteUrl).toString();
  const title = ready
    ? `Tabulka ${state.data.competitionName} | SPARTA Sosnová`
    : "Tabulka | SPARTA Sosnová";
  const description = ready
    ? `Ověřená tabulka soutěže ${state.data.competitionName} pro sezonu ${state.data.seasonName}.`
    : "Oficiální soutěžní tabulka fotbalového klubu SPARTA Sosnová.";
  return {
    title: { absolute: title },
    description,
    alternates: { canonical },
    robots: { index: false, follow: true },
    openGraph: openGraph(title, description, canonical, siteUrl),
  };
}

export function createStatisticsMetadata(state: PublicStatisticsState, siteUrl: URL): Metadata {
  const title = "Statistiky | SPARTA Sosnová";
  const description = "Ověřené fotbalové statistiky klubu SPARTA Sosnová.";
  const canonical = new URL("/statistiky", siteUrl).toString();
  return {
    title: { absolute: title },
    description,
    alternates: { canonical },
    robots: { index: false, follow: true },
    openGraph: openGraph(title, description, canonical, siteUrl),
  };
}
