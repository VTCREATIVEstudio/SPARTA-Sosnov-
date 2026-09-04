# T016 — Checklist veřejného UI základu

**Stav:** READY FOR REVIEW

**Datum kontroly:** 5. 9. 2026

**Rozsah:** public-only F3 gate; nejde o uzavření celého F3

## Scope a architektura

- [x] Autoritativní Black, Gold a White zůstaly beze změny.
- [x] Inter 400/500/600/700 zůstává načítaný přes `next/font`.
- [x] Maximální kontejner 75 rem / 1200 px je v dokumentovaném rozsahu 1200–1320 px;
      textový obsah zůstává omezený samostatným 48rem tokenem.
- [x] Server-first rendering zůstal zachovaný; klientská hranice je pouze mobilní
      navigace s lokálním stavem a řízením focusu.
- [x] Nebyla přidána produkční ani vývojová závislost.
- [x] Nebyla změněna databáze, Supabase konfigurace ani T014 data-access vrstva.
- [x] Homepage, F4 obsahové routy, metadata F4 a produkční deploy nebyly zahájeny.
- [x] Admin shell a formulářové primitives zůstávají v post-launch backlogu.

## Komponenty a sémantika

- [x] Link/CTA a Button mají primary, secondary a ghost variantu.
- [x] Disabled a loading stav tlačítka blokují interakci; loading má `aria-busy`.
- [x] Alert rozlišuje info, success, warning a error textem, barvou i ARIA rolí.
- [x] EmptyState, ErrorState a LoadingState mají přístupné názvy a bezpečný veřejný
      text bez technického detailu.
- [x] ResponsiveTable zachovává sémantickou tabulku v popsané focusovatelné oblasti.
- [x] Pagination oznamuje aktuální stránku pomocí `aria-current="page"`.
- [x] Breadcrumbs mají popsanou navigaci a text aktuální stránky.

## Klávesnice a focus

- [x] První `Tab` zobrazí skip link.
- [x] `Enter` na skip linku přesune focus na hlavní obsah.
- [x] Mobilní menu oznamuje otevřený stav přes `aria-expanded`.
- [x] Po otevření mobilního menu přejde focus na první navigační odkaz.
- [x] `Escape` menu zavře a vrátí focus na ovládací tlačítko.
- [x] Všechny interaktivní prvky používají viditelný zlatý focus indikátor.
- [x] Dotykové ovládání má minimální výšku 44 px.

Klávesnicové kontrakty jsou pokryté komponentovým testem a Playwright E2E testem.

## Responzivita a vizuální kontrola

| Viewport | Navigace | Page-level overflow | Vizuální výsledek |
|---:|---|---|---|
| 320 px | mobilní toggle | žádný | PASS |
| 390 px | mobilní toggle | žádný | PASS |
| 768 px | desktop navigace | žádný | PASS |
| 1440 px | desktop navigace | žádný | PASS |

Na malých šířkách zůstává široká tabulka záměrně horizontálně posuvná pouze uvnitř
popsané oblasti; nerozšiřuje dokument. Screenshoty všech čtyř viewportů byly
5. 9. 2026 vizuálně zkontrolované. Česká diakritika, dlouhé názvy, zalamování,
proporce loga, pořadí obsahu a footer jsou bez nalezené regrese.

## Motion, brand a SEO hranice

- [x] `prefers-reduced-motion: reduce` vypíná plynulé scrollování a zkracuje
      nepodstatné animace a transition.
- [x] Aktivní navigace není rozlišená pouze barvou.
- [x] Oficiální reversed SVG logo je načtené beze změny barev a proporcí.
- [x] `/foundation` zůstává interní ověřovací route s `noindex, nofollow`.
- [x] Shell neobsahuje neexistující odkazy na budoucí F4 routy.

## Automatické kontroly

- cílený Prettier: **PASS**;
- celý repozitář s Windows EOL režimem: **PASS**;
- ESLint: **PASS**;
- TypeScript: **PASS**;
- Vitest: **31 PASS**, 3 volitelné vzdálené testy **SKIPPED**;
- production build: **PASS**;
- Playwright E2E: **8 PASS**;
- production dependency audit: **0 zranitelností**;
- staged secret scan: **PASS**;
- kontrastní matice: **PASS**.

## Známé omezení

Public-only F3 gate po schváleném merge odemkne zrychlené F4 MVP tickety. Plný F3
zůstává `IN PROGRESS`, protože admin shell a formulářové primitives byly výslovně
odloženy po launchi.
