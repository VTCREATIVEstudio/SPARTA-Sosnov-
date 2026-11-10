import { describe, expect, it, vi } from "vitest";

import type { PublicArticleDetailDto, PublicArticleListItemDto } from "@/data-access/articles";
import {
  NEWS_PAGE_SIZE,
  parseNewsPage,
  readPublicArticle,
  readPublicNews,
} from "@/features/articles/articles-data";
import {
  createArticleJsonLd,
  createArticleMetadata,
  createNewsMetadata,
} from "@/features/articles/articles-seo";
import { ApplicationError } from "@/lib/application/errors";

const siteUrl = new URL("https://sparta.example/");
const item: PublicArticleListItemDto = {
  category: { name: "Klub", slug: "klub" },
  cover: null,
  excerpt: "Ověřená zpráva o dění v klubu.",
  publishedAt: "2026-10-08T12:00:00+00:00",
  slug: "overena-zprava",
  title: "Ověřená zpráva",
};
const detail: PublicArticleDetailDto = {
  ...item,
  body: { version: 1, blocks: [{ type: "paragraph", text: "<script>alert(1)</script>" }] },
  match: null,
  metaDescription: null,
  metaTitle: null,
  team: null,
};

describe("T026 public news", () => {
  it("rejects malformed and excessive page inputs before a read", async () => {
    const read = vi.fn();
    for (const value of ["0", "01", "10001", "-1", "x", ["1", "2"]]) {
      expect(parseNewsPage(value)).toBeNull();
      expect(await readPublicNews(value, read)).toEqual({ status: "not-found" });
    }
    expect(read).not.toHaveBeenCalled();
    expect(parseNewsPage(undefined)).toBe(1);
  });

  it("separates empty, out-of-range and failed reads", async () => {
    const empty = { items: [], page: 1, pageSize: NEWS_PAGE_SIZE, total: 0, totalPages: 0 };
    expect(await readPublicNews(undefined, async () => empty)).toEqual({ status: "empty" });
    expect(await readPublicNews("2", async () => empty)).toEqual({ status: "not-found" });
    expect(
      await readPublicNews("1", async () => {
        throw new Error("db details");
      }),
    ).toEqual({ status: "error" });
  });

  it("accepts only published detail supplied through the reader and the approved body contract", async () => {
    const ready = await readPublicArticle(async () => detail);
    expect(ready.status).toBe("ready");
    if (ready.status !== "ready") throw new Error("Expected ready article");
    expect(ready.body.blocks[0]).toMatchObject({
      type: "paragraph",
      text: "<script>alert(1)</script>",
    });
    expect(createArticleMetadata(ready, siteUrl)).toMatchObject({
      alternates: { canonical: "https://sparta.example/novinky/overena-zprava" },
      robots: { index: false },
    });
    expect(createArticleJsonLd(ready, siteUrl)).toMatchObject({
      "@type": "NewsArticle",
      headline: item.title,
    });
    expect(
      await readPublicArticle(async () => ({ ...detail, body: { html: "<script>" } })),
    ).toEqual({ status: "error" });
    expect(
      await readPublicArticle(async () => {
        throw new ApplicationError("NOT_FOUND", "Missing");
      }),
    ).toEqual({ status: "not-found" });
  });

  it("indexes only the first populated news page", () => {
    const data = { items: [item], page: 1, pageSize: NEWS_PAGE_SIZE, total: 13, totalPages: 2 };
    expect(createNewsMetadata({ status: "ready", data }, siteUrl)).toMatchObject({
      alternates: { canonical: "https://sparta.example/novinky" },
      robots: { index: false },
    });
    expect(
      createNewsMetadata({ status: "ready", data: { ...data, page: 2 } }, siteUrl),
    ).toMatchObject({
      alternates: { canonical: "https://sparta.example/novinky?page=2" },
      robots: { index: false },
    });
    expect(createNewsMetadata({ status: "error" }, siteUrl).robots).toMatchObject({ index: false });
    expect(createArticleMetadata({ status: "not-found" }, siteUrl).robots).toMatchObject({
      index: false,
    });
  });
});
