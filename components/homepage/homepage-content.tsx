import Link from "next/link";
import Image from "next/image";

import { ActionLink } from "@/components/ui/action";
import { EmptyState, ErrorState } from "@/components/ui/feedback";
import { Container, Section, Stack } from "@/components/ui/layout-primitives";
import type { PublicArticleListItemDto } from "@/data-access/articles";
import type { PublicEventListItemDto } from "@/data-access/events";
import type { PublicMatchDto } from "@/data-access/matches";
import type { HomepageData } from "@/features/homepage/homepage-data";
import { getHomepagePartnerPresentations } from "@/features/homepage/partner-presentation";
import { getPublicMediaUrl } from "@/features/media/public-media";

import styles from "./homepage-content.module.css";

const czechDateTimeFormatter = new Intl.DateTimeFormat("cs-CZ", {
  dateStyle: "long",
  timeStyle: "short",
  timeZone: "Europe/Prague",
});

function formatDateTime(value: string) {
  return czechDateTimeFormatter.format(new Date(value));
}

function SectionError({ title }: Readonly<{ title: string }>) {
  return (
    <ErrorState
      message="Obsah se nyní nepodařilo načíst. Ostatní části webu zůstávají dostupné."
      title={title}
    />
  );
}

function MatchPanel({ label, match }: Readonly<{ label: string; match: PublicMatchDto }>) {
  return (
    <Link
      aria-label={`Detail zápasu ${match.homeTeam} – ${match.awayTeam}`}
      className={styles.matchCardLink}
      href={`/zapasy/${encodeURIComponent(match.slug)}`}
    >
      <article className={styles.matchCard}>
        <p className={styles.eyebrow}>{label}</p>
        <p className={styles.competition}>{match.competitionName}</p>
        <div className={styles.scoreLine} aria-label={`${match.homeTeam} proti ${match.awayTeam}`}>
          <strong>{match.homeTeam}</strong>
          <span className={styles.score} aria-label={match.scoreLabel ?? "čas utkání"}>
            {match.scoreLabel ?? "vs."}
          </span>
          <strong>{match.awayTeam}</strong>
        </div>
        <p className={styles.matchMeta}>
          <time dateTime={match.kickoffAt}>{formatDateTime(match.kickoffAt)}</time>
          {match.venue ? ` · ${match.venue.name}` : null}
        </p>
      </article>
    </Link>
  );
}

function Articles({ items }: Readonly<{ items: readonly PublicArticleListItemDto[] }>) {
  return (
    <div className={styles.cardGrid}>
      {items.map((article) => (
        <article className={styles.contentCard} key={article.slug}>
          {article.cover ? (
            <div className={styles.articleCover}>
              <Image
                alt={article.cover.altText ?? ""}
                fill
                loading="lazy"
                sizes="(min-width: 48rem) 33vw, 100vw"
                src={getPublicMediaUrl(article.cover.objectPath)}
                unoptimized={article.cover.mimeType === "image/svg+xml"}
              />
            </div>
          ) : null}
          <p className={styles.cardMeta}>
            {article.category.name} ·{" "}
            <time dateTime={article.publishedAt}>{formatDateTime(article.publishedAt)}</time>
          </p>
          <h3>
            <Link
              className={styles.articleLink}
              href={`/novinky/${encodeURIComponent(article.slug)}`}
            >
              {article.title}
            </Link>
          </h3>
          <p>{article.excerpt}</p>
        </article>
      ))}
    </div>
  );
}

function Events({ items }: Readonly<{ items: readonly PublicEventListItemDto[] }>) {
  return (
    <div className={styles.cardGrid}>
      {items.map((event) => (
        <article className={styles.contentCard} key={event.id}>
          <p className={styles.cardMeta}>
            <time dateTime={event.startsAt}>{formatDateTime(event.startsAt)}</time>
          </p>
          <h3>{event.title}</h3>
          {event.description ? <p>{event.description}</p> : null}
          {event.venue ? <p className={styles.venue}>{event.venue.name}</p> : null}
        </article>
      ))}
    </div>
  );
}

function Partners({ section }: Readonly<{ section: HomepageData["partners"] }>) {
  if (section.status === "error") {
    return <SectionError title="Partneři se nepodařili načíst" />;
  }

  const partners = getHomepagePartnerPresentations(section.data);

  if (partners.length === 0) {
    return (
      <EmptyState
        message="Schválené partnerské profily nyní nejsou k dispozici."
        title="Partneři nejsou dostupní"
      />
    );
  }

  return (
    <ul className={styles.partnerGrid}>
      {partners.map((partner) => {
        const content = (
          <>
            <span className={styles.partnerLogoFrame}>
              <Image alt="" height={120} src={partner.logoPath} width={320} />
            </span>
            <span className={styles.partnerName}>{partner.name}</span>
            <span className={styles.partnerTier}>{partner.tierName}</span>
          </>
        );

        return (
          <li className={styles.partnerListItem} key={partner.id}>
            {partner.websiteUrl ? (
              <a
                aria-label={`${partner.name} – otevře se v nové kartě`}
                className={styles.partnerCard}
                href={partner.websiteUrl}
                rel="noopener noreferrer"
                target="_blank"
              >
                {content}
              </a>
            ) : (
              <div className={styles.partnerCard}>{content}</div>
            )}
          </li>
        );
      })}
    </ul>
  );
}

export function HomepageContent({ data }: Readonly<{ data: HomepageData }>) {
  const nextMatch = data.nextMatch.status === "ready" ? data.nextMatch.data : null;
  const latestResult = data.latestResult.status === "ready" ? data.latestResult.data : null;
  const articles = data.articles.status === "ready" ? data.articles.data : [];
  const events = data.events.status === "ready" ? data.events.data : [];

  return (
    <>
      <section aria-labelledby="homepage-title" className={styles.hero}>
        <Image
          alt=""
          className={styles.heroImage}
          fill
          preload
          sizes="100vw"
          src="/images/hero/homepage-hero.webp"
        />
        <div aria-hidden="true" className={styles.heroOverlay} />
        <Container className={styles.heroContent}>
          <div className={styles.heroGrid}>
            <div className={styles.heroCopy} data-homepage-hero-copy="">
              <div className={styles.heroIdentity}>
                <Image
                  alt=""
                  className={styles.heroMark}
                  height={160}
                  loading="eager"
                  src="/brand/logo-sparta-sosnova-reversed.svg"
                  width={160}
                />
                <div className={styles.heroTitleGroup}>
                  <p className={styles.eyebrow}>Oficiální klubový web</p>
                  <h1 id="homepage-title">SPARTA Sosnová</h1>
                </div>
              </div>
              <p className={styles.heroLead}>
                Aktuální a ověřené informace fotbalového klubu TJ Sparta Sosnová.
              </p>
              <ActionLink href="/klub">Poznat klub</ActionLink>
            </div>
            <div className={styles.heroPortraitGroup} data-homepage-hero-portraits="">
              <ul aria-hidden="true" className={styles.heroPortraits}>
                {[0, 1, 2].map((slot) => (
                  <li className={styles.heroPortrait} data-player-photo-placeholder="" key={slot}>
                    <svg focusable="false" viewBox="0 0 80 80">
                      <circle cx="40" cy="26" r="15" />
                      <path d="M12 68c0-15 12-25 28-25s28 10 28 25v4H12Z" />
                    </svg>
                  </li>
                ))}
              </ul>
              <p className={styles.heroPortraitNote}>
                Fotografie hráčů doplníme po schválení podkladů a práv.
              </p>
            </div>
          </div>
        </Container>
      </section>

      {nextMatch || latestResult ? (
        <Section className={styles.section} id="aktualne" tabIndex={-1}>
          <Container>
            <Stack gap="8">
              <div className={styles.sectionHeading}>
                <p className={styles.eyebrow}>Na hřišti</p>
                <h2>Aktuálně</h2>
              </div>
              <div className={styles.matchGrid}>
                {nextMatch ? <MatchPanel label="Nejbližší zápas" match={nextMatch} /> : null}
                {latestResult ? (
                  <MatchPanel label="Poslední výsledek" match={latestResult} />
                ) : null}
              </div>
            </Stack>
          </Container>
        </Section>
      ) : null}

      {articles.length ? (
        <Section
          className={`${styles.section} ${styles.alternateSection}`}
          id="novinky"
          tabIndex={-1}
        >
          <Container>
            <Stack gap="8">
              <div className={styles.sectionHeading}>
                <p className={styles.eyebrow}>Z klubu</p>
                <h2>Novinky</h2>
              </div>
              <Articles items={articles} />
            </Stack>
          </Container>
        </Section>
      ) : null}

      {events.length ? (
        <Section className={styles.section}>
          <Container>
            <Stack gap="8">
              <div className={styles.sectionHeading}>
                <p className={styles.eyebrow}>Kalendář</p>
                <h2>Klubové události</h2>
              </div>
              <Events items={events} />
            </Stack>
          </Container>
        </Section>
      ) : null}

      <Section
        className={`${styles.section} ${styles.alternateSection}`}
        id="partneri"
        tabIndex={-1}
      >
        <Container>
          <Stack gap="8">
            <div className={styles.sectionHeading}>
              <p className={styles.eyebrow}>Podpora klubu</p>
              <h2>Partneři</h2>
            </div>
            <Partners section={data.partners} />
          </Stack>
        </Container>
      </Section>

      <Section className={styles.identitySection}>
        <Container className={styles.identityContent}>
          <Image
            alt="Znak klubu SPARTA Sosnová"
            className={styles.identityMark}
            height={600}
            src="/brand/logo-sparta-sosnova-primary.svg"
            width={600}
          />
          <div>
            <p className={styles.eyebrow}>Klubová identita</p>
            <h2>TJ Sparta Sosnová</h2>
            <p>Založeno {data.siteSettings.foundedYear ?? 1965}</p>
          </div>
        </Container>
      </Section>
    </>
  );
}

function HomepageAvailabilityState({
  message,
  title,
}: Readonly<{ message: string; title: string }>) {
  return (
    <Section className={styles.unavailableSection}>
      <Container>
        <Stack gap="6">
          <div className={styles.sectionHeading}>
            <p className={styles.eyebrow}>Oficiální klubový web</p>
            <h1>SPARTA Sosnová</h1>
          </div>
          <ErrorState message={message} title={title} />
        </Stack>
      </Container>
    </Section>
  );
}

export function HomepageUnavailable() {
  return (
    <HomepageAvailabilityState
      message="Zkuste stránku načíst později."
      title="Data webu jsou dočasně nedostupná"
    />
  );
}

export function HomepageSourceError() {
  return (
    <HomepageAvailabilityState
      message="Klubové údaje se nyní nepodařilo načíst. Zkuste stránku načíst později."
      title="Klubová data se nepodařilo načíst"
    />
  );
}
