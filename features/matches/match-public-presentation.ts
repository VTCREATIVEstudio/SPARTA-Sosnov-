import type { PublicMatchDto } from "@/data-access/matches";
import type { MatchStatus } from "@/features/matches/match-presentation";

export type PublicMatchPresentationDto = Readonly<{
  away: Readonly<{ isClub: boolean; name: string }>;
  competition: string;
  home: Readonly<{ isClub: boolean; name: string }>;
  kickoffAt: string;
  score: Readonly<{ away: number; home: number }> | null;
  season: Readonly<{ name: string; slug: string }> | null;
  slug: string;
  status: MatchStatus;
  team: Readonly<{ name: string; slug: string }>;
  venue: Readonly<{ city: string | null; name: string }> | null;
}>;

export function toPublicMatchPresentationDto(match: PublicMatchDto): PublicMatchPresentationDto {
  const score =
    match.status === "played" &&
    match.scoreLabel !== null &&
    match.homeScore !== null &&
    match.awayScore !== null
      ? { away: match.awayScore, home: match.homeScore }
      : null;

  return {
    away: { isClub: match.clubSide === "away", name: match.awayTeam },
    competition: match.competitionName,
    home: { isClub: match.clubSide === "home", name: match.homeTeam },
    kickoffAt: match.kickoffAt,
    score,
    season: match.season,
    slug: match.slug,
    status: match.status,
    team: {
      name: match.clubSide === "home" ? match.homeTeam : match.awayTeam,
      slug: match.teamSlug,
    },
    venue: match.venue ? { city: match.venue.city, name: match.venue.name } : null,
  };
}
