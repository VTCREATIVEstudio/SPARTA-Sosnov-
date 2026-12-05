import type { Metadata } from "next";

import {
  HomepageContent,
  HomepageSourceError,
  HomepageUnavailable,
} from "@/components/homepage/homepage-content";
import {
  getCachedHomepageData,
  getCachedHomepageSiteSettings,
  getCachedHomepageVersion,
} from "@/features/homepage/homepage-cache";
import type { HomepageData } from "@/features/homepage/homepage-data";
import type { PublicHomepageVersionDto } from "@/data-access/homepage";
import {
  createHomepageMetadata,
  createSportsOrganizationJsonLd,
  serializeJsonLd,
} from "@/features/homepage/homepage-seo";
import { ApplicationError } from "@/lib/application/errors";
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
    return <HomepageUnavailable />;
  }

  let data: HomepageData | null = null;
  let heroVersion: PublicHomepageVersionDto | null = null;

  try {
    data = await getCachedHomepageData();
    heroVersion = await getCachedHomepageVersion();
  } catch (error) {
    if (!(error instanceof ApplicationError)) {
      throw error;
    }
  }

  if (!data) {
    return <HomepageSourceError />;
  }

  const structuredData = createSportsOrganizationJsonLd(data.siteSettings, getSiteUrl());

  return (
    <>
      <HomepageContent data={data} heroVersion={heroVersion} />
      <script
        dangerouslySetInnerHTML={{ __html: serializeJsonLd(structuredData) }}
        type="application/ld+json"
      />
    </>
  );
}
