import "server-only";

import { redirect } from "next/navigation";

import { getAdminCapabilityAccess } from "@/features/admin/admin-access";

export async function requireAdminCapability(capability: string) {
  const access = await getAdminCapabilityAccess(capability);
  if (access.status === "allowed") return access;
  if (access.status === "unauthenticated") redirect("/admin/login");
  if (access.status === "forbidden") redirect("/admin?error=forbidden");
  redirect("/admin?error=unavailable");
}
