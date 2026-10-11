# F5 — roadmapa administrace a CMS

**Stav:** PROPOSED / PLANNING ONLY, 10. 10. 2026. Žádný úkol níže není schválen k implementaci.
**Baseline:** `origin/main` = `ae263d958aef36aa7878253adb9b9d833fff65ff` (T030-REWORK, PR #36).
**Vstupní brána:** veřejné MVP musí být dokončeno a spuštěno se souhlasem vlastníka; F5 je schváleně odloženo. T029 zůstává BLOCKED.

Tento dokument rozpracovává schválenou architekturu do navržených samostatných PR. Nenahrazuje zdroje pravdy ani neuzavírá F3/F4/F5. IDs `F5-P01`–`F5-P20` jsou pracovní identifikátory tohoto návrhu, nikoli přidělené tickety v `docs/TICKETS.md`. Změněny jsou pouze tento dokument a [závislosti T029 → F5](T029_TO_F5_DEPENDENCIES.md).

## 1. Zdroje, evidence a meze ověření

Závazně přečteno: [AGENTS](../AGENTS.md), [technická architektura](../TECHNICAL_ARCHITECTURE.md) zejména §6–9, 11, 18, [CMS specifikace](../ADMIN_CMS_SPECIFICATION.md), [implementační plán](../IMPLEMENTATION_PLAN.md) §5.5, 7, 9–11, [aktuální stav](../CURRENT_STATE.md), [tickety](TICKETS.md), [workflow](CODEX_DEVELOPMENT_WORKFLOW.md), [příjem T029](T029_PUBLIC_CONTENT_INTAKE.md), [T030](T030_CONTENT_INTAKE_PLANNER.md). Pro UI platí [Design System](../Design_System.md) a [Brand Guidelines](../BRAND_GUIDELINES.md).

Ověření je cílené čtení repozitáře: migrace, typy, policies, datové služby, cache a existující testovací scénáře. V této práci nebyla připojena ani dotazována produkce, spuštěna DB ani znovu proveden plošný F4 audit. Existence testu neznamená jeho nový PASS.

GitHub potvrzuje PR #36 MERGED na uvedený baseline. PR #33 zůstává samostatný OPEN dokumentační closeout; čtený head `38bbe3714406fd4ffdc7c221da6ca22916634a7b`. Jeho šest dokumentů se nepřebírá ani neupravuje. Main stále obsahuje historické formulace T030 REVIEW a F4-01 nenasazeno; novější postflight je evidován v PR #33. Tento nesoulad není důvod k nové migraci. Přesné rozlišení je v navazujícím dokumentu.

| Oblast            | Implementováno v baseline                                                                                                                                                                                                                      | Pouze specifikováno / chybí                                                                                                                  |
| ----------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------- |
| Identity a role   | `20260831160000_foundation_and_identity.sql`: `profiles`, `roles`, `capabilities`, `role_capabilities`, `user_roles`; trigger vytvoří profil bez role; tři pevné role; `private.has_capability(text)` kontroluje `auth.uid()` a aktivní profil | Auth UI, guard, bezpečné obnovení session, serverový resolver capabilities; první administrátorský účet je dle CURRENT_STATE odložen         |
| Supabase klienti  | `lib/supabase/{browser,server,admin,public}.ts`, generované typy; serverový secret je server-only                                                                                                                                              | Server client zachytává selhání zápisu cookies v RSC a odkazuje na budoucí proxy; `proxy.ts`, `/admin`, login/recovery/callback nyní chybějí |
| RLS a ACL         | 31 aplikačních tabulek s RLS; explicitní granty; doménové policies; pgTAP `010_permissions.test.sql`; F4 omezení anon sloupců je v migracích                                                                                                   | Skutečné admin scénáře, negativní přímé DELETE/upload testy, důkaz souladu deklarované hard-delete capability a všech policies               |
| Sport             | `seasons`, `teams`, `team_seasons`, `players`, `staff_members`, obě membership tabulky, `competitions`, `competition_editions`, `competition_team_entries`, `opponents`, `venues`, `matches`, `standing_entries`                               | CRUD/formuláře; samostatné hráčské/zápasové event statistiky nemají tabulku ani veřejný kontrakt                                             |
| Obsah             | `article_categories`, `articles`, `club_pages`, `galleries`, `gallery_media`, `partner_tiers`, `partners`, `events`, `site_settings`, `redirects`                                                                                              | Editor, preview, publish/archive; runtime čtení DB redirectů; rozšířený editor a vazba článek–galerie nejsou dodané                          |
| Storage           | Buckety `club-public` a `club-originals`, policies a limit 25 MiB; pozdější T018 migrace nastavuje public bucket jako veřejný                                                                                                                  | Validace skutečných bytes, transformace, odstranění metadat, řízený upload, kompenzace chyb a UI knihovny                                    |
| Audit             | `audit_log`, immutable trigger, Super-only SELECT; `data-access/audit.ts` odvozuje aktéra z claims a zapisuje úzkým admin klientem                                                                                                             | Audit není transakčně spojen s doménovou mutací; služba sama nekontroluje aktivní profil/doménovou capability; UI a provozní retence chybí   |
| F3 a design       | Tokeny v `app/globals.css`, Inter/brand assety; `components/ui` action, feedback, layout, pagination, responsive-table; public shell                                                                                                           | Admin shell, formulářové primitives, error summary, relation/media picker, confirm dialog, dirty-state a sdílené resource patterns           |
| Public data/cache | Server-only allowlist DTO v `data-access`, anonymní public klient; `features/*/*-cache.ts` s 300s fallbackem                                                                                                                                   | Mutační invalidace, oprávněný preview reader, konflikt souběžné editace, admin repositories                                                  |
| T030              | Offline `scripts/content-intake*`, canonical hashes, snapshot v2, report s `can_apply: false`; rework v PR #36                                                                                                                                 | Exporter, práce s reálnými soubory, upload, executor, rendering skutečného preview a produkční import                                        |

## 2. Závazné mantinely návrhu

Jeden Next.js 16.3.8 / React / TypeScript projekt, Supabase Auth/PostgreSQL/Storage, Zod, Vitest, Playwright. Žádný nový backend, externí CMS, sportovní API, scraping, realtime nebo nové role. Běžné CRUD používá uživatelskou session a RLS. Secret klient jen pro úzce vymezené Auth administrativní operace a důvěryhodný audit, nikoli univerzální CRUD bypass.

Navržené umístění: `app/(admin)/admin` pro chráněné routy, oddělený nechráněný login/recovery segment pod `/admin`, `components/admin` a existující `components/ui`, `features/admin` pro doménové formuláře/commands, admin čtení a zápisy oddělené od veřejných repository v `data-access`. Názvy nových souborů se konkretizují až v ticketu; toto nejsou existující komponenty.

Public DTO, názvy polí, URL, `MatchPresentation`, historické snapshoty a anon RPC `get_public_matches` zůstávají autoritativní. Admin zápasové čtení používá session a tabulky, ne veřejné RPC (EXECUTE má pouze anon). Žádné `select('*')` nebo posílání databázového řádku do klienta. Admin seznamy dynamické, stránkované, se známými filtry a minimálním DTO; neveřejná data nemají sdílenou ISR cache.

Archivace respektuje skutečný model: publication status u článků/hráčů/staffu/galerií/událostí, record status u katalogů, `is_active` u sezónních vazeb/partnerů, `is_public` u zápasů/tabulky. UI nesmí vymyslet univerzální sloupec `archived`. Deaktivace rodiče sama neskryje historický veřejný zápas z RPC; skrývání výsledku je explicitní operace na zápase.

## 3. Matice oprávnění

Níže je skutečný seed capabilities v baseline, nikoli nový role model. ✓ = přiděleno. Read znamená jen nezbytné administrativní DTO, nikoli přístup k auditům/identitám jiných uživatelů. Uživatel může mít více přiřazení v `user_roles`; server počítá sjednocení z DB, UI nesmí přepsat existující přiřazení domněnkou jediné role.

| Capability            | Super Administrator `super_admin` | Content Administrator `content_admin` | Sports Administrator `sports_admin` |
| --------------------- | :-------------------------------: | :-----------------------------------: | :---------------------------------: |
| `dashboard.read`      |                 ✓                 |                   ✓                   |                  ✓                  |
| `content.read`        |                 ✓                 |                   ✓                   |                  ✓                  |
| `content.manage`      |                 ✓                 |                   ✓                   |                  —                  |
| `media.read`          |                 ✓                 |                   ✓                   |                  ✓                  |
| `media.manage`        |                 ✓                 |                   ✓                   |                  —                  |
| `partners.manage`     |                 ✓                 |                   ✓                   |                  —                  |
| `events.manage`       |                 ✓                 |                   ✓                   |                  —                  |
| `sports.read`         |                 ✓                 |                   ✓                   |                  ✓                  |
| `sports.manage`       |                 ✓                 |                   —                   |                  ✓                  |
| `settings.manage`     |                 ✓                 |                   —                   |                  —                  |
| `redirects.manage`    |                 ✓                 |                   —                   |                  —                  |
| `users.manage`        |                 ✓                 |                   —                   |                  —                  |
| `audit.read`          |                 ✓                 |                   —                   |                  —                  |
| `hard-delete.execute` |                 ✓                 |                   —                   |                  —                  |

Doménová vazba: články/kategorie/club pages a galerie/`gallery_media` používají v současných policies `content.manage`; média `media.manage`; partners a events vlastní capability; veškerý sport `sports.manage`. Popis seed `media.manage` zmiňuje galerie, ale jejich skutečný zápis je přes `content.manage`; server musí odpovídat policies, nikoli jen popisu. Sports smí vybrat existující médium, nemá upload. Super-only hard delete je požadavek architektury, **dosavadní DELETE policies jej všude nevynucují** (D02).

Serverová autorizace každého čtení/commandu: ověřená identity → aktuální `profiles.is_active` → DB role/capability → strict Zod input → minimální session dotaz → RLS. Autor, uploader a audit actor se odvozují na serveru, nepřijímají se bez kontroly z formuláře. Profil bez role má deny. `user_metadata` není autorita pro role. Role odebraná v DB musí zastavit další mutaci i s dosud platným JWT.

## 4. Technické workflow

### 4.1 Auth, session a users

Login e-mail/heslo, logout, obnova hesla přes Supabase, žádná veřejná registrace do administrace. Callback povoluje jen vlastní schválený origin a relativní návratové cesty; žádný open redirect. Tajné tokeny/hesla se nelogují. Exchange code po ověření odstraní do čistého redirectu; recovery/pozvánkové URL se nesmí dostat do analytics/log výpisů.

Proxy pro Next 16 obnovuje cookies/response headers pouze na Auth/admin rozsahu; definitivní autorizace je v serverových operacích. Public ISR má nadále anonymní klient bez session cookies. Odpovědi admin/Auth/preview `private, no-store`, `noindex, nofollow`, bez sitemap a CDN cache `Set-Cookie`. Nezavádět token storage v localStorage. Po refreshi předat i ochranné cache headers adapteru, klient vždy vytvořit pro konkrétní request.

D01 musí před implementací vyřešit rozdíl HttpOnly požadavku architektury a browser SSR adapteru. Navržená kompatibilní cesta je serverem prováděný Auth flow a session client s explicitními cookies; izolované client forms posílají commands serveru, neprovádějí browser Auth. Jde o návrh, který musí ověřit malý neprodukční test refresh/recovery a schválit vlastník.

Deaktivace nejprve fail-closed blokuje profil/capabilities, poté provede povolenou Auth administrativní operaci a revokaci session; při částečném selhání zůstane účet zablokovaný a UI nahlásí skutečný stav. Samotná kontrola claims nebo smazání uživatele není důkaz okamžité revokace starého access tokenu. Citlivé operace vyžadují čerstvé ověření identity/stavu; přesnou strategii revokace a délku session uzavře D01/D09. Hesla a refresh tokeny nejsou součástí audit metadata.

První Super Admin vznikne pouze jednorázovým pověřeným bootstrap postupem se schválenou identitou a ověřeným cílem, nikdy seedem skutečného účtu nebo veřejným endpointem. Plné `/admin/users` později spravuje pozvání, tři existující role, deaktivaci a stav; nepřidává editor libovolných capabilities. Chránit posledního aktivního Super Admina i před souběžnými změnami.

### 4.2 Shell, formuláře a commands

Dokončit odložený F3: sidebar/topbar/breadcrumb/title/actions, mobilní navigace, resource list s serverovou paginací a URL filtry, přístupné Input/Select/Textarea/Checkbox/Field, error summary s odkazy, pending/disabled feedback, relation/media picker, confirm dialog s návratem focus, dirty-state. Reuse tokenů Black/Gold/White, existujících primitives a fontů; žádný redesign public shellu. Desktop je primární, základní publikace a oprava výsledku musí fungovat i na 320/390 px.

Každý command má známé vstupy, doménovou capability, očekávanou verzi (`updated_at`, kde existuje), potvrzení nebezpečné akce a české chyby. Konflikt vrátí reload/review, nikdy tichý přepis. Víceřádková změna členství/pořadí musí být transakční; unikátní pořadí galerie/tabulky vyžaduje postup bez dočasného porušení constraints. D03 určí audit ve stejné DB transakci a fail-closed chování, nikoli několik nezávislých HTTP zápisů.

Po commitnuté mutaci invalidovat přesný seznam závislostí. Selhání invalidace nesmí vypadat jako rollback zápisu; UI zobrazí uloženo + problém obnovy, umožní autorizované opakování invalidace bez opakovaného commandu. Nezavádět veřejný endpoint přijímající libovolný tag/path. CSRF/origin ochrana pro Server Actions a explicitní kontrola u Route Handlers; ověřit dle lokálních Next guide, žádná mutace přes GET.

### 4.3 Obsah a sport

Zpravodaj je pracovní označení uživatele s Content Administrator rolí, nikoli čtvrtá role. Článek: koncept → validovaná editace → session-only preview se stejným rendererem → explicitní publikace → úprava/archiv. Povinný excerpt, kategorie, datum a rozsah textu podle skutečných DB constraints; jeden report na `match_id`. Editor první verze serializuje pouze existující `version: 1` a bloky paragraph/heading/list/link z `parseClubBody`. Bold/italic/images/quotes/dividers jsou D05, nikoli automaticky podporovaný rich text. Preview nesmí pustit draft do public cache; žádné sdílecí tokeny v první verzi. Scheduled stav/automatický scheduler se nepřidává; budoucí `published_at` už filtruje public čtení, UI první verze nabízí okamžitou publikaci a bezpečně čte existující budoucí datum.

Sportovní pořadí: sezona a trvalý tým → týmová sezona → soutěž/edice/účast → soupeř/sportoviště → hráči a staff/členství → zápas → oficiální tabulka. Roční přechod vytváří nové vazby, nepřepisuje historii. Hráčská čísla/kapitán/pozice a platnost jsou na členství podle modelu, ne nový globální atribut hráče. Osobní data zůstávají v approved MVP rozsahu.

Zápas: existující `club_side`, skóre home/away, stavy enumu, timezone Europe/Prague, vazby na přesnou účast v edici. Nový zápas před publikací explicitně uložit s `is_public: false` (DB default true). Terminální snapshoty a chráněné vazby řídí DB; formulář je nepřepisuje. Výjimkou v současné DB ochraně je `venue_id`: T030 planner jeho změnu u `played`, `cancelled` a `abandoned` odmítá, ale trigger `set_match_name_snapshots` tuto vazbu nechrání. F5 musí zachovat stejnou neměnnost sportoviště i při přímém API zápisu; mechanismus DB vynucení a případný samostatný migrační rozsah se schválí před implementací F5-P10 (D11). Oprava výsledku potřebuje kontrolu zdroje a audit. Report tvoří článek, nikoli druhou kopii výsledku; galerie už má `match_id`, článek nemá `gallery_id`.

Tabulka spravuje ověřené `standing_entries`: `position` a `points` jsou oficiální hodnoty; `goal_difference` je generated. Nekonstruovat pořadí/body z `matches` ani ze vzorce 3×výhra + remíza. Vložit nové řádky neveřejné až do potvrzení celé sady. `/admin/statistics` v první F5 verzi vysvětlí dostupný zdroj a empty stav bez smyšlených hráčských hodnot; žádný write formulář bez modelu (D06).

### 4.4 Média a galerie

Reuse ověřování souborů připraveného pro T029, pokud bude skutečně dokončeno a schváleno. Nic z T030 nepovažovat za byte validation. Server ověří typ/signaturu/decode, velikost do DB/bucket limitu 25 MiB, rozměry a limit počtu pixelů, názvy a zdroj/práva. Raster JPEG/PNG/WebP/AVIF; důvěryhodné SVG logo má oddělený schválený sanitizační postup. Objem/varianty/dekodér nejsou vybrané závislosti (D07).

Nejdříve ověřený privátní originál v `club-originals`, potom optimalizovaná schválená varianta bez EXIF/GPS v `club-public`, nakonec metadata a attach. Server přiděluje nové ID/cestu, neupsertuje publikovaný objekt. Dokončení uploadu kontroluje skutečný objekt proti manifestu, hash a rozměry. FK original↔variant v DB nyní není; T030 používá neveřejnou evidenci `original_media_id` a společný prefix, nikoli novou DB vazbu. Volbu evidence/reprocessingu řeší D07.

Storage a PostgreSQL nemají společnou transakci: navrhnout evidovaný krokový postup, idempotentní retry a kompenzaci orphan objektů; veřejný objekt nesmí být nahrán před schválením jeho vydání. D08 řeší obejití byte validace přímým Storage API. `club-public` je public bucket: znalost URL zpřístupní bytes i po archivaci `media_assets`/galerie. To se nespraví RLS nad článkem. Soukromé draft fotografie patří pouze do privátního bucketu; citlivé stažení publikovaného souboru potřebuje explicitní odstranění objektu a CDN postflight, nikoli slib absolutního vymazání kopií.

Knihovna zobrazuje alt/source note, minimalizovaná metadata a usage ve všech FK včetně coverů/settings; Sports jen čte/vybírá. Galerie: draft → select existujících public variant → alt text → cover musí být položkou → transakční pořadí → preview/publish/archive. Referencovaný asset nelze hard-delete; Super-only s kontrolou vazeb i při závodu. Běžný editor archivuje, nemaže originály/bytes. Lightbox a článek–galerie jsou mimo první F5 scope do rozhodnutí D05.

## 5. Cílená invalidace veřejného webu

Existující cache má doménové tagy, ne entity tagy. Níže je výchozí minimální mapa; každý modul před implementací doplní prokázané závislosti svého public readeru. Nezavádět globální `revalidatePath('/', 'layout')`. Entity tagy jsou jen možná pozdější optimalizace, bez nutnosti změny DTO.

| Mutace                                 | Existující tagy k invalidaci                                                                                                                  | Dotčené public výstupy / důkaz                                                                                      |
| -------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------- |
| Článek/kategorie                       | `articles`, `homepage`; `club-pages` při klubovém textu                                                                                       | `/novinky`, detail, `/`, příslušné sitemap záznamy; publish/archive a změna kategorie musí odstranit starý výsledek |
| Zápas/termín/výsledek                  | `matches`, `homepage`                                                                                                                         | `/zapasy`, archiv/detail, `/`; nezměnit oficiální tabulku                                                           |
| Tým/týmová sezona                      | `teams`, `team-seasons`, `matches`, `homepage`                                                                                                | `/tymy`, související hráči a zápasy; vazby na tabulku přes její context tags                                        |
| Hráč/členství/staff                    | `players`, `player-team-memberships`, `staff-members`, `team-staff-memberships`, `teams` podle změny                                          | Seznam/detail hráče a příslušné týmové soupisky; historický zápas neztrácí snapshot                                 |
| Sezona/edice/účast/soutěž/soupeř/venue | `teams`, `team-seasons`, `competitions`, `competition-editions`, `competition-team-entries`, `matches`, `standings`, `homepage` podle readeru | Context týmů/tabulky, filtry, termíny/místa; mapovat i hráčský kontext; žádné přepočtení výsledků                   |
| Tabulka                                | `standings`                                                                                                                                   | `/tabulka`, relevantní sitemap; `/statistiky` dál používá svůj pravdivý empty kontrakt                              |
| Galerie/položky                        | `galleries`; `homepage` pouze při konzumovaném featured obsahu                                                                                | `/galerie`, detail, sitemap; published empty detail zůstává noindex dle T027                                        |
| Partner/tier                           | `partners`, `homepage`                                                                                                                        | `/partneri`, `/`; aktivita/pořadí, logo, HTTPS URL                                                                  |
| Event                                  | `homepage`                                                                                                                                    | Event se nyní čte na homepage; nevytvářet neexistující public `/udalosti`                                           |
| Settings/club pages                    | `site-settings`, `club-pages`, `homepage` podle polí                                                                                          | `/klub`, `/kontakt`, metadata a skuteční konzumenti; favicon/highlights viz D10                                     |
| Médium (alt/status/náhrada)            | Tagy všech skutečných konzumentů, dohledané přes usage                                                                                        | Galerie, articles, teams, players, partners, homepage, settings; samotný neexistující `media` tag nestačí           |

Pro publikaci a zejména unpublish/archive nesmí následující nový request dostat starý veřejný obsah. Navržený helper používá okamžité vypršení (`updateTag` v podporované Server Action nebo `revalidateTag(tag, { expire: 0 })` v Route Handleru) a potřebnou `revalidatePath` pro detail/list/sitemap. API ověřit proti instalovaným Next guide `revalidateTag.md`, `revalidatePath.md`, `server-actions.md` a exportům instalované verze; profil `max` dovoluje stale odpověď a nestačí pro stažení obsahu. 300s fallback není náhrada invalidace. Již načtený dokument v cizím browseru invalidace zpětně nevymaže.

Testovat přes dva odlišné kontexty (admin a anonym), předem zahřátou cache, změnu/archiv a následné HTML/metadata/sitemap. Tags/path nebrat z klienta. T029 executor může později použít stejný chráněný invalidation kontrakt, až bude existovat; současný offline planner nic neinvaliduje.

## 6. Navržené pořadí implementačních PR

Každé PR má vlastní acceptance a STOP. Všechny závisejí na vstupní bráně veřejného MVP a explicitním schválení rozsahu vlastníkem. DB/RLS změny zde pouze plánujeme; potřebují samostatný návrh migrace/review a neprodukční důkaz, ne automatický produkční deploy. F5-P01 až P04 nesmí čekat na zabezpečení až v posledním PR.

### F5-P01 — bezpečnostní kontrakt a dorovnání oprávnění

- **Cíl/rozsah:** uzavřít D01–D04/D08 a ověřit baseline capability/ACL; po schválení cíleně dorovnat DELETE policies a upload hranice, řešit pouze doložené mezery. Role/veřejný model zachovat.
- **Prerekvizity:** public MVP launch, rozhodnutí vlastníka, izolovaný Supabase, audit stávajících policies a přímých grantů.
- **Dotčeno:** identity/RLS/Storage migrations, `010_permissions` a nové cílené security scénáře; žádný doménový CMS formulář.
- **Bezpečnost:** Super-only nevratné akce také přes přímé API; účet bez role/neaktivní profil deny; upload validace nesmí jít obejít. Audit transakční návrh D03 připravit pro P04.
- **Akceptace/testy:** anon/bez role/Content/Sports/Super a sjednocení rolí; přímý DELETE, přímý public upload/upsert a změna role; DB lint/advisors/pgTAP, public allowlist a původní RPC beze změny.
- **Riziko/STOP:** regresní uzamčení legitimní práce nebo RLS bypass; vlastník schválí security diff a cookie návrh před P02. Produkční migrace je samostatný STOP.

### F5-P02 — Auth a chráněný `/admin`

- **Cíl/rozsah:** login/logout/reset/callback, proxy refresh, dynamický admin layout/guard, aktuální DB capabilities; jednorázový bootstrap postup bez veřejné registrace.
- **Prerekvizity:** P01, D01/D09, neprodukční Auth e-mail a allowlist redirectů.
- **Dotčeno:** `lib/supabase/server.ts`, navržená Auth/authorization vrstva, `proxy.ts`, admin/Auth routes; public klient/cache oddělené.
- **Bezpečnost:** zvolený cookie model, Secure/HttpOnly dle schválení/SameSite, no-store; validovat session serverově, chránit každou serverovou operaci; žádný secret v bundle.
- **Akceptace/testy:** login → refresh → logout, expired/invalid/revoked session, reset link a zakázaný redirect, účet bez role/neaktivní, dvě paralelní identity; role odebraná během otevřené stránky zastaví mutaci. Auth E2E + header/cookie/bundle test, public smoke.
- **Riziko/STOP:** token refresh race a nedoručený recovery e-mail; schválení Auth gate a identity bootstrapu, žádné automatické založení produkčního účtu.

### F5-P03 — dokončení F3 admin shellu a UI patterns

- **Cíl/rozsah:** český shell/navigace, výše definované formulářové primitives, list/filter/pagination, relation/media picker interface, confirm/error/dirty-state; reálné syntetické příklady, žádné fake dashboard metriky.
- **Prerekvizity:** P02; stávající design tokeny/primitives. Picker data provider zapojí příslušné moduly.
- **Dotčeno:** `components/ui`, nové admin komponenty/layout; public shell beze změny kontraktu.
- **Bezpečnost:** navigation/actions podle capabilities jsou UX; prázdná zakázaná sekce nevydává interní data.
- **Akceptace/testy:** labels/error focus/keyboard/dialog návrat, pending double-submit, cancel/dirty-state, serverová paginace; component testy a Playwright 320/390/768/1440 px, kontrast a overflow.
- **Riziko/STOP:** příliš generické komponenty; owner visual/workflow review. Teprve tato evidence dovoluje uzavřít chybějící F3 rozsah.

### F5-P04 — společné commands, transakční audit a invalidace

- **Cíl/rozsah:** strict input/error/result pattern, authorization před zápisem, optimistic conflict, transakce s auditem dle D03, serverový invalidation helper z §5 a bezpečný retry.
- **Prerekvizity:** P01–P03, schválený D03; syntetický referenční command pro neprodukční průchod, bez provozního importu.
- **Dotčeno:** admin data-access/commands, audit služba/DB procedury podle schváleného řešení, tag/path mapa.
- **Bezpečnost:** actor z session; žádný klientský audit action/actor bypass; RPC jen úzký use case s RLS a omezeným EXECUTE/search_path, ne generické privilegované SQL.
- **Akceptace/testy:** úspěch, nedostatečná capability, konflikt, selhání auditu = žádná doménová změna, rollback všech řádků; selhání invalidace neopakuje zápis; anonymní warm-cache viditelnost. Unit/integration/pgTAP + E2E.
- **Riziko/STOP:** audit aktuálně používá samostatný secret insert; nezaměnit ho za atomicitu. Owner schválí mutation/security gate před doménovými moduly.

### F5-P05 — bezpečný upload a obrazové varianty

- **Cíl/rozsah:** serverem řízený upload jednoho souboru, ověření bytes a práv, privátní originál, omezené veřejné varianty, metadata stripping, idempotentní kroky/cleanup; bez bulk uploadu.
- **Prerekvizity:** P04, D07/D08, případně schválené reusable T029 media utilities; reálný neprodukční vzorek fotografií.
- **Dotčeno:** upload commands, Storage policies dle P01, `media_assets`, soukromá evidence origin/variant; případná závislost až po rozhodnutí v DEPENDENCY_DECISIONS.
- **Bezpečnost:** pouze `media.manage`, server určuje cestu, skutečná type/size/pixel validace; privátní preview short-lived přístup jen oprávněné session; veřejný bucket není staging.
- **Akceptace/testy:** falešný MIME, škodlivé SVG, limit/pixel bomb, zakázaná role, path traversal, retry, DB failure a orphan, odstraněné GPS, anon originals denied a veřejný objekt čitelný. Storage integration + E2E upload.
- **Riziko/STOP:** DB/Storage partial commit, výkon a náklady; owner review variant/limitů/práv a neprodukčního postflightu před použitím moduly.

### F5-P06 — knihovna médií a bezpečné reuse

- **Cíl/rozsah:** list/search/filter/picker, alt/source note/usage, preview, náhrada novým assetem, archivace, potvrzený Super-only delete nepoužitého assetu.
- **Prerekvizity:** P05; reference inventory všech existujících media FK.
- **Dotčeno:** `/admin/media`, `media_assets`, všechny reference a invalidace konzumentů; bez změny public media DTO.
- **Bezpečnost:** read/manage rozdělit; source note/original filename nepublikovat; reference check transakční vůči připojení; bytes delete respektuje D08.
- **Akceptace/testy:** Sports read/pick ano, upload/delete ne; FK attachment/delete race; replacement/alt změna obnoví public konzumenty; retry po storage failure. Integration/Storage/component/E2E.
- **Riziko/STOP:** skrytá reference nebo public URL po archivaci; owner schválí jednoduchý upload→reuse workflow a mazání.

### F5-P07 — sezony, týmy a týmové sezony

- **Cíl/rozsah:** CRUD a deaktivace dle skutečných statusů, výběr aktuální sezony, seasonal profil/image; založení nové sezony bez přepsání historie. Změna `teams.name` nebo `team_seasons.name_override` musí obnovit `team_name_snapshot` všech dotčených neterminálních zápasů (`scheduled`, `postponed`) ve stejné DB transakci s editací a auditem. Terminální `played`, `cancelled`, `abandoned` snapshoty se nemění. Před implementací schválit command/trigger mechanismus dle D11; klient nesmí zadávat snapshot hodnoty.
- **Prerekvizity:** P04/P06; schválená aktuální sezona/týmy.
- **Dotčeno:** `seasons`, `teams`, `team_seasons`, `/admin/seasons`, `/admin/teams`; public T021 a tag mapa.
- **Bezpečnost:** `sports.manage`, explicitní změna current/active, žádný cascade hard delete běžným editorem.
- **Akceptace/testy:** unikátní slug/season, datum sezony, dvě current volby, archive s referencemi; historický zápas po deaktivaci rodiče zůstává dle T024. Přejmenování týmu, nastavení/změna/zrušení `name_override` obnoví odpovídající scheduled/postponed názvy přes `get_public_matches` i zahřátou veřejnou cache; týmová override má přednost a nedotčené týmy i všechny terminální snapshoty zůstanou stejné. Selhání obnovy/auditu vrátí celou transakci. Zod/DB/RLS + T021/T024 public regresní E2E.
- **Riziko/STOP:** směšování týmu a ročníku; owner review přechodu na další sezonu a historické viditelnosti D11.

### F5-P08 — soutěže, účasti, soupeři a sportoviště

- **Cíl/rozsah:** správa katalogů, edicí a účasti konkrétní týmové sezony; reuse existujících soupeřů/venues, bez externí synchronizace.
- **Prerekvizity:** P07.
- **Dotčeno:** `competitions`, `competition_editions`, `competition_team_entries`, `opponents`, `venues`; relation pickery zápasu/tabulky.
- **Bezpečnost:** `sports.manage`; kontrola společné sezony a unikátní účasti; název není důvod vytvořit nový interní tým.
- **Akceptace/testy:** špatná sezona/FK, duplicity, inactive picker, odkazy na historii; session DB testy a public context invalidace.
- **Riziko/STOP:** chybný ročník nebo identita oficiální soutěže; owner schválí katalogový workflow před zápasy.

### F5-P09 — hráči, trenéři a historická členství

- **Cíl/rozsah:** profily `players`/`staff_members`, foto, draft/publish/archive a membership intervaly, číslo/kapitán/role/pořadí podle modelu.
- **Prerekvizity:** P07/P08/P06; potvrzené publikační podklady a D11 pro mládež/historii.
- **Dotčeno:** obě membership tabulky, `/admin/players`, `/admin/staff`; public T021/T023 DTO.
- **Bezpečnost:** `sports.manage`, jen schválená osobní data; Sports vybírá médium, nenahrává; souběžné přiřazení transakční/auditované.
- **Akceptace/testy:** duplicitní číslo/kapitán a neplatné datum podle constraints, přestup/new season bez ztráty historie, publish/archive a anonymní zobrazení. DB/RLS/form testy + player/team E2E.
- **Riziko/STOP:** přepsání membership nebo publikace bez práv; owner schválí roster/transfer scénář.

### F5-P10 — zápasy, výsledek a sportovní preview

- **Cíl/rozsah:** fixture→status→výsledek→explicitní public; session-only `MatchPresentation` preview, oficiální external ID/zdrojová kontrola, čtení existující report/gallery vazby.
- **Prerekvizity:** P08/P09/P04 a schválený mechanismus ochrany historického `venue_id` dle D11; report editor až P13, galerie až P14.
- **Dotčeno:** `matches` a snapshot trigger, `/admin/matches`, T024 public RPC/DTO a cache.
- **Bezpečnost:** `sports.manage`, server odvozuje chráněná pole; create neveřejné, audit výsledku; žádné obcházení terminálních constraints nebo ruční snapshot import. U `played`, `cancelled` a `abandoned` nesmí změna `venue_id` projít serverovým commandem ani přímým DB/API zápisem oprávněného editora; schování či disable pole není bezpečnostní hranice.
- **Akceptace/testy:** obě club sides, skóre/stavy/poločasy, Prague DST, exact competition entry, duplicate external ID, oprava výsledku/conflict, immediate public změna. Pro všechny tři terminální stavy odmítnout výměnu sportoviště i změny null→UUID a UUID→null přes command i přímé DB/API; nezměněné sportoviště projde a plánovaný zápas jej smí změnit. DB `040_public_matches` včetně přesných JSON keys, cílený negativní test historického sportoviště + E2E.
- **Riziko/STOP:** obrácený výsledek nebo změna historie; owner schválí fixture/result workflow; žádný statistikový event editor.

### F5-P11 — autoritativní tabulky

- **Cíl/rozsah:** ruční editace sady řádků jedné edice, oficiální body/pořadí, kontrola zdroje, atomic reorder a public potvrzení.
- **Prerekvizity:** P08/P10; oficiální podklady dodává klub.
- **Dotčeno:** `standing_entries`, `/admin/standings`, public T025; žádný přepočet z matches.
- **Bezpečnost:** `sports.manage`, audit změn, optimistic verze celé editované sady; generated goal difference read-only.
- **Akceptace/testy:** played=won+drawn+lost, právě jeden team/opponent, unikátní pozice/účast, sankční body zachované, swap pořadí bez partial save; pgTAP/integration a public warm-cache E2E.
- **Riziko/STOP:** tabulka odvozená chybným vzorcem; owner potvrdí ruční autoritativní workflow.

### F5-P12 — pravdivá hranice statistik

- **Cíl/rozsah:** `/admin/statistics` ukáže, které ověřené hodnoty existují, odkazy na jejich zdroj a jasný empty stav; bez zápisu neexistujících hráčských statistik.
- **Prerekvizity:** P10/P11, D06.
- **Dotčeno:** admin view, T025 public `/statistiky`; existující skóre/tabulka se spravují v jejich modulech.
- **Bezpečnost:** `sports.read` pro čtení; bez nové tabulky/capability/endpointu. Write až samostatný approved model/ticket mimo tuto první verzi.
- **Akceptace/testy:** bez zdroje žádné nuly vydávané za skutečné statistiky, žádné derived appearances/goals/assists; unit/component + role/public empty regresní E2E.
- **Riziko/STOP:** CMS specifikace může vytvářet očekávání detailních statistik; owner schválí omezenou verzi nebo samostatně zadá model. Neoznačit úplnou správu statistik za dodanou.

### F5-P13 — články, kategorie a klubové stránky

- **Cíl/rozsah:** list/filter, existující block editor, draft/preview/publish/archive, kategorie a `club_pages`, media/relation pickery a existující SEO fields; bez schedule a article-gallery vazby.
- **Prerekvizity:** P04/P06/P10, D04/D05 a OQ-08.
- **Dotčeno:** `articles`, `article_categories`, `club_pages`, public T020/T026, shared `parseClubBody` a renderery.
- **Bezpečnost:** `content.manage`, interní author lookup dle D04, preview bez public cache; role/actor nebrat z UI; link allowlist a žádné raw HTML.
- **Akceptace/testy:** required excerpt/category, valid/invalid body, XSS/link, jeden match report, kategorie inactive, dirty-state, publish→anonymous→archive→404/empty a metadata/sitemap; `050_public_article_body`, unit/component/E2E.
- **Riziko/STOP:** nový editor formát nekompatibilní s T026; zpravodaj/owner schválí reálný redakční průchod a očekávání D05.

### F5-P14 — galerie

- **Cíl/rozsah:** draft/preview/publish/archive, vztah team/match, select fotografií, alt precedence, cover a atomic reorder; bez lightboxu.
- **Prerekvizity:** P06/P10/P13, D05/D08.
- **Dotčeno:** `galleries`, `gallery_media`, public T027.
- **Bezpečnost:** `content.manage`, jen aktivní `club-public` varianty pro vydání, původní soubory nepřijdou do public HTML ani OG.
- **Akceptace/testy:** cover je položkou, duplicate/order swap, empty publication odmítnuta v CMS, nepublic/inactive media odmítnuta; DB `060_public_gallery_contract`, keyboard pořadí a public E2E.
- **Riziko/STOP:** DB dovoluje některé širší stavy než CMS; zachovat T027 bezpečný empty/noindex fallback. Owner schválí album workflow a práva fotografií.

### F5-P15 — partneři

- **Cíl/rozsah:** správa identit, tier/order/logo/HTTPS URL a aktivace/deaktivace; jen schválené údaje.
- **Prerekvizity:** P06/P04, klubem schválené identity; tier policies ověřit zvlášť (dnes čtení přes `content.read`, INSERT/UPDATE/DELETE přes `partners.manage`).
- **Dotčeno:** `partners`, `partner_tiers`, public T028 a homepage.
- **Bezpečnost:** `partners.manage` pro zápisy partnerů i `partner_tiers`, `content.read` pro jejich administrativní čtení; create partnera explicitně inactive do potvrzení, ne DB default active; žádné neověřené logo. Hard delete navíc respektuje schválené Super-only dorovnání D02.
- **Akceptace/testy:** URL protocol, duplicate identity, deterministic tier/order, inactive logo/partner, immediate public změna; RLS/form + T028 E2E.
- **Riziko/STOP:** zásah do schválené partnerské hierarchie; owner schválí pořadí a publikační workflow.

### F5-P16 — nezápasové události

- **Cíl/rozsah:** draft/publish/archive, čas/místo/obrázek a volitelný tým; public aktualizace skutečného homepage konzumenta.
- **Prerekvizity:** P06/P08/P04.
- **Dotčeno:** `events`, `/admin/events`, homepage DTO; žádná nová public event route.
- **Bezpečnost:** `events.manage`, Prague timezone, media reference, nezdvojovat zápas jako event.
- **Akceptace/testy:** end>=start, missing/invalid venue, DST, published_at, archive a warm homepage cache; unit/DB/RLS/E2E.
- **Riziko/STOP:** duplicitní zápas nebo nefunkční odkaz; owner schválí nezápasový scénář.

### F5-P17 — klubová nastavení, SEO a redirecty

- **Cíl/rozsah:** singleton contact/social/default SEO a již konzumovaná pole; omezené featured reference jen po D10; Super-only interní redirect správa s konkrétním runtime consumerem až po schválení jeho rozsahu.
- **Prerekvizity:** P13–P16, D10 a případně D12; mapování všech veřejných konzumentů.
- **Dotčeno:** `site_settings`, `redirects`, public club/homepage/SEO; bez builderu/hero konfigurace nebo libovolného canonical/noindex pole navíc.
- **Bezpečnost:** aktuálně pouze `settings.manage`/`redirects.manage` (Super); validované contact/social JSON; redirect loop/open redirect odmítnout; canonical origin se nemění formulářem.
- **Akceptace/testy:** singleton, invalid JSON/URL, Content pokus o celý settings update zamítnut, featured draft odmítnut, změna prokázaná ve veřejném výstupu; target/loop redirect test pokud schválen; SEO/cache E2E.
- **Riziko/STOP:** DB pole, které veřejný web nepoužívá, vytváří falešný příslib; owner musí schválit D10/D12 před rozšířením, jinak vystavit jen funkční subset.

### F5-P18 — uživatelé a role UI

- **Cíl/rozsah:** pozvání, stav, přidělení/odebrání tří rolí, deaktivace, řízená Auth revokace; bez hesel v CMS a bez čtvrté role.
- **Prerekvizity:** P02/P04, schválený bootstrap a D09; P17 pro provozní kontext.
- **Dotčeno:** `/admin/users`, identity tabulky, úzké server Auth Admin calls, audit.
- **Bezpečnost:** `users.manage` a čerstvá identity, poslední aktivní Super ochrana včetně konkurence; deaktivovaný profil deny i při chybě Auth call. Žádný běžný data CRUD přes secret.
- **Akceptace/testy:** Content/Sports přímý invite/assign odmítnut, role odebraná v jiné session, duplicita pozvánky, částečné selhání, poslední Super race; integration/pgTAP/E2E s test e-mail řešením.
- **Riziko/STOP:** uzamčení všech správců a delivery; owner schválí provozní vlastníky účtů/recovery. Produkční pozvánky mají zvláštní approval.

### F5-P19 — dashboard a Super-only audit UI

- **Cíl/rozsah:** skutečný upcoming/latest, drafts, rychlé akce a doménová varování; audit list/filter podle aktéra/zdroje/času pouze pro Super. Žádné fake analytics.
- **Prerekvizity:** P10–P18, D09; shell v P03 do té doby nabízí jen oprávněnou navigaci.
- **Dotčeno:** `/admin`, `/admin/audit`, minimální dashboard DTO a `audit_log` read.
- **Bezpečnost:** `dashboard.read` plus capability každého podkladu, `audit.read` pro log; Content/Sports nedostanou celý log ani přes dashboard recent activity. Vlastní doménové přehledy bez audit leak.
- **Akceptace/testy:** empty/error stavy, role-specific quick actions, zakázaný audit URL/API, filtr/paginace bez scan všech dat, české varování; unit/integration/E2E.
- **Riziko/STOP:** dashboard obchází profil/audit read; owner schválí praktický obsah a retenci před akceptací.

### F5-P20 — úplná neprodukční akceptace a provozní předání

- **Cíl/rozsah:** sjednotit role/module E2E, responsive/a11y/SEO regresi, restore metadata+objektů, provozní recovery/rollback runbook a návod pro klub. Bez automatického launch/deploye.
- **Prerekvizity:** všechny přijaté P01–P19, uzavřená relevantní rozhodnutí, izolované reprezentativní podklady a účty.
- **Dotčeno:** testy/runbook/help, aktuální stav až po schváleném milníku; veřejné kontrakty zachovat.
- **Bezpečnost:** přímá DB/Storage API negativní matice, user revocation, secret/bundle scan, audit a upload/delete závody; explicitní kontrola vypnutí automatického DB deploye před migračním merge.
- **Akceptace/testy:** §8 gates; člen klubu zvládne článek, výsledek, roster, galerii/partnera, archiv a recovery bez kódu. Oddělené evidence lokální/CI/preview/production.
- **Riziko/STOP:** zelené testy nahrazují owner acceptance; po neprodukčním přijetí STOP. Produkční F5 nasazení vyžaduje nové explicitní schválení a postflight, není součástí tohoto plánování.

## 7. Rozhodnutí a rozpory

Všechny následující položky mají stav **REQUIRES OWNER DECISION**. Návrhy nejsou schválení. Zablokovat dotčený implementační krok, ostatní plánování může pokračovat. D02 například není žádost znovu schválit existující Super-only princip, ale požadavek schválit konkrétní nápravu nesouladu policies.

| ID  | Doložený rozpor / otevřená otázka                                                                                                                                                                 | Návrh k rozhodnutí                                                                                                                                                                                           | Blokuje                        |
| --- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ------------------------------ |
| D01 | Architektura §9.1 vyžaduje HttpOnly, žádné browser tokeny; instalovaný `@supabase/ssr` má `httpOnly: false` a browser client očekává sdílenou session. Chybí revocation/session provozní politika | Ověřit a schválit server-only Auth orchestration se Supabase SSR, cookie refresh/callback a citlivou čerstvou kontrolou; případná odchylka od architektury vyžaduje výslovné rozhodnutí                      | P01/P02                        |
| D02 | Architektura/plán Super-only hard delete vs. doménové DELETE a Storage DELETE policies povolující `content.manage`, `sports.manage`, `media.manage`                                               | Cílený RLS/Storage hardening s `hard-delete.execute`, FK/race ochranou; nestačí schovat tlačítko                                                                                                             | P01/P06 a všechny delete flows |
| D03 | Audit specifikován u mutací, dodaná audit služba je samostatný secret insert; více HTTP requestů nejsou transakce a přímé DB writes mohou obejít app audit                                        | Schválit DB transakční mechanismus a audit coverage včetně přímých povolených writes; upřednostnit úzké RLS-respecting commands/triggers, actor z auth kontextu, fail closed, žádný univerzální service CRUD | P04 a doménové mutations       |
| D04 | CMS autor/author filter vs. `profiles` SELECT jen vlastní/Super; Content nemůže načíst profily ostatních autorů                                                                                   | První verze autor = ověřený editor + read-only existing reference, nebo schválený minimální bezpečný author lookup; ne grant celé profiles                                                                   | P13                            |
| D05 | Spec §18 rich elements a gallery vztah vs. parseClubBody jen 4 bloky a žádné article-gallery FK; specifikace/plán zmiňují více než dodané MVP                                                     | Schválit v1 čtyřblokový editor bez vazby/lightboxu, rozšíření až separátní kompatibilní model/public contract PR; neinventovat nové JSON keys                                                                | P13/P14                        |
| D06 | Spec správa player/match statistik vs. chybějící tabulky/zdroj a T025 empty; spec §39 preferuje vypočtené body vs. autoritativní points/position                                                  | Zachovat oficiální points/position, schválit pravdivý statistics subset; nový statistikový model pouze zvláštní zadání s datovým zdrojem                                                                     | P11/P12                        |
| D07 | Chybí transformační mechanismus/rozměry/pixel limit, objem OQ-11 a DB vazba origin↔variant/rights workflow                                                                                        | Vyhodnotit skutečné snímky, schválit varianty, decoder/závislost a soukromou evidenci bez automatické změny schema; T030 evidence není DB FK                                                                 | P05/P06                        |
| D08 | Server file validation vs. přímý upload policy jen `media.manage`, povolený SVG/MIME deklarace; public bucket přístup nesleduje publish status                                                    | Schválit nemožnost nevalidovaného public uploadu, privátní staging a úzký validační/promotion postup s odpovídající Storage oprávněními; dořešit bytes deletion/CDN, ne pouze metadata archiv                | P01/P05/P06/P14                |
| D09 | OQ-08/OQ-13: kdo publikuje a za jak dlouho, audit retence (24 měsíců jen návrh), incident/recovery a MFA pro Super                                                                                | Potvrdit jména/odpovědnost bez nové role, publikační očekávání a retenci/přístup, recovery a MFA policy; žádný nový přístup Content/Sports k audit logu                                                      | Auth produkce, P13/P18/P19/P20 |
| D10 | Spec configurable hero/highlights/favicon/global SEO vs. část DB polí bez public consumeru, statická ikona v layoutu a žádný hero builder; DB redirects nemají runtime consumer                   | Schválit funkční omezený subset a případně cílené public consumer PR v P17; do té doby nevystavovat neúčinné controls, změnu public chování nepřijmout skrytě                                                | P17                            |
| D11 | Spec archive ukrývá obsah, ale současně chce zachovat historii; public historical match RPC může číst po deaktivaci rodičů; mládež vyžaduje skutečný publikační proces                            | Potvrdit význam jednotlivých archive/deactivate akcí a mládežní práva; UI vždy vysvětlí dopad, nic se nemaže kvůli nové sezoně                                                                               | P07/P09/P10                    |
| D12 | Architektura připouští omezené Content settings, ale seed nemá scoped capability a `settings.manage` povoluje celý singleton                                                                      | První verze Super-only settings; Content spravuje club_pages. Pokud klub chce settings delegation, samostatná explicitní field allowlist/server/DB strategie, ne přidání celé capability                     | P17                            |

D11 před F5-P07 zahrnuje schválení transakčního command/trigger mechanismu obnovy názvů neterminálních zápasů po editaci týmu/týmové sezony. Současný `set_match_name_snapshots` běží jen při INSERT/UPDATE `matches`; invalidace tagů sama uložený snapshot nezmění. Obnova snapshotů musí předcházet invalidaci po commitu, se zachováním všech terminálních snapshotů a regresním testem F5-P07.

D11 před F5-P10 zahrnuje také schválení konkrétního DB mechanismu neměnnosti historického `venue_id` a jeho migračního rozsahu. Doložená mezera: T030 chrání sportoviště pouze v offline planneru, současný DB trigger nikoli. Akceptace musí prokázat odmítnutí změny i při přímém DB/API zápisu, nikoli pouze ve formuláři. Tento plán žádnou migraci neprovádí ani neschvaluje její produkční nasazení.

Cookie odchylka ověřena také v [Supabase SSR advanced guide](https://supabase.com/docs/guides/auth/server-side/advanced-guide): browser refresh potřebuje sdílenou session; proto samotné přepsání defaultu není hotové řešení. [Storage access control](https://supabase.com/docs/guides/storage/security/access-control) odlišuje upload/upsert oprávnění; úspěšný INSERT sám neprokazuje bezpečnou náhradu ani byte validation. Tyto vendor zdroje upřesňují rizika, nemění schválenou klubovou architekturu.

## 8. Quality Gates a schvalování

| Gate                  | Minimální důkaz                                                                                                                                  | STOP / rozhodnutí                                                          |
| --------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------ | -------------------------------------------------------------------------- |
| G0 — vstup F5         | T029 přijaté veřejné MVP a skutečný launch, owner souhlas se zahájením; fresh main, relevantní D decisions                                       | Samotný plán nebo merge PR #36 F5 neodemyká                                |
| G1 — security/Auth/F3 | P01–P03: role matrix na DB/API/UI, refresh/recovery/deny, public cache izolace, admin keyboard/responsive review                                 | Owner schválí security a dokončení F3                                      |
| G2 — commands/media   | P04–P06: atomic audit/rollback, cache po archive, bytes validace, přímé Storage bypass testy, private/public skutečné objekty a failure recovery | Owner schválí media workflow; prod upload není součástí neprodukčního PASS |
| G3 — sport            | P07–P12: sezonní historie, obě club sides, snapshot integrity, official standings a statistics empty                                             | Owner sportovní acceptance, žádné externí API                              |
| G4 — redakce/klub     | P13–P17: editor v1, preview izolace, publish/archive, fotografie/práva, partner identity, settings skutečný dopad                                | Owner a pověřený redaktor provedou workflow                                |
| G5 — provoz F5        | P18–P20: user revocation, poslední Super, audit/read/retence, restore/runbook a praktická akceptace                                              | Samostatné owner approval před produkcí                                    |

Každé implementační PR: cílený format a `git diff --check`, lint, typecheck, relevantní Vitest/component testy a build. Dotčená DB/RLS/Storage: čistý lokální Supabase z migrací, DB lint/advisors, pgTAP pozitivní i negativní všechny role plus bez role/inactive, session integration a Storage smoke. Dotčený workflow: Playwright admin scénář + související public regrese. Milníky G1–G5 rozšiřují rozsah až na úplnou relevantní sadu, v G5 celý `npm run format:check`, lint, typecheck, test, build, test:e2e a CI security checks. Windows historické CRLF selhání se eviduje, neopravuje plošně v doménovém PR; čistý CI musí PASS.

UI QA: 320/390/768/1440 px, český dlouhý text, keyboard/focus/labels/error summary, contrast, žádný page overflow; responsive tabulky lze lokálně scrollovat. SEO: admin/Auth/preview neindexovat a nedávat do sitemap; public canonical/OG/sitemap po publikaci i archivaci ověřit. Kontrola klientského bundle a repo secrets je povinná pro Auth/upload/admin klient. Chybějící prostředí = NOT RUN, nikoli PASS.

PR vzniká z čerstvého `origin/main` v samostatné `codex/*` větvi. Přesný head a `CI / verify = PASS` jsou nezbytné, ale neopravňují merge. Owner review/approval → povolený merge → post-merge CI na přesném merge SHA → closeout. Nastavení Supabase automatického deploye ověřit před migračním merge; production DB/import/deployment mají vlastní approval/preflight/postflight. Před schváleným milníkem nepovýšit CURRENT_STATE na plánovaný stav.

**Doporučený první implementační krok po otevření G0:** F5-P01 s konkrétními schválenými D01/D02/D03/D08. Před veřejným MVP lze připravovat jen dokumentaci a zvlášť autorizované T029 neprodukční intake kroky z druhého dokumentu. Po tomto plánovacím draft PR je STOP.
