"use client";

import Image from "next/image";
import { useCallback, useEffect, useRef, useState } from "react";

import { ActionLink } from "@/components/ui/action";
import { Container } from "@/components/ui/layout-primitives";

import styles from "./homepage-content.module.css";

const introDurationMs = 480;
const slideIntervalMs = 10_000;

const slides = [
  {
    alt: "Týmová fotografie hráčů SPARTA Sosnová na domácím hřišti.",
    imagePosition: "team",
    src: "/images/hero/t034/tymova-fotografie.jpeg",
  },
  {
    alt: "Hráč SPARTA Sosnová vede míč během fotbalové hry.",
    imagePosition: "match",
    src: "/images/hero/t034/zapasova-fotografie.jpeg",
  },
  {
    alt: "Domácí fotbalové hřiště v Sosnové.",
    imagePosition: "field",
    src: "/images/hero/t034/hriste-sosnova.jpg",
  },
] as const;

const imagePositionClasses = {
  field: styles.heroSlideField,
  match: styles.heroSlideMatch,
  team: styles.heroSlideTeam,
} as const;

export function HomepageHero() {
  const [activeSlide, setActiveSlide] = useState(0);
  const [clientReady, setClientReady] = useState(false);
  const [introVisible, setIntroVisible] = useState(false);
  const [reducedMotion, setReducedMotion] = useState(false);
  const [paused, setPaused] = useState(false);
  const introTimer = useRef<number | undefined>(undefined);
  const heroAction = useRef<HTMLAnchorElement>(null);

  const closeIntro = useCallback((focusHeroAction = false) => {
    window.clearTimeout(introTimer.current);
    setIntroVisible(false);

    try {
      window.sessionStorage.setItem("sparta-homepage-intro-seen", "yes");
    } catch {
      // The short intro remains skippable when browser storage is unavailable.
    }

    if (focusHeroAction) {
      window.requestAnimationFrame(() => heroAction.current?.focus());
    }
  }, []);

  useEffect(() => {
    const motionPreference = window.matchMedia?.("(prefers-reduced-motion: reduce)");
    const updateMotionPreference = () => {
      const isReduced = motionPreference?.matches ?? false;
      setReducedMotion(isReduced);
      if (isReduced) {
        window.clearTimeout(introTimer.current);
        setIntroVisible(false);
      }
    };
    motionPreference?.addEventListener("change", updateMotionPreference);

    const initialize = window.setTimeout(() => {
      setReducedMotion(motionPreference?.matches ?? false);
      setClientReady(true);

      let introWasSeen = false;
      try {
        introWasSeen = window.sessionStorage.getItem("sparta-homepage-intro-seen") === "yes";
      } catch {
        // Continue without persistence when browser storage is unavailable.
      }

      if (!introWasSeen && !motionPreference?.matches) {
        setIntroVisible(true);
        try {
          window.sessionStorage.setItem("sparta-homepage-intro-seen", "yes");
        } catch {
          // The intro still dismisses on its timer if browser storage is unavailable.
        }
        introTimer.current = window.setTimeout(() => setIntroVisible(false), introDurationMs);
      }
    }, 0);

    return () => {
      window.clearTimeout(initialize);
      window.clearTimeout(introTimer.current);
      motionPreference?.removeEventListener("change", updateMotionPreference);
    };
  }, []);

  useEffect(() => {
    if (!clientReady || introVisible || paused || reducedMotion) {
      return;
    }

    const timer = window.setInterval(() => {
      setActiveSlide((current) => (current + 1) % slides.length);
    }, slideIntervalMs);

    return () => window.clearInterval(timer);
  }, [activeSlide, clientReady, introVisible, paused, reducedMotion]);

  function selectSlide(index: number) {
    setActiveSlide((current) => (index === current ? current : index));
  }

  function stepSlide(direction: -1 | 1) {
    setActiveSlide((current) => (current + direction + slides.length) % slides.length);
  }

  return (
    <section
      aria-label="Fotografie klubu"
      aria-roledescription="carousel"
      className={styles.hero}
      role="region"
    >
      <div aria-live="off" className={styles.heroSlides}>
        {slides.map((slide, index) => {
          const isActive = activeSlide === index;

          return (
            <div
              aria-hidden={!isActive}
              aria-label={`${index + 1} ze ${slides.length}`}
              aria-roledescription="snímek"
              className={`${styles.heroSlide} ${imagePositionClasses[slide.imagePosition]} ${isActive ? styles.heroSlideActive : ""}`}
              inert={!isActive}
              key={slide.src}
              role="group"
            >
              <Image
                alt={slide.alt}
                fill
                loading={index === 0 ? undefined : "lazy"}
                preload={index === 0}
                sizes="100vw"
                src={slide.src}
              />
            </div>
          );
        })}
      </div>
      <div aria-hidden="true" className={styles.heroOverlay} />

      <div aria-hidden={introVisible} className={styles.heroForeground} inert={introVisible}>
        <Container className={styles.heroContent}>
          <p className={styles.eyebrow}>Oficiální klubový web</p>
          <h1 id="homepage-title">SPARTA Sosnová</h1>
          <p className={styles.heroLead}>
            Aktuální a ověřené informace fotbalového klubu TJ Sparta Sosnová.
          </p>
          <ActionLink href="#aktualne" ref={heroAction}>
            Aktuálně v klubu
          </ActionLink>
        </Container>

        <div aria-label="Ovládání fotografií" className={styles.heroControls}>
          <button
            aria-label="Předchozí fotografie"
            className={styles.carouselButton}
            onClick={() => stepSlide(-1)}
            type="button"
          >
            <span aria-hidden="true">←</span>
          </button>
          <div aria-label="Vybrat fotografii" className={styles.carouselDots} role="group">
            {slides.map((slide, index) => (
              <button
                aria-current={activeSlide === index ? "true" : undefined}
                aria-label={`Fotografie ${index + 1}: ${slide.alt}`}
                className={styles.carouselDot}
                key={slide.src}
                onClick={() => selectSlide(index)}
                type="button"
              />
            ))}
          </div>
          <button
            aria-label="Další fotografie"
            className={styles.carouselButton}
            onClick={() => stepSlide(1)}
            type="button"
          >
            <span aria-hidden="true">→</span>
          </button>
          <button
            aria-label={
              reducedMotion
                ? "Automatické střídání je vypnuto podle nastavení omezení pohybu"
                : paused
                  ? "Spustit střídání fotografií"
                  : "Pozastavit střídání fotografií"
            }
            aria-pressed={paused || reducedMotion}
            className={styles.carouselButton}
            disabled={reducedMotion}
            onClick={() => setPaused((current) => !current)}
            type="button"
          >
            <span aria-hidden="true">{paused || reducedMotion ? "▶" : "Ⅱ"}</span>
          </button>
          <p className={styles.carouselHint}>
            {reducedMotion ? "Automatické střídání je vypnuté" : "Fotografie se mění po 10 s"}
          </p>
        </div>
      </div>

      <div
        aria-hidden={!introVisible}
        aria-label="Krátká grafická animace klubu"
        className={`${styles.homepageIntro} ${introVisible ? styles.homepageIntroVisible : ""}`}
        inert={!introVisible}
        role="region"
      >
        <div aria-hidden="true" className={styles.introLight} />
        <div className={styles.introContent}>
          <Image
            alt=""
            className={styles.introLogo}
            height={600}
            src="/brand/logo-sparta-sosnova-reversed.svg"
            width={600}
          />
          <p className={styles.eyebrow}>Grafická animace klubu · TJ Sparta Sosnová</p>
          <button className={styles.introSkip} onClick={() => closeIntro(true)} type="button">
            Přeskočit intro a přejít na web
          </button>
        </div>
      </div>
    </section>
  );
}
