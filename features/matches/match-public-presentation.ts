import type { PublicMatchDto } from "@/data-access/matches";
import type { MatchStatus } from "@/features/matches/match-presentation";

export type PublicMatchPresentationSource = Pick<
  PublicMatchDto,
  | "awayIsClub"
  | "awayScore"
  | "awayTeam"
  | "clubTeamName"
  | "competitionName"
  | "homeIsClub"
  | "homeScore"
  | "halftimeAwayScore"
  | "halftimeHomeScore"
  | "homeTeam"
  | "kickoffAt"
  | "scoreLabel"
  | "season"
  | "slug"
  | "status"
  | "teamSlug"
  | "teamIsPubliclyLinkable"
  | "publicNote"
  | "venue"
>;

export type PublicMatchPresentationDto = Readonly<{
  away: Readonly<{ isClub: boolean; name: string }>;
  competition: string;
  home: Readonly<{ isClub: boolean; name: string }>;
  halftimeScore: Readonly<{ away: number; home: number }> | null;
  kickoffAt: string;
  score: Readonly<{ away: number; home: number }> | null;
  season: Readonly<{ name: string; slug: string }> | null;
  slug: string;
  status: MatchStatus;
  publicNote: string | null;
  team: Readonly<{ isPubliclyLinkable: boolean; name: string; slug: string }>;
  venue: Readonly<{ city: string | null; name: string }> | null;
}>;

export function toPublicMatchPresentationDto(
  match: PublicMatchPresentationSource,
): PublicMatchPresentationDto {
  const score =
    match.status === "played" &&
    match.scoreLabel !== null &&
    match.homeScore !== null &&
    match.awayScore !== null
      ? { away: match.awayScore, home: match.homeScore }
      : null;
  const publicNote = match.publicNote?.trim() || null;

  return {
    away: { isClub: match.awayIsClub, name: match.awayTeam },
    competition: match.competitionName,
    home: { isClub: match.homeIsClub, name: match.homeTeam },
    halftimeScore:
      match.status === "played" &&
      match.halftimeHomeScore !== null &&
      match.halftimeAwayScore !== null
        ? { away: match.halftimeAwayScore, home: match.halftimeHomeScore }
        : null,
    kickoffAt: match.kickoffAt,
    publicNote,
    score,
    season: match.season,
    slug: match.slug,
    status: match.status,
    team: {
      isPubliclyLinkable: match.teamIsPubliclyLinkable,
      name: match.clubTeamName,
      slug: match.teamSlug,
    },
    venue: match.venue ? { city: match.venue.city, name: match.venue.name } : null,
  };
}
