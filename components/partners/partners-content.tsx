import Image from "next/image";

import { Breadcrumbs } from "@/components/layout/breadcrumbs";
import { EmptyState, ErrorState } from "@/components/ui/feedback";
import { Container, Section, Stack } from "@/components/ui/layout-primitives";
import type { PublicPartnersState } from "@/features/partners/partners-data";

import styles from "./partners-content.module.css";

export function PartnersContent({ state }: { state: PublicPartnersState }) {
  return (
    <Section className={styles.page}>
      <Container>
        <Stack gap="8">
          <Breadcrumbs items={[{ href: "/", label: "Domů" }, { label: "Partneři" }]} />
          <header className={styles.heading}>
            <p className={styles.eyebrow}>Podpora klubu</p>
            <h1>Partneři</h1>
            <p>Partneři fotbalového klubu SPARTA Sosnová.</p>
          </header>
          {state.status === "error" ? (
            <ErrorState
              title="Partneři jsou dočasně nedostupní"
              message="Zkuste stránku načíst později."
            />
          ) : null}
          {state.status === "empty" ? (
            <EmptyState
              title="Partneři zatím nejsou dostupní"
              message="Aktivní schválené partnerské profily zde nyní nejsou k dispozici."
            />
          ) : null}
          {state.status === "ready"
            ? state.groups.map((group) => (
                <section aria-labelledby={`tier-${group.slug}`} key={group.slug}>
                  <h2 className={styles.groupHeading} id={`tier-${group.slug}`}>
                    {group.name}
                  </h2>
                  <ul aria-label={group.name} className={styles.grid}>
                    {group.partners.map((partner) => {
                      const content = (
                        <>
                          <span className={styles.logoFrame}>
                            <Image
                              alt=""
                              height={120}
                              loading="eager"
                              src={partner.logoPath}
                              unoptimized={partner.logoPath.startsWith("/api/media/public/")}
                              width={320}
                            />
                          </span>
                          <span className={styles.name}>{partner.name}</span>
                        </>
                      );
                      return (
                        <li key={partner.slug}>
                          {partner.websiteUrl ? (
                            <a
                              aria-label={`${partner.name} – otevře se v nové kartě`}
                              className={styles.card}
                              href={partner.websiteUrl}
                              rel="noopener noreferrer"
                              target="_blank"
                            >
                              {content}
                            </a>
                          ) : (
                            <div className={styles.card}>{content}</div>
                          )}
                        </li>
                      );
                    })}
                  </ul>
                </section>
              ))
            : null}
        </Stack>
      </Container>
    </Section>
  );
}
