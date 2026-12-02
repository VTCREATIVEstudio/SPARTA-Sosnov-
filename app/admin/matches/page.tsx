import { AdminFeedback } from "@/components/admin/admin-feedback";
import { AdminModuleShell } from "@/components/admin/admin-module-shell";
import { EvidenceReferenceField } from "@/components/admin/evidence-reference-field";
import { requireAdminCapability } from "@/features/admin/require-capability";
import { createSupabaseServerClient } from "@/lib/supabase/server";

import { createMatch, updateMatch } from "../module-actions";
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

export default async function AdminMatchesPage({
  searchParams,
}: Readonly<{ searchParams: SearchParams }>) {
  await requireAdminCapability("sports.manage");
  const params = await searchParams;
  const supabase = await createSupabaseServerClient();
  const [matchResult, opponentResult] = await Promise.all([
    supabase
      .from("matches")
      .select(
        "id, slug, kickoff_at, club_side, status, home_score, away_score, public_note, is_public, opponent_name_snapshot, import_batch_id",
      )
      .order("kickoff_at", { ascending: false })
      .limit(100),
    supabase
      .from("opponents")
      .select("id, name")
      .eq("status", "active")
      .order("name", { ascending: true }),
  ]);
  const matches = matchResult.data ?? [];
  const opponents = opponentResult.data ?? [];
  const loadFailed = Boolean(matchResult.error || opponentResult.error);

  return (
    <AdminModuleShell
      title="Zápasy a výsledky"
      description="Upravujte rozpis, výsledky a veřejnou viditelnost. Zadávaný čas je místní čas v pásmu Europe/Prague."
    >
      <div className={styles.moduleStack}>
        <AdminFeedback error={first(params.error)} notice={first(params.notice)} />
        {loadFailed ? (
          <p className={styles.moduleError} role="alert">
            Zápasy se nepodařilo načíst.
          </p>
        ) : null}

        <section aria-labelledby="match-create-title" className={styles.modulePanel}>
          <h2 id="match-create-title">Přidat zápas A-týmu</h2>
          <p>
            Zápas se propojí s jedinou aktivní soutěžní edicí A-týmu v sezoně 2026/27. Interní slug
            slouží jako stabilní identita; externí ID se nevytváří.
          </p>
          <form action={createMatch} className={styles.moduleForm}>
            <div className={styles.moduleGrid}>
              <div className={styles.field}>
                <label htmlFor="match-create-slug">Interní slug</label>
                <input
                  id="match-create-slug"
                  maxLength={100}
                  name="slug"
                  pattern="[a-z0-9]+(?:-[a-z0-9]+)*"
                  required
                />
              </div>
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
                <label htmlFor="match-create-time">Výkop · místní čas</label>
                <input id="match-create-time" name="kickoffLocal" required type="datetime-local" />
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
              <button className={styles.primaryButton} disabled={!opponents.length} type="submit">
                Vytvořit zápas
              </button>
            </div>
          </form>
        </section>

        <section aria-labelledby="match-list-title" className={styles.modulePanel}>
          <h2 id="match-list-title">Rozpis a výsledky</h2>
          <p>Skóre se zadává v pořadí domácí–hosté. Skrytí zápasu zachová historii v databázi.</p>
          {!loadFailed && matches.length === 0 ? (
            <p>V databázi zatím nejsou žádné zápasy.</p>
          ) : null}
          <div className={styles.moduleStack}>
            {matches.map((match) => (
              <form action={updateMatch} className={styles.moduleForm} key={match.id}>
                <input name="id" type="hidden" value={match.id} />
                <input name="slug" type="hidden" value={match.slug} />
                <div>
                  <h3>
                    {match.club_side === "home" ? "Sparta Sosnová" : match.opponent_name_snapshot} –{" "}
                    {match.club_side === "home" ? match.opponent_name_snapshot : "Sparta Sosnová"}
                  </h3>
                  <p className={styles.moduleMeta}>
                    {match.slug} · import {match.import_batch_id ?? "bez importní dávky"}
                  </p>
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
                      <option value="no">Archivovat</option>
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
                </div>
              </form>
            ))}
          </div>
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

function first(value?: string | string[]) {
  return Array.isArray(value) ? value[0] : value;
}
