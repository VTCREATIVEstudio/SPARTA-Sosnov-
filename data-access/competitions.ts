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

export const publicCompetitionEditionListInputSchema = paginationInputSchema
  .extend({ teamSeasonId: uuidSchema.optional() })
  .strict();

const competitionEditionRecordSchema = z
  .object({
    competition: z.object({ id: uuidSchema, name: z.string().min(1), slug: slugSchema }).strict(),
    display_name: z.string().min(1),
    entries: z.array(z.object({ team_season_id: uuidSchema }).strict()),
    external_url: z.url().nullable(),
    id: uuidSchema,
    season: z
      .object({
        id: uuidSchema,
        name: z.string().min(1),
        slug: slugSchema,
        starts_on: z.iso.date(),
      })
      .strict(),
  })
  .strict();

const competitionEditionSelection = `
  id,
  display_name,
  external_url,
  competition:competitions!inner (id, name, slug),
  season:seasons!inner (id, name, slug, starts_on),
  entries:competition_team_entries!competition_team_entries_edition_season_fkey!inner (team_season_id)
`;

export async function getPublicCompetitionEditions(input: unknown = {}) {
  const filters = parseApplicationInput(publicCompetitionEditionListInputSchema, input);
  const range = getPaginationRange(filters);
  const supabase = createSupabasePublicClient();
  let query = supabase
    .from("competition_editions")
    .select(competitionEditionSelection, { count: "exact" })
    .eq("status", "active")
    .eq("competition.status", "active")
    .eq("season.status", "active")
    .eq("season.is_current", true);

  if (filters.teamSeasonId) {
    query = query.eq("entries.team_season_id", filters.teamSeasonId);
  }

  const { data, error, count } = await query
    .order("season(starts_on)", { ascending: false })
    .order("display_name", { ascending: true })
    .order("id", { ascending: true })
    .range(range.from, range.to);

  if (error) {
    throw createDataAccessError("competitions.list_public_editions", error);
  }

  const records = parseDatabaseResponse(
    competitionEditionRecordSchema.array(),
    data,
    "competitions.list_public_editions",
  );
  const total = parseDatabaseResponse(
    z.number().int().nonnegative(),
    count,
    "competitions.count_public_editions",
  );

  return createPaginatedResult(
    records.map((record) => ({
      competition: record.competition,
      displayName: record.display_name,
      externalUrl: record.external_url,
      id: record.id,
      season: {
        id: record.season.id,
        name: record.season.name,
        slug: record.season.slug,
      },
      teamSeasonIds: record.entries.map((entry) => entry.team_season_id),
    })),
    total,
    filters,
  );
}
