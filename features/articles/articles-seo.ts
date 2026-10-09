import type { Metadata } from "next";

import { getPublicMediaUrl } from "@/features/media/public-media";

import type { PublicArticleState, PublicNewsState } from "./articles-data";

const newsTitle = "Novinky | SPARTA Sosnová";
const newsDescription = "Publikované klubové novinky fotbalového klubu SPARTA Sosnová.";

function fallbackImage(siteUrl: URL) {
  return {
    alt: "SPARTA Sosnová",
    height: 630,
    url: new URL("/social/opengraph-image.jpg", siteUrl).toString(),
    width: 1200,
  };
}

export function createNewsMetadata(state: PublicNewsState, siteUrl: URL): Metadata {
  const base = new URL("/novinky", siteUrl).toString();
  const page = state.status === "ready" ? state.data.page : 1;
  const canonical = page > 1 ? `${base}?page=${page}` : base;
  return {
    ...(state.status === "not-found" ? {} : { alternates: { canonical } }),
    description: newsDescription,
    openGraph: {
      description: newsDescription,
      images: [fallbackImage(siteUrl)],
      locale: "cs_CZ",
      siteName: "SPARTA Sosnová",
      title: newsTitle,
      type: "website",
      url: canonical,
    },
    robots: { follow: true, index: state.status === "ready" && page === 1 },
    title: { absolute: newsTitle },
  };
}

export function createArticleMetadata(state: PublicArticleState, siteUrl: URL): Metadata {
  if (state.status !== "ready") {
    return {
      robots: { follow: true, index: false },
      title: {
        absolute:
          state.status === "not-found"
            ? "Článek nebyl nalezen | SPARTA Sosnová"
            : "Článek je dočasně nedostupný | SPARTA Sosnová",
      },
    };
  }
  const article = state.data;
  const title = article.metaTitle?.trim() || `${article.title} | SPARTA Sosnová`;
  const description = article.metaDescription?.trim() || article.excerpt;
  const canonical = new URL(`/novinky/${encodeURIComponent(article.slug)}`, siteUrl).toString();
  return {
    alternates: { canonical },
    description,
    openGraph: {
      description,
      images: [
        article.cover
          ? {
              alt: article.cover.altText?.trim() || article.title,
              url: getPublicMediaUrl(article.cover.objectPath),
              ...(article.cover.width && article.cover.height
                ? { width: article.cover.width, height: article.cover.height }
                : {}),
            }
          : fallbackImage(siteUrl),
      ],
      locale: "cs_CZ",
      publishedTime: article.publishedAt,
      siteName: "SPARTA Sosnová",
      title,
      type: "article",
      url: canonical,
    },
    robots: { follow: true, index: true },
    title: { absolute: title },
  };
}

export function createArticleJsonLd(
  state: Extract<PublicArticleState, { status: "ready" }>,
  siteUrl: URL,
) {
  const article = state.data;
  return {
    "@context": "https://schema.org",
    "@type": "NewsArticle",
    datePublished: article.publishedAt,
    description: article.metaDescription?.trim() || article.excerpt,
    headline: article.title,
    ...(article.cover ? { image: getPublicMediaUrl(article.cover.objectPath) } : {}),
    mainEntityOfPage: new URL(`/novinky/${encodeURIComponent(article.slug)}`, siteUrl).toString(),
    publisher: { "@type": "SportsOrganization", name: "SPARTA Sosnová" },
  } as const;
}
