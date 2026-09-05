import type { PublicPartnerListItemDto } from "@/data-access/partners";

type ApprovedPartnerAsset = Readonly<{
  logoPath: string;
  websiteUrl: string | null;
}>;

export type HomepagePartnerPresentation = Readonly<{
  displayOrder: number;
  id: string;
  logoPath: string;
  name: string;
  slug: string;
  tierName: string;
  websiteUrl: string | null;
}>;

const APPROVED_PARTNER_ASSETS: Readonly<Record<string, ApprovedPartnerAsset>> = {
  "avej-vending": {
    logoPath: "/partners/avej-vending.svg",
    websiteUrl: "https://www.avejvending.cz/",
  },
  "obec-sosnova": {
    logoPath: "/partners/obec-sosnova.svg",
    websiteUrl: "https://www.sosnova.org/",
  },
  "vt-creative-studio": {
    logoPath: "/partners/vt-creative.svg",
    websiteUrl: null,
  },
};

export function getHomepagePartnerPresentations(
  partners: readonly PublicPartnerListItemDto[],
): readonly HomepagePartnerPresentation[] {
  return partners.flatMap((partner) => {
    const approvedAsset = APPROVED_PARTNER_ASSETS[partner.slug];

    if (!approvedAsset) {
      return [];
    }

    return [
      {
        displayOrder: partner.displayOrder,
        id: partner.id,
        logoPath: approvedAsset.logoPath,
        name: partner.name,
        slug: partner.slug,
        tierName: partner.tier.name,
        websiteUrl: approvedAsset.websiteUrl,
      },
    ];
  });
}
