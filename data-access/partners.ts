import "server-only";

import { z } from "zod";

import { publicMediaRecordSchema, toPublicMediaDto } from "@/features/media/public-media";
import {
  createPaginatedResult,
  getPaginationRange,
  paginationInputSchema,
  slugSchema,
  uuidSchema,
} from "@/lib/application/contracts";
import {
  createDataAccessError,
  parseApplicationInput,
  parseDatabaseResponse,
} from "@/lib/application/errors";
import { createSupabasePublicClient } from "@/lib/supabase/public";

const partnerRecordSchema = z
  .object({
    description: z.string().nullable(),
    display_order: z.number().int().nonnegative(),
    id: uuidSchema,
    logo: publicMediaRecordSchema.nullable(),
    name: z.string().min(1),
    slug: slugSchema,
    tier: z
      .object({
        display_order: z.number().int().nonnegative(),
        id: uuidSchema,
        name: z.string().min(1),
        slug: slugSchema,
      })
      .strict(),
    website_url: z.url().nullable(),
  })
  .strict();

const partnerSelection = `
  id,
  name,
  slug,
  description,
  website_url,
  display_order,
  tier:partner_tiers!inner (id, name, slug, display_order),
  logo:media_assets (id, object_path, mime_type, width, height, alt_text)
`;

export type PublicPartnerListItemDto = Readonly<{
  description: string | null;
  displayOrder: number;
  id: string;
  logo: ReturnType<typeof toPublicMediaDto> | null;
  name: string;
  slug: string;
  tier: Readonly<{
    displayOrder: number;
    id: string;
    name: string;
    slug: string;
  }>;
  websiteUrl: string | null;
}>;

export async function getPublicPartners(input: unknown = {}) {
  const pagination = parseApplicationInput(paginationInputSchema, input);
  const range = getPaginationRange(pagination);
  const supabase = createSupabasePublicClient();
  const { data, error, count } = await supabase
    .from("partners")
    .select(partnerSelection, { count: "exact" })
    .eq("is_active", true)
    .eq("partner_tiers.is_active", true)
    .order("tier(display_order)", { ascending: true })
    .order("display_order", { ascending: true })
    .order("id", { ascending: true })
    .range(range.from, range.to);

  if (error) {
    throw createDataAccessError("partners.list_public", error);
  }

  const records = parseDatabaseResponse(partnerRecordSchema.array(), data, "partners.list_public");
  const total = parseDatabaseResponse(
    z.number().int().nonnegative(),
    count,
    "partners.count_public",
  );

  return createPaginatedResult(
    records.map<PublicPartnerListItemDto>((record) => ({
      description: record.description,
      displayOrder: record.display_order,
      id: record.id,
      logo: record.logo ? toPublicMediaDto(record.logo) : null,
      name: record.name,
      slug: record.slug,
      tier: {
        displayOrder: record.tier.display_order,
        id: record.tier.id,
        name: record.tier.name,
        slug: record.tier.slug,
      },
      websiteUrl: record.website_url,
    })),
    total,
    pagination,
  );
}
