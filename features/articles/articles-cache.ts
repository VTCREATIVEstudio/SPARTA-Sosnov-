import "server-only";

import { unstable_cache } from "next/cache";
import { cache } from "react";

import {
  getPublicArticleBySlug,
  getPublicArticleSitemapPage,
  getPublicArticles,
} from "@/data-access/articles";
import { parseClubBody } from "@/features/club/club-presentation";
import { hasPublicSupabaseEnvironment } from "@/lib/env";

import { NEWS_PAGE_SIZE, readPublicArticle, readPublicNews } from "./articles-data";

const tags = ["articles"];
const getCachedNewsPage = unstable_cache(
  (page: number) => getPublicArticles({ page, pageSize: NEWS_PAGE_SIZE }),
  ["public-news-page-v1"],
  { revalidate: 300, tags },
);
const getCachedArticleBySlug = unstable_cache(getPublicArticleBySlug, ["public-news-detail-v1"], {
  revalidate: 300,
  tags,
});
const getCachedArticleSitemapPage = unstable_cache(
  getPublicArticleSitemapPage,
  ["public-news-sitemap-v1"],
  { revalidate: 300, tags },
);

export const getPublicNewsState = cache(async (pageInput: unknown) => {
  if (!hasPublicSupabaseEnvironment()) return { status: "error" } as const;
  return readPublicNews(pageInput, getCachedNewsPage);
});

export const getPublicArticleState = cache(async (slug: string) => {
  if (!hasPublicSupabaseEnvironment()) return { status: "error" } as const;
  return readPublicArticle(() => getCachedArticleBySlug(slug));
});

export async function getPublicNewsSitemapEntries() {
  if (!hasPublicSupabaseEnvironment()) return [];
  try {
    const first = await getCachedArticleSitemapPage(1);
    const visible: { publishedAt: string; slug: string }[] = [];
    for (let page = 1; page <= first.totalPages; page++) {
      const records = page === 1 ? first : await getCachedArticleSitemapPage(page);
      for (const record of records.items) {
        if (parseClubBody(record.body).status === "ready") {
          visible.push({ publishedAt: record.published_at, slug: record.slug });
        }
      }
    }
    return visible;
  } catch {
    return [];
  }
}
