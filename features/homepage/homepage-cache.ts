import "server-only";

import { unstable_cache } from "next/cache";

import { getPublicSiteSettings } from "@/data-access/site";
import { getPublicHomepageVersion } from "@/data-access/homepage";
import { getHomepageDataAt } from "@/features/homepage/homepage-data";

export const HOMEPAGE_REVALIDATE_SECONDS = 300;

export const getCachedHomepageData = unstable_cache(
  () => getHomepageDataAt(new Date().toISOString()),
  ["homepage-data-v2"],
  {
    revalidate: HOMEPAGE_REVALIDATE_SECONDS,
    tags: ["homepage"],
  },
);

export const getCachedHomepageSiteSettings = unstable_cache(
  getPublicSiteSettings,
  ["homepage-site-settings-v2"],
  {
    revalidate: HOMEPAGE_REVALIDATE_SECONDS,
    tags: ["homepage", "site-settings"],
  },
);

export const getCachedHomepageVersion = unstable_cache(
  getPublicHomepageVersion,
  ["homepage-version-v1"],
  {
    revalidate: HOMEPAGE_REVALIDATE_SECONDS,
    tags: ["homepage"],
  },
);
