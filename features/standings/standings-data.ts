import "server-only";

import { getPublicCompetitionEditions } from "@/data-access/competitions";
import { getPublicStandings } from "@/data-access/standings";
import { getPublicTeams } from "@/data-access/teams";
import type { PublicStandingDto } from "@/data-access/standings";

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
  editions: readonly Readonly<{ displayName: string; slug: string }>[];
  seasonName: string;
  standings: readonly PublicStandingPresentation[];
}>;

export type PublicStandingsState =
  | Readonly<{ status: "ready"; data: PublicStandingsData }>
  | Readonly<{ status: "empty" }>
  | Readonly<{ status: "error" }>;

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

export async function loadPublicStandings(
  selectedCompetitionSlug?: string,
): Promise<PublicStandingsState> {
  try {
    const [teamsResult, editionsResult] = await Promise.all([
      standingsReaders.getTeams({ page: 1, pageSize: 100 }),
      standingsReaders.getCompetitions({ page: 1, pageSize: 100 }),
    ]);
    const teamSeasonIds = new Set(teamsResult.items.map((team) => team.teamSeason.id));
    const relevantEditions = editionsResult.items.filter((edition) =>
      edition.teamSeasonIds.some((id) => teamSeasonIds.has(id)),
    );

    if (relevantEditions.length === 0) return { status: "empty" };

    const selectedEdition =
      relevantEditions.find((edition) => edition.competition.slug === selectedCompetitionSlug) ??
      relevantEditions[0];
    const result = await standingsReaders.getStandings({
      competitionEditionId: selectedEdition.id,
      page: 1,
      pageSize: 100,
    });

    if (result.items.length === 0) return { status: "empty" };

    return {
      status: "ready",
      data: {
        competitionName: selectedEdition.displayName,
        competitionSlug: selectedEdition.competition.slug,
        editions: relevantEditions.map((edition) => ({
          displayName: edition.displayName,
          slug: edition.competition.slug,
        })),
        seasonName: selectedEdition.season.name,
        standings: result.items.map((entry) => toPresentation(entry, teamSeasonIds)),
      },
    };
  } catch {
    return { status: "error" };
  }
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
