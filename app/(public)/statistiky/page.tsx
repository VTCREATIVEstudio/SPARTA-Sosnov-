import { StatisticsContent } from "@/components/standings/statistics-content";
import { getPublicStatisticsState } from "@/features/standings/standings-cache";
import { createStatisticsMetadata } from "@/features/standings/standings-seo";
import { getSiteUrl } from "@/lib/env";

export const revalidate = 300;

export async function generateMetadata() {
  return createStatisticsMetadata(await getPublicStatisticsState(), getSiteUrl());
}

export default async function StatisticsPage() {
  return <StatisticsContent state={await getPublicStatisticsState()} />;
}
