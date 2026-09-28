import "server-only";

import { unstable_cache } from "next/cache";
import { cache } from "react";

import { hasPublicSupabaseEnvironment } from "@/lib/env";

import { slugSchema } from "@/lib/application/contracts";

import {
  buildPublicStandingsState,
  loadPublicStandingsContext,
  loadPublicStandingsRows,
  readPublicStandings,
} from "./standings-data";

const getStandingsContext = unstable_cache(
  loadPublicStandingsContext,
  ["public-standings-context-v1"],
  {
    revalidate: 300,
    tags: ["competition-editions", "competition-team-entries", "team-seasons"],
  },
);
const getStandingsRows = unstable_cache(loadPublicStandingsRows, ["public-standings-rows-v1"], {
  revalidate: 300,
  tags: ["standings"],
});

export const getPublicStandingsState = cache(async (competitionSlug?: unknown) => {
  const parsedSlug =
    competitionSlug === undefined ? undefined : slugSchema.safeParse(competitionSlug);
  if (parsedSlug && !parsedSlug.success) return { status: "invalid-filter", editions: [] } as const;
  if (!hasPublicSupabaseEnvironment()) return { status: "error" } as const;

  return readPublicStandings(async () => {
    const context = await getStandingsContext();
    const selectedSlug = parsedSlug?.success ? parsedSlug.data : undefined;
    const editions = context.editions.map(({ displayName, slug }) => ({ displayName, slug }));
    if (selectedSlug && !context.editions.some((edition) => edition.slug === selectedSlug)) {
      return { status: "invalid-filter", editions } as const;
    }

    return buildPublicStandingsState(context, selectedSlug, getStandingsRows);
  });
});

export const getPublicStandingsSitemapSlugs = cache(async () => {
  if (!hasPublicSupabaseEnvironment()) return [] as string[];

  try {
    const context = await getStandingsContext();
    const editionsWithRows = await Promise.all(
      context.editions.map(async (edition) => ({
        hasRows: (await getStandingsRows(edition.id)).length > 0,
        slug: edition.slug,
      })),
    );
    return [
      ...new Set(editionsWithRows.filter((edition) => edition.hasRows).map(({ slug }) => slug)),
    ];
  } catch {
    return [] as string[];
  }
});

export const getPublicStatisticsState = cache(async () => {
  return hasPublicSupabaseEnvironment()
    ? ({ status: "empty" } as const)
    : ({ status: "error" } as const);
});
