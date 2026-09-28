# T024 — Veřejné zápasové stránky

**Fáze:** F4-F · **Stav:** REVIEW
**Základ:** `main` / `origin/main` `627d768df1055888a7329301fd59f723689f5774`

## Cíl a routy

Zpřístupnit veřejný program a výsledky zápasů nad jediným autoritativním
modelem `matches`:

- `/zapasy` — nejbližší zápasy a poslední ověřené výsledky;
- `/zapasy/[match-slug]` — detail jednoho veřejného zápasu;
- `/zapasy/archiv` — historické zápasy se server-side stránkováním.

Stránky používají existující public shell a datovou vrstvu. Nevytvářejí další
zdroj výsledků ani duplicitní sportovní model.

## Scope

- Server-first seznam, detail a archiv, s pravdivými empty, loading a error stavy.
- Bezpečný prezentační DTO pro UI bez interních UUID a databázových polí.
- `MatchPresentation` zůstává jediným autoritativním kontraktem pro home/away a
  skóre; UI tyto hodnoty znovu neinterpretuje.
- Omezené a deterministicky řazené dotazy, 300s cache a explicitní cache tags.
- Route-specific metadata, canonical, indexace/sitemap podle ověřené veřejné
  dostupnosti a skutečných dat.
- Cílené unit, data-access, component a Playwright testy pro stavy, SEO,
  přístupnost a responzivitu.

## Mimo rozsah

CMS, administrace a editace zápasů; DB migrace, změny RLS nebo seed; tabulka,
statistiky hráčů, sestavy, match events, galerie či články; externí sportovní
API; nové dependencies; kontaktní formulář a analytics. Případná prokázaná
launch-critical potřeba se popíše a oddělí; v rámci tohoto scope se neschvaluje
databázová ani bezpečnostní změna.

## Znovupoužitelná architektura

- `data-access/matches.ts`: `getPublicMatches()` a `getPublicMatchBySlug()`;
  validované vstupy, explicitní select, veřejné filtry, bezpečné chyby a
  stránkování.
- `features/matches/match-presentation.ts`: `MatchPresentation` a
  `createMatchPresentation()`.
- `features/matches/match-public-presentation.ts`: veřejné prezentační DTO bez
  UUID, `clubSide`, interních ID, `public_note` a databázového payloadu.
- `features/matches/matches-data.ts` a `matches-cache.ts`: server-only
  orchestrace, deterministické časové vstupy a 300s cache základ.
- Anonymní cookie-free Supabase client, existující RLS, public shell, UI stavy,
  paginační kontrakt a validované site URL.

## Datové a prezentační zásady

### Home/away

`club_side` vstupuje do `createMatchPresentation()` v data-access vrstvě.
Prezentační DTO dostává již vypočtené `homeTeam`, `awayTeam` a stranu klubu z
`MatchPresentation`; komponenta nedostává `clubSide` a nesmí domýšlet pořadí.
U každé strany je `isClub` připraveno serverem z hodnoty vrácené
`MatchPresentation`.

### Status a skóre

Povolené statusy podle schématu jsou `scheduled`, `played`, `postponed`,
`cancelled` a `abandoned`.

- Skóre se zobrazuje pouze při `played` a pouze když ho
  `MatchPresentation` vyhodnotí jako validní. Jinak je `score: null`.
- `played` bez obou nezáporných celočíselných hodnot je neplatný záznam a
  `MatchPresentation` jej odmítne.
- Neodehrané, odložené, zrušené a nedohrané zápasy nesmí zobrazovat skóre ani
  odvozený výsledek.
- Datum a čas vychází výhradně z validovaného `kickoff_at`; UI nesmí doplnit
  odhadovaný čas.

### Veřejné DTO

`PublicMatchPresentationDto` obsahuje slug, status, `kickoffAt`, sezonní kontext
bez ID, název soutěže, home a away stranu, validní skóre nebo `null`, veřejný
název/slug týmu a název venue s veřejně dostupným městem. Adresa venue se
nezobrazuje, dokud její public dostupnost nebude samostatně doložena.

DTO neobsahuje match/team/team-season/opponent/competition-edition/venue UUID,
`clubSide`, externí identifikátory, neveřejné poznámky ani jiné databázové
sloupce. UUID zůstávají uvnitř serverového data-access DTO a nikdy se
nepředávají prezentačním komponentám.

Sezonní název a slug se načítají v rámci stejného relačního selectu přes
`competition_edition → season`; nevzniká N+1 query. Pokud veřejná RLS skryje
archivní sezonu, hodnota zůstane `null` a nesmí se odvozovat z názvu soutěže.
Přístupnost takových historických zápasů přes současné RLS je ověřovací riziko
před archivní routou.

## Cache a orchestrace

- Veřejné čtení zůstává `server-only`, anonymní a bez cookies/session.
- Primární zdroj je serverový Supabase query; browser fetch se nepoužívá.
- Cache revaliduje po 300 sekundách, s explicitními klíči a tagy pro zápasy,
  soutěže a týmové sezony.
- Přehled přijímá deterministický `now` vstup; nejbližší zápas a poslední
  výsledek načítá paralelně s limitem jednoho řádku pro každý řez.
- Každý list má validované stránkování a stabilní pořadí. Archiv nepoužívá
  neomezené načtení ani klientskou paginaci.
- Používá se současný projektový `unstable_cache` 300s vzor. Lokální Next.js
  16 dokumentace doporučuje migraci na `use cache`; plošná migrace vyžaduje
  `cacheComponents` a není součástí T024 bez samostatného rozhodnutí.

## SEO

- /zapasy je indexovatelná pouze při skutečném veřejném zápasu; prázdný
  výsledek nebo chyba jsou noindex,follow.
- Prázdný archiv zachovává základní canonical a je noindex,follow.
- Archivní stránka 2+ má canonical vlastního page URL a je noindex,follow;
  invalidní, out-of-range a chybové stavy jsou noindex,follow bez canonical.
- Sitemap přidává /zapasy pouze při skutečném veřejném obsahu; archiv a
  pagination zůstávají mimo sitemap.
- Detailní zápasy zatím v sitemap nejsou. Stávající query vrací celý relační
  DTO; úplné načtení historie by vyžadovalo účelový bounded slug-only kontrakt.
- SportsEvent JSON-LD je vynecháno, dokud nebude schválen structured-data
  kontrakt založený na ověřených polích.

- Každá route má konkrétní title, description a canonical podle validované
  `SITE_URL` konfigurace.
- Detail validního veřejného zápasu může být indexovatelný; neplatný nebo
  neveřejný slug vrací HTTP 404.
- Indexace prázdného seznamu a prázdného archivu musí být výslovná a testovaná.
- Sitemap zahrnuje jen ověřené veřejné a indexovatelné URL v rámci omezeného
  načtení. Archiv se automaticky nezařazuje.
- `SportsEvent` JSON-LD se přidá pouze při splnění schématu skutečnými
  ověřenými hodnotami; jinak se vynechá.

## Accessibility a responsive

- Viewporty 320, 390, 768 a 1440 px; bez horizontálního přetečení stránky.
- Interaktivní cíle alespoň 44 × 44 px, viditelný focus a plné ovládání
  klávesnicí.
- Sémantické nadpisy a seznamy, přístupné statusy, empty/error/loading stavy.
- Dlouhé názvy týmů, soutěží a venue se bezpečně zalamují.
- Barvy a typografie používají schválené tokeny a kontrast public foundation.

## Acceptance criteria

- [x] Všechny tři routy používají existující server-only veřejný datový model.
- [x] UI používá výhradně `MatchPresentation` výsledné home/away a score.
- [x] Prezentační DTO neobsahuje UUID ani neveřejné databázové hodnoty.
- [x] Skóre je zobrazeno jen pro validní `played`; jiné statusy mají `null`.
- [x] Datum/čas je přesně z existujícího `kickoff_at`.
- [x] Sezonní a soutěžní kontext je načítán bez N+1; nedostupný kontext se
  nedohaduje.
- [x] Archiv má server-side stabilní stránkování s omezením velikosti stránky.
- [x] Data cache používá 300s revalidaci; žádný neomezený list ani primární
  client fetch.
- [x] Detail invalidního/neveřejného slugu vrací 404; empty/error/loading stavy
  jsou bezpečné a přístupné.
- [x] SEO metadata, canonical, sitemap a indexace jsou ověřené na routách.
- [x] 320/390/768/1440 px, keyboard/focus, touch targety, dlouhé texty a overflow
  projdou cíleným QA.
- [x] Nevznikla migrace, změna RLS/seed, nová dependency ani scope mimo ticket.

## Testovací plán

- Unit: mapper pro `scheduled`, `played`, `postponed`, `cancelled`, obě strany,
  nulování neplatného skóre, absence UUID a deterministický výběr vůči `now`.
- Data-access: public allowlist, nested sezonní vztah bez N+1, filtry, validace,
  stabilní řazení a stránkovací limity.
- Component: každý status, home/away, dlouhé názvy, empty/error/loading.
- Route/E2E: detail 404, metadata/canonical, sitemap, stránkování archivu,
  keyboard, 44px cíle a viewporty bez overflow.
- Full CI na GitHubu: lint, TypeScript, Vitest, production build, čistý
  Supabase/RLS a Playwright E2E.

## Známá rizika

- Aktuální databáze nemá ověřené zápasy; neprázdný produkční obsah nelze
  předstírat ani ověřit bez skutečných publikovaných dat.
- `matches_public_read` dovoluje veřejné zápasy podle `is_public`, zatímco
  `team_seasons`, `teams`, `opponents` a `competition_editions` mají vlastní
  active-only RLS. Archivní `!inner` relace proto mohou po archivaci závislého
  záznamu odstranit veřejný zápas z výsledku. `matches` neukládá snapshoty
  názvu týmu, soupeře, soutěže ani sezony. Oprava vyžaduje schválený public
  historical read contract; samotná změna aplikačního selectu nemá z čeho
  bezpečně sestavit chybějící názvy.
- Starý `PublicMatchDto` stále obsahuje UUID pro interní data-access a homepage
  kompatibilitu. Nové routy musí používat výhradně nové prezentační DTO.
- Next.js 16 nahrazuje `unstable_cache` direktivou `use cache`; migrace je
  samostatné rozhodnutí, protože ovlivňuje konfiguraci caching napříč projektem.

## Phase 2E — závěrečná integrační kontrola

- Výsledek: REVIEW; implementace je připravena k PR. Kontrola proběhla na čisté
  kopii staged stromu, bez zásahu do Supabase nebo produkčních dat.
- `npm run format:check` (cílený Prettier), `npm run lint`,
  `npm run typecheck` a `npm test`: PASS. Vitest: 36 souborů, 144 testů prošlo,
  4 přeskočeny; 1 soubor přeskočen.
- `npm run build` s chybějící veřejnou Supabase konfigurací: PASS.
- T024 Playwright: 10/10; chybějící public env: 1/1; doplňující foundation a
  navigační/responsive kontroly: 3/3. Pokryty jsou HTTP 404, canonical/robots,
  sitemap, list/detail/archive, stránkování, klávesnice, touch targets a
  viewporty 320/390/768/1440 px.
- `npm run security:secrets` a produkční dependency audit: PASS, 0 zranitelností.
  Kompletní audit vývojových závislostí hlásí 1 existující high advisory
  `js-yaml` (`GHSA-2883-xcg3-v3hh`); změna závislostí je mimo schválený scope.
- Živý Supabase/RLS přístup nebyl ověřen: v prostředí není Supabase konfigurace;
  Docker/Supabase testy nebyly spuštěny. Dostupnost historických season vztahů
  proto zůstává výše uvedeným integračním rizikem.
- Detailní URL zůstávají mimo sitemap, dokud nebude navržen omezený slug-only
  datový kontrakt. `SportsEvent` JSON-LD zůstává vynecháno bez ověřených dat.
- Odstraněn route-level loading boundary, který mohl předčasně streamovat detail
  před odpovědí 404; loading stav přehledu je nyní lokální pro jeho stránku.
  Navigace označuje aktivní zápasy i v podřízených routách a layout byl upraven
  podle ověřeného 768px overflow testu.

## Phase 3.1 — PR review follow-up

- P2: zápasový přehled nyní odkazuje na archiv přes přístupný odkaz s existujícím
  design-system stylem a minimální dotykovou výškou.
- P2: povinný CI workflow musí spouštět T024 fixture i missing-env Playwright
  konfigurace vedle výchozí E2E sady.
- P1: nevyřešeno bez rozhodnutí vlastníka. Bezpečné varianty jsou úzce
  allow-listovaný, paginovaný RPC read contract s explicitním `is_public`
  filtrem a omezeným `EXECUTE` grantem, nebo uložené snapshoty veřejných názvů
  v samostatném read modelu s migrací, backfillem a definovanou synchronizací.
  Přímé rozšíření anonymního čtení archivních tabulek by vystavilo více sloupců
  a není doporučenou variantou. Regresní DB test musí v transakci archivovat
  sezonu/edition/soupeře u `is_public` zápasu a ověřit, že veřejný read contract
  zachová jen schválená prezentační pole; současná relace nesmí být označena
  jako průchozí pro historický záznam.

## Rozdělení práce

1. Bezpečné DTO, sezonní relační label, cache/orchestrace základ a cílené unit
   testy (Phase 2A).
2. `/zapasy` přehled a jeho stavy/SEO.
3. Detail zápasu, 404, canonical a status/score prezentace.
4. Archiv s pagination, ověřenými filtry a sitemap rozhodnutím.
5. Cílené a plné CI, accessibility/responsive QA, review a samostatný stop point
   před jakýmkoli merge.
