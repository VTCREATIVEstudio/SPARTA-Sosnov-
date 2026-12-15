# SPARTA SOSNOVÁ — IMPLEMENTATION PLAN

**Verze:** 1.0 — aktivní implementační plán
**Fáze:** Implementace po dokončení F0
**Stav:** APPROVED — aktivní implementační plán
**Datum:** 24. 8. 2026

---

> **Tento dokument je implementační plán odvozený ze schválené technické architektury `TECHNICAL_ARCHITECTURE.md` v1.1. Nemění architekturu; rozpracovává pouze způsob její implementace.**

Tento dokument není produkční implementace. Nevytváří ani neschvaluje produkční kód, databázové migrace, React komponenty, API, CSS, Supabase projekt nebo Vercel deployment.

---

## 1. Executive Summary

Implementace proběhne postupně od opakovatelného technického základu přes bezpečná autoritativní data a designový systém k veřejnému webu, CMS, reálnému obsahu, ověření kvality a produkčnímu spuštění.

Základní princip pořadí je:

```text
F1 foundation
→ F2 databáze, Auth, RLS, Storage a datové kontrakty
→ F3 tokeny, přístupné UI základy a layouty
→ F4 veřejný web
→ F5 CMS
→ F6 reálný obsah a vazby
→ F7 quality hardening
→ F8 acceptance/regresní test
→ F9 produkční provoz
```

Nejde o implementaci „stránku po stránce“ bez základů. Nejdříve vznikne jediný bezpečný datový zdroj, role a ochrany médií; až poté se nad ním vytvářejí public routy a administrace. Výsledkem má být malý, udržitelný full-stack monolit se společným modelem pro návštěvníky i administrátory.

### Schválené dvouetapové vydání od T029

Po dokončení veřejných tras F4 se nejprve vydá veřejné MVP a následně plná
platforma s CMS. T029 zůstává BLOCKED do odstranění bezpečnostních nálezů,
doplnění schváleného obsahu, hostingu a opakování veřejného Quality Gate.
Před plným F5/F6 může pověřený technický správce jednorázově vložit skutečný
obsah podle [`docs/T029_PUBLIC_CONTENT_INTAKE.md`](docs/T029_PUBLIC_CONTENT_INTAKE.md):
ověřený zdroj, dry-run, schválené preview, samostatné schválení produkčního
zápisu a kontrola po vložení. Zápasy se ručně ověřují na `fotbal.cz`; články
a fotografie dodají admin a zpravodaj. Nevzniká automatická sportovní integrace.
Vlastník bude spravovat DNS, Supabase a budoucí hosting; konkrétní doména,
hostingový účet a produkční prostředí zatím nejsou potvrzené.

Po prvním vydání se dokončí F3 admin shell, F5 CMS a F6 plná obsahová správa;
v této druhé etapě se doplní vazba článek–galerie a přístupný prohlížeč
fotografií. F7–F9 pak ověří a vydají kompletní web. Rozhodovací a produkční
stop body zůstávají stejné pro obě vydání. Pro F5 je zvolen model, v němž
Content a Sports Administrator publikují pouze ve své oblasti a změny cíleně
invalidují odpovídající veřejné stránky. Pro audit log je plánovaná retence
24 měsíců; provozní a právní vlastník ji musí potvrdit před produkčním CMS.

---

## 2. Implementation Principles

1. **Architektura v1.1 je závazná.** Tento plán ji nesmí reinterpretovat ani nahradit novým stackem, modelem nebo scope.
2. **Jedna věc, jeden zdroj.** Výsledek je v `matches`, ne na více stránkách; kontakt je v `site_settings`; média jsou v `media_assets`; týmová historie je v `team_seasons` a memberships.
3. **Závislosti před UI.** Nevytvářet admin formulář, dokud příslušné tabulky, constraints, RLS a testy nejsou hotové.
4. **Security by default.** Každá nová tabulka začíná s RLS; každá mutace má serverové ověření a capability check; každý upload má Storage policy a validaci.
5. **Public je server-first.** Kritické veřejné stránky používají SSR/ISR podle architektury. Client component vzniká jen pro potřebnou interakci.
6. **MVP je pevné.** Není povoleno přidat mikroservisy, Redis, GraphQL, realtime, queue, externí CMS, page builder, samostatný backend, sportovní API ani enterprise službu bez nového explicitně schváleného důvodu.
7. **Žádná vymyšlená produkční data.** Vývoj používá syntetická a jasně označená testovací data; F6 zpracuje jen klubem dodaná a schválená data.
8. **Archivy místo ztráty historie.** U sportovních a publikovaných dat se priorizuje změna stavu/archivace. Hard delete je úzká, chráněná operace.
9. **Přístupnost a výkon nejsou poslední krok.** Vstupují do definice komponent, rout, dotazů, médií a testů v každé relevantní fázi.
10. **Malé dávky se zpětnou vazbou.** Každá fáze končí ověřitelným Quality Gate. Další fáze nezačne bez splnění nebo výslovně zaznamenané výjimky.

---

## 3. Source of Truth & Document Hierarchy

### 3.1 Hierarchie

| Priorita | Dokument | Použití v implementaci |
|---:|---|---|
| 1 | `TECHNICAL_ARCHITECTURE.md` v1.1 | závazný stack, databázový model, routy, role, RLS, storage, provoz, Quality Gate |
| 2 | `MASTER_PROJECT_BRIEF.md` | pravidla práce, fáze, change control, zákaz skrytých předpokladů |
| 3 | `Project_Specification.md` | produktový scope, MVP a nefunkční požadavky |
| 4 | `Website_Structure.md` | veřejné URL, navigace, obsahové vztahy a priority |
| 5 | `ADMIN_CMS_SPECIFICATION.md` | moduly CMS, workflow, formuláře, role a použitelnost |
| 6 | `Design_System.md` | tokeny, UI pravidla, responzivita, accessibility a stavy |
| 7 | `BRAND_GUIDELINES.md` | logo, typografie, fotografie, tón a brand governance |

Pokud specializovaný dokument odporuje schválené architektuře, implementace se nezastavuje skrytým vlastním rozhodnutím. Vznikne `IMPLEMENTATION OPEN QUESTION` podle §23.

### 3.2 Schválené neměnné implementační hranice

- Next.js App Router + React + TypeScript v jednom full-stack projektu.
- Supabase PostgreSQL, Auth a Storage; Vercel pro hosting; GitHub pro verze a CI.
- Public i `/admin` používají stejné autoritativní zdroje dat.
- `team → team_season → player_team_membership → player` zachovává historii.
- Zápas používá `team_season`, `opponent`, `club_side`, `home_score`, `away_score`; UI používá datový kontrakt `MatchPresentation`.
- `/zapasy` obsahuje nadcházející zápasy, výsledky i archiv. Neexistuje `/vysledky` ani entita `results`.
- `/kontakt` je jediná obsahová kontaktní stránka; `/klub/kontakt` případně provede 308 redirect.
- Role jsou jen Super Administrator, Content Administrator a Sports Administrator s capability-based authorization a RLS.
- `club-originals` je privátní, `club-public` obsahuje optimalizované veřejné varianty.
- Statistiky jsou jen základní a ověřené; externí API, automatická synchronizace a event-based engine jsou post-MVP.

---

## 4. Implementation Phases

| Fáze | Cíl | Hlavní výstup | Hlavní závislost |
|---|---|---|---|
| F0 — Audit & Architecture | dokončeno | schválený `TECHNICAL_ARCHITECTURE.md` v1.1 | — |
| F1 — Project Foundation | opakovatelný, bezpečný základ projektu | funkční repo, CI a vývojová pravidla | schválení tohoto plánu |
| F2 — Database & Backend | autoritativní data, identita a permissions | migrační plán, DB model, Auth/RLS/Storage a datové kontrakty | F1 + resolved OQ-03/OQ-04/OQ-05/OQ-07 |
| F3 — Design System Implementation | přístupné a konzistentní UI základy | tokens, primitives, public layout, admin shell | F1 + schválené finální brand assets; pro datové stavy syntetické fixtures |
| F4 — Public Website | kompletní indexovatelný veřejný MVP | schválené public routy nad F2 daty | F2 + F3 |
| F5 — Admin / CMS | bezpečná běžná správa bez programování | role-based CMS moduly a workflow | F2 + F3 + F4 datové contracts |
| F6 — Content & Integration | reálný a vzájemně propojený obsah | schválená produkční data, média a SEO metadata | F4 + F5 + klubové podklady |
| F7 — Quality | hardening nefunkčních požadavků | performance, security, SEO, accessibility a recovery report | F4–F6 |
| F8 — Testing | finální acceptance a regresní jistota | test report, release readiness | F7 |
| F9 — Production Deployment | kontrolované ostré spuštění | doména, provoz, monitoring, handover | F8 + provozní vstupy |

---

## 5. Detailed Phase Plans

### 5.1 F1 — Project Foundation

**INPUT**

- schválený `TECHNICAL_ARCHITECTURE.md` v1.1;
- schválený `IMPLEMENTATION_PLAN.md`;
- přístup k prázdnému Git repozitáři nebo explicitně určenému existujícímu repozitáři.

**TASKS**

1. Založit jeden Next.js projekt s App Routerem a TypeScriptem; nepřidávat druhou aplikaci ani samostatný server.
2. Nastavit základní strukturu podle architektury: `app/(public)`, `app/admin`, `features`, `components/ui`, `components/club`, `data-access`, `lib`, `supabase`.
3. Založit Git historii, `.gitignore`, branch/PR pravidla a chránit hlavní větev podle možností hostingu repozitáře.
4. Definovat environment schema a šablonu `.env.example` bez hodnot/secretů. Oddělit veřejné proměnné od serverových a prostředí local/preview/production.
5. Nastavit lint, formátování, typecheck a produkční build jako lokální i CI příkazy.
6. Založit testovací základ: unit/integration framework, React component test tooling a E2E nástroj; přidat jen minimální konfiguraci a jeden ověřovací test pro každý typ.
7. Nastavit GitHub Actions pro instalaci, lint, typecheck, build, relevantní testy a dependency/security scan.
8. Připravit stručné `README`: lokální start, požadované proměnné, běžné příkazy, pravidla test dat a zákaz commitování secretů.
9. Vytvořit základní error boundary/not-found koncept a redigované strukturované serverové logování. Do logu nepatří tokeny, hesla, těla formulářů ani zbytečné osobní údaje.
10. Zapsat seznam každé nové runtime/dev dependency, účel, alternativu a proč je přiměřená.

**Povolené minimální implementační závislosti a důvod**

| Oblast | Plánovaná volba | Důvod | Co vědomě nepřidat |
|---|---|---|---|
| lint | Next.js/ESLint baseline | statická kontrola TypeScriptu a Reactu v jednom kroku | samostatný komplexní lint orchestrátor |
| formátování | Prettier | jednotný diffs a nízký počet sporů o styl | více formatterů nebo git hook framework bez potřeby |
| unit/integration | Vitest | rychlé TS testy pro doménovou logiku a serverové moduly | druhý unit test runner |
| React komponenty | Testing Library | testuje přístupné chování uživatele místo interní implementace | snapshot-only strategii |
| E2E | Playwright | prohlížečové scénáře, role matrix a responzivní smoke testy | druhý E2E nástroj |
| validace vstupů | jedna schema knihovna, doporučeně Zod | jednotná serverová i klientská validace formulářů/dat | více konkurenčních validačních knihoven |

Výběr těchto nástrojů je omezený na implementační kvalitu; nemění schválenou aplikační architekturu. Pokud některý nástroj není kompatibilní s aktuálně zvolenou podporovanou verzí Next.js, řeší se přes `IMPLEMENTATION OPEN QUESTION`, ne náhradou stacku bez záznamu.

**OUTPUT**

- opakovatelně spustitelný prázdný Next.js/TypeScript projekt;
- CI baseline a povinné lokální příkazy;
- environment dokumentace bez secretů;
- testovací skeleton a bezpečnostní baseline;
- README a dependency decision log.

**DEPENDENCIES**

- schválený plán;
- žádná produkční data, Supabase instance ani Vercel deploy nejsou nutné pro dokončení F1.

**RISKS**

- přidání knihoven „pro jistotu“;
- neoddělené proměnné prostředí;
- založení struktury, která později obchází data-access/RLS;
- commit secretu nebo reálných klubových dat.

**ACCEPTANCE CRITERIA**

- projekt používá App Router, React a TypeScript;
- lint, format check, typecheck, build a základní testy běží lokálně i v CI;
- žádný secret ani skutečné klubové údaje nejsou ve verzi;
- struktura odpovídá §6 architektury bez nadbytečné druhé aplikace;
- README umožní novému vývojáři spustit projekt z nulového stavu.

**VERIFICATION**

- čistý checkout → install → lint → typecheck → build → test;
- kontrola `.env.example`, `.gitignore` a secret scan;
- code review dependency logu a struktury složek.

**QUALITY GATE F1**

F2 smí začít až po splnění acceptance criteria F1 a po explicitním záznamu použitých závislostí. Nezakládá se databázové schéma ani produkční infrastruktura před tímto gate.

### 5.2 F2 — Database & Backend

**INPUT**

- dokončené F1;
- schválený model §7 a rozhodnutí §22 `TECHNICAL_ARCHITECTURE.md`;
- definovaný mechanismus pro development/test Supabase bez produkčních dat.

**TASKS**

1. Zavést verzované databázové migrace pouze po dokončení návrhu pořadí v §6 tohoto plánu.
2. Vytvořit tabulky, constraints, indexy a referenční integritu v závislostním pořadí.
3. Založit `profiles`, role, capabilities a `user_roles` navázané na Supabase Auth; hesla ani tokeny nejsou aplikační data.
4. Navrhnout a implementovat capability helper pro RLS policies; běžné CMS zápisy probíhají s uživatelskou session, nikoli service role klíčem.
5. Zapnout RLS na každé aplikační tabulce a definovat explicitní Storage policies pro každý bucket / storage objekt před přidáním public/CMS rout.
6. Založit `club-originals` a `club-public`, jejich policy, bezpečný upload contract a evidenci `media_assets`.
7. Vytvořit malé serverové `data-access` moduly a jasné read/write contracts. Komponenty nesmí stavět kritický SQL dotaz nebo znát service key.
8. Implementovat `MatchPresentation` jako jediný kontrakt pro odvození `homeTeam`, `awayTeam`, skóre, `clubSide` a stavově bezpečný `result`.
9. Přidat syntetická test data jen do development/test prostředí; jejich názvy musí zjevně označit, že nejde o SPARTA Sosnová produkční obsah.
10. Napsat unit/integration/database testy pro constraints, RLS policy a zakázané role.

**OUTPUT**

- opakovatelně vytvořitelné DB schéma a policies;
- ověřené role, RLS a Storage permissions;
- data-access contracts a `MatchPresentation`;
- testované testovací seed mechanismy bez skutečného klubového obsahu.

**DEPENDENCIES**

- F1 Quality Gate;
- schválená rozhodnutí OQ-03 (MVP scope), OQ-04 (role), OQ-05 (datová minimalizace) a OQ-07 (tabulky/statistiky);
- předem dohodnutý přístup k development/test prostředí.

**RISKS**

- chybně zvolená pořadí FK/migrací;
- RLS policy umožní přímou mutaci přes API;
- ztráta historie při nesprávném modelu team–season;
- rozdílný výklad domácí/hostující strany;
- veřejný přístup k originálům médií.

**ACCEPTANCE CRITERIA**

- všechny entity z §6 existují se schválenými vazbami, constraints a indexy;
- anonymní uživatel nevidí drafty, interní metadata ani privátní originály;
- Content Administrator nemění sportovní data; Sports Administrator nemění články/role; Super Administrator má jen explicitně přidělené citlivé capability;
- `MatchPresentation` vrací konzistentní domácí/hostující prezentaci z obou hodnot `club_side`;
- `team_season_statistics` není druhý ruční zdroj výsledku;
- storage upload/čtení/mazání projde policy testy;
- rollback test DB migrace je popsán a ověřen v development/test prostředí.

**VERIFICATION**

- databázové testy pro FK, `CHECK`, unikáty a archive/delete scénáře;
- RLS matrix pro anonym, Content, Sports a Super Administrator;
- testy `MatchPresentation`, public published filteru a media reference checku;
- ruční kontrola, že service role proměnná není v klientském bundle.

**QUALITY GATE F2**

F4/F5 nesmí stavět routu či formulář nad tabulkou bez aktivního RLS, serverové validace a negativního oprávňovacího testu. F3 může pracovat nezávisle nad syntetickými fixtures. Výjimka musí být schválena a časově omezená.

### 5.3 F3 — Design System Implementation

**INPUT**

- F1 foundation;
- syntetické fixtures pro loading, empty, error a datové UI stavy;
- finální brand assets: primární SVG logo, nutné světlé/tmavé varianty, případná ochranná zóna a informace o fontu/licenci.

**TASKS**

1. Definovat tokeny pro barvy, semantické stavy, typografii, spacing 4px scale, radius, borders, shadows, motion, z-index, breakpoints a container.
2. Zapsat CSS variables jako jediný zdroj sdílených vizuálních hodnot; nevkládat opakované náhodné hex/radius/spacing hodnoty do komponent.
3. Ověřit kontrastní matici pro tmavý systém, zlatý akcent, text, focus a semantic states. Nezavést `#777777` pro nutnou informaci bez průkazu kontrastu.
4. Nastavit typography s ověřenou podporou české diakritiky, fallbackem a pouze nutnými řezy/font loading strategií.
5. Zavést mobile-first layout tokeny, page container a content-driven breakpoints.
6. Vytvořit přístupné UI primitives: Link, Button, Input, Select, Textarea, Checkbox, Alert, Dialog, Menu, Table, Pagination, EmptyState, ErrorState a LoadingState.
7. Definovat komponentní stavy default/hover/focus/active/selected/disabled/loading/error/success pouze kde dávají smysl.
8. Vytvořit public layout (header, navigation, footer, skip link, breadcrumbs) a funkční admin shell (sidebar, top bar, content area) bez dekorativních public efektů.
9. Ověřit keyboard navigation, fokus v dialogu/menu, `prefers-reduced-motion`, 44px touch targety a responsive tabulky.

**OUTPUT**

- tokenový systém a přístupné UI primitives;
- public layout a admin shell;
- vizuální testovací checklist pro skutečná dlouhá česká jména, nadpisy a fotografie.

**DEPENDENCIES**

- finální brand assets jsou povinný vstup. Při jejich nedodání se F3 nedokončí; nevytváří se fake logo ani náhradní asset.

**RISKS**

- brand asset chybí či má nejasnou licenci;
- špatný kontrast tmavého UI;
- component API je příliš obecné;
- public vzhled se přenese do produktivního adminu.

**ACCEPTANCE CRITERIA**

- všechny shared hodnoty pocházejí z tokenů;
- UI primitives jsou ovladatelné klávesnicí a mají viditelný focus;
- kontextová kontrastní matice a mobile viewport test jsou zdokumentované;
- public a admin layout jsou vizuálně příbuzné, ale funkčně odlišné;
- žádný náhradní nebo neověřený klubový asset není prezentovaný jako finální.

**VERIFICATION**

- component/a11y testy, keyboard walkthrough a vizuální review s brand assety;
- test dlouhých českých řetězců, malého viewportu, reduced motion a tabulky;
- kontrola tokenů a absence lokálně duplikovaných hodnot v shared komponentách.

**QUALITY GATE F3**

F4/F5 smí používat pouze schválené primitives a tokeny. Nový vizuální pattern musí nejdříve projít design-system review; nesmí vznikat ad-hoc na konkrétní stránce.

### 5.4 F4 — Public Website

**INPUT**

- F2 datová vrstva a public read policies;
- F3 layouts/primitives;
- definované syntetické data pro development/preview; reálný obsah až F6.

**TASKS**

1. Založit public route groups, metadata fallbacky, `not-found`, error states, robots a sitemap kostru.
2. Implementovat routy v pořadí §8 tohoto plánu; nejdříve shared layout a datově nejdůležitější cestu zápasů, ne náhodné samostatné stránky.
3. Pro každou route určit SSR/ISR, cache tagy, public query, canonical a structured-data potřebu podle architektury.
4. Přidat důsledné empty/loading/error states pro žádné zápasy, žádné výsledky, žádné články, prázdné galerie a nedostupné statistiky.
5. Napojit view komponenty na datové contracts; `MatchPresentation` je jediný vstup pro match card/detail a homepage sportovní bloky.
6. Implementovat responzivní tabulky, klávesnicově ovladatelný lightbox/ekvivalent a optimalizované obrázkové sloty.
7. Přidat metadata, canonical, Open Graph a JSON-LD postupně s příslušným obsahem, ne jako neověřený globální boilerplate.

**OUTPUT**

- všechny schválené public routy fungují nad publikovanými/aktivními daty;
- SEO, a11y, performance a UI stavy jsou součástí rout, ne dodatečný seznam;
- žádná veřejná stránka neobsahuje admin operaci nebo nepublikovaná data.

**DEPENDENCIES**

- F2/F3 Quality Gate;
- OQ-09 jen pokud by klub později výslovně schválil kontaktní formulář. Bez něj `/kontakt` zobrazuje pouze centralizované kontaktní údaje.

**RISKS**

- přímé public dotazy obcházející data-access;
- cache vrátí draft nebo zastaralý výsledek;
- zbytečný client JavaScript a přenos originálních fotografií;
- duplicitní URL/canonical nebo jiná interpretace výsledku mezi routami.

**ACCEPTANCE CRITERIA**

- všechny routy z §8 existují s definovaným stavem dat;
- `/zapasy` je jediný hub nadcházejících zápasů, výsledků a archivu;
- `/klub/kontakt` pouze redirectuje na `/kontakt`, pokud je vůbec aktivována;
- kritický obsah je renderován indexovatelně, metadata/canonical odpovídají public datům;
- anonymní návštěvník neuvidí drafty, archivy určené jen adminu ani originály médií;
- routy projdou responsive, keyboard a nejméně základní performance kontrolou.

**VERIFICATION**

- route tests pro 200/404/redirect, public published filtr a empty/error state;
- E2E anonymního návštěvníka pro navigaci, zápas, článek, galerii a kontakt;
- HTML/metadata/sitemap/robots/JSON-LD kontrola na preview;
- mobilní a keyboard checklist se skutečně dlouhými testovacími řetězci.

**QUALITY GATE F4**

F5 nesmí vytvářet CMS modul, dokud jeho odpovídající public data contract a zobrazovací scénář nejsou ověřené. To brání administraci funkcí, které se na webu neprojeví správně.

### 5.5 F5 — Admin / CMS

**INPUT**

- F2 Auth/RLS/data model;
- F3 admin shell/primitives;
- F4 ověřené public datové kontrakty.

**TASKS**

1. Implementovat login/logout/recovery, chráněný `/admin` layout a serverové capability checks; UI guard je pouze UX vrstva.
2. Vytvořit sdílené CMS patterns: resource list, serverová paginace, filtry, formulář, validation summary, relation picker, media picker, publish actions, confirm dialog a audit feedback.
3. Implementovat moduly v závislostním pořadí §9, nikoliv podle abecedy.
4. U každé mutace provést serverovou validaci, capability check, RLS enforcement, audit entry dle relevance a targeted revalidation veřejného obsahu.
5. Implementovat statusy draft/published/archived, preview a archive workflow; nepřidávat plánované publikování.
6. U hard delete zobrazit vazby, vyžádat potvrzení a povolit jej jen v explicitních Super Administrator flows.
7. Implementovat `/admin/users` a `/admin/audit` až po základních doménových modulech, protože vyžadují prověřené role/audit data.

**OUTPUT**

- provozně použitelný CMS se všemi schválenými MVP moduly;
- tři role s vynucenými capabilities;
- žádná běžná změna obsahu nevyžaduje zásah do kódu.

**DEPENDENCIES**

- F2 a F3 complete;
- F4 contracts pro public invalidaci;
- OQ-08 pro skutečné provozní vlastnictví publikace; technický model rolí je již schválený.

**RISKS**

- UI ukáže akci bez oprávnění, ale server ji nezablokuje;
- formuláře umožní nekonzistentní vztah či nesprávné mazání média;
- vznikne neřízený homepage builder;
- CMS se snaží vynutit statistiku, kterou klub nevlastní.

**ACCEPTANCE CRITERIA**

- Super, Content a Sports Administrator projdou jen svými povolenými scénáři;
- každá modulová mutace je validovaná serverem a odmítnutá bez capability;
- CMS pokrývá Dashboard, Articles, Teams, Seasons, Competitions, Players, Staff, Matches, Standings, Statistics, Media, Galleries, Partners, Events, Club Settings, Users a Audit;
- statistiky korektně zobrazí/umožní jen ověřené údaje nebo empty state;
- archivace chrání historická data a hard delete neporuší FK reference;
- publikace/změna se projeví na relevantní public route bez globálního vymazání cache.

**VERIFICATION**

- E2E role matrix, formulářové validation testy, RLS negative tests a audit testy;
- manuální workflow pro článek, zápas, hráče, galerii, partnera a archive/delete;
- accessibility test admin keyboard flow a mobilního základního úkonu.

**QUALITY GATE F5**

F6 může pracovat s reálným obsahem až po prokázání, že CMS chrání role, vztahy, média a public publikaci. Reálná produkční data se nepoužijí jako náhrada testů.

### 5.6 F6 — Content & Integration

**INPUT**

- F4 public web a F5 CMS;
- klubem dodaná a schválená data, kontakty, logo, fotografie a oprávnění;
- dokumentovaný publikační proces pro mládež a fotografie.

**TASKS**

1. Připravit importní/content checklist po doménách: klubové stránky, kontakty, sezóny, týmy, staff, hráči, soupeři, soutěže, zápasy, tabulky, články, galerie, partneři, události a settings.
2. Validovat zdroj, aktuálnost, vlastníka a publikační oprávnění před vložením každého reálného údaje nebo média.
3. Naplnit obsah přes CMS nebo kontrolovaný importní proces; nikdy ne ručním zásahem do public komponent.
4. Propojit články ↔ zápasy/týmy/galerie, galerie ↔ zápasy/týmy a správně určit featured homepage reference.
5. Zkontrolovat alt texty, cover images, SEO fallbacky, slugs, redirecty, partner tiers a aktivní/archivní status.
6. U statistik zobrazit pouze spolehlivě dodaná data; při jejich absenci nastavit věcný empty state.
7. Provést content QA s klubem na preview před vložením do production prostředí.

**OUTPUT**

- propojený, schválený a pravdivý klubový obsah;
- žádná testovací data, fake logo nebo neověřené médium v produkčním datasetu;
- připravené public SEO/canonical metadata pro reálně publikované stránky.

**DEPENDENCIES**

- F5 Quality Gate;
- dodané assets dle resolved OQ-06;
- publikační proces pro hráče/mládež dle resolved OQ-05;
- OQ-11 pro media objem a OQ-08 pro vlastnictví publikace.

**RISKS**

- neúplná/rozporná zdrojová data;
- fotografie bez potvrzeného oprávnění;
- import, který přepíše historii nebo vytvoří duplicitu soupeře;
- vymyšlené „doplňující“ údaje pod tlakem na vizuálně plnou stránku.

**ACCEPTANCE CRITERIA**

- každý produkční údaj má skutečný schválený zdroj;
- skutečné sportovní údaje zachovávají sezonní kontext;
- žádná neověřená statistika není publikovaná;
- media audit potvrdí veřejné varianty, alt text a reference;
- klub na preview potvrdí obsahové a brandové zobrazení.

**VERIFICATION**

- content checklist, sample source audit a review s pověřenou klubovou osobou;
- detekce syntetických seed markerů v production exportu;
- proklik vazeb článek–zápas–galerie–tým a audit storage references.

**QUALITY GATE F6**

F7/F8 se provádí nad realistickým, ale schváleným obsahem. Launch není možný s placeholdery vydávanými za skutečná klubová data.

### 5.7 F7 — Quality

**INPUT**

- F4–F6 dokončené nad realistickým preview obsahem.

**TASKS**

1. Provést performance audit, Core Web Vitals měření, image audit a kontrolu client-side JavaScriptu.
2. Ověřit SEO: metadata, canonical, robots, sitemap, Open Graph, redirecty a JSON-LD nad reálnými routami.
3. Provést accessibility audit: automatizovaný scan, keyboard walkthrough, fokus, dialogy, tabulky, formuláře, kontrast a mobile touch targety.
4. Provést security audit: RLS matrix, authorization, upload security, XSS vstupy, secret scan, dependency audit, session flow a veřejné cache boundary.
5. Ověřit logging, error states, monitoring alerty, database backup, media backup manifest a restore rehearsal plán.
6. Opravit nálezy podle dopadu, znovu testovat a zdokumentovat zbylé schválené výjimky.

**OUTPUT**

- quality report s výsledky, opravami, výjimkami a launch-blockery;
- ověřený backup/restore a monitoring baseline.

**DEPENDENCIES**

- F6 Quality Gate a realistický obsah; quality nelze hodnotit jen na prázdném preview.

**RISKS**

- měření nad nereprezentativním obsahem;
- oprava výkonu zruší přístupnost nebo SEO;
- security test má jen pozitivní, nikoli zamítací scénáře;
- monitorování shromažďuje zbytečná citlivá data.

**ACCEPTANCE CRITERIA**

- žádný nevyřešený kritický security, data leak, broken route nebo accessibility blocker;
- image/origin policy, RLS, role, XSS, secret a dependency kontroly jsou zaznamenané;
- SEO artefakty a structured data odpovídají produkčnímu obsahu;
- záloha a restore postup jsou ověřené v neprodukčním prostředí;
- alerty mají určeného příjemce a ownera.

**VERIFICATION**

- reporty nástrojů, ruční role/a11y checklisty, kontrolované testy uploadu/XSS, restore rehearsal a monitoring smoke test.

**QUALITY GATE F7**

F8 začne pouze s odstraněnými launch-blockery nebo explicitně schválenými výjimkami s vlastníkem, rizikem a termínem nápravy.

### 5.8 F8 — Testing

**INPUT**

- F7 quality report bez nevyřešených blokujících nálezů;
- release candidate s reálným schváleným obsahem.

**TASKS**

1. Spustit plnou unit, integration, database, RLS, component, E2E, responsive, accessibility, SEO a content QA sadu dle §12–13.
2. Provést kritické scénáře pro anonymního návštěvníka, Content Administratora, Sports Administratora a Super Administratora.
3. Otestovat regresi po opravených F7 nálezech.
4. Provést release checklist: routy, navigace, auth, publish, archivy, média, SEO artefakty, backup/recovery kontakt a monitoring.
5. Zapsat výsledky, testovací prostředí a rozhodnutí o výjimkách; neschvalovat release pouze slovním „funguje“.

**OUTPUT**

- podepsaný/odsouhlasený acceptance report a release candidate readiness.

**DEPENDENCIES**

- F7 Quality Gate;
- funkční preview/staging ekvivalent s neprodukčním přístupem.

**RISKS**

- příliš mnoho manuálních scénářů bez evidence;
- test se provede pod Super Adminem a neodhalí RLS chyby;
- pozdní obsahová změna bez regrese.

**ACCEPTANCE CRITERIA**

- všechny kritické scénáře PASS;
- neexistuje kritická otevřená chyba ani neschválená výjimka;
- role matrix prokazuje povolené i zakázané operace;
- release checklist a rollback/restore kontakty jsou aktuální.

**VERIFICATION**

- uložené CI/E2E reporty, ruční sign-off checklist a nezávislá kontrola přístupů v testovacím prostředí.

**QUALITY GATE F8**

F9 je povolen pouze po výslovném release approval. Žádná změna v release candidate bez opakování relevantních testů.

### 5.9 F9 — Production Deployment

**INPUT**

- F8 release approval;
- production ownership, doména/DNS, Supabase/Vercel účty a bezpečně uložené proměnné;
- odpovědi na OQ-10, OQ-12 a OQ-13 v rozsahu nutném pro launch.

**TASKS**

1. Založit/ověřit samostatné produkční Supabase a Vercel prostředí podle §17–18; nikdy nepoužít development credentials v produkci.
2. Nastavit production environment variables, přístupové role, domain/DNS/HTTPS, redirecty a deploy permissions.
3. Provést produkční databázový deploy s backupem před změnou a ověřeným rollback postupem.
4. Nahrát pouze schválený produkční obsah/média, aktivovat Storage policies a zkontrolovat public URL.
5. Připojit monitoring, usage/spend alerty a dostupnostní kontrolu; potvrdit příjemce alertů.
6. Provést veřejný i administrativní smoke test, metadata/sitemap/robots kontrolu, login/role test a media upload/read test.
7. Dokumentovat ownership účtů, obnovu, incident contact a handover; nastavit první restore test.

**OUTPUT**

- zabezpečený a monitorovaný produkční web na vlastní doméně;
- provozní dokumentace a předané vlastnictví.

**DEPENDENCIES**

- F8 Quality Gate;
- OQ-10 domain/DNS, OQ-12 právní/analytics rozsah a OQ-13 audit retention/access;
- aktuální ověření cen před nákupem. Orientační náklad od 45 USD/měsíc není garantovaná konečná cena.

**RISKS**

- DNS/HTTPS nebo environment chyba;
- produkční seed/test data;
- chybná RLS policy až v ostrém prostředí;
- nejasný vlastník fakturace, domény a incidentů.

**ACCEPTANCE CRITERIA**

- vlastní doména funguje přes HTTPS, správné canonical a public routy;
- public/admin smoke test, role a media policy jsou PASS;
- zálohy, restore runbook, monitoring a alert owner jsou potvrzené;
- nikde nejsou development/test credentials ani syntetická produkční data;
- handover dokumentace je předána klubu.

**VERIFICATION**

- launch checklist, nezávislé anonymní otevření webu, role smoke matrix, backup evidence a alert test.

**QUALITY GATE F9**

Produkce se považuje za spuštěnou až po pass všech smoke testů a potvrzení provozního vlastníka. Následný rozvoj je post-launch práce a nesmí zpětně vynechat Quality Gate.

---

## 6. Database Implementation Order

### 6.1 Závazná pravidla F2

- Každá skupina vzniká jako verzovaná, malá a vratně ověřitelná migrace; do jednoho kroku se nemíchá nesouvisející změna.
- Před aplikací migrace existuje test čisté instalace a při změně rizikové struktury také ověřený rollback/restore postup.
- Všechny vazby používají FK, kde architektura neurčuje vědomou výjimku; žádné „soft reference“ v textovém sloupci.
- Stavové hodnoty, `club_side`, skóre, data, public status a singleton pravidla mají databázový constraint, ne jen validaci formuláře.
- Index přidat jen pro publikovaný dotaz, administrativní filtr, FK nebo prokázaný query plan.
- RLS se zapne současně se vznikem tabulky. Před přidáním policy neexistuje defaultní public write.

### 6.2 Pořadí skupin databáze

| Pořadí | Skupina / entity | Závislosti | Constraints a indexy | RLS a testy |
|---:|---|---|---|---|
| 0 | databázové konvence, timestamp/slug/audit helper, capability helper | Auth kontext Supabase | konzistentní ID, `created_at`, `updated_at`, slug normalizace; helper není veřejně zapisovatelný | test helperu pro nepřihlášeného i každou roli |
| 1 | `profiles`, `roles`, `user_roles` | `auth.users` | `profiles.id = auth.users.id`; unikátní role key; unikátní user–role | profil čte vlastník v nezbytném rozsahu, role/manage pouze Super Admin; matrix test role assign/revoke |
| 2 | `seasons`, `teams`, `players`, `staff_members`, `competitions`, `opponents`, `venues`, `article_categories`, `partner_tiers`, `media_assets` | profile/uploader pro media | unique slugs/normalizovaný soupeř, data sezóny, archive status; FK a indexy dle §7.5 architektury | public read jen bezpečných publikovaných/aktivních položek; manage dle domény; test draft/archive/duplicate |
| 3 | `team_seasons`, `player_team_memberships`, `team_staff_memberships` | seasons, teams, players, staff | unique `team_id + season_id`; časové meze membership; active jersey uniqueness v team season; indexy team/season/status/order | Sports/Super manage; Content read-only; test přestup, archiv a zakázaný překryv |
| 4 | `competition_editions`, `competition_team_entries` | competition, season, team_season | unique competition–season; unique team entry; indexy edition/team season | Sports/Super manage, public pouze relevantní údaje; test více soutěží týmu |
| 5 | `matches` a serverový kontrakt `MatchPresentation` | team_season, opponent, competition_edition, venue | validní `club_side`; při `played` nezáporné home/away score; datum s time zone; indexy team/time, status/time, competition/time | Sports/Super mutace; public čte jen veřejně platné stavy; test obou `club_side`, no `results` table, public result filter |
| 6 | `standing_entries`, `player_season_statistics`, `team_season_statistics` | competition edition, opponents/team season, player/team season, matches | exactly-one interní tým/soupeř v tabulce; unique řádek v edici; pozice a oficiální body jsou uložené autoritativní hodnoty, goal difference generuje DB; statistiky jen ověřený zdroj | Sports/Super manage; public read jen publikovaná/platná data; test stored-points contract, generated goal difference a empty-state data contract |
| 7 | `club_pages`, `articles`, `galleries`, `gallery_media`, `partners`, `events`, `site_settings` | media assets, category, team/match/venue, profile author, tier | unique public slug; publication timestamp; gallery order; singleton `site_settings`; public relation FK | Content/Super content manage, Sports read; public reads only published/active; test publish/unpublish/reference delete |
| 8 | `redirects`, `audit_log` | public resources, profiles | unique source path, no self redirect; immutable audit rows; resource/time index | redirects public read přes route pouze; audit read/manage Super only; test redirect loop prevention a append-only audit |

### 6.3 Detailní implementační checklist podle datové oblasti

#### A. Identity, role a audit

| Entity | Pořadí | Povinné kontroly | Testy |
|---|---:|---|---|
| `profiles` | 1 | jedna vazba na `auth.users`, minimální profilová data, žádné heslo/token | nový Auth user vytvoří profil; anonym nečte cizí profil |
| `roles` | 1 | pouze tři schválené role; role key nelze volně přidávat v CMS | seed/constraint přesně Super/Content/Sports |
| `user_roles` | 1 | user–role unikátní, Super-only změna | Content/Sports role assignment je zamítnuta |
| `audit_log` | 8 | append-only, bezpečná metadata, actor/resource/action/time | update/delete odmítnut; audit vzniká u výsledku, role, publikace, media a settings |

#### B. Sportovní základ a historie

| Entity | Pořadí | Povinné kontroly | Testy |
|---|---:|---|---|
| `seasons` | 2 | validní interval, nanejvýš jedna `is_current`, archive místo delete | dvě current sezóny odmítnuty; historická sezóna nelze hard-delete při vazbách |
| `teams` | 2 | stabilní identita, unique slug, bez sezónní soupisky | změna team názvu nezmění historii membership |
| `team_seasons` | 3 | unique team–season, aktivita, display order | nová sezóna vytvoří nový záznam, nepřepisuje minulý |
| `players` | 2 | datová minimalizace, public status, archive | citlivá pole nejsou součástí schema; archiv nezničí member history |
| `player_team_memberships` | 3 | časová platnost, team season FK, dres/pozice na membership | přestup zachová minulou vazbu; neplatná team season odmítnuta |
| `staff_members` | 2 | minimální veřejný profil, žádný soukromý kontakt bez účelu | public read nevydá interní údaje |
| `team_staff_memberships` | 3 | role a časová vazba, více týmů povoleno | jeden staff lze vázat na dva týmy bez duplikace profilu |

#### C. Soutěže, zápasy, tabulky a statistiky

| Entity / contract | Pořadí | Povinné kontroly | Testy |
|---|---:|---|---|
| `competitions` | 2 | stabilní soutěž, status | znovupoužití přes více edic |
| `competition_editions` | 4 | soutěž–sezóna unikátní, volitelné `external_id` bez API | nesmí vzniknout duplicitní ročník |
| `competition_team_entries` | 4 | tým může být v relevantní edici | tým v různých soutěžích zachová vazby |
| `opponents` | 2 | normalizovaný název, žádný falešný interní team | stejný soupeř není klonován pro každý zápas |
| `venues` | 2 | opakovaně použitelný název/adresa dle schválení | změna venue neporuší match |
| `matches` | 5 | interní `team_season`, `opponent`, `club_side`, home/away score a status; žádná `results` entita | scheduled/played/postponed/cancelled/abandoned; obě club sides; score validation |
| `MatchPresentation` | 5 | jediný view contract; frontend neodvozuje home/away | shodná data v homepage, card, detail a CMS preview |
| `standing_entries` | 6 | jeden řádek týmu v edici, exactly-one team/opponent; `position` a oficiální `points` jsou uložené, `goal_difference` je DB generated | zachovat přesné body a pořadí uložené v DB; zobrazit generovaný rozdíl skóre bez vlastní sportovní logiky |
| `player_season_statistics` | 6 | vytvořit jen pro ověřený zdroj dat | chybějící data vrací empty contract, ne nuly vymyšlené hodnoty |
| `team_season_statistics` | 6 | preferovat view z matches/standing, ne duplicate result source | změna match se promítne do derived view; žádný nezávislý ruční výsledek |

#### D. Obsah, média a nastavení

| Entity | Pořadí | Povinné kontroly | Testy |
|---|---:|---|---|
| `media_assets` | 2 | bucket/path, MIME, size/dimensions, alt text, uploader, status | nelze vytvořit veřejný asset bez policy; referencovaný asset nelze smazat |
| `article_categories` | 2 | unique slug, aktivita, řazení | deaktivace nezničí články |
| `partner_tiers` | 2 | konfigurace tierů, pořadí | partner se řadí podle tier/display order |
| `club_pages` | 7 | pouze povolené controlled keys, publication/SEO | není z něj page builder ani libovolná URL |
| `articles` | 7 | slug, sanitized body contract, status/published_at, author/category/relations | draft nevidí anonym; publish invaliduje relevantní public view |
| `galleries` | 7 | slug, status, cover, optional team/match | publikovaná galerie obsahuje jen povolená media |
| `gallery_media` | 7 | unique link, display order, alt override | reorder neztratí asset; odpojení ≠ mazání assetu |
| `partners` | 7 | tier, logo FK, active, display order, validní URL | inactive partner není public |
| `events` | 7 | jen nezápasové události, optional team/venue/image | match se nikam neduplikuje |
| `site_settings` | 7 | singleton, kontakty/social/SEO/featured relations | druhý row odmítnut; featured odkazuje na platný public objekt |
| `redirects` | 8 | pouze interní public cesty, 308, bez smyčky | změněný slug dojde na nový cíl bez řetězu |

### 6.4 RLS implementační pořadí

1. Zakázat implicitní přístup: RLS zapnout na každé nově vzniklé aplikační tabulce a pro každý bucket / storage objekt definovat explicitní Storage policies před použitím.
2. Implementovat bezpečnou DB helper funkci `has_capability` nad `auth.uid()` a `user_roles`.
3. Přidat public read policies pro publikované/aktivní záznamy a oddělit je od admin read.
4. Přidat doménové write policies: obsah pro Content/Super, sport pro Sports/Super, settings/users/audit pro Super.
5. Přidat policy pro podřízené tabulky podle capability rodičovského objektu (`gallery_media`, membership, standing entry).
6. Přidat Storage policies: public read pouze `club-public`; private originals čtou/zapisují jen oprávnění uživatelé; anonym nikdy neuvidí `club-originals`.
7. Pro každou policy přidat pozitivní a negativní test pro anonym, Content, Sports a Super.

### 6.5 Database Quality Gate

F2 je připravená, pokud lze ze zcela prázdné testovací databáze opakovaně vytvořit celé schéma, aplikovat RLS a testovat role bez produkčních dat; kritické FK/constraints/RLS a `MatchPresentation` mají testy PASS.

---

## 7. Authentication & Authorization Implementation Order

| Krok | Implementace | Ověření |
|---:|---|---|
| 1 | Nastavit Supabase Auth client/server integraci a session cookies v App Routeru. | login/logout/recovery bez tokenu v URL, local storage nebo logu |
| 2 | Při vytvoření Auth uživatele vytvořit/ověřit `profiles` a bezpečný default bez role. | účet bez role není admin |
| 3 | Vložit tři pevné role a explicitní mapu capabilities. | role table neobsahuje neplánované role |
| 4 | Vytvořit Super Admin-only user invite/role/deactivate flow. | Content/Sports nemůže změnit sebe ani jiného uživatele |
| 5 | Přidat serverový guard pro `/admin` a action/route command. | ruční volání endpointu bez capability je zamítnuto |
| 6 | Přidat odpovídající RLS policy jako druhou ochranu. | přímý Supabase request je zamítnut i při skrytém UI |
| 7 | Zapsat audit významných změn rolí, login relevantních bezpečnostních událostí a citlivých action. | audit je append-only a čte jej jen Super Admin |
| 8 | Ověřit reset session, deactivation/revocation a případně MFA readiness pro Super Admin. | deaktivovaný uživatel neprovede další mutaci |

**Závazná capability mapa**

| Doména | Super Administrator | Content Administrator | Sports Administrator |
|---|---|---|---|
| Users, roles, redirecty, citlivé delete | manage | — | — |
| Club settings, global SEO, social | manage | jen explicitně povolený obsahový rozsah | read |
| Articles, categories, club pages | manage | manage | read |
| Galleries, media, partners, events | manage | manage | read |
| Teams, seasons, competitions, players, staff | manage | read | manage |
| Matches, standings, ověřené statistics | manage | read | manage |
| Dashboard | read | read | read |

Žádná capability není odvozena z názvu routy nebo viditelnosti tlačítka. Každá se ověří serverem a RLS.

---

## 8. Public Website Implementation Order

| Pořadí | Rychlost / routy | Zdroj dat a rendering | Povinné zohlednění |
|---:|---|---|---|
| 1 | public root layout, header/footer, nav, errors, 404 | static/server shell | skip link, focus, mobile nav, base metadata, robots/sitemap kostra |
| 2 | `/` | ISR; next match/latest result/standings/news/events/gallery/partners z cílených query | `MatchPresentation`, omezené dotazy, priority LCP obrázku, empty bloky |
| 3 | `/klub`, `/klub/historie`, `/klub/vedeni`, `/kontakt` | ISR z `club_pages`, staff, `site_settings` | žádný kontaktní formulář bez OQ-09; jeden zdroj kontaktu |
| 4 | `/tymy`, `/tymy/[team-slug]` | ISR přes team + `team_season`, memberships, matches, standings | jasný sezonní context, staff/squad, canonical query pravidla |
| 5 | `/hraci`, `/hraci/[player-slug]` | ISR přes player a aktuální/historicky platnou membership | žádné nadbytečné osobní údaje, stats jen při datech |
| 6 | `/zapasy`, `/zapasy/[match-slug]`, `/zapasy/archiv` | ISR, filtrování server-side, paginace archivu | jediný hub results; `MatchPresentation`; validní status/score; no duplicate route |
| 7 | `/tabulka`, `/statistiky` | ISR přes standing / validní derived stats | one authoritative standing source; stats empty state, responsive table |
| 8 | `/novinky`, `/novinky/[article-slug]`, `/novinky/kategorie/[category-slug]` | ISR pouze published articles | body sanitization, author/category, article relations, canonical/OG/NewsArticle JSON-LD |
| 9 | `/galerie`, `/galerie/[gallery-slug]`, `/partneri` | ISR published galleries/active partners | lazy optimalizované variants, accessible viewer, logo proportions |
| 10 | `/klub/kontakt` (jen pokud technicky podporováno) | 308 redirect | žádný duplicitní obsah |

### 8.1 SEO implementační checklist pro public routy

- výchozí metadata z `site_settings`, explicitní override jen na podporovaných objektech;
- canonical bez výchozího season query parametru; validní historical filter má stabilní canonical;
- sitemap přidává jen publikované/indexovatelné routy a odstraní archive/draft/preview;
- robots blokuje `/admin`, preview a interní cesty, ale nenahrazuje RLS;
- Open Graph image používá validní public variantu, ne originál;
- JSON-LD jen pro skutečná data: `SportsOrganization`/`SportsTeam`, `SportsEvent`, `NewsArticle`, `ImageGallery` dle relevance;
- změna slugu vytvoří testovaný redirect a aktualizuje canonical/sitemap.

### 8.2 Public Website Quality Gate

Všechny schválené routy mají public data contract, 404/empty/error state, responsivní a keyboard ovladatelné UI, server-first rendering a odpovídající SEO. Page nelze označit za hotovou pouze vizuálním zobrazením s testovacími kartami.

---

## 9. CMS Implementation Order

### 9.1 Sdílený základ administrace

Než vznikne první doménový modul, musí existovat chráněný admin layout, capability guard, resource list s serverovou paginací, validation pattern, form action, relation picker, media picker, confirmation dialog, feedback, archive/delete pattern a audit hook.

### 9.2 Pořadí modulů

| Pořadí | Modul | Proč v tomto pořadí | Klíčové workflow a test |
|---:|---|---|---|
| 1 | Auth, admin layout, users/role basics | vše ostatní vyžaduje session/capability | login → profile → role → server → RLS; zakázaná URL/API mutace |
| 2 | Media | ostatní moduly potřebují photo/logo/cover reference | upload → validate → private original/public variant → attach; referenced delete blocked |
| 3 | Seasons, teams, competitions, staff, players | základ sportovního vztahového modelu | team → team season → memberships; history/transfer/archive |
| 4 | Opponents, venues, competition entries | vstupy pro korektní zápas | reuse entity, žádný falešný interní team |
| 5 | Matches + `MatchPresentation` preview | zdroj homepage, results, detailu a části statistik | fixture → status → score → report/gallery; obě club sides |
| 6 | Standings + basic statistics | závisí na soutěži/zápasech, stats na trusted source | manual validated table; derived team values; empty state |
| 7 | Article categories, articles, club pages | content může navazovat na match/team/media | draft → preview → publish → archive; public cache invalidace |
| 8 | Galleries | závisí na media, team/match a volitelně článku | album → upload/select → alt/order/cover → publish |
| 9 | Partners, events | závisí na media/settings/team | tier/order/active; event není match |
| 10 | Club Settings, SEO a homepage highlights | potřebuje existující public objekty pro featured reference | singleton, validní vztahy, žádný page builder |
| 11 | Dashboard a audit UI | hodnoty z agregovaných dokončených modulů | žádná falešná analytics; čitelné recent activity/warnings |

### 9.3 CMS testovací pravidla

- každý seznam testuje filtr, řazení, stránkování a prázdný stav pouze v rozsahu s reálným přínosem;
- každý formulář testuje required values, neplatný vztah, neplatné datum/score/URL, cancel a successful feedback;
- každý publish/archiv testuje public viditelnost a cache invalidaci;
- každé mazání testuje reference warning a možnost archivace;
- každý modul testuje povolení i odmítnutí pro všechny tři role;
- admin copy je česky, srozumitelná a nepoužívá technické DB chyby jako user message.

### 9.4 CMS Quality Gate

Administrace je hotová až pokud ji běžný oprávněný člověk dokáže bezpečně použít bez kódu a žádná mutace se nespoléhá jen na schované UI.

---

## 10. Media Implementation Order

| Krok | Implementace | Ověření |
|---:|---|---|
| 1 | Nastavit `club-originals` jako privátní a `club-public` pro optimalizované varianty. | anonym nedokáže načíst originals |
| 2 | Zavést `media_assets` metadata, uploader, MIME/size/dimensions, usage references a alt text. | evidence odpovídá objektu ve Storage |
| 3 | Implementovat serverem autorizovaný upload s ověřením signatury, MIME, velikosti a rozměrů. | falešná přípona, spustitelný soubor a limit jsou odmítnuty |
| 4 | Zvolit omezenou sadu veřejných variant podle slotu (thumbnail/card/cover), nikoliv transformaci originálu při každém zobrazení. | web nepřenáší originál a layout má stabilní rozměr |
| 5 | Implementovat alt text/decorative flag a odstranění EXIF/GPS z veřejné varianty, pokud není schválený důvod. | public metadata neodhalí zbytečnou lokaci |
| 6 | Implementovat attach/reuse pro article, player, team, partner a gallery; `gallery_media` řídí pořadí. | jeden asset lze bezpečně použít na více místech |
| 7 | Implementovat safe delete: zobrazit vazby, povolit odpojení/náhradu; hard delete jen nepoužitého assetu pro Super Admin. | referencovaný asset se nedá tiše smazat |
| 8 | Zahrnout media manifest a asset kopii do backup/restore postupu. | restore test obnoví metadata i fyzický soubor |

Originál se nikdy neobjevuje ve veřejném `img`/metadata výstupu. SVG je povoleno jen pro důvěryhodný logo asset po samostatné sanitizaci. Assety dodané před F3 se nesmí svévolně upravovat nebo nahrazovat.

---

## 11. Design System Implementation Order

| Pořadí | Výstup | Kontroly |
|---:|---|---|
| 1 | brand asset inventory a font/license check | F3 se neuzavře bez skutečného schváleného assetu |
| 2 | color, semantic, typography, spacing, radius, borders, shadows, motion, z-index, breakpoints/container tokens | kontrastní matice, žádné náhodné hodnoty |
| 3 | global base, typography a responsive layout rules | Czech diacritics, dlouhé řetězce, content width |
| 4 | accessible primitives | focus, disabled/loading/error, labels, keyboard, 44px targets |
| 5 | public shell a navigation | skip link, mobile menu, active state není jen barvou |
| 6 | admin shell a resource patterns | hustota, desktop produktivita, tablet základ bez public dekorací |
| 7 | doménové view komponenty | MatchCard/Header přes `MatchPresentation`, Team/Player/News/Gallery/Partner/Standings |
| 8 | visual regression/a11y checklist | reálný text, image slots, reduced motion, table mobile behaviour |

Doménová komponenta nesmí vzniknout jako obecný widget s desítkami flags. Reuse vychází z tokenů a primitives; sportovní význam zůstává konkrétní.

---

## 12. SEO / Accessibility / Performance Integration

### 12.1 Integrace během práce, ne na konec

| Oblast | F1–F3 | F4–F6 | F7–F9 |
|---|---|---|---|
| SEO | metadata abstractions, URL/slug pravidla | route metadata, canonical, sitemap, robots, OG, JSON-LD | audit reálných rout, crawl/redirect kontrola |
| Accessibility | primitives, focus, contrast tokens, keyboard baseline | semantic templates, forms, tables, gallery/dialog, content alt text | automatizovaný scan + manuální keyboard/mobile audit |
| Performance | bundle/JS disciplína, image slot strategy | SSR/ISR, query limits, lazy media, cache tags, pagination | CWV, network/image audit, regresní měření |

### 12.2 Povinné implementation checks

- **SEO:** veřejné entity mají stabilní slug, publication status a metadata fallback; admin/draft/preview nejsou indexované.
- **Accessibility:** každá interakce má klávesnicový ekvivalent, label, focus a srozumitelnou chybovou zprávu; tabulka má správnou sémantiku nebo přístupný alternativní mobile layout.
- **Performance:** žádný N+1 rendering v page loop, neomezený veřejný list nebo client-only critical content; obrázek odpovídá slotu; pod přehybem lazy.
- **Cache:** po mutaci invalidovat jen affected path/tag; explicitně testovat publish/unpublish a match result update.

---

## 13. Testing Strategy

### 13.1 Vrstvy testů

| Typ | Co ověřuje | Kdy |
|---|---|---|
| Unit | slug, datum, validace, capability mapping, `MatchPresentation`, stat calculation helpers | F1–F9 při změně logiky |
| Integration | data-access command, server validation, cache invalidation contract | F2–F6 |
| Database | FK, unique/CHECK, archive/delete, migrations | F2 a každá schema změna |
| RLS | allowed i denied přístup pro všechny identity | F2, F5, F7, F8 |
| Component | accessible chování primitives a doménových views, když má složitou interakci | F3–F5 |
| E2E | public navigace, auth, CMS workflow a role matrix | F4–F8 |
| Responsive | mobile/tablet/desktop kritických rout a tabulek | F3–F8 |
| Accessibility | automatický scan + keyboard/manual flows | F3–F8 |
| SEO | metadata, canonical, robots, sitemap, OG, structured data | F4, F7, F8 |
| Content QA | pravdivost, slugs, vazby, alt text, brand a publikační právní proces | F6–F8 |

### 13.2 Povinné kritické scénáře

| Persona | Musí umět | Musí být odmítnuto |
|---|---|---|
| Anonymní návštěvník | číst publikovaný public obsah, navigovat, zobrazit optimalizované public media | draft/archiv admin-only, `/admin`, private originals, mutace dat |
| Content Administrator | články, kategorie, galerie, media, partnery, events, klubový obsah a povolené settings | matches, standings, sportovní entity, users/roles, citlivé delete mimo capability |
| Sports Administrator | teams, seasons, competitions, players, staff, matches, standings a ověřené stats | články/kategorie/club content, users/roles, content settings mimo read |
| Super Administrator | všechny explicitně schválené domény, users, roles, settings a citlivé operace | přístup bez audit/validace, obcházení reference checks |

### 13.3 Test data

- Unit/component/E2E používají sintentická data s jasným `Test`/`Example` označením.
- Development seed data nesmí používat skutečná jména, fotky, výsledky, kontakty ani partnerství bez explicitního dodání klubu.
- Production export před launch musí projít kontrolou, že neobsahuje seed marker nebo placeholder vydávaný za realitu.

---

## 14. Security Testing Strategy

| Oblast | Povinný test | Očekávaný výsledek |
|---|---|---|
| Auth | nepřihlášený vstup na `/admin`, logout, reset, deaktivovaný účet | žádný admin obsah/command bez platné session |
| Authorization | direct command/request pro cizí roli | server i RLS odmítnou operaci |
| RLS | public read vs. draft/archiv, role matrix na každé doméně | jen správný rozsah řádků a mutations |
| Storage | anonym read originals, neautorizovaný upload/delete, falešný MIME | privátní originál skrytý, zakázaný soubor odmítnut |
| Input | XSS payload v článku, slug/URL/score/date relation injection | sanitizace/validace, žádný script nebo neplatná data |
| Sessions | token/log/referrer audit, cookie flags dle zvoleného adapteru | token není v URL/logu/client secret |
| Secrets | git/CI secret scan, public bundle check | service role a jiné secrets nejsou publikované |
| Dependencies | audit lockfile a aktualizace podle rizika | známý kritický problém má opravu nebo schválený mitigation |
| Cache | publish/unpublish a role switch | cache nevydá dříve veřejná/interní data |

Každý security test uvádí prostředí, identitu, akci, očekávaný allow/deny výsledek a důkaz. „Tlačítko nebylo vidět“ není důkaz autorizace.

---

## 15. CI/CD Strategy

### 15.1 Pull request / změna větve

1. instalace s lockfile;
2. format check;
3. lint;
4. typecheck;
5. unit/integration/component testy relevantní pro změnu;
6. production build;
7. dependency a secret scan;
8. preview deploy pouze s neprodukčními proměnnými;
9. code review proti acceptance criteria fáze.

### 15.2 Main branch a produkce

- hlavní větev přijímá jen změnu s pass CI;
- produkční deployment je oddělen od data migrace a má předem ověřený rollback postup;
- preview nikdy nepoužívá produkční service-role secret ani nezapisuje do produkčních dat;
- release checklist v F8/F9 určuje, kdo schválil deploy a kdo vlastní rollback;
- CI neprovádí automatické publikování obsahu ani neobchází RLS.

### 15.3 Minimální artefakty CI

- log lint/typecheck/build/test;
- coverage jen tam, kde je smysluplná, ne jako formální univerzální procento;
- výsledky E2E/role matrix pro release;
- security scan report;
- preview URL a evidence použitých neprodukčních proměnných bez jejich hodnot.

---

## 16. Content Migration / Population Strategy

### 16.1 Pořadí naplnění produkčních dat

1. schválené brand assets a `site_settings` základ;
2. sezóny, týmy a týmové sezóny;
3. staff, hráči a historická/current memberships;
4. soutěže, soutěžní edice, opponents, venues a competition team entries;
5. zápasy, ručně validované tabulky a pouze ověřené statistiky;
6. article categories, klubové stránky a články;
7. media library, galerie a jejich vztahy;
8. partners, events, featured homepage reference;
9. redirects, SEO QA a finální public content review.

### 16.2 Pravidla importu

- zdrojový soubor/tabulka musí mít vlastníka, datum a schválený účel;
- před importem mapovat sloupce na schválené entity a explicitně označit neznámé hodnoty;
- neimportovat datum narození, kontakty, zdravotní ani jiné nadbytečné údaje;
- deduplikovat podle stabilní identity, ne podle domněnky o podobném jménu;
- provést dry-run v neprodukčním prostředí, validační report a až poté kontrolované provedení;
- každé reálné médium ověřit na právo publikace, alt text, viditelnost a správné varianty;
- po importu zkontrolovat counts, FK chyby, public preview a archivní kontext.

### 16.3 Fallback při chybějícím obsahu

Pokud klub údaje neposkytne, produkční UI použije schválený empty state nebo sekci skryje podle datového pravidla. Nikdy se nevytvoří fiktivní hráč, zápas, výsledek, partner, kontakt ani fotografie.

---

## 17. Environment Strategy

| Prostředí | Účel | Data | Zakázané chování |
|---|---|---|---|
| Local | vývoj, rychlé testy, kontrola migrací | pouze syntetická/test data | produkční secrets/data/media |
| Preview | PR/review konkrétní změny | izolovaný neprodukční dataset; admin write jen pokud řízeně potřebný | zápis do produkce, produkční service role |
| Production | veřejný provoz | schválená skutečná klubová data a média | seed data, debug endpoints, development credentials |

Environment variables se vedou v dokumentovaném seznamu jmen/účelů, ne v dokumentu s hodnotami. `NEXT_PUBLIC_*` je jen pro skutečně veřejné hodnoty; service role, backup credentials a systémové secrets jsou výhradně serverové.

Samostatný trvalý staging není MVP povinnost. Pokud se později zavede, přibývá nový provozní náklad a musí mít vlastní data, ownership a restore postup; nesmí vzniknout automaticky bez rozhodnutí.

---

## 18. Deployment Strategy

1. Před nasazením: CI PASS, F8 release approval, kontrola production env a backup před rizikovou DB změnou.
2. Databáze: aplikovat malé verzované migrace, ověřit schema/RLS smoke test, mít rollback nebo restore variantu.
3. Aplikace: nasadit Vercel build z ověřené větve s produkční konfigurací; nepoužívat ruční nezdokumentovaný upload.
4. Doména: nastavit DNS, HTTPS, canonical host, 308 redirecty a ověřit robots/sitemap.
5. Po nasazení: anonymní public smoke, admin login/role smoke, media URL/upload policy smoke, monitoring alert test a kontrola chyb.
6. Rollback: vrátit aplikaci na předchozí ověřený build; data vracet pouze podle schváleného migračního/restore postupu, nikoli nevratným ad-hoc SQL.

Produkční nákup proběhne až ve F9 po aktuálním ověření cen. Orientačních 45 USD/měsíc bez DPH, domény a usage/seat nákladů není fixní ani garantovaná cena.

---

## 19. Backup & Recovery Implementation

| Aktivum | Implementační krok | Ověření |
|---|---|---|
| PostgreSQL | aktivovat Supabase backup a zdokumentovat požadavek na pravidelný export/obnovu; konkrétní externí provozní volbu vybrat před F9 podle aktuálních možností, ceny a objemu dat | test obnovy do neprodukčního prostředí |
| Storage | generovat manifest `media_assets` a definovat požadavek na zálohu originálů/public variants; konkrétní úložiště vybrat před F9 podle aktuálních možností, ceny a objemu dat | náhodný vzorek obnoví soubor i DB vazbu |
| Git + config | udržovat repo historii a dokumentovat seznam proměnných/ownerů bez hodnot | nový člen umí redeploy popsané verze |
| RLS/schema | migrace/policies ve verzi | čisté prostředí se vytvoří reprodukovatelně |
| Runbook | popsat incident, RPO/RTO, kontakty, pořadí restore a ověření | čtvrtletní restore rehearsal |

MVP cíle RPO 24 hodin a RTO 8 hodin jsou orientační provozní cíle. Nejsou odůvodněním pro nákup PITR ani enterprise služeb. Konkrétní externí backup/restore provozní volba se rozhodne před F9 podle aktuálních možností, ceny a objemu dat; tento plán nyní neurčuje žádnou externí placenou backup službu. Po incidentu se vyhodnotí scope, obnoví data, ověří public/admin stav, rotují dotčené secrets a aktualizuje runbook.

---

## 20. Definition of Done

Feature, modul nebo fáze je hotová pouze, když je relevantní každý z následujících bodů:

- implementační rozsah odpovídá schválenému dokumentu a nepřidal neodsouhlasený scope;
- lint PASS;
- typecheck PASS;
- production build PASS;
- relevantní unit/integration/database/component/E2E testy PASS;
- security checks PASS včetně odpovídající role/RLS/storage kontroly;
- accessibility je ověřena, pokud feature ovlivňuje UI;
- SEO je ověřeno, pokud feature ovlivňuje public route nebo public metadata;
- performance/image/cache pravidla jsou splněna, pokud feature ovlivňuje public data či média;
- dokumentace, decision log a případně runbook jsou aktualizované;
- acceptance criteria jsou doložena a výjimky explicitně schválené;
- reálná data nejsou vymyšlená ani vynesena do testů/logů.

---

## 21. Global Quality Gates

| Gate | Povinný důkaz | Blokuje |
|---|---|---|
| Foundation Gate | clean setup, CI, env hygiene, test baseline | F2 |
| Data & Security Gate | schema/RLS/Storage/role/MatchPresentation tests | F3, F4, F5 |
| Design Gate | assets, tokens, a11y primitives, public/admin shell | F4, F5 |
| Public Gate | routy, public contracts, metadata, a11y/responsive states | F5/F6 |
| CMS Gate | capability/RLS, workflows, media/reference safety, public update | F6 |
| Content Gate | real approved data, media rights, link/SEO/content QA | F7/F8 |
| Quality Gate | performance, security, SEO, a11y, backup/monitoring evidence | F8 |
| Release Gate | full critical tests, owner, rollback/smoke checklist | F9 |

Žádný Gate nelze obejít pouhým ústním konstatováním. Výjimka musí obsahovat rozsah, riziko, vlastníka, kompenzační opatření a termín nápravy.

---

## 22. Implementation Risks

| Riziko | Fáze | Prevence / opatření | Release dopad |
|---|---|---|---|
| Scope creep CMS nebo statistik | F1–F5 | pevný MVP seznam, quality gates, post-MVP backlog | blokuje, pokud mění schválený model |
| Přepsání historie team/player | F2/F5/F6 | team season/membership constraints a import test | critical data blocker |
| RLS/UI authorization mismatch | F2/F5/F7 | server + RLS negative matrix | critical security blocker |
| Špatná domácí/hostující prezentace | F2/F4/F5 | jediný `MatchPresentation` a test obou sides | critical sports-data blocker |
| Public origin media/škodlivý upload | F2/F5/F7 | private originals, policy, server validation, file tests | critical security/privacy blocker |
| Chybějící assets nebo nejasná licence | F3/F6 | asset inventory a klubové schválení | blokuje F3 finish / launch relevantní sekce |
| Neověřená data o mládeži nebo fotografiích | F6/F8 | data minimization, publikační process, content QA | launch blocker pro daný obsah |
| Cena roste kvůli médiím/egress | F6–F9 | variants, usage monitoring, spend cap, asset audit | řešit před overage, ne enterprise nákupem |
| Pozdní SEO/a11y opravy | F3–F8 | integrované checklisty a early testy | může blokovat release |
| Chybí domain/backup owner | F9 | OQ-10, runbook, ownership check | production blocker |

---

## 23. Implementation Open Questions

Při vytvoření tohoto plánu nevznikl žádný nový skutečný technický konflikt s architekturou v1.1. Neexistuje proto žádný nový záznam `IMPLEMENTATION OPEN QUESTION`.

Následující schválené provozní `OPEN QUESTION` z architektury zůstávají a musí se řešit v uvedený okamžik; nemění architekturu:

| ID | Otázka | Nejpozději před | Dopad, pokud zůstane nevyřešená |
|---|---|---|---|
| OQ-08 | vlastník publikace a rychlost aktualizace výsledků | F5/F6 | workflow/publish responsibility nelze provozně předat |
| OQ-09 | kontaktní formulář | F4 | bez rozhodnutí se formulář neimplementuje; `/kontakt` zobrazí údaje |
| OQ-10 | vlastník produkční domény a DNS | F9 | blokuje domain/HTTPS launch |
| OQ-11 | objem/frekvence foto uploadů | F6/F9 | nelze přesně nastavit varianty, backup kapacitu a cost monitoring |
| OQ-12 | právní stránky a analytika | F9 | nenasazuje se analytika/cookie mechanismus bez schváleného účelu |
| OQ-13 | retence a přístup k audit logu | F5/F9 | nutné pro finální audit UI/runbook a provozní pravidla |

Pokud se během implementace objeví skutečný konflikt, záznam bude mít přesně tento tvar:

```text
IMPLEMENTATION OPEN QUESTION — [ID]
Konflikt:
Dotčené dokumenty:
Dopad:
Varianty:
Doporučené řešení:
Rozhodnutí: čeká na schválení
```

Bez rozhodnutí se neimplementuje varianta, která by měnila schválenou architekturu.

---

## 24. Web completion — aktualizace 15. 12. 2026

**FD-04 / G-01 — LOGICAL RESTORE OWNER ACCEPTED / FULL SERVICE NOT VERIFIED.** Vlastník přijal doloženou logickou obnovu a funkční bezpečnostní ekvivalenci platformy včetně nového přihlášení při zachování integrity účtů a práv. [Report FD-04](docs/FD04_G01_RECOVERY_20261215.md) obsahuje akceptační matici, správu tajemství a migrační preflight. [PR #101](https://github.com/VTCREATIVEstudio/SPARTA-Sosnov-/pull/101) je MERGED na `57fc91df12491913f6a5644462746f9973bca0c6`; [post-merge CI](https://github.com/VTCREATIVEstudio/SPARTA-Sosnov-/actions/runs/49485449975) SUCCESS. Předchozí lint FAIL zůstává historickou evidencí. Správce tajemství Václav Tima, jejich nezávislá obnova zůstává NOT VERIFIED. Produkční ledger 12/21 je samostatná release brána. FD-03 zůstává UNKNOWN / DEFERRED, FD-07 poslední a F5 po MVP.

G-02/G-09 jsou VERIFIED / OWNER ACCEPTED v rozsahu hosted Preview na `f7ca88a298abd60cf04a5655ba7f198a257f8a64`. Migrace #19–#21, Auth refresh/logout, Storage deny s JWT, capability a syntetická revokace jsou doložené. Vlastník potvrdil runtime HttpOnly, Secure a SameSite=Lax. Ruční CDN purge zůstává BLOCKED / PLAN LIMITATION, klientské kopie nelze odvolat. Produkce zůstává PRE-PRODUCTION / RELEASE BLOCKED.

Základ pokračování je main `57fc91df12491913f6a5644462746f9973bca0c6` po PR #101. FD-01 je VERIFIED / OWNER ACCEPTED a G-02/G-09 jsou uzavřené v rozsahu hosted Preview. Jediným živým registrem zůstává docs/TICKETS.md. Související větve a worktrees zůstávají zachovány.

1. **DONE — FD-01 neotevírat znovu.** PR #98 MERGED z source `c230431e852b8961e5b54287b2214099a082ea1f`; aplikační post-merge CI [#502](https://github.com/VTCREATIVEstudio/SPARTA-Sosnov-/actions/runs/49062780191) PASS na `ad6ea2916709349403e52e1e364d651f542b5154`. PR #99 završil dokumentační closeout na main `c5352d816c6524b445ebb2bd147ac6454ffd2af7`; post-merge CI [#504](https://github.com/VTCREATIVEstudio/SPARTA-Sosnov-/actions/runs/49392635038) PASS na tomto přesném SHA. Recovery #174 na source `c230431…` a ostatní přijaté důkazy zůstávají platné ve svém scope a neopakují se. PR #51/#52/#59/#63/#97 jsou closed se zachovanými větvemi; #52 PARTIAL/DEFER není DONE. Nevytvářet další FD-01 dokumentační cyklus. Produkce zůstává **PRE-PRODUCTION / RELEASE BLOCKED**.


2. **Zachovat uzavřenou práci a zdrojové stavy.** PR #96/ADMIN FINAL/GOAL 01, F4 routy T017–T028, T035 accepted scope/G-03, LC-01/LC-02 a RB10 M3–M6 zůstávají doložené v mezích [živého registru](docs/TICKETS.md). Zachovat původní větve/worktrees. Neopakovat jejich implementaci, CI, Restic kontrolu ani obnovu bez konkrétní změny scope/zdroje.
3. **G-02/G-09: hosted rozsah uzavřen.** [Chráněný Preview](https://sparta-sosnova-ohts1mxy4-vaclav2.vercel.app) na `f7ca88a298abd60cf04a5655ba7f198a257f8a64` je VERIFIED / OWNER ACCEPTED pro doložené Auth, RPC/RLS, Storage a revokační scénáře. Runtime cookie atributy potvrdil vlastník v Edge DevTools. Neopakovat platné kontroly. Ruční CDN purge zůstává BLOCKED / PLAN LIMITATION. Skutečné partnerské podklady a produkční schválení zůstávají samostatné release podmínky. Viz [hosted validace](docs/G02_G09_HOSTED_VALIDATION.md).
4. **Získat zbývající vlastnické vstupy pro obsah/provoz.** Požádat pouze o: (a) přesný originální statický hero soubor (Photo 8 nebo Photo 9), práva, desktop/mobile crop a alt text; (b) potvrzená jména/URL/loga/práva pro tři MVP partnery a finální obsah/pravdivé empty states pro zahrnuté news/gallery/match sekce; (c) canonical doménu, DNS/TLS vlastníka a mapování alias → přesný SHA; (d) named responder, eskalaci, rollback owner a schválenou restore-test cadence. Žádné importy, publikace, hosted zápisy ani produkční změny bez příslušných bran. Homepage zůstává statické hero bez carouselu.
5. **FD-04 / G-01 zůstává samostatnou recovery branou.** Doložená logická obnova a funkční ekvivalence jsou owner accepted. RB10, T035 a LC důkazy platí ve svém rozsahu. Externí konfigurace a nezávislá úschova klíčů zůstávají NOT VERIFIED. Dokumentační integrace PR #101 je dokončena, původní lint FAIL je historický. Migrace 13–21 jsou samostatnou release podmínkou a nebyly spuštěny.
6. **F4 / T029 Final Quality Gate až na schváleném release candidate.** Na jednom přesném RC provést pouze dosud chybějící desktop/mobile, keyboard/a11y, SEO, content/data, security, media revoke/cache, rollback a monitoring kontroly. Přenesená scroll aserce je regresní pokrytí, nikoli odblokování T029. Historické route/data/security/UI důkazy znovu použít jen pokud sedí SHA a rozsah. `Preview SKIPPED` není PASS.
7. **MASTER 04 closeout a poté explicitní release GO.** Uzavřít pouze relevantní G-01/02/04–11/18 položky v registru; zajistit named operating owner, aktuální cílovou identitu, smoke/rollback a exact-SHA evidence. MASTER 05 ani produkční deploy nezačínají automaticky. Vlastník schvaluje release a deployment samostatně.
8. **FD-03 zůstává UNKNOWN / DEFERRED.** Neodhadovat původní význam ani nezačínat mapování/implementaci bez autoritativního zdroje a akceptace.
9. **FD-07 je poslední.** Cleanup refs/worktrees/dependencies odložit do závěrečné fáze a bez výslovného souhlasu nic nemazat.

### Priorita pokračování po FD-04

1. **P0 — dokončit připravenost provozu a správu tajemství.** PR #101 je sloučený. Václav Tima potvrdí držitele hesla, oddělenou úschovu a postup obnovy konfigurace bez předávání hodnot agentovi. Úplná službová obnova zůstává NOT VERIFIED. Rozhodnout o tarifní způsobilosti a případné odchylce od požadavku Pro v architektuře.
2. **P0 — předprodukční přijetí RC a samostatná produkční brána 12/21.** Nejprve přijmout přesný RC s obsahem v chráněném Preview a ověřit kompatibilitu aplikace při migraci. Dopady 13–21 jsou v reportu FD-04. Před aplikací vyžádat samostatný souhlas, časové okno, aktuální checkpoint, dry-run a rollback rozhodnutí. Žádné produkční migrace nejsou tímto plánem schválené.
3. **P1 — paralelně vstupy G-04/G-05/G-18 a G-06/G-08.** Potvrdit doménu, DNS/TLS a alias na přesný SHA, práva k médiím a statickému hero, podklady partnerů, vybrané zápasy a pravdivé prázdné stavy.
4. **P1 — F4/T029 a provoz G-10/G-11.** Na schváleném release candidate doplnit chybějící desktop/mobile, přístupnost, SEO, výkon a bezpečnostní QA. Jmenovat respondera, eskalaci a rollback vlastníka. Opakovat jen důkazy dotčené změnou.
5. **P2 — MASTER 04 a release rozhodnutí.** Po splnění relevantních bran potvrdit přesný release SHA, provider snapshot a postup smoke/rollback. Produkční deployment a GO vyžadují samostatné schválení. FD-03 zůstává UNKNOWN / DEFERRED, FD-07 poslední a F5 po MVP.

Stop na každé materiální akceptační hranici. Ke každé nové změně připnout SHA a rozsah důkazů. Opakování kontroly musí uvést konkrétní změnu cíle, rozsahu, prostředí či neplatnost důkazu; stejný přesný a stále platný důkaz se znovu nespouští.

### Historical execution sequence — superseded 12. 12. 2026

1. F1: dokončit Quality Gate pro implementovanou foundation, CI, environment schema, test baseline a dokumentaci.
2. Projít Foundation Gate.
3. F2: zavést identity/role, databázové entity v pořadí §6, RLS, Storage a `MatchPresentation`.
4. Projít Data & Security Gate.
5. F3: dodat/ověřit brand assets, vytvořit tokeny, primitives, public layout a admin shell.
6. Projít Design Gate.
7. F4: implementovat public routy v pořadí §8 včetně SEO/a11y/performance základů.
8. Projít Public Gate.
9. F5: implementovat CMS základ a moduly v pořadí §9, vynutit role/RLS/audit/media workflow.
10. Projít CMS Gate.
11. F6: vložit jen skutečná schválená data a média, propojit obsah a provést content QA.
12. Projít Content Gate.
13. F7: provést quality hardening, security/performance/SEO/a11y audity, backup/restore a monitoring kontrolu.
14. Projít Quality Gate.
15. F8: provést úplné acceptance a regresní testy včetně role matrix a release checklistu.
16. Projít Release Gate a získat explicitní release approval.
17. F9: založit/ověřit production, doménu, deploy, zálohy, monitoring, smoke test a handover.
18. Po launchi nepřeskakovat Quality Gate pro další změny; post-MVP požadavky plánovat samostatně.

> **Implementace projektu je zahájena. F1 je implementována a probíhá její Quality Gate; další fáze nezačnou před jejím úspěšným dokončením.**
