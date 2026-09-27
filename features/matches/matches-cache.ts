import "server-only";

import { unstable_cache } from "next/cache";
import { cache } from "react";

import { getPublicMatchBySlug, getPublicMatches } from "@/data-access/matches";
import { hasPublicSupabaseEnvironment } from "@/lib/env";

import {
  getPublicMatchOverviewAt,
  mapPublicMatchPresentationPage,
  readPublicMatchDetail,
  type PublicMatchOverview,
} from "./matches-data";

export const MATCHES_REVALIDATE_SECONDS = 300;
const matchTags = ["matches", "team-seasons", "competitions"];

const getCachedMatchRows = unstable_cache(getPublicMatches, ["public-matches-v1"], {
  revalidate: MATCHES_REVALIDATE_SECONDS,
  tags: matchTags,
});

const getCachedPublicMatchBySlug = unstable_cache(
  getPublicMatchBySlug,
  ["public-match-detail-v1"],
  { revalidate: MATCHES_REVALIDATE_SECONDS, tags: matchTags },
);

const getCachedMatchOverview = unstable_cache(
  () => getPublicMatchOverviewAt(new Date().toISOString()),
  ["public-match-overview-v1"],
  { revalidate: MATCHES_REVALIDATE_SECONDS, tags: matchTags },
);

export async function getCachedPublicMatchPresentationPage(input: unknown = {}) {
  return mapPublicMatchPresentationPage(await getCachedMatchRows(input));
}

export const getCachedPublicMatchOverview = cache(async (): Promise<PublicMatchOverview> => {
  if (!hasPublicSupabaseEnvironment()) {
    return {
      latestResult: { status: "error" },
      nextMatch: { status: "error" },
    };
  }

  try {
    return await getCachedMatchOverview();
  } catch {
    return {
      latestResult: { status: "error" },
      nextMatch: { status: "error" },
    };
  }
});

export const getPublicMatchState = cache(async (slug: string) => {
  if (!hasPublicSupabaseEnvironment()) return { status: "error" } as const;
  return readPublicMatchDetail(slug, getCachedPublicMatchBySlug);
});
