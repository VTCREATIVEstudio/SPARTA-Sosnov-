import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({ competitions: vi.fn(), standings: vi.fn(), teams: vi.fn() }));

vi.mock("@/data-access/competitions", () => ({
  getPublicCompetitionEditions: mocks.competitions,
}));
vi.mock("@/data-access/standings", () => ({ getPublicStandings: mocks.standings }));
vi.mock("@/data-access/teams", () => ({ getPublicTeams: mocks.teams }));

import { loadPublicStandings, readPublicStandings } from "@/features/standings/standings-data";

const clubSeasonId = "11111111-1111-4111-8111-111111111111";
const competitionId = "22222222-2222-4222-8222-222222222222";

beforeEach(() => {
  vi.clearAllMocks();
  mocks.teams.mockResolvedValue({
    items: [{ teamSeason: { id: clubSeasonId } }],
  });
  mocks.competitions.mockResolvedValue({
    items: [
      {
        competition: { slug: "macron-8-liga" },
        displayName: "MACRON 8. liga — Českolipská",
        id: competitionId,
        season: { name: "2026/27" },
        teamSeasonIds: [clubSeasonId],
      },
    ],
  });
  mocks.standings.mockResolvedValue({
    items: [
      {
        displayName: "SPARTA Sosnová A",
        drawn: 2,
        goalDifference: 7,
        goalsAgainst: 3,
        goalsFor: 10,
        id: "33333333-3333-4333-8333-333333333333",
        isClubTeam: true,
        lost: 1,
        played: 5,
        points: 11,
        position: 2,
        teamId: "44444444-4444-4444-8444-444444444444",
        teamSeasonId: clubSeasonId,
        teamSlug: "a-tym",
        won: 2,
      },
      {
        displayName: "TJ Soupeř",
        drawn: 0,
        goalDifference: -1,
        goalsAgainst: 4,
        goalsFor: 3,
        id: "55555555-5555-4555-8555-555555555555",
        isClubTeam: false,
        lost: 3,
        played: 5,
        points: 6,
        position: 4,
        teamId: "66666666-6666-4666-8666-666666666666",
        teamSeasonId: null,
        teamSlug: null,
        won: 2,
      },
    ],
  });
});

describe("public standings service", () => {
  it("resolves the relevant current edition and preserves position, points and goal difference", async () => {
    const state = await loadPublicStandings();

    expect(mocks.standings).toHaveBeenCalledWith({
      competitionEditionId: competitionId,
      page: 1,
      pageSize: 100,
    });
    expect(state).toMatchObject({
      status: "ready",
      data: {
        standings: [
          { position: 2, points: 11, goalDifference: 7, isClubTeam: true },
          { position: 4, points: 6, goalDifference: -1, isClubTeam: false },
        ],
      },
    });
    expect(JSON.stringify(state)).not.toContain(clubSeasonId);
    expect(JSON.stringify(state)).not.toContain(competitionId);
  });

  it("selects relevant editions by slug rather than by a hardcoded identifier", async () => {
    const otherEdition = {
      competition: { slug: "other" },
      displayName: "Jiná soutěž",
      id: "77777777-7777-4777-8777-777777777777",
      season: { name: "2026/27" },
      teamSeasonIds: [clubSeasonId],
    };
    mocks.competitions.mockResolvedValueOnce({
      items: [otherEdition],
    });

    const state = await loadPublicStandings("other");

    expect(mocks.standings).toHaveBeenCalledWith(
      expect.objectContaining({ competitionEditionId: "77777777-7777-4777-8777-777777777777" }),
    );
    expect(state).toMatchObject({ status: "ready", data: { competitionSlug: "other" } });
  });

  it("returns a truthful empty state when no active current competition is related to the club", async () => {
    mocks.competitions.mockResolvedValue({ items: [] });

    await expect(loadPublicStandings()).resolves.toEqual({ status: "empty", editions: [] });
    expect(mocks.standings).not.toHaveBeenCalled();
  });

  it("returns empty when the selected edition has no public rows", async () => {
    mocks.standings.mockResolvedValue({ items: [] });

    await expect(loadPublicStandings()).resolves.toMatchObject({
      status: "empty",
      selectedCompetitionName: "MACRON 8. liga — Českolipská",
      selectedCompetitionSlug: "macron-8-liga",
      editions: [{ displayName: "MACRON 8. liga — Českolipská", slug: "macron-8-liga" }],
    });
  });

  it("keeps a second public edition available when the selected edition is empty", async () => {
    mocks.competitions.mockResolvedValue({
      items: [
        {
          competition: { slug: "soutez-a" },
          displayName: "Soutěž A",
          id: competitionId,
          season: { name: "2026/27" },
          teamSeasonIds: [clubSeasonId],
        },
        {
          competition: { slug: "soutez-b" },
          displayName: "Soutěž B",
          id: "77777777-7777-4777-8777-777777777777",
          season: { name: "2026/27" },
          teamSeasonIds: [clubSeasonId],
        },
      ],
    });
    mocks.standings.mockResolvedValue({ items: [] });

    const state = await loadPublicStandings();

    expect(state).toMatchObject({
      status: "empty",
      selectedCompetitionName: "Soutěž A",
      selectedCompetitionSlug: "soutez-a",
      editions: [
        { displayName: "Soutěž A", slug: "soutez-a" },
        { displayName: "Soutěž B", slug: "soutez-b" },
      ],
    });
    expect(mocks.standings).toHaveBeenCalledTimes(1);
    expect(mocks.standings).toHaveBeenCalledWith(
      expect.objectContaining({ competitionEditionId: competitionId }),
    );
  });

  it("lets a transient read rejection escape the loader and converts it only at the public boundary", async () => {
    const transientFailure = new Error("private database detail");
    mocks.teams.mockRejectedValue(transientFailure);

    await expect(loadPublicStandings()).rejects.toBe(transientFailure);
    await expect(readPublicStandings(() => loadPublicStandings())).resolves.toEqual({
      status: "error",
    });
  });
});
