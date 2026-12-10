import "server-only";

import { z } from "zod";

import { publicMediaRecordSchema, toPublicMediaDto } from "@/features/media/public-media";
import { createDataAccessError, parseDatabaseResponse } from "@/lib/application/errors";
import { createSupabasePublicClient } from "@/lib/supabase/public";

const homepageVersionRecordSchema = z
  .object({
    cta_href: z.enum(["/klub", "/zapasy", "/kontakt", "/tym/a-tym"]),
    cta_label: z.string().min(2).max(40),
    desktop_media: publicMediaRecordSchema,
    eyebrow: z.string().min(3).max(80),
    id: z.uuid(),
    lead: z.string().min(10).max(300),
    mobile_media: publicMediaRecordSchema.nullable(),
    published_at: z.iso.datetime({ offset: true }),
    title: z.string().min(3).max(80),
    version_number: z.number().int().positive(),
  })
  .strict();

export type PublicHomepageVersionDto = Readonly<{
  copy: Readonly<{
    ctaHref: z.infer<typeof homepageVersionRecordSchema>["cta_href"];
    ctaLabel: string;
    eyebrow: string;
    lead: string;
    title: string;
  }>;
  desktopMedia: ReturnType<typeof toPublicMediaDto>;
  id: string;
  mobileMedia: ReturnType<typeof toPublicMediaDto> | null;
  publishedAt: string;
  versionNumber: number;
}>;

export async function getPublicHomepageVersion(): Promise<PublicHomepageVersionDto | null> {
  const supabase = createSupabasePublicClient();
  const { data, error } = await supabase
    .from("homepage_versions")
    .select(
      `id, version_number, eyebrow, title, lead, cta_label, cta_href, published_at,
       desktop_media:media_assets!homepage_versions_desktop_media_id_fkey (id, object_path, mime_type, width, height, alt_text),
       mobile_media:media_assets!homepage_versions_mobile_media_id_fkey (id, object_path, mime_type, width, height, alt_text)`,
    )
    .eq("version_status", "published")
    .lte("published_at", new Date().toISOString())
    .maybeSingle();

  if (error) throw createDataAccessError("homepage.get_public_version", error);
  if (!data) return null;

  const record = parseDatabaseResponse(
    homepageVersionRecordSchema,
    data,
    "homepage.get_public_version",
  );
  return {
    copy: {
      ctaHref: record.cta_href,
      ctaLabel: record.cta_label,
      eyebrow: record.eyebrow,
      lead: record.lead,
      title: record.title,
    },
    desktopMedia: toPublicMediaDto(record.desktop_media),
    id: record.id,
    mobileMedia: record.mobile_media ? toPublicMediaDto(record.mobile_media) : null,
    publishedAt: record.published_at,
    versionNumber: record.version_number,
  } as const;
}
