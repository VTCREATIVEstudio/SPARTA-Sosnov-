import { describe, expect, it, vi } from "vitest";

import type { PublicMatchDto } from "@/data-access/matches";
import {
  toPublicMatchPresentationDto,
  type PublicMatchPresentationDto,
  type PublicMatchPresentationSource,
} from "@/features/matches/match-public-presentation";
import { getPublicMatchOverviewAt } from "@/features/matches/matches-data";
import { createMatchPresentation } from "@/features/matches/match-presentation";

const match = (overrides: Partial<PublicMatchDto> = {}): PublicMatchDto => {
  const clubSide = overrides.clubSide ?? "home";
  const clubTeamName = overrides.clubTeamName ?? "SPARTA Sosnová A";
  const presentation = createMatchPresentation({
    awayScore: overrides.awayScore ?? null,
    clubSide,
    clubTeamName,
    homeScore: overrides.homeScore ?? null,
    opponentName: "Soupeř FC",
    status: overrides.status ?? "scheduled",
  });

  return {
    ...presentation,
    competitionEditionId: "55555555-5555-4555-8555-555555555555",
    competitionName: "Okresní přebor",
    halftimeAwayScore: overrides.halftimeAwayScore ?? null,
    halftimeHomeScore: overrides.halftimeHomeScore ?? null,
    id: "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa",
    kickoffAt: "2026-09-28T15:00:00Z",
    opponentId: "bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb",
    teamIsPubliclyLinkable: true,
    publicNote: null,
    season: { name: "2026/27", slug: "2026-27" },
    slug: "sparta-sosnova-soupe-rez",
    status: overrides.status ?? "scheduled",
    teamId: "22222222-2222-4222-8222-222222222222",
    teamSeasonId: "33333333-3333-4333-8333-333333333333",
    teamSlug: "a-tym",
    venue: { city: "Sosnová", id: "cccccccc-cccc-4ccc-8ccc-cccccccccccc", name: "Hřiště" },
    ...overrides,
  };
};

const presentationSource = (dto: PublicMatchDto): PublicMatchPresentationSource => ({
  awayIsClub: dto.awayIsClub,
  awayScore: dto.awayScore,
  awayTeam: dto.awayTeam,
  clubTeamName: dto.clubTeamName,
  competitionName: dto.competitionName,
  homeIsClub: dto.homeIsClub,
  homeScore: dto.homeScore,
  halftimeAwayScore: dto.halftimeAwayScore,
  halftimeHomeScore: dto.halftimeHomeScore,
  homeTeam: dto.homeTeam,
  kickoffAt: dto.kickoffAt,
  publicNote: dto.publicNote,
  scoreLabel: dto.scoreLabel,
  season: dto.season,
  slug: dto.slug,
  status: dto.status,
  teamSlug: dto.teamSlug,
  teamIsPubliclyLinkable: dto.teamIsPubliclyLinkable,
  venue: dto.venue,
});

describe("toPublicMatchPresentationDto", () => {
  it.each(["scheduled", "postponed", "cancelled"] as const)(
    "neprezentuje skóre u stavu %s",
    (status) => {
      const dto = toPublicMatchPresentationDto(
        presentationSource(match({ status, homeScore: 3, awayScore: 1, scoreLabel: null })),
      );

      expect(dto.score).toBeNull();
    },
  );

  it("zobrazí skóre odehraného zápasu připravené přes MatchPresentation", () => {
    const dto = toPublicMatchPresentationDto(
      presentationSource(
        match({
          awayScore: 1,
          homeScore: 2,
          result: "win",
          scoreLabel: "2:1",
          status: "played",
        }),
      ),
    );

    expect(dto.score).toEqual({ away: 1, home: 2 });
  });

  it("zobrazí poločas pouze u odehraného zápasu s oběma hodnotami", () => {
    const played = toPublicMatchPresentationDto(
      presentationSource(
        match({
          awayScore: 1,
          halftimeAwayScore: 0,
          halftimeHomeScore: 1,
          homeScore: 2,
          status: "played",
        }),
      ),
    );
    const scheduled = toPublicMatchPresentationDto(
      presentationSource(
        match({ halftimeAwayScore: 0, halftimeHomeScore: 1, status: "scheduled" }),
      ),
    );

    expect(played.halftimeScore).toEqual({ away: 0, home: 1 });
    expect(scheduled.halftimeScore).toBeNull();
  });

  it("správně umístí klub na domácí i hostující stranu", () => {
    const home = toPublicMatchPresentationDto(presentationSource(match()));
    const awaySource = presentationSource(match({ clubSide: "away" }));
    const away = toPublicMatchPresentationDto(awaySource);

    expect(home.home).toEqual({ isClub: true, name: "SPARTA Sosnová A" });
    expect(home.away).toEqual({ isClub: false, name: "Soupeř FC" });
    expect(away.home).toEqual({ isClub: false, name: "Soupeř FC" });
    expect(away.away).toEqual({ isClub: true, name: "SPARTA Sosnová A" });
    expect(away.team.name).toBe("SPARTA Sosnová A");
    expect(awaySource).not.toHaveProperty("clubSide");
  });

  it("propaguje pouze oříznutou veřejnou poznámku a stav linkovatelnosti týmu", () => {
    const dto = toPublicMatchPresentationDto(
      presentationSource(
        match({
          publicNote: "  Výkop byl přesunut.  ",
          teamIsPubliclyLinkable: false,
        }),
      ),
    );
    const emptyNote = toPublicMatchPresentationDto(
      presentationSource(match({ publicNote: "   " })),
    );

    expect(dto.publicNote).toBe("Výkop byl přesunut.");
    expect(dto.team.isPubliclyLinkable).toBe(false);
    expect(emptyNote.publicNote).toBeNull();
  });

  it("vydává pouze veřejná prezentační pole bez interních UUID a clubSide", () => {
    const dto: PublicMatchPresentationDto = toPublicMatchPresentationDto(
      presentationSource(match()),
    );

    expect(dto).toEqual({
      away: { isClub: false, name: "Soupeř FC" },
      competition: "Okresní přebor",
      halftimeScore: null,
      home: { isClub: true, name: "SPARTA Sosnová A" },
      kickoffAt: "2026-09-28T15:00:00Z",
      publicNote: null,
      score: null,
      season: { name: "2026/27", slug: "2026-27" },
      slug: "sparta-sosnova-soupe-rez",
      status: "scheduled",
      team: { isPubliclyLinkable: true, name: "SPARTA Sosnová A", slug: "a-tym" },
      venue: { city: "Sosnová", name: "Hřiště" },
    });
    expect(JSON.stringify(dto)).not.toMatch(/[0-9a-f]{8}-[0-9a-f-]{27}/i);
    expect(dto).not.toHaveProperty("clubSide");
  });
});

describe("getPublicMatchOverviewAt", () => {
  it("loads bounded upcoming matches and recent results with injected time", async () => {
    const readMatches = vi.fn(async (input: unknown) => {
      const filters = input as { status?: "played" | "scheduled"; pageSize: number };
      const items =
        filters.status === "played"
          ? [
              match({
                awayScore: 0,
                homeScore: 1,
                result: "win",
                scoreLabel: "1:0",
                status: "played",
              }),
              match({
                awayScore: 2,
                homeScore: 2,
                result: "draw",
                scoreLabel: "2:2",
                slug: "dalsi-zapas",
                status: "played",
              }),
            ]
          : [match({ status: "postponed" })];
      return {
        items,
        page: 1,
        pageSize: filters.pageSize,
        total: items.length,
        totalPages: 1,
      };
    });

    const result = await getPublicMatchOverviewAt("2026-09-27T12:00:00Z", readMatches);

    expect(readMatches).toHaveBeenNthCalledWith(1, {
      from: "2026-09-27T12:00:00Z",
      page: 1,
      pageSize: 20,
      sortDirection: "asc",
    });
    expect(readMatches).toHaveBeenNthCalledWith(2, {
      page: 1,
      pageSize: 5,
      sortDirection: "desc",
      status: "played",
      to: "2026-09-27T12:00:00Z",
    });
    expect(result.upcomingMatches).toMatchObject({
      status: "ready",
      data: [{ status: "postponed" }],
    });
    expect(result.recentResults).toMatchObject({
      status: "ready",
      data: [{ score: { away: 0, home: 1 } }, { score: { away: 2, home: 2 } }],
    });
  });

  it("keeps one available section when the other public query fails", async () => {
    const readMatches = vi.fn(async (input: unknown) => {
      const filters = input as { from?: string; pageSize: number };
      if (filters.from) throw new Error("private database detail");
      const item = match({
        awayScore: 0,
        homeScore: 1,
        result: "win",
        scoreLabel: "1:0",
        status: "played",
      });
      return { items: [item], page: 1, pageSize: filters.pageSize, total: 1, totalPages: 1 };
    });

    const result = await getPublicMatchOverviewAt("2026-09-27T12:00:00Z", readMatches);

    expect(result.upcomingMatches).toEqual({ status: "error" });
    expect(result.recentResults).toMatchObject({
      status: "ready",
      data: [{ score: { away: 0, home: 1 } }],
    });
  });
});
