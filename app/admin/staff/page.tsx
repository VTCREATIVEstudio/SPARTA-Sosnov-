import Link from "next/link";
import { z } from "zod";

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
const profileStatusFilter = z.enum(["all", "draft", "published", "archived"]).catch("all");
const membershipStatusFilter = z.enum(["all", "active", "inactive"]).catch("all");
const roleFilter = z
  .enum([
    "all",
    "president",
    "honorary_president",
    "head_coach",
    "assistant_coach",
    "goalkeeper_coach",
    "team_manager",
    "medical",
  ])
  .catch("all");
const searchFilter = z.string().trim().max(100).catch("");
const pageFilter = z.coerce.number().int().min(1).max(500).catch(1);
const teamSeasonFilter = z.uuid().catch("");
const pageSize = 20;

export default async function AdminStaffPage({
  searchParams,
}: Readonly<{ searchParams: SearchParams }>) {
  await requireAdminCapability("sports.manage");
  const params = await searchParams;
  const query = {
    q: searchFilter.parse(single(params.q)),
    profileStatus: profileStatusFilter.parse(single(params.profileStatus)),
    profilePage: pageFilter.parse(single(params.profilePage)),
    memberQ: searchFilter.parse(single(params.memberQ)),
    memberStatus: membershipStatusFilter.parse(single(params.memberStatus)),
    role: roleFilter.parse(single(params.role)),
    membershipPage: pageFilter.parse(single(params.membershipPage)),
    teamSeasonId: teamSeasonFilter.parse(single(params.teamSeason)),
  };
  const supabase = await createSupabaseServerClient();
  const loadStaff = (page: number) => {
    let request = supabase
      .from("staff_members")
      .select("id, display_name, slug, publication_status", { count: "exact" })
      .order("display_name", { ascending: true })
      .order("id", { ascending: true });
    if (query.q) request = request.ilike("display_name", `%${escapeLike(query.q)}%`);
    if (query.profileStatus !== "all")
      request = request.eq("publication_status", query.profileStatus);
    const from = (page - 1) * pageSize;
    return request.range(from, from + pageSize - 1);
  };
  const [initialStaffResult, staffOptionsResult, teamSeasonResult] = await Promise.all([
    loadStaff(query.profilePage),
    supabase
      .from("staff_members")
      .select("id, display_name, slug")
      .order("display_name", { ascending: true })
      .limit(1000),
    supabase
      .from("team_seasons")
      .select("id, is_active, team:teams!inner(name), season:seasons!inner(name, is_current)")
      .order("id", { ascending: true }),
  ]);

  const totalStaff = initialStaffResult.count ?? 0;
  const profilePageCount = Math.max(1, Math.ceil(totalStaff / pageSize));
  const profilePage = Math.min(query.profilePage, profilePageCount);
  const staffResult =
    profilePage === query.profilePage ? initialStaffResult : await loadStaff(profilePage);
  const staff = staffResult.data ?? [];
  const staffOptions = staffOptionsResult.data ?? [];
  const teamSeasonOptions = (teamSeasonResult.data ?? []).map((teamSeason) => ({
    id: teamSeason.id,
    isActive: teamSeason.is_active,
    isCurrent: teamSeason.season.is_current,
    label: `${teamSeason.team.name} · ${teamSeason.season.name}${teamSeason.is_active ? "" : " · archivováno"}`,
  }));
  const requestedTeamSeason = teamSeasonOptions.find((option) => option.id === query.teamSeasonId);
  const currentTeamSeasons = teamSeasonOptions.filter(
    (option) => option.isActive && option.isCurrent,
  );
  const teamSeasonId =
    requestedTeamSeason?.id ?? (currentTeamSeasons.length === 1 ? currentTeamSeasons[0]?.id : "");
  const selectedTeamSeason = teamSeasonOptions.find((option) => option.id === teamSeasonId) ?? null;
  const loadMemberships = (page: number) => {
    let request = supabase
      .from("team_staff_memberships")
      .select(
        "id, staff_member_id, role_key, display_order, status, staff_member:staff_members!inner(id, display_name, slug)",
        { count: "exact" },
      )
      .eq("team_season_id", teamSeasonId ?? "")
      .order("display_order", { ascending: true })
      .order("id", { ascending: true });
    if (query.memberQ)
      request = request.ilike("staff_member.display_name", `%${escapeLike(query.memberQ)}%`);
    if (query.role !== "all") request = request.eq("role_key", query.role);
    if (query.memberStatus !== "all") request = request.eq("status", query.memberStatus);
    const from = (page - 1) * pageSize;
    return request.range(from, from + pageSize - 1);
  };
  const initialMembershipsResult = teamSeasonId
    ? await loadMemberships(query.membershipPage)
    : null;
  const totalMemberships = initialMembershipsResult?.count ?? 0;
  const membershipPageCount = Math.max(1, Math.ceil(totalMemberships / pageSize));
  const membershipPage = Math.min(query.membershipPage, membershipPageCount);
  const membershipsResult =
    teamSeasonId && initialMembershipsResult && membershipPage !== query.membershipPage
      ? await loadMemberships(membershipPage)
      : initialMembershipsResult;
  const memberships = membershipsResult?.data ?? [];
  const staffById = new Map(staffOptions.map((member) => [member.id, member]));
  const loadFailed = Boolean(
    staffResult.error ||
    staffOptionsResult.error ||
    teamSeasonResult.error ||
    membershipsResult?.error,
  );

  return (
    <AdminModuleShell
      title="Vedení a realizační tým"
      description="Upravujte osoby vedení a jejich role ve vybrané týmové sezoně. Nové profily a členství začínají skryté."
    >
      <div className={styles.moduleStack}>
        <AdminFeedback error={first(params.error)} notice={first(params.notice)} />
        {loadFailed ? (
          <p className={styles.moduleError} role="alert">
            Evidenci vedení se nepodařilo načíst.
          </p>
        ) : null}
        {!teamSeasonId && !loadFailed ? (
          <p>Vyberte tým a sezonu pro zobrazení sezonních rolí.</p>
        ) : null}

        <section aria-labelledby="staff-list-title" className={styles.modulePanel}>
          <h2 id="staff-list-title">Osoby</h2>
          <p>
            Změny názvu a stavu profilu se projeví v realizaci A-týmu pouze tehdy, když je profil
            zveřejněný a má aktivní sezonní členství.
          </p>
          <form action="/admin/staff" className={styles.listingToolbar} method="get">
            <input name="teamSeason" type="hidden" value={teamSeasonId} />
            <label className={styles.filterControl}>
              Hledat osobu
              <input autoComplete="off" maxLength={100} name="q" defaultValue={query.q} />
            </label>
            <label className={styles.filterControl}>
              Stav profilu
              <select name="profileStatus" defaultValue={query.profileStatus}>
                <option value="all">Všechny stavy</option>
                {profileStatuses.map(([value, label]) => (
                  <option key={value} value={value}>
                    {label}
                  </option>
                ))}
              </select>
            </label>
            <button className={styles.secondaryLink} type="submit">
              Použít filtry
            </button>
            <Link className={styles.secondaryLink} href="/admin/staff">
              Zrušit filtry
            </Link>
          </form>
          {!loadFailed && totalStaff === 0 ? (
            <p>
              {hasProfileFilters(query)
                ? "Filtrům neodpovídají žádné osoby vedení."
                : "Zatím zde nejsou žádné osoby vedení."}
            </p>
          ) : null}
          <div className={styles.moduleStack}>
            {staff.map((member) => (
              <details className={styles.recordDisclosure} key={member.id}>
                <summary className={styles.recordSummary}>
                  Upravit profil {member.display_name}
                </summary>
                <form action={updateStaffProfile} className={styles.moduleForm}>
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
              </details>
            ))}
          </div>
          {!loadFailed && totalStaff > 0 ? (
            <nav aria-label="Stránkování osob vedení" className={styles.pagination}>
              {profilePage > 1 ? (
                <Link href={staffPageHref(query, profilePage - 1)}>Předchozí</Link>
              ) : (
                <span aria-disabled="true">Předchozí</span>
              )}
              <span className={styles.activePage} aria-current="page">
                Strana {profilePage} z {profilePageCount} · {totalStaff} osob
              </span>
              {profilePage < profilePageCount ? (
                <Link href={staffPageHref(query, profilePage + 1)}>Další</Link>
              ) : (
                <span aria-disabled="true">Další</span>
              )}
            </nav>
          ) : null}
        </section>

        <section aria-labelledby="staff-memberships-title" className={styles.modulePanel}>
          <h2 id="staff-memberships-title">
            Role {selectedTeamSeason?.label ?? "týmu · bez vybrané sezony"}
          </h2>
          <form action="/admin/staff" className={styles.listingToolbar} method="get">
            <label className={styles.filterControl}>
              Tým a sezona
              <select defaultValue={teamSeasonId} name="teamSeason">
                <option value="">Vyberte tým a sezonu</option>
                {teamSeasonOptions.map((option) => (
                  <option key={option.id} value={option.id}>
                    {option.label}
                  </option>
                ))}
              </select>
            </label>
            <label className={styles.filterControl}>
              Hledat osobu v rolích
              <input
                autoComplete="off"
                maxLength={100}
                name="memberQ"
                defaultValue={query.memberQ}
              />
            </label>
            <label className={styles.filterControl}>
              Role
              <select name="role" defaultValue={query.role}>
                <option value="all">Všechny role</option>
                {staffRoles.map(([value, label]) => (
                  <option key={value} value={value}>
                    {label}
                  </option>
                ))}
              </select>
            </label>
            <label className={styles.filterControl}>
              Stav členství
              <select name="memberStatus" defaultValue={query.memberStatus}>
                <option value="all">Všechny stavy</option>
                <option value="active">Aktivní</option>
                <option value="inactive">Archivované</option>
              </select>
            </label>
            <button className={styles.secondaryLink} type="submit">
              Použít filtry
            </button>
            <Link className={styles.secondaryLink} href="/admin/staff">
              Zrušit filtry
            </Link>
          </form>
          {!loadFailed && teamSeasonId && totalMemberships === 0 ? (
            <p>
              {hasMembershipFilters(query)
                ? "Filtrům neodpovídají žádné role A-týmu."
                : "Zatím zde nejsou sezonní role. Nová role se nejprve uloží jako neaktivní."}
            </p>
          ) : null}
          <div className={styles.moduleStack}>
            {memberships.map((membership) => {
              const member = staffById.get(membership.staff_member_id);
              const roleLabel =
                staffRoles.find(([key]) => key === membership.role_key)?.[1] ?? membership.role_key;
              return (
                <details className={styles.recordDisclosure} key={membership.id}>
                  <summary className={styles.recordSummary}>
                    Upravit roli {roleLabel} · {member?.display_name ?? "Neznámá osoba"}
                  </summary>
                  <form action={updateStaffMembership} className={styles.moduleForm}>
                    <input name="id" type="hidden" value={membership.id} />
                    <input name="teamSeasonId" type="hidden" value={teamSeasonId} />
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
                </details>
              );
            })}
          </div>
          {!loadFailed && totalMemberships > 0 ? (
            <nav aria-label="Stránkování rolí realizačního týmu" className={styles.pagination}>
              {membershipPage > 1 ? (
                <Link href={staffMembershipPageHref(query, membershipPage - 1)}>Předchozí</Link>
              ) : (
                <span aria-disabled="true">Předchozí</span>
              )}
              <span className={styles.activePage} aria-current="page">
                Strana {membershipPage} z {membershipPageCount} · {totalMemberships} rolí
              </span>
              {membershipPage < membershipPageCount ? (
                <Link href={staffMembershipPageHref(query, membershipPage + 1)}>Další</Link>
              ) : (
                <span aria-disabled="true">Další</span>
              )}
            </nav>
          ) : null}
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
          <h2 id="staff-membership-create-title">Přidat sezonní roli</h2>
          <form action={createStaffMembership} className={styles.moduleForm}>
            <input name="teamSeasonId" type="hidden" value={teamSeasonId} />
            <div className={styles.moduleGrid}>
              <div className={styles.field}>
                <label htmlFor="staff-membership-create-person">Osoba</label>
                <select
                  defaultValue=""
                  disabled={!staffOptions.length || !selectedTeamSeason?.isActive || loadFailed}
                  id="staff-membership-create-person"
                  name="staffMemberId"
                  required
                >
                  <option value="">Vyberte osobu</option>
                  {staffOptions.map((member) => (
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
                disabled={!staffOptions.length || !selectedTeamSeason?.isActive || loadFailed}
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

function single(value: string | string[] | undefined) {
  return typeof value === "string" ? value : undefined;
}

function escapeLike(value: string) {
  return value.replace(/[\\%_]/gu, "");
}

function hasProfileFilters(query: {
  q: string;
  profileStatus: z.infer<typeof profileStatusFilter>;
}) {
  return Boolean(query.q) || query.profileStatus !== "all";
}

function hasMembershipFilters(query: {
  memberQ: string;
  memberStatus: z.infer<typeof membershipStatusFilter>;
  role: z.infer<typeof roleFilter>;
}) {
  return Boolean(query.memberQ) || query.memberStatus !== "all" || query.role !== "all";
}

function staffPageHref(
  query: { q: string; profileStatus: z.infer<typeof profileStatusFilter> },
  page: number,
) {
  const params = new URLSearchParams();
  if (query.q) params.set("q", query.q);
  if (query.profileStatus !== "all") params.set("profileStatus", query.profileStatus);
  params.set("profilePage", String(page));
  return `/admin/staff?${params.toString()}`;
}

function staffMembershipPageHref(
  query: {
    memberQ: string;
    memberStatus: z.infer<typeof membershipStatusFilter>;
    role: z.infer<typeof roleFilter>;
    teamSeasonId: string;
  },
  page: number,
) {
  const params = new URLSearchParams();
  if (query.memberQ) params.set("memberQ", query.memberQ);
  if (query.memberStatus !== "all") params.set("memberStatus", query.memberStatus);
  if (query.role !== "all") params.set("role", query.role);
  if (query.teamSeasonId) params.set("teamSeason", query.teamSeasonId);
  params.set("membershipPage", String(page));
  return `/admin/staff?${params.toString()}`;
}
