import "server-only";

import { z } from "zod";

import { publicMediaRecordSchema, toPublicMediaDto } from "@/features/media/public-media";
import { slugSchema, uuidSchema } from "@/lib/application/contracts";
import {
  createDataAccessError,
  createNotFoundError,
  parseApplicationInput,
  parseDatabaseResponse,
} from "@/lib/application/errors";
import { createSupabasePublicClient } from "@/lib/supabase/public";

const clubPageRecordSchema = z
  .object({
    body: z.json(),
    id: uuidSchema,
    meta_description: z.string().nullable(),
    meta_title: z.string().nullable(),
    page_key: z.enum(["about", "history"]),
    published_at: z.iso.datetime({ offset: true }),
    slug: slugSchema,
    title: z.string().min(1),
  })
  .strict();

const siteSettingsRecordSchema = z
  .object({
    contact: z.record(z.string(), z.json()),
    default_meta_description: z.string(),
    default_meta_title: z.string(),
    favicon: publicMediaRecordSchema.nullable(),
    featured_article_id: uuidSchema.nullable(),
    featured_gallery_id: uuidSchema.nullable(),
    founded_year: z.number().int().nullable(),
    official_name: z.string().min(1),
    social_links: z.array(z.json()),
  })
  .strict();

export async function getPublicClubPageBySlug(input: unknown) {
  const slug = parseApplicationInput(slugSchema, input);
  return getPublicClubPage("slug", slug);
}

export async function getPublicClubPageByKey(input: unknown) {
  const pageKey = parseApplicationInput(z.enum(["about", "history"]), input);
  return getPublicClubPage("page_key", pageKey);
}

async function getPublicClubPage(column: "slug" | "page_key", value: string) {
  const supabase = createSupabasePublicClient();
  const { data, error } = await supabase
    .from("club_pages")
    .select("id, page_key, title, slug, body, published_at, meta_title, meta_description")
    .eq(column, value)
    .eq("publication_status", "published")
    .lte("published_at", new Date().toISOString())
    .maybeSingle();

  if (error) {
    throw createDataAccessError("site.get_public_club_page", error);
  }

  if (!data) {
    throw createNotFoundError("Klubová stránka nebyla nalezena.");
  }

  const record = parseDatabaseResponse(clubPageRecordSchema, data, "site.get_public_club_page");

  return {
    body: record.body,
    id: record.id,
    metaDescription: record.meta_description,
    metaTitle: record.meta_title,
    pageKey: record.page_key,
    publishedAt: record.published_at,
    slug: record.slug,
    title: record.title,
  } as const;
}

export type PublicClubPageDto = Awaited<ReturnType<typeof getPublicClubPageByKey>>;

export type PublicSiteSettingsDto = Readonly<{
  contact: z.infer<typeof siteSettingsRecordSchema>["contact"];
  defaultMetaDescription: string;
  defaultMetaTitle: string;
  favicon: ReturnType<typeof toPublicMediaDto> | null;
  featuredArticleId: string | null;
  featuredGalleryId: string | null;
  foundedYear: number | null;
  officialName: string;
  socialLinks: z.infer<typeof siteSettingsRecordSchema>["social_links"];
}>;

export async function getPublicSiteSettings(): Promise<PublicSiteSettingsDto> {
  const supabase = createSupabasePublicClient();
  const { data, error } = await supabase
    .from("site_settings")
    .select(
      `
        official_name,
        founded_year,
        default_meta_title,
        default_meta_description,
        contact,
        social_links,
        featured_article_id,
        featured_gallery_id,
        favicon:media_assets (id, object_path, mime_type, width, height, alt_text)
      `,
    )
    .eq("singleton", true)
    .maybeSingle();

  if (error) {
    throw createDataAccessError("site.get_public_settings", error);
  }

  if (!data) {
    throw createNotFoundError("Globální nastavení webu nebylo nalezeno.");
  }

  const record = parseDatabaseResponse(siteSettingsRecordSchema, data, "site.get_public_settings");

  return {
    contact: record.contact,
    defaultMetaDescription: record.default_meta_description,
    defaultMetaTitle: record.default_meta_title,
    favicon: record.favicon ? toPublicMediaDto(record.favicon) : null,
    featuredArticleId: record.featured_article_id,
    featuredGalleryId: record.featured_gallery_id,
    foundedYear: record.founded_year,
    officialName: record.official_name,
    socialLinks: record.social_links,
  } as const;
}
