import { z } from "zod";
import { parseClubBody } from "../../features/club/club-presentation.ts";
import {
  isoDateTimeSchema,
  slugSchema,
  uuidSchema as baseUuidSchema,
} from "../../lib/application/contracts.ts";

// These are explicit import projections, not replacements for DB constraints/RLS.
const uuidSchema = baseUuidSchema.transform((v) => v.toLowerCase());
const text = (min: number, max: number) =>
  z
    .string()
    .refine(
      (v) =>
        !v.includes("\u0000") && v === v.trim() && [...v].length >= min && [...v].length <= max,
    );
function hasNoNul(value: unknown): boolean {
  if (typeof value === "string") return !value.includes("\u0000");
  if (Array.isArray(value)) return value.every(hasNoNul);
  if (value !== null && typeof value === "object")
    return Object.entries(value).every(([key, item]) => hasNoNul(key) && hasNoNul(item));
  return true;
}
const time = isoDateTimeSchema.transform((v) => new Date(v).toISOString());
const nullableId = uuidSchema.nullable();
const status = z.enum(["active", "inactive", "archived"]);
const score = z.number().int().min(0).max(32767).nullable();
const publication = {
  publication_status: z.enum(["draft", "published", "archived"]),
  published_at: time.nullable(),
};

export const matchSchema = z.strictObject({
  id: uuidSchema,
  slug: slugSchema.refine((v) => v !== "archiv"),
  team_season_id: uuidSchema,
  opponent_id: uuidSchema,
  competition_edition_id: uuidSchema,
  venue_id: nullableId,
  kickoff_at: time,
  club_side: z.enum(["home", "away"]),
  status: z.enum(["scheduled", "postponed", "cancelled", "played", "abandoned"]),
  home_score: score,
  away_score: score,
  halftime_home_score: score,
  halftime_away_score: score,
  external_id: text(1, 200).nullable(),
  public_note: text(0, 5000).nullable(),
  is_public: z.boolean(),
});

export const articleSchema = z.strictObject({
  id: uuidSchema,
  slug: slugSchema,
  title: text(3, 180),
  excerpt: text(20, 500),
  body: z.json().refine((v) => v !== null && typeof v === "object" && hasNoNul(v)),
  ...publication,
  author_profile_id: nullableId,
  category_id: uuidSchema,
  cover_media_id: nullableId,
  team_id: nullableId,
  match_id: nullableId,
  meta_title: text(0, 70).nullable(),
  meta_description: text(0, 170).nullable(),
});

export const mediaSchema = z.strictObject({
  id: uuidSchema,
  bucket_id: z.enum(["club-originals", "club-public"]),
  object_path: z
    .string()
    .max(500)
    .regex(/^[a-zA-Z0-9_-]+(?:\/[a-zA-Z0-9_-]+)*\/[a-zA-Z0-9_-]+\.[a-zA-Z0-9]+$/u),
  original_filename: text(1, 255).refine((v) => !/[\\/\u0000-\u001f]/u.test(v)),
  mime_type: z.enum(["image/jpeg", "image/png", "image/webp", "image/avif", "image/svg+xml"]),
  size_bytes: z.number().int().min(1).max(26214400),
  width: z.number().int().min(1).max(2147483647).nullable(),
  height: z.number().int().min(1).max(2147483647).nullable(),
  alt_text: text(0, 300).nullable(),
  source_note: text(0, 500).nullable(),
  uploaded_by: nullableId,
  status,
});

export const gallerySchema = z.strictObject({
  id: uuidSchema,
  slug: slugSchema,
  title: text(3, 180),
  description: text(0, 10000).nullable(),
  ...publication,
  cover_media_id: nullableId,
  team_id: nullableId,
  match_id: nullableId,
});

export const galleryMediaSchema = z.strictObject({
  gallery_id: uuidSchema,
  media_id: uuidSchema,
  display_order: z.number().int().min(0).max(2147483647),
  alt_text: text(0, 300).nullable(),
});

export const tables = [
  "media_assets",
  "matches",
  "articles",
  "galleries",
  "gallery_media",
] as const;
export type Table = (typeof tables)[number];
const recordsSchema = z.strictObject({
  media_assets: z.array(mediaSchema).max(10000),
  matches: z.array(matchSchema).max(10000),
  articles: z.array(articleSchema).max(10000),
  galleries: z.array(gallerySchema).max(10000),
  gallery_media: z.array(galleryMediaSchema).max(10000),
});

const approval = z.strictObject({
  id: uuidSchema,
  approval_ref: slugSchema,
  approved_at: time,
});
const officialUrl = z
  .url()
  .max(2048)
  .refine((value) => {
    const url = new URL(value);
    return (
      url.protocol === "https:" &&
      ["www.fotbal.cz", "fotbal.cz"].includes(url.hostname) &&
      !url.username &&
      !url.password &&
      !url.port &&
      url.pathname.startsWith("/souteze/")
    );
  });

export const batchSchema = z.strictObject({
  schema_version: z.literal(1),
  batch_id: slugSchema,
  target: slugSchema,
  prepared_at: time,
  records: recordsSchema,
  evidence: z.strictObject({
    matches: z.array(approval.extend({ source_url: officialUrl, verified_at: time })).max(500),
    articles: z.array(approval).max(500),
    galleries: z.array(approval).max(500),
    media_assets: z
      .array(
        approval.extend({
          sha256: z.string().regex(/^[a-f0-9]{64}$/u),
          rights_ref: slugSchema,
          restrictions_reviewed: z.literal(true),
          original_media_id: nullableId,
          metadata_stripped: z.boolean(),
        }),
      )
      .max(500),
  }),
});

const reference = { id: uuidSchema };
export const snapshotSchema = z.strictObject({
  schema_version: z.literal(2),
  target: slugSchema,
  environment: z.enum(["local", "preview"]),
  captured_at: time,
  export_ref: slugSchema,
  scope: z.literal("complete-admin-export"),
  records: recordsSchema,
  catalogue: z.strictObject({
    profiles: z.array(z.strictObject(reference)).max(10000),
    teams: z.array(z.strictObject({ ...reference, slug: slugSchema, status })).max(10000),
    seasons: z
      .array(
        z.strictObject({
          ...reference,
          slug: slugSchema,
          starts_on: z.iso.date(),
          ends_on: z.iso.date(),
          status,
        }),
      )
      .max(10000),
    team_seasons: z
      .array(
        z.strictObject({
          ...reference,
          team_id: uuidSchema,
          season_id: uuidSchema,
          is_active: z.boolean(),
        }),
      )
      .max(10000),
    competition_editions: z
      .array(z.strictObject({ ...reference, season_id: uuidSchema, status }))
      .max(10000),
    competition_team_entries: z
      .array(
        z.strictObject({
          ...reference,
          competition_edition_id: uuidSchema,
          team_season_id: uuidSchema,
        }),
      )
      .max(10000),
    opponents: z.array(z.strictObject({ ...reference, name: text(2, 150), status })).max(10000),
    venues: z.array(z.strictObject({ ...reference, slug: slugSchema, status })).max(10000),
    article_categories: z
      .array(z.strictObject({ ...reference, slug: slugSchema, is_active: z.boolean() }))
      .max(10000),
  }),
});

export function hasValidArticleBody(body: unknown) {
  return parseClubBody(body).status === "ready";
}
export type Batch = z.infer<typeof batchSchema>;
export type Snapshot = z.infer<typeof snapshotSchema>;
export type Records = Snapshot["records"];
