import "server-only";

import { unstable_cache } from "next/cache";
import { cache } from "react";

import { getPublicPlayerBySlug, getPublicPlayers } from "@/data-access/players";
import { hasPublicSupabaseEnvironment } from "@/lib/env";

import {
  readPublicPlayer,
  readPublicPlayers,
  type PublicPlayerState,
  type PublicPlayersState,
} from "./players-data";

const tags = ["players", "player-team-memberships", "teams", "team-seasons"];
const list = unstable_cache(getPublicPlayers, ["public-players-v1"], { revalidate: 300, tags });
const detail = unstable_cache(getPublicPlayerBySlug, ["public-player-detail-v1"], {
  revalidate: 300,
  tags,
});

export const getPublicPlayersState = cache(async (): Promise<PublicPlayersState> => {
  if (!hasPublicSupabaseEnvironment()) return { status: "error" };
  return readPublicPlayers(list);
});

export const getPublicPlayerState = cache(async (slug: string): Promise<PublicPlayerState> => {
  if (!hasPublicSupabaseEnvironment()) return { status: "error" };
  return readPublicPlayer(() => detail(slug));
});
