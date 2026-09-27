import type { Metadata } from "next";

import { MatchesArchiveContent } from "@/components/matches/matches-content";
import { getPublicMatchArchiveState } from "@/features/matches/matches-cache";
import { createMatchArchiveMetadata } from "@/features/matches/matches-seo";
import { getSiteUrl } from "@/lib/env";

type ArchivePageProps = Readonly<{
  searchParams: Promise<Readonly<Record<string, string | string[] | undefined>>>;
}>;

export const revalidate = 300;

async function getPageInput(searchParams: ArchivePageProps["searchParams"]) {
  return (await searchParams).page;
}

export async function generateMetadata({ searchParams }: ArchivePageProps): Promise<Metadata> {
  const state = await getPublicMatchArchiveState(await getPageInput(searchParams));
  return createMatchArchiveMetadata(state, getSiteUrl());
}

export default async function MatchesArchivePage({ searchParams }: ArchivePageProps) {
  return (
    <MatchesArchiveContent
      state={await getPublicMatchArchiveState(await getPageInput(searchParams))}
    />
  );
}
