import type { PublicPartnerListItemDto } from "@/data-access/partners";
import { getPublicMediaUrl } from "@/features/media/public-media";

type ApprovedPartnerAsset = Readonly<{
  logoPath: string;
}>;

export type HomepagePartnerPresentation = Readonly<{
  displayOrder: number;
  id: string;
  logoPath: string;
  name: string;
  slug: string;
  tierName: string;
  tierDisplayOrder: number;
  tierSlug: string;
  websiteUrl: string | null;
}>;

const APPROVED_TIER_SLUGS = new Set(["hlavni-partner", "oficialni-partner"]);

const APPROVED_PARTNER_ASSETS: Readonly<Record<string, ApprovedPartnerAsset>> = {
  "avej-vending": {
    logoPath: "/partners/avej-vending.svg",
  },
  "obec-sosnova": {
    logoPath: "/partners/obec-sosnova.svg",
  },
  "vt-creative-studio": {
    logoPath: "/partners/vt-creative.svg",
  },
};

export function getHomepagePartnerPresentations(
  partners: readonly PublicPartnerListItemDto[],
): readonly HomepagePartnerPresentation[] {
  return partners.flatMap((partner) => {
    const approvedAsset = APPROVED_PARTNER_ASSETS[partner.slug];

    if (!APPROVED_TIER_SLUGS.has(partner.tier.slug)) {
      return [];
    }

    return [
      {
        displayOrder: partner.displayOrder,
        id: partner.id,
        logoPath:
          (partner.logo ? getPublicMediaUrl(partner.logo.id) : null) ??
          approvedAsset?.logoPath ??
          "/partners/partner-placeholder.svg",
        name: partner.name,
        slug: partner.slug,
        tierName: partner.tier.name,
        tierDisplayOrder: partner.tier.displayOrder,
        tierSlug: partner.tier.slug,
        websiteUrl: partner.websiteUrl,
      },
    ];
  });
}
