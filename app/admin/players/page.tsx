import Link from "next/link";
import { z } from "zod";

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
const positionFilter = z
  .enum(["all", "goalkeeper", "defender", "midfielder", "forward"])
  .catch("all");
const membershipFilter = z.enum(["all", "active", "inactive"]).catch("all");
const searchFilter = z.string().trim().max(100).catch("");
const pageFilter = z.coerce.number().int().min(1).max(500).catch(1);
const teamSeasonFilter = z.uuid().catch("");
const pageSize = 20;

export default async function AdminPlayersPage({
  searchParams,
}: Readonly<{ searchParams: SearchParams }>) {
  await requireAdminCapability("sports.manage");
  const params = await searchParams;
  const error = first(params.error);
  const createPlayerError = error === "player-create-invalid" || error === "player-create-save";
  const query = {
    q: searchFilter.parse(single(params.q)),
    position: positionFilter.parse(single(params.position)),
    status: membershipFilter.parse(single(params.status)),
    teamSeasonId: teamSeasonFilter.parse(single(params.teamSeason)),
    requestedPage: pageFilter.parse(single(params.page)),
  };
  const supabase = await createSupabaseServerClient();
  const teamSeasonResult = await supabase
    .from("team_seasons")
    .select("id, is_active, team:teams!inner(name), season:seasons!inner(name, is_current)")
    .order("id", { ascending: true });
  const mediaAssetsResult = await supabase
    .from("media_assets")
    .select("id, original_filename, alt_text")
    .eq("usage_target", "player_photo")
    .eq("status", "active")
    .eq("rights_status", "approved")
    .order("created_at", { ascending: false })
    .limit(500);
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
      .from("player_team_memberships")
      .select(
        "id, player_id, team_season_id, jersey_number, position, is_captain, display_order, status, import_batch_id, player:players!inner(id, display_name, slug, photo_media_id)",
        { count: "exact" },
      )
      .eq("team_season_id", teamSeasonId ?? "")
      .order("display_order", { ascending: true })
      .order("player_id", { ascending: true });
    if (query.q) request = request.ilike("player.display_name", `%${escapeLike(query.q)}%`);
    if (query.position !== "all") request = request.eq("position", query.position);
    if (query.status !== "all") request = request.eq("status", query.status);
    const from = (page - 1) * pageSize;
    return request.range(from, from + pageSize - 1);
  };
  const initialMembershipResult = teamSeasonId ? await loadMemberships(query.requestedPage) : null;
  const totalMemberships = initialMembershipResult?.count ?? 0;
  const pageCount = Math.max(1, Math.ceil(totalMemberships / pageSize));
  const page = Math.min(query.requestedPage, pageCount);
  const membershipResult =
    teamSeasonId && initialMembershipResult && page !== query.requestedPage
      ? await loadMemberships(page)
      : initialMembershipResult;
  const memberships = membershipResult?.data ?? [];
  const photoAssets = mediaAssetsResult.data ?? [];
  const playersById = new Map(
    memberships.map((membership) => [membership.player_id, membership.player]),
  );
  const loadFailed = Boolean(teamSeasonResult.error || membershipResult?.error);

  return (
    <AdminModuleShell
      title="Soupiska"
      description="Spravujte hráčské identity a sezonní členství bez sloučení osob se shodným jménem."
      pageAction={
        selectedTeamSeason?.isActive ? (
          <details
            aria-labelledby="roster-create-title"
            className={styles.pageHeaderDisclosure}
            open={createPlayerError}
          >
            <summary className={styles.primaryButton}>
              <span aria-hidden="true">+</span>
              <span id="roster-create-title">Přidat hráče</span>
            </summary>
            <section
              aria-labelledby="roster-create-form-title"
              className={`${styles.modulePanel} ${styles.pageHeaderFormPanel}`}
            >
              <h2 id="roster-create-form-title">Nový hráč</h2>
              {createPlayerError ? <AdminFeedback error={error} /> : null}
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
          </details>
        ) : null
      }
    >
      <div className={styles.moduleStack}>
        <AdminFeedback
          error={createPlayerError && selectedTeamSeason?.isActive ? undefined : error}
          notice={first(params.notice)}
        />
        {loadFailed ? (
          <p className={styles.moduleError} role="alert">
            Soupisku se nepodařilo bezpečně načíst.
          </p>
        ) : null}
        {mediaAssetsResult.error ? (
          <p className={styles.moduleError} role="status">
            Schválené fotografie se nepodařilo načíst; existující profily lze upravit bez změny
            připojeného média.
          </p>
        ) : null}
        {!selectedTeamSeason?.isActive && selectedTeamSeason ? (
          <p className={styles.moduleMeta}>
            Nové členství lze založit jen v aktivní týmové sezoně. Historické členství zůstává
            přístupné pro kontrolu a archivaci.
          </p>
        ) : null}

        <section aria-labelledby="roster-list-title" className={styles.modulePanel}>
          <h2 id="roster-list-title">Členství v sezoně</h2>
          <form action="/admin/players" className={styles.listingToolbar} method="get">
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
              Hledat hráče
              <input autoComplete="off" maxLength={100} name="q" defaultValue={query.q} />
            </label>
            <label className={styles.filterControl}>
              Pozice
              <select name="position" defaultValue={query.position}>
                <option value="all">Všechny pozice</option>
                {positions.map(([value, label]) => (
                  <option key={value} value={value}>
                    {label}
                  </option>
                ))}
              </select>
            </label>
            <label className={styles.filterControl}>
              Stav členství
              <select name="status" defaultValue={query.status}>
                <option value="all">Všechny stavy</option>
                <option value="active">Aktivní</option>
                <option value="inactive">Archivované</option>
              </select>
            </label>
            <button className={styles.secondaryLink} type="submit">
              Použít filtry
            </button>
            <Link className={styles.secondaryLink} href="/admin/players">
              Zrušit filtry
            </Link>
          </form>
          {!loadFailed && !teamSeasonId ? (
            <p>
              Vyberte tým a sezonu. Pokud existuje právě jedna aktivní aktuální soupiska, je
              předvybrána.
            </p>
          ) : null}
          {!loadFailed && teamSeasonId && totalMemberships === 0 ? (
            <p>
              {hasPlayerFilters(query)
                ? "Filtrům neodpovídají žádná členství."
                : "Soupiska zatím nemá žádné hráče."}
            </p>
          ) : null}
          <div className={styles.moduleStack}>
            {memberships.map((membership) => {
              const player = playersById.get(membership.player_id);
              return (
                <details className={styles.recordDisclosure} key={membership.id}>
                  <summary className={styles.recordSummary}>
                    Upravit hráče {player?.display_name ?? "Neznámý hráč"}
                  </summary>
                  <form action={updateRosterPlayer} className={styles.moduleForm}>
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
                        <label htmlFor={`roster-photo-${membership.id}`}>
                          Schválená fotografie
                        </label>
                        <select
                          defaultValue={player?.photo_media_id ?? ""}
                          id={`roster-photo-${membership.id}`}
                          name="photoMediaId"
                        >
                          <option value="">Bez fotografie</option>
                          {player?.photo_media_id &&
                          !photoAssets.some((asset) => asset.id === player.photo_media_id) ? (
                            <option value={player.photo_media_id}>
                              Stávající médium beze změny
                            </option>
                          ) : null}
                          {photoAssets.map((asset) => (
                            <option key={asset.id} value={asset.id}>
                              {asset.alt_text || asset.original_filename}
                            </option>
                          ))}
                        </select>
                        <span className={styles.moduleMeta}>
                          K nabídce se dostanou jen aktivní fotografie s potvrzenými právy.{" "}
                          <Link href="/admin/media">Otevřít knihovnu médií</Link>
                        </span>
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
                </details>
              );
            })}
          </div>
          {!loadFailed && totalMemberships > 0 ? (
            <nav aria-label="Stránkování hráčů" className={styles.pagination}>
              {page > 1 ? (
                <Link href={playerPageHref(query, page - 1)}>Předchozí</Link>
              ) : (
                <span aria-disabled="true">Předchozí</span>
              )}
              <span aria-live="polite">
                Strana {page} z {pageCount} · {totalMemberships} členství
              </span>
              {page < pageCount ? (
                <Link href={playerPageHref(query, page + 1)}>Další</Link>
              ) : (
                <span aria-disabled="true">Další</span>
              )}
            </nav>
          ) : null}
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

function hasPlayerFilters(query: {
  q: string;
  position: z.infer<typeof positionFilter>;
  status: z.infer<typeof membershipFilter>;
}) {
  return Boolean(query.q) || query.position !== "all" || query.status !== "all";
}

function playerPageHref(
  query: {
    q: string;
    position: z.infer<typeof positionFilter>;
    status: z.infer<typeof membershipFilter>;
    teamSeasonId: string;
  },
  page: number,
) {
  const params = new URLSearchParams();
  if (query.q) params.set("q", query.q);
  if (query.position !== "all") params.set("position", query.position);
  if (query.status !== "all") params.set("status", query.status);
  if (query.teamSeasonId) params.set("teamSeason", query.teamSeasonId);
  params.set("page", String(page));
  return `/admin/players?${params.toString()}`;
}
