import { describe, expect, it, vi } from "vitest";

import type { PublicMatchDto } from "@/data-access/matches";
import { readPublicMatchDetail } from "@/features/matches/matches-data";
import { createMatchPresentation } from "@/features/matches/match-presentation";
import { ApplicationError } from "@/lib/application/errors";

function match(status: PublicMatchDto["status"] = "scheduled"): PublicMatchDto {
  return {
    ...createMatchPresentation({
      awayScore: status === "played" ? 1 : null,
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
    kickoffAt: "2026-09-28T15:00:00Z",
    opponentId: "bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb",
    publicNote: null,
    season: { name: "2026/27", slug: "2026-27" },
    slug: "sparta-sosnova-souper",
    status,
    teamId: "22222222-2222-4222-8222-222222222222",
    teamIsPubliclyLinkable: true,
    teamSeasonId: "33333333-3333-4333-8333-333333333333",
    teamSlug: "a-tym",
    venue: { city: "Sosnová", id: "cccccccc-cccc-4ccc-8ccc-cccccccccccc", name: "Hřiště" },
  };
}

describe("readPublicMatchDetail", () => {
  it("validates the slug and maps home/away using MatchPresentation output", async () => {
    const read = vi.fn(async () => match());

    const state = await readPublicMatchDetail("sparta-sosnova-souper", read);

    expect(read).toHaveBeenCalledWith("sparta-sosnova-souper");
    expect(state).toMatchObject({
      status: "ready",
      data: {
        home: { isClub: false, name: "Soupeř FC" },
        away: { isClub: true, name: "SPARTA Sosnová A" },
        score: null,
      },
    });
    if (state.status === "ready") expect(state.data).not.toHaveProperty("clubSide");
  });

  it("returns not-found for invalid slugs without querying the data layer", async () => {
    const read = vi.fn(async () => match());

    await expect(readPublicMatchDetail("Bad slug", read)).resolves.toEqual({
      status: "not-found",
    });
    expect(read).not.toHaveBeenCalled();
  });

  it("rejects the reserved archive route slug before querying", async () => {
    const read = vi.fn(async () => match());

    await expect(readPublicMatchDetail("archiv", read)).resolves.toEqual({ status: "not-found" });
    expect(read).not.toHaveBeenCalled();
  });

  it("maps only an actual data-layer not-found to not-found", async () => {
    const notFound = vi.fn(async () => {
      throw new ApplicationError("NOT_FOUND", "hidden detail");
    });
    const invalidInput = vi.fn(async () => {
      throw new ApplicationError("INVALID_INPUT", "hidden detail");
    });
    const failure = vi.fn(async () => {
      throw new Error("database detail");
    });

    await expect(readPublicMatchDetail("known-shape", notFound)).resolves.toEqual({
      status: "not-found",
    });
    await expect(readPublicMatchDetail("known-shape", invalidInput)).resolves.toEqual({
      status: "error",
    });
    await expect(readPublicMatchDetail("known-shape", failure)).resolves.toEqual({
      status: "error",
    });
  });
});
