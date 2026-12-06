"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";

import { requireAdminCapability } from "@/features/admin/require-capability";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { createSupabaseServerClient } from "@/lib/supabase/server";

const roleKeySchema = z.enum(["super_admin", "content_admin", "sports_admin"]);
const userIdSchema = z.uuid();

type WorkflowOperation = "auth_invite" | "auth_activate" | "auth_deactivate";
type WorkflowState = "started" | "completed" | "compensated" | "failed";
type WorkflowResult<T> = { data: T | null; error: unknown | null };

type UserManagementRpcClient = {
  rpc(
    functionName: "admin_set_user_role",
    args: { p_user_id: string; p_role_key: z.infer<typeof roleKeySchema>; p_assign: boolean },
  ): Promise<WorkflowResult<boolean>>;
  rpc(
    functionName: "admin_set_profile_active",
    args: { p_user_id: string; p_is_active: boolean },
  ): Promise<WorkflowResult<boolean>>;
};

type UserManagerContext = Readonly<{
  actorId: string;
  supabase: Awaited<ReturnType<typeof createSupabaseServerClient>>;
}>;

async function requireUserManager(): Promise<UserManagerContext> {
  await requireAdminCapability("users.manage");

  // Repeat the identity check in the action itself. The capability guard is
  // authorization; this fresh Auth lookup supplies the actor-bound session.
  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase.auth.getUser();
  if (error || !data.user) redirect("/admin/login");

  return { actorId: data.user.id, supabase };
}

function readFormValue(formData: FormData, key: string) {
  const value = formData.get(key);
  return typeof value === "string" ? value : null;
}

function rpcClient(supabase: UserManagerContext["supabase"]) {
  return supabase as unknown as UserManagementRpcClient;
}

async function setUserRole(
  supabase: UserManagerContext["supabase"],
  userId: string,
  roleKey: z.infer<typeof roleKeySchema>,
  assign: boolean,
) {
  try {
    const { error } = await rpcClient(supabase).rpc("admin_set_user_role", {
      p_user_id: userId,
      p_role_key: roleKey,
      p_assign: assign,
    });
    // false is an idempotent no-op: the requested assignment state already holds.
    return !error;
  } catch {
    return false;
  }
}

async function setProfileActive(
  supabase: UserManagerContext["supabase"],
  userId: string,
  isActive: boolean,
) {
  try {
    const { error } = await rpcClient(supabase).rpc("admin_set_profile_active", {
      p_user_id: userId,
      p_is_active: isActive,
    });
    // The RPC returns false when the requested profile state is already set.
    return !error;
  } catch {
    return false;
  }
}

async function startWorkflow(
  actorId: string,
  operationType: WorkflowOperation,
  entityId: string | null,
) {
  try {
    const adminClient = createSupabaseAdminClient();
    const { data, error } = await adminClient
      .from("admin_external_workflows")
      .insert({
        operation_type: operationType,
        entity_id: entityId,
        state: "started",
        created_by: actorId,
      })
      .select("id")
      .single();
    return error || !data?.id ? null : data.id;
  } catch {
    return null;
  }
}

async function setWorkflowState(
  workflowId: string,
  state: WorkflowState,
  entityId?: string | null,
) {
  try {
    const adminClient = createSupabaseAdminClient();
    const values: { entity_id?: string | null; state: WorkflowState } = { state };
    if (entityId !== undefined) values.entity_id = entityId;
    const { data, error } = await adminClient
      .from("admin_external_workflows")
      .update(values)
      .eq("id", workflowId)
      .eq("state", "started")
      .select("id")
      .maybeSingle();
    return !error && data?.id === workflowId;
  } catch {
    return false;
  }
}

async function failWorkflow(workflowId: string, entityId?: string | null) {
  return setWorkflowState(workflowId, "failed", entityId);
}

type InviteReconciliation =
  | Readonly<{ status: "found"; userId: string }>
  | Readonly<{ status: "not-found" }>
  | Readonly<{ status: "unavailable" }>;

async function findInvitedUserByWorkflow(
  adminClient: ReturnType<typeof createSupabaseAdminClient>,
  workflowId: string,
): Promise<InviteReconciliation> {
  try {
    for (let page = 1; ; page += 1) {
      const { data, error } = await adminClient.auth.admin.listUsers({ page, perPage: 1000 });
      if (error) return { status: "unavailable" };
      const user = data.users.find(
        (candidate) => candidate.user_metadata?.admin_invite_workflow_id === workflowId,
      );
      if (user) return { status: "found", userId: user.id };
      if (data.users.length < 1000) return { status: "not-found" };
    }
  } catch {
    return { status: "unavailable" };
  }
}

async function clearInviteWorkflowMarker(
  adminClient: ReturnType<typeof createSupabaseAdminClient>,
  userId: string,
  workflowId: string,
) {
  try {
    const { data, error } = await adminClient.auth.admin.getUserById(userId);
    if (error || data.user.user_metadata?.admin_invite_workflow_id !== workflowId) return false;
    const metadata = { ...data.user.user_metadata };
    delete metadata.admin_invite_workflow_id;
    const result = await adminClient.auth.admin.updateUserById(userId, {
      user_metadata: metadata,
    });
    return !result.error;
  } catch {
    return false;
  }
}

async function setAuthBan(
  adminClient: ReturnType<typeof createSupabaseAdminClient>,
  userId: string,
  banned: boolean,
) {
  try {
    const { error } = await adminClient.auth.admin.updateUserById(userId, {
      ban_duration: banned ? "876000h" : "none",
    });
    return !error;
  } catch {
    return false;
  }
}

async function compensateInvitation(
  supabase: UserManagerContext["supabase"],
  adminClient: ReturnType<typeof createSupabaseAdminClient>,
  workflowId: string,
  userId: string,
): Promise<never> {
  let authUserDeleted = false;
  try {
    const { error } = await adminClient.auth.admin.deleteUser(userId);
    authUserDeleted = !error;
  } catch {
    authUserDeleted = false;
  }

  if (authUserDeleted) {
    const recorded = await setWorkflowState(workflowId, "compensated", userId);
    redirect(
      `/admin/users?error=${recorded ? "invite-compensated" : "invite-compensated-untracked"}`,
    );
  }

  // If Auth cleanup fails, close application access before reporting a partial
  // result. The failed/started workflow retains the Auth user id for cleanup.
  const profileClosed = await setProfileActive(supabase, userId, false);
  const recorded = await failWorkflow(workflowId, userId);
  redirect(
    `/admin/users?error=${profileClosed && recorded ? "invite-partial-closed" : "invite-partial-unverified"}`,
  );
}

async function compensateReactivation(
  supabase: UserManagerContext["supabase"],
  adminClient: ReturnType<typeof createSupabaseAdminClient>,
  workflowId: string,
  userId: string,
): Promise<Readonly<{ profileClosed: boolean; authBanned: boolean; workflowRecorded: boolean }>> {
  const profileClosed = await setProfileActive(supabase, userId, false);
  const authBanned = await setAuthBan(adminClient, userId, true);
  const state = profileClosed && authBanned ? "compensated" : "failed";
  const workflowRecorded = await setWorkflowState(workflowId, state, userId);
  return { profileClosed, authBanned, workflowRecorded };
}

function reactivationFailureCode(
  result: Readonly<{ profileClosed: boolean; authBanned: boolean; workflowRecorded: boolean }>,
) {
  if (result.profileClosed && result.authBanned && result.workflowRecorded) {
    return "reactivate-compensated";
  }
  if (!result.profileClosed && !result.authBanned) return "reactivate-partial-both";
  if (!result.profileClosed) return "reactivate-partial-profile";
  if (!result.authBanned) return "reactivate-partial-auth";
  return "reactivate-partial-workflow";
}

export async function updateUserRole(formData: FormData) {
  const { supabase } = await requireUserManager();
  const parsed = z
    .object({
      userId: userIdSchema,
      roleKey: roleKeySchema,
      operation: z.enum(["assign", "revoke"]),
    })
    .strict()
    .safeParse({
      userId: readFormValue(formData, "userId"),
      roleKey: readFormValue(formData, "roleKey"),
      operation: readFormValue(formData, "operation"),
    });

  if (!parsed.success) redirect("/admin/users?error=invalid");
  const saved = await setUserRole(
    supabase,
    parsed.data.userId,
    parsed.data.roleKey,
    parsed.data.operation === "assign",
  );
  if (!saved) redirect("/admin/users?error=role-rejected");

  revalidatePath("/admin/users");
  redirect("/admin/users?notice=role-saved");
}

export async function updateUserApplicationAccess(formData: FormData) {
  const { actorId, supabase } = await requireUserManager();
  const parsed = z
    .object({
      userId: userIdSchema,
      operation: z.enum(["activate", "deactivate"]),
      confirmation: z.string().optional(),
    })
    .strict()
    .safeParse({
      userId: readFormValue(formData, "userId"),
      operation: readFormValue(formData, "operation"),
      confirmation: readFormValue(formData, "confirmation") ?? undefined,
    });

  if (!parsed.success) redirect("/admin/users?error=invalid");
  if (parsed.data.operation === "deactivate" && parsed.data.confirmation !== "DEAKTIVOVAT") {
    redirect("/admin/users?error=confirmation-required");
  }

  const userId = parsed.data.userId;
  if (parsed.data.operation === "deactivate" && userId === actorId) {
    redirect("/admin/users?error=self-deactivation-forbidden");
  }

  const workflowId = await startWorkflow(
    actorId,
    parsed.data.operation === "deactivate" ? "auth_deactivate" : "auth_activate",
    userId,
  );
  if (!workflowId) redirect("/admin/users?error=workflow-start-failed");

  // Keep the database gate closed before either Auth mutation. Existing JWTs
  // therefore lose app/RLS access even if the Auth request later fails.
  if (!(await setProfileActive(supabase, userId, false))) {
    await failWorkflow(workflowId, userId);
    redirect("/admin/users?error=access-profile-failed");
  }

  let adminClient: ReturnType<typeof createSupabaseAdminClient>;
  try {
    adminClient = createSupabaseAdminClient();
  } catch {
    await failWorkflow(workflowId, userId);
    redirect("/admin/users?error=auth-admin-unavailable");
  }

  if (parsed.data.operation === "deactivate") {
    const banned = await setAuthBan(adminClient, userId, true);
    if (!banned) {
      await failWorkflow(workflowId, userId);
      redirect("/admin/users?error=deactivate-partial");
    }

    const completed = await setWorkflowState(workflowId, "completed", userId);
    if (!completed) {
      await failWorkflow(workflowId, userId);
      redirect("/admin/users?error=deactivate-workflow-failed");
    }

    revalidatePath("/admin/users");
    redirect("/admin/users?notice=access-saved");
  }

  const unbanned = await setAuthBan(adminClient, userId, false);
  if (!unbanned) {
    const compensation = await compensateReactivation(supabase, adminClient, workflowId, userId);
    redirect(`/admin/users?error=${reactivationFailureCode(compensation)}`);
  }

  if (!(await setProfileActive(supabase, userId, true))) {
    const compensation = await compensateReactivation(supabase, adminClient, workflowId, userId);
    redirect(`/admin/users?error=${reactivationFailureCode(compensation)}`);
  }

  const completed = await setWorkflowState(workflowId, "completed", userId);
  if (!completed) {
    const compensation = await compensateReactivation(supabase, adminClient, workflowId, userId);
    redirect(`/admin/users?error=${reactivationFailureCode(compensation)}`);
  }

  revalidatePath("/admin/users");
  redirect("/admin/users?notice=access-saved");
}

export async function inviteAdminUser(formData: FormData) {
  const { actorId, supabase } = await requireUserManager();
  const parsed = z
    .object({
      email: z.email().max(254),
      roleKey: roleKeySchema,
    })
    .strict()
    .safeParse({
      email: readFormValue(formData, "email"),
      roleKey: readFormValue(formData, "roleKey"),
    });

  if (!parsed.success) redirect("/admin/users?error=invalid");

  const workflowId = await startWorkflow(actorId, "auth_invite", null);
  if (!workflowId) redirect("/admin/users?error=workflow-start-failed");

  let adminClient: ReturnType<typeof createSupabaseAdminClient>;
  try {
    adminClient = createSupabaseAdminClient();
  } catch {
    const recorded = await failWorkflow(workflowId);
    redirect(
      `/admin/users?error=${recorded ? "auth-admin-unavailable" : "invite-outcome-unknown"}`,
    );
  }

  let invitedUserId: string | null = null;
  try {
    const { data } = await adminClient.auth.admin.inviteUserByEmail(parsed.data.email, {
      data: { admin_invite_workflow_id: workflowId },
    });
    invitedUserId = data.user?.id ?? null;
  } catch {
    // The response can be lost after Auth creates the user. Reconcile by a
    // random workflow ID; user_metadata is correlation only, never authorization.
  }

  if (!invitedUserId) {
    const reconciliation = await findInvitedUserByWorkflow(adminClient, workflowId);
    if (reconciliation.status === "found") {
      invitedUserId = reconciliation.userId;
    } else if (reconciliation.status === "not-found") {
      const recorded = await failWorkflow(workflowId);
      redirect(`/admin/users?error=${recorded ? "invite-failed" : "invite-outcome-unknown"}`);
    } else {
      // Keep an uncertain workflow open and never retry the invitation.
      redirect("/admin/users?error=invite-outcome-unknown");
    }
  }

  // Do not store or audit the submitted email. The Auth UUID is enough for
  // reconciliation and compensation.
  const workflowUpdated = await setWorkflowState(workflowId, "started", invitedUserId);
  if (!workflowUpdated) {
    await compensateInvitation(supabase, adminClient, workflowId, invitedUserId);
  }

  if (!(await clearInviteWorkflowMarker(adminClient, invitedUserId, workflowId))) {
    await compensateInvitation(supabase, adminClient, workflowId, invitedUserId);
  }

  const roleAssigned = await setUserRole(supabase, invitedUserId, parsed.data.roleKey, true);
  if (!roleAssigned) {
    await compensateInvitation(supabase, adminClient, workflowId, invitedUserId);
  }

  const completed = await setWorkflowState(workflowId, "completed", invitedUserId);
  if (!completed) {
    await compensateInvitation(supabase, adminClient, workflowId, invitedUserId);
  }

  revalidatePath("/admin/users");
  redirect("/admin/users?notice=invite-sent");
}
