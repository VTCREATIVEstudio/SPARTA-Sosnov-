import type { Metadata } from "next";

import type { PublicTeamDetailState, PublicTeamsState } from "./teams-data";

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

export function createTeamsMetadata(state: PublicTeamsState, siteUrl: URL): Metadata {
  const title = "Týmy | SPARTA Sosnová";
  const description = "Aktuální veřejné týmy fotbalového klubu SPARTA Sosnová.";
  const canonical = new URL("/tymy", siteUrl).toString();
  return {
    title: { absolute: title },
    description,
    alternates: { canonical },
    robots: { index: state.status === "ready" && state.data.length > 0, follow: true },
    openGraph: openGraph(title, description, canonical, siteUrl),
  };
}

export function createTeamMetadata(state: PublicTeamDetailState, siteUrl: URL): Metadata {
  if (state.status === "not-found") {
    return {
      title: { absolute: "Tým nenalezen | SPARTA Sosnová" },
      robots: { index: false, follow: true },
    };
  }

  if (state.status === "error") {
    return {
      title: { absolute: "Tým je dočasně nedostupný | SPARTA Sosnová" },
      robots: { index: false, follow: true },
    };
  }

  const { team } = state.data;
  const title = `${team.teamSeason.name} | SPARTA Sosnová`;
  const description =
    team.teamSeason.description?.trim() ||
    team.description?.trim() ||
    `Soupiska a realizační tým ${team.teamSeason.name} pro sezonu ${team.currentSeason.name}.`;
  const canonical = new URL(`/tymy/${encodeURIComponent(team.slug)}`, siteUrl).toString();
  return {
    title: { absolute: title },
    description,
    alternates: { canonical },
    robots: { index: true, follow: true },
    openGraph: openGraph(title, description, canonical, siteUrl),
  };
}
