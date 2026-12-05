import "server-only";

import { z } from "zod";

import { publicMediaRecordSchema } from "@/features/media/public-media";
import { parseClubBody } from "@/features/club/club-presentation";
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
  ApplicationError,
  createDataAccessError,
  createNotFoundError,
  parseApplicationInput,
  parseDatabaseResponse,
} from "@/lib/application/errors";
import { createSupabasePublicClient } from "@/lib/supabase/public";

export const publicArticleListInputSchema = paginationInputSchema
  .extend({
    categoryId: uuidSchema.optional(),
    from: isoDateTimeSchema.optional(),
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

const publicArticleCategorySchema = z
  .object({ name: z.string().min(1), slug: slugSchema })
  .strict();
const publicArticleCoverSchema = publicMediaRecordSchema;

const publicArticleListRecordSchema = z
  .object({
    category: publicArticleCategorySchema,
    cover_media: publicArticleCoverSchema.nullable(),
    body: z.json(),
    excerpt: z.string().min(1),
    published_at: isoDateTimeSchema,
    slug: slugSchema,
    title: z.string().min(1),
  })
  .strict();

const publicArticleDetailRecordSchema = publicArticleListRecordSchema.extend({
  body: z.json(),
  match: z
    .object({
      slug: slugSchema,
      team_name_snapshot: z.string(),
      opponent_name_snapshot: z.string(),
    })
    .nullable(),
  meta_description: z.string().nullable(),
  meta_title: z.string().nullable(),
  team: z.object({ name: z.string(), slug: slugSchema }).nullable(),
});

const publicArticleSitemapRecordSchema = z
  .object({
    body: z.json(),
    category: z.object({ slug: slugSchema }),
    published_at: isoDateTimeSchema,
    slug: slugSchema,
  })
  .strict();

const publicArticleListSelection = `
  title,
  slug,
  excerpt,
  published_at,
  body,
  category:article_categories!inner (name, slug),
  cover_media:media_assets (id, object_path, mime_type, width, height, alt_text)
`;

const publicArticleDetailSelection = `
  ${publicArticleListSelection},
  meta_title,
  meta_description,
  team:teams (name, slug),
  match:matches (slug, team_name_snapshot, opponent_name_snapshot)
`;

export type PublicArticleListItemDto = Readonly<{
  category: Readonly<{ name: string; slug: string }>;
  cover: Readonly<{
    altText: string | null;
    height: number | null;
    id: string;
    mimeType: z.infer<typeof publicArticleCoverSchema>["mime_type"];
    objectPath: string;
    width: number | null;
  }> | null;
  excerpt: string;
  publishedAt: string;
  slug: string;
  title: string;
}>;

export type PublicArticleDetailDto = PublicArticleListItemDto &
  Readonly<{
    body: z.infer<typeof publicArticleDetailRecordSchema>["body"];
    match: Readonly<{ slug: string; label: string }> | null;
    metaDescription: string | null;
    metaTitle: string | null;
    team: Readonly<{ name: string; slug: string }> | null;
  }>;

function toPublicArticleListItemDto(
  record: z.infer<typeof publicArticleListRecordSchema>,
): PublicArticleListItemDto {
  return {
    category: record.category,
    cover: record.cover_media
      ? {
          altText: record.cover_media.alt_text,
          height: record.cover_media.height,
          id: record.cover_media.id,
          mimeType: record.cover_media.mime_type,
          objectPath: record.cover_media.object_path,
          width: record.cover_media.width,
        }
      : null,
    excerpt: record.excerpt,
    publishedAt: record.published_at,
    slug: record.slug,
    title: record.title,
  };
}

export async function getPublicArticles(input: unknown = {}) {
  const filters = parseApplicationInput(publicArticleListInputSchema, input);
  const range = getPaginationRange(filters);
  const supabase = createSupabasePublicClient();
  const now = new Date().toISOString();
  let query = supabase
    .from("articles")
    .select(publicArticleListSelection, { count: "exact" })
    .eq("publication_status", "published")
    .lte("published_at", now);

  if (filters.categoryId) {
    query = query.eq("category_id", filters.categoryId);
  }

  if (filters.teamId) {
    query = query.eq("team_id", filters.teamId);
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
    throw createDataAccessError("articles.list_public", error);
  }

  const records = parseDatabaseResponse(
    publicArticleListRecordSchema.array(),
    data,
    "articles.list_public",
  );
  if (records.some((record) => parseClubBody(record.body).status !== "ready")) {
    throw new ApplicationError("INVALID_DATA", "Načtená data mají neočekávaný formát.");
  }
  const total = parseDatabaseResponse(
    z.number().int().nonnegative(),
    count,
    "articles.count_public",
  );

  return createPaginatedResult(records.map(toPublicArticleListItemDto), total, filters);
}

export async function getPublicArticleBySlug(input: unknown): Promise<PublicArticleDetailDto> {
  const slug = parseApplicationInput(slugSchema, input);
  const supabase = createSupabasePublicClient();
  const { data, error } = await supabase
    .from("articles")
    .select(publicArticleDetailSelection)
    .eq("slug", slug)
    .eq("publication_status", "published")
    .lte("published_at", new Date().toISOString())
    .maybeSingle();

  if (error) {
    throw createDataAccessError("articles.get_public_by_slug", error);
  }

  if (!data) {
    throw createNotFoundError("Článek nebyl nalezen.");
  }

  const record = parseDatabaseResponse(
    publicArticleDetailRecordSchema,
    data,
    "articles.get_public_by_slug",
  );

  return {
    ...toPublicArticleListItemDto(record),
    body: record.body,
    match: record.match
      ? {
          slug: record.match.slug,
          label: `${record.match.team_name_snapshot} – ${record.match.opponent_name_snapshot}`,
        }
      : null,
    metaDescription: record.meta_description,
    metaTitle: record.meta_title,
    team: record.team,
  };
}

export async function getPublicArticleSitemapPage(page: number) {
  const pagination = parseApplicationInput(paginationInputSchema, { page, pageSize: 100 });
  const range = getPaginationRange(pagination);
  const { data, error, count } = await createSupabasePublicClient()
    .from("articles")
    .select("slug, published_at, body, category:article_categories!inner (slug)", {
      count: "exact",
    })
    .eq("publication_status", "published")
    .lte("published_at", new Date().toISOString())
    .order("published_at", { ascending: false })
    .order("id", { ascending: true })
    .range(range.from, range.to);
  if (error) throw createDataAccessError("articles.sitemap_public", error);
  const records = parseDatabaseResponse(
    publicArticleSitemapRecordSchema.array(),
    data,
    "articles.sitemap_public",
  );
  const total = parseDatabaseResponse(
    z.number().int().nonnegative(),
    count,
    "articles.sitemap_count_public",
  );
  return createPaginatedResult(records, total, pagination);
}
