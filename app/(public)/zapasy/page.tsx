import { Suspense } from "react";

import { MatchesContent, MatchesLoading } from "@/components/matches/matches-content";
import { getCachedPublicMatchOverview } from "@/features/matches/matches-cache";
import { createMatchesMetadata } from "@/features/matches/matches-seo";
import { getSiteUrl } from "@/lib/env";

export const revalidate = 300;

export async function generateMetadata() {
  return createMatchesMetadata(await getCachedPublicMatchOverview(), getSiteUrl());
}

async function MatchesPageContent() {
  return <MatchesContent state={await getCachedPublicMatchOverview()} />;
}

export default function MatchesPage() {
  return (
    <Suspense fallback={<MatchesLoading />}>
      <MatchesPageContent />
    </Suspense>
  );
}
