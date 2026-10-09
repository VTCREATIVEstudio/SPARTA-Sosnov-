import "server-only";

import { unstable_cache } from "next/cache";
import { cache } from "react";

import {
  getPublicGalleries,
  getPublicGalleryBySlug,
  getPublicGallerySitemapPage,
} from "@/data-access/galleries";
import { hasPublicSupabaseEnvironment } from "@/lib/env";

import { GALLERY_PAGE_SIZE, readPublicGalleries, readPublicGallery } from "./galleries-data";

const tags = ["galleries"];
const getCachedGalleryPage = unstable_cache(
  (page: number) => getPublicGalleries({ page, pageSize: GALLERY_PAGE_SIZE }),
  ["public-gallery-page-v1"],
  { revalidate: 300, tags },
);
const getCachedGalleryBySlug = unstable_cache(
  getPublicGalleryBySlug,
  ["public-gallery-detail-v1"],
  {
    revalidate: 300,
    tags,
  },
);
const getCachedGallerySitemapPage = unstable_cache(
  getPublicGallerySitemapPage,
  ["public-gallery-sitemap-v1"],
  { revalidate: 300, tags },
);

export const getPublicGalleriesState = cache(async (pageInput: unknown) => {
  if (!hasPublicSupabaseEnvironment()) return { status: "error" } as const;
  return readPublicGalleries(pageInput, getCachedGalleryPage);
});

export const getPublicGalleryState = cache(async (slug: string) => {
  if (!hasPublicSupabaseEnvironment()) return { status: "error" } as const;
  return readPublicGallery(() => getCachedGalleryBySlug(slug));
});

export async function getPublicGallerySitemapEntries() {
  if (!hasPublicSupabaseEnvironment()) return [];
  try {
    const first = await getCachedGallerySitemapPage(1);
    const visible: { publishedAt: string; slug: string }[] = [];
    for (let page = 1; page <= first.totalPages; page++) {
      const result = page === 1 ? first : await getCachedGallerySitemapPage(page);
      visible.push(
        ...result.items.map((gallery) => ({
          publishedAt: gallery.publishedAt,
          slug: gallery.slug,
        })),
      );
    }
    return visible;
  } catch {
    return [];
  }
}
