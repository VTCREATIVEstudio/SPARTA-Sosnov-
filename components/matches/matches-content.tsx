import Link from "next/link";
import type { ReactNode } from "react";

import { Breadcrumbs } from "@/components/layout/breadcrumbs";
import { EmptyState, ErrorState, LoadingState } from "@/components/ui/feedback";
import { Container, Section, Stack } from "@/components/ui/layout-primitives";
import { Pagination } from "@/components/ui/pagination";
import type { PublicMatchPresentationDto } from "@/features/matches/match-public-presentation";
import type {
  PublicMatchArchiveState,
  PublicMatchDetailState,
  PublicMatchOverview,
  PublicMatchSection,
} from "@/features/matches/matches-data";

import styles from "./matches-content.module.css";

const dateTimeFormatter = new Intl.DateTimeFormat("cs-CZ", {
  dateStyle: "long",
  timeStyle: "short",
  timeZone: "Europe/Prague",
});

const statusLabels = {
  abandoned: "Nedokončeno",
  cancelled: "Zrušeno",
  played: "Odehráno",
  postponed: "Odloženo",
  scheduled: "Naplánováno",
} as const;

export function MatchesPageFrame({
  breadcrumbs = [{ href: "/", label: "Domů" }, { label: "Zápasy" }],
  children,
}: {
  breadcrumbs?: readonly { href?: string; label: string }[];
  children: ReactNode;
}) {
  return (
    <Section className={styles.page}>
      <Container>
        <Stack gap="8">
          <Breadcrumbs items={breadcrumbs} />
          {children}
        </Stack>
      </Container>
    </Section>
  );
}

function MatchCard({ match }: { match: PublicMatchPresentationDto }) {
  const matchName = `${match.home.name} – ${match.away.name}`;

  return (
    <article className={styles.matchCard}>
      <div className={styles.sides}>
        <p data-club={match.home.isClub || undefined}>{match.home.name}</p>
        {match.score ? (
          <p aria-label={`Skóre ${match.score.home}:${match.score.away}`} className={styles.score}>
            {match.score.home}:{match.score.away}
          </p>
        ) : (
          <span aria-hidden="true" className={styles.separator}>
            –
          </span>
        )}
        <p data-club={match.away.isClub || undefined}>{match.away.name}</p>
      </div>

      <dl className={styles.matchDetails}>
        <div>
          <dt>Termín</dt>
          <dd>
            <time dateTime={match.kickoffAt}>
              {dateTimeFormatter.format(new Date(match.kickoffAt))}
            </time>
          </dd>
        </div>
        <div>
          <dt>Soutěž</dt>
          <dd>{match.competition}</dd>
        </div>
        {match.season ? (
          <div>
            <dt>Sezona</dt>
            <dd>{match.season.name}</dd>
          </div>
        ) : null}
        <div>
          <dt>Stav</dt>
          <dd>{statusLabels[match.status]}</dd>
        </div>
        {match.venue ? (
          <div>
            <dt>Místo</dt>
            <dd>{[match.venue.name, match.venue.city].filter(Boolean).join(", ")}</dd>
          </div>
        ) : null}
      </dl>

      <Link
        className={styles.detailLink}
        href={`/zapasy/${encodeURIComponent(match.slug)}`}
        prefetch={false}
      >
        Detail zápasu {matchName}
      </Link>
    </article>
  );
}

function RecentResultsSection({
  section,
}: {
  section: PublicMatchSection<readonly PublicMatchPresentationDto[]>;
}) {
  return (
    <section aria-labelledby="recent-results-heading" className={styles.matchSection}>
      <h2 id="recent-results-heading">Poslední výsledky</h2>
      {section.status === "error" ? (
        <ErrorState
          title="Zápasová data jsou dočasně nedostupná"
          message="Zkuste stránku načíst později."
        />
      ) : section.data.length > 0 ? (
        <ul className={styles.archiveList}>
          {section.data.map((match) => (
            <li key={match.slug}>
              <MatchCard match={match} />
            </li>
          ))}
        </ul>
      ) : (
        <EmptyState
          title="Výsledek není k dispozici"
          message="Ověřené výsledky posledních zápasů zatím nejsou dostupné."
        />
      )}
    </section>
  );
}

export function MatchesContent({ state }: { state: PublicMatchOverview }) {
  return (
    <MatchesPageFrame>
      <header className={styles.heading}>
        <p className={styles.eyebrow}>SPARTA Sosnová</p>
        <h1>Zápasy</h1>
        <p className={styles.lead}>Nadcházející program a poslední ověřené výsledky klubu.</p>
      </header>
      <div className={styles.matchGrid}>
        <section aria-labelledby="upcoming-matches-heading" className={styles.matchSection}>
          <h2 id="upcoming-matches-heading">Nadcházející zápasy</h2>
          {state.upcomingMatches.status === "error" ? (
            <ErrorState
              title="Zápasová data jsou dočasně nedostupná"
              message="Zkuste stránku načíst později."
            />
          ) : state.upcomingMatches.data.length > 0 ? (
            <ul className={styles.archiveList}>
              {state.upcomingMatches.data.map((match) => (
                <li key={match.slug}>
                  <MatchCard match={match} />
                </li>
              ))}
            </ul>
          ) : (
            <EmptyState
              title="Další termín není zveřejněn"
              message="Ověřené nadcházející zápasy zde zveřejníme, jakmile budou k dispozici."
            />
          )}
        </section>
        <RecentResultsSection section={state.recentResults} />
      </div>
      <Link className={styles.detailLink} href="/zapasy/archiv">
        Archiv zápasů
      </Link>
    </MatchesPageFrame>
  );
}

export function MatchesLoading() {
  return (
    <MatchesPageFrame>
      <header className={styles.heading}>
        <p className={styles.eyebrow}>SPARTA Sosnová</p>
        <h1>Zápasy</h1>
      </header>
      <div className={styles.matchGrid}>
        <LoadingState title="Načítání nejbližšího zápasu" message="Načítáme ověřená data." />
        <LoadingState title="Načítání výsledku" message="Načítáme ověřená data." />
      </div>
    </MatchesPageFrame>
  );
}

export function MatchDetailContent({
  state,
}: {
  state: Exclude<PublicMatchDetailState, { status: "not-found" }>;
}) {
  if (state.status === "error") {
    return (
      <MatchesPageFrame
        breadcrumbs={[
          { href: "/", label: "Domů" },
          { href: "/zapasy", label: "Zápasy" },
          { label: "Detail zápasu" },
        ]}
      >
        <header className={styles.heading}>
          <p className={styles.eyebrow}>SPARTA Sosnová</p>
          <h1>Zápas je dočasně nedostupný</h1>
        </header>
        <ErrorState
          title="Data zápasu nelze načíst"
          message="Zkuste stránku načíst později."
          action={
            <Link className={styles.detailLink} href="/zapasy">
              Zpět na zápasy
            </Link>
          }
        />
      </MatchesPageFrame>
    );
  }

  const { data: match } = state;
  const matchName = `${match.home.name} – ${match.away.name}`;

  return (
    <MatchesPageFrame
      breadcrumbs={[
        { href: "/", label: "Domů" },
        { href: "/zapasy", label: "Zápasy" },
        { label: matchName },
      ]}
    >
      <header className={styles.heading}>
        <p className={styles.eyebrow}>Detail zápasu</p>
        <h1>{matchName}</h1>
      </header>

      <article className={styles.detailCard}>
        <div aria-label="Účastníci zápasu" className={styles.sides} role="group">
          <p data-club={match.home.isClub || undefined}>{match.home.name}</p>
          {match.score ? (
            <p
              aria-label={`Skóre ${match.score.home}:${match.score.away}`}
              className={styles.score}
            >
              {match.score.home}:{match.score.away}
            </p>
          ) : (
            <span aria-hidden="true" className={styles.separator}>
              –
            </span>
          )}
          <p data-club={match.away.isClub || undefined}>{match.away.name}</p>
        </div>

        <dl className={styles.matchDetails}>
          <div>
            <dt>Datum a čas</dt>
            <dd>
              <time dateTime={match.kickoffAt}>
                {dateTimeFormatter.format(new Date(match.kickoffAt))}
              </time>
            </dd>
          </div>
          <div>
            <dt>Stav</dt>
            <dd>{statusLabels[match.status]}</dd>
          </div>
          <div>
            <dt>Soutěž</dt>
            <dd>{match.competition}</dd>
          </div>
          {match.season ? (
            <div>
              <dt>Sezona</dt>
              <dd>{match.season.name}</dd>
            </div>
          ) : null}
          {match.halftimeScore ? (
            <div>
              <dt>Poločas</dt>
              <dd>
                {match.halftimeScore.home}:{match.halftimeScore.away}
              </dd>
            </div>
          ) : null}
          {match.venue ? (
            <div>
              <dt>Místo</dt>
              <dd>{[match.venue.name, match.venue.city].filter(Boolean).join(", ")}</dd>
            </div>
          ) : null}
          {match.publicNote ? (
            <div>
              <dt>Informace</dt>
              <dd>{match.publicNote}</dd>
            </div>
          ) : null}
          <div>
            <dt>Tým</dt>
            <dd>
              {match.team.isPubliclyLinkable ? (
                <Link
                  className={styles.detailLink}
                  href={`/tymy/${encodeURIComponent(match.team.slug)}`}
                >
                  {match.team.name}
                </Link>
              ) : (
                match.team.name
              )}
            </dd>
          </div>
        </dl>
      </article>

      <Link className={styles.detailLink} href="/zapasy">
        Zpět na zápasy
      </Link>
    </MatchesPageFrame>
  );
}

function BackToMatchesLink() {
  return (
    <Link className={styles.detailLink} href="/zapasy">
      Zpět na zápasy
    </Link>
  );
}

export function MatchesArchiveContent({ state }: { state: PublicMatchArchiveState }) {
  return (
    <MatchesPageFrame
      breadcrumbs={[
        { href: "/", label: "Domů" },
        { href: "/zapasy", label: "Zápasy" },
        { label: "Archiv" },
      ]}
    >
      <header className={styles.heading}>
        <p className={styles.eyebrow}>SPARTA Sosnová</p>
        <h1>Archiv zápasů</h1>
        <p className={styles.lead}>Historické veřejné zápasy klubu.</p>
      </header>

      {state.status === "ready" ? (
        <>
          <ul className={styles.archiveList}>
            {state.data.items.map((match) => (
              <li key={match.slug}>
                <MatchCard match={match} />
              </li>
            ))}
          </ul>
          <Pagination
            currentPage={state.data.page}
            getHref={(page) => (page === 1 ? "/zapasy/archiv" : `/zapasy/archiv?page=${page}`)}
            label="Stránkování archivu zápasů"
            totalPages={state.data.totalPages}
          />
        </>
      ) : state.status === "empty" ? (
        <EmptyState
          title="Archiv zatím neobsahuje zápasy"
          message="Veřejné historické zápasy se zde zobrazí po jejich ověření a zveřejnění."
        />
      ) : state.status === "out-of-range" ? (
        <EmptyState
          title="Tato strana archivu není dostupná"
          message={
            state.totalPages > 0
              ? `Archiv má ${state.totalPages} stran. Vyberte dostupnou stranu.`
              : "Archiv zatím neobsahuje žádné veřejné zápasy."
          }
        />
      ) : state.status === "invalid-page" ? (
        <ErrorState
          title="Číslo strany není platné"
          message="Otevřete archiv znovu od první strany."
          action={
            <Link className={styles.detailLink} href="/zapasy/archiv">
              Archiv zápasů
            </Link>
          }
        />
      ) : (
        <ErrorState title="Archiv je dočasně nedostupný" message="Zkuste stránku načíst později." />
      )}

      <BackToMatchesLink />
    </MatchesPageFrame>
  );
}
