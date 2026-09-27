import "server-only";

import { z } from "zod";

import {
  createPaginatedResult,
  getPaginationRange,
  isChronologicalRange,
  isoDateTimeSchema,
  paginationInputSchema,
  slugSchema,
  sortDirectionSchema,
  uuidSchema,
} from "@/lib/application/contracts";
import {
  createDataAccessError,
  createNotFoundError,
  parseApplicationInput,
  parseDatabaseResponse,
} from "@/lib/application/errors";
import { createSupabasePublicClient } from "@/lib/supabase/public";
import {
  createMatchPresentation,
  type ClubResult,
  type ClubSide,
  type MatchStatus,
} from "@/features/matches/match-presentation";

const matchStatusSchema = z.enum(["scheduled", "postponed", "cancelled", "played", "abandoned"]);

export const publicMatchListInputSchema = paginationInputSchema
  .extend({
    competitionEditionId: uuidSchema.optional(),
    from: isoDateTimeSchema.optional(),
    sortDirection: sortDirectionSchema.default("desc"),
    status: matchStatusSchema.optional(),
    teamSeasonId: uuidSchema.optional(),
    to: isoDateTimeSchema.optional(),
  })
  .strict()
  .superRefine((input, context) => {
    if (!isChronologicalRange(input.from, input.to)) {
      context.addIssue({
        code: "custom",
        message: "Počáteční datum musí předcházet koncovému datu.",
        path: ["from"],
      });
    }
  });

const publicMatchRecordSchema = z
  .object({
    away_score: z.number().int().nonnegative().nullable(),
    club_side: z.enum(["home", "away"]),
    competition_edition: z
      .object({
        display_name: z.string().min(1),
        id: uuidSchema,
        season: z
          .object({ name: z.string().min(1), slug: slugSchema })
          .strict()
          .nullable(),
      })
      .strict(),
    home_score: z.number().int().nonnegative().nullable(),
    id: uuidSchema,
    kickoff_at: isoDateTimeSchema,
    opponent: z.object({ id: uuidSchema, name: z.string().min(1) }).strict(),
    public_note: z.string().nullable(),
    slug: z.string().min(1),
    status: matchStatusSchema,
    team_season: z
      .object({
        id: uuidSchema,
        name_override: z.string().nullable(),
        team: z
          .object({ id: uuidSchema, name: z.string().min(1), slug: z.string().min(1) })
          .strict(),
      })
      .strict(),
    venue: z
      .object({ city: z.string().nullable(), id: uuidSchema, name: z.string().min(1) })
      .strict()
      .nullable(),
  })
  .strict();

const publicMatchSelection = `
  id,
  slug,
  kickoff_at,
  club_side,
  status,
  home_score,
  away_score,
  public_note,
  team_season:team_seasons!inner (
    id,
    name_override,
    team:teams!inner (id, name, slug)
  ),
  opponent:opponents!inner (id, name),
  competition_edition:competition_editions!inner (
    id,
    display_name,
    season:seasons (name, slug)
  ),
  venue:venues (id, name, city)
`;

export type PublicMatchDto = Readonly<{
  awayIsClub: boolean;
  awayScore: number | null;
  awayTeam: string;
  clubSide: ClubSide;
  clubTeamName: string;
  competitionEditionId: string;
  competitionName: string;
  homeScore: number | null;
  homeTeam: string;
  homeIsClub: boolean;
  id: string;
  kickoffAt: string;
  opponentId: string;
  publicNote: string | null;
  season: Readonly<{ name: string; slug: string }> | null;
  result: ClubResult;
  scoreLabel: string | null;
  slug: string;
  status: MatchStatus;
  teamId: string;
  teamSeasonId: string;
  teamSlug: string;
  venue: Readonly<{ city: string | null; id: string; name: string }> | null;
}>;

export function toPublicMatchDto(record: z.infer<typeof publicMatchRecordSchema>): PublicMatchDto {
  const presentation = createMatchPresentation({
    clubSide: record.club_side,
    clubTeamName: record.team_season.name_override ?? record.team_season.team.name,
    opponentName: record.opponent.name,
    status: record.status,
    homeScore: record.home_score,
    awayScore: record.away_score,
  });

  return {
    awayIsClub: presentation.awayIsClub,
    awayScore: presentation.awayScore,
    awayTeam: presentation.awayTeam,
    clubSide: presentation.clubSide,
    clubTeamName: presentation.clubTeamName,
    competitionEditionId: record.competition_edition.id,
    competitionName: record.competition_edition.display_name,
    homeScore: presentation.homeScore,
    homeTeam: presentation.homeTeam,
    homeIsClub: presentation.homeIsClub,
    id: record.id,
    kickoffAt: record.kickoff_at,
    opponentId: record.opponent.id,
    publicNote: record.public_note,
    season: record.competition_edition.season,
    result: presentation.result,
    scoreLabel: presentation.scoreLabel,
    slug: record.slug,
    status: record.status,
    teamId: record.team_season.team.id,
    teamSeasonId: record.team_season.id,
    teamSlug: record.team_season.team.slug,
    venue: record.venue,
  };
}

export async function getPublicMatches(input: unknown = {}) {
  const filters = parseApplicationInput(publicMatchListInputSchema, input);
  const { from, to } = getPaginationRange(filters);
  const supabase = createSupabasePublicClient();
  let query = supabase
    .from("matches")
    .select(publicMatchSelection, { count: "exact" })
    .eq("is_public", true);

  if (filters.status) {
    query = query.eq("status", filters.status);
  }

  if (filters.teamSeasonId) {
    query = query.eq("team_season_id", filters.teamSeasonId);
  }

  if (filters.competitionEditionId) {
    query = query.eq("competition_edition_id", filters.competitionEditionId);
  }

  if (filters.from) {
    query = query.gte("kickoff_at", filters.from);
  }

  if (filters.to) {
    query = query.lte("kickoff_at", filters.to);
  }

  const { data, error, count } = await query
    .order("kickoff_at", { ascending: filters.sortDirection === "asc" })
    .order("id", { ascending: true })
    .range(from, to);

  if (error) {
    throw createDataAccessError("matches.list_public", error);
  }

  const records = parseDatabaseResponse(
    publicMatchRecordSchema.array(),
    data,
    "matches.list_public",
  );
  const total = parseDatabaseResponse(
    z.number().int().nonnegative(),
    count,
    "matches.count_public",
  );

  return createPaginatedResult(records.map(toPublicMatchDto), total, filters);
}

export async function getPublicMatchBySlug(input: unknown) {
  const slug = parseApplicationInput(slugSchema, input);
  const supabase = createSupabasePublicClient();
  const { data, error } = await supabase
    .from("matches")
    .select(publicMatchSelection)
    .eq("slug", slug)
    .eq("is_public", true)
    .maybeSingle();

  if (error) {
    throw createDataAccessError("matches.get_public_by_slug", error);
  }

  if (!data) {
    throw createNotFoundError("Zápas nebyl nalezen.");
  }

  const record = parseDatabaseResponse(publicMatchRecordSchema, data, "matches.get_public_by_slug");

  return toPublicMatchDto(record);
}
