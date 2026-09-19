import { notFound } from "next/navigation";

import { TeamDetailContent } from "@/components/teams/teams-content";
import { getPublicTeamState } from "@/features/teams/teams-cache";
import { createTeamMetadata } from "@/features/teams/teams-seo";
import { getSiteUrl } from "@/lib/env";

type TeamPageProps = Readonly<{
  params: Promise<Readonly<{ "team-slug": string }>>;
}>;

export const revalidate = 300;

async function getSlug(params: TeamPageProps["params"]) {
  return (await params)["team-slug"];
}

export async function generateMetadata({ params }: TeamPageProps) {
  const state = await getPublicTeamState(await getSlug(params));
  return createTeamMetadata(state, getSiteUrl());
}

export default async function TeamPage({ params }: TeamPageProps) {
  const state = await getPublicTeamState(await getSlug(params));
  if (state.status === "not-found") notFound();
  return <TeamDetailContent state={state} />;
}
