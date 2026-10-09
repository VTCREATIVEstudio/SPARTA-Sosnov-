import "server-only";

import type { PublicGalleryDetailDto, PublicGalleryListItemDto } from "@/data-access/galleries";
import type { PaginatedResult } from "@/lib/application/contracts";
import { ApplicationError } from "@/lib/application/errors";

export const GALLERY_PAGE_SIZE = 12;

export type PublicGalleriesState =
  | Readonly<{ status: "ready"; data: PaginatedResult<PublicGalleryListItemDto> }>
  | Readonly<{ status: "empty" | "not-found" | "error" }>;

export type PublicGalleryState =
  | Readonly<{ status: "ready"; data: PublicGalleryDetailDto }>
  | Readonly<{ status: "not-found" | "error" }>;

export function parseGalleryPage(value: unknown): number | null {
  if (value === undefined) return 1;
  if (typeof value !== "string" || !/^[1-9]\d{0,4}$/u.test(value)) return null;
  const page = Number(value);
  return page <= 10_000 ? page : null;
}

export async function readPublicGalleries(
  pageInput: unknown,
  read: (page: number) => Promise<PaginatedResult<PublicGalleryListItemDto>>,
): Promise<PublicGalleriesState> {
  const page = parseGalleryPage(pageInput);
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

export async function readPublicGallery(
  read: () => Promise<PublicGalleryDetailDto>,
): Promise<PublicGalleryState> {
  try {
    return { status: "ready", data: await read() };
  } catch (error) {
    if (error instanceof ApplicationError && ["NOT_FOUND", "INVALID_INPUT"].includes(error.code)) {
      return { status: "not-found" };
    }
    return { status: "error" };
  }
}
