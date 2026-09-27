import { notFound } from "next/navigation";
import type { Metadata } from "next";

import { MatchDetailContent } from "@/components/matches/matches-content";
import { getPublicMatchState } from "@/features/matches/matches-cache";
import { createMatchDetailMetadata } from "@/features/matches/matches-seo";
import { getSiteUrl } from "@/lib/env";

type MatchPageProps = Readonly<{
  params: Promise<Readonly<{ "match-slug": string }>>;
}>;

export const revalidate = 300;

async function getSlug(params: MatchPageProps["params"]) {
  return (await params)["match-slug"];
}

export async function generateMetadata({ params }: MatchPageProps): Promise<Metadata> {
  return createMatchDetailMetadata(await getPublicMatchState(await getSlug(params)), getSiteUrl());
}

export default async function MatchDetailPage({ params }: MatchPageProps) {
  const state = await getPublicMatchState(await getSlug(params));
  if (state.status === "not-found") notFound();
  return <MatchDetailContent state={state} />;
}
