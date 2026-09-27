import { PlayersContent } from "@/components/players/players-content";
import { getPublicPlayersState } from "@/features/players/players-cache";
import { createPlayersMetadata } from "@/features/players/players-seo";
import { getSiteUrl } from "@/lib/env";

export const revalidate = 300;

export async function generateMetadata() {
  return createPlayersMetadata(await getPublicPlayersState(), getSiteUrl());
}

export default async function PlayersPage() {
  return <PlayersContent state={await getPublicPlayersState()} />;
}
