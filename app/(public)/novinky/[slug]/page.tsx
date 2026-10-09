import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { ArticleContent } from "@/components/articles/articles-content";
import { getPublicArticleState } from "@/features/articles/articles-cache";
import { createArticleJsonLd, createArticleMetadata } from "@/features/articles/articles-seo";
import { serializeJsonLd } from "@/features/homepage/homepage-seo";
import { getSiteUrl } from "@/lib/env";

type ArticlePageProps = Readonly<{ params: Promise<Readonly<{ slug: string }>> }>;

export const revalidate = 300;

export async function generateMetadata({ params }: ArticlePageProps): Promise<Metadata> {
  return createArticleMetadata(await getPublicArticleState((await params).slug), getSiteUrl());
}

export default async function ArticlePage({ params }: ArticlePageProps) {
  const state = await getPublicArticleState((await params).slug);
  if (state.status === "not-found") notFound();
  return (
    <>
      {state.status === "ready" ? (
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: serializeJsonLd(createArticleJsonLd(state, getSiteUrl())),
          }}
        />
      ) : null}
      <ArticleContent state={state} />
    </>
  );
}
