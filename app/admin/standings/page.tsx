import Link from "next/link";
import { z } from "zod";

import { AdminFeedback } from "@/components/admin/admin-feedback";
import { AdminModuleShell } from "@/components/admin/admin-module-shell";
import { EvidenceReferenceField } from "@/components/admin/evidence-reference-field";
import { getAdminCapabilityAccess } from "@/features/admin/admin-access";
import { requireAdminCapability } from "@/features/admin/require-capability";
import { createSupabaseServerClient } from "@/lib/supabase/server";

import {
  addStandingEntry,
  archiveStandingSnapshot,
  createInitialStandingDraft,
  createStandingDraft,
  archiveStandingEntry,
  hardDeleteArchivedStandingEntry,
  publishStandingDraft,
  restoreStandingEntry,
  updateStandingEntry,
} from "../module-actions";
import styles from "../admin.module.css";

export const dynamic = "force-dynamic";

type SearchParams = Promise<Readonly<Record<string, string | string[] | undefined>>>;
const snapshotStatusFilter = z.enum(["all", "draft", "published", "archived"]).catch("all");
const searchFilter = z.string().trim().max(100).catch("");
const pageFilter = z.coerce.number().int().min(1).max(500).catch(1);
const pageSize = 10;

export default async function AdminStandingsPage({
  searchParams,
}: Readonly<{ searchParams: SearchParams }>) {
  await requireAdminCapability("sports.manage");
  const params = await searchParams;
  const query = {
    q: searchFilter.parse(single(params.q)),
    status: snapshotStatusFilter.parse(single(params.status)),
    requestedPage: pageFilter.parse(single(params.page)),
  };
  const supabase = await createSupabaseServerClient();
  const loadBatches = () => {
    let request = supabase
      .from("data_import_batches")
      .select(
        "id, source_file_name, source_sha256, source_captured_at_local, source_timezone, provenance, review_status, independently_verified, live_synchronized, imported_at",
      );
    if (query.q) request = request.ilike("source_file_name", `%${escapeLike(query.q)}%`);
    return request.order("imported_at", { ascending: false });
  };
  const [batchResult, editionResult] = await Promise.all([
    loadBatches(),
    supabase.from("competition_editions").select("id, display_name"),
  ]);
  const matchingBatchIds = (batchResult.data ?? []).map((batch) => batch.id);
  const loadSnapshots = (page: number) => {
    let request = supabase
      .from("standing_snapshots")
      .select(
        "id, competition_edition_id, import_batch_id, contract_version, is_published, is_archived, created_at, updated_at",
        { count: "exact" },
      )
      .order("created_at", { ascending: false })
      .order("id", { ascending: false });
    if (query.q && matchingBatchIds.length)
      request = request.in("import_batch_id", matchingBatchIds);
    if (query.status === "draft")
      request = request.eq("is_published", false).eq("is_archived", false);
    if (query.status === "published")
      request = request.eq("is_published", true).eq("is_archived", false);
    if (query.status === "archived") request = request.eq("is_archived", true);
    const from = (page - 1) * pageSize;
    return request.range(from, from + pageSize - 1);
  };
  const initialSnapshotResult =
    query.q && matchingBatchIds.length === 0 ? null : await loadSnapshots(query.requestedPage);
  const totalSnapshots = initialSnapshotResult?.count ?? 0;
  const pageCount = Math.max(1, Math.ceil(totalSnapshots / pageSize));
  const page = Math.min(query.requestedPage, pageCount);
  const snapshotResult =
    initialSnapshotResult && page !== query.requestedPage
      ? await loadSnapshots(page)
      : initialSnapshotResult;
  const snapshots = snapshotResult?.data ?? [];
  const batches = batchResult.data ?? [];
  const editions = new Map(
    (editionResult.data ?? []).map((edition) => [edition.id, edition.display_name]),
  );
  const requestedId = z.string().uuid().catch("").parse(single(params.snapshot));
  const requestedSnapshot =
    requestedId && !snapshots.some((snapshot) => snapshot.id === requestedId)
      ? await supabase
          .from("standing_snapshots")
          .select(
            "id, competition_edition_id, import_batch_id, contract_version, is_published, is_archived, created_at, updated_at",
          )
          .eq("id", requestedId)
          .maybeSingle()
      : null;
  const selected =
    snapshots.find((snapshot) => snapshot.id === requestedId) ??
    requestedSnapshot?.data ??
    snapshots.find((snapshot) => !snapshot.is_archived && !snapshot.is_published) ??
    snapshots.find((snapshot) => snapshot.is_published) ??
    snapshots[0];

  const [entryResult, crosswalkResult] = selected
    ? await Promise.all([
        supabase
          .from("standing_entries")
          .select(
            "id, snapshot_id, team_season_id, opponent_id, position, played, won, drawn, lost, goals_for, goals_against, points, is_public, is_archived",
          )
          .eq("snapshot_id", selected.id)
          .order("position", { ascending: true }),
        supabase
          .from("standing_participant_crosswalk")
          .select(
            "id, competition_edition_id, source_name, team_season_id, opponent_id, match_method",
          )
          .eq("competition_edition_id", selected.competition_edition_id)
          .order("source_name", { ascending: true }),
      ])
    : [null, null];

  const entries = entryResult?.data ?? [];
  const participants = crosswalkResult?.data ?? [];
  const participantNames = new Map(
    participants.map((participant) => [
      participant.team_season_id ?? participant.opponent_id ?? "",
      participant.source_name,
    ]),
  );
  const batchesById = new Map(batches.map((batch) => [batch.id, batch]));
  const sourceBatch = selected ? batchesById.get(selected.import_batch_id) : undefined;
  const loadFailed = Boolean(
    snapshotResult?.error ||
    batchResult.error ||
    editionResult.error ||
    entryResult?.error ||
    crosswalkResult?.error ||
    requestedSnapshot?.error,
  );
  const hardDeleteAccess = await getAdminCapabilityAccess("hard-delete.execute");

  return (
    <AdminModuleShell
      title="Historické tabulky"
      description="Každá publikovaná tabulka je neměnný snapshot. Úprava se provádí v pracovním klonu a ven se dostane až po výslovném publikování."
      pageAction={
        <details
          aria-labelledby="standing-create-title"
          className={styles.pageHeaderDisclosure}
          open={["invalid", "standing-history-exists"].includes(first(params.error) ?? "")}
        >
          <summary className={styles.primaryButton}>
            <span aria-hidden="true">+</span>
            <span id="standing-create-title">Nový snapshot</span>
          </summary>
          <section
            aria-labelledby="standing-create-form-title"
            className={`${styles.modulePanel} ${styles.pageHeaderFormPanel}`}
          >
            <h2 id="standing-create-form-title">Prázdný pracovní koncept</h2>
            <p>
              Založí se pouze neveřejný koncept s ruční proveniencí pro edici bez aktivní historie
              tabulky. Neobsahuje žádné řádky a nelze jej publikovat, dokud správce nezadá doložené
              údaje. Existující koncept otevřete nebo vytvořte pracovní klon publikovaného
              snapshotu.
            </p>
            <form action={createInitialStandingDraft} className={styles.moduleForm}>
              <div className={styles.field}>
                <label htmlFor="standing-create-edition">Soutěžní edice</label>
                <select
                  defaultValue=""
                  id="standing-create-edition"
                  name="competitionEditionId"
                  required
                >
                  <option value="">Vyberte soutěžní edici</option>
                  {Array.from(editions, ([id, displayName]) => (
                    <option key={id} value={id}>
                      {displayName}
                    </option>
                  ))}
                </select>
              </div>
              <div className={styles.moduleActions}>
                <button
                  className={styles.primaryButton}
                  disabled={editions.size === 0 || loadFailed}
                  type="submit"
                >
                  Založit pracovní snapshot
                </button>
              </div>
            </form>
          </section>
        </details>
      }
    >
      <div className={styles.moduleStack}>
        <AdminFeedback error={first(params.error)} notice={first(params.notice)} />
        {loadFailed ? (
          <p className={styles.moduleError} role="alert">
            Historické tabulky se nepodařilo načíst.
          </p>
        ) : null}

        <section aria-labelledby="snapshot-list-title" className={styles.modulePanel}>
          <h2 id="snapshot-list-title">Historie verzí</h2>
          <form action="/admin/standings" className={styles.listingToolbar} method="get">
            <label className={styles.filterControl}>
              Hledat ve zdrojových souborech
              <input autoComplete="off" maxLength={100} name="q" defaultValue={query.q} />
            </label>
            <label className={styles.filterControl}>
              Stav verze
              <select name="status" defaultValue={query.status}>
                <option value="all">Všechny stavy</option>
                <option value="draft">Pracovní koncepty</option>
                <option value="published">Publikované</option>
                <option value="archived">Archivované</option>
              </select>
            </label>
            <button className={styles.secondaryLink} type="submit">
              Použít filtry
            </button>
            <Link className={styles.secondaryLink} href="/admin/standings">
              Zrušit filtry
            </Link>
          </form>
          {!loadFailed && totalSnapshots === 0 ? (
            <p>
              {hasSnapshotFilters(query)
                ? "Filtrům neodpovídají žádné verze tabulky."
                : "Zatím není vytvořený žádný snapshot."}
            </p>
          ) : null}
          <ul className={styles.moduleList}>
            {snapshots.map((snapshot) => {
              const batch = batchesById.get(snapshot.import_batch_id);
              const status = snapshot.is_archived
                ? "Archivovaný"
                : snapshot.is_published
                  ? "Publikovaný"
                  : "Pracovní";
              return (
                <li
                  className={`${styles.moduleListItem} ${styles.mobileDataCard}`}
                  key={snapshot.id}
                >
                  <h3>
                    {editions.get(snapshot.competition_edition_id) ?? "Soutěžní edice"} · {status}
                  </h3>
                  <p className={styles.moduleMeta}>
                    Vytvořeno {formatInstant(snapshot.created_at)} · verze kontraktu{" "}
                    {snapshot.contract_version}
                    {batch
                      ? ` · zdroj ${batch.source_file_name} · import ${formatInstant(batch.imported_at)}`
                      : " · provenience importu není dostupná"}
                  </p>
                  {batch ? (
                    <p className={styles.moduleMeta}>
                      Zachyceno {batch.source_captured_at_local ?? "datum UNKNOWN"} · pásmo{" "}
                      {batch.source_timezone ?? "UNKNOWN"} · {batch.review_status}· nezávisle
                      ověřeno: {batch.independently_verified ? "ano" : "ne"} · živá synchronizace:{" "}
                      {batch.live_synchronized ? "ano" : "ne"}
                    </p>
                  ) : null}
                  <div className={styles.moduleActions}>
                    <Link
                      className={styles.secondaryLink}
                      href={snapshotHref(query, page, snapshot.id)}
                    >
                      Otevřít
                    </Link>
                    {!snapshot.is_archived ? (
                      <form action={createStandingDraft} className={styles.inlineForm}>
                        <input name="sourceSnapshotId" type="hidden" value={snapshot.id} />
                        <button className={styles.secondaryLink} type="submit">
                          Vytvořit pracovní klon
                        </button>
                      </form>
                    ) : null}
                    {!snapshot.is_published && !snapshot.is_archived ? (
                      <form action={archiveStandingSnapshot} className={styles.inlineForm}>
                        <input name="snapshotId" type="hidden" value={snapshot.id} />
                        <button className={styles.dangerButton} type="submit">
                          Archivovat
                        </button>
                      </form>
                    ) : null}
                  </div>
                </li>
              );
            })}
          </ul>
          {!loadFailed && totalSnapshots > 0 ? (
            <nav aria-label="Stránkování verzí tabulek" className={styles.pagination}>
              {page > 1 ? (
                <Link href={snapshotPageHref(query, page - 1)}>Předchozí</Link>
              ) : (
                <span aria-disabled="true">Předchozí</span>
              )}
              <span className={styles.activePage} aria-current="page">
                Strana {page} z {pageCount} · {totalSnapshots} verzí
              </span>
              {page < pageCount ? (
                <Link href={snapshotPageHref(query, page + 1)}>Další</Link>
              ) : (
                <span aria-disabled="true">Další</span>
              )}
            </nav>
          ) : null}
        </section>

        {selected ? (
          <section aria-labelledby="snapshot-entries-title" className={styles.modulePanel}>
            <h2 id="snapshot-entries-title">
              {editions.get(selected.competition_edition_id) ?? "Soutěžní edice"} ·{" "}
              {selected.is_published
                ? "publikovaná verze"
                : selected.is_archived
                  ? "archivovaná verze"
                  : "pracovní verze"}
            </h2>
            {sourceBatch ? (
              <p className={styles.moduleMeta}>
                Zdrojový soubor: {sourceBatch.source_file_name} · SHA-256:{" "}
                {sourceBatch.source_sha256 ?? "UNKNOWN"}· zachycení{" "}
                {sourceBatch.source_captured_at_local ?? "UNKNOWN"}{" "}
                {sourceBatch.source_timezone ?? "bez doloženého pásma"}
              </p>
            ) : null}
            {!selected.is_published && !selected.is_archived ? (
              <>
                <div
                  aria-label="Posuvná tabulka pracovního snapshotu"
                  className={styles.tableScroller}
                  tabIndex={0}
                >
                  <table className={styles.dataTable}>
                    <thead>
                      <tr>
                        <th>Tým</th>
                        <th>Poz.</th>
                        <th>Z</th>
                        <th>V</th>
                        <th>R</th>
                        <th>P</th>
                        <th>Skóre</th>
                        <th>Body</th>
                        <th>Akce</th>
                      </tr>
                    </thead>
                    <tbody>
                      {entries.map((entry) => {
                        const name =
                          participantNames.get(entry.team_season_id ?? entry.opponent_id ?? "") ??
                          "Nejednoznačný účastník";
                        return (
                          <tr key={entry.id}>
                            <td>{name}</td>
                            <td colSpan={8}>
                              {entry.is_archived ? (
                                <div className={styles.moduleStack}>
                                  <p className={styles.moduleNotice}>Řádek je archivovaný.</p>
                                  <form action={restoreStandingEntry} className={styles.inlineForm}>
                                    <input name="snapshotId" type="hidden" value={selected.id} />
                                    <input name="entryId" type="hidden" value={entry.id} />
                                    <button className={styles.secondaryLink} type="submit">
                                      Obnovit řádek
                                    </button>
                                  </form>
                                  {hardDeleteAccess.status === "allowed" ? (
                                    <form
                                      action={hardDeleteArchivedStandingEntry}
                                      className={styles.moduleForm}
                                    >
                                      <input name="snapshotId" type="hidden" value={selected.id} />
                                      <input name="entryId" type="hidden" value={entry.id} />
                                      <label className={styles.field}>
                                        Pro trvalé smazání napište SMAZAT NAVŽDY
                                        <input autoComplete="off" name="confirmation" required />
                                      </label>
                                      <button className={styles.dangerButton} type="submit">
                                        Smazat trvale
                                      </button>
                                    </form>
                                  ) : null}
                                </div>
                              ) : (
                                <>
                                  <form action={updateStandingEntry} className={styles.moduleForm}>
                                    <input name="snapshotId" type="hidden" value={selected.id} />
                                    <input name="entryId" type="hidden" value={entry.id} />
                                    <div className={styles.moduleGrid}>
                                      {(
                                        [
                                          "position",
                                          "played",
                                          "won",
                                          "drawn",
                                          "lost",
                                          "goalsFor",
                                          "goalsAgainst",
                                          "points",
                                        ] as const
                                      ).map((field) => {
                                        const value =
                                          field === "goalsFor"
                                            ? entry.goals_for
                                            : field === "goalsAgainst"
                                              ? entry.goals_against
                                              : entry[field];
                                        const label = {
                                          position: "Pozice",
                                          played: "Zápasy",
                                          won: "Výhry",
                                          drawn: "Remízy",
                                          lost: "Prohry",
                                          goalsFor: "Góly +",
                                          goalsAgainst: "Góly −",
                                          points: "Body",
                                        }[field];
                                        return (
                                          <div className={styles.field} key={field}>
                                            <label htmlFor={`standing-${entry.id}-${field}`}>
                                              {label}
                                            </label>
                                            <input
                                              defaultValue={value}
                                              id={`standing-${entry.id}-${field}`}
                                              max={32767}
                                              min={field === "position" ? 1 : 0}
                                              name={field}
                                              required
                                              type="number"
                                            />
                                          </div>
                                        );
                                      })}
                                    </div>
                                    <EvidenceReferenceField id={`standing-${entry.id}-source`} />
                                    <div className={styles.moduleActions}>
                                      <button className={styles.primaryButton} type="submit">
                                        Uložit řádek
                                      </button>
                                    </div>
                                  </form>
                                  <form action={archiveStandingEntry} className={styles.inlineForm}>
                                    <input name="snapshotId" type="hidden" value={selected.id} />
                                    <input name="entryId" type="hidden" value={entry.id} />
                                    <button className={styles.secondaryLink} type="submit">
                                      Archivovat řádek
                                    </button>
                                  </form>
                                </>
                              )}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
                <section aria-labelledby="standing-add-title" className={styles.modulePanel}>
                  <h3 id="standing-add-title">Přidat tým</h3>
                  <form action={addStandingEntry} className={styles.moduleForm}>
                    <input name="snapshotId" type="hidden" value={selected.id} />
                    <div className={styles.moduleGrid}>
                      <div className={styles.field}>
                        <label htmlFor="standing-participant">Účastník z crosswalku</label>
                        <select id="standing-participant" name="participantId" required>
                          {participants
                            .filter(
                              (participant) =>
                                participant.match_method !== "ambiguous" &&
                                participant.match_method !== "unresolved",
                            )
                            .map((participant) => (
                              <option key={participant.id} value={participant.id}>
                                {participant.source_name}
                              </option>
                            ))}
                        </select>
                      </div>
                      {(
                        [
                          "position",
                          "played",
                          "won",
                          "drawn",
                          "lost",
                          "goalsFor",
                          "goalsAgainst",
                          "points",
                        ] as const
                      ).map((field, index) => {
                        const label = {
                          position: "Pozice",
                          played: "Zápasy",
                          won: "Výhry",
                          drawn: "Remízy",
                          lost: "Prohry",
                          goalsFor: "Góly +",
                          goalsAgainst: "Góly −",
                          points: "Body",
                        }[field];
                        return (
                          <div className={styles.field} key={field}>
                            <label htmlFor={`standing-new-${field}`}>{label}</label>
                            <input
                              defaultValue={index === 0 ? entries.length + 1 : 0}
                              id={`standing-new-${field}`}
                              max={32767}
                              min={index === 0 ? 1 : 0}
                              name={field}
                              required
                              type="number"
                            />
                          </div>
                        );
                      })}
                      <EvidenceReferenceField id="standing-new-source" />
                    </div>
                    <div className={styles.moduleActions}>
                      <button
                        className={styles.primaryButton}
                        disabled={!participants.length}
                        type="submit"
                      >
                        Přidat řádek
                      </button>
                    </div>
                  </form>
                  <form action={publishStandingDraft} className={styles.inlineForm}>
                    <input name="snapshotId" type="hidden" value={selected.id} />
                    <button className={styles.primaryButton} type="submit">
                      Publikovat snapshot
                    </button>
                  </form>
                </section>
              </>
            ) : (
              <div
                aria-label="Posuvná tabulka publikovaného snapshotu"
                className={styles.tableScroller}
                tabIndex={0}
              >
                <table className={styles.dataTable}>
                  <thead>
                    <tr>
                      <th>Poz.</th>
                      <th>Tým</th>
                      <th>Z</th>
                      <th>V</th>
                      <th>R</th>
                      <th>P</th>
                      <th>Skóre</th>
                      <th>Body</th>
                    </tr>
                  </thead>
                  <tbody>
                    {entries.map((entry) => (
                      <tr key={entry.id}>
                        <td>{entry.position}</td>
                        <td>
                          {participantNames.get(entry.team_season_id ?? entry.opponent_id ?? "") ??
                            "Nejednoznačný účastník"}
                        </td>
                        <td>{entry.played}</td>
                        <td>{entry.won}</td>
                        <td>{entry.drawn}</td>
                        <td>{entry.lost}</td>
                        <td>
                          {entry.goals_for}:{entry.goals_against}
                        </td>
                        <td>{entry.points}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        ) : null}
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

function hasSnapshotFilters(query: { q: string; status: z.infer<typeof snapshotStatusFilter> }) {
  return Boolean(query.q) || query.status !== "all";
}

function snapshotPageHref(
  query: { q: string; status: z.infer<typeof snapshotStatusFilter> },
  page: number,
) {
  const params = new URLSearchParams();
  if (query.q) params.set("q", query.q);
  if (query.status !== "all") params.set("status", query.status);
  params.set("page", String(page));
  return `/admin/standings?${params.toString()}`;
}

function snapshotHref(
  query: { q: string; status: z.infer<typeof snapshotStatusFilter> },
  page: number,
  snapshotId: string,
) {
  const params = new URLSearchParams(snapshotPageHref(query, page).split("?")[1]);
  params.set("snapshot", snapshotId);
  return `/admin/standings?${params.toString()}`;
}

function formatInstant(value: string) {
  return new Intl.DateTimeFormat("cs-CZ", {
    dateStyle: "medium",
    timeStyle: "short",
    timeZone: "Europe/Prague",
  }).format(new Date(value));
}
