import { describe, expect, it } from "vitest";

import { createMatchPresentation } from "@/features/matches/match-presentation";

describe("createMatchPresentation", () => {
  it("prezentuje klub jako domácí a odvodí výhru", () => {
    expect(
      createMatchPresentation({
        clubSide: "home",
        clubTeamName: "SPARTA Sosnová",
        opponentName: "Testovací soupeř",
        status: "played",
        homeScore: 4,
        awayScore: 2,
      }),
    ).toEqual({
      awayIsClub: false,
      homeTeam: "SPARTA Sosnová",
      homeIsClub: true,
      awayTeam: "Testovací soupeř",
      clubTeamName: "SPARTA Sosnová",
      homeScore: 4,
      awayScore: 2,
      clubSide: "home",
      result: "win",
      scoreLabel: "4:2",
    });
  });

  it("prezentuje klub jako hosty a odvodí výhru", () => {
    const presentation = createMatchPresentation({
      clubSide: "away",
      clubTeamName: "SPARTA Sosnová",
      opponentName: "Testovací soupeř",
      status: "played",
      homeScore: 0,
      awayScore: 1,
    });

    expect(presentation.awayTeam).toBe("SPARTA Sosnová");
    expect(presentation.awayIsClub).toBe(true);
    expect(presentation.homeIsClub).toBe(false);
    expect(presentation.clubTeamName).toBe("SPARTA Sosnová");
    expect(presentation.result).toBe("win");
  });

  it("nezveřejní skóre neodehraného zápasu", () => {
    const presentation = createMatchPresentation({
      clubSide: "home",
      clubTeamName: "SPARTA Sosnová",
      opponentName: "Testovací soupeř",
      status: "postponed",
      homeScore: null,
      awayScore: null,
    });

    expect(presentation.result).toBeNull();
    expect(presentation.scoreLabel).toBeNull();
  });

  it("odmítne neplatné skóre odehraného zápasu", () => {
    expect(() =>
      createMatchPresentation({
        clubSide: "home",
        clubTeamName: "SPARTA Sosnová",
        opponentName: "Testovací soupeř",
        status: "played",
        homeScore: -1,
        awayScore: 0,
      }),
    ).toThrow("Odehraný zápas musí mít platné nezáporné celočíselné skóre.");
  });
});
