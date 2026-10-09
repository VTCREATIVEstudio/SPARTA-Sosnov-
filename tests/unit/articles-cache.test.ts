import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({ getPage: vi.fn() }));

vi.mock("next/cache", () => ({
  unstable_cache: (callback: (...args: never[]) => unknown) => callback,
}));
vi.mock("react", () => ({ cache: (callback: (...args: never[]) => unknown) => callback }));
vi.mock("@/data-access/articles", () => ({
  getPublicArticleBySlug: vi.fn(),
  getPublicArticleSitemapPage: mocks.getPage,
  getPublicArticles: vi.fn(),
}));
vi.mock("@/lib/env", () => ({ hasPublicSupabaseEnvironment: () => true }));

import { getPublicNewsSitemapEntries } from "@/features/articles/articles-cache";

beforeEach(() => {
  vi.clearAllMocks();
});

describe("public article sitemap contract", () => {
  it("uses the same body parser and excludes invalid rows without changing DB pagination", async () => {
    mocks.getPage.mockResolvedValue({
      items: [
        {
          slug: "validni-zprava",
          published_at: "2026-10-08T12:00:00+00:00",
          body: { version: 1, blocks: [{ type: "paragraph", text: "Obsah" }] },
        },
        {
          slug: "neplatna-zprava",
          published_at: "2026-10-08T11:00:00+00:00",
          body: { version: 1, blocks: [{ type: "paragraph", text: " " }] },
        },
      ],
      page: 1,
      pageSize: 100,
      total: 2,
      totalPages: 1,
    });

    await expect(getPublicNewsSitemapEntries()).resolves.toEqual([
      { slug: "validni-zprava", publishedAt: "2026-10-08T12:00:00+00:00" },
    ]);
    expect(mocks.getPage).toHaveBeenCalledExactlyOnceWith(1);
  });

  it("walks DB pages in order and returns valid sitemap entries from both page boundaries", async () => {
    mocks.getPage
      .mockResolvedValueOnce({
        items: [
          {
            slug: "prvni-strana",
            published_at: "2026-10-08T12:00:00+00:00",
            body: { version: 1, blocks: [{ type: "heading", text: "Nadpis" }] },
          },
        ],
        page: 1,
        pageSize: 100,
        total: 101,
        totalPages: 2,
      })
      .mockResolvedValueOnce({
        items: [
          {
            slug: "druha-strana",
            published_at: "2026-10-07T12:00:00+00:00",
            body: { version: 1, blocks: [{ type: "list", items: ["Bod"] }] },
          },
        ],
        page: 2,
        pageSize: 100,
        total: 101,
        totalPages: 2,
      });

    await expect(getPublicNewsSitemapEntries()).resolves.toHaveLength(2);
    expect(mocks.getPage.mock.calls).toEqual([[1], [2]]);
  });
});
