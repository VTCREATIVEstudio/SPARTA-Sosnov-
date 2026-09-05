import type { Metadata } from "next";
import { connection } from "next/server";

import { HomepageContent } from "@/components/homepage/homepage-content";
import {
  getCachedHomepageData,
  getCachedHomepageSiteSettings,
} from "@/features/homepage/homepage-cache";
import {
  createHomepageMetadata,
  createSportsOrganizationJsonLd,
  serializeJsonLd,
} from "@/features/homepage/homepage-seo";
import { getSiteUrl, hasPublicSupabaseEnvironment } from "@/lib/env";

export async function generateMetadata(): Promise<Metadata> {
  const siteUrl = getSiteUrl();

  if (!hasPublicSupabaseEnvironment()) {
    return createHomepageMetadata(null, siteUrl);
  }

  try {
    return createHomepageMetadata(await getCachedHomepageSiteSettings(), siteUrl);
  } catch {
    return createHomepageMetadata(null, siteUrl);
  }
}

export default async function Homepage() {
  if (!hasPublicSupabaseEnvironment()) {
    await connection();
  }

  const data = await getCachedHomepageData();
  const structuredData = createSportsOrganizationJsonLd(data.siteSettings, getSiteUrl());

  return (
    <>
      <HomepageContent data={data} />
      <script
        dangerouslySetInnerHTML={{ __html: serializeJsonLd(structuredData) }}
        type="application/ld+json"
      />
    </>
  );
}
