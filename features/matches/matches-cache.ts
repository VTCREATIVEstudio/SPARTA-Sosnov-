import "server-only";

import { unstable_cache } from "next/cache";

import { getPublicMatches } from "@/data-access/matches";

import { getPublicMatchOverviewAt, mapPublicMatchPresentationPage } from "./matches-data";

export const MATCHES_REVALIDATE_SECONDS = 300;
const matchTags = ["matches", "team-seasons", "competitions"];

const getCachedMatchRows = unstable_cache(getPublicMatches, ["public-matches-v1"], {
  revalidate: MATCHES_REVALIDATE_SECONDS,
  tags: matchTags,
});

const getCachedMatchOverview = unstable_cache(
  () => getPublicMatchOverviewAt(new Date().toISOString()),
  ["public-match-overview-v1"],
  { revalidate: MATCHES_REVALIDATE_SECONDS, tags: matchTags },
);

export async function getCachedPublicMatchPresentationPage(input: unknown = {}) {
  return mapPublicMatchPresentationPage(await getCachedMatchRows(input));
}

export const getCachedPublicMatchOverview = getCachedMatchOverview;
