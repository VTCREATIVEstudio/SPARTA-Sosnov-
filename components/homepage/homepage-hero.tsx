import Image from "next/image";

import { ActionLink } from "@/components/ui/action";
import { Container } from "@/components/ui/layout-primitives";

import styles from "./homepage-content.module.css";

export type HomepageHeroCopy = Readonly<{
  ctaHref: "/klub" | "/zapasy" | "/kontakt" | "/tym/a-tym";
  ctaLabel: string;
  eyebrow: string;
  lead: string;
  title: string;
}>;

type HomepageHeroProps = Readonly<{
  copy: HomepageHeroCopy;
  desktopImageSrc: string;
  mobileImageSrc?: string;
  unoptimized?: boolean;
}>;

export function HomepageHero({
  copy,
  desktopImageSrc,
  mobileImageSrc,
  unoptimized,
}: HomepageHeroProps) {
  return (
    <section aria-labelledby="homepage-title" className={styles.hero}>
      <picture className={styles.heroPicture}>
        {mobileImageSrc ? <source media="(max-width: 700px)" srcSet={mobileImageSrc} /> : null}
        <Image
          alt=""
          className={styles.heroImage}
          fill
          preload
          sizes="100vw"
          src={desktopImageSrc}
          unoptimized={unoptimized}
        />
      </picture>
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
                <p className={styles.eyebrow}>{copy.eyebrow}</p>
                <h1 id="homepage-title">{copy.title}</h1>
              </div>
            </div>
            <p className={styles.heroLead}>{copy.lead}</p>
            <ActionLink href={copy.ctaHref}>{copy.ctaLabel}</ActionLink>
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
  );
}
