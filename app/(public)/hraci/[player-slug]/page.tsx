import { notFound } from "next/navigation";

import { PlayerDetailContent } from "@/components/players/players-content";
import { getPublicPlayerState } from "@/features/players/players-cache";
import { createPlayerMetadata } from "@/features/players/players-seo";
import { getSiteUrl } from "@/lib/env";

type PlayerPageProps = Readonly<{
  params: Promise<Readonly<{ "player-slug": string }>>;
}>;

export const revalidate = 300;

async function getSlug(params: PlayerPageProps["params"]) {
  return (await params)["player-slug"];
}

export async function generateMetadata({ params }: PlayerPageProps) {
  return createPlayerMetadata(await getPublicPlayerState(await getSlug(params)), getSiteUrl());
}

export default async function PlayerPage({ params }: PlayerPageProps) {
  const state = await getPublicPlayerState(await getSlug(params));
  if (state.status === "not-found") notFound();
  return <PlayerDetailContent state={state} />;
}
