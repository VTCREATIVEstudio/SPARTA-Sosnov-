import "server-only";

import { z } from "zod";

import { publicMediaRecordSchema } from "@/features/media/public-media";
import {
  createPaginatedResult,
  getPaginationRange,
  isoDateTimeSchema,
  paginationInputSchema,
  slugSchema,
} from "@/lib/application/contracts";
import {
  createDataAccessError,
  createNotFoundError,
  parseApplicationInput,
  parseDatabaseResponse,
} from "@/lib/application/errors";
import { createSupabasePublicClient } from "@/lib/supabase/public";

const publicGalleryMediaRecordSchema = z
  .object({
    alt_text: z.string().nullable(),
    display_order: z.number().int().nonnegative(),
    media: publicMediaRecordSchema
      .extend({ bucket_id: z.literal("club-public"), status: z.literal("active") })
      .nullable(),
  })
  .strict();

const publicGalleryRecordSchema = z
  .object({
    description: z.string().nullable(),
    gallery_media: z.array(publicGalleryMediaRecordSchema),
    published_at: isoDateTimeSchema,
    slug: slugSchema,
    title: z.string().min(3).max(180),
  })
  .strict();

const publicGalleryListRecordSchema = publicGalleryRecordSchema.extend({
  gallery_media: z.array(publicGalleryMediaRecordSchema).min(1),
});

const publicGalleryMediaSelection = `
  display_order,
  alt_text,
  media:media_assets!inner (
    id,
    alt_text,
    height,
    mime_type,
    object_path,
    width,
    bucket_id,
    status
  )
`;

const publicGalleryListSelection = `
  title,
  slug,
  description,
  published_at,
  gallery_media!inner (${publicGalleryMediaSelection})
`;

const publicGalleryDetailSelection = `
  title,
  slug,
  description,
  published_at,
  gallery_media (${publicGalleryMediaSelection})
`;

export type PublicGalleryPhotoDto = Readonly<{
  altText: string;
  height: number | null;
  id: string;
  mimeType: z.infer<typeof publicMediaRecordSchema>["mime_type"];
  objectPath: string;
  width: number | null;
}>;

export type PublicGalleryListItemDto = Readonly<{
  cover: PublicGalleryPhotoDto;
  description: string | null;
  publishedAt: string;
  slug: string;
  title: string;
}>;

export type PublicGalleryDetailDto = Omit<PublicGalleryListItemDto, "cover"> &
  Readonly<{ cover: PublicGalleryPhotoDto | null; photos: readonly PublicGalleryPhotoDto[] }>;

function toGalleryPhoto(
  record: z.infer<typeof publicGalleryMediaRecordSchema>,
): PublicGalleryPhotoDto | null {
  const media = record.media;
  if (!media || media.bucket_id !== "club-public" || media.status !== "active") return null;
  return {
    altText: record.alt_text?.trim() || media.alt_text?.trim() || "",
    height: media.height,
    id: media.id,
    mimeType: media.mime_type,
    objectPath: media.object_path,
    width: media.width,
  };
}

function toGalleryPhotos(records: readonly z.infer<typeof publicGalleryMediaRecordSchema>[]) {
  return records
    .toSorted((left, right) => left.display_order - right.display_order)
    .flatMap((record) => {
      const photo = toGalleryPhoto(record);
      return photo ? [photo] : [];
    });
}

function toPublicGalleryListItemDto(
  record: z.infer<typeof publicGalleryListRecordSchema>,
): PublicGalleryListItemDto {
  const [cover] = toGalleryPhotos(record.gallery_media);
  if (!cover) throw new Error("Galerie nemá veřejně dostupnou fotografii.");
  return {
    cover,
    description: record.description,
    publishedAt: record.published_at,
    slug: record.slug,
    title: record.title,
  };
}

export async function getPublicGalleries(input: unknown = {}) {
  const pagination = parseApplicationInput(paginationInputSchema, input);
  const range = getPaginationRange(pagination);
  const now = new Date().toISOString();
  const query = createSupabasePublicClient()
    .from("galleries")
    .select(publicGalleryListSelection, { count: "exact" })
    .eq("publication_status", "published")
    .lte("published_at", now)
    .order("published_at", { ascending: false })
    .order("id", { ascending: true })
    .order("display_order", { ascending: true, referencedTable: "gallery_media" })
    .limit(1, { referencedTable: "gallery_media" })
    .range(range.from, range.to);

  const { data, error, count } = await query;
  if (error) throw createDataAccessError("galleries.list_public", error);

  const records = parseDatabaseResponse(
    publicGalleryListRecordSchema.array(),
    data,
    "galleries.list_public",
  );
  const total = parseDatabaseResponse(
    z.number().int().nonnegative(),
    count,
    "galleries.count_public",
  );
  return createPaginatedResult(records.map(toPublicGalleryListItemDto), total, pagination);
}

export async function getPublicGalleryBySlug(input: unknown): Promise<PublicGalleryDetailDto> {
  const slug = parseApplicationInput(slugSchema, input);
  const { data, error } = await createSupabasePublicClient()
    .from("galleries")
    .select(publicGalleryDetailSelection)
    .eq("slug", slug)
    .eq("publication_status", "published")
    .lte("published_at", new Date().toISOString())
    .order("display_order", { ascending: true, referencedTable: "gallery_media" })
    .maybeSingle();

  if (error) throw createDataAccessError("galleries.get_public_by_slug", error);
  if (!data) throw createNotFoundError("Galerie nebyla nalezena.");

  const record = parseDatabaseResponse(
    publicGalleryRecordSchema,
    data,
    "galleries.get_public_by_slug",
  );
  const photos = toGalleryPhotos(record.gallery_media);
  const cover = photos[0] ?? null;
  return {
    cover,
    description: record.description,
    photos,
    publishedAt: record.published_at,
    slug: record.slug,
    title: record.title,
  };
}

export async function getPublicGallerySitemapPage(page: number) {
  return getPublicGalleries({ page, pageSize: 100 });
}
