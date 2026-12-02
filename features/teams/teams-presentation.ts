import type { PublicTeamDetailDto } from "@/data-access/teams";

const POSITION_LABELS: Record<PublicTeamDetailDto["players"][number]["position"], string> = {
  goalkeeper: "Brankář",
  defender: "Obránce",
  midfielder: "Záložník",
  forward: "Útočník",
};

const STAFF_ROLE_LABELS: Readonly<Record<string, string>> = {
  president: "Předseda",
  honorary_president: "Čestný prezident",
  head_coach: "Hlavní trenér",
  assistant_coach: "Asistent trenéra",
  goalkeeper_coach: "Trenér brankářů",
  team_manager: "Vedoucí týmu",
  medical: "Zdravotník",
};

export function getPlayerPositionLabel(
  position: PublicTeamDetailDto["players"][number]["position"],
) {
  return POSITION_LABELS[position];
}

export function getStaffRoleLabel(roleKey: string) {
  return STAFF_ROLE_LABELS[roleKey] ?? "Člen realizačního týmu";
}
