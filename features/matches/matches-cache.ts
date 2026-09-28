import "server-only";

import { unstable_cache } from "next/cache";
import { cache } from "react";

import { getPublicMatchBySlug, getPublicMatches } from "@/data-access/matches";
import { hasPublicSupabaseEnvironment } from "@/lib/env";

import {
  getPublicMatchOverviewAt,
  mapPublicMatchPresentationPage,
  PUBLIC_MATCH_ARCHIVE_PAGE_SIZE,
  readPublicMatchArchivePage,
  readPublicMatchDetail,
  type PublicMatchOverview,
} from "./matches-data";

export const MATCHES_REVALIDATE_SECONDS = 300;
const matchTags = ["matches", "team-seasons", "competitions"];

const getCachedMatchRows = unstable_cache(getPublicMatches, ["public-matches-v3"], {
  revalidate: MATCHES_REVALIDATE_SECONDS,
  tags: matchTags,
});

const getCachedPublicMatchBySlug = unstable_cache(
  getPublicMatchBySlug,
  ["public-match-detail-v3"],
  { revalidate: MATCHES_REVALIDATE_SECONDS, tags: matchTags },
);

const getCachedPublicMatchArchiveRows = unstable_cache(
  (page: number) =>
    getPublicMatches({
      page,
      pageSize: PUBLIC_MATCH_ARCHIVE_PAGE_SIZE,
      sortDirection: "desc",
      to: new Date().toISOString(),
    }),
  ["public-match-archive-v3"],
  { revalidate: MATCHES_REVALIDATE_SECONDS, tags: matchTags },
);

const getCachedMatchOverview = unstable_cache(
  () => getPublicMatchOverviewAt(new Date().toISOString()),
  ["public-match-overview-v3"],
  { revalidate: MATCHES_REVALIDATE_SECONDS, tags: matchTags },
);

export async function getCachedPublicMatchPresentationPage(input: unknown = {}) {
  return mapPublicMatchPresentationPage(await getCachedMatchRows(input));
}

export const getCachedPublicMatchOverview = cache(async (): Promise<PublicMatchOverview> => {
  if (!hasPublicSupabaseEnvironment()) {
    return {
      recentResults: { status: "error" },
      upcomingMatches: { status: "error" },
    };
  }

  try {
    return await getCachedMatchOverview();
  } catch {
    return {
      recentResults: { status: "error" },
      upcomingMatches: { status: "error" },
    };
  }
});

export const getPublicMatchState = cache(async (slug: string) => {
  if (!hasPublicSupabaseEnvironment()) return { status: "error" } as const;
  return readPublicMatchDetail(slug, getCachedPublicMatchBySlug);
});

export const getPublicMatchArchiveState = cache(async (pageInput: unknown) => {
  if (!hasPublicSupabaseEnvironment()) return { status: "error" } as const;
  return readPublicMatchArchivePage(pageInput, getCachedPublicMatchArchiveRows);
});
