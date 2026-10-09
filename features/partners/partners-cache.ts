import "server-only";

import { unstable_cache } from "next/cache";
import { cache } from "react";

import { getPublicPartners } from "@/data-access/partners";
import { hasPublicSupabaseEnvironment } from "@/lib/env";

import { readPublicPartners } from "./partners-data";

const getCachedPage = unstable_cache(
  (page: number) => getPublicPartners({ page, pageSize: 100 }),
  ["public-partners-page-v1"],
  { revalidate: 300, tags: ["partners"] },
);

export const getPublicPartnersState = cache(async () => {
  if (!hasPublicSupabaseEnvironment()) return { status: "error" } as const;
  return readPublicPartners(getCachedPage);
});
