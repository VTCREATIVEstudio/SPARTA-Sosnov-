import { createServer } from "node:http";

const category = { name: "Klub", slug: "klub" };
const articles = Array.from({ length: 13 }, (_, index) => {
  const number = index + 1;
  return {
    id: `00000000-0000-4000-8000-${String(number).padStart(12, "0")}`,
    title: `Ověřená zpráva ${number}`,
    slug: `overena-zprava-${number}`,
    excerpt: `Testovací publikovaná zpráva číslo ${number} o dění v klubu.`,
    published_at: "2026-10-08T12:00:00+00:00",
    category,
    cover_media: null,
    body: { version: 1, blocks: [{ type: "paragraph", text: "<script>alert(1)</script>" }] },
    meta_title: null,
    meta_description: null,
    team: number === 1 ? { name: "SPARTA Sosnová A", slug: "a-tym" } : null,
    match:
      number === 1
        ? {
            slug: "testovaci-zapas",
            team_name_snapshot: "SPARTA Sosnová",
            opponent_name_snapshot: "Soupeř",
          }
        : null,
  };
});
const publicPhoto = (number, altText = null) => ({
  display_order: number,
  alt_text: altText,
  media: {
    id: `10000000-0000-4000-8000-${String(number + 1).padStart(12, "0")}`,
    alt_text: number === 2 ? "Fotografie z utkání" : null,
    height: 800,
    mime_type: "image/webp",
    object_path: `galleries/album-${number}/photo.webp`,
    width: 1200,
    bucket_id: "club-public",
    status: "active",
  },
});
const galleries = Array.from({ length: 13 }, (_, index) => {
  const number = index + 1;
  return {
    title: `Fotbalové album ${number}`,
    slug: `fotbalove-album-${number}`,
    description: `Veřejné fotografie z alba ${number}.`,
    published_at: "2026-10-08T12:00:00+00:00",
    gallery_media:
      number === 1 ? [publicPhoto(1, "Zákrok u branky"), publicPhoto(2)] : [publicPhoto(number)],
  };
});
const emptyGallery = {
  title: "Prázdné album",
  slug: "prazdne-album",
  description: "Publikované album bez dostupných fotografií.",
  published_at: "2026-10-08T12:00:00+00:00",
  gallery_media: [],
};

function send(response, body, count = null) {
  const range =
    count === null
      ? {}
      : {
          "content-range": body.length ? `0-${body.length - 1}/${count}` : `*/${count}`,
        };
  response.writeHead(200, { "content-type": "application/json", ...range });
  response.end(JSON.stringify(body));
}

const server = createServer((request, response) => {
  const url = new URL(request.url || "/", "http://127.0.0.1");
  if (url.pathname === "/health") {
    response.writeHead(204);
    response.end();
    return;
  }
  if (
    url.pathname === "/storage/v1/object/public/club-public/galleries/album-1/photo.webp" ||
    url.pathname.startsWith("/storage/v1/object/public/club-public/galleries/")
  ) {
    response.writeHead(200, { "content-type": "image/webp" });
    response.end(
      Buffer.from("UklGRiIAAABXRUJQVlA4IBYAAAAwAQCdASoBAAEAAUAmJaQAA3AA/v89WAAAAA==", "base64"),
    );
    return;
  }
  if (url.pathname === "/rest/v1/galleries") {
    const slug = url.searchParams.get("slug")?.replace(/^eq\./u, "");
    const requiresPhoto = (url.searchParams.get("select") || "").includes("gallery_media!inner");
    const available = requiresPhoto
      ? galleries.filter((gallery) => gallery.gallery_media.length > 0)
      : [...galleries, emptyGallery];
    const gallery = slug ? available.find((item) => item.slug === slug) : null;
    if (slug) {
      send(response, gallery || null);
      return;
    }
    const offset = Number(url.searchParams.get("offset") || 0);
    const limit = Number(url.searchParams.get("limit") || 100);
    const page = available.slice(offset, offset + limit).map((item) => ({
      ...item,
      gallery_media:
        url.searchParams.get("gallery_media.limit") === "1"
          ? item.gallery_media.slice(0, 1)
          : item.gallery_media,
    }));
    send(response, page, available.length);
    return;
  }
  if (url.pathname !== "/rest/v1/articles") {
    response.writeHead(404);
    response.end();
    return;
  }

  const select = url.searchParams.get("select") || "";
  const slug = url.searchParams.get("slug")?.replace(/^eq\./u, "");
  const published = articles.filter((article) => !slug || article.slug === slug);
  if (slug) {
    const article = published[0];
    send(
      response,
      article
        ? {
            title: article.title,
            slug: article.slug,
            excerpt: article.excerpt,
            published_at: article.published_at,
            category: article.category,
            cover_media: article.cover_media,
            body: article.body,
            meta_title: article.meta_title,
            meta_description: article.meta_description,
            team: article.team,
            match: article.match,
          }
        : null,
    );
    return;
  }

  const offset = Number(url.searchParams.get("offset") || 0);
  const limit = Number(url.searchParams.get("limit") || 100);
  const page = published.slice(offset, offset + limit);
  const rows = page.map((article) =>
    select.includes("article_categories!inner") && !select.includes("name")
      ? {
          slug: article.slug,
          published_at: article.published_at,
          body: article.body,
          category: { slug: article.category.slug },
        }
      : {
          title: article.title,
          slug: article.slug,
          excerpt: article.excerpt,
          published_at: article.published_at,
          category: article.category,
          cover_media: article.cover_media,
          body: article.body,
        },
  );
  const range = rows.length
    ? `${offset}-${offset + rows.length - 1}/${published.length}`
    : `*/${published.length}`;
  response.writeHead(200, { "content-type": "application/json", "content-range": range });
  response.end(JSON.stringify(rows));
});

const port = Number(process.env.T035_FIXTURE_PORT ?? 0);
if (!Number.isInteger(port) || port < 0 || port > 65535) throw new Error("invalid fixture port");
server.listen(port, "127.0.0.1", () => {
  const address = server.address();
  if (!address || typeof address === "string") throw new Error("fixture listener did not bind TCP");
  console.log(`T035_FIXTURE_READY=${address.port}`);
});
for (const signal of ["SIGINT", "SIGTERM"]) {
  process.on(signal, () => server.close(() => process.exit(0)));
}
