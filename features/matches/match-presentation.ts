export type MatchStatus = "scheduled" | "postponed" | "cancelled" | "played" | "abandoned";
export type ClubSide = "home" | "away";
export type ClubResult = "win" | "draw" | "loss" | null;

export type MatchPresentationInput = Readonly<{
  clubSide: ClubSide;
  clubTeamName: string;
  opponentName: string;
  status: MatchStatus;
  homeScore: number | null;
  awayScore: number | null;
}>;

export type MatchPresentation = Readonly<{
  awayIsClub: boolean;
  homeTeam: string;
  homeIsClub: boolean;
  awayTeam: string;
  clubTeamName: string;
  homeScore: number | null;
  awayScore: number | null;
  clubSide: ClubSide;
  result: ClubResult;
  scoreLabel: string | null;
}>;

function assertValidPlayedScore(input: MatchPresentationInput) {
  if (input.status !== "played") {
    return;
  }

  if (
    input.homeScore === null ||
    input.awayScore === null ||
    !Number.isInteger(input.homeScore) ||
    !Number.isInteger(input.awayScore) ||
    input.homeScore < 0 ||
    input.awayScore < 0
  ) {
    throw new Error("Odehraný zápas musí mít platné nezáporné celočíselné skóre.");
  }
}

export function createMatchPresentation(input: MatchPresentationInput): MatchPresentation {
  assertValidPlayedScore(input);

  const homeIsClub = input.clubSide === "home";
  const awayIsClub = input.clubSide === "away";
  const homeTeam = homeIsClub ? input.clubTeamName : input.opponentName;
  const awayTeam = awayIsClub ? input.clubTeamName : input.opponentName;
  const hasPublicScore =
    input.status === "played" && input.homeScore !== null && input.awayScore !== null;

  if (!hasPublicScore) {
    return {
      awayIsClub,
      homeTeam,
      homeIsClub,
      awayTeam,
      clubTeamName: input.clubTeamName,
      homeScore: null,
      awayScore: null,
      clubSide: input.clubSide,
      result: null,
      scoreLabel: null,
    };
  }

  const clubScore = input.clubSide === "home" ? input.homeScore : input.awayScore;
  const opponentScore = input.clubSide === "home" ? input.awayScore : input.homeScore;
  const result: Exclude<ClubResult, null> =
    clubScore > opponentScore ? "win" : clubScore < opponentScore ? "loss" : "draw";

  return {
    awayIsClub,
    homeTeam,
    homeIsClub,
    awayTeam,
    clubTeamName: input.clubTeamName,
    homeScore: input.homeScore,
    awayScore: input.awayScore,
    clubSide: input.clubSide,
    result,
    scoreLabel: `${input.homeScore}:${input.awayScore}`,
  };
}
