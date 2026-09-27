import type { PublicPlayerDto } from "@/data-access/players";

export const publicPlayer: PublicPlayerDto = {
  displayName: "Michal Podroužek",
  memberships: [
    {
      isCaptain: true,
      jerseyNumber: 11,
      position: "midfielder",
      seasonName: "2026/27",
      teamName: "SPARTA Sosnová A",
      teamSlug: "a-tym",
    },
  ],
  photo: null,
  slug: "michal-podrouzek",
};
