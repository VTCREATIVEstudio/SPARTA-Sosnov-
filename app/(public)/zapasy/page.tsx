import { MatchesContent } from "@/components/matches/matches-content";
import { getCachedPublicMatchOverview } from "@/features/matches/matches-cache";
import { createMatchesMetadata } from "@/features/matches/matches-seo";
import { getSiteUrl } from "@/lib/env";

export const revalidate = 300;

export async function generateMetadata() {
  return createMatchesMetadata(await getCachedPublicMatchOverview(), getSiteUrl());
}

export default async function MatchesPage() {
  return <MatchesContent state={await getCachedPublicMatchOverview()} />;
}
