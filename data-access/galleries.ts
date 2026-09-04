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
  createNotFoundError,
  parseApplicationInput,
  parseDatabaseResponse,
} from "@/lib/application/errors";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export const publicGalleryListInputSchema = paginationInputSchema
  .extend({
    from: isoDateTimeSchema.optional(),
    matchId: uuidSchema.optional(),
    sortDirection: sortDirectionSchema.default("desc"),
    teamId: uuidSchema.optional(),
    to: isoDateTimeSchema.optional(),
  })
  .strict()
  .superRefine((input, context) => {
    if (!isChronologicalRange(input.from, input.to)) {
      context.addIssue({ code: "custom", message: "Neplatný interval.", path: ["from"] });
    }
  });

const publicGalleryRecordSchema = z
  .object({
    cover_media: publicMediaRecordSchema.nullable(),
    description: z.string().nullable(),
    id: uuidSchema,
    match_id: uuidSchema.nullable(),
    published_at: isoDateTimeSchema,
    slug: slugSchema,
    team_id: uuidSchema.nullable(),
    title: z.string().min(1),
  })
  .strict();

const galleryMediaRecordSchema = z
  .object({
    alt_text: z.string().nullable(),
    display_order: z.number().int().nonnegative(),
    media: publicMediaRecordSchema,
  })
  .strict();

const publicGallerySelection = `
  id,
  title,
  slug,
  description,
  published_at,
  team_id,
  match_id,
  cover_media:media_assets!galleries_cover_media_id_fkey (
    id,
    object_path,
    mime_type,
    width,
    height,
    alt_text
  )
`;

export type PublicGalleryListItemDto = Readonly<{
  cover: ReturnType<typeof toPublicMediaDto> | null;
  description: string | null;
  id: string;
  matchId: string | null;
  publishedAt: string;
  slug: string;
  teamId: string | null;
  title: string;
}>;

function toPublicGalleryListItemDto(
  record: z.infer<typeof publicGalleryRecordSchema>,
): PublicGalleryListItemDto {
  return {
    cover: record.cover_media ? toPublicMediaDto(record.cover_media) : null,
    description: record.description,
    id: record.id,
    matchId: record.match_id,
    publishedAt: record.published_at,
    slug: record.slug,
    teamId: record.team_id,
    title: record.title,
  };
}

export async function getPublicGalleries(input: unknown = {}) {
  const filters = parseApplicationInput(publicGalleryListInputSchema, input);
  const range = getPaginationRange(filters);
  const supabase = await createSupabaseServerClient();
  let query = supabase
    .from("galleries")
    .select(publicGallerySelection, { count: "exact" })
    .eq("publication_status", "published")
    .lte("published_at", new Date().toISOString());

  if (filters.teamId) {
    query = query.eq("team_id", filters.teamId);
  }

  if (filters.matchId) {
    query = query.eq("match_id", filters.matchId);
  }

  if (filters.from) {
    query = query.gte("published_at", filters.from);
  }

  if (filters.to) {
    query = query.lte("published_at", filters.to);
  }

  const { data, error, count } = await query
    .order("published_at", { ascending: filters.sortDirection === "asc" })
    .order("id", { ascending: true })
    .range(range.from, range.to);

  if (error) {
    throw createDataAccessError("galleries.list_public", error);
  }

  const records = parseDatabaseResponse(
    publicGalleryRecordSchema.array(),
    data,
    "galleries.list_public",
  );
  const total = parseDatabaseResponse(
    z.number().int().nonnegative(),
    count,
    "galleries.count_public",
  );

  return createPaginatedResult(records.map(toPublicGalleryListItemDto), total, filters);
}

export async function getPublicGalleryBySlug(input: unknown) {
  const filters = parseApplicationInput(
    paginationInputSchema.extend({ slug: slugSchema }).strict(),
    input,
  );
  const range = getPaginationRange(filters);
  const supabase = await createSupabaseServerClient();
  const { data: galleryData, error: galleryError } = await supabase
    .from("galleries")
    .select(publicGallerySelection)
    .eq("slug", filters.slug)
    .eq("publication_status", "published")
    .lte("published_at", new Date().toISOString())
    .maybeSingle();

  if (galleryError) {
    throw createDataAccessError("galleries.get_public_by_slug", galleryError);
  }

  if (!galleryData) {
    throw createNotFoundError("Galerie nebyla nalezena.");
  }

  const gallery = parseDatabaseResponse(
    publicGalleryRecordSchema,
    galleryData,
    "galleries.get_public_by_slug",
  );
  const {
    data: mediaData,
    error: mediaError,
    count,
  } = await supabase
    .from("gallery_media")
    .select(
      "display_order, alt_text, media:media_assets!inner (id, object_path, mime_type, width, height, alt_text)",
      { count: "exact" },
    )
    .eq("gallery_id", gallery.id)
    .eq("media.bucket_id", "club-public")
    .eq("media.status", "active")
    .order("display_order", { ascending: true })
    .order("media_id", { ascending: true })
    .range(range.from, range.to);

  if (mediaError) {
    throw createDataAccessError("galleries.list_public_media", mediaError);
  }

  const mediaRecords = parseDatabaseResponse(
    galleryMediaRecordSchema.array(),
    mediaData,
    "galleries.list_public_media",
  );
  const total = parseDatabaseResponse(
    z.number().int().nonnegative(),
    count,
    "galleries.count_public_media",
  );

  return {
    ...toPublicGalleryListItemDto(gallery),
    media: createPaginatedResult(
      mediaRecords.map((item) => ({
        ...toPublicMediaDto(item.media),
        altText: item.alt_text ?? item.media.alt_text,
        displayOrder: item.display_order,
      })),
      total,
      filters,
    ),
  };
}
