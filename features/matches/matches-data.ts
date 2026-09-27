import "server-only";

import { getPublicMatches, type PublicMatchDto } from "@/data-access/matches";
import { isoDateTimeSchema, type PaginatedResult } from "@/lib/application/contracts";
import { parseApplicationInput } from "@/lib/application/errors";

import {
  toPublicMatchPresentationDto,
  type PublicMatchPresentationDto,
} from "./match-public-presentation";

export type PublicMatchPresentationPage = PaginatedResult<PublicMatchPresentationDto>;

export type PublicMatchOverview = Readonly<{
  latestResult: PublicMatchPresentationDto | null;
  nextMatch: PublicMatchPresentationDto | null;
}>;

export type PublicMatchReader = (input: unknown) => Promise<PaginatedResult<PublicMatchDto>>;

export async function getPublicMatchOverviewAt(
  now: unknown,
  readMatches: PublicMatchReader = getPublicMatches,
): Promise<PublicMatchOverview> {
  const nowIso = parseApplicationInput(isoDateTimeSchema, now);
  const [nextMatch, latestResult] = await Promise.all([
    readMatches({
      from: nowIso,
      page: 1,
      pageSize: 1,
      sortDirection: "asc",
      status: "scheduled",
    }),
    readMatches({
      page: 1,
      pageSize: 1,
      sortDirection: "desc",
      status: "played",
      to: nowIso,
    }),
  ]);

  return {
    latestResult: latestResult.items[0]
      ? toPublicMatchPresentationDto(latestResult.items[0])
      : null,
    nextMatch: nextMatch.items[0] ? toPublicMatchPresentationDto(nextMatch.items[0]) : null,
  };
}

export function mapPublicMatchPresentationPage(
  page: PaginatedResult<PublicMatchDto>,
): PublicMatchPresentationPage {
  return { ...page, items: page.items.map(toPublicMatchPresentationDto) };
}
