import type { PublicPartnerListItemDto } from "@/data-access/partners";
import {
  getHomepagePartnerPresentations,
  type HomepagePartnerPresentation,
} from "@/features/homepage/partner-presentation";

export type PartnerGroup = Readonly<{
  name: string;
  slug: string;
  partners: readonly HomepagePartnerPresentation[];
}>;

export type PublicPartnersState =
  | Readonly<{ status: "ready"; groups: readonly PartnerGroup[] }>
  | Readonly<{ status: "empty" | "error" }>;

export function groupApprovedPartners(
  partners: readonly PublicPartnerListItemDto[],
): PartnerGroup[] {
  const approved = [...getHomepagePartnerPresentations(partners)].sort(
    (a, b) =>
      a.tierDisplayOrder - b.tierDisplayOrder ||
      a.tierSlug.localeCompare(b.tierSlug, "cs") ||
      a.displayOrder - b.displayOrder ||
      a.slug.localeCompare(b.slug, "cs"),
  );
  const groups: { name: string; slug: string; partners: HomepagePartnerPresentation[] }[] = [];
  for (const partner of approved) {
    const last = groups.at(-1);
    if (last?.slug === partner.tierSlug) {
      last.partners.push(partner);
    } else {
      groups.push({ name: partner.tierName, slug: partner.tierSlug, partners: [partner] });
    }
  }
  return groups;
}

export async function readPublicPartners(
  getPage: (page: number) => Promise<{
    items: readonly PublicPartnerListItemDto[];
    totalPages: number;
  }>,
): Promise<PublicPartnersState> {
  try {
    const first = await getPage(1);
    const partners = [...first.items];
    for (let page = 2; page <= first.totalPages; page++) {
      partners.push(...(await getPage(page)).items);
    }
    const groups = groupApprovedPartners(partners);
    return groups.length ? { status: "ready", groups } : { status: "empty" };
  } catch {
    return { status: "error" };
  }
}
