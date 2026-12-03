import { AdminFeedback } from "@/components/admin/admin-feedback";
import { AdminModuleShell } from "@/components/admin/admin-module-shell";
import { EvidenceReferenceField } from "@/components/admin/evidence-reference-field";
import { requireAdminCapability } from "@/features/admin/require-capability";
import { createSupabaseServerClient } from "@/lib/supabase/server";

import {
  createStaffMember,
  createStaffMembership,
  updateStaffMembership,
  updateStaffProfile,
} from "../module-actions";
import styles from "../admin.module.css";

export const dynamic = "force-dynamic";

type SearchParams = Promise<Readonly<Record<string, string | string[] | undefined>>>;

const staffRoles = [
  ["president", "Předseda"],
  ["honorary_president", "Čestný prezident"],
  ["head_coach", "Hlavní trenér"],
  ["assistant_coach", "Asistent trenéra"],
  ["goalkeeper_coach", "Trenér brankářů"],
  ["team_manager", "Vedoucí týmu"],
  ["medical", "Zdravotník"],
] as const;

const profileStatuses = [
  ["draft", "Koncept · skrytý"],
  ["published", "Zveřejněný"],
  ["archived", "Archivovaný · skrytý"],
] as const;

export default async function AdminStaffPage({
  searchParams,
}: Readonly<{ searchParams: SearchParams }>) {
  await requireAdminCapability("sports.manage");
  const params = await searchParams;
  const supabase = await createSupabaseServerClient();
  const [staffResult, teamResult, seasonResult] = await Promise.all([
    supabase
      .from("staff_members")
      .select("id, display_name, slug, publication_status")
      .order("display_name", { ascending: true }),
    supabase.from("teams").select("id").eq("slug", "a-tym").maybeSingle(),
    supabase
      .from("seasons")
      .select("id, name")
      .eq("is_current", true)
      .eq("status", "active")
      .maybeSingle(),
  ]);

  const staff = staffResult.data ?? [];
  const teamSeasonResult =
    teamResult.data && seasonResult.data
      ? await supabase
          .from("team_seasons")
          .select("id")
          .eq("team_id", teamResult.data.id)
          .eq("season_id", seasonResult.data.id)
          .eq("is_active", true)
          .maybeSingle()
      : null;
  const teamSeasonId = teamSeasonResult?.data?.id ?? null;
  const membershipsResult = teamSeasonId
    ? await supabase
        .from("team_staff_memberships")
        .select("id, staff_member_id, role_key, display_order, status")
        .eq("team_season_id", teamSeasonId)
        .order("display_order", { ascending: true })
        .order("id", { ascending: true })
    : null;
  const memberships = membershipsResult?.data ?? [];
  const staffById = new Map(staff.map((member) => [member.id, member]));
  const loadFailed = Boolean(
    staffResult.error ||
    teamResult.error ||
    seasonResult.error ||
    teamSeasonResult?.error ||
    membershipsResult?.error,
  );

  return (
    <AdminModuleShell
      title="Vedení a realizační tým"
      description="Upravujte osoby a jejich sezonní role A-týmu. Nové profily a členství začínají skryté; zveřejnění je samostatný krok."
    >
      <div className={styles.moduleStack}>
        <AdminFeedback error={first(params.error)} notice={first(params.notice)} />
        {loadFailed ? (
          <p className={styles.moduleError} role="alert">
            Evidenci vedení se nepodařilo načíst.
          </p>
        ) : null}
        {!teamSeasonId && !loadFailed ? (
          <p className={styles.moduleError} role="alert">
            Aktivní sezonní vazba A-týmu není k dispozici. Záznamy nelze bezpečně upravit.
          </p>
        ) : null}

        <section aria-labelledby="staff-list-title" className={styles.modulePanel}>
          <h2 id="staff-list-title">Osoby</h2>
          <p>
            Změny názvu a stavu profilu se projeví v realizaci A-týmu pouze tehdy, když je profil
            zveřejněný a má aktivní sezonní členství.
          </p>
          {!loadFailed && staff.length === 0 ? <p>Zatím zde nejsou žádné osoby vedení.</p> : null}
          <div className={styles.moduleStack}>
            {staff.map((member) => (
              <form action={updateStaffProfile} className={styles.moduleForm} key={member.id}>
                <input name="id" type="hidden" value={member.id} />
                <div className={styles.moduleGrid}>
                  <div className={styles.field}>
                    <label htmlFor={`staff-name-${member.id}`}>Veřejné jméno</label>
                    <input
                      autoComplete="name"
                      id={`staff-name-${member.id}`}
                      maxLength={160}
                      name="displayName"
                      required
                      defaultValue={member.display_name}
                    />
                  </div>
                  <div className={styles.field}>
                    <label htmlFor={`staff-status-${member.id}`}>Stav profilu</label>
                    <select
                      defaultValue={member.publication_status}
                      id={`staff-status-${member.id}`}
                      name="publicationStatus"
                    >
                      {profileStatuses.map(([value, label]) => (
                        <option key={value} value={value}>
                          {label}
                        </option>
                      ))}
                    </select>
                  </div>
                  <EvidenceReferenceField id={`staff-profile-source-${member.id}`} />
                </div>
                <div className={styles.moduleActions}>
                  <button className={styles.primaryButton} type="submit">
                    Uložit profil
                  </button>
                  <span className={styles.moduleMeta}>Interní identita: {member.slug}</span>
                </div>
              </form>
            ))}
          </div>
        </section>

        <section aria-labelledby="staff-memberships-title" className={styles.modulePanel}>
          <h2 id="staff-memberships-title">
            Role A-týmu · sezona {seasonResult.data?.name ?? "UNKNOWN"}
          </h2>
          {!loadFailed && memberships.length === 0 ? (
            <p>Zatím zde nejsou sezonní role. Nová role se nejprve uloží jako neaktivní.</p>
          ) : null}
          <div className={styles.moduleStack}>
            {memberships.map((membership) => {
              const member = staffById.get(membership.staff_member_id);
              return (
                <form
                  action={updateStaffMembership}
                  className={styles.moduleForm}
                  key={membership.id}
                >
                  <input name="id" type="hidden" value={membership.id} />
                  <div className={styles.moduleGrid}>
                    <div className={styles.field}>
                      <label htmlFor={`staff-role-${membership.id}`}>
                        Role · {member?.display_name ?? "Neznámá osoba"}
                      </label>
                      <select
                        defaultValue={membership.role_key}
                        id={`staff-role-${membership.id}`}
                        name="roleKey"
                      >
                        {staffRoles.map(([value, label]) => (
                          <option key={value} value={value}>
                            {label}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div className={styles.field}>
                      <label htmlFor={`staff-order-${membership.id}`}>Pořadí</label>
                      <input
                        id={`staff-order-${membership.id}`}
                        max={9999}
                        min={0}
                        name="displayOrder"
                        type="number"
                        defaultValue={membership.display_order}
                      />
                    </div>
                    <div className={styles.field}>
                      <label htmlFor={`staff-membership-status-${membership.id}`}>
                        Veřejná viditelnost
                      </label>
                      <select
                        defaultValue={membership.status}
                        id={`staff-membership-status-${membership.id}`}
                        name="status"
                      >
                        <option value="inactive">Neaktivní · skryté</option>
                        <option value="active">Aktivní</option>
                      </select>
                    </div>
                    <EvidenceReferenceField id={`staff-membership-source-${membership.id}`} />
                  </div>
                  <div className={styles.moduleActions}>
                    <button className={styles.primaryButton} type="submit">
                      Uložit roli
                    </button>
                  </div>
                </form>
              );
            })}
          </div>
        </section>

        <section aria-labelledby="staff-create-title" className={styles.modulePanel}>
          <h2 id="staff-create-title">Přidat osobu</h2>
          <p>Nový profil zůstane jako koncept. Veřejná role vyžaduje samostatný aktivní záznam.</p>
          <form action={createStaffMember} className={styles.moduleForm}>
            <div className={styles.moduleGrid}>
              <div className={styles.field}>
                <label htmlFor="staff-create-name">Veřejné jméno</label>
                <input
                  autoComplete="name"
                  id="staff-create-name"
                  maxLength={160}
                  name="displayName"
                  required
                />
              </div>
              <div className={styles.field}>
                <label htmlFor="staff-create-slug">Interní slug</label>
                <input
                  id="staff-create-slug"
                  maxLength={100}
                  name="slug"
                  pattern="[a-z0-9]+(?:-[a-z0-9]+)*"
                  required
                />
              </div>
              <EvidenceReferenceField id="staff-create-source" />
            </div>
            <div className={styles.moduleActions}>
              <button className={styles.primaryButton} type="submit">
                Vytvořit koncept
              </button>
            </div>
          </form>
        </section>

        <section aria-labelledby="staff-membership-create-title" className={styles.modulePanel}>
          <h2 id="staff-membership-create-title">Přidat roli A-týmu</h2>
          <form action={createStaffMembership} className={styles.moduleForm}>
            <div className={styles.moduleGrid}>
              <div className={styles.field}>
                <label htmlFor="staff-membership-create-person">Osoba</label>
                <select
                  defaultValue=""
                  disabled={!staff.length || !teamSeasonId || loadFailed}
                  id="staff-membership-create-person"
                  name="staffMemberId"
                  required
                >
                  <option value="">Vyberte osobu</option>
                  {staff.map((member) => (
                    <option key={member.id} value={member.id}>
                      {member.display_name} · {member.slug}
                    </option>
                  ))}
                </select>
              </div>
              <div className={styles.field}>
                <label htmlFor="staff-membership-create-role">Role</label>
                <select
                  defaultValue="head_coach"
                  id="staff-membership-create-role"
                  name="roleKey"
                  required
                >
                  {staffRoles.map(([value, label]) => (
                    <option key={value} value={value}>
                      {label}
                    </option>
                  ))}
                </select>
              </div>
              <div className={styles.field}>
                <label htmlFor="staff-membership-create-order">Pořadí</label>
                <input
                  defaultValue={0}
                  id="staff-membership-create-order"
                  max={9999}
                  min={0}
                  name="displayOrder"
                  required
                  type="number"
                />
              </div>
              <EvidenceReferenceField id="staff-membership-create-source" />
            </div>
            <div className={styles.moduleActions}>
              <button
                className={styles.primaryButton}
                disabled={!staff.length || !teamSeasonId || loadFailed}
                type="submit"
              >
                Vytvořit skrytou roli
              </button>
            </div>
          </form>
        </section>
      </div>
    </AdminModuleShell>
  );
}

function first(value?: string | string[]) {
  return Array.isArray(value) ? value[0] : value;
}
