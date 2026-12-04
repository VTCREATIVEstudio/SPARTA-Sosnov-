import "server-only";

import { hasPublicSupabaseEnvironment } from "@/lib/env";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export type AdminAccess =
  | { status: "unauthenticated" }
  | { status: "forbidden" }
  | { status: "unavailable" }
  | { status: "allowed"; displayName: string; email: string | null };

export async function getAdminCapabilityAccess(capabilityKey: string): Promise<AdminAccess> {
  if (!/^[a-z][a-z0-9._-]{1,79}$/u.test(capabilityKey)) return { status: "forbidden" };
  if (!hasPublicSupabaseEnvironment()) return { status: "unavailable" };

  const supabase = await createSupabaseServerClient();
  const { data: userData, error: userError } = await supabase.auth.getUser();

  if (userError) {
    return userError.name === "AuthSessionMissingError"
      ? { status: "unauthenticated" }
      : { status: "unavailable" };
  }
  if (!userData.user) return { status: "unauthenticated" };

  const userId = userData.user.id;
  const [profileResult, assignmentsResult, capabilityResult] = await Promise.all([
    supabase.from("profiles").select("display_name, is_active").eq("id", userId).maybeSingle(),
    supabase.from("user_roles").select("role_id").eq("user_id", userId),
    supabase.from("capabilities").select("id").eq("key", capabilityKey).maybeSingle(),
  ]);

  if (profileResult.error || assignmentsResult.error || capabilityResult.error) {
    return { status: "unavailable" };
  }

  const profile = profileResult.data;
  const roleIds = (assignmentsResult.data ?? []).map((assignment) => assignment.role_id);
  const dashboardCapabilityId = capabilityResult.data?.id;

  if (!profile?.is_active || roleIds.length === 0 || !dashboardCapabilityId) {
    return { status: "forbidden" };
  }

  const { data: dashboardRoles, error: dashboardRolesError } = await supabase
    .from("role_capabilities")
    .select("role_id")
    .eq("capability_id", dashboardCapabilityId)
    .in("role_id", roleIds)
    .limit(1);

  if (dashboardRolesError) return { status: "unavailable" };
  if (!dashboardRoles?.length) return { status: "forbidden" };

  return {
    status: "allowed",
    displayName: profile.display_name,
    email: userData.user.email ?? null,
  };
}

export async function getAdminAccess(): Promise<AdminAccess> {
  return getAdminCapabilityAccess("dashboard.read");
}
