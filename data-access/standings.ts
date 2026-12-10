import "server-only";

import { z } from "zod";

import {
  createPaginatedResult,
  getPaginationRange,
  paginationInputSchema,
  slugSchema,
  uuidSchema,
} from "@/lib/application/contracts";
import {
  createDataAccessError,
  parseApplicationInput,
  parseDatabaseResponse,
} from "@/lib/application/errors";
import { createSupabasePublicClient } from "@/lib/supabase/public";

export const publicStandingListInputSchema = paginationInputSchema
  .extend({ competitionEditionId: uuidSchema })
  .strict();

const publicStandingEditionIdsSchema = z.array(uuidSchema).min(1).max(100);

const standingRecordSchema = z
  .object({
    drawn: z.number().int().nonnegative(),
    goal_difference: z.number().int(),
    goals_against: z.number().int().nonnegative(),
    goals_for: z.number().int().nonnegative(),
    id: uuidSchema,
    lost: z.number().int().nonnegative(),
    opponent: z
      .object({ id: uuidSchema, name: z.string().min(1) })
      .strict()
      .nullable(),
    played: z.number().int().nonnegative(),
    points: z.number().int().nonnegative(),
    position: z.number().int().positive(),
    team_season: z
      .object({
        id: uuidSchema,
        name_override: z.string().nullable(),
        team: z.object({ id: uuidSchema, name: z.string().min(1), slug: slugSchema }).strict(),
      })
      .strict()
      .nullable(),
    won: z.number().int().nonnegative(),
  })
  .strict()
  .refine((record) => (record.team_season === null) !== (record.opponent === null), {
    message: "Řádek tabulky musí mít právě jeden tým.",
  });

const standingFields = `
  id,
  position,
  played,
  won,
  drawn,
  lost,
  goals_for,
  goals_against,
  goal_difference,
  points,
`;
const teamStandingSelection = `${standingFields}
  team_season:team_seasons!standing_entries_team_season_fkey!inner (
    id,
    name_override,
    team:teams!inner (id, name, slug)
  ),
  opponent:opponents (id, name)
`;
const opponentStandingSelection = `${standingFields}
  team_season:team_seasons!standing_entries_team_season_fkey (
    id,
    name_override,
    team:teams!inner (id, name, slug)
  ),
  opponent:opponents!inner (id, name)
`;

const standingVisibilityRecordSchema = z
  .object({
    competition_edition_id: uuidSchema,
    team_season: z
      .object({ id: uuidSchema, team: z.object({ id: uuidSchema }).strict() })
      .strict()
      .nullable(),
    opponent: z.object({ id: uuidSchema }).strict().nullable(),
  })
  .strict();

export type PublicStandingDto = Readonly<{
  displayName: string;
  drawn: number;
  goalDifference: number;
  goalsAgainst: number;
  goalsFor: number;
  id: string;
  isClubTeam: boolean;
  lost: number;
  played: number;
  points: number;
  position: number;
  teamId: string;
  teamSeasonId: string | null;
  teamSlug: string | null;
  won: number;
}>;

function toPublicStandingDto(record: z.infer<typeof standingRecordSchema>): PublicStandingDto {
  const isClubTeam = record.team_season !== null;

  return {
    displayName: record.team_season
      ? record.team_season.name_override?.trim() || record.team_season.team.name
      : record.opponent!.name,
    drawn: record.drawn,
    goalDifference: record.goal_difference,
    goalsAgainst: record.goals_against,
    goalsFor: record.goals_for,
    id: record.id,
    isClubTeam,
    lost: record.lost,
    played: record.played,
    points: record.points,
    position: record.position,
    teamId: record.team_season?.team.id ?? record.opponent!.id,
    teamSeasonId: record.team_season?.id ?? null,
    teamSlug: record.team_season?.team.slug ?? null,
    won: record.won,
  };
}

export async function getPublicStandings(input: unknown) {
  const filters = parseApplicationInput(publicStandingListInputSchema, input);
  const range = getPaginationRange(filters);
  const supabase = createSupabasePublicClient();
  const [teamResult, opponentResult] = await Promise.all([
    supabase
      .from("standing_entries")
      .select(teamStandingSelection, { count: "exact" })
      .eq("competition_edition_id", filters.competitionEditionId)
      .eq("is_public", true)
      .not("team_season_id", "is", null)
      .order("position", { ascending: true })
      .order("id", { ascending: true })
      .range(0, range.to),
    supabase
      .from("standing_entries")
      .select(opponentStandingSelection, { count: "exact" })
      .eq("competition_edition_id", filters.competitionEditionId)
      .eq("is_public", true)
      .not("opponent_id", "is", null)
      .order("position", { ascending: true })
      .order("id", { ascending: true })
      .range(0, range.to),
  ]);

  if (teamResult.error || opponentResult.error) {
    throw createDataAccessError("standings.list_public", teamResult.error ?? opponentResult.error);
  }

  const teamRecords = parseDatabaseResponse(
    standingRecordSchema.array(),
    teamResult.data,
    "standings.list_public",
  );
  const opponentRecords = parseDatabaseResponse(
    standingRecordSchema.array(),
    opponentResult.data,
    "standings.list_public",
  );
  const teamTotal = parseDatabaseResponse(
    z.number().int().nonnegative(),
    teamResult.count,
    "standings.count_public",
  );
  const opponentTotal = parseDatabaseResponse(
    z.number().int().nonnegative(),
    opponentResult.count,
    "standings.count_public",
  );
  const records = [...teamRecords, ...opponentRecords]
    .sort((left, right) => left.position - right.position || left.id.localeCompare(right.id))
    .slice(range.from, range.to + 1);

  return createPaginatedResult(
    records.map(toPublicStandingDto),
    teamTotal + opponentTotal,
    filters,
  );
}

export async function getFirstVisiblePublicStandingEditionId(input: unknown) {
  const editionIds = parseApplicationInput(publicStandingEditionIdsSchema, input);
  const supabase = createSupabasePublicClient();
  const visibleEditions = await Promise.all(
    editionIds.map(async (editionId) => {
      const { data, error } = await supabase
        .from("standing_entries")
        .select(
          "competition_edition_id, team_season:team_seasons!standing_entries_team_season_fkey(id, team:teams!inner(id)), opponent:opponents!opponent_id(id)",
        )
        .eq("competition_edition_id", editionId)
        .eq("is_public", true)
        .or("team_season.not.is.null,opponent.not.is.null")
        .limit(1);

      if (error) throw createDataAccessError("standings.find_public_edition", error);

      const rows = parseDatabaseResponse(
        standingVisibilityRecordSchema.array(),
        data,
        "standings.find_public_edition",
      );
      return rows.some((row) => row.team_season !== null || row.opponent !== null);
    }),
  );

  return editionIds[visibleEditions.findIndex(Boolean)] ?? null;
}
