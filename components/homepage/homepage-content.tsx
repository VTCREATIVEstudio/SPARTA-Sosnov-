import Link from "next/link";
import Image from "next/image";

import { ActionLink } from "@/components/ui/action";
import { EmptyState, ErrorState } from "@/components/ui/feedback";
import { Container, Section, Stack } from "@/components/ui/layout-primitives";
import type { PublicArticleListItemDto } from "@/data-access/articles";
import type { PublicEventListItemDto } from "@/data-access/events";
import type { PublicMatchDto } from "@/data-access/matches";
import type { HomepageData, HomepageSection } from "@/features/homepage/homepage-data";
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

function MatchPanel({
  emptyMessage,
  emptyTitle,
  label,
  section,
}: Readonly<{
  emptyMessage: string;
  emptyTitle: string;
  label: string;
  section: HomepageSection<PublicMatchDto | null>;
}>) {
  if (section.status === "error") {
    return <SectionError title={`${label} se nepodařilo načíst`} />;
  }

  if (!section.data) {
    return <EmptyState message={emptyMessage} title={emptyTitle} />;
  }

  const match = section.data;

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

function Articles({ section }: Readonly<{ section: HomepageData["articles"] }>) {
  if (section.status === "error") {
    return <SectionError title="Novinky se nepodařilo načíst" />;
  }

  if (section.data.length === 0) {
    return (
      <EmptyState
        message="První ověřené klubové novinky zde zveřejníme po jejich publikaci."
        title="Zatím bez novinek"
      />
    );
  }

  return (
    <div className={styles.cardGrid}>
      {section.data.map((article: PublicArticleListItemDto) => (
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

function Events({ section }: Readonly<{ section: HomepageData["events"] }>) {
  if (section.status === "error") {
    return <SectionError title="Události se nepodařilo načíst" />;
  }

  if (section.data.length === 0) {
    return (
      <EmptyState
        message="Další klubové události zveřejníme po potvrzení termínu."
        title="Žádné nadcházející události"
      />
    );
  }

  return (
    <div className={styles.cardGrid}>
      {section.data.map((event: PublicEventListItemDto) => (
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
          <p className={styles.eyebrow}>Oficiální klubový web</p>
          <h1 id="homepage-title">SPARTA Sosnová</h1>
          <p className={styles.heroLead}>
            Aktuální a ověřené informace fotbalového klubu TJ Sparta Sosnová.
          </p>
          <ActionLink href="#aktualne">Aktuálně v klubu</ActionLink>
        </Container>
      </section>

      <Section className={styles.section} id="aktualne" tabIndex={-1}>
        <Container>
          <Stack gap="8">
            <div className={styles.sectionHeading}>
              <p className={styles.eyebrow}>Na hřišti</p>
              <h2>Aktuálně</h2>
            </div>
            <div className={styles.matchGrid}>
              <MatchPanel
                emptyMessage="Termín nejbližšího utkání zatím není zveřejněn."
                emptyTitle="Další zápas zatím není potvrzen"
                label="Nejbližší zápas"
                section={data.nextMatch}
              />
              <MatchPanel
                emptyMessage="Ověřený výsledek zatím není dostupný."
                emptyTitle="Poslední výsledek není k dispozici"
                label="Poslední výsledek"
                section={data.latestResult}
              />
            </div>
          </Stack>
        </Container>
      </Section>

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
            <Articles section={data.articles} />
          </Stack>
        </Container>
      </Section>

      <Section className={styles.section}>
        <Container>
          <Stack gap="8">
            <div className={styles.sectionHeading}>
              <p className={styles.eyebrow}>Kalendář</p>
              <h2>Klubové události</h2>
            </div>
            <Events section={data.events} />
          </Stack>
        </Container>
      </Section>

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

export function HomepageUnavailable() {
  return (
    <Section className={styles.unavailableSection}>
      <Container>
        <Stack gap="6">
          <div className={styles.sectionHeading}>
            <p className={styles.eyebrow}>Oficiální klubový web</p>
            <h1>SPARTA Sosnová</h1>
          </div>
          <ErrorState
            message="Zkuste stránku načíst později."
            title="Data webu jsou dočasně nedostupná"
          />
        </Stack>
      </Container>
    </Section>
  );
}
