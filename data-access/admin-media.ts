import "server-only";

import type { SupabaseClient } from "@supabase/supabase-js";

import type { Database } from "@/lib/supabase/database.types";

export const ADMIN_MEDIA_PAGE_SIZE = 24;

export type AdminMediaTarget =
  "homepage_hero_desktop" | "homepage_hero_mobile" | "player_photo" | "partner_logo";
export type AdminMediaStatus = "active" | "archived";

export type AdminMediaListQuery = Readonly<{
  q: string;
  status: "all" | AdminMediaStatus;
  target: "all" | AdminMediaTarget;
  page: number;
}>;

export type AdminMediaRow = Database["public"]["Tables"]["media_assets"]["Row"];

export type AdminMediaListResult = Readonly<{
  rows: AdminMediaRow[];
  count: number | null;
  error: boolean;
}>;

export type MediaReferenceSummary = Readonly<{
  known: boolean;
  labelsByMediaId: Readonly<Record<string, readonly string[]>>;
}>;

const mediaSelection =
  "id, bucket_id, object_path, original_object_path, original_filename, original_mime_type, usage_target, mime_type, size_bytes, width, height, alt_text, source_note, rights_status, rights_holder, status, uploaded_by, created_at, updated_at" as const;

export async function listAdminMediaAssets(
  supabase: SupabaseClient<Database>,
  query: AdminMediaListQuery,
): Promise<AdminMediaListResult> {
  const from = (query.page - 1) * ADMIN_MEDIA_PAGE_SIZE;
  let request = supabase
    .from("media_assets")
    .select(mediaSelection, { count: "exact" })
    .order("created_at", { ascending: false })
    .order("id", { ascending: false });

  if (query.q) request = request.ilike("original_filename", `%${escapeLike(query.q)}%`);
  if (query.status !== "all") request = request.eq("status", query.status);
  if (query.target !== "all") request = request.eq("usage_target", query.target);

  const { data, count, error } = await request.range(from, from + ADMIN_MEDIA_PAGE_SIZE - 1);
  return {
    rows: data ?? [],
    count,
    error: Boolean(error),
  };
}

/**
 * Call only after `media.manage` has been checked. The service client reads only
 * media IDs and foreign-key IDs to give the UI a complete, fail-closed usage
 * summary across tables with different admin read capabilities.
 */
export async function summarizeAdminMediaReferences(
  adminClient: SupabaseClient<Database>,
  mediaIds: readonly string[],
): Promise<MediaReferenceSummary> {
  const labelsByMediaId: Record<string, string[]> = Object.fromEntries(
    mediaIds.map((mediaId) => [mediaId, []]),
  );
  if (mediaIds.length === 0) return { known: true, labelsByMediaId };

  const results = await Promise.all([
    adminClient
      .from("teams")
      .select("id, default_image_media_id")
      .in("default_image_media_id", [...mediaIds]),
    adminClient
      .from("team_seasons")
      .select("id, image_media_id")
      .in("image_media_id", [...mediaIds]),
    adminClient
      .from("players")
      .select("id, photo_media_id")
      .in("photo_media_id", [...mediaIds]),
    adminClient
      .from("staff_members")
      .select("id, photo_media_id")
      .in("photo_media_id", [...mediaIds]),
    adminClient
      .from("opponents")
      .select("id, crest_media_id")
      .in("crest_media_id", [...mediaIds]),
    adminClient
      .from("articles")
      .select("id, cover_media_id")
      .in("cover_media_id", [...mediaIds]),
    adminClient
      .from("galleries")
      .select("id, cover_media_id")
      .in("cover_media_id", [...mediaIds]),
    adminClient
      .from("gallery_media")
      .select("media_id")
      .in("media_id", [...mediaIds]),
    adminClient
      .from("partners")
      .select("id, logo_media_id")
      .in("logo_media_id", [...mediaIds]),
    adminClient
      .from("events")
      .select("id, image_media_id")
      .in("image_media_id", [...mediaIds]),
    adminClient
      .from("site_settings")
      .select("favicon_media_id")
      .eq("singleton", true)
      .in("favicon_media_id", [...mediaIds]),
    adminClient
      .from("homepage_versions")
      .select("id, desktop_media_id")
      .in("desktop_media_id", [...mediaIds]),
    adminClient
      .from("homepage_versions")
      .select("id, mobile_media_id")
      .in("mobile_media_id", [...mediaIds]),
  ]);

  const labels = [
    "výchozí obrázek týmu",
    "soupiska týmu",
    "hráč",
    "vedení klubu",
    "soupeř",
    "aktualita",
    "galerie",
    "fotografie v galerii",
    "partner",
    "událost",
    "nastavení webu",
    "desktopová verze úvodní stránky",
    "mobilní verze úvodní stránky",
  ] as const;
  let known = true;

  results.forEach((result, index) => {
    if (result.error) {
      known = false;
      return;
    }
    for (const row of result.data ?? []) {
      for (const [field, value] of Object.entries(row)) {
        if (field === "id" || typeof value !== "string") continue;
        labelsByMediaId[value]?.push(labels[index] ?? "jiný záznam");
      }
    }
  });

  for (const mediaId of mediaIds) {
    labelsByMediaId[mediaId] = [...new Set(labelsByMediaId[mediaId])];
  }

  return { known, labelsByMediaId };
}

function escapeLike(value: string) {
  return value.replace(/[\\%_]/gu, "\\$&");
}
