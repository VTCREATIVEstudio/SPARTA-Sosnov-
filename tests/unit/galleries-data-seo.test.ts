import { afterEach, describe, expect, it, vi } from "vitest";

import type { PublicGalleryDetailDto, PublicGalleryListItemDto } from "@/data-access/galleries";
import {
  GALLERY_PAGE_SIZE,
  parseGalleryPage,
  readPublicGalleries,
  readPublicGallery,
} from "@/features/galleries/galleries-data";
import {
  createGalleriesMetadata,
  createGalleryJsonLd,
  createGalleryMetadata,
} from "@/features/galleries/galleries-seo";
import { ApplicationError } from "@/lib/application/errors";

const siteUrl = new URL("https://sparta.example/");
const photo = {
  altText: "Oslava gólu",
  height: 800,
  id: "11111111-1111-4111-8111-111111111111",
  mimeType: "image/webp" as const,
  objectPath: "galleries/finale/goal.webp",
  width: 1200,
};
const item: PublicGalleryListItemDto = {
  cover: photo,
  description: "Fotografie z utkání.",
  publishedAt: "2026-10-08T12:00:00+00:00",
  slug: "fotbalove-finale",
  title: "Fotbalové finále",
};
const detail: PublicGalleryDetailDto = { ...item, photos: [photo] };

afterEach(() => vi.unstubAllEnvs());

describe("T027 public gallery data and SEO", () => {
  it("validates page values and distinguishes empty, out-of-range and error states", async () => {
    const read = vi.fn();
    for (const value of ["0", "01", "10001", "-1", "x", ["1", "2"]]) {
      expect(parseGalleryPage(value)).toBeNull();
      expect(await readPublicGalleries(value, read)).toEqual({ status: "not-found" });
    }
    expect(parseGalleryPage(undefined)).toBe(1);
    expect(read).not.toHaveBeenCalled();
    expect(GALLERY_PAGE_SIZE).toBe(12);

    const empty = { items: [], page: 1, pageSize: GALLERY_PAGE_SIZE, total: 0, totalPages: 0 };
    expect(await readPublicGalleries(undefined, async () => empty)).toEqual({ status: "empty" });
    expect(await readPublicGalleries("2", async () => empty)).toEqual({ status: "not-found" });
    expect(
      await readPublicGalleries("1", async () => {
        throw new Error("db details");
      }),
    ).toEqual({ status: "error" });
  });

  it("keeps a published empty album available but does not index it", async () => {
    const emptyGallery = { ...detail, cover: null, photos: [] };
    const state = await readPublicGallery(async () => emptyGallery);
    expect(state).toEqual({ status: "ready", data: emptyGallery });
    if (state.status !== "ready") throw new Error("Expected an available gallery");
    expect(createGalleryMetadata(state, siteUrl)).toMatchObject({
      robots: { index: false },
      title: { absolute: "Fotbalové finále | SPARTA Sosnová" },
    });
    expect(createGalleryJsonLd(state, siteUrl).image).toEqual([]);
  });

  it("uses canonical metadata and ImageGallery JSON-LD only for visible photographs", () => {
    vi.stubEnv("SITE_URL", "https://sparta.example");
    vi.stubEnv("NEXT_PUBLIC_SUPABASE_URL", "https://project.supabase.co");
    vi.stubEnv("NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY", "sb_publishable_test_fixture");
    const state = { status: "ready", data: detail } as const;
    expect(createGalleryMetadata(state, siteUrl)).toMatchObject({
      alternates: { canonical: "https://sparta.example/galerie/fotbalove-finale" },
      openGraph: { type: "website" },
      robots: { index: false },
    });
    expect(createGalleryJsonLd(state, siteUrl)).toMatchObject({
      "@type": "ImageGallery",
      image: ["https://sparta.example/api/media/public/11111111-1111-4111-8111-111111111111"],
    });
    expect(
      createGalleriesMetadata(
        {
          status: "ready",
          data: {
            items: [item],
            page: 2,
            pageSize: 12,
            total: 13,
            totalPages: 2,
          },
        },
        siteUrl,
      ),
    ).toMatchObject({
      alternates: { canonical: "https://sparta.example/galerie?page=2" },
      robots: { index: false },
    });
  });

  it("maps missing and failed gallery reads to safe states", async () => {
    expect(
      await readPublicGallery(async () => {
        throw new ApplicationError("NOT_FOUND", "hidden gallery");
      }),
    ).toEqual({ status: "not-found" });
    expect(
      await readPublicGallery(async () => {
        throw new Error("database details");
      }),
    ).toEqual({ status: "error" });
  });
});
