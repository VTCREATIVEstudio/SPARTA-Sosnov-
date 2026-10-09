import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";

import { ArticleContent } from "@/components/articles/articles-content";
import type { PublicArticleDetailDto } from "@/data-access/articles";
import { readPublicArticle } from "@/features/articles/articles-data";

const article: PublicArticleDetailDto = {
  body: { version: 1, blocks: [{ type: "paragraph", text: "<script>alert(1)</script>" }] },
  category: { name: "Klub", slug: "klub" },
  cover: null,
  excerpt: "Ověřená zpráva o dění v klubu.",
  match: { slug: "zapasy-test", label: "SPARTA Sosnová – Soupeř" },
  metaDescription: null,
  metaTitle: null,
  publishedAt: "2026-10-08T12:00:00+00:00",
  slug: "overena-zprava",
  team: { name: "SPARTA Sosnová A", slug: "a-tym" },
  title: "Ověřená zpráva",
};

describe("article rendering", () => {
  it("escapes body text and links only to public team and match routes", async () => {
    const state = await readPublicArticle(async () => article);
    const html = renderToStaticMarkup(<ArticleContent state={state} />);
    expect(html).toContain("&lt;script&gt;alert(1)&lt;/script&gt;");
    expect(html).not.toContain("<script>");
    expect(html).toContain('href="/tymy/a-tym"');
    expect(html).toContain('href="/zapasy/zapasy-test"');
    expect(html.match(/<h1>/gu)).toHaveLength(1);
  });
});
