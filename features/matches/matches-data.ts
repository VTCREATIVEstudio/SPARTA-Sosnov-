import "server-only";

import {
  getPublicMatchBySlug,
  getPublicMatches,
  matchSlugSchema,
  type PublicMatchDto,
} from "@/data-access/matches";
import {
  isoDateTimeSchema,
  paginationInputSchema,
  type PaginatedResult,
} from "@/lib/application/contracts";
import { ApplicationError, parseApplicationInput } from "@/lib/application/errors";

import {
  toPublicMatchPresentationDto,
  type PublicMatchPresentationDto,
} from "./match-public-presentation";

export type PublicMatchPresentationPage = PaginatedResult<PublicMatchPresentationDto>;
export const PUBLIC_MATCH_ARCHIVE_PAGE_SIZE = 20;

export type PublicMatchArchiveState =
  | Readonly<{ data: PublicMatchPresentationPage; status: "ready" }>
  | Readonly<{ page: number; status: "out-of-range"; totalPages: number }>
  | Readonly<{ status: "empty" }>
  | Readonly<{ status: "invalid-page" }>
  | Readonly<{ status: "error" }>;

export type PublicMatchDetailState =
  | Readonly<{ data: PublicMatchPresentationDto; status: "ready" }>
  | Readonly<{ status: "not-found" }>
  | Readonly<{ status: "error" }>;

export type PublicMatchSection<T> =
  Readonly<{ data: T; status: "ready" }> | Readonly<{ status: "error" }>;
export const PUBLIC_MATCH_UPCOMING_PAGE_SIZE = 20;
export const PUBLIC_MATCH_RECENT_RESULTS_PAGE_SIZE = 5;

export type PublicMatchOverview = Readonly<{
  recentResults: PublicMatchSection<readonly PublicMatchPresentationDto[]>;
  upcomingMatches: PublicMatchSection<readonly PublicMatchPresentationDto[]>;
}>;

export type PublicMatchReader = (input: unknown) => Promise<PaginatedResult<PublicMatchDto>>;
export type PublicMatchArchiveReader = (page: number) => Promise<PaginatedResult<PublicMatchDto>>;
export type PublicMatchDetailReader = (slug: string) => Promise<PublicMatchDto>;

export async function readPublicMatchArchivePage(
  pageInput: unknown,
  read: PublicMatchArchiveReader,
): Promise<PublicMatchArchiveState> {
  const pagination = paginationInputSchema.safeParse({
    page: pageInput,
    pageSize: PUBLIC_MATCH_ARCHIVE_PAGE_SIZE,
  });
  if (!pagination.success) return { status: "invalid-page" };

  try {
    const result = await read(pagination.data.page);
    if (result.total === 0) {
      return pagination.data.page === 1
        ? { status: "empty" }
        : { page: pagination.data.page, status: "out-of-range", totalPages: 0 };
    }
    if (pagination.data.page > result.totalPages) {
      return {
        page: pagination.data.page,
        status: "out-of-range",
        totalPages: result.totalPages,
      };
    }

    return { data: mapPublicMatchPresentationPage(result), status: "ready" };
  } catch {
    return { status: "error" };
  }
}

export async function readPublicMatchDetail(
  slug: unknown,
  read: PublicMatchDetailReader = getPublicMatchBySlug,
): Promise<PublicMatchDetailState> {
  const parsedSlug = matchSlugSchema.safeParse(slug);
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

async function readMatchSection<T>(read: () => Promise<T>): Promise<PublicMatchSection<T>> {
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
  const [upcomingMatches, recentResults] = await Promise.all([
    readMatchSection<readonly PublicMatchPresentationDto[]>(async () => {
      const result = await readMatches({
        from: nowIso,
        page: 1,
        pageSize: PUBLIC_MATCH_UPCOMING_PAGE_SIZE,
        sortDirection: "asc",
      });
      return result.items.map(toPublicMatchPresentationDto);
    }),
    readMatchSection<readonly PublicMatchPresentationDto[]>(async () => {
      const result = await readMatches({
        page: 1,
        pageSize: PUBLIC_MATCH_RECENT_RESULTS_PAGE_SIZE,
        sortDirection: "desc",
        status: "played",
        to: nowIso,
      });
      return result.items.map(toPublicMatchPresentationDto);
    }),
  ]);

  return { recentResults, upcomingMatches };
}

export function mapPublicMatchPresentationPage(
  page: PaginatedResult<PublicMatchDto>,
): PublicMatchPresentationPage {
  return { ...page, items: page.items.map(toPublicMatchPresentationDto) };
}
