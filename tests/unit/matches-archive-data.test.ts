import { describe, expect, it, vi } from "vitest";

import type { PublicMatchDto } from "@/data-access/matches";
import {
  PUBLIC_MATCH_ARCHIVE_PAGE_SIZE,
  readPublicMatchArchivePage,
} from "@/features/matches/matches-data";
import { createMatchPresentation } from "@/features/matches/match-presentation";
import type { PaginatedResult } from "@/lib/application/contracts";

function match(slug: string, status: PublicMatchDto["status"] = "played"): PublicMatchDto {
  return {
    ...createMatchPresentation({
      awayScore: status === "played" ? 0 : null,
      clubSide: "away",
      clubTeamName: "SPARTA Sosnová A",
      homeScore: status === "played" ? 2 : null,
      opponentName: "Soupeř FC",
      status,
    }),
    competitionEditionId: "55555555-5555-4555-8555-555555555555",
    competitionName: "Okresní přebor",
    halftimeAwayScore: null,
    halftimeHomeScore: null,
    id: "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa",
    kickoffAt: "2026-09-20T15:00:00Z",
    opponentId: "bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb",
    publicNote: null,
    season: null,
    slug,
    status,
    teamId: "22222222-2222-4222-8222-222222222222",
    teamIsPubliclyLinkable: true,
    teamSeasonId: "33333333-3333-4333-8333-333333333333",
    teamSlug: "a-tym",
    venue: null,
  };
}

function page(
  items: readonly PublicMatchDto[],
  currentPage: number,
  total: number,
): PaginatedResult<PublicMatchDto> {
  return {
    items,
    page: currentPage,
    pageSize: PUBLIC_MATCH_ARCHIVE_PAGE_SIZE,
    total,
    totalPages: Math.ceil(total / PUBLIC_MATCH_ARCHIVE_PAGE_SIZE),
  };
}

describe("readPublicMatchArchivePage", () => {
  it("validates a server page, maps presentation DTOs, and preserves null season/venue", async () => {
    const read = vi.fn(async (requestedPage: number) =>
      page([match("newest"), match("older", "postponed")], requestedPage, 22),
    );

    const state = await readPublicMatchArchivePage("2", read);

    expect(read).toHaveBeenCalledWith(2);
    expect(state).toMatchObject({ status: "ready", data: { page: 2, total: 22, totalPages: 2 } });
    if (state.status === "ready") {
      expect(state.data.items[0]).toMatchObject({
        away: { isClub: true, name: "SPARTA Sosnová A" },
        home: { isClub: false, name: "Soupeř FC" },
        score: { home: 2, away: 0 },
        season: null,
        venue: null,
      });
      expect(state.data.items[1]).toMatchObject({ score: null, status: "postponed" });
    }
  });

  it.each(["0", "-1", "abc", "10001", ["1", "2"]])(
    "rejects invalid page input %s without querying",
    async (pageInput) => {
      const read = vi.fn(async () => page([], 1, 0));

      await expect(readPublicMatchArchivePage(pageInput, read)).resolves.toEqual({
        status: "invalid-page",
      });
      expect(read).not.toHaveBeenCalled();
    },
  );

  it("distinguishes an empty archive from a page outside available range", async () => {
    const read = vi.fn(async (requestedPage: number) =>
      requestedPage === 1 ? page([], 1, 0) : page([], requestedPage, 21),
    );

    await expect(readPublicMatchArchivePage(undefined, read)).resolves.toEqual({ status: "empty" });
    await expect(readPublicMatchArchivePage("3", read)).resolves.toEqual({
      page: 3,
      status: "out-of-range",
      totalPages: 2,
    });
  });

  it("returns a safe error state when the public reader fails", async () => {
    await expect(
      readPublicMatchArchivePage("1", async () => {
        throw new Error("database details");
      }),
    ).resolves.toEqual({ status: "error" });
  });
});
