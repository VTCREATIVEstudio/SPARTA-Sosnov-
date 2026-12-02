"use server";

import { revalidatePath, updateTag } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";

import { writeAuditEntry } from "@/data-access/audit";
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
  resourceType: string,
  action: "create" | "update" | "archive" | "publish" | "delete",
  resourceId: string | null,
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
  }

  let auditWritten = true;
  try {
    await writeAuditEntry({ action, metadata, resourceId, resourceType });
  } catch {
    auditWritten = false;
  }
  redirect(`${path}?notice=${auditWritten ? "saved" : "saved-audit-warning"}`);
}

function fail(path: string, reason: "invalid" | "save" = "save"): never {
  redirect(`${path}?error=${reason}`);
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
  })
  .strict();

export async function createRosterPlayer(formData: FormData) {
  await requireAdminCapability("sports.manage");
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
    ]),
  );
  if (!parsed.success) fail("/admin/players", "invalid");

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
  if (error || !membershipId) fail("/admin/players");
  await finishMutation("/admin/players", "player-membership", "create", membershipId, {
    slug: parsed.data.slug,
  });
}

const updatePlayerSchema = z
  .object({
    membershipId: uuid,
    slug,
    displayName: z.string().trim().min(2).max(160),
    jerseyNumber: positiveNullableNumber,
    position,
    displayOrder: nonnegativeInteger,
    isCaptain: boolField,
    isActive: boolField,
  })
  .strict();

export async function updateRosterPlayer(formData: FormData) {
  await requireAdminCapability("sports.manage");
  const parsed = updatePlayerSchema.safeParse(
    fields(formData, [
      "membershipId",
      "slug",
      "displayName",
      "jerseyNumber",
      "position",
      "displayOrder",
      "isCaptain",
      "isActive",
    ]),
  );
  if (!parsed.success) fail("/admin/players", "invalid");

  const supabase = await createSupabaseServerClient();
  const { data: membershipId, error } = await supabase.rpc("admin_update_roster_membership", {
    p_membership_id: parsed.data.membershipId,
    p_display_name: parsed.data.displayName,
    p_jersey_number: parsed.data.jerseyNumber,
    p_position: parsed.data.position,
    p_display_order: parsed.data.displayOrder,
    p_is_captain: parsed.data.isCaptain,
    p_is_active: parsed.data.isActive,
  });
  if (error || !membershipId) fail("/admin/players");
  await finishMutation(
    "/admin/players",
    "player-membership",
    parsed.data.isActive ? "update" : "archive",
    membershipId,
    { slug: parsed.data.slug },
  );
}

const partnerFieldsSchema = z
  .object({
    name: z.string().trim().min(2).max(160),
    slug,
    tierId: uuid,
    websiteUrl: secureUrl,
    description: nullableDescription,
    displayOrder: nonnegativeInteger,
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
    fields(formData, ["name", "slug", "tierId", "websiteUrl", "description", "displayOrder"]),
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
      website_url: parsed.data.websiteUrl,
      description: parsed.data.description,
      display_order: parsed.data.displayOrder,
      is_active: true,
    })
    .select("id")
    .maybeSingle();
  if (error || !data) fail("/admin/partners");
  await finishMutation("/admin/partners", "partner", "create", data.id, {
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
      "websiteUrl",
      "description",
      "displayOrder",
      "isActive",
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
    { slug: parsed.data.slug },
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
    slug,
    opponentId: uuid,
    kickoffLocal: localDateTime,
    clubSide: z.enum(["home", "away"]),
    status: matchStatus,
    homeScore: nullableNumber,
    awayScore: nullableNumber,
    publicNote: nullableDescription,
  })
  .strict()
  .superRefine(validateMatchScores);

export async function createMatch(formData: FormData) {
  await requireAdminCapability("sports.manage");
  const parsed = createMatchSchema.safeParse(
    fields(formData, [
      "slug",
      "opponentId",
      "kickoffLocal",
      "clubSide",
      "status",
      "homeScore",
      "awayScore",
      "publicNote",
    ]),
  );
  if (!parsed.success) fail("/admin/matches", "invalid");

  const supabase = await createSupabaseServerClient();
  const { data: matchId, error } = await supabase.rpc("admin_create_match", {
    p_slug: parsed.data.slug,
    p_opponent_id: parsed.data.opponentId,
    p_kickoff_at_local: parsed.data.kickoffLocal,
    p_club_side: parsed.data.clubSide,
    p_status: parsed.data.status,
    p_home_score: parsed.data.homeScore,
    p_away_score: parsed.data.awayScore,
    p_public_note: parsed.data.publicNote,
  });
  if (error || !matchId) fail("/admin/matches");
  await finishMutation("/admin/matches", "match", "create", matchId, {
    slug: parsed.data.slug,
  });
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
    { slug: parsed.data.slug },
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
    if (row.points !== row.won * 3 + row.drawn) {
      context.addIssue({ code: "custom", message: "Body nesouhlasí s výhrou/remízou." });
    }
  });

const editStandingSchema = standingRowValues.extend({ snapshotId: uuid, entryId: uuid }).strict();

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
    snapshotId: snapshot.id,
  });
}

const addStandingSchema = standingRowValues
  .extend({
    snapshotId: uuid,
    participantId: uuid,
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
    snapshotId: snapshot.id,
  });
}

export async function deleteStandingEntry(formData: FormData) {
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
    .delete()
    .eq("id", parsed.data.entryId)
    .eq("snapshot_id", snapshot.id)
    .select("id")
    .maybeSingle();
  if (error || !data) fail("/admin/standings");
  await finishMutation("/admin/standings", "standing-entry", "delete", data.id, {
    snapshotId: snapshot.id,
  });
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
