import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({ getPage: vi.fn(), getBySlug: vi.fn(), getSitemapPage: vi.fn() }));

vi.mock("next/cache", () => ({
  unstable_cache: (callback: (...args: never[]) => unknown) => callback,
}));
vi.mock("react", () => ({ cache: (callback: (...args: never[]) => unknown) => callback }));
vi.mock("@/data-access/galleries", () => ({
  getPublicGalleries: mocks.getPage,
  getPublicGalleryBySlug: mocks.getBySlug,
  getPublicGallerySitemapPage: mocks.getSitemapPage,
}));
vi.mock("@/lib/env", () => ({ hasPublicSupabaseEnvironment: () => true }));

import { getPublicGallerySitemapEntries } from "@/features/galleries/galleries-cache";

beforeEach(() => vi.clearAllMocks());

describe("public gallery sitemap cache", () => {
  it("uses visible-photo list pages and preserves publish dates", async () => {
    mocks.getSitemapPage
      .mockResolvedValueOnce({
        items: [{ slug: "prvni-galerie", publishedAt: "2026-10-08T12:00:00+00:00" }],
        page: 1,
        pageSize: 100,
        total: 101,
        totalPages: 2,
      })
      .mockResolvedValueOnce({
        items: [{ slug: "druha-galerie", publishedAt: "2026-10-07T12:00:00+00:00" }],
        page: 2,
        pageSize: 100,
        total: 101,
        totalPages: 2,
      });

    await expect(getPublicGallerySitemapEntries()).resolves.toEqual([
      { slug: "prvni-galerie", publishedAt: "2026-10-08T12:00:00+00:00" },
      { slug: "druha-galerie", publishedAt: "2026-10-07T12:00:00+00:00" },
    ]);
    expect(mocks.getSitemapPage.mock.calls).toEqual([[1], [2]]);
  });

  it("fails closed when the gallery sitemap read fails", async () => {
    mocks.getSitemapPage.mockRejectedValue(new Error("private database error"));
    await expect(getPublicGallerySitemapEntries()).resolves.toEqual([]);
  });
});
