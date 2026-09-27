import "server-only";

import { getPublicMatchBySlug, getPublicMatches, type PublicMatchDto } from "@/data-access/matches";
import {
  isoDateTimeSchema,
  paginationInputSchema,
  slugSchema,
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

export type PublicMatchOverview = Readonly<{
  latestResult: PublicMatchSection<PublicMatchPresentationDto | null>;
  nextMatch: PublicMatchSection<PublicMatchPresentationDto | null>;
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
