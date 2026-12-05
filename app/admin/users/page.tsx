import { AdminModuleShell } from "@/components/admin/admin-module-shell";
import {
  UsersManagement,
  type ManagedAccount,
  type ManagedRole,
} from "@/components/admin/users-management";
import { requireAdminCapability } from "@/features/admin/require-capability";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

type SearchParams = Promise<Readonly<Record<string, string | string[] | undefined>>>;

const MAX_AUTH_USERS = 1000;
const MAX_APPLICATION_ROWS = 1000;

type AuthAccountRow = {
  id: string;
  email?: string;
  email_confirmed_at?: string;
  banned_until?: string | null;
  created_at: string;
};

export default async function AdminUsersPage({
  searchParams,
}: Readonly<{ searchParams: SearchParams }>) {
  await requireAdminCapability("users.manage");
  const params = await searchParams;
  const serverClient = await createSupabaseServerClient();

  let accounts: ManagedAccount[] | null = null;
  let roles: ManagedRole[] = [];
  let loadError: string | null = null;

  try {
    const adminClient = createSupabaseAdminClient();
    const [authResult, profileResult, assignmentResult, roleResult] = await Promise.all([
      adminClient.auth.admin.listUsers({ page: 1, perPage: MAX_AUTH_USERS }),
      serverClient
        .from("profiles")
        .select("id, display_name, is_active")
        .range(0, MAX_APPLICATION_ROWS - 1),
      serverClient
        .from("user_roles")
        .select("user_id, role_id")
        .range(0, MAX_APPLICATION_ROWS - 1),
      serverClient.from("roles").select("id, key, name_cs").order("key").range(0, 99),
    ]);

    if (authResult.error || profileResult.error || assignmentResult.error || roleResult.error) {
      loadError = "Seznam správců se nepodařilo bezpečně načíst. Žádná změna nebyla provedena.";
    } else {
      const authUsers = authResult.data.users as AuthAccountRow[];
      const profiles = new Map((profileResult.data ?? []).map((profile) => [profile.id, profile]));
      const roleNames = new Map(
        (roleResult.data ?? []).map((role) => [role.id, { key: role.key, name: role.name_cs }]),
      );
      const assignments = new Map<string, ManagedRole[]>();

      for (const assignment of assignmentResult.data ?? []) {
        const role = roleNames.get(assignment.role_id);
        if (!role) continue;
        const current = assignments.get(assignment.user_id) ?? [];
        current.push(role);
        assignments.set(assignment.user_id, current);
      }

      roles = [...roleNames.values()].sort((left, right) =>
        left.name.localeCompare(right.name, "cs"),
      );
      accounts = authUsers.map((authUser) => {
        const profile = profiles.get(authUser.id);
        return {
          id: authUser.id,
          email: authUser.email ?? null,
          displayName: profile?.display_name ?? null,
          profileActive: profile?.is_active ?? null,
          roles: assignments.get(authUser.id) ?? [],
          createdAt: authUser.created_at,
          emailConfirmedAt: authUser.email_confirmed_at ?? null,
          authBanUntil: authUser.banned_until ?? null,
        };
      });
    }
  } catch {
    loadError = "Seznam správců se nepodařilo bezpečně načíst. Žádná změna nebyla provedena.";
  }

  return (
    <AdminModuleShell
      title="Správci"
      description="Přehled účtů, jejich existujících rolí a přístupu do administrace. Změny rolí a aktivního profilu potvrzuje databáze."
    >
      <UsersManagement
        accounts={accounts}
        error={first(params.error)}
        loadError={loadError}
        notice={first(params.notice)}
        roles={roles}
        search={first(params.q) ?? ""}
        status={first(params.status) ?? "all"}
        roleFilter={first(params.role) ?? "all"}
        requestedPage={first(params.page) ?? "1"}
        isAccountListBounded={(accounts?.length ?? 0) === MAX_AUTH_USERS}
      />
    </AdminModuleShell>
  );
}

function first(value?: string | string[]) {
  return Array.isArray(value) ? value[0] : value;
}
