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
  .object({ id: uuidSchema, name: z.string().min(1), slug: slugSchema })
  .strict();

const publicArticleListRecordSchema = z
  .object({
    category: publicArticleCategorySchema,
    cover_media: publicMediaRecordSchema.nullable(),
    excerpt: z.string().min(1),
    id: uuidSchema,
    published_at: isoDateTimeSchema,
    slug: slugSchema,
    title: z.string().min(1),
  })
  .strict();

const publicArticleDetailRecordSchema = publicArticleListRecordSchema.extend({
  body: z.json(),
  match_id: uuidSchema.nullable(),
  meta_description: z.string().nullable(),
  meta_title: z.string().nullable(),
  team_id: uuidSchema.nullable(),
});

const publicArticleListSelection = `
  id,
  title,
  slug,
  excerpt,
  published_at,
  category:article_categories!inner (id, name, slug),
  cover_media:media_assets (id, object_path, mime_type, width, height, alt_text)
`;

const publicArticleDetailSelection = `
  ${publicArticleListSelection},
  body,
  meta_title,
  meta_description,
  team_id,
  match_id
`;

export type PublicArticleListItemDto = Readonly<{
  category: Readonly<{ id: string; name: string; slug: string }>;
  cover: ReturnType<typeof toPublicMediaDto> | null;
  excerpt: string;
  id: string;
  publishedAt: string;
  slug: string;
  title: string;
}>;

export type PublicArticleDetailDto = PublicArticleListItemDto &
  Readonly<{
    body: z.infer<typeof publicArticleDetailRecordSchema>["body"];
    matchId: string | null;
    metaDescription: string | null;
    metaTitle: string | null;
    teamId: string | null;
  }>;

function toPublicArticleListItemDto(
  record: z.infer<typeof publicArticleListRecordSchema>,
): PublicArticleListItemDto {
  return {
    category: record.category,
    cover: record.cover_media ? toPublicMediaDto(record.cover_media) : null,
    excerpt: record.excerpt,
    id: record.id,
    publishedAt: record.published_at,
    slug: record.slug,
    title: record.title,
  };
}

export async function getPublicArticles(input: unknown = {}) {
  const filters = parseApplicationInput(publicArticleListInputSchema, input);
  const range = getPaginationRange(filters);
  const supabase = await createSupabaseServerClient();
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
  const total = parseDatabaseResponse(
    z.number().int().nonnegative(),
    count,
    "articles.count_public",
  );

  return createPaginatedResult(records.map(toPublicArticleListItemDto), total, filters);
}

export async function getPublicArticleBySlug(input: unknown): Promise<PublicArticleDetailDto> {
  const slug = parseApplicationInput(slugSchema, input);
  const supabase = await createSupabaseServerClient();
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
    matchId: record.match_id,
    metaDescription: record.meta_description,
    metaTitle: record.meta_title,
    teamId: record.team_id,
  };
}
