import "server-only";

import { getPublicMatchBySlug, getPublicMatches, type PublicMatchDto } from "@/data-access/matches";
import { isoDateTimeSchema, slugSchema, type PaginatedResult } from "@/lib/application/contracts";
import { ApplicationError, parseApplicationInput } from "@/lib/application/errors";

import {
  toPublicMatchPresentationDto,
  type PublicMatchPresentationDto,
} from "./match-public-presentation";

export type PublicMatchPresentationPage = PaginatedResult<PublicMatchPresentationDto>;

export type PublicMatchDetailState =
  | Readonly<{ data: PublicMatchPresentationDto; status: "ready" }>
  | Readonly<{ status: "not-found" }>
  | Readonly<{ status: "error" }>;

export type PublicMatchSection<T> =
  Readonly<{ data: T; status: "ready" }> | Readonly<{ status: "error" }>;

export type PublicMatchOverview = Readonly<{
  latestResult: PublicMatchSection<PublicMatchPresentationDto | null>;
  nextMatch: PublicMatchSection<PublicMatchPresentationDto | null>;
}>;

export type PublicMatchReader = (input: unknown) => Promise<PaginatedResult<PublicMatchDto>>;
export type PublicMatchDetailReader = (slug: string) => Promise<PublicMatchDto>;

export async function readPublicMatchDetail(
  slug: unknown,
  read: PublicMatchDetailReader = getPublicMatchBySlug,
): Promise<PublicMatchDetailState> {
  const parsedSlug = slugSchema.safeParse(slug);
  if (!parsedSlug.success) return { status: "not-found" };

  try {
    return { data: toPublicMatchPresentationDto(await read(parsedSlug.data)), status: "ready" };
  } catch (error) {
    if (error instanceof ApplicationError && error.code === "NOT_FOUND") {
      return { status: "not-found" };
    }
    return { status: "error" };
  }
}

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
