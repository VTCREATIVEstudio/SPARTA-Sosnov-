import type { Metadata } from "next";

import { getPublicMediaUrl } from "@/features/media/public-media";

import type { PublicGalleriesState, PublicGalleryState } from "./galleries-data";

const title = "Galerie | SPARTA Sosnová";
const description = "Fotografie z dění fotbalového klubu SPARTA Sosnová.";

export function createGalleriesMetadata(state: PublicGalleriesState, siteUrl: URL): Metadata {
  const page = state.status === "ready" ? state.data.page : 1;
  const canonical = new URL(page > 1 ? `/galerie?page=${page}` : "/galerie", siteUrl).toString();
  return {
    ...(state.status === "not-found" ? {} : { alternates: { canonical } }),
    description,
    openGraph: {
      description,
      locale: "cs_CZ",
      siteName: "SPARTA Sosnová",
      title,
      type: "website",
      url: canonical,
    },
    robots: { follow: true, index: state.status === "ready" && page === 1 },
    title: { absolute: title },
  };
}

export function createGalleryMetadata(state: PublicGalleryState, siteUrl: URL): Metadata {
  if (state.status !== "ready" || state.data.photos.length === 0) {
    return {
      robots: { follow: true, index: false },
      title: {
        absolute:
          state.status === "not-found"
            ? "Galerie nebyla nalezena | SPARTA Sosnová"
            : state.status === "ready"
              ? `${state.data.title} | SPARTA Sosnová`
              : "Galerie je dočasně nedostupná | SPARTA Sosnová",
      },
    };
  }
  const gallery = state.data;
  const canonical = new URL(`/galerie/${encodeURIComponent(gallery.slug)}`, siteUrl).toString();
  const photo = gallery.photos[0];
  return {
    alternates: { canonical },
    description: gallery.description?.trim() || description,
    openGraph: {
      description: gallery.description?.trim() || description,
      images: [
        {
          alt: photo.altText,
          url: getPublicMediaUrl(photo.objectPath),
          ...(photo.width && photo.height ? { width: photo.width, height: photo.height } : {}),
        },
      ],
      locale: "cs_CZ",
      siteName: "SPARTA Sosnová",
      title: `${gallery.title} | SPARTA Sosnová`,
      type: "website",
      url: canonical,
    },
    robots: { follow: true, index: true },
    title: { absolute: `${gallery.title} | SPARTA Sosnová` },
  };
}

export function createGalleryJsonLd(
  state: Extract<PublicGalleryState, { status: "ready" }>,
  siteUrl: URL,
) {
  return {
    "@context": "https://schema.org",
    "@type": "ImageGallery",
    ...(state.data.description ? { description: state.data.description } : {}),
    image: state.data.photos.map((photo) => getPublicMediaUrl(photo.objectPath)),
    mainEntityOfPage: new URL(
      `/galerie/${encodeURIComponent(state.data.slug)}`,
      siteUrl,
    ).toString(),
    name: state.data.title,
  } as const;
}
