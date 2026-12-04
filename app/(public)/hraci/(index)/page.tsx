import { PlayersContent } from "@/components/players/players-content";
import { getPublicPlayersState } from "@/features/players/players-cache";
import { createPlayersMetadata } from "@/features/players/players-seo";
import { getSiteUrl } from "@/lib/env";

export const revalidate = 300;

type PlayersPageProps = Readonly<{
  searchParams: Promise<Readonly<Record<string, string | string[] | undefined>>>;
}>;

function parsePage(value: string | string[] | undefined): number | null {
  if (value === undefined) return 1;
  if (typeof value !== "string" || !/^[1-9]\d*$/.test(value)) return null;
  const page = Number(value);
  return Number.isSafeInteger(page) ? page : null;
}

async function getRequestedPage(searchParams: PlayersPageProps["searchParams"]) {
  return parsePage((await searchParams).page);
}

export async function generateMetadata({ searchParams }: PlayersPageProps) {
  const page = await getRequestedPage(searchParams);
  return createPlayersMetadata(await getPublicPlayersState(), getSiteUrl(), page ?? 0);
}

export default async function PlayersPage({ searchParams }: PlayersPageProps) {
  return (
    <PlayersContent
      currentPage={await getRequestedPage(searchParams)}
      state={await getPublicPlayersState()}
    />
  );
}
