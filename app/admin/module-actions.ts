"use server";

import { randomUUID } from "node:crypto";
import { revalidatePath, updateTag } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";

import { requireAdminCapability } from "@/features/admin/require-capability";
import { createSupabaseServerClient } from "@/lib/supabase/server";

const uuid = z.uuid();
const slug = z
  .string()
  .trim()
  .min(2)
  .max(100)
  .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/u);
const position = z.enum(["goalkeeper", "defender", "midfielder", "forward"]);
const sourceReference = z
  .string()
  .trim()
  .min(8)
  .max(200)
  .regex(/^[^\u0000-\u001f\u007f]*$/u);
const staffRole = z.enum([
  "president",
  "honorary_president",
  "head_coach",
  "assistant_coach",
  "goalkeeper_coach",
  "team_manager",
  "medical",
]);
const parseNumber = (value: unknown) =>
  typeof value === "string" && value.trim() !== "" ? Number(value) : value;
const nullableNumber = z.preprocess(
  (value) => (value === "" || value === null ? null : parseNumber(value)),
  z.number().int().min(0).max(99).nullable(),
);
const positiveNullableNumber = z.preprocess(
  (value) => (value === "" || value === null ? null : parseNumber(value)),
  z.number().int().min(1).max(99).nullable(),
);
const nonnegativeInteger = z.preprocess(parseNumber, z.number().int().min(0).max(9999));
const boolField = z.enum(["yes", "no"]).transform((value) => value === "yes");
const secureUrl = z
  .union([z.literal(""), z.url().refine((value) => new URL(value).protocol === "https:")])
  .transform((value) => (value === "" ? null : value));
const nullableDescription = z
  .string()
  .trim()
  .max(1000)
  .transform((value) => (value === "" ? null : value));

function fields(formData: FormData, names: readonly string[]) {
  return Object.fromEntries(names.map((name) => [name, formData.get(name)]));
}

async function finishMutation(
  path: string,
  _resourceType: string,
  _action: "create" | "update" | "archive" | "publish" | "delete",
  _resourceId: string | null,
  metadata: Record<string, string | number | boolean | null> = {},
) {
  revalidatePath(path);
  if (path === "/admin/partners") {
    updateTag("partners");
    updateTag("homepage");
    revalidatePath("/");
    revalidatePath("/partneri");
  } else if (path === "/admin/players") {
    updateTag("players");
    updateTag("player-team-memberships");
    revalidatePath("/hraci");
    revalidatePath("/hraci/[player-slug]", "page");
    revalidatePath("/tymy/[team-slug]", "page");
    revalidatePath("/");
    if (typeof metadata.slug === "string") revalidatePath(`/hraci/${metadata.slug}`);
  } else if (path === "/admin/matches") {
    updateTag("matches");
    updateTag("homepage");
    revalidatePath("/zapasy");
    revalidatePath("/");
    if (typeof metadata.slug === "string") revalidatePath(`/zapasy/${metadata.slug}`);
  } else if (path === "/admin/standings") {
    updateTag("standings");
    revalidatePath("/tabulka");
    revalidatePath("/");
  } else if (path === "/admin/staff") {
    updateTag("staff-members");
    updateTag("team-staff-memberships");
    updateTag("teams");
    revalidatePath("/tymy", "page");
    revalidatePath("/tymy/[team-slug]", "page");
    revalidatePath("/tymy/a-tym");
  } else if (path === "/admin/settings") {
    updateTag("site-settings");
    updateTag("homepage");
    revalidatePath("/");
    revalidatePath("/kontakt");
    revalidatePath("/klub");
  }

  redirect(`${path}?notice=saved`);
}

function fail(
  path: string,
  reason:
    | "invalid"
    | "save"
    | "player-create-invalid"
    | "player-create-save"
    | "match-create-invalid"
    | "match-create-save"
    | "standing-history-exists" = "save",
): never {
  const separator = path.includes("?") ? "&" : "?";
  redirect(`${path}${separator}error=${reason}`);
}

const createPlayerSchema = z
  .object({
    firstName: z.string().trim().min(1).max(80),
    lastName: z.string().trim().min(1).max(80),
    displayName: z.string().trim().min(2).max(160),
    slug,
    teamSeasonId: uuid,
    jerseyNumber: positiveNullableNumber,
    position,
    displayOrder: nonnegativeInteger,
    isCaptain: boolField,
    sourceReference,
  })
  .strict();

export async function createRosterPlayer(formData: FormData) {
  await requireAdminCapability("sports.manage");
  const teamSeasonId = z.uuid().safeParse(formData.get("teamSeasonId"));
  const createPlayerPath = teamSeasonId.success
    ? `/admin/players?teamSeason=${teamSeasonId.data}`
    : "/admin/players";
  const parsed = createPlayerSchema.safeParse(
    fields(formData, [
      "displayName",
      "firstName",
      "lastName",
      "slug",
      "teamSeasonId",
      "jerseyNumber",
      "position",
      "displayOrder",
      "isCaptain",
      "sourceReference",
    ]),
  );
  if (!parsed.success) fail(createPlayerPath, "player-create-invalid");

  const supabase = await createSupabaseServerClient();
  const { data: membershipId, error } = await supabase.rpc("admin_create_roster_player", {
    p_first_name: parsed.data.firstName,
    p_last_name: parsed.data.lastName,
    p_display_name: parsed.data.displayName,
    p_slug: parsed.data.slug,
    p_team_season_id: parsed.data.teamSeasonId,
    p_jersey_number: parsed.data.jerseyNumber,
    p_position: parsed.data.position,
    p_display_order: parsed.data.displayOrder,
    p_is_captain: parsed.data.isCaptain,
  });
  if (error || !membershipId) fail(createPlayerPath, "player-create-save");
  await finishMutation("/admin/players", "player-membership", "create", membershipId, {
    sourceReference: parsed.data.sourceReference,
    slug: parsed.data.slug,
  });
}

const updatePlayerSchema = z
  .object({
    membershipId: uuid,
    slug,
    displayName: z.string().trim().min(2).max(160),
    photoMediaId: z.union([z.literal(""), uuid]).transform((value) => value || null),
    jerseyNumber: positiveNullableNumber,
    position,
    displayOrder: nonnegativeInteger,
    isCaptain: boolField,
    isActive: boolField,
    sourceReference,
  })
  .strict();

export async function updateRosterPlayer(formData: FormData) {
  await requireAdminCapability("sports.manage");
  const parsed = updatePlayerSchema.safeParse(
    fields(formData, [
      "membershipId",
      "slug",
      "displayName",
      "photoMediaId",
      "jerseyNumber",
      "position",
      "displayOrder",
      "isCaptain",
      "isActive",
      "sourceReference",
    ]),
  );
  if (!parsed.success) fail("/admin/players", "invalid");

  const supabase = await createSupabaseServerClient();
  const { data: membershipId, error } = await supabase.rpc(
    "admin_update_roster_membership_with_media",
    {
      p_membership_id: parsed.data.membershipId,
      p_display_name: parsed.data.displayName,
      p_jersey_number: parsed.data.jerseyNumber,
      p_position: parsed.data.position,
      p_display_order: parsed.data.displayOrder,
      p_is_captain: parsed.data.isCaptain,
      p_is_active: parsed.data.isActive,
      p_photo_media_id: parsed.data.photoMediaId,
    },
  );
  if (error || !membershipId) fail("/admin/players");
  await finishMutation(
    "/admin/players",
    "player-membership",
    parsed.data.isActive ? "update" : "archive",
    membershipId,
    { slug: parsed.data.slug, sourceReference: parsed.data.sourceReference },
  );
}

const partnerFieldsSchema = z
  .object({
    name: z.string().trim().min(2).max(160),
    slug,
    tierId: uuid,
    logoMediaId: z.union([z.literal(""), uuid]).transform((value) => value || null),
    websiteUrl: secureUrl,
    description: nullableDescription,
    displayOrder: nonnegativeInteger,
    sourceReference,
  })
  .strict();

async function requireActivePartnerTier(
  supabase: Awaited<ReturnType<typeof createSupabaseServerClient>>,
  id: string,
) {
  const { data, error } = await supabase
    .from("partner_tiers")
    .select("id")
    .eq("id", id)
    .eq("is_active", true)
    .maybeSingle();
  if (error || !data) return false;
  return true;
}

export async function createPartner(formData: FormData) {
  await requireAdminCapability("partners.manage");
  const parsed = partnerFieldsSchema.safeParse(
    fields(formData, [
      "name",
      "slug",
      "tierId",
      "logoMediaId",
      "websiteUrl",
      "description",
      "displayOrder",
      "sourceReference",
    ]),
  );
  if (!parsed.success) fail("/admin/partners", "invalid");

  const supabase = await createSupabaseServerClient();
  if (!(await requireActivePartnerTier(supabase, parsed.data.tierId))) fail("/admin/partners");
  const { data, error } = await supabase
    .from("partners")
    .insert({
      name: parsed.data.name,
      slug: parsed.data.slug,
      partner_tier_id: parsed.data.tierId,
      logo_media_id: parsed.data.logoMediaId,
      website_url: parsed.data.websiteUrl,
      description: parsed.data.description,
      display_order: parsed.data.displayOrder,
      is_active: false,
    })
    .select("id")
    .maybeSingle();
  if (error || !data) fail("/admin/partners");
  await finishMutation("/admin/partners", "partner", "create", data.id, {
    sourceReference: parsed.data.sourceReference,
    slug: parsed.data.slug,
  });
}

const updatePartnerSchema = partnerFieldsSchema.extend({ id: uuid, isActive: boolField }).strict();

export async function updatePartner(formData: FormData) {
  await requireAdminCapability("partners.manage");
  const parsed = updatePartnerSchema.safeParse(
    fields(formData, [
      "id",
      "name",
      "slug",
      "tierId",
      "logoMediaId",
      "websiteUrl",
      "description",
      "displayOrder",
      "isActive",
      "sourceReference",
    ]),
  );
  if (!parsed.success) fail("/admin/partners", "invalid");

  const supabase = await createSupabaseServerClient();
  if (!(await requireActivePartnerTier(supabase, parsed.data.tierId))) fail("/admin/partners");
  const { data, error } = await supabase
    .from("partners")
    .update({
      name: parsed.data.name,
      slug: parsed.data.slug,
      partner_tier_id: parsed.data.tierId,
      logo_media_id: parsed.data.logoMediaId,
      website_url: parsed.data.websiteUrl,
      description: parsed.data.description,
      display_order: parsed.data.displayOrder,
      is_active: parsed.data.isActive,
    })
    .eq("id", parsed.data.id)
    .select("id")
    .maybeSingle();
  if (error || !data) fail("/admin/partners");
  await finishMutation(
    "/admin/partners",
    "partner",
    parsed.data.isActive ? "update" : "archive",
    data.id,
    { slug: parsed.data.slug, sourceReference: parsed.data.sourceReference },
  );
}

const localDateTime = z.iso.datetime({ local: true, precision: -1 });
const matchStatus = z.enum(["scheduled", "postponed", "cancelled", "played", "abandoned"]);
function validateMatchScores(
  value: {
    status: z.infer<typeof matchStatus>;
    homeScore: number | null;
    awayScore: number | null;
  },
  context: z.RefinementCtx,
) {
  const hasScore = value.homeScore !== null && value.awayScore !== null;
  if (value.status === "played" && !hasScore) {
    context.addIssue({ code: "custom", message: "Odehraný zápas musí mít obě skóre." });
  }
  if (value.status !== "played" && (value.homeScore !== null || value.awayScore !== null)) {
    context.addIssue({ code: "custom", message: "Skóre lze uložit pouze u odehraného zápasu." });
  }
}

const createMatchSchema = z
  .object({
    competitionEntry: z.string().regex(/^[0-9a-f-]{36}\|[0-9a-f-]{36}$/iu),
    opponentId: uuid,
    kickoffLocal: localDateTime,
    clubSide: z.enum(["home", "away"]),
    status: matchStatus,
    homeScore: nullableNumber,
    awayScore: nullableNumber,
    isPublic: boolField,
    publicNote: nullableDescription,
    sourceReference,
  })
  .strict()
  .superRefine(validateMatchScores);

export async function createMatch(formData: FormData) {
  await requireAdminCapability("sports.manage");
  const parsed = createMatchSchema.safeParse(
    fields(formData, [
      "competitionEntry",
      "opponentId",
      "kickoffLocal",
      "clubSide",
      "status",
      "homeScore",
      "awayScore",
      "isPublic",
      "publicNote",
      "sourceReference",
    ]),
  );
  if (!parsed.success) fail("/admin/matches", "match-create-invalid");

  const [teamSeasonId, competitionEditionId] = parsed.data.competitionEntry.split("|");
  const validatedTeamSeasonId = uuid.safeParse(teamSeasonId);
  const validatedCompetitionEditionId = uuid.safeParse(competitionEditionId);
  if (!validatedTeamSeasonId.success || !validatedCompetitionEditionId.success) {
    fail("/admin/matches", "match-create-invalid");
  }

  const generatedSlug = slug.parse(
    `zapas-${parsed.data.kickoffLocal.slice(0, 10)}-${randomUUID()}`,
  );
  const supabase = await createSupabaseServerClient();
  const { data: matchId, error } = await supabase.rpc("admin_create_match_for_edition", {
    p_slug: generatedSlug,
    p_team_season_id: validatedTeamSeasonId.data,
    p_competition_edition_id: validatedCompetitionEditionId.data,
    p_opponent_id: parsed.data.opponentId,
    p_kickoff_at_local: parsed.data.kickoffLocal,
    p_club_side: parsed.data.clubSide,
    p_status: parsed.data.status,
    p_home_score: parsed.data.homeScore,
    p_away_score: parsed.data.awayScore,
    p_public_note: parsed.data.publicNote,
    p_is_public: parsed.data.isPublic,
  });
  if (error || !matchId) fail("/admin/matches", "match-create-save");
  await finishMutation("/admin/matches", "match", "create", matchId, {
    sourceReference: parsed.data.sourceReference,
    slug: generatedSlug,
  });
}

const matchArchiveSchema = z.object({ id: uuid }).strict();

export async function archiveMatch(formData: FormData) {
  await requireAdminCapability("sports.manage");
  const parsed = matchArchiveSchema.safeParse(fields(formData, ["id"]));
  if (!parsed.success) fail("/admin/matches", "invalid");
  const supabase = await createSupabaseServerClient();
  const { data: matchId, error } = await supabase.rpc("admin_set_match_archived", {
    p_is_archived: true,
    p_match_id: parsed.data.id,
  });
  if (error || !matchId) fail("/admin/matches");
  await finishMutation("/admin/matches", "match", "archive", matchId);
}

export async function restoreMatch(formData: FormData) {
  await requireAdminCapability("sports.manage");
  const parsed = matchArchiveSchema.safeParse(fields(formData, ["id"]));
  if (!parsed.success) fail("/admin/matches", "invalid");
  const supabase = await createSupabaseServerClient();
  const { data: matchId, error } = await supabase.rpc("admin_set_match_archived", {
    p_is_archived: false,
    p_match_id: parsed.data.id,
  });
  if (error || !matchId) fail("/admin/matches");
  await finishMutation("/admin/matches", "match", "update", matchId);
}

const updateMatchSchema = z
  .object({
    id: uuid,
    slug,
    kickoffLocal: localDateTime,
    status: matchStatus,
    homeScore: nullableNumber,
    awayScore: nullableNumber,
    publicNote: nullableDescription,
    isPublic: boolField,
    sourceReference,
  })
  .strict()
  .superRefine(validateMatchScores);

export async function updateMatch(formData: FormData) {
  await requireAdminCapability("sports.manage");
  const parsed = updateMatchSchema.safeParse(
    fields(formData, [
      "id",
      "slug",
      "kickoffLocal",
      "status",
      "homeScore",
      "awayScore",
      "publicNote",
      "isPublic",
      "sourceReference",
    ]),
  );
  if (!parsed.success) fail("/admin/matches", "invalid");

  const supabase = await createSupabaseServerClient();
  const { data: matchId, error } = await supabase.rpc("admin_update_match", {
    p_match_id: parsed.data.id,
    p_kickoff_at_local: parsed.data.kickoffLocal,
    p_status: parsed.data.status,
    p_home_score: parsed.data.homeScore,
    p_away_score: parsed.data.awayScore,
    p_public_note: parsed.data.publicNote,
    p_is_public: parsed.data.isPublic,
  });
  if (error || !matchId) fail("/admin/matches");
  await finishMutation(
    "/admin/matches",
    "match",
    parsed.data.isPublic ? "update" : "archive",
    matchId,
    { slug: parsed.data.slug, sourceReference: parsed.data.sourceReference },
  );
}

const standingRowValues = z
  .object({
    position: z.preprocess(parseNumber, z.number().int().min(1).max(500)),
    played: z.preprocess(parseNumber, z.number().int().min(0).max(32767)),
    won: z.preprocess(parseNumber, z.number().int().min(0).max(32767)),
    drawn: z.preprocess(parseNumber, z.number().int().min(0).max(32767)),
    lost: z.preprocess(parseNumber, z.number().int().min(0).max(32767)),
    goalsFor: z.preprocess(parseNumber, z.number().int().min(0).max(32767)),
    goalsAgainst: z.preprocess(parseNumber, z.number().int().min(0).max(32767)),
    points: z.preprocess(parseNumber, z.number().int().min(0).max(32767)),
  })
  .strict()
  .superRefine((row, context) => {
    if (row.played !== row.won + row.drawn + row.lost) {
      context.addIssue({ code: "custom", message: "Počet zápasů nesouhlasí s bilancí." });
    }
  });

const editStandingSchema = standingRowValues
  .extend({ snapshotId: uuid, entryId: uuid, sourceReference })
  .strict();

export async function updateStandingEntry(formData: FormData) {
  await requireAdminCapability("sports.manage");
  const parsed = editStandingSchema.safeParse(
    fields(formData, [
      "snapshotId",
      "entryId",
      "position",
      "played",
      "won",
      "drawn",
      "lost",
      "goalsFor",
      "goalsAgainst",
      "points",
      "sourceReference",
    ]),
  );
  if (!parsed.success) fail("/admin/standings", "invalid");

  const supabase = await createSupabaseServerClient();
  const { data: snapshot, error: snapshotError } = await supabase
    .from("standing_snapshots")
    .select("id, is_published, is_archived, competition_edition_id")
    .eq("id", parsed.data.snapshotId)
    .maybeSingle();
  if (snapshotError || !snapshot || snapshot.is_published || snapshot.is_archived) {
    fail("/admin/standings");
  }
  const { data, error } = await supabase
    .from("standing_entries")
    .update({
      position: parsed.data.position,
      played: parsed.data.played,
      won: parsed.data.won,
      drawn: parsed.data.drawn,
      lost: parsed.data.lost,
      goals_for: parsed.data.goalsFor,
      goals_against: parsed.data.goalsAgainst,
      points: parsed.data.points,
    })
    .eq("id", parsed.data.entryId)
    .eq("snapshot_id", snapshot.id)
    .select("id")
    .maybeSingle();
  if (error || !data) fail("/admin/standings");
  await finishMutation("/admin/standings", "standing-entry", "update", data.id, {
    sourceReference: parsed.data.sourceReference,
    snapshotId: snapshot.id,
  });
}

const addStandingSchema = standingRowValues
  .extend({
    snapshotId: uuid,
    participantId: uuid,
    sourceReference,
  })
  .strict();

export async function addStandingEntry(formData: FormData) {
  await requireAdminCapability("sports.manage");
  const parsed = addStandingSchema.safeParse(
    fields(formData, [
      "snapshotId",
      "participantId",
      "position",
      "played",
      "won",
      "drawn",
      "lost",
      "goalsFor",
      "goalsAgainst",
      "points",
      "sourceReference",
    ]),
  );
  if (!parsed.success) fail("/admin/standings", "invalid");

  const supabase = await createSupabaseServerClient();
  const { data: snapshot, error: snapshotError } = await supabase
    .from("standing_snapshots")
    .select("id, is_published, is_archived, competition_edition_id")
    .eq("id", parsed.data.snapshotId)
    .maybeSingle();
  const { data: participant, error: participantError } = await supabase
    .from("standing_participant_crosswalk")
    .select("team_season_id, opponent_id, competition_edition_id")
    .eq("id", parsed.data.participantId)
    .maybeSingle();
  if (
    snapshotError ||
    !snapshot ||
    snapshot.is_published ||
    snapshot.is_archived ||
    participantError ||
    !participant ||
    participant.competition_edition_id !== snapshot.competition_edition_id
  ) {
    fail("/admin/standings");
  }

  const { data, error } = await supabase
    .from("standing_entries")
    .insert({
      snapshot_id: snapshot.id,
      competition_edition_id: snapshot.competition_edition_id,
      team_season_id: participant.team_season_id,
      opponent_id: participant.opponent_id,
      position: parsed.data.position,
      played: parsed.data.played,
      won: parsed.data.won,
      drawn: parsed.data.drawn,
      lost: parsed.data.lost,
      goals_for: parsed.data.goalsFor,
      goals_against: parsed.data.goalsAgainst,
      points: parsed.data.points,
      is_public: true,
    })
    .select("id")
    .maybeSingle();
  if (error || !data) fail("/admin/standings");
  await finishMutation("/admin/standings", "standing-entry", "create", data.id, {
    sourceReference: parsed.data.sourceReference,
    snapshotId: snapshot.id,
  });
}

export async function archiveStandingEntry(formData: FormData) {
  await requireAdminCapability("sports.manage");
  const parsed = z
    .object({ snapshotId: uuid, entryId: uuid })
    .strict()
    .safeParse(fields(formData, ["snapshotId", "entryId"]));
  if (!parsed.success) fail("/admin/standings", "invalid");

  const supabase = await createSupabaseServerClient();
  const { data: snapshot, error: snapshotError } = await supabase
    .from("standing_snapshots")
    .select("id, is_published, is_archived")
    .eq("id", parsed.data.snapshotId)
    .maybeSingle();
  if (snapshotError || !snapshot || snapshot.is_published || snapshot.is_archived) {
    fail("/admin/standings");
  }
  const { data, error } = await supabase
    .from("standing_entries")
    .update({ is_archived: true })
    .eq("id", parsed.data.entryId)
    .eq("snapshot_id", snapshot.id)
    .eq("is_archived", false)
    .select("id")
    .maybeSingle();
  if (error || !data) fail("/admin/standings");
  await finishMutation("/admin/standings", "standing-entry", "archive", data.id);
}

export async function restoreStandingEntry(formData: FormData) {
  await requireAdminCapability("sports.manage");
  const parsed = z
    .object({ snapshotId: uuid, entryId: uuid })
    .strict()
    .safeParse(fields(formData, ["snapshotId", "entryId"]));
  if (!parsed.success) fail("/admin/standings", "invalid");

  const supabase = await createSupabaseServerClient();
  const { data: snapshot, error: snapshotError } = await supabase
    .from("standing_snapshots")
    .select("id, is_published, is_archived")
    .eq("id", parsed.data.snapshotId)
    .maybeSingle();
  if (snapshotError || !snapshot || snapshot.is_published || snapshot.is_archived) {
    fail("/admin/standings");
  }
  const { data, error } = await supabase
    .from("standing_entries")
    .update({ is_archived: false })
    .eq("id", parsed.data.entryId)
    .eq("snapshot_id", snapshot.id)
    .eq("is_archived", true)
    .select("id")
    .maybeSingle();
  if (error || !data) fail("/admin/standings");
  await finishMutation("/admin/standings", "standing-entry", "update", data.id);
}

export async function hardDeleteArchivedStandingEntry(formData: FormData) {
  await requireAdminCapability("hard-delete.execute");
  const parsed = z
    .object({ snapshotId: uuid, entryId: uuid, confirmation: z.literal("SMAZAT NAVŽDY") })
    .strict()
    .safeParse(fields(formData, ["snapshotId", "entryId", "confirmation"]));
  if (!parsed.success) fail("/admin/standings", "invalid");

  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase.rpc("admin_hard_delete_record", {
    p_resource_type: "standing_entries",
    p_resource_id: parsed.data.entryId,
    p_confirmation: parsed.data.confirmation,
  });
  if (error || !data) fail("/admin/standings");
  await finishMutation("/admin/standings", "standing-entry", "delete", parsed.data.entryId);
}

export async function createStandingDraft(formData: FormData) {
  await requireAdminCapability("sports.manage");
  const parsed = z
    .object({ sourceSnapshotId: uuid })
    .safeParse(fields(formData, ["sourceSnapshotId"]));
  if (!parsed.success) fail("/admin/standings", "invalid");

  const supabase = await createSupabaseServerClient();
  const { data: snapshotId, error } = await supabase.rpc("clone_standing_snapshot", {
    p_snapshot_id: parsed.data.sourceSnapshotId,
  });
  if (error || !snapshotId) fail("/admin/standings");
  await finishMutation("/admin/standings", "standing-snapshot", "create", snapshotId, {
    sourceSnapshotId: parsed.data.sourceSnapshotId,
  });
}

export async function createInitialStandingDraft(formData: FormData) {
  await requireAdminCapability("sports.manage");
  const parsed = z
    .object({ competitionEditionId: uuid })
    .strict()
    .safeParse(fields(formData, ["competitionEditionId"]));
  if (!parsed.success) fail("/admin/standings", "invalid");

  const supabase = await createSupabaseServerClient();
  const { data: snapshotId, error } = await supabase.rpc("admin_create_initial_standing_snapshot", {
    p_competition_edition_id: parsed.data.competitionEditionId,
  });
  if (
    error?.code === "23505" &&
    error.message === "An active standings snapshot already exists for this competition edition."
  ) {
    fail("/admin/standings", "standing-history-exists");
  }
  if (error || !snapshotId) fail("/admin/standings");
  await finishMutation("/admin/standings", "standing-snapshot", "create", snapshotId);
}

export async function publishStandingDraft(formData: FormData) {
  await requireAdminCapability("sports.manage");
  const parsed = z.object({ snapshotId: uuid }).safeParse(fields(formData, ["snapshotId"]));
  if (!parsed.success) fail("/admin/standings", "invalid");

  const supabase = await createSupabaseServerClient();
  const { error } = await supabase.rpc("publish_standing_snapshot", {
    p_snapshot_id: parsed.data.snapshotId,
  });
  if (error) fail("/admin/standings");
  await finishMutation("/admin/standings", "standing-snapshot", "publish", parsed.data.snapshotId);
}

export async function archiveStandingSnapshot(formData: FormData) {
  await requireAdminCapability("sports.manage");
  const parsed = z.object({ snapshotId: uuid }).safeParse(fields(formData, ["snapshotId"]));
  if (!parsed.success) fail("/admin/standings", "invalid");

  const supabase = await createSupabaseServerClient();
  const { data: snapshot, error: readError } = await supabase
    .from("standing_snapshots")
    .select("id, is_published")
    .eq("id", parsed.data.snapshotId)
    .maybeSingle();
  if (readError || !snapshot || snapshot.is_published) fail("/admin/standings");
  const { data, error } = await supabase
    .from("standing_snapshots")
    .update({ is_archived: true })
    .eq("id", snapshot.id)
    .select("id")
    .maybeSingle();
  if (error || !data) fail("/admin/standings");
  await finishMutation("/admin/standings", "standing-snapshot", "archive", data.id);
}

const staffProfileSchema = z
  .object({
    displayName: z.string().trim().min(2).max(160),
    slug,
    sourceReference,
  })
  .strict();

export async function createStaffMember(formData: FormData) {
  await requireAdminCapability("sports.manage");
  const parsed = staffProfileSchema.safeParse(
    fields(formData, ["displayName", "slug", "sourceReference"]),
  );
  if (!parsed.success) fail("/admin/staff", "invalid");

  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase
    .from("staff_members")
    .insert({
      display_name: parsed.data.displayName,
      slug: parsed.data.slug,
      publication_status: "draft",
    })
    .select("id")
    .maybeSingle();
  if (error || !data) fail("/admin/staff");
  await finishMutation("/admin/staff", "staff-member", "create", data.id, {
    sourceReference: parsed.data.sourceReference,
    slug: parsed.data.slug,
  });
}

const updateStaffProfileSchema = staffProfileSchema
  .omit({ slug: true })
  .extend({ id: uuid, publicationStatus: z.enum(["draft", "published", "archived"]) })
  .strict();

export async function updateStaffProfile(formData: FormData) {
  await requireAdminCapability("sports.manage");
  const parsed = updateStaffProfileSchema.safeParse(
    fields(formData, ["id", "displayName", "publicationStatus", "sourceReference"]),
  );
  if (!parsed.success) fail("/admin/staff", "invalid");

  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase
    .from("staff_members")
    .update({
      display_name: parsed.data.displayName,
      publication_status: parsed.data.publicationStatus,
    })
    .eq("id", parsed.data.id)
    .select("id")
    .maybeSingle();
  if (error || !data) fail("/admin/staff");

  const action =
    parsed.data.publicationStatus === "archived"
      ? "archive"
      : parsed.data.publicationStatus === "published"
        ? "publish"
        : "update";
  await finishMutation("/admin/staff", "staff-member", action, data.id, {
    sourceReference: parsed.data.sourceReference,
  });
}

const createStaffMembershipSchema = z
  .object({
    staffMemberId: uuid,
    teamSeasonId: uuid,
    roleKey: staffRole,
    displayOrder: nonnegativeInteger,
    sourceReference,
  })
  .strict();

export async function createStaffMembership(formData: FormData) {
  await requireAdminCapability("sports.manage");
  const parsed = createStaffMembershipSchema.safeParse(
    fields(formData, [
      "staffMemberId",
      "teamSeasonId",
      "roleKey",
      "displayOrder",
      "sourceReference",
    ]),
  );
  if (!parsed.success) fail("/admin/staff", "invalid");

  const supabase = await createSupabaseServerClient();
  const { data: teamSeason, error: teamSeasonError } = await supabase
    .from("team_seasons")
    .select("id")
    .eq("id", parsed.data.teamSeasonId)
    .eq("is_active", true)
    .maybeSingle();
  if (teamSeasonError || !teamSeason) fail("/admin/staff");
  const { data, error } = await supabase
    .from("team_staff_memberships")
    .insert({
      staff_member_id: parsed.data.staffMemberId,
      team_season_id: teamSeason.id,
      role_key: parsed.data.roleKey,
      display_order: parsed.data.displayOrder,
      status: "inactive",
    })
    .select("id")
    .maybeSingle();
  if (error || !data) fail("/admin/staff");
  await finishMutation("/admin/staff", "team-staff-membership", "create", data.id, {
    sourceReference: parsed.data.sourceReference,
  });
}

const updateStaffMembershipSchema = z
  .object({
    id: uuid,
    teamSeasonId: uuid,
    roleKey: staffRole,
    displayOrder: nonnegativeInteger,
    status: z.enum(["active", "inactive"]),
    sourceReference,
  })
  .strict();

export async function updateStaffMembership(formData: FormData) {
  await requireAdminCapability("sports.manage");
  const parsed = updateStaffMembershipSchema.safeParse(
    fields(formData, [
      "id",
      "teamSeasonId",
      "roleKey",
      "displayOrder",
      "status",
      "sourceReference",
    ]),
  );
  if (!parsed.success) fail("/admin/staff", "invalid");

  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase
    .from("team_staff_memberships")
    .update({
      role_key: parsed.data.roleKey,
      display_order: parsed.data.displayOrder,
      status: parsed.data.status,
    })
    .eq("id", parsed.data.id)
    .eq("team_season_id", parsed.data.teamSeasonId)
    .select("id")
    .maybeSingle();
  if (error || !data) fail("/admin/staff");
  const action = parsed.data.status === "active" ? "publish" : "archive";
  await finishMutation("/admin/staff", "team-staff-membership", action, data.id, {
    sourceReference: parsed.data.sourceReference,
  });
}

const contactText = (maxLength: number) =>
  z
    .string()
    .trim()
    .max(maxLength)
    .transform((value) => (value === "" ? null : value));
const emailField = z
  .union([z.literal(""), z.email().max(254)])
  .transform((value) => (value === "" ? null : value));
const phoneField = z
  .string()
  .trim()
  .max(25)
  .refine((value) => value === "" || /^\+?[\d ()-]{6,25}$/u.test(value))
  .refine((value) => value === "" || value.replace(/\D/gu, "").length >= 6)
  .transform((value) => (value === "" ? null : value));

const updatePublicContactsSchema = z
  .object({
    addressLine: contactText(160),
    postalCode: contactText(20),
    city: contactText(120),
    email: emailField,
    phone: phoneField,
    sourceReference,
  })
  .strict();

export async function updatePublicContacts(formData: FormData) {
  await requireAdminCapability("settings.manage");
  const parsed = updatePublicContactsSchema.safeParse(
    fields(formData, ["addressLine", "postalCode", "city", "email", "phone", "sourceReference"]),
  );
  if (!parsed.success) fail("/admin/settings", "invalid");

  const supabase = await createSupabaseServerClient();
  const { data: current, error: readError } = await supabase
    .from("site_settings")
    .select("contact")
    .eq("singleton", true)
    .maybeSingle();
  if (readError || !current) fail("/admin/settings");

  const currentContact =
    current.contact && typeof current.contact === "object" && !Array.isArray(current.contact)
      ? current.contact
      : {};
  const { data, error } = await supabase
    .from("site_settings")
    .update({
      contact: {
        ...currentContact,
        addressLine: parsed.data.addressLine,
        postalCode: parsed.data.postalCode,
        city: parsed.data.city,
        email: parsed.data.email,
        phone: parsed.data.phone,
      },
    })
    .eq("singleton", true)
    .select("singleton")
    .maybeSingle();
  if (error || !data) fail("/admin/settings");

  await finishMutation("/admin/settings", "site-settings", "update", null, {
    addressLineChanged: (currentContact.addressLine ?? null) !== parsed.data.addressLine,
    cityChanged: (currentContact.city ?? null) !== parsed.data.city,
    emailChanged: (currentContact.email ?? null) !== parsed.data.email,
    phoneChanged: (currentContact.phone ?? null) !== parsed.data.phone,
    postalCodeChanged: (currentContact.postalCode ?? null) !== parsed.data.postalCode,
    sourceReference: parsed.data.sourceReference,
  });
}
