import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { GalleriesContent } from "@/components/galleries/galleries-content";
import { getPublicGalleriesState } from "@/features/galleries/galleries-cache";
import { createGalleriesMetadata } from "@/features/galleries/galleries-seo";
import { getSiteUrl } from "@/lib/env";

type GalleriesPageProps = Readonly<{
  searchParams: Promise<Readonly<Record<string, string | string[] | undefined>>>;
}>;

export const revalidate = 300;

async function getPageInput(searchParams: GalleriesPageProps["searchParams"]) {
  return (await searchParams).page;
}

export async function generateMetadata({ searchParams }: GalleriesPageProps): Promise<Metadata> {
  return createGalleriesMetadata(
    await getPublicGalleriesState(await getPageInput(searchParams)),
    getSiteUrl(),
  );
}

export default async function GalleriesPage({ searchParams }: GalleriesPageProps) {
  const state = await getPublicGalleriesState(await getPageInput(searchParams));
  if (state.status === "not-found") notFound();
  return <GalleriesContent state={state} />;
}
