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

const standingSelection = `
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
  team_season:team_seasons (
    id,
    name_override,
    team:teams!inner (id, name, slug)
  ),
  opponent:opponents (id, name)
`;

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
  const { data, error, count } = await supabase
    .from("standing_entries")
    .select(standingSelection, { count: "exact" })
    .eq("competition_edition_id", filters.competitionEditionId)
    .eq("is_public", true)
    .order("position", { ascending: true })
    .order("id", { ascending: true })
    .range(range.from, range.to);

  if (error) {
    throw createDataAccessError("standings.list_public", error);
  }

  const selectedRows = parseDatabaseResponse(z.unknown().array(), data, "standings.list_public");
  const visibleRows = selectedRows.filter((row) => {
    if (typeof row !== "object" || row === null || Array.isArray(row)) return true;
    const relations = row as Record<string, unknown>;
    // RLS can hide an archived opponent embedded in an otherwise public standing row.
    // The DB check guarantees exactly one FK, so both null relations means no safe public name.
    return !(relations.team_season === null && relations.opponent === null);
  });
  const records = parseDatabaseResponse(
    standingRecordSchema.array(),
    visibleRows,
    "standings.list_public",
  );
  const total = parseDatabaseResponse(
    z.number().int().nonnegative(),
    count,
    "standings.count_public",
  );

  return createPaginatedResult(
    records.map(toPublicStandingDto),
    Math.max(total - (selectedRows.length - visibleRows.length), 0),
    filters,
  );
}
