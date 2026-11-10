import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { Breadcrumbs } from "@/components/layout/breadcrumbs";
import { FoundationStatus } from "@/components/foundation-status";
import { ActionLink, Button } from "@/components/ui/action";
import { Alert, EmptyState, ErrorState, LoadingState } from "@/components/ui/feedback";
import { Container, Section, Stack } from "@/components/ui/layout-primitives";
import { Pagination } from "@/components/ui/pagination";
import { ResponsiveTable } from "@/components/ui/responsive-table";

import styles from "./foundation.module.css";

export const metadata: Metadata = {
  description: "Interní technická route pro ověření veřejného UI základu.",
  robots: { follow: false, index: false },
  title: "Veřejný UI základ",
};

export default function FoundationPage() {
  if (process.env.NODE_ENV !== "development") notFound();

  return (
    <>
      <Section aria-labelledby="foundation-title" className={styles.heroSection}>
        <Container>
          <Stack gap="8">
            <Breadcrumbs
              items={[{ href: "/foundation", label: "Foundation" }, { label: "Veřejný UI základ" }]}
            />
            <Stack gap="4">
              <p className={styles.eyebrow}>Interní noindex ověření · T016</p>
              <h1 id="foundation-title">Veřejný UI základ SPARTA Sosnová</h1>
              <p className={styles.lead}>
                Tato technická route ověřuje veřejné tokeny, přístupné komponenty a responzivní
                shell. Není to homepage ani zveřejněná obsahová stránka klubu.
              </p>
              <div className={styles.status}>
                <FoundationStatus />
              </div>
            </Stack>
            <div className={styles.actionRow}>
              <ActionLink href="#komponenty">Zkontrolovat komponenty</ActionLink>
              <ActionLink href="#pristupnost" variant="secondary">
                Ověřit přístupnost
              </ActionLink>
            </div>
          </Stack>
        </Container>
      </Section>

      <Section aria-labelledby="components-title" className={styles.surfaceSection} id="komponenty">
        <Container>
          <Stack gap="8">
            <Stack className={styles.sectionIntro} gap="3">
              <p className={styles.eyebrow}>Komponentní kontrakty</p>
              <h2 id="components-title">Stavy bez ad-hoc vizuálních hodnot</h2>
              <p>
                Ukázky používají výhradně veřejné tokeny a dlouhé české texty, aby se chyby projevu
                odhalily ještě před stavbou F4 rout.
              </p>
            </Stack>

            <div className={styles.demoGrid}>
              <Stack className={styles.demoCard} gap="4">
                <p className={styles.demoLabel}>Akce</p>
                <h3 className={styles.demoTitle}>Odkazy a tlačítkové stavy</h3>
                <div className={styles.actionRow}>
                  <ActionLink href="#stavy">Primární odkaz</ActionLink>
                  <ActionLink href="#tabulka" variant="ghost">
                    Klidný odkaz
                  </ActionLink>
                  <Button disabled variant="secondary">
                    Zakázaná akce
                  </Button>
                  <Button loading loadingLabel="Probíhá kontrola">
                    Probíhá kontrola
                  </Button>
                </div>
              </Stack>

              <Stack className={styles.demoCard} gap="4">
                <p className={styles.demoLabel}>Sémantické zprávy</p>
                <Alert title="Informace">Rozpis ještě neobsahuje neověřené časy utkání.</Alert>
                <Alert title="Potvrzeno" tone="success">
                  Veřejný záznam prošel kontrolou publikace.
                </Alert>
                <Alert title="Vyžaduje pozornost" tone="warning">
                  Dlouhý název soutěže se musí zalomit bez ztráty významu.
                </Alert>
                <Alert title="Akce se nezdařila" tone="error">
                  Citlivé technické podrobnosti nejsou veřejně zobrazeny.
                </Alert>
              </Stack>
            </div>

            <div className={styles.stateGrid} id="stavy">
              <EmptyState
                action={
                  <ActionLink href="#tabulka" variant="secondary">
                    Pokračovat k tabulce
                  </ActionLink>
                }
                message="V této části zatím nejsou žádná publikovaná data."
                title="Prázdný stav"
              />
              <ErrorState
                action={
                  <ActionLink href="/foundation" variant="secondary">
                    Obnovit ukázku
                  </ActionLink>
                }
                message="Zkuste obsah načíst znovu. Interní chyba zůstává skrytá."
                title="Bezpečný chybový stav"
              />
              <LoadingState
                message="Připravujeme publikovaný obsah bez blokování navigace."
                title="Načítání obsahu"
              />
            </div>

            <Stack gap="4" id="tabulka">
              <ResponsiveTable label="Ukázková responzivní tabulka A-týmu">
                <caption className={styles.caption}>
                  Ověření dlouhých názvů a malého viewportu
                </caption>
                <thead>
                  <tr>
                    <th scope="col">Tým</th>
                    <th scope="col">Soutěž</th>
                    <th scope="col">Odehráno</th>
                    <th scope="col">Body</th>
                  </tr>
                </thead>
                <tbody>
                  <tr>
                    <td>SPARTA Sosnová — hlavní mužský A-tým</td>
                    <td>MACRON 8. liga — Českolipská</td>
                    <td>0</td>
                    <td>0</td>
                  </tr>
                  <tr>
                    <td>Ukázkový soupeř s mimořádně dlouhým českým názvem</td>
                    <td>Kontrolní řetězec bez produkčního významu</td>
                    <td>0</td>
                    <td>0</td>
                  </tr>
                </tbody>
              </ResponsiveTable>
              <Pagination
                currentPage={2}
                getHref={(page) => `/foundation?page=${page}#tabulka`}
                label="Ukázkové stránkování tabulky"
                totalPages={4}
              />
            </Stack>
          </Stack>
        </Container>
      </Section>

      <Section aria-labelledby="accessibility-title" id="pristupnost">
        <Container>
          <Stack gap="8">
            <Stack className={styles.sectionIntro} gap="3">
              <p className={styles.eyebrow}>Přístupnost a odolnost</p>
              <h2 id="accessibility-title">Kontrolovatelný veřejný základ</h2>
              <p>
                Shell a primitives musí fungovat s klávesnicí, reduced-motion preferencí a bez
                horizontálního přetékání od 320 px.
              </p>
            </Stack>

            <div className={styles.contrastGrid}>
              <div className={styles.contrastItem}>
                <span>Bílý text na klubové černé</span>
                <strong className={styles.contrastValue}>20,03:1 · AAA</strong>
              </div>
              <div className={styles.contrastItem}>
                <span>Zlatý akcent na klubové černé</span>
                <strong className={styles.contrastValue}>9,52:1 · AAA</strong>
              </div>
            </div>

            <ul className={styles.checkList}>
              <li>Viditelný focus používá autoritativní zlatý token.</li>
              <li>Aktivní navigace je odlišena barvou, vahou i linkou.</li>
              <li>Mobilní menu podporuje Escape a vrací focus na ovládací tlačítko.</li>
              <li>Animace respektují systémové nastavení omezeného pohybu.</li>
              <li>Oficiální SVG logo zachovává proporce a původní barevnost.</li>
            </ul>
          </Stack>
        </Container>
      </Section>
    </>
  );
}
