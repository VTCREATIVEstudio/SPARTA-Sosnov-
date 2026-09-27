import { describe, expect, it, vi } from "vitest";

import type { PublicMatchDto } from "@/data-access/matches";
import {
  toPublicMatchPresentationDto,
  type PublicMatchPresentationDto,
} from "@/features/matches/match-public-presentation";
import { getPublicMatchOverviewAt } from "@/features/matches/matches-data";

const match = (overrides: Partial<PublicMatchDto> = {}): PublicMatchDto => ({
  awayScore: null,
  awayTeam: "Soupeř FC",
  clubSide: "home",
  competitionEditionId: "55555555-5555-4555-8555-555555555555",
  competitionName: "Okresní přebor",
  homeScore: null,
  homeTeam: "SPARTA Sosnová A",
  id: "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa",
  kickoffAt: "2026-09-28T15:00:00Z",
  opponentId: "bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb",
  publicNote: null,
  result: null,
  scoreLabel: null,
  season: { name: "2026/27", slug: "2026-27" },
  slug: "sparta-sosnova-soupe-rez",
  status: "scheduled",
  teamId: "22222222-2222-4222-8222-222222222222",
  teamSeasonId: "33333333-3333-4333-8333-333333333333",
  teamSlug: "a-tym",
  venue: { city: "Sosnová", id: "cccccccc-cccc-4ccc-8ccc-cccccccccccc", name: "Hřiště" },
  ...overrides,
});

describe("toPublicMatchPresentationDto", () => {
  it.each(["scheduled", "postponed", "cancelled"] as const)(
    "neprezentuje skóre u stavu %s",
    (status) => {
      const dto = toPublicMatchPresentationDto(
        match({ status, homeScore: 3, awayScore: 1, scoreLabel: null }),
      );

      expect(dto.score).toBeNull();
    },
  );

  it("zobrazí skóre odehraného zápasu připravené přes MatchPresentation", () => {
    const dto = toPublicMatchPresentationDto(
      match({
        awayScore: 1,
        homeScore: 2,
        result: "win",
        scoreLabel: "2:1",
        status: "played",
      }),
    );

    expect(dto.score).toEqual({ away: 1, home: 2 });
  });

  it("správně umístí klub na domácí i hostující stranu", () => {
    const home = toPublicMatchPresentationDto(match({ clubSide: "home" }));
    const away = toPublicMatchPresentationDto(
      match({
        awayTeam: "SPARTA Sosnová A",
        clubSide: "away",
        homeTeam: "Soupeř FC",
      }),
    );

    expect(home.home).toEqual({ isClub: true, name: "SPARTA Sosnová A" });
    expect(home.away).toEqual({ isClub: false, name: "Soupeř FC" });
    expect(away.home).toEqual({ isClub: false, name: "Soupeř FC" });
    expect(away.away).toEqual({ isClub: true, name: "SPARTA Sosnová A" });
    expect(away.team.name).toBe("SPARTA Sosnová A");
  });

  it("vydává pouze veřejná prezentační pole bez interních UUID a clubSide", () => {
    const dto: PublicMatchPresentationDto = toPublicMatchPresentationDto(match());

    expect(dto).toEqual({
      away: { isClub: false, name: "Soupeř FC" },
      competition: "Okresní přebor",
      home: { isClub: true, name: "SPARTA Sosnová A" },
      kickoffAt: "2026-09-28T15:00:00Z",
      score: null,
      season: { name: "2026/27", slug: "2026-27" },
      slug: "sparta-sosnova-soupe-rez",
      status: "scheduled",
      team: { name: "SPARTA Sosnová A", slug: "a-tym" },
      venue: { city: "Sosnová", name: "Hřiště" },
    });
    expect(JSON.stringify(dto)).not.toMatch(/[0-9a-f]{8}-[0-9a-f-]{27}/i);
    expect(dto).not.toHaveProperty("clubSide");
  });
});

describe("getPublicMatchOverviewAt", () => {
  it("uses the injected current time and bounded readers for both overview slices", async () => {
    const readMatches = vi.fn(async (input: unknown) => {
      const filters = input as { status: "played" | "scheduled" };
      const item =
        filters.status === "played"
          ? match({
              awayScore: 0,
              homeScore: 1,
              result: "win",
              scoreLabel: "1:0",
              status: "played",
            })
          : match();
      return { items: [item], page: 1, pageSize: 1, total: 1, totalPages: 1 };
    });

    const result = await getPublicMatchOverviewAt("2026-09-27T12:00:00Z", readMatches);

    expect(readMatches).toHaveBeenNthCalledWith(1, {
      from: "2026-09-27T12:00:00Z",
      page: 1,
      pageSize: 1,
      sortDirection: "asc",
      status: "scheduled",
    });
    expect(readMatches).toHaveBeenNthCalledWith(2, {
      page: 1,
      pageSize: 1,
      sortDirection: "desc",
      status: "played",
      to: "2026-09-27T12:00:00Z",
    });
    expect(result.nextMatch?.status).toBe("scheduled");
    expect(result.latestResult?.score).toEqual({ away: 0, home: 1 });
  });
});
