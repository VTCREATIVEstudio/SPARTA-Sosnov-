# T024 — Veřejné zápasové stránky

**Fáze:** F4-F · **Stav:** DONE
**Základ:** `main` / `origin/main` `6d547d8f2032ffa9bc3eb2e4fbbb644b85ffa316`

## Cíl a routy

Zpřístupnit veřejný program a výsledky zápasů nad jediným autoritativním
modelem `matches`:

- `/zapasy` — omezený seznam všech nadcházejících veřejných zápasů a posledních
  ověřených výsledků;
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
- Nejvýše 5 posledních výsledků v oddělené sekci a odkazy z veřejných match
  panelů na detail zápasu.
- Veřejná poznámka pouze v detailu; veřejný odkaz na tým pouze tehdy, pokud jeho
  stránka existuje pro aktuální aktivní týmovou sezonu.
- Cílené unit, data-access, component a Playwright testy pro stavy, SEO,
  přístupnost a responzivitu.

## Mimo rozsah

CMS, administrace a editace zápasů; změny RLS politik a seed; tabulka,
statistiky hráčů, sestavy, match events, galerie či články; externí sportovní
API; nové dependencies; kontaktní formulář a analytics. Pro zachování historie
je výslovně schválená jedna úzce omezená DB migrace: anonymní read RPC a check
constraint rezervovaného match slugu. Migrace před omezením přejmenuje případný
existující slug `archiv` na `zapas-<32 hex znaků UUID>` s deterministickým
číselným suffixem pouze při kolizi. Zápas ani jeho data nemaže. Původní URL
`/zapasy/archiv` nelze přesměrovat na detail, protože ji obsazuje statická routa
archivu; dotčený zápas zůstává dostupný pod novým slugem v seznamu/archivu.
RLS tabulkové politiky se nerozšiřují. Navazující T024-F2 migrace ukládá čtyři
historické názvy přímo na `matches`; detail životního cyklu je v části
„Historická dostupnost a neměnnost“.

## Znovupoužitelná architektura

- `data-access/matches.ts`: `getPublicMatches()` a `getPublicMatchBySlug()`;
  validované vstupy, omezený `get_public_matches` RPC read contract, veřejné
  filtry, bezpečné chyby a stránkování.
- `features/matches/match-presentation.ts`: `MatchPresentation` a
  `createMatchPresentation()`.
- `features/matches/match-public-presentation.ts`: veřejné prezentační DTO bez
  UUID, `clubSide`, interních ID a databázového payloadu; přenáší pouze
  `public_note` jako veřejnou poznámku zápasu.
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

`get_public_matches` vrací jen explicitní allowlist prezentačních sloupců z
veřejného zápasu a jeho souvisejících řádků. Filtruje `matches.is_public` a
běží jako `SECURITY DEFINER` s prázdným `search_path`; `EXECUTE` dostává pouze
role `anon`. Přímé RLS politiky se nemění. RPC vrací snapshotové klíče
`team_name_snapshot`, `opponent_name_snapshot`, `season_name_snapshot` a
`competition_name_snapshot`, které odpovídají strict Zod kontraktu v
`data-access/matches.ts`. Snapshot názvu sezony je povinný; season slug a venue
kontext zůstávají samostatnými relačními údaji.
RPC vrací serverem oříznutou stránku nejvýše 100 záznamů a přesný celkový
počet; stránkovací offset je omezen na jeden milion řádků.

Slug `archiv` je rezervovaný na dvou hranicích: match-specific Zod validace
odmítne detailní vstup a DB check constraint odmítne vytvořit nebo publikovat
zápas s tímto slugem.

## Cache a orchestrace

- Veřejné čtení zůstává `server-only`, anonymní a bez cookies/session.
- Primární zdroj je serverový Supabase query; browser fetch se nepoužívá.
- Cache revaliduje po 300 sekundách, s explicitními klíči a tagy pro zápasy,
  soutěže a týmové sezony.
- Přehled přijímá deterministický `now` vstup; načítá nejvýše 20 budoucích
  zápasů bez status filtru (včetně odložených a zrušených) a nejvýše 5 posledních
  výsledků paralelně.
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

- [x] Všechny tři routy používají server-only veřejný datový model.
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
- [x] T024 obsahuje databázovou migraci pro omezený veřejný read model,
  rezervovaný slug a bezpečné přejmenování případného staršího `archiv` slugu.
- [x] Před aplikačním rolloutem musí být databázová migrace nasazena a její
  výsledek ověřen; tabulkové RLS politiky a seed se nemění.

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
- **Historická dostupnost:** omezený public RPC čte veřejný zápas i po
  deaktivaci jeho relačních entit; tabulkové RLS politiky zůstávají beze změny.
- **Historická neměnnost názvů:** `matches` ukládá týmový název, název soupeře,
  sezony a soutěžní edice. DB trigger je naplní při vytvoření a průběžně
  synchronizuje při editaci zápasu ve stavu `scheduled`/`postponed`; přechod do
  `played`, `cancelled` nebo `abandoned` hodnoty uzamkne. Pozdější přejmenování
  relačních entit je nemění.
- Terminální zápasy (`played`, `cancelled`, `abandoned`) také uzamknou
  `team_season_id`, `opponent_id`, `competition_edition_id` a `club_side`.
  Změna vztahů by spárovala původní snapshot se současným cizím kontextem;
  změna `club_side` by prohodila význam uloženého home/away skóre.
- **Omezení backfillu:** existující snapshoty se plní z aktuálně dostupných
  autoritativních relací, včetně
  `coalesce(nullif(btrim(team_seasons.name_override), ''), teams.name)`, stejně
  jako trigger při vytvoření či změně neterminálního zápasu. Jde o nejlepší nyní
  dostupný stav; migrace nemůže obnovit název,
  který byl přepsán před zavedením snapshotu. Chybějící FK zdroj migraci zastaví
  a uvede ID dotčených zápasů.
- **DEFERRED / KNOWN RISK:** `venue.name` zůstává aktuální relační hodnota a po
  přejmenování se může historický popisek místa změnit. Snapshot venue není
  součástí T024-F2.
- Neveřejné zápasy nadále filtruje `matches.is_public`; RPC nemění public RLS.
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
- V původním Phase 2E nebyl živý Supabase/RLS přístup ověřen; následný review
  odhalil blokující historické relace a jejich oprava je součástí této revize.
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
- P1: oprava nyní používá úzce allow-listovaný RPC read contract s explicitním
  `is_public` filtrem, prázdným `search_path` a omezeným `EXECUTE` grantem.
  Regresní pgTAP test deaktivuje týmovou sezonu, tým, sezonu, soupeře, soutěžní
  ročník i venue a ověřuje zachování historického zápasu i přímého RLS omezení.
- P2: budoucí seznam je omezen na 20 záznamů, ale zahrnuje každý status; UI tak
  zpřístupňuje i budoucí odložené a zrušené zápasy.
- P2: detail zobrazuje validní poločasové skóre, pokud je zápas odehraný a obě
  hodnoty jsou k dispozici.
- P2: T024 fixture před startem smaže sdílený `.next` výstup vytvořený předchozím
  CI buildem, aby test nečetl jeho zastaralou cache. Pomocný startovací proces
  po skončení obnoví původní soubory generovaných typů.
- Verze veřejných match cache jsou zvýšeny, aby starý serializovaný tvar
  `nextMatch` nemohl po této změně vyvolat chybu v overview ani sitemap.
- CI run `36423208320` je ověřen jako SUCCESS včetně obou dedikovaných T024 E2E
  kroků; tato změna nadále zachovává oba samostatné Playwright configy.

## Phase 3.2 — snapshot contract a terminální vztahy

- RPC klíče všech čtyř názvových snapshotů odpovídají strict
  `publicMatchPageSchema`; pgTAP hlídá přítomnost správných a absenci starých
  aliasů a integrační test vede odpovídající payload parserem a mapperem.
- Rename regression fixture mění skutečného soupeře připojeného k
  `t024-snapshot-contract`.
- Backfill i trigger používají `nullif(btrim(name_override), '')`; pgTAP ověřuje
  fallback pro whitespace-only override.
- pgTAP ověřuje neměnnost tří vztahových FK a `club_side` pro `played`,
  `cancelled` i `abandoned`.
- T024 bylo po merge PR #23 a post-merge CI uzavřeno jako `DONE`; tento stav je
  dokumentační evidence skutečného stavu `main`.

## Phase 4 — post-merge closeout

- Pull Request #23 byl po explicitním schválení vlastníka squash-mergeován jako
  `6d547d8f2032ffa9bc3eb2e4fbbb644b85ffa316`.
- Post-merge CI `36466056473` na přesném merge SHA skončilo **SUCCESS**.
- Fresh Codex review aktuálního HEAD neoznámilo nové major issues.
- Všechna review vlákna jsou vyřešená; unresolved review threads: **0**.
- T024 je `DONE`; tento closeout nemění aplikační kód, migrace, RLS, seed ani
  dependencies.

## Rozdělení práce

1. Bezpečné DTO, sezonní relační label, cache/orchestrace základ a cílené unit
   testy (Phase 2A).
2. `/zapasy` přehled a jeho stavy/SEO.
3. Detail zápasu, 404, canonical a status/score prezentace.
4. Archiv s pagination, ověřenými filtry a sitemap rozhodnutím.
5. Cílené a plné CI, accessibility/responsive QA, review a samostatný stop point
   před jakýmkoli merge.
