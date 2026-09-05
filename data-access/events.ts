import "server-only";

import { z } from "zod";

import { publicMediaRecordSchema, toPublicMediaDto } from "@/features/media/public-media";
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
  parseApplicationInput,
  parseDatabaseResponse,
} from "@/lib/application/errors";
import { createSupabasePublicClient } from "@/lib/supabase/public";

export const publicEventListInputSchema = paginationInputSchema
  .extend({
    from: isoDateTimeSchema.optional(),
    sortDirection: sortDirectionSchema.default("asc"),
    teamId: uuidSchema.optional(),
    to: isoDateTimeSchema.optional(),
  })
  .strict()
  .superRefine((input, context) => {
    if (!isChronologicalRange(input.from, input.to)) {
      context.addIssue({ code: "custom", message: "Neplatný interval.", path: ["from"] });
    }
  });

const eventRecordSchema = z
  .object({
    description: z.string().nullable(),
    ends_at: isoDateTimeSchema.nullable(),
    id: uuidSchema,
    image: publicMediaRecordSchema.nullable(),
    slug: slugSchema,
    starts_at: isoDateTimeSchema,
    team: z
      .object({ id: uuidSchema, name: z.string().min(1), slug: slugSchema })
      .strict()
      .nullable(),
    title: z.string().min(1),
    venue: z
      .object({ city: z.string().nullable(), id: uuidSchema, name: z.string().min(1) })
      .strict()
      .nullable(),
  })
  .strict();

const eventSelection = `
  id,
  title,
  slug,
  description,
  starts_at,
  ends_at,
  image:media_assets (id, object_path, mime_type, width, height, alt_text),
  team:teams (id, name, slug),
  venue:venues (id, name, city)
`;

export type PublicEventListItemDto = Readonly<{
  description: string | null;
  endsAt: string | null;
  id: string;
  image: ReturnType<typeof toPublicMediaDto> | null;
  slug: string;
  startsAt: string;
  team: z.infer<typeof eventRecordSchema>["team"];
  title: string;
  venue: z.infer<typeof eventRecordSchema>["venue"];
}>;

export async function getPublicEvents(input: unknown = {}) {
  const filters = parseApplicationInput(publicEventListInputSchema, input);
  const range = getPaginationRange(filters);
  const supabase = createSupabasePublicClient();
  let query = supabase
    .from("events")
    .select(eventSelection, { count: "exact" })
    .eq("publication_status", "published")
    .lte("published_at", new Date().toISOString());

  if (filters.teamId) {
    query = query.eq("team_id", filters.teamId);
  }

  if (filters.from) {
    query = query.gte("starts_at", filters.from);
  }

  if (filters.to) {
    query = query.lte("starts_at", filters.to);
  }

  const { data, error, count } = await query
    .order("starts_at", { ascending: filters.sortDirection === "asc" })
    .order("id", { ascending: true })
    .range(range.from, range.to);

  if (error) {
    throw createDataAccessError("events.list_public", error);
  }

  const records = parseDatabaseResponse(eventRecordSchema.array(), data, "events.list_public");
  const total = parseDatabaseResponse(z.number().int().nonnegative(), count, "events.count_public");

  return createPaginatedResult(
    records.map<PublicEventListItemDto>((record) => ({
      description: record.description,
      endsAt: record.ends_at,
      id: record.id,
      image: record.image ? toPublicMediaDto(record.image) : null,
      slug: record.slug,
      startsAt: record.starts_at,
      team: record.team,
      title: record.title,
      venue: record.venue,
    })),
    total,
    filters,
  );
}
