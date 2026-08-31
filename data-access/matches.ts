import "server-only";

import { createSupabaseServerClient } from "@/lib/supabase/server";

const publicMatchSelection = `
  id,
  slug,
  kickoff_at,
  club_side,
  status,
  home_score,
  away_score,
  public_note,
  team_seasons!inner (
    teams!inner (name)
  ),
  opponents!inner (name),
  competition_editions!inner (display_name),
  venues (name, city)
`;

export async function getPublicMatches(limit = 20) {
  const safeLimit = Math.min(Math.max(Math.trunc(limit), 1), 100);
  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase
    .from("matches")
    .select(publicMatchSelection)
    .eq("is_public", true)
    .order("kickoff_at", { ascending: false })
    .limit(safeLimit);

  if (error) {
    throw new Error("Veřejná data zápasů se nepodařilo načíst.", { cause: error });
  }

  return data;
}
