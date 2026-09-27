import Link from "next/link";
import type { ReactNode } from "react";

import { Breadcrumbs } from "@/components/layout/breadcrumbs";
import { EmptyState, ErrorState, LoadingState } from "@/components/ui/feedback";
import { Container, Section, Stack } from "@/components/ui/layout-primitives";
import type { PublicMatchPresentationDto } from "@/features/matches/match-public-presentation";
import type { PublicMatchOverview, PublicMatchSection } from "@/features/matches/matches-data";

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

export function MatchesPageFrame({ children }: { children: ReactNode }) {
  return (
    <Section className={styles.page}>
      <Container>
        <Stack gap="8">
          <Breadcrumbs items={[{ href: "/", label: "Domů" }, { label: "Zápasy" }]} />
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

function MatchSection({
  heading,
  section,
  type,
}: {
  heading: string;
  section: PublicMatchSection<PublicMatchPresentationDto | null>;
  type: "latest-result" | "next-match";
}) {
  return (
    <section aria-labelledby={`${type}-heading`} className={styles.matchSection}>
      <h2 id={`${type}-heading`}>{heading}</h2>
      {section.status === "error" ? (
        <ErrorState
          title="Zápasová data jsou dočasně nedostupná"
          message="Zkuste stránku načíst později."
        />
      ) : section.data ? (
        <MatchCard match={section.data} />
      ) : (
        <EmptyState
          title={
            type === "next-match" ? "Další termín není zveřejněn" : "Výsledek není k dispozici"
          }
          message={
            type === "next-match"
              ? "Ověřený termín dalšího zápasu zde zveřejníme, jakmile bude k dispozici."
              : "Ověřený výsledek posledního zápasu zatím není dostupný."
          }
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
        <p className={styles.lead}>Nejbližší ověřený zápas a poslední výsledek klubu.</p>
      </header>
      <div className={styles.matchGrid}>
        <MatchSection heading="Nejbližší zápas" section={state.nextMatch} type="next-match" />
        <MatchSection
          heading="Poslední výsledek"
          section={state.latestResult}
          type="latest-result"
        />
      </div>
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
