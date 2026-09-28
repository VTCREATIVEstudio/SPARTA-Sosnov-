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
export const matchSlugSchema = slugSchema.refine((slug) => slug !== "archiv", {
  message: "Slug je vyhrazen statické routě archivu zápasů.",
});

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
    competition_display_name: z.string().min(1),
    competition_edition_id: uuidSchema,
    halftime_away_score: z.number().int().nonnegative().nullable(),
    halftime_home_score: z.number().int().nonnegative().nullable(),
    home_score: z.number().int().nonnegative().nullable(),
    id: uuidSchema,
    kickoff_at: isoDateTimeSchema,
    opponent_id: uuidSchema,
    opponent_name: z.string().min(1),
    public_note: z.string().nullable(),
    season_name: z.string().min(1).nullable(),
    season_slug: slugSchema.nullable(),
    slug: matchSlugSchema,
    status: matchStatusSchema,
    team_id: uuidSchema,
    team_is_publicly_linkable: z.boolean(),
    team_name: z.string().min(1),
    team_season_id: uuidSchema,
    team_season_name_override: z.string().nullable(),
    team_slug: slugSchema,
    venue_city: z.string().nullable(),
    venue_id: uuidSchema.nullable(),
    venue_name: z.string().min(1).nullable(),
  })
  .strict();
const publicMatchPageSchema = z
  .object({
    items: publicMatchRecordSchema.array(),
    total: z.number().int().nonnegative(),
  })
  .strict();

export type PublicMatchDto = Readonly<{
  awayIsClub: boolean;
  awayScore: number | null;
  awayTeam: string;
  clubSide: ClubSide;
  clubTeamName: string;
  competitionEditionId: string;
  competitionName: string;
  halftimeAwayScore: number | null;
  halftimeHomeScore: number | null;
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
  teamIsPubliclyLinkable: boolean;
  teamSeasonId: string;
  teamSlug: string;
  venue: Readonly<{ city: string | null; id: string; name: string }> | null;
}>;

export function toPublicMatchDto(record: z.infer<typeof publicMatchRecordSchema>): PublicMatchDto {
  const presentation = createMatchPresentation({
    clubSide: record.club_side,
    clubTeamName: record.team_season_name_override ?? record.team_name,
    opponentName: record.opponent_name,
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
    competitionEditionId: record.competition_edition_id,
    competitionName: record.competition_display_name,
    halftimeAwayScore: record.halftime_away_score,
    halftimeHomeScore: record.halftime_home_score,
    homeScore: presentation.homeScore,
    homeTeam: presentation.homeTeam,
    homeIsClub: presentation.homeIsClub,
    id: record.id,
    kickoffAt: record.kickoff_at,
    opponentId: record.opponent_id,
    publicNote: record.public_note,
    season:
      record.season_name && record.season_slug
        ? { name: record.season_name, slug: record.season_slug }
        : null,
    result: presentation.result,
    scoreLabel: presentation.scoreLabel,
    slug: record.slug,
    status: record.status,
    teamId: record.team_id,
    teamIsPubliclyLinkable: record.team_is_publicly_linkable,
    teamSeasonId: record.team_season_id,
    teamSlug: record.team_slug,
    venue:
      record.venue_id && record.venue_name
        ? { city: record.venue_city, id: record.venue_id, name: record.venue_name }
        : null,
  };
}

export async function getPublicMatches(input: unknown = {}) {
  const filters = parseApplicationInput(publicMatchListInputSchema, input);
  const { from } = getPaginationRange(filters);
  const supabase = createSupabasePublicClient();
  const { data, error } = await supabase.rpc("get_public_matches", {
    p_competition_edition_id: filters.competitionEditionId ?? null,
    p_from: filters.from ?? null,
    p_match_slug: null,
    p_offset: from,
    p_page_size: filters.pageSize,
    p_sort_direction: filters.sortDirection,
    p_status: filters.status ?? null,
    p_team_season_id: filters.teamSeasonId ?? null,
    p_to: filters.to ?? null,
  });

  if (error) {
    throw createDataAccessError("matches.list_public", error);
  }

  const page = parseDatabaseResponse(publicMatchPageSchema, data, "matches.list_public");

  return createPaginatedResult(page.items.map(toPublicMatchDto), page.total, filters);
}

export async function getPublicMatchBySlug(input: unknown) {
  const slug = parseApplicationInput(matchSlugSchema, input);
  const supabase = createSupabasePublicClient();
  const { data, error } = await supabase.rpc("get_public_matches", {
    p_competition_edition_id: null,
    p_from: null,
    p_match_slug: slug,
    p_offset: 0,
    p_page_size: 1,
    p_sort_direction: "desc",
    p_status: null,
    p_team_season_id: null,
    p_to: null,
  });

  if (error) {
    throw createDataAccessError("matches.get_public_by_slug", error);
  }

  const page = parseDatabaseResponse(publicMatchPageSchema, data, "matches.get_public_by_slug");
  const record = page.items[0];

  if (!record) {
    throw createNotFoundError("Zápas nebyl nalezen.");
  }

  return toPublicMatchDto(record);
}
