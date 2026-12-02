import { AdminFeedback } from "@/components/admin/admin-feedback";
import { AdminModuleShell } from "@/components/admin/admin-module-shell";
import { EvidenceReferenceField } from "@/components/admin/evidence-reference-field";
import { requireAdminCapability } from "@/features/admin/require-capability";
import { createSupabaseServerClient } from "@/lib/supabase/server";

import {
  addStandingEntry,
  archiveStandingSnapshot,
  createStandingDraft,
  deleteStandingEntry,
  publishStandingDraft,
  updateStandingEntry,
} from "../module-actions";
import styles from "../admin.module.css";

export const dynamic = "force-dynamic";

type SearchParams = Promise<Readonly<Record<string, string | string[] | undefined>>>;

export default async function AdminStandingsPage({
  searchParams,
}: Readonly<{ searchParams: SearchParams }>) {
  await requireAdminCapability("sports.manage");
  const params = await searchParams;
  const supabase = await createSupabaseServerClient();
  const [snapshotResult, batchResult, editionResult] = await Promise.all([
    supabase
      .from("standing_snapshots")
      .select(
        "id, competition_edition_id, import_batch_id, contract_version, is_published, is_archived, created_at, updated_at",
      )
      .order("created_at", { ascending: false }),
    supabase
      .from("data_import_batches")
      .select(
        "id, source_file_name, source_sha256, source_captured_at_local, source_timezone, provenance, review_status, independently_verified, live_synchronized, imported_at",
      )
      .order("imported_at", { ascending: false }),
    supabase.from("competition_editions").select("id, display_name"),
  ]);
  const snapshots = snapshotResult.data ?? [];
  const batches = batchResult.data ?? [];
  const editions = new Map(
    (editionResult.data ?? []).map((edition) => [edition.id, edition.display_name]),
  );
  const requestedId = first(params.snapshot);
  const selected =
    snapshots.find((snapshot) => snapshot.id === requestedId) ??
    snapshots.find((snapshot) => !snapshot.is_archived && !snapshot.is_published) ??
    snapshots.find((snapshot) => snapshot.is_published) ??
    snapshots[0];

  const [entryResult, crosswalkResult] = selected
    ? await Promise.all([
        supabase
          .from("standing_entries")
          .select(
            "id, snapshot_id, team_season_id, opponent_id, position, played, won, drawn, lost, goals_for, goals_against, points, is_public",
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
    snapshotResult.error ||
    batchResult.error ||
    editionResult.error ||
    entryResult?.error ||
    crosswalkResult?.error,
  );

  return (
    <AdminModuleShell
      title="Historické tabulky"
      description="Každá publikovaná tabulka je neměnný snapshot. Úprava se provádí v pracovním klonu a ven se dostane až po výslovném publikování."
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
          {!loadFailed && snapshots.length === 0 ? (
            <p>Zatím není vytvořený žádný snapshot.</p>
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
                <li className={styles.moduleListItem} key={snapshot.id}>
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
                    <a
                      className={styles.secondaryLink}
                      href={`/admin/standings?snapshot=${snapshot.id}`}
                    >
                      Otevřít
                    </a>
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
                                  <EvidenceReferenceField id={`standing-source-${entry.id}`} />
                                </div>
                                <div className={styles.moduleActions}>
                                  <button className={styles.primaryButton} type="submit">
                                    Uložit řádek
                                  </button>
                                </div>
                              </form>
                              <form action={deleteStandingEntry} className={styles.moduleForm}>
                                <input name="snapshotId" type="hidden" value={selected.id} />
                                <input name="entryId" type="hidden" value={entry.id} />
                                <EvidenceReferenceField id={`standing-delete-source-${entry.id}`} />
                                <button className={styles.dangerButton} type="submit">
                                  Odebrat řádek
                                </button>
                              </form>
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

function formatInstant(value: string) {
  return new Intl.DateTimeFormat("cs-CZ", {
    dateStyle: "medium",
    timeStyle: "short",
    timeZone: "Europe/Prague",
  }).format(new Date(value));
}
