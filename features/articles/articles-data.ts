import "server-only";

import type { PublicArticleDetailDto, PublicArticleListItemDto } from "@/data-access/articles";
import { parseClubBody, type ClubBody } from "@/features/club/club-presentation";
import type { PaginatedResult } from "@/lib/application/contracts";
import { ApplicationError } from "@/lib/application/errors";

export const NEWS_PAGE_SIZE = 12;

export type PublicNewsState =
  | Readonly<{ status: "ready"; data: PaginatedResult<PublicArticleListItemDto> }>
  | Readonly<{ status: "empty" | "not-found" | "error" }>;

export type PublicArticleState =
  | Readonly<{
      status: "ready";
      data: PublicArticleDetailDto;
      body: Extract<ClubBody, { status: "ready" }>;
    }>
  | Readonly<{ status: "not-found" | "error" }>;

export function parseNewsPage(value: unknown): number | null {
  if (value === undefined) return 1;
  if (typeof value !== "string" || !/^[1-9]\d{0,4}$/u.test(value)) return null;
  const page = Number(value);
  return page <= 10_000 ? page : null;
}

export async function readPublicNews(
  pageInput: unknown,
  read: (page: number) => Promise<PaginatedResult<PublicArticleListItemDto>>,
): Promise<PublicNewsState> {
  const page = parseNewsPage(pageInput);
  if (page === null) return { status: "not-found" };
  try {
    const data = await read(page);
    if (data.total === 0) return page === 1 ? { status: "empty" } : { status: "not-found" };
    if (page > data.totalPages || data.items.length === 0) return { status: "not-found" };
    return { status: "ready", data };
  } catch {
    return { status: "error" };
  }
}

export async function readPublicArticle(
  read: () => Promise<PublicArticleDetailDto>,
): Promise<PublicArticleState> {
  try {
    const data = await read();
    const body = parseClubBody(data.body);
    if (body.status !== "ready") return { status: "error" };
    return { status: "ready", data, body };
  } catch (error) {
    if (error instanceof ApplicationError && ["NOT_FOUND", "INVALID_INPUT"].includes(error.code)) {
      return { status: "not-found" };
    }
    return { status: "error" };
  }
}
