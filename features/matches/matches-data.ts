import "server-only";

import { getPublicMatches, type PublicMatchDto } from "@/data-access/matches";
import { isoDateTimeSchema, type PaginatedResult } from "@/lib/application/contracts";
import { parseApplicationInput } from "@/lib/application/errors";

import {
  toPublicMatchPresentationDto,
  type PublicMatchPresentationDto,
} from "./match-public-presentation";

export type PublicMatchPresentationPage = PaginatedResult<PublicMatchPresentationDto>;

export type PublicMatchSection<T> =
  Readonly<{ data: T; status: "ready" }> | Readonly<{ status: "error" }>;

export type PublicMatchOverview = Readonly<{
  latestResult: PublicMatchSection<PublicMatchPresentationDto | null>;
  nextMatch: PublicMatchSection<PublicMatchPresentationDto | null>;
}>;

export type PublicMatchReader = (input: unknown) => Promise<PaginatedResult<PublicMatchDto>>;

async function readMatchSection(
  read: () => Promise<PublicMatchPresentationDto | null>,
): Promise<PublicMatchSection<PublicMatchPresentationDto | null>> {
  try {
    return { data: await read(), status: "ready" };
  } catch {
    return { status: "error" };
  }
}

export async function getPublicMatchOverviewAt(
  now: unknown,
  readMatches: PublicMatchReader = getPublicMatches,
): Promise<PublicMatchOverview> {
  const nowIso = parseApplicationInput(isoDateTimeSchema, now);
  const [nextMatch, latestResult] = await Promise.all([
    readMatchSection(async () => {
      const result = await readMatches({
        from: nowIso,
        page: 1,
        pageSize: 1,
        sortDirection: "asc",
        status: "scheduled",
      });
      return result.items[0] ? toPublicMatchPresentationDto(result.items[0]) : null;
    }),
    readMatchSection(async () => {
      const result = await readMatches({
        page: 1,
        pageSize: 1,
        sortDirection: "desc",
        status: "played",
        to: nowIso,
      });
      return result.items[0] ? toPublicMatchPresentationDto(result.items[0]) : null;
    }),
  ]);

  return { latestResult, nextMatch };
}

export function mapPublicMatchPresentationPage(
  page: PaginatedResult<PublicMatchDto>,
): PublicMatchPresentationPage {
  return { ...page, items: page.items.map(toPublicMatchPresentationDto) };
}
