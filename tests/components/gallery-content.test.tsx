import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";

import { GalleryContent, GalleriesContent } from "@/components/galleries/galleries-content";
import type { PublicGalleryDetailDto, PublicGalleryListItemDto } from "@/data-access/galleries";

const photo = {
  altText: "",
  height: 800,
  id: "11111111-1111-4111-8111-111111111111",
  mimeType: "image/webp" as const,
  objectPath: "galleries/finale/photo.webp",
  width: 1200,
};
const gallery: PublicGalleryListItemDto = {
  cover: photo,
  description: null,
  publishedAt: "2026-10-08T12:00:00+00:00",
  slug: "fotbalove-finale",
  title: "Fotbalové finále",
};

describe("T027 public gallery rendering", () => {
  it("renders public cards as named links with the exact provided alt text", () => {
    vi.stubEnv("NEXT_PUBLIC_SUPABASE_URL", "https://project.supabase.co");
    vi.stubEnv("NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY", "sb_publishable_test_fixture");
    const html = renderToStaticMarkup(
      <GalleriesContent
        state={{
          status: "ready",
          data: { items: [gallery], page: 1, pageSize: 12, total: 1, totalPages: 1 },
        }}
      />,
    );
    expect(html).toContain('aria-label="Seznam veřejných galerií"');
    expect(html).toContain('aria-label="Otevřít galerii: Fotbalové finále"');
    expect(html).toContain('alt=""');
    expect(html).toContain('href="/galerie/fotbalove-finale"');
    expect(html).not.toContain("club-originals");
    vi.unstubAllEnvs();
  });

  it("shows empty album, list and error states accessibly", () => {
    const emptyDetail: PublicGalleryDetailDto = { ...gallery, cover: null, photos: [] };
    expect(
      renderToStaticMarkup(<GalleryContent state={{ status: "ready", data: emptyDetail }} />),
    ).toContain("Fotografie zatím nejsou k dispozici");
    expect(renderToStaticMarkup(<GalleriesContent state={{ status: "empty" }} />)).toContain(
      "Zatím bez fotografií",
    );
    expect(renderToStaticMarkup(<GalleriesContent state={{ status: "error" }} />)).toContain(
      'role="alert"',
    );
  });
});
