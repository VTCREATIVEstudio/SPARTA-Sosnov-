import { ContactContent } from "@/components/club/club-content";
import { getClubSettings } from "@/features/club/club-cache";
import { createClubMetadata } from "@/features/club/club-seo";
import { getSiteUrl } from "@/lib/env";

export const revalidate = 300;

export async function generateMetadata() {
  const settings = await getClubSettings();
  return createClubMetadata(
    "kontakt",
    settings.status === "ready" ? settings.data : null,
    getSiteUrl(),
  );
}

export default async function ContactPage() {
  return <ContactContent settings={await getClubSettings()} />;
}
