import Link from "next/link";

import { Breadcrumbs } from "@/components/layout/breadcrumbs";
import { EmptyState, ErrorState, LoadingState } from "@/components/ui/feedback";
import { Container, Section, Stack } from "@/components/ui/layout-primitives";
import type { PublicStandingsState } from "@/features/standings/standings-data";

import styles from "./standings-content.module.css";

function PageFrame({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <Section className={styles.page}>
      <Container>
        <Stack gap="8">
          <Breadcrumbs items={[{ href: "/", label: "Domů" }, { label: "Tabulka" }]} />
          {children}
        </Stack>
      </Container>
    </Section>
  );
}

export function StandingsLoading() {
  return (
    <PageFrame>
      <LoadingState title="Načítání tabulky" message="Načítáme aktuální ověřená data." />
    </PageFrame>
  );
}

export function StandingsContent({ state }: Readonly<{ state: PublicStandingsState }>) {
  return (
    <PageFrame>
      <header className={styles.heading}>
        <p className={styles.eyebrow}>SPARTA Sosnová</p>
        <h1>Tabulka</h1>
        <p className={styles.lead}>Oficiální soutěžní pořadí podle zveřejněných dat.</p>
      </header>
      {state.status === "error" ? (
        <ErrorState
          title="Tabulka je dočasně nedostupná"
          message="Ověřená data se nyní nepodařilo načíst. Zkuste stránku načíst později."
        />
      ) : state.status === "empty" ? (
        <EmptyState
          title="Tabulka zatím není zveřejněna"
          message="Pro aktuální soutěžní sezonu zatím nejsou dostupné veřejné ověřené řádky tabulky."
        />
      ) : (
        <section aria-labelledby="standings-title" className={styles.standings}>
          <div className={styles.tableHeading}>
            <div>
              <h2 id="standings-title">{state.data.competitionName}</h2>
              <p>Sezona {state.data.seasonName}</p>
            </div>
            {state.data.editions.length > 1 ? (
              <nav aria-label="Další aktuální soutěže" className={styles.editionLinks}>
                {state.data.editions
                  .filter((edition) => edition.slug !== state.data.competitionSlug)
                  .map((edition) => (
                    <Link
                      href={`/tabulka?soutez=${encodeURIComponent(edition.slug)}`}
                      key={edition.slug}
                    >
                      {edition.displayName}
                    </Link>
                  ))}
              </nav>
            ) : null}
          </div>
          <div
            aria-label={`Tabulka soutěže ${state.data.competitionName}`}
            className={styles.tableScroll}
            role="region"
            tabIndex={0}
          >
            <table>
              <caption>
                {state.data.competitionName}, sezona {state.data.seasonName}
              </caption>
              <thead>
                <tr>
                  <th scope="col">#</th>
                  <th scope="col">Tým</th>
                  <th scope="col">Zápasy</th>
                  <th scope="col">Výhry</th>
                  <th scope="col">Remízy</th>
                  <th scope="col">Prohry</th>
                  <th scope="col">Skóre</th>
                  <th scope="col">Rozdíl skóre</th>
                  <th scope="col">Body</th>
                </tr>
              </thead>
              <tbody>
                {state.data.standings.map((entry) => (
                  <tr
                    className={entry.isClubTeam ? styles.clubRow : undefined}
                    key={entry.position}
                  >
                    <th scope="row">{entry.position}</th>
                    <td>
                      <span className={styles.teamName}>{entry.displayName}</span>
                      {entry.isClubTeam ? <span className={styles.clubBadge}>SPARTA</span> : null}
                    </td>
                    <td>{entry.played}</td>
                    <td>{entry.won}</td>
                    <td>{entry.drawn}</td>
                    <td>{entry.lost}</td>
                    <td>
                      {entry.goalsFor}:{entry.goalsAgainst}
                    </td>
                    <td>
                      {entry.goalDifference > 0 ? `+${entry.goalDifference}` : entry.goalDifference}
                    </td>
                    <td className={styles.points}>{entry.points}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className={styles.scrollHint}>Na menší obrazovce lze tabulku posouvat vodorovně.</p>
        </section>
      )}
    </PageFrame>
  );
}
