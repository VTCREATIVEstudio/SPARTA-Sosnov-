import { describe, expect, it } from "vitest";

import type { PublicSiteSettingsDto } from "@/data-access/site";
import {
  createHomepageMetadata,
  createSportsOrganizationJsonLd,
  HOMEPAGE_FALLBACK_DESCRIPTION,
  HOMEPAGE_FALLBACK_TITLE,
  serializeJsonLd,
} from "@/features/homepage/homepage-seo";

const settings: PublicSiteSettingsDto = {
  contact: {},
  defaultMetaDescription: "Oficiální informace ze Sosnové.",
  defaultMetaTitle: "TJ Sparta Sosnová",
  favicon: null,
  featuredArticleId: null,
  featuredGalleryId: null,
  foundedYear: 1965,
  officialName: "TJ Sparta Sosnová",
  socialLinks: [],
};

describe("homepage SEO kontrakt", () => {
  it("vytvoří absolutní canonical a schválený Open Graph obraz", () => {
    const metadata = createHomepageMetadata(settings, new URL("https://sparta.example/"));

    expect(metadata).toMatchObject({
      alternates: { canonical: "https://sparta.example/" },
      description: settings.defaultMetaDescription,
      openGraph: {
        images: [
          {
            height: 630,
            url: "https://sparta.example/social/opengraph-image.jpg",
            width: 1200,
          },
        ],
        url: "https://sparta.example/",
      },
      robots: { follow: true, index: true },
      title: { absolute: settings.defaultMetaTitle },
    });
  });

  it("použije konkrétní fallback bez databázových nastavení", () => {
    const metadata = createHomepageMetadata(null, new URL("http://127.0.0.1:3000"));

    expect(metadata.title).toEqual({ absolute: HOMEPAGE_FALLBACK_TITLE });
    expect(metadata.description).toBe(HOMEPAGE_FALLBACK_DESCRIPTION);
  });

  it("omezí SportsOrganization na potvrzené hodnoty a bezpečně serializuje HTML", () => {
    const structuredData = createSportsOrganizationJsonLd(
      settings,
      new URL("https://sparta.example"),
    );

    expect(structuredData).toEqual({
      "@context": "https://schema.org",
      "@type": "SportsOrganization",
      foundingDate: "1965",
      name: "TJ Sparta Sosnová",
      url: "https://sparta.example/",
    });
    expect(serializeJsonLd({ name: "</script>" })).not.toContain("<");
  });
});
