import { StandingsContent } from "@/components/standings/standings-content";
import { getPublicStandingsState } from "@/features/standings/standings-cache";
import { createStandingsMetadata } from "@/features/standings/standings-seo";
import { getSiteUrl } from "@/lib/env";

export const revalidate = 300;

type PageProps = Readonly<{
  searchParams: Promise<{ soutez?: string | string[] }>;
}>;

async function getState(searchParams: PageProps["searchParams"]) {
  const value = (await searchParams).soutez;
  return getPublicStandingsState(typeof value === "string" ? value : undefined);
}

export async function generateMetadata({ searchParams }: PageProps) {
  return createStandingsMetadata(await getState(searchParams), getSiteUrl());
}

export default async function StandingsPage({ searchParams }: PageProps) {
  return <StandingsContent state={await getState(searchParams)} />;
}
