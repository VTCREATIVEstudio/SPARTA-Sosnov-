import { Breadcrumbs } from "@/components/layout/breadcrumbs";
import { EmptyState, ErrorState, LoadingState } from "@/components/ui/feedback";
import { Container, Section, Stack } from "@/components/ui/layout-primitives";
import type { PublicStatisticsState } from "@/features/standings/standings-data";

import styles from "./standings-content.module.css";

export function StatisticsContent({ state }: Readonly<{ state: PublicStatisticsState }>) {
  return (
    <Section className={styles.page}>
      <Container>
        <Stack gap="8">
          <Breadcrumbs items={[{ href: "/", label: "Domů" }, { label: "Statistiky" }]} />
          <header className={styles.heading}>
            <p className={styles.eyebrow}>SPARTA Sosnová</p>
            <h1>Statistiky</h1>
            <p className={styles.lead}>Zveřejňujeme pouze ověřené sportovní údaje.</p>
          </header>
          {state.status === "error" ? (
            <ErrorState
              title="Statistiky jsou dočasně nedostupné"
              message="Veřejná datová služba není nyní dostupná. Zkuste stránku načíst později."
            />
          ) : (
            <EmptyState
              title="Ověřené statistiky zatím nejsou k dispozici"
              message="Klub zatím nemá schválený veřejný zdroj hráčských ani týmových statistik."
            />
          )}
        </Stack>
      </Container>
    </Section>
  );
}

export function StatisticsLoading() {
  return (
    <Section className={styles.page}>
      <Container>
        <Stack gap="8">
          <Breadcrumbs items={[{ href: "/", label: "Domů" }, { label: "Statistiky" }]} />
          <LoadingState title="Načítání statistik" message="Ověřujeme dostupnost veřejných dat." />
        </Stack>
      </Container>
    </Section>
  );
}
