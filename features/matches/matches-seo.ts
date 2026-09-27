import type { Metadata } from "next";

import type {
  PublicMatchDetailState,
  PublicMatchOverview,
  PublicMatchSection,
} from "./matches-data";

const title = "Zápasy | SPARTA Sosnová";
const description =
  "Program nadcházejících zápasů a poslední ověřené výsledky fotbalového klubu SPARTA Sosnová.";

function hasMatch(section: PublicMatchSection<unknown>) {
  return section.status === "ready" && section.data !== null;
}

export function hasPublicMatchContent(state: PublicMatchOverview) {
  return hasMatch(state.nextMatch) || hasMatch(state.latestResult);
}

export function createMatchesMetadata(state: PublicMatchOverview, siteUrl: URL): Metadata {
  const canonical = new URL("/zapasy", siteUrl).toString();
  const index = state.nextMatch.status === "ready" || state.latestResult.status === "ready";

  return {
    alternates: { canonical },
    description,
    openGraph: {
      description,
      images: [
        {
          alt: "SPARTA Sosnová",
          height: 630,
          url: new URL("/social/opengraph-image.jpg", siteUrl).toString(),
          width: 1200,
        },
      ],
      locale: "cs_CZ",
      siteName: "SPARTA Sosnová",
      title,
      type: "website",
      url: canonical,
    },
    robots: { follow: true, index },
    title: { absolute: title },
  };
}

export function createMatchDetailMetadata(state: PublicMatchDetailState, siteUrl: URL): Metadata {
  if (state.status === "not-found") {
    return {
      robots: { follow: true, index: false },
      title: { absolute: "Zápas nebyl nalezen | SPARTA Sosnová" },
    };
  }

  if (state.status === "error") {
    return {
      robots: { follow: true, index: false },
      title: { absolute: "Zápas je dočasně nedostupný | SPARTA Sosnová" },
    };
  }

  const match = state.data;
  const title = `${match.home.name} – ${match.away.name} | SPARTA Sosnová`;
  const kickoff = new Intl.DateTimeFormat("cs-CZ", {
    dateStyle: "long",
    timeStyle: "short",
    timeZone: "Europe/Prague",
  }).format(new Date(match.kickoffAt));
  const description = `${match.home.name} – ${match.away.name}: ${match.competition}, ${kickoff}.`;
  const canonical = new URL(`/zapasy/${encodeURIComponent(match.slug)}`, siteUrl).toString();

  return {
    alternates: { canonical },
    description,
    openGraph: {
      description,
      images: [
        {
          alt: "SPARTA Sosnová",
          height: 630,
          url: new URL("/social/opengraph-image.jpg", siteUrl).toString(),
          width: 1200,
        },
      ],
      locale: "cs_CZ",
      siteName: "SPARTA Sosnová",
      title,
      type: "website",
      url: canonical,
    },
    robots: { follow: true, index: true },
    title: { absolute: title },
  };
}
