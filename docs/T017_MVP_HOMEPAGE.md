# T017 — Veřejná MVP homepage — launch-critical řez

## Stav

**DONE — SLOUČENO, FINÁLNÍ PR CI I POST-MERGE CI JSOU PASS.**

## Fáze

F4-A — první zrychlený Public Website MVP ticket

## Kontext

- T016 je `DONE` a schválený public-only F3 gate je `COMPLETE`.
- Plný F3 zůstává `IN PROGRESS`; admin shell a formulářové primitives jsou
  odložené po launchi.
- Zrychlený veřejný MVP má být spuštěn nejpozději 11. 9. 2026.
- F2 a T014 poskytují RLS, explicitní Data API granty a server-only veřejné
  repository/service funkce.
- Cílová databáze zatím nemá ověřené zápasy, tabulku, publikované články ani
  galerie. T017 proto nesmí simulovat sportovní nebo redakční obsah.
- T015 poskytuje schválený hero vizuál, loga, favicony, Open Graph obrázek a
  partnerské assety.

## Cíl

Dodat první indexovatelný veřejný vstup na `/`, který používá dokončený public
shell a schválený brand, serverově načítá jen publikovaná nebo aktivní data a při
jejich absenci zobrazuje poctivé a přístupné stavy. Výsledkem má být ověřitelný
základ homepage, na který navážou samostatné F4 tickety pro detailní veřejné routy.

## Approval point — splněno

Vlastník 5. 9. 2026 samostatně schválil rozsah T017 a zahájení implementace.
Následně samostatně schválil také merge Pull Requestu #10. Implementace byla
sloučena a ověřena post-merge CI.

## Rozsah

### 1. Produkční public vstup

- vytvořit veřejnou server component route `/`;
- přepnout brand odkaz public shellu z `/foundation` na `/`;
- nahradit foundation-only navigaci minimální navigací, která neobsahuje mrtvé
  odkazy na dosud neimplementované routy;
- ponechat `/foundation` jako interní `noindex, nofollow` ověřovací route;
- zachovat skip link, focus management, mobile menu, footer a existující
  primitives z T016;
- upravit veřejné `not-found` a bezpečné error boundary tak, aby používaly public
  shell a na mobilu neztratily spacing ani focus.

### 2. Homepage obsah

Povinný launch-critical rozsah:

1. hero s `public/images/hero/homepage-hero.webp`, názvem `SPARTA Sosnová`, věcným
   textem bez nového globálního sloganu a jednou funkční CTA;
2. nejbližší veřejný naplánovaný zápas;
3. poslední veřejný odehraný výsledek;
4. nejvýše tři poslední publikované články;
5. nejvýše tři nadcházející publikované nezápasové události;
6. tři schválení partneři v autoritativním pořadí a se zachováním proporcí log;
7. krátká klubová identifikace `TJ Sparta Sosnová · založeno 1965`.

Pokud cílová detailní route ještě neexistuje, komponenta nesmí vytvořit mrtvý
odkaz. CTA na detail se doplní až s odpovídajícím F4 route ticketem.

Tabulka, galerie preview, hráčské statistiky, sociální feed a další marketingové
sekce nejsou součástí T017. Mohou vzniknout jen v navazujícím ticketu nad
ověřenými daty.

### 3. Datový kontrakt homepage

- vytvořit úzkou server-only homepage orchestration vrstvu; databázové dotazy
  nesmějí být sestavované přímo v React komponentách;
- znovu použít `getPublicSiteSettings`, `getPublicMatches`, `getPublicArticles`,
  `getPublicEvents` a `getPublicPartners`;
- pro sportovní bloky používat výhradně existující `PublicMatchDto` odvozené přes
  `MatchPresentation`; neodvozovat domácí/hostující stranu v UI;
- použít čas předaný do orchestrace, aby výběr nejbližšího zápasu, výsledku a
  událostí byl deterministicky testovatelný;
- dotazy spouštět paralelně, s malými explicitními limity a bez N+1;
- kritické selhání globálního nastavení převést na bezpečný route error;
  jednotlivé obsahové bloky mají izolovaný český chybový stav bez databázového
  detailu;
- používat pouze public publishable key, existující RLS a explicitní granty;
  `SUPABASE_SECRET_KEY`, admin klient ani service role nesmějí vstoupit do public
  renderovací cesty;
- neměnit schéma, migrace, RLS, Storage, seed ani vzdálená data.

Technická implementace musí před první změnou ověřit kompatibilitu současného
request-scoped Supabase klienta s požadovaným Next.js ISR/cache chováním. Pokud
nelze bezpečné ISR zavést bez širší změny T014 datové vrstvy, práce se zastaví a
navrhne se samostatné rozhodnutí; T017 nesmí skrytě přejít na browser fetching ani
obcházet repository vrstvu.

Nové tabulky nejsou pro T017 potřeba. Pokud by se během implementace ukázala
skutečná potřeba nové tabulky, jde o změnu mimo rozsah a musí vzniknout nový
databázový ticket s explicitními Data API granty i RLS policies.

### 4. Prázdné a chybové stavy

- žádný zápas: sdělit, že termín nejbližšího utkání zatím není zveřejněn;
- žádný výsledek: sdělit, že ověřený výsledek zatím není dostupný;
- žádné články nebo události: zobrazit stručný významový empty state, ne falešné
  karty;
- chybějící cover: zachovat stabilní layout bez generického neautorizovaného
  obrázku;
- chyba datové domény: zobrazit bezpečný lokální error state a zachovat ostatní
  dostupné sekce;
- nikdy nezobrazovat draft, interní metadata, soukromý media originál ani
  technický detail chyby.

### 5. Partnerský MVP adapter

- názvy, tier a pořadí číst z `getPublicPartners`;
- veřejná loga mapovat pouze pro známé schválené slugy na assety z
  `public/partners/`;
- Avej VENDING s.r.o. odkazovat na `https://www.avejvending.cz/` a Obec Sosnová
  na `https://www.sosnova.org/` s bezpečnými atributy nové karty;
- VT CREATIVE studio zobrazit bez odkazu;
- neznámému partnerovi nevymýšlet asset ani URL;
- adapter je dočasná launch hranice do doby schváleného media/CMS workflow a
  nesmí vytvářet druhý obecný partnerský model.

### 6. SEO a indexace

- odstranit technické globální `noindex` z veřejné homepage, ale ponechat jej na
  `/foundation`, admin, preview a interních cestách;
- metadata homepage založit na schválených hodnotách `site_settings` a přidat
  konkrétní fallback `SPARTA Sosnová — oficiální klubový web`;
- použít schválený `public/social/opengraph-image.jpg` a favicon sadu;
- přidat jeden canonical pro `/`; jeho absolutní host musí pocházet z validované
  environment konfigurace, nikoli z natvrdo zapsané preview URL;
- vytvořit minimální `robots.txt` a `sitemap.xml`, které indexují pouze skutečně
  dostupnou homepage a blokují `/admin`, preview a interní `/foundation`;
- JSON-LD omezit na skutečný `SportsOrganization` kontrakt s potvrzeným názvem a
  rokem založení; nevkládat neověřené adresy URL, profily ani sportovní výsledky.

Finální produkční doména není nutná pro lokální implementaci a testy, ale vlastník
ji musí dodat před launch konfigurací a F9 kontrolou canonical hostu.

## Mimo rozsah

- `/klub`, `/kontakt`, `/tymy`, `/hraci`, `/zapasy`, `/tabulka`, `/statistiky`,
  `/novinky`, `/galerie`, `/partneri` a jejich detailní routy;
- tabulka a galerie preview na homepage;
- CMS, administrace, autentizace, formuláře a mutace;
- upload nebo transformace médií;
- změny databáze, migrací, RLS, Storage, seedu a produkčních dat;
- analytika, cookies, marketingové trackování, sociální integrace, externí
  sportovní API a kontaktní formulář;
- nový design systém, nové brand assety, nový globální slogan a animované efekty;
- nové produkční závislosti.

## Předpokládané zasažené oblasti

- `app/layout.tsx` a `app/(public)/layout.tsx`;
- nová `app/(public)/page.tsx`, scoped styly a public error/404/SEO soubory;
- úzké homepage komponenty pod `components/homepage/`;
- server-only orchestrace pod `data-access/` nebo `features/homepage/`;
- component, unit a Playwright testy;
- stavová dokumentace T017.

Seznam je návrh hranice, ne povolení k nesouvisejícím refaktorům.

## Acceptance Criteria

- [x] `/` vrací veřejnou, indexovatelnou server-rendered homepage bez client-side
      datového fetchingu.
- [x] ISR/cache strategie homepage je bezpečně ověřená proti anonymnímu public
      čtení; pokud preflight prokáže nutnost širší změny T014, ticket zůstane
      otevřený a práce se zastaví u popsaného rozhodnutí.
- [x] Hero používá schválený WebP jako jediný priority/LCP obrázek, čitelný overlay
      a responzivní `sizes`/ořez bez deformace.
- [x] Homepage používá public shell, BLACK/GOLD/WHITE tokeny a Inter; nevzniká nový
      paralelní design systém.
- [x] Sportovní, článkové, eventové a partnerské bloky čtou jen existující
      server-only public kontrakty s explicitními limity.
- [x] `MatchPresentation` zůstává jediným zdrojem domácí/hostující prezentace a
      skóre.
- [x] Stav bez zápasů, výsledků, článků a událostí je česky, věcně a bez
      smyšleného obsahu.
- [x] Jedna chyba obsahové domény neshodí ostatní dostupné homepage sekce a
      nezveřejní technický detail.
- [x] Partneři jsou zobrazeni v pořadí Avej VENDING s.r.o., Obec Sosnová,
      VT CREATIVE studio; pouze první dva mají schválený externí odkaz.
- [x] Žádný odkaz nevede na dosud neexistující interní route.
- [x] `/foundation` zůstává `noindex, nofollow` a není v produkční navigaci ani
      sitemapě.
- [x] Homepage metadata, canonical, OG, favicon, robots, sitemap a skutečný
      `SportsOrganization` JSON-LD projdou cílenými testy.
- [x] Desktop i viewporty 320, 390, 768 a 1440 px nemají page-level overflow;
      keyboard, focus, reduced motion a kontrast odpovídají T016.
- [x] Není přidána závislost ani změněna databáze, T014 auditní cesta nebo
      odložený scope.

## Implementovaný výsledek

- `/` používá public shell, schválený hero a sedm launch-critical obsahových
  bloků s pravdivými empty/error stavy;
- public navigace vede jen na homepage a její existující kotvy, aktivní stav se
  odvozuje z route a mobilní menu vrací focus;
- server-only orchestrace načítá nastavení, dva zápasové řezy, články, události a
  partnery paralelně s explicitními limity a injektovaným časem;
- veřejné repository funkce používají samostatný anonymní Supabase klient pouze s
  publishable key; cookie/session klient a auditní cesta zůstaly beze změny;
- homepage data používají Next.js Data Cache s revalidací 300 sekund; data-backed
  build dostane anonymní lokální konfiguraci po startu Supabase. Pozdější review
  opravilo v T018 původní neplatný předpoklad runtime obnovy chybějících
  build-time `NEXT_PUBLIC_*` hodnot;
- partnerský adapter mapuje pouze tři schválené slugy na lokální assety a dvě
  potvrzené externí URL;
- `/` má route metadata, absolutní canonical, Open Graph asset a omezený
  `SportsOrganization` JSON-LD; favicony jsou v root metadata, `robots.txt`
  blokuje interní cesty a sitemap obsahuje pouze `/`;
- `/foundation` zůstává interní `noindex, nofollow` route a public 404/error stav
  používá stávající shell.

## Lokální Quality Gate

- cílený Prettier: **PASS**;
- celý repozitář s `--end-of-line auto`: **PASS**;
- výchozí `npm run format:check`: **NEPROŠLO lokálně** — označilo 33 dříve
  existujících CRLF souborů mimo změny T017; cílená kontrola všech změněných
  formátovatelných souborů prošla;
- ESLint: **PASS**;
- TypeScript: **PASS**;
- Vitest: **46 PASS**, 3 volitelné vzdálené testy **SKIPPED** bez public env;
- production build: **PASS**; s anonymním public kontraktem je `/` staticky
  předrenderovaná s revalidací 5 minut. Tato původní T017 kontrola neověřila
  request z buildu bez `NEXT_PUBLIC_*`; pravdivý missing-env kontrakt a HTTP smoke
  doplňuje T018;
- Playwright nad lokálním read-only mockem public JSON kontraktu: **16/16 PASS**;
- viewporty 320, 390, 768 a 1440 px: **PASS**, bez page-level overflow;
- desktop/mobile screenshot review, keyboard, focus, reduced motion a SEO HTML:
  **PASS**;
- production dependency audit: **0 zranitelností**;
- staged secret scan: **PASS**;
- public bundle scan na `SUPABASE_SECRET_KEY` a admin klienta: **PASS**;
- lokální databázové/RLS E2E: **NOT VERIFIED — environment limitation**; na stroji
  není Docker ani Podman.

## Pull Request a merge evidence

- Pull Request #10: **MERGED**;
- implementační commit: `226a3c5`;
- finální PR head: `583f485`;
- merge commit: `9e593064dfc254cd900e5ae049a21a4fe3a44c86`;
- finální PR CI `33934821941`: **PASS** — formát, lint, TypeScript, všechny
  env-enabled testy, dependency audit, secret scan, čistý Supabase start,
  anonymní public env, build, database lint, Advisors, pgTAP/RLS a Playwright;
- post-merge CI `33935192984`: **PASS** pro přesný merge commit, včetně
  databázových, RLS a E2E regresních kontrol;
- tím je skutečný čistý Supabase/RLS průchod potvrzen v CI, i když lokálně není
  Docker/Podman runtime.

## Známé post-merge follow-upy

Automatizované review PR #10 zaznamenalo tři P2 nálezy, které finální
dokumentační commit nezměnil a stávající CI scénáře je nekontrolují:

- dostupný cover publikovaného článku se v homepage kartě nevykreslí;
- header logo i hero obrázek používají preload zároveň, přestože hero má být
  jediný image preload/LCP kandidát;
- `connection()` nemůže po buildu obnovit chybějící staticky referencované
  `NEXT_PUBLIC_*` hodnoty; dokumentovaný runtime-only fallback proto není platný.

Merge a CI Definition of Done T017 jsou splněné, takže T017 zůstává `DONE`.
Nálezy jsou transparentně převedené do samostatného launch-critical T018 a musí
být vyřešeny před přidáním dalších F4 rout.

## Požadované kontroly

- cílený Prettier a celý repozitář s dokumentovaným Windows EOL postupem;
- `npm run lint`;
- `npm run typecheck`;
- `npm test` včetně deterministických testů výběru homepage dat a error isolation;
- `npm run build`;
- `npm run test:e2e` pro `/`, mobile menu, skip link, empty states a SEO výstupy;
- `npm run security:dependencies`;
- staged `npm run security:secrets`;
- kontrola, že public bundle neobsahuje `SUPABASE_SECRET_KEY` ani admin klienta;
- anonymní read-only ověření public filtrů, pokud jsou dostupné bezpečné public
  environment proměnné;
- desktop/mobile screenshot review 320, 390, 768 a 1440 px;
- keyboard, focus, reduced-motion, contrast a page-level overflow walkthrough;
- HTML kontrola metadata, canonical, Open Graph, JSON-LD, robots a sitemap.

## Rizika a mitigace

| Riziko | Mitigace |
|---|---|
| Homepage zveřejní draft nebo interní data | explicitní filtry v repository + RLS + anonymní integrační test |
| Request-scoped klient znemožní bezpečné ISR | cache preflight; při potřebě širší změny STOP a samostatné rozhodnutí |
| Prázdná databáze vyvolá falešný obsah | povinné empty states, žádné fixture jako produkční data |
| Detailní routy ještě neexistují | nezobrazovat mrtvé CTA; odkazy přidat s route ticketem |
| Hero zhorší LCP nebo čitelnost | jeden priority obrázek, `sizes`, overlay a viewport QA |
| Partner logo nebo URL se přiřadí chybně | uzavřená mapa schválených slugů a žádný fallback pro neznámé položky |
| Globální odstranění `noindex` zveřejní interní route | route-specific metadata test pro `/foundation` a interní cesty |
| Chybí finální canonical host | validovaný env kontrakt; produkční hodnotu dodat před F9 |

## Odhad

Při zachování rozsahu přibližně jeden až dva pracovní dny včetně testů, vizuálního
QA a review. T017 samo neuzavírá celý F4 ani launch; musí následovat vybrané
veřejné routy, launch QA a produkční konfigurace.

## Definition of Done

T017 lze označit jako `DONE` pouze po schváleném merge, zeleném finálním PR CI a
zeleném post-merge CI. Lokální kontrola, PR CI ani vizuální screenshot samostatně
nenahrazují ostatní důkazy. Tyto podmínky jsou splněné; T017 je `DONE`.

## STOP point

T017 je uzavřený s evidovanými follow-upy. Rozsah T018 vlastník následně
samostatně schválil; jeho implementace a governance stav jsou vedené v
`docs/T018_MVP_HOMEPAGE_HARDENING.md`.
