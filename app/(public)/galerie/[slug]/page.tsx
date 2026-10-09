import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { GalleryContent } from "@/components/galleries/galleries-content";
import { getPublicGalleryState } from "@/features/galleries/galleries-cache";
import { createGalleryJsonLd, createGalleryMetadata } from "@/features/galleries/galleries-seo";
import { serializeJsonLd } from "@/features/homepage/homepage-seo";
import { getSiteUrl } from "@/lib/env";

type GalleryPageProps = Readonly<{ params: Promise<Readonly<{ slug: string }>> }>;

export const revalidate = 300;

export async function generateMetadata({ params }: GalleryPageProps): Promise<Metadata> {
  return createGalleryMetadata(await getPublicGalleryState((await params).slug), getSiteUrl());
}

export default async function GalleryPage({ params }: GalleryPageProps) {
  const state = await getPublicGalleryState((await params).slug);
  if (state.status === "not-found") notFound();
  return (
    <>
      {state.status === "ready" && state.data.photos.length > 0 ? (
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: serializeJsonLd(createGalleryJsonLd(state, getSiteUrl())),
          }}
        />
      ) : null}
      <GalleryContent state={state} />
    </>
  );
}
