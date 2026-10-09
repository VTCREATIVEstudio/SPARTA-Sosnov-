import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { NewsContent } from "@/components/articles/articles-content";
import { getPublicNewsState } from "@/features/articles/articles-cache";
import { createNewsMetadata } from "@/features/articles/articles-seo";
import { getSiteUrl } from "@/lib/env";

type NewsPageProps = Readonly<{
  searchParams: Promise<Readonly<Record<string, string | string[] | undefined>>>;
}>;

export const revalidate = 300;

async function getPageInput(searchParams: NewsPageProps["searchParams"]) {
  return (await searchParams).page;
}

export async function generateMetadata({ searchParams }: NewsPageProps): Promise<Metadata> {
  return createNewsMetadata(
    await getPublicNewsState(await getPageInput(searchParams)),
    getSiteUrl(),
  );
}

export default async function NewsPage({ searchParams }: NewsPageProps) {
  const state = await getPublicNewsState(await getPageInput(searchParams));
  if (state.status === "not-found") notFound();
  return <NewsContent state={state} />;
}
