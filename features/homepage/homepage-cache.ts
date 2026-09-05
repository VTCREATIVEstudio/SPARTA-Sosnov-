import "server-only";

import { unstable_cache } from "next/cache";

import { getPublicSiteSettings } from "@/data-access/site";
import { getHomepageDataAt } from "@/features/homepage/homepage-data";

export const HOMEPAGE_REVALIDATE_SECONDS = 300;

export const getCachedHomepageData = unstable_cache(
  () => getHomepageDataAt(new Date().toISOString()),
  ["t017-homepage-data-v1"],
  {
    revalidate: HOMEPAGE_REVALIDATE_SECONDS,
    tags: ["homepage"],
  },
);

export const getCachedHomepageSiteSettings = unstable_cache(
  getPublicSiteSettings,
  ["t017-homepage-site-settings-v1"],
  {
    revalidate: HOMEPAGE_REVALIDATE_SECONDS,
    tags: ["homepage", "site-settings"],
  },
);
