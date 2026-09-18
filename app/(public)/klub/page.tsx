import { ClubContent } from "@/components/club/club-content";
import { getClubAbout, getClubSettings } from "@/features/club/club-cache";
import { createClubMetadata } from "@/features/club/club-seo";
import { getSiteUrl } from "@/lib/env";

export const revalidate = 300;

export async function generateMetadata() {
  const [settings, about] = await Promise.all([getClubSettings(), getClubAbout()]);
  return createClubMetadata(
    "klub",
    settings.status === "ready" ? settings.data : null,
    getSiteUrl(),
    about.status === "ready" ? about.data : null,
  );
}

export default async function ClubPage() {
  const [settings, about] = await Promise.all([getClubSettings(), getClubAbout()]);
  return <ClubContent settings={settings} about={about} />;
}
