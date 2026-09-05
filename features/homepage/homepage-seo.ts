import type { Metadata } from "next";

import type { PublicSiteSettingsDto } from "@/data-access/site";

export const HOMEPAGE_FALLBACK_TITLE = "SPARTA Sosnová — oficiální klubový web";
export const HOMEPAGE_FALLBACK_DESCRIPTION =
  "Oficiální web fotbalového klubu SPARTA Sosnová s ověřenými klubovými informacemi.";

function nonBlankOrFallback(value: string | null | undefined, fallback: string) {
  return value?.trim() || fallback;
}

export function createHomepageMetadata(
  settings: PublicSiteSettingsDto | null,
  siteUrl: URL,
): Metadata {
  const title = nonBlankOrFallback(settings?.defaultMetaTitle, HOMEPAGE_FALLBACK_TITLE);
  const description = nonBlankOrFallback(
    settings?.defaultMetaDescription,
    HOMEPAGE_FALLBACK_DESCRIPTION,
  );
  const canonical = new URL("/", siteUrl).toString();
  const openGraphImage = new URL("/social/opengraph-image.jpg", siteUrl).toString();

  return {
    alternates: { canonical },
    description,
    openGraph: {
      description,
      images: [{ alt: "SPARTA Sosnová", height: 630, url: openGraphImage, width: 1200 }],
      locale: "cs_CZ",
      siteName: "SPARTA Sosnová",
      title,
      type: "website",
      url: canonical,
    },
    robots: { follow: true, index: true },
    title: { absolute: title },
  };
}

export function createSportsOrganizationJsonLd(settings: PublicSiteSettingsDto, siteUrl: URL) {
  return {
    "@context": "https://schema.org",
    "@type": "SportsOrganization",
    foundingDate: String(settings.foundedYear ?? 1965),
    name: settings.officialName,
    url: new URL("/", siteUrl).toString(),
  } as const;
}

export function serializeJsonLd(value: unknown) {
  return JSON.stringify(value).replaceAll("<", "\\u003c");
}
