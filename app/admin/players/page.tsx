import { AdminFeedback } from "@/components/admin/admin-feedback";
import { AdminModuleShell } from "@/components/admin/admin-module-shell";
import { EvidenceReferenceField } from "@/components/admin/evidence-reference-field";
import { requireAdminCapability } from "@/features/admin/require-capability";
import { createSupabaseServerClient } from "@/lib/supabase/server";

import { createRosterPlayer, updateRosterPlayer } from "../module-actions";
import styles from "../admin.module.css";

export const dynamic = "force-dynamic";

type SearchParams = Promise<Readonly<Record<string, string | string[] | undefined>>>;

const positions = [
  ["goalkeeper", "Brankář"],
  ["defender", "Obránce"],
  ["midfielder", "Záložník"],
  ["forward", "Útočník"],
] as const;

export default async function AdminPlayersPage({
  searchParams,
}: Readonly<{ searchParams: SearchParams }>) {
  await requireAdminCapability("sports.manage");
  const params = await searchParams;
  const supabase = await createSupabaseServerClient();
  const teamSeasonResult = await supabase
    .from("team_seasons")
    .select("id, team:teams!inner(slug), season:seasons!inner(slug)")
    .eq("team.slug", "a-tym")
    .eq("season.slug", "2026-27")
    .eq("is_active", true)
    .maybeSingle();

  const teamSeasonId = teamSeasonResult.data?.id;
  const [membershipResult, playerResult] = teamSeasonId
    ? await Promise.all([
        supabase
          .from("player_team_memberships")
          .select(
            "id, player_id, team_season_id, jersey_number, position, is_captain, display_order, status, import_batch_id",
          )
          .eq("team_season_id", teamSeasonId)
          .order("display_order", { ascending: true })
          .order("player_id", { ascending: true }),
        supabase
          .from("players")
          .select("id, display_name, slug")
          .order("display_name", { ascending: true }),
      ])
    : [null, null];

  const playersById = new Map((playerResult?.data ?? []).map((player) => [player.id, player]));
  const memberships = membershipResult?.data ?? [];
  const loadFailed = Boolean(
    teamSeasonResult.error || !teamSeasonId || membershipResult?.error || playerResult?.error,
  );

  return (
    <AdminModuleShell
      title="Soupiska"
      description="Historická soupiska A-týmu pro sezonu 2026/27. Chybějící fotografie zůstávají jednotnou siluetou na veřejném webu."
    >
      <div className={styles.moduleStack}>
        <AdminFeedback error={first(params.error)} notice={first(params.notice)} />
        {loadFailed ? (
          <p className={styles.moduleError} role="alert">
            Soupisku se nepodařilo bezpečně načíst.
          </p>
        ) : null}
        {teamSeasonId ? (
          <section aria-labelledby="roster-create-title" className={styles.modulePanel}>
            <h2 id="roster-create-title">Přidat hráče</h2>
            <form action={createRosterPlayer} className={styles.moduleForm}>
              <input name="teamSeasonId" type="hidden" value={teamSeasonId} />
              <div className={styles.moduleGrid}>
                <div className={styles.field}>
                  <label htmlFor="roster-create-name">Jméno</label>
                  <input
                    autoComplete="given-name"
                    id="roster-create-name"
                    maxLength={80}
                    name="firstName"
                    required
                  />
                </div>
                <div className={styles.field}>
                  <label htmlFor="roster-create-last-name">Příjmení</label>
                  <input
                    autoComplete="family-name"
                    id="roster-create-last-name"
                    maxLength={80}
                    name="lastName"
                    required
                  />
                </div>
                <div className={styles.field}>
                  <label htmlFor="roster-create-display-name">Veřejné jméno</label>
                  <input
                    autoComplete="name"
                    id="roster-create-display-name"
                    maxLength={160}
                    name="displayName"
                    required
                  />
                </div>
                <div className={styles.field}>
                  <label htmlFor="roster-create-slug">Interní slug</label>
                  <input
                    id="roster-create-slug"
                    maxLength={100}
                    name="slug"
                    pattern="[a-z0-9]+(?:-[a-z0-9]+)*"
                    required
                  />
                </div>
                <div className={styles.field}>
                  <label htmlFor="roster-create-jersey">Číslo dresu</label>
                  <input
                    id="roster-create-jersey"
                    max={99}
                    min={1}
                    name="jerseyNumber"
                    type="number"
                  />
                </div>
                <div className={styles.field}>
                  <label htmlFor="roster-create-position">Pozice</label>
                  <select id="roster-create-position" name="position" required>
                    {positions.map(([value, label]) => (
                      <option key={value} value={value}>
                        {label}
                      </option>
                    ))}
                  </select>
                </div>
                <div className={styles.field}>
                  <label htmlFor="roster-create-order">Pořadí</label>
                  <input
                    defaultValue={memberships.length}
                    id="roster-create-order"
                    max={9999}
                    min={0}
                    name="displayOrder"
                    required
                    type="number"
                  />
                </div>
                <div className={styles.field}>
                  <label htmlFor="roster-create-captain">Kapitán</label>
                  <select id="roster-create-captain" name="isCaptain">
                    <option value="no">Ne</option>
                    <option value="yes">Ano</option>
                  </select>
                </div>
                <EvidenceReferenceField id="roster-create-source" />
              </div>
              <div className={styles.moduleActions}>
                <button className={styles.primaryButton} type="submit">
                  Vytvořit hráče
                </button>
              </div>
            </form>
          </section>
        ) : null}

        <section aria-labelledby="roster-list-title" className={styles.modulePanel}>
          <h2 id="roster-list-title">Členství v sezoně</h2>
          {!loadFailed && memberships.length === 0 ? <p>Soupiska zatím nemá žádné hráče.</p> : null}
          <div className={styles.moduleStack}>
            {memberships.map((membership) => {
              const player = playersById.get(membership.player_id);
              return (
                <form action={updateRosterPlayer} className={styles.moduleForm} key={membership.id}>
                  <input name="membershipId" type="hidden" value={membership.id} />
                  <input name="slug" type="hidden" value={player?.slug ?? ""} />
                  <div className={styles.moduleGrid}>
                    <div className={styles.field}>
                      <label htmlFor={`roster-name-${membership.id}`}>Jméno</label>
                      <input
                        id={`roster-name-${membership.id}`}
                        maxLength={160}
                        name="displayName"
                        required
                        defaultValue={player?.display_name ?? "Neznámý hráč"}
                      />
                    </div>
                    <div className={styles.field}>
                      <label htmlFor={`roster-jersey-${membership.id}`}>Číslo dresu</label>
                      <input
                        id={`roster-jersey-${membership.id}`}
                        max={99}
                        min={1}
                        name="jerseyNumber"
                        type="number"
                        defaultValue={membership.jersey_number ?? ""}
                      />
                    </div>
                    <div className={styles.field}>
                      <label htmlFor={`roster-position-${membership.id}`}>Pozice</label>
                      <select
                        id={`roster-position-${membership.id}`}
                        name="position"
                        required
                        defaultValue={membership.position}
                      >
                        {positions.map(([value, label]) => (
                          <option key={value} value={value}>
                            {label}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div className={styles.field}>
                      <label htmlFor={`roster-order-${membership.id}`}>Pořadí</label>
                      <input
                        id={`roster-order-${membership.id}`}
                        max={9999}
                        min={0}
                        name="displayOrder"
                        required
                        type="number"
                        defaultValue={membership.display_order}
                      />
                    </div>
                    <div className={styles.field}>
                      <label htmlFor={`roster-captain-${membership.id}`}>Kapitán</label>
                      <select
                        id={`roster-captain-${membership.id}`}
                        name="isCaptain"
                        defaultValue={membership.is_captain ? "yes" : "no"}
                      >
                        <option value="no">Ne</option>
                        <option value="yes">Ano</option>
                      </select>
                    </div>
                    <div className={styles.field}>
                      <label htmlFor={`roster-status-${membership.id}`}>Stav členství</label>
                      <select
                        id={`roster-status-${membership.id}`}
                        name="isActive"
                        defaultValue={membership.status === "active" ? "yes" : "no"}
                      >
                        <option value="yes">Aktivní</option>
                        <option value="no">Archivovat</option>
                      </select>
                    </div>
                    <EvidenceReferenceField id={`roster-source-${membership.id}`} />
                  </div>
                  <div className={styles.moduleActions}>
                    <button className={styles.primaryButton} type="submit">
                      Uložit hráče
                    </button>
                    <span className={styles.moduleMeta}>
                      {player?.slug ?? "slug nedostupný"} · původ importu{" "}
                      {membership.import_batch_id ?? "neuveden"}
                    </span>
                  </div>
                </form>
              );
            })}
          </div>
        </section>
      </div>
    </AdminModuleShell>
  );
}

function first(value?: string | string[]) {
  return Array.isArray(value) ? value[0] : value;
}
