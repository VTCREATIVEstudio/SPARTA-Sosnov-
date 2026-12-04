import type { Metadata } from "next";

import type { PublicPlayerState, PublicPlayersState } from "./players-data";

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

export function createPlayersMetadata(state: PublicPlayersState, siteUrl: URL, page = 1): Metadata {
  const title = "Hráči | SPARTA Sosnová";
  const description = "Aktuální zveřejnění hráči fotbalového klubu SPARTA Sosnová.";
  const canonical = new URL(page > 1 ? `/hraci?page=${page}` : "/hraci", siteUrl).toString();
  const totalPages = state.status === "ready" ? Math.ceil(state.data.length / 12) : 0;
  const pageIsAvailable = Number.isSafeInteger(page) && page > 0 && page <= totalPages;
  return {
    title: { absolute: title },
    description,
    alternates: { canonical },
    robots: { index: state.status === "ready" && pageIsAvailable, follow: true },
    openGraph: openGraph(title, description, canonical, siteUrl),
  };
}

export function createPlayerMetadata(state: PublicPlayerState, siteUrl: URL): Metadata {
  if (state.status === "not-found") {
    return {
      title: { absolute: "Hráč nenalezen | SPARTA Sosnová" },
      robots: { index: false, follow: true },
    };
  }
  if (state.status === "error") {
    return {
      title: { absolute: "Hráč je dočasně nedostupný | SPARTA Sosnová" },
      robots: { index: false, follow: true },
    };
  }
  const player = state.data;
  const title = `${player.displayName} | SPARTA Sosnová`;
  const description = `${player.displayName} — aktuální profil hráče fotbalového klubu SPARTA Sosnová.`;
  const canonical = new URL(`/hraci/${encodeURIComponent(player.slug)}`, siteUrl).toString();
  return {
    title: { absolute: title },
    description,
    alternates: { canonical },
    robots: { index: true, follow: true },
    openGraph: openGraph(title, description, canonical, siteUrl),
  };
}
