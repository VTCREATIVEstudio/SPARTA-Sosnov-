import type { Metadata } from "next";
import type { PublicClubPageDto, PublicSiteSettingsDto } from "@/data-access/site";
import { hasReadableClubText } from "./club-presentation";

export function createClubMetadata(
  route: "klub" | "kontakt",
  settings: PublicSiteSettingsDto | null,
  siteUrl: URL,
  about: PublicClubPageDto | null = null,
): Metadata {
  const clubName = settings?.officialName ?? "SPARTA Sosnová";
  const label = route === "klub" ? "O klubu" : "Kontakt";
  const title = (route === "klub" ? about?.metaTitle?.trim() : null) || `${label} | ${clubName}`;
  const description =
    (route === "klub" ? about?.metaDescription?.trim() : null) ||
    (route === "klub"
      ? `Klubové informace ${clubName}.`
      : `Oficiální kontaktní údaje ${clubName}.`);
  const canonical = new URL(`/${route}`, siteUrl).toString();
  return {
    title: { absolute: title },
    description,
    alternates: { canonical },
    robots: {
      index: Boolean(settings || (route === "klub" && hasReadableClubText(about))),
      follow: true,
    },
    openGraph: {
      title,
      description,
      url: canonical,
      type: "website",
      locale: "cs_CZ",
      siteName: clubName,
      images: [
        {
          alt: "SPARTA Sosnová",
          height: 630,
          width: 1200,
          url: new URL("/social/opengraph-image.jpg", siteUrl).toString(),
        },
      ],
    },
  };
}
