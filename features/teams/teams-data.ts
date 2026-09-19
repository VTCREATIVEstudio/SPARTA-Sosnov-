import "server-only";

import { getPublicCompetitionEditions } from "@/data-access/competitions";
import {
  getPublicTeamBySlug,
  getPublicTeams,
  type PublicTeamDetailDto,
  type PublicTeamListItemDto,
} from "@/data-access/teams";
import { ApplicationError } from "@/lib/application/errors";

export const teamReaders = {
  getCompetitions: getPublicCompetitionEditions,
  getTeam: getPublicTeamBySlug,
  getTeams: getPublicTeams,
};

export type PublicCompetitionDto = Awaited<
  ReturnType<typeof getPublicCompetitionEditions>
>["items"][number];

export type PublicTeamsState =
  | Readonly<{ status: "ready"; data: readonly PublicTeamListItemDto[] }>
  | Readonly<{ status: "error" }>;

export type PublicTeamDetailData = Readonly<{
  competitions: readonly PublicCompetitionDto[];
  team: PublicTeamDetailDto;
}>;

export type PublicTeamDetailState =
  | Readonly<{ status: "ready"; data: PublicTeamDetailData }>
  | Readonly<{ status: "not-found" }>
  | Readonly<{ status: "error" }>;

export async function loadPublicTeams(): Promise<readonly PublicTeamListItemDto[]> {
  const result = await teamReaders.getTeams({ pageSize: 100 });
  return result.items;
}

export async function loadPublicTeamDetail(slug: string): Promise<PublicTeamDetailData> {
  const team = await teamReaders.getTeam(slug);
  const competitions = await teamReaders.getCompetitions({
    pageSize: 20,
    teamSeasonId: team.teamSeason.id,
  });
  return { competitions: competitions.items, team };
}

export async function readPublicTeams(read: () => Promise<readonly PublicTeamListItemDto[]>) {
  try {
    return { status: "ready", data: await read() } as const;
  } catch {
    return { status: "error" } as const;
  }
}

export async function readPublicTeamDetail(
  read: () => Promise<PublicTeamDetailData>,
): Promise<PublicTeamDetailState> {
  try {
    return { status: "ready", data: await read() };
  } catch (error) {
    if (
      error instanceof ApplicationError &&
      (error.code === "NOT_FOUND" || error.code === "INVALID_INPUT")
    ) {
      return { status: "not-found" };
    }
    return { status: "error" };
  }
}
