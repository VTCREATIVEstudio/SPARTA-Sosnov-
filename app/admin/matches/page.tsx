import Link from "next/link";
import { z } from "zod";

import { AdminFeedback } from "@/components/admin/admin-feedback";
import { AdminModuleShell } from "@/components/admin/admin-module-shell";
import { EvidenceReferenceField } from "@/components/admin/evidence-reference-field";
import { requireAdminCapability } from "@/features/admin/require-capability";
import { createSupabaseServerClient } from "@/lib/supabase/server";

import { archiveMatch, createMatch, restoreMatch, updateMatch } from "../module-actions";
import styles from "../admin.module.css";

export const dynamic = "force-dynamic";

type SearchParams = Promise<Readonly<Record<string, string | string[] | undefined>>>;
const statuses = [
  ["scheduled", "Naplánovaný"],
  ["postponed", "Odložený"],
  ["cancelled", "Zrušený"],
  ["played", "Odehraný"],
  ["abandoned", "Nedohraný"],
] as const;
const matchStatusFilter = z.enum([
  "all",
  "scheduled",
  "postponed",
  "cancelled",
  "played",
  "abandoned",
]);
const visibilityFilter = z.enum(["all", "public", "private"]).catch("all");
const archiveFilter = z.enum(["active", "archived", "all"]).catch("active");
const searchFilter = z.string().trim().max(100).catch("");
const pageFilter = z.coerce.number().int().min(1).max(500).catch(1);
const pageSize = 20;

export default async function AdminMatchesPage({
  searchParams,
}: Readonly<{ searchParams: SearchParams }>) {
  await requireAdminCapability("sports.manage");
  const params = await searchParams;
  const error = first(params.error);
  const createMatchError = error === "match-create-invalid" || error === "match-create-save";
  const query = {
    q: searchFilter.parse(single(params.q)),
    status: matchStatusFilter.catch("all").parse(single(params.status)),
    visibility: visibilityFilter.parse(single(params.visibility)),
    archive: archiveFilter.parse(single(params.archive)),
    teamSeasonId: z.uuid().catch("").parse(single(params.teamSeason)),
    venueId: z.uuid().catch("").parse(single(params.venue)),
    requestedPage: pageFilter.parse(single(params.page)),
  };
  const supabase = await createSupabaseServerClient();
  const loadMatches = (page: number) => {
    let request = supabase
      .from("matches")
      .select(
        "id, slug, kickoff_at, club_side, status, home_score, away_score, public_note, is_public, is_archived, opponent_name_snapshot, competition_name_snapshot, season_name_snapshot, team_name_snapshot, venue_id, venue:venues!matches_venue_id_fkey(name)",
        { count: "exact" },
      )
      .order("kickoff_at", { ascending: false })
      .order("id", { ascending: false });
    if (query.q) request = request.ilike("opponent_name_snapshot", `%${escapeLike(query.q)}%`);
    if (query.status !== "all") request = request.eq("status", query.status);
    if (query.visibility !== "all")
      request = request.eq("is_public", query.visibility === "public");
    if (query.archive !== "all") request = request.eq("is_archived", query.archive === "archived");
    if (query.teamSeasonId) request = request.eq("team_season_id", query.teamSeasonId);
    if (query.venueId) request = request.eq("venue_id", query.venueId);
    const from = (page - 1) * pageSize;
    return request.range(from, from + pageSize - 1);
  };
  const [initialMatchResult, opponentResult, entryResult, venueResult] = await Promise.all([
    loadMatches(query.requestedPage),
    supabase
      .from("opponents")
      .select("id, name")
      .eq("status", "active")
      .order("name", { ascending: true }),
    supabase
      .from("competition_team_entries")
      .select(
        "team_season_id, competition_edition_id, team_season:team_seasons!competition_team_entries_team_season_fkey!inner(name_override, team:teams!inner(name), season:seasons!inner(name)), edition:competition_editions!competition_team_entries_edition_season_fkey!inner(display_name)",
      )
      .order("team_season_id", { ascending: true }),
    supabase.from("venues").select("id, name").eq("status", "active").order("name"),
  ]);
  const totalMatches = initialMatchResult.count ?? 0;
  const pageCount = Math.max(1, Math.ceil(totalMatches / pageSize));
  const page = Math.min(query.requestedPage, pageCount);
  const matchResult = page === query.requestedPage ? initialMatchResult : await loadMatches(page);
  const matches = matchResult.data ?? [];
  const opponents = opponentResult.data ?? [];
  const competitionEntries = (entryResult.data ?? []).map((entry) => ({
    teamSeasonId: entry.team_season_id,
    value: `${entry.team_season_id}|${entry.competition_edition_id}`,
    label: `${entry.team_season.name_override ?? entry.team_season.team.name} — ${entry.team_season.season.name} · ${entry.edition.display_name}`,
  }));
  const teamSeasons = [
    ...new Map(
      competitionEntries.map((entry) => [
        entry.teamSeasonId,
        {
          id: entry.teamSeasonId,
          label: entry.label.split(" · ")[0] ?? entry.label,
        },
      ]),
    ).values(),
  ];
  const venues = venueResult.data ?? [];
  const loadFailed = Boolean(
    matchResult.error || opponentResult.error || entryResult.error || venueResult.error,
  );

  return (
    <AdminModuleShell
      title="Zápasy a výsledky"
      description="Upravujte rozpis a výsledky napříč sezonami. Sportovní stav, veřejná viditelnost a archivace jsou samostatné hodnoty; čas se zadává v pásmu Europe/Prague."
      pageAction={
        <details
          aria-labelledby="match-create-title"
          className={styles.pageHeaderDisclosure}
          open={createMatchError}
        >
          <summary className={styles.primaryButton}>
            <span aria-hidden="true">+</span>
            <span id="match-create-title">Přidat zápas</span>
          </summary>
          <section
            aria-labelledby="match-create-form-title"
            className={`${styles.modulePanel} ${styles.pageHeaderFormPanel}`}
          >
            <h2 id="match-create-form-title">Nový zápas</h2>
            <p>
              Zvolte doloženou vazbu týmu a soutěžní edice. Čas se ukládá jako místní čas
              Europe/Prague. Interní adresu zápasu vytvoří systém.
            </p>
            <form action={createMatch} className={styles.moduleForm}>
              <div className={styles.moduleGrid}>
                <div className={styles.field}>
                  <label htmlFor="match-create-opponent">Soupeř</label>
                  <select id="match-create-opponent" name="opponentId" required>
                    <option value="">Vyberte soupeře</option>
                    {opponents.map((opponent) => (
                      <option key={opponent.id} value={opponent.id}>
                        {opponent.name}
                      </option>
                    ))}
                  </select>
                </div>
                <div className={styles.field}>
                  <label htmlFor="match-create-entry">Tým, sezona a soutěž</label>
                  <select id="match-create-entry" name="competitionEntry" required>
                    <option value="">Vyberte soutěžní účast</option>
                    {competitionEntries.map((entry) => (
                      <option key={entry.value} value={entry.value}>
                        {entry.label}
                      </option>
                    ))}
                  </select>
                </div>
                <div className={styles.field}>
                  <label htmlFor="match-create-time">Výkop · místní čas</label>
                  <input
                    id="match-create-time"
                    name="kickoffLocal"
                    required
                    type="datetime-local"
                  />
                </div>
                <div className={styles.field}>
                  <label htmlFor="match-create-side">Strana Sparty</label>
                  <select id="match-create-side" name="clubSide">
                    <option value="home">Domácí</option>
                    <option value="away">Hosté</option>
                  </select>
                </div>
                <div className={styles.field}>
                  <label htmlFor="match-create-status">Stav</label>
                  <select id="match-create-status" name="status">
                    {statuses.map(([value, label]) => (
                      <option key={value} value={value}>
                        {label}
                      </option>
                    ))}
                  </select>
                </div>
                <div className={styles.field}>
                  <label htmlFor="match-create-visibility">Veřejná viditelnost</label>
                  <select id="match-create-visibility" name="isPublic" defaultValue="yes">
                    <option value="yes">Zveřejnit</option>
                    <option value="no">Skrýt</option>
                  </select>
                </div>
                <div className={styles.field}>
                  <label htmlFor="match-create-home-score">Skóre domácích</label>
                  <input
                    id="match-create-home-score"
                    max={99}
                    min={0}
                    name="homeScore"
                    type="number"
                  />
                </div>
                <div className={styles.field}>
                  <label htmlFor="match-create-away-score">Skóre hostů</label>
                  <input
                    id="match-create-away-score"
                    max={99}
                    min={0}
                    name="awayScore"
                    type="number"
                  />
                </div>
                <div className={styles.field}>
                  <label htmlFor="match-create-note">Veřejná poznámka</label>
                  <textarea id="match-create-note" maxLength={1000} name="publicNote" />
                </div>
                <EvidenceReferenceField id="match-create-source" />
              </div>
              <div className={styles.moduleActions}>
                <button
                  className={styles.primaryButton}
                  disabled={!opponents.length || !competitionEntries.length}
                  type="submit"
                >
                  Vytvořit zápas
                </button>
              </div>
            </form>
          </section>
        </details>
      }
    >
      <div className={styles.moduleStack}>
        <AdminFeedback error={error} notice={first(params.notice)} />
        {loadFailed ? (
          <p className={styles.moduleError} role="alert">
            Zápasy se nepodařilo načíst.
          </p>
        ) : null}

        <section aria-labelledby="match-list-title" className={styles.modulePanel}>
          <h2 id="match-list-title">Rozpis a výsledky</h2>
          <p>Skóre se zadává v pořadí domácí–hosté. Skrytí zápasu zachová historii v databázi.</p>
          <form action="/admin/matches" className={styles.listingToolbar} method="get">
            <label className={styles.filterControl}>
              Hledat soupeře
              <input autoComplete="off" maxLength={100} name="q" defaultValue={query.q} />
            </label>
            <label className={styles.filterControl}>
              Stav utkání
              <select name="status" defaultValue={query.status}>
                <option value="all">Všechny stavy</option>
                {statuses.map(([value, label]) => (
                  <option key={value} value={value}>
                    {label}
                  </option>
                ))}
              </select>
            </label>
            <label className={styles.filterControl}>
              Veřejná viditelnost
              <select name="visibility" defaultValue={query.visibility}>
                <option value="all">Vše</option>
                <option value="public">Veřejné</option>
                <option value="private">Skryté</option>
              </select>
            </label>
            <label className={styles.filterControl}>
              Archivace
              <select name="archive" defaultValue={query.archive}>
                <option value="active">Nearchivované</option>
                <option value="archived">Archivované</option>
                <option value="all">Vše</option>
              </select>
            </label>
            <label className={styles.filterControl}>
              Tým a sezona
              <select name="teamSeason" defaultValue={query.teamSeasonId}>
                <option value="">Všechny</option>
                {teamSeasons.map((teamSeason) => (
                  <option key={teamSeason.id} value={teamSeason.id}>
                    {teamSeason.label}
                  </option>
                ))}
              </select>
            </label>
            <label className={styles.filterControl}>
              Místo
              <select name="venue" defaultValue={query.venueId}>
                <option value="">Všechna místa</option>
                {venues.map((venue) => (
                  <option key={venue.id} value={venue.id}>
                    {venue.name}
                  </option>
                ))}
              </select>
            </label>
            <button className={styles.secondaryLink} type="submit">
              Použít filtry
            </button>
            <Link className={styles.secondaryLink} href="/admin/matches">
              Zrušit filtry
            </Link>
          </form>
          {!loadFailed && totalMatches === 0 ? (
            <p>
              {hasMatchFilters(query)
                ? "Filtrům neodpovídají žádné zápasy."
                : "V databázi zatím nejsou žádné zápasy."}
            </p>
          ) : null}
          <div className={styles.moduleStack}>
            {matches.map((match) =>
              match.is_archived ? (
                <article className={styles.modulePanel} key={match.id}>
                  <h3>
                    {match.team_name_snapshot} – {match.opponent_name_snapshot}
                  </h3>
                  <p className={styles.moduleMeta}>
                    Archivováno · {match.season_name_snapshot} ·{" "}
                    {match.venue_id ? "místo propojeno" : "bez místa"} ·{" "}
                    {toLocalInput(match.kickoff_at)}
                  </p>
                  <p className={styles.moduleMeta}>
                    Stav: {statuses.find(([value]) => value === match.status)?.[1] ?? "UNKNOWN"} ·
                    Výsledek: {match.home_score ?? "—"} : {match.away_score ?? "—"} · Veřejná
                    viditelnost: skrytý
                  </p>
                  <form action={restoreMatch} className={styles.inlineForm}>
                    <input name="id" type="hidden" value={match.id} />
                    <button className={styles.secondaryLink} type="submit">
                      Obnovit z archivu
                    </button>
                  </form>
                </article>
              ) : (
                <details className={styles.recordDisclosure} key={match.id}>
                  <summary className={`${styles.recordSummary} ${styles.matchRecordSummary}`}>
                    <span className={styles.matchSummaryContent}>
                      <strong>
                        Upravit zápas{" "}
                        {match.club_side === "home"
                          ? match.team_name_snapshot
                          : match.opponent_name_snapshot}{" "}
                        –{" "}
                        {match.club_side === "home"
                          ? match.opponent_name_snapshot
                          : match.team_name_snapshot}
                      </strong>
                      <span className={styles.matchSummaryMeta}>
                        {formatMatchKickoff(match.kickoff_at)} · {match.season_name_snapshot} ·{" "}
                        {match.competition_name_snapshot}
                      </span>
                      <span className={styles.matchSummaryMeta}>
                        Hřiště: {match.venue?.name ?? "Bez místa"} · Skóre:{" "}
                        {match.home_score ?? "—"} : {match.away_score ?? "—"}
                      </span>
                      <span className={styles.matchSummaryMeta}>
                        Stav:{" "}
                        {statuses.find(([value]) => value === match.status)?.[1] ?? "Neznámý stav"}{" "}
                        · Viditelnost: {match.is_public ? "Veřejná" : "Skrytý"}
                      </span>
                    </span>
                  </summary>
                  <form action={updateMatch} className={styles.moduleForm}>
                    <input name="id" type="hidden" value={match.id} />
                    <input name="slug" type="hidden" value={match.slug} />
                    <div>
                      <h3>
                        {match.club_side === "home"
                          ? match.team_name_snapshot
                          : match.opponent_name_snapshot}{" "}
                        –{" "}
                        {match.club_side === "home"
                          ? match.opponent_name_snapshot
                          : match.team_name_snapshot}
                      </h3>
                    </div>
                    <div className={styles.moduleGrid}>
                      <div className={styles.field}>
                        <label htmlFor={`match-time-${match.id}`}>Výkop · Europe/Prague</label>
                        <input
                          defaultValue={toLocalInput(match.kickoff_at)}
                          id={`match-time-${match.id}`}
                          name="kickoffLocal"
                          required
                          type="datetime-local"
                        />
                      </div>
                      <div className={styles.field}>
                        <label htmlFor={`match-status-${match.id}`}>Stav</label>
                        <select
                          defaultValue={match.status}
                          id={`match-status-${match.id}`}
                          name="status"
                        >
                          {statuses.map(([value, label]) => (
                            <option key={value} value={value}>
                              {label}
                            </option>
                          ))}
                        </select>
                      </div>
                      <div className={styles.field}>
                        <label htmlFor={`match-home-score-${match.id}`}>Skóre domácích</label>
                        <input
                          id={`match-home-score-${match.id}`}
                          max={99}
                          min={0}
                          name="homeScore"
                          type="number"
                          defaultValue={match.home_score ?? ""}
                        />
                      </div>
                      <div className={styles.field}>
                        <label htmlFor={`match-away-score-${match.id}`}>Skóre hostů</label>
                        <input
                          id={`match-away-score-${match.id}`}
                          max={99}
                          min={0}
                          name="awayScore"
                          type="number"
                          defaultValue={match.away_score ?? ""}
                        />
                      </div>
                      <div className={styles.field}>
                        <label htmlFor={`match-visible-${match.id}`}>Veřejná viditelnost</label>
                        <select
                          id={`match-visible-${match.id}`}
                          name="isPublic"
                          defaultValue={match.is_public ? "yes" : "no"}
                        >
                          <option value="yes">Zveřejnit</option>
                          <option value="no">Skrýt</option>
                        </select>
                      </div>
                      <div className={styles.field}>
                        <label htmlFor={`match-note-${match.id}`}>Veřejná poznámka</label>
                        <textarea
                          id={`match-note-${match.id}`}
                          maxLength={1000}
                          name="publicNote"
                          defaultValue={match.public_note ?? ""}
                        />
                      </div>
                      <EvidenceReferenceField id={`match-source-${match.id}`} />
                    </div>
                    <div className={styles.moduleActions}>
                      <button className={styles.primaryButton} type="submit">
                        Uložit zápas
                      </button>
                      <button
                        className={styles.dangerButton}
                        formAction={archiveMatch}
                        formNoValidate
                        type="submit"
                      >
                        Archivovat zápas
                      </button>
                    </div>
                  </form>
                </details>
              ),
            )}
          </div>
          {!loadFailed && totalMatches > 0 ? (
            <nav aria-label="Stránkování zápasů" className={styles.pagination}>
              {page > 1 ? (
                <Link href={matchPageHref(query, page - 1)}>Předchozí</Link>
              ) : (
                <span aria-disabled="true">Předchozí</span>
              )}
              <span aria-live="polite">
                Strana {page} z {pageCount} · {totalMatches} zápasů
              </span>
              {page < pageCount ? (
                <Link href={matchPageHref(query, page + 1)}>Další</Link>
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

function toLocalInput(value: string) {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Europe/Prague",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  }).formatToParts(new Date(value));
  const values = Object.fromEntries(parts.map((part) => [part.type, part.value]));
  return `${values.year}-${values.month}-${values.day}T${values.hour}:${values.minute}`;
}

function formatMatchKickoff(value: string) {
  return new Intl.DateTimeFormat("cs-CZ", {
    day: "numeric",
    month: "numeric",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
    timeZone: "Europe/Prague",
  }).format(new Date(value));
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

function hasMatchFilters(query: {
  q: string;
  status: z.infer<typeof matchStatusFilter>;
  visibility: z.infer<typeof visibilityFilter>;
  archive: z.infer<typeof archiveFilter>;
  teamSeasonId: string;
  venueId: string;
}) {
  return (
    Boolean(query.q || query.teamSeasonId || query.venueId) ||
    query.status !== "all" ||
    query.visibility !== "all" ||
    query.archive !== "active"
  );
}

function matchPageHref(
  query: {
    q: string;
    status: z.infer<typeof matchStatusFilter>;
    visibility: z.infer<typeof visibilityFilter>;
    archive: z.infer<typeof archiveFilter>;
    teamSeasonId: string;
    venueId: string;
  },
  page: number,
) {
  const params = new URLSearchParams();
  if (query.q) params.set("q", query.q);
  if (query.status !== "all") params.set("status", query.status);
  if (query.visibility !== "all") params.set("visibility", query.visibility);
  if (query.archive !== "active") params.set("archive", query.archive);
  if (query.teamSeasonId) params.set("teamSeason", query.teamSeasonId);
  if (query.venueId) params.set("venue", query.venueId);
  params.set("page", String(page));
  return `/admin/matches?${params.toString()}`;
}
