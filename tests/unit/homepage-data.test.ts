import { describe, expect, it, vi } from "vitest";

import { getHomepageDataAt, type HomepageDataReaders } from "@/features/homepage/homepage-data";
import type { PaginatedResult } from "@/lib/application/contracts";
import { ApplicationError } from "@/lib/application/errors";

const now = "2026-09-05T10:00:00.000Z";

const siteSettings = {
  contact: {},
  defaultMetaDescription: "Oficiální klubový web.",
  defaultMetaTitle: "SPARTA Sosnová",
  favicon: null,
  featuredArticleId: null,
  featuredGalleryId: null,
  foundedYear: 1965,
  officialName: "TJ Sparta Sosnová",
  socialLinks: [],
} as const;

function page<T>(items: readonly T[]): PaginatedResult<T> {
  return {
    items,
    page: 1,
    pageSize: Math.max(items.length, 1),
    total: items.length,
    totalPages: items.length === 0 ? 0 : 1,
  };
}

function createReaders(): HomepageDataReaders {
  return {
    getEvents: vi.fn().mockResolvedValue(page([])),
    getMatches: vi.fn().mockResolvedValue(page([])),
    getPartners: vi.fn().mockResolvedValue(page([])),
    getSiteSettings: vi.fn().mockResolvedValue(siteSettings),
  };
}

describe("homepage datová orchestrace", () => {
  it("spustí úzké deterministické public dotazy a zachová prázdné výsledky", async () => {
    const readers = createReaders();

    const result = await getHomepageDataAt(now, readers);

    expect(readers.getMatches).toHaveBeenNthCalledWith(1, {
      from: now,
      page: 1,
      pageSize: 1,
      sortDirection: "asc",
      status: "scheduled",
    });
    expect(readers.getMatches).toHaveBeenNthCalledWith(2, {
      page: 1,
      pageSize: 1,
      sortDirection: "desc",
      status: "played",
      to: now,
    });
    expect(readers.getEvents).toHaveBeenCalledWith({
      from: now,
      page: 1,
      pageSize: 3,
      sortDirection: "asc",
    });
    expect(readers.getPartners).toHaveBeenCalledWith({ page: 1, pageSize: 10 });
    expect(result.nextMatch).toEqual({ data: null, status: "ready" });
    expect(result.latestResult).toEqual({ data: null, status: "ready" });
    expect(result.siteSettings).toEqual(siteSettings);
  });

  it("izoluje chybu jedné obsahové domény bez závislosti na odložených novinkách", async () => {
    const readers = createReaders();
    vi.mocked(readers.getEvents).mockRejectedValue(
      new ApplicationError("DATA_ACCESS_FAILED", "Data se nepodařilo načíst."),
    );

    const result = await getHomepageDataAt(now, readers);

    expect(result.events).toEqual({
      error: { code: "DATA_ACCESS_FAILED", message: "Data se nepodařilo načíst." },
      status: "error",
    });
    expect(result.partners).toEqual({ data: [], status: "ready" });
    expect(result).not.toHaveProperty("articles");
  });

  it("ponechá chybějící globální nastavení jako kritickou route chybu", async () => {
    const readers = createReaders();
    vi.mocked(readers.getSiteSettings).mockRejectedValue(
      new ApplicationError("NOT_FOUND", "Globální nastavení webu nebylo nalezeno."),
    );

    await expect(getHomepageDataAt(now, readers)).rejects.toMatchObject({ code: "NOT_FOUND" });
  });

  it("odmítne neplatný čas před spuštěním dotazů", async () => {
    const readers = createReaders();

    await expect(getHomepageDataAt("neplatný čas", readers)).rejects.toMatchObject({
      code: "INVALID_INPUT",
    });
    expect(readers.getSiteSettings).not.toHaveBeenCalled();
    expect(readers.getMatches).not.toHaveBeenCalled();
  });
});
