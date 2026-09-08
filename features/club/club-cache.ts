import "server-only";

import { unstable_cache } from "next/cache";
import { cache } from "react";

import { clubReaders, readPublicSection } from "./club-data";
import { hasPublicSupabaseEnvironment } from "@/lib/env";

const getSettings = unstable_cache(clubReaders.getSettings, ["club-site-settings-v1"], {
  revalidate: 300,
  tags: ["site-settings"],
});
const getAbout = unstable_cache(clubReaders.getAbout, ["club-about-v1"], {
  revalidate: 300,
  tags: ["club-pages"],
});

// Guard before invoking data/cache code: public env values are fixed at build time.
export const getClubSettings = cache(async () => {
  if (!hasPublicSupabaseEnvironment()) return { status: "error" } as const;
  return readPublicSection(getSettings);
});

export const getClubAbout = cache(async () => {
  if (!hasPublicSupabaseEnvironment()) return { status: "error" } as const;
  return readPublicSection(getAbout);
});
