import type { Metadata } from "next";

import { PartnersContent } from "@/components/partners/partners-content";
import { getPublicPartnersState } from "@/features/partners/partners-cache";
import { createPartnersMetadata } from "@/features/partners/partners-seo";
import { getSiteUrl } from "@/lib/env";

export const revalidate = 300;

export async function generateMetadata(): Promise<Metadata> {
  return createPartnersMetadata(await getPublicPartnersState(), getSiteUrl());
}

export default async function PartnersPage() {
  return <PartnersContent state={await getPublicPartnersState()} />;
}
