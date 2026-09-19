import "server-only";

import { z } from "zod";

import { publicMediaRecordSchema, toPublicMediaDto } from "@/features/media/public-media";
import {
  createPaginatedResult,
  getPaginationRange,
  paginationInputSchema,
  slugSchema,
  uuidSchema,
} from "@/lib/application/contracts";
import {
  createDataAccessError,
  createNotFoundError,
  parseApplicationInput,
  parseDatabaseResponse,
} from "@/lib/application/errors";
import { createSupabasePublicClient } from "@/lib/supabase/public";

const publicTeamRecordSchema = z
  .object({
    category: z.string().min(1),
    default_image: publicMediaRecordSchema.nullable(),
    description: z.string().nullable(),
    id: uuidSchema,
    name: z.string().min(1),
    slug: slugSchema,
  })
  .strict();

const currentSeasonRecordSchema = z
  .object({ id: uuidSchema, name: z.string().min(1), slug: slugSchema })
  .strict();

const teamSeasonRecordSchema = z
  .object({
    description: z.string().nullable(),
    id: uuidSchema,
    image: publicMediaRecordSchema.nullable(),
    name_override: z.string().nullable(),
  })
  .strict();

const publicTeamSeasonListRecordSchema = teamSeasonRecordSchema
  .extend({
    season: currentSeasonRecordSchema,
    team: publicTeamRecordSchema,
  })
  .strict();

const playerMembershipRecordSchema = z
  .object({
    display_order: z.number().int().nonnegative(),
    id: uuidSchema,
    is_captain: z.boolean(),
    jersey_number: z.number().int().positive().nullable(),
    player: z
      .object({
        bio: z.string().nullable(),
        display_name: z.string().min(1),
        id: uuidSchema,
        photo: publicMediaRecordSchema.nullable(),
        slug: slugSchema,
      })
      .strict(),
    position: z.enum(["goalkeeper", "defender", "midfielder", "forward"]),
  })
  .strict();

const staffMembershipRecordSchema = z
  .object({
    display_order: z.number().int().nonnegative(),
    id: uuidSchema,
    role_key: z.string().min(1),
    staff_member: z
      .object({
        bio: z.string().nullable(),
        display_name: z.string().min(1),
        id: uuidSchema,
        photo: publicMediaRecordSchema.nullable(),
        slug: slugSchema.nullable(),
      })
      .strict(),
  })
  .strict();

const publicTeamSelection = `
  id,
  name,
  slug,
  category,
  description,
  default_image:media_assets (id, object_path, mime_type, width, height, alt_text)
`;

const playerMembershipSelection = `
  id,
  position,
  jersey_number,
  is_captain,
  display_order,
  player:players!inner (
    id,
    display_name,
    slug,
    bio,
    photo:media_assets (id, object_path, mime_type, width, height, alt_text)
  )
`;

const staffMembershipSelection = `
  id,
  role_key,
  display_order,
  staff_member:staff_members!inner (
    id,
    display_name,
    slug,
    bio,
    photo:media_assets (id, object_path, mime_type, width, height, alt_text)
  )
`;

const clubDateFormatter = new Intl.DateTimeFormat("en", {
  day: "2-digit",
  month: "2-digit",
  timeZone: "Europe/Prague",
  year: "numeric",
});

export type PublicTeamListItemDto = Readonly<{
  category: string;
  currentSeason: Readonly<{ id: string; name: string; slug: string }>;
  description: string | null;
  id: string;
  image: ReturnType<typeof toPublicMediaDto> | null;
  name: string;
  slug: string;
  teamSeason: Readonly<{ id: string; name: string }>;
}>;

type PublicTeamIdentityDto = Omit<PublicTeamListItemDto, "currentSeason" | "teamSeason">;

export type PublicTeamDetailDto = PublicTeamIdentityDto &
  Readonly<{
    currentSeason: Readonly<{ id: string; name: string; slug: string }>;
    players: readonly Readonly<{
      bio: string | null;
      displayName: string;
      displayOrder: number;
      id: string;
      isCaptain: boolean;
      jerseyNumber: number | null;
      photo: ReturnType<typeof toPublicMediaDto> | null;
      position: z.infer<typeof playerMembershipRecordSchema>["position"];
      slug: string;
    }>[];
    staff: readonly Readonly<{
      bio: string | null;
      displayName: string;
      displayOrder: number;
      id: string;
      photo: ReturnType<typeof toPublicMediaDto> | null;
      roleKey: string;
      slug: string | null;
    }>[];
    teamSeason: Readonly<{ description: string | null; id: string; name: string }>;
  }>;

function toPublicTeamListItemDto(
  record: z.infer<typeof publicTeamRecordSchema>,
  seasonImage: z.infer<typeof publicMediaRecordSchema> | null = null,
): PublicTeamIdentityDto {
  return {
    category: record.category,
    description: normalizeOptionalText(record.description),
    id: record.id,
    image: seasonImage
      ? toPublicMediaDto(seasonImage)
      : record.default_image
        ? toPublicMediaDto(record.default_image)
        : null,
    name: record.name,
    slug: record.slug,
  };
}

function getClubLocalDate() {
  const parts = Object.fromEntries(
    clubDateFormatter
      .formatToParts(new Date())
      .filter((part) => part.type !== "literal")
      .map((part) => [part.type, part.value]),
  );
  return `${parts.year}-${parts.month}-${parts.day}`;
}

function getTeamSeasonName(nameOverride: string | null, teamName: string) {
  return nameOverride?.trim() || teamName;
}

function normalizeOptionalText(value: string | null) {
  return value?.trim() || null;
}

export async function getPublicTeams(input: unknown = {}) {
  const pagination = parseApplicationInput(paginationInputSchema, input);
  const range = getPaginationRange(pagination);
  const supabase = createSupabasePublicClient();
  const { data, error, count } = await supabase
    .from("team_seasons")
    .select(
      `
        id,
        name_override,
        description,
        image:media_assets (id, object_path, mime_type, width, height, alt_text),
        season:seasons!inner (id, name, slug),
        team:teams!inner (${publicTeamSelection})
      `,
      { count: "exact" },
    )
    .eq("is_active", true)
    .eq("season.is_current", true)
    .eq("season.status", "active")
    .eq("team.status", "active")
    .order("display_order", { ascending: true })
    .order("id", { ascending: true })
    .range(range.from, range.to);

  if (error) {
    throw createDataAccessError("teams.list_public", error);
  }

  const records = parseDatabaseResponse(
    publicTeamSeasonListRecordSchema.array(),
    data,
    "teams.list_public",
  );
  const total = parseDatabaseResponse(z.number().int().nonnegative(), count, "teams.count_public");

  return createPaginatedResult(
    records.map((record) => ({
      ...toPublicTeamListItemDto(record.team, record.image),
      currentSeason: record.season,
      description:
        normalizeOptionalText(record.description) ?? normalizeOptionalText(record.team.description),
      teamSeason: {
        id: record.id,
        name: getTeamSeasonName(record.name_override, record.team.name),
      },
    })),
    total,
    pagination,
  );
}

export async function getPublicTeamBySlug(input: unknown): Promise<PublicTeamDetailDto> {
  const slug = parseApplicationInput(slugSchema, input);
  const supabase = createSupabasePublicClient();
  const { data: teamData, error: teamError } = await supabase
    .from("teams")
    .select(publicTeamSelection)
    .eq("slug", slug)
    .eq("status", "active")
    .maybeSingle();

  if (teamError) {
    throw createDataAccessError("teams.get_public_by_slug", teamError);
  }

  if (!teamData) {
    throw createNotFoundError("Tým nebyl nalezen.");
  }

  const team = parseDatabaseResponse(publicTeamRecordSchema, teamData, "teams.get_public_by_slug");
  const { data: seasonData, error: seasonError } = await supabase
    .from("seasons")
    .select("id, name, slug")
    .eq("is_current", true)
    .eq("status", "active")
    .maybeSingle();

  if (seasonError) {
    throw createDataAccessError("teams.get_current_season", seasonError);
  }

  if (!seasonData) {
    throw createNotFoundError("Aktuální sezona nebyla nalezena.");
  }

  const season = parseDatabaseResponse(
    currentSeasonRecordSchema,
    seasonData,
    "teams.get_current_season",
  );
  const { data: teamSeasonData, error: teamSeasonError } = await supabase
    .from("team_seasons")
    .select(
      "id, name_override, description, image:media_assets (id, object_path, mime_type, width, height, alt_text)",
    )
    .eq("team_id", team.id)
    .eq("season_id", season.id)
    .eq("is_active", true)
    .maybeSingle();

  if (teamSeasonError) {
    throw createDataAccessError("teams.get_current_team_season", teamSeasonError);
  }

  if (!teamSeasonData) {
    throw createNotFoundError("Aktuální týmová sezona nebyla nalezena.");
  }

  const teamSeason = parseDatabaseResponse(
    teamSeasonRecordSchema,
    teamSeasonData,
    "teams.get_current_team_season",
  );
  const today = getClubLocalDate();
  const [playersResponse, staffResponse] = await Promise.all([
    supabase
      .from("player_team_memberships")
      .select(playerMembershipSelection)
      .eq("team_season_id", teamSeason.id)
      .eq("status", "active")
      .eq("player.publication_status", "published")
      .or(`starts_on.is.null,starts_on.lte.${today}`)
      .or(`ends_on.is.null,ends_on.gte.${today}`)
      .order("display_order", { ascending: true })
      .order("id", { ascending: true })
      .limit(100),
    supabase
      .from("team_staff_memberships")
      .select(staffMembershipSelection)
      .eq("team_season_id", teamSeason.id)
      .eq("status", "active")
      .eq("staff_member.publication_status", "published")
      .or(`starts_on.is.null,starts_on.lte.${today}`)
      .or(`ends_on.is.null,ends_on.gte.${today}`)
      .order("display_order", { ascending: true })
      .order("id", { ascending: true })
      .limit(50),
  ]);

  if (playersResponse.error) {
    throw createDataAccessError("teams.list_public_players", playersResponse.error);
  }

  if (staffResponse.error) {
    throw createDataAccessError("teams.list_public_staff", staffResponse.error);
  }

  const playerMemberships = parseDatabaseResponse(
    playerMembershipRecordSchema.array(),
    playersResponse.data,
    "teams.list_public_players",
  );
  const staffMemberships = parseDatabaseResponse(
    staffMembershipRecordSchema.array(),
    staffResponse.data,
    "teams.list_public_staff",
  );

  return {
    ...toPublicTeamListItemDto(team, teamSeason.image),
    currentSeason: season,
    players: playerMemberships.map((membership) => ({
      bio: membership.player.bio,
      displayName: membership.player.display_name,
      displayOrder: membership.display_order,
      id: membership.player.id,
      isCaptain: membership.is_captain,
      jerseyNumber: membership.jersey_number,
      photo: membership.player.photo ? toPublicMediaDto(membership.player.photo) : null,
      position: membership.position,
      slug: membership.player.slug,
    })),
    staff: staffMemberships.map((membership) => ({
      bio: membership.staff_member.bio,
      displayName: membership.staff_member.display_name,
      displayOrder: membership.display_order,
      id: membership.staff_member.id,
      photo: membership.staff_member.photo ? toPublicMediaDto(membership.staff_member.photo) : null,
      roleKey: membership.role_key,
      slug: membership.staff_member.slug,
    })),
    teamSeason: {
      description: normalizeOptionalText(teamSeason.description),
      id: teamSeason.id,
      name: getTeamSeasonName(teamSeason.name_override, team.name),
    },
  };
}
