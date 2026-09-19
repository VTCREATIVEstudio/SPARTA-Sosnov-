import "server-only";

import { unstable_cache } from "next/cache";
import { cache } from "react";

import { hasPublicSupabaseEnvironment } from "@/lib/env";

import {
  loadPublicTeamDetail,
  loadPublicTeams,
  readPublicTeamDetail,
  readPublicTeams,
} from "./teams-data";

const getTeams = unstable_cache(loadPublicTeams, ["public-teams-v1"], {
  revalidate: 300,
  tags: ["teams", "team-seasons"],
});

const getTeamDetail = unstable_cache(loadPublicTeamDetail, ["public-team-detail-v1"], {
  revalidate: 300,
  tags: [
    "teams",
    "team-seasons",
    "players",
    "player-team-memberships",
    "staff-members",
    "team-staff-memberships",
    "competitions",
  ],
});

export const getPublicTeamsState = cache(async () => {
  if (!hasPublicSupabaseEnvironment()) return { status: "error" } as const;
  return readPublicTeams(getTeams);
});

export const getPublicTeamState = cache(async (slug: string) => {
  if (!hasPublicSupabaseEnvironment()) return { status: "error" } as const;
  return readPublicTeamDetail(() => getTeamDetail(slug));
});
