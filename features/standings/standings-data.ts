import "server-only";

import { getPublicCompetitionEditions } from "@/data-access/competitions";
import { getPublicStandings } from "@/data-access/standings";
import { getPublicTeams } from "@/data-access/teams";
import type { PublicStandingDto } from "@/data-access/standings";
import { slugSchema } from "@/lib/application/contracts";

export type PublicCompetitionLink = Readonly<{ displayName: string; slug: string }>;

export type PublicStandingPresentation = Readonly<{
  displayName: string;
  drawn: number;
  goalDifference: number;
  goalsAgainst: number;
  goalsFor: number;
  isClubTeam: boolean;
  lost: number;
  played: number;
  points: number;
  position: number;
  won: number;
}>;

export type PublicStandingsData = Readonly<{
  competitionName: string;
  competitionSlug: string;
  editions: readonly PublicCompetitionLink[];
  seasonName: string;
  standings: readonly PublicStandingPresentation[];
}>;

export type PublicStandingsState =
  | Readonly<{ status: "ready"; data: PublicStandingsData }>
  | Readonly<{
      status: "empty";
      editions: readonly PublicCompetitionLink[];
      selectedCompetitionName?: string;
      selectedCompetitionSlug?: string;
    }>
  | Readonly<{ status: "invalid-filter"; editions: readonly PublicCompetitionLink[] }>
  | Readonly<{ status: "error" }>;

export type PublicStandingsContext = Readonly<{
  editions: readonly Readonly<{
    id: string;
    displayName: string;
    slug: string;
    seasonName: string;
  }>[];
  teamSeasonIds: readonly string[];
}>;

export const standingsReaders = {
  getCompetitions: getPublicCompetitionEditions,
  getStandings: getPublicStandings,
  getTeams: getPublicTeams,
};

function toPresentation(
  entry: PublicStandingDto,
  currentTeamSeasonIds: ReadonlySet<string>,
): PublicStandingPresentation {
  return {
    displayName: entry.displayName,
    drawn: entry.drawn,
    goalDifference: entry.goalDifference,
    goalsAgainst: entry.goalsAgainst,
    goalsFor: entry.goalsFor,
    isClubTeam: entry.teamSeasonId !== null && currentTeamSeasonIds.has(entry.teamSeasonId),
    lost: entry.lost,
    played: entry.played,
    points: entry.points,
    position: entry.position,
    won: entry.won,
  };
}

export async function loadPublicStandingsContext(): Promise<PublicStandingsContext> {
  const [teamsResult, editionsResult] = await Promise.all([
    standingsReaders.getTeams({ page: 1, pageSize: 100 }),
    standingsReaders.getCompetitions({ page: 1, pageSize: 100 }),
  ]);
  const teamSeasonIds = [...new Set(teamsResult.items.map((team) => team.teamSeason.id))];
  const currentTeamSeasonIds = new Set(teamSeasonIds);
  const editions = editionsResult.items
    .filter((edition) => edition.teamSeasonIds.some((id) => currentTeamSeasonIds.has(id)))
    .map((edition) => ({
      id: edition.id,
      displayName: edition.displayName,
      slug: edition.competition.slug,
      seasonName: edition.season.name,
    }));

  return { editions, teamSeasonIds };
}

export async function loadPublicStandingsRows(competitionEditionId: string) {
  const result = await standingsReaders.getStandings({
    competitionEditionId,
    page: 1,
    pageSize: 100,
  });
  return result.items;
}

export async function buildPublicStandingsState(
  context: PublicStandingsContext,
  selectedCompetitionSlug: string | undefined,
  readRows: (competitionEditionId: string) => Promise<readonly PublicStandingDto[]>,
): Promise<PublicStandingsState> {
  const editions = context.editions.map(({ displayName, slug }) => ({ displayName, slug }));
  if (context.editions.length === 0) return { status: "empty", editions };

  const selectedEdition =
    selectedCompetitionSlug === undefined
      ? context.editions[0]
      : context.editions.find((edition) => edition.slug === selectedCompetitionSlug);
  if (!selectedEdition) return { status: "invalid-filter", editions };

  const rows = await readRows(selectedEdition.id);
  if (rows.length === 0) {
    return {
      status: "empty",
      editions,
      selectedCompetitionName: selectedEdition.displayName,
      selectedCompetitionSlug: selectedEdition.slug,
    };
  }

  const teamSeasonIds = new Set(context.teamSeasonIds);
  return {
    status: "ready",
    data: {
      competitionName: selectedEdition.displayName,
      competitionSlug: selectedEdition.slug,
      editions,
      seasonName: selectedEdition.seasonName,
      standings: rows.map((entry) => toPresentation(entry, teamSeasonIds)),
    },
  };
}

export async function loadPublicStandings(
  selectedCompetitionSlug?: unknown,
): Promise<PublicStandingsState> {
  const parsedSlug =
    selectedCompetitionSlug === undefined
      ? undefined
      : slugSchema.safeParse(selectedCompetitionSlug);
  if (parsedSlug && !parsedSlug.success) return { status: "invalid-filter", editions: [] };

  const context = await loadPublicStandingsContext();
  return buildPublicStandingsState(
    context,
    parsedSlug?.success ? parsedSlug.data : undefined,
    loadPublicStandingsRows,
  );
}

export async function readPublicStandings(
  read: () => Promise<PublicStandingsState>,
): Promise<PublicStandingsState> {
  try {
    return await read();
  } catch {
    return { status: "error" };
  }
}

export type PublicStatisticsState = Readonly<{ status: "empty" }> | Readonly<{ status: "error" }>;
