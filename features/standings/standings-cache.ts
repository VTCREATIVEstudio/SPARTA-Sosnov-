import "server-only";

import { unstable_cache } from "next/cache";
import { cache } from "react";

import { hasPublicSupabaseEnvironment } from "@/lib/env";

import { loadPublicStandings, readPublicStandings } from "./standings-data";

const getStandings = unstable_cache(loadPublicStandings, ["public-standings-v1"], {
  revalidate: 300,
  tags: ["standings", "competition-editions", "competition-team-entries", "team-seasons"],
});

export const getPublicStandingsState = cache(async (competitionSlug?: string) => {
  if (!hasPublicSupabaseEnvironment()) return { status: "error" } as const;
  return readPublicStandings(() => getStandings(competitionSlug));
});

export const getPublicStatisticsState = cache(async () => {
  return hasPublicSupabaseEnvironment()
    ? ({ status: "empty" } as const)
    : ({ status: "error" } as const);
});
