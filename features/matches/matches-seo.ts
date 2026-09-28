import type { Metadata } from "next";

import type {
  PublicMatchDetailState,
  PublicMatchArchiveState,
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
  return (
    (state.upcomingMatches.status === "ready" && state.upcomingMatches.data.length > 0) ||
    hasMatch(state.latestResult)
  );
}

export function createMatchesMetadata(state: PublicMatchOverview, siteUrl: URL): Metadata {
  const canonical = new URL("/zapasy", siteUrl).toString();
  const index = hasPublicMatchContent(state);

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

export function createMatchArchiveMetadata(state: PublicMatchArchiveState, siteUrl: URL): Metadata {
  const title = "Archiv zápasů | SPARTA Sosnová";
  const description = "Veřejný archiv historických zápasů fotbalového klubu SPARTA Sosnová.";
  const baseCanonical = new URL("/zapasy/archiv", siteUrl).toString();
  const page = state.status === "ready" ? state.data.page : null;
  const canonical =
    state.status === "ready"
      ? page && page > 1
        ? `${baseCanonical}?page=${page}`
        : baseCanonical
      : state.status === "empty"
        ? baseCanonical
        : null;
  const index = state.status === "ready" && page === 1;

  return {
    ...(canonical ? { alternates: { canonical } } : {}),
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
      url: canonical ?? baseCanonical,
    },
    robots: { follow: true, index },
    title: { absolute: title },
  };
}
