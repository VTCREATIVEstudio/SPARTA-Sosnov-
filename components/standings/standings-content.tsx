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

function EditionSwitcher({
  editions,
  selectedSlug,
}: Readonly<{
  editions: readonly Readonly<{ displayName: string; slug: string }>[];
  selectedSlug?: string;
}>) {
  const choices = editions.filter((edition) => edition.slug !== selectedSlug);
  if (choices.length === 0) return null;

  return (
    <nav aria-label="Další aktuální soutěže" className={styles.editionLinks}>
      {choices.map((edition) => (
        <Link href={"/tabulka?soutez=" + encodeURIComponent(edition.slug)} key={edition.slug}>
          {edition.displayName}
        </Link>
      ))}
    </nav>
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
      ) : state.status === "invalid-filter" ? (
        <section className={styles.standings}>
          <EditionSwitcher editions={state.editions} />
          <ErrorState
            title="Zvolená soutěž není dostupná"
            message="Odkaz neoznačuje dostupnou soutěž. Vyberte soutěž z nabídky."
          />
        </section>
      ) : state.status === "empty" ? (
        state.selectedCompetitionName ? (
          <section className={styles.standings}>
            <div className={styles.tableHeading}>
              <h2>{state.selectedCompetitionName}</h2>
              <EditionSwitcher
                editions={state.editions}
                selectedSlug={state.selectedCompetitionSlug}
              />
            </div>
            <EmptyState
              title="Tabulka zatím není zveřejněna"
              message="Pro tuto soutěž zatím nejsou dostupné veřejné ověřené řádky tabulky."
            />
          </section>
        ) : (
          <EmptyState
            title="Tabulka zatím není zveřejněna"
            message="Pro aktuální soutěžní sezonu zatím nejsou dostupné veřejné ověřené řádky tabulky."
          />
        )
      ) : (
        <section aria-labelledby="standings-title" className={styles.standings}>
          <div className={styles.tableHeading}>
            <div>
              <h2 id="standings-title">{state.data.competitionName}</h2>
              <p>Sezona {state.data.seasonName}</p>
            </div>
            <EditionSwitcher
              editions={state.data.editions}
              selectedSlug={state.data.competitionSlug}
            />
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
                    <td>{entry.position}</td>
                    <th scope="row">
                      <span className={styles.teamName}>{entry.displayName}</span>
                      {entry.isClubTeam ? <span className={styles.clubBadge}>SPARTA</span> : null}
                    </th>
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
