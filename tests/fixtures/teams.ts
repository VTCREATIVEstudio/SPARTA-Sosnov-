import type { PublicTeamDetailDto, PublicTeamListItemDto } from "@/data-access/teams";
import type { PublicTeamDetailData } from "@/features/teams/teams-data";

export const teamListItem: PublicTeamListItemDto = {
  category: "Muži",
  currentSeason: {
    id: "11111111-1111-4111-8111-111111111111",
    name: "2026/27",
    slug: "2026-27",
  },
  description: "A-tým fotbalového klubu.",
  id: "22222222-2222-4222-8222-222222222222",
  image: null,
  name: "SPARTA Sosnová A",
  slug: "a-tym",
  teamSeason: {
    id: "33333333-3333-4333-8333-333333333333",
    name: "SPARTA Sosnová A",
  },
};

export const teamDetail: PublicTeamDetailDto = {
  category: teamListItem.category,
  currentSeason: teamListItem.currentSeason,
  description: teamListItem.description,
  id: teamListItem.id,
  image: null,
  name: teamListItem.name,
  players: [
    {
      bio: null,
      displayName: "Michal Podroužek",
      displayOrder: 10,
      id: "44444444-4444-4444-8444-444444444444",
      isCaptain: true,
      jerseyNumber: 11,
      photo: null,
      position: "midfielder",
      slug: "michal-podrouzek",
    },
  ],
  slug: teamListItem.slug,
  staff: [
    {
      bio: null,
      displayName: "Daniel Kýček",
      displayOrder: 10,
      id: "55555555-5555-4555-8555-555555555555",
      photo: null,
      roleKey: "head_coach",
      slug: "daniel-kycek-trener",
    },
  ],
  teamSeason: {
    description: null,
    id: teamListItem.teamSeason.id,
    name: teamListItem.teamSeason.name,
  },
};

export const teamDetailData: PublicTeamDetailData = {
  competitions: [
    {
      competition: {
        id: "66666666-6666-4666-8666-666666666666",
        name: "MACRON 8. liga",
        slug: "macron-8-liga",
      },
      displayName: "MACRON 8. liga — Českolipská 2026/27",
      externalUrl: "https://example.com/soutez",
      id: "77777777-7777-4777-8777-777777777777",
      season: teamListItem.currentSeason,
      teamSeasonIds: [teamListItem.teamSeason.id],
    },
  ],
  team: teamDetail,
};
