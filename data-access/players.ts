import "server-only";

import { z } from "zod";

import { publicMediaRecordSchema, type PublicMediaDto } from "@/features/media/public-media";
import { slugSchema, uuidSchema } from "@/lib/application/contracts";
import {
  createDataAccessError,
  createNotFoundError,
  parseApplicationInput,
  parseDatabaseResponse,
} from "@/lib/application/errors";
import { createSupabasePublicClient } from "@/lib/supabase/public";

const teamSeasonSchema = z
  .object({
    display_order: z.number().int().nonnegative(),
    id: uuidSchema,
    name_override: z.string().nullable(),
    season: z.object({ name: z.string().min(1) }).strict(),
    team: z.object({ name: z.string().min(1), slug: slugSchema }).strict(),
  })
  .strict();

const membershipSchema = z
  .object({
    display_order: z.number().int().nonnegative(),
    id: uuidSchema,
    is_captain: z.boolean(),
    jersey_number: z.number().int().positive().nullable(),
    player: z
      .object({
        display_name: z.string().min(1),
        photo: publicMediaRecordSchema.nullable(),
        slug: slugSchema,
      })
      .strict(),
    position: z.enum(["goalkeeper", "defender", "midfielder", "forward"]),
    team_season_id: uuidSchema,
  })
  .strict();

type TeamSeason = z.infer<typeof teamSeasonSchema>;
type Membership = z.infer<typeof membershipSchema>;

export type PublicPlayerMembershipDto = Readonly<{
  isCaptain: boolean;
  jerseyNumber: number | null;
  position: Membership["position"];
  seasonName: string;
  teamName: string;
  teamSlug: string;
}>;

export type PublicPlayerDto = Readonly<{
  displayName: string;
  memberships: readonly PublicPlayerMembershipDto[];
  photo: PublicMediaDto | null;
  slug: string;
}>;

const dateFormatter = new Intl.DateTimeFormat("en", {
  day: "2-digit",
  month: "2-digit",
  timeZone: "Europe/Prague",
  year: "numeric",
});

function clubToday() {
  const parts = Object.fromEntries(
    dateFormatter
      .formatToParts(new Date())
      .filter((part) => part.type !== "literal")
      .map((part) => [part.type, part.value]),
  );
  return `${parts.year}-${parts.month}-${parts.day}`;
}

async function getCurrentTeamSeasons(): Promise<TeamSeason[]> {
  const supabase = createSupabasePublicClient();
  const results: TeamSeason[] = [];
  for (let from = 0; ; from += 100) {
    const { data, error } = await supabase
      .from("team_seasons")
      .select(
        "id, display_order, name_override, season:seasons!inner(name), team:teams!inner(name, slug)",
      )
      .eq("is_active", true)
      .eq("season.is_current", true)
      .eq("season.status", "active")
      .eq("team.status", "active")
      .order("id", { ascending: true })
      .range(from, from + 99);
    if (error) throw createDataAccessError("players.current_team_seasons", error);
    const page = parseDatabaseResponse(
      teamSeasonSchema.array(),
      data,
      "players.current_team_seasons",
    );
    results.push(...page);
    if (page.length < 100) return results;
  }
}

async function getCurrentMemberships(
  teamSeasonIds: string[],
  slug?: string,
): Promise<Membership[]> {
  const supabase = createSupabasePublicClient();
  const today = clubToday();
  const results: Membership[] = [];
  for (let teamFrom = 0; teamFrom < teamSeasonIds.length; teamFrom += 50) {
    const ids = teamSeasonIds.slice(teamFrom, teamFrom + 50);
    for (let from = 0; ; from += 100) {
      let query = supabase
        .from("player_team_memberships")
        .select(
          "id, team_season_id, display_order, jersey_number, position, is_captain, player:players!inner(display_name, slug, photo:media_assets(id, object_path, mime_type, width, height, alt_text))",
        )
        .in("team_season_id", ids)
        .eq("status", "active")
        .eq("player.publication_status", "published")
        .or(`starts_on.is.null,starts_on.lte.${today}`)
        .or(`ends_on.is.null,ends_on.gte.${today}`)
        .order("id", { ascending: true })
        .range(from, from + 99);
      if (slug) query = query.eq("player.slug", slug);
      const { data, error } = await query;
      if (error) throw createDataAccessError("players.current_memberships", error);
      const page = parseDatabaseResponse(
        membershipSchema.array(),
        data,
        "players.current_memberships",
      );
      results.push(...page);
      if (page.length < 100) break;
    }
  }
  return results;
}

function toPublicPlayers(teamSeasons: TeamSeason[], memberships: Membership[]): PublicPlayerDto[] {
  const contexts = new Map(teamSeasons.map((teamSeason) => [teamSeason.id, teamSeason]));
  const players = new Map<
    string,
    {
      displayName: string;
      memberships: {
        data: PublicPlayerMembershipDto;
        teamOrder: number;
        memberOrder: number;
        tie: string;
      }[];
      photo: PublicPlayerDto["photo"];
      slug: string;
    }
  >();
  for (const membership of memberships) {
    const context = contexts.get(membership.team_season_id);
    if (!context) continue;
    const { player } = membership;
    let entry = players.get(player.slug);
    if (!entry) {
      entry = {
        displayName: player.display_name,
        memberships: [],
        photo: player.photo
          ? {
              altText: player.photo.alt_text,
              height: player.photo.height,
              id: player.photo.id,
              mimeType: player.photo.mime_type,
              objectPath: player.photo.object_path,
              width: player.photo.width,
            }
          : null,
        slug: player.slug,
      };
      players.set(player.slug, entry);
    }
    entry.memberships.push({
      data: {
        isCaptain: membership.is_captain,
        jerseyNumber: membership.jersey_number,
        position: membership.position,
        seasonName: context.season.name,
        teamName: context.name_override?.trim() || context.team.name,
        teamSlug: context.team.slug,
      },
      teamOrder: context.display_order,
      memberOrder: membership.display_order,
      tie: membership.id,
    });
  }
  return [...players.values()]
    .map((player) => ({
      displayName: player.displayName,
      memberships: player.memberships
        .sort(
          (a, b) =>
            a.teamOrder - b.teamOrder ||
            a.memberOrder - b.memberOrder ||
            a.tie.localeCompare(b.tie),
        )
        .map((membership) => membership.data),
      photo: player.photo,
      slug: player.slug,
    }))
    .sort(
      (a, b) => a.displayName.localeCompare(b.displayName, "cs") || a.slug.localeCompare(b.slug),
    );
}

async function loadPlayers(slug?: string) {
  const teamSeasons = await getCurrentTeamSeasons();
  if (!teamSeasons.length) return [];
  const memberships = await getCurrentMemberships(
    teamSeasons.map((teamSeason) => teamSeason.id),
    slug,
  );
  return toPublicPlayers(teamSeasons, memberships);
}

export async function getPublicPlayers(): Promise<PublicPlayerDto[]> {
  return loadPlayers();
}

export async function getPublicPlayerBySlug(input: unknown): Promise<PublicPlayerDto> {
  const slug = parseApplicationInput(slugSchema, input);
  const players = await loadPlayers(slug);
  const player = players.find((item) => item.slug === slug);
  if (!player) throw createNotFoundError("Hráč nebyl nalezen.");
  return player;
}
