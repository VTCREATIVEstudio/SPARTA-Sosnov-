import type { PublicClubPageDto, PublicSiteSettingsDto } from "@/data-access/site";

export const settings: PublicSiteSettingsDto = {
  contact: {
    addressLine: "Testovací 1",
    city: "Testovací město",
    postalCode: "123 45",
    email: "klub@example.com",
  },
  defaultMetaDescription: "Testovací popis",
  defaultMetaTitle: "Testovací web",
  favicon: null,
  featuredArticleId: null,
  featuredGalleryId: null,
  foundedYear: 1965,
  officialName: "Testovací klub",
  socialLinks: [],
};

export const about: PublicClubPageDto = {
  body: { version: 1, blocks: [{ type: "paragraph", text: "Zveřejněný klubový text." }] },
  id: "11111111-1111-4111-8111-111111111111",
  metaDescription: "Zveřejněný popis klubu.",
  metaTitle: "Představení klubu",
  pageKey: "about",
  publishedAt: "2026-01-01T12:00:00Z",
  slug: "o-nasem-klubu",
  title: "Náš klub",
};
