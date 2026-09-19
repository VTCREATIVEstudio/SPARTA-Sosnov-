import { TeamsContent } from "@/components/teams/teams-content";
import { getPublicTeamsState } from "@/features/teams/teams-cache";
import { createTeamsMetadata } from "@/features/teams/teams-seo";
import { getSiteUrl } from "@/lib/env";

export const revalidate = 300;

export async function generateMetadata() {
  return createTeamsMetadata(await getPublicTeamsState(), getSiteUrl());
}

export default async function TeamsPage() {
  return <TeamsContent state={await getPublicTeamsState()} />;
}
