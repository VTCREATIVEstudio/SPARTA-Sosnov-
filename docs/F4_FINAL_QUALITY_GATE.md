# F4 Final Quality Gate — veřejné MVP

**Ticket:** T029 · **stav:** BLOCKED · **historický audit:** 10. 10. 2026 · **aktualizace CI a dependency gate:** 23. 10. 2026

**Původní baseline auditu:** `origin/main` = `3cfe94b9d99d3509cf93ea7b510ce2948c715e3c`; čistý strom před založením `codex/f4-final-quality-gate`. Auditní opravy PR #32 vstoupily do `main` v commitu `cecb5a9ce7e76dc99fc5d1b66a29398c115111f6`. Pozdější T030 a jeho merge/CI evidenci uvádí `T030_CONTENT_INTAKE_PLANNER.md` a `CURRENT_STATE.md`.

**T028:** PR #31, merge SHA shodné s baseline, post-merge CI / verify [37981876443](https://github.com/VTCREATIVEstudio/SPARTA-Sosnov-/actions/runs/37981876443) **SUCCESS** na přesném SHA.
**Rozhodnutí:** **BLOCKED pro přijetí F4 a předprodukční přípravu**. Jde o auditní výsledek, nikoli o schválení produkčního nasazení.

## Novější provozní evidence — T029-ENV-04/05, 24. 10. 2026

- `origin/main` je po merge PR #54 na
  `c708c0cef97e528a47b76fc65a96bacbc4664694`. PR CI `40119780096` na
  přesném HEAD `7b387bd5d008f74b80c83dd2b6c843a4fb8702d7` prošlo včetně
  databázových/RLS/Storage kontrol a všech E2E. Post-merge CI
  `40120514900` skončilo SUCCESS na přesném merge SHA. T029-ENV-05 DONE.
- Existující Vercel `vaclav2/sparta-sosnova` je propojen s GitHubem, produkční
  větev je `main`. Alias `sparta-sosnova.vercel.app` byl obnoven. Produkční
  deployment `dpl_8ZPfr4SivJmnuwRQYP5SeQMT2Vth` je READY na merge SHA.
  Autentizované HTTP čtení homepage a dalších 11 veřejných tras prošlo;
  po merge znovu PASS homepage, partneři, robots a sitemap (43 URL).
  Produkční canonical používá správný HTTPS origin a odpovědi nemají
  Preview zákaz indexace. Vlastní klubová doména mimo `vercel.app` nebyla
  doložena; tento platformní alias neuzavírá OQ-10 ani veřejný launch.
- Skutečné Vercel Preview na přesném PR HEAD prošlo v prohlížeči:
  canonical na vlastní URL větve, `X-Robots-Tag: noindex, nofollow`, robots
  `Disallow: /`, prázdná sitemap, funkční skip link, viditelný H1 a žádný
  horizontální overflow při 320/390/768/1440 px. Žádné page errors ani
  console warnings/errors. Jde o bezpečný fallback bez DB, nikoli
  akceptaci skutečného obsahu. Lokální browserový kontrakt 2/2 PASS je v CI.
- Supabase `gugowshjjaooxfpagmje` je ACTIVE_HEALTHY v `eu-west-1`.
  Veřejné Production proměnné odpovídají projektu a klíč přijalo API.
  RLS 31/31, anon tabulkové zápisy nenalezeny, všech 12 interních F4-01
  sloupců zamítnuto katalogově i skutečnými GET sondami (`42501`).
  Veřejná datová vrstva prošla 12 diagnostickými scénáři včetně validace
  vstupů a simulované redakce chyby; produkční tabulky nebyly měněny.
- Vercel Authentication zůstává zapnutá na všech deploymentech.
  Vývojový OIDC token má přístup k vlastnímu Preview; Production odmítá
  `TRUSTED_SOURCES_ENVIRONMENT_MISMATCH`. Toto očekávané omezení nebylo
  rozšířeno; produkční HTTP bylo ověřeno přes autentizovaný Vercel účet.
- Obsah stále: 0 zápasů/článků/galerií, 3 partneři, 1 tým, 36 hráčů;
  oba Storage buckety bez objektů. Publikační úplnost a práva nejsou tímto
  auditem potvrzeny. Produkční serverový secret nebyl čten ani použit.
- CLI `supabase projects list` v současném lokálním kontextu neobsahuje
  projekt SPARTA, zatímco připojený MCP ho čte. Příčina rozdílu identity
  versus oprávnění není ověřena. Globální přihlášení nebylo měněno;
  bezpečný plný vzdálený export a restore nadále nejsou doloženy.

Tvrzení o nenalezeném hostingu v následujícím snapshotu je historické.
T029 stále blokuje schválený skutečný obsah/média, úplná záloha a obnova,
finální bezpečnostní/obsahová akceptace a release rozhodnutí. Dostupnost
chráněného webu neznamená veřejné vydání ani vlastnictví klubové domény.

### T029-QA-02 — Next.js 16 scroll kompatibilita

Root HTML nyní deklaruje `data-scroll-behavior="smooth"`, jak vyžaduje
instalovaný Next.js 16 pro dočasné vypnutí CSS smooth scroll při SPA
přechodech. CSS smooth scroll pro kotvy i reduced-motion pravidlo zůstávají
zachované. Jde o integraci dříve lokálně ověřené opravy do aktuálního main;
původní worktree `t029-local-qa` a jeho čtyři rozpracované soubory se nemění.
`next dev` současně regeneroval pouze úroveň nadpisu v instrukčním bloku
AGENTS.md; pravidla bloku zůstala stejná.

Lokálně existující foundation Playwright sada 8/8 PASS: sémantický shell,
skip link, mobilní navigace, overflow při 320/390/768/1440 px a reduced
motion. TypeScript, cílený ESLint, Prettier a whitespace PASS. Stav REVIEW;
úplné CI a nové deploymenty se ověřují na konkrétním PR SHA.

## Historická provozní evidence — read-only audit a post-merge CI, 23. 10. 2026

Tato sekce spojuje živé read-only kontroly Supabase, GitHub a Vercel z 23. 10.
2026 s následným post-merge CI PR #43. CI dokládá software gate na přesném
merge SHA; nejde o úplný katalogový drift audit, preview QA ani release approval.

| Oblast             | Aktuální zjištění a rozsah důkazu                                                                                                                                                                                                                                                                                                         |
| ------------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| GitHub `main` a PR | `main` je `4910c1496e69525dccaef73555cd3c09de13f88c`; PR #43 (T029-S1) je sloučeno. PR #42 zůstává otevřeným DRAFT PR.                                                                                                                                                                                                                          |
| Post-merge CI `main` | Běh `39886445240` na přesném merge SHA skončil **SUCCESS**; formát, lint, typecheck, unit/component, dependency audit, secret scan, build, lokální DB/RLS kontroly a veřejné E2E T024–T028 prošly. Dependency gate uvedl `found 0 vulnerabilities` pro produkční závislosti.                                                                                                                                                                                                 |
| Historický CI PR #42 | Běhy `39883481617`, `39883687373` a `39883927265` selhaly na dependency auditu před opravou; poslední běh byl na HEAD `63ab5b68781ab7ada5fb3b9ea534c13e26a808a8`. Kritické Next.js advisory se vztahovalo na `16.0.0–16.4.0`. Oprava PR #43 aktualizovala `next` a `eslint-config-next` `16.3.8` → `16.4.2`. Historické selhání nepopisuje současný merge SHA. |
| Ochrana `main`     | Branch metadata současně vrací `protected=false` a `protection.enabled=true`, s prázdnými povinnými checks. GET branch protection vrátil 403 `Resource not accessible by integration`; GET rulesets vrátil 403 s omezením plánu pro privátní repo. Efektivní pravidla a vynucení review/checků jsou **UNKNOWN**. Pravidla nebyla změněna. |
| Supabase a migrace | `Web_SPARTA_Sosnova` (`gugowshjjaooxfpagmje`, `eu-west-1`) hlásí `ACTIVE_HEALTHY`, PostgreSQL 17.6. Vzdálená historie obsahuje 12 migrací včetně `20261009210000_f4_restrict_anon_public_columns`.                                                                                                                                        |
| F4-01 granty       | Read-only `has_column_privilege` vrátilo `false` pro všech 12 interních sloupců F4-01; anonymní tabulkové zápisy nebyly nalezeny. F4-01 je technicky ověřena v tomto omezeném rozsahu a její migrace se neopakuje. Dřívější P1 údaje v historických částech popisují stav před jejím nasazením.                                           |
| Obsah              | Read-only počty: zápasy 0, články 0, galerie 0, `gallery_media` 0, partneři 3, `site_settings` 1, týmy 1, hráči 36. Dávka v4 nebyla nalezena v repozitáři ani prohledané klubové záloze; její obsah, schválení ani práva fotografií nejsou ověřeny.                                                                                       |
| Storage            | `club-public` je public, `club-originals` private; oba mají 0 objektů. Bez konkrétních objektů není potvrzeno veřejné načítání ani obsahová/media QA.                                                                                                                                                                                     |
| Hosting a preview  | Připojený Vercel účet neobsahuje projekt SPARTA; nalezený `de-asistent` je nesouvisející. To nevylučuje hosting mimo tento účet. Hosting, preview, produkční env, doména/DNS/TLS zůstávají **UNKNOWN/BLOCKED**.                                                                                                                           |
| Záloha a obnova    | Aktuální DB/Storage záloha ani úspěšný restore test nebyly doloženy. T031-02 exporter je read-only a nepokrývá Auth ani Storage objekty; není úplnou zálohou.                                                                                                                                                                             |
| Security Advisor   | Aktuálně hlásí veřejně volatelnou `SECURITY DEFINER` RPC `get_public_matches` a vypnutou ochranu Auth proti uniklým heslům. RPC je záměrně veřejné; jeho přesný veřejný kontrakt vyžaduje finální review. Leaked-password ochranu vyřešit před zpřístupněním Auth/adminu, který je mimo MVP.                                              |

T029 proto zůstává **BLOCKED** kvůli chybějícímu schválenému obsahu a médiím,
chybějící dávce v4, neověřenému hostingu/preview, záloze a obnově, bezpečnostní
akceptaci a finální release QA. Aktuální čtení grants neprokazuje úplnou RLS,
katalogovou nebo veřejnou aplikační kontrolu. Dependency blocker Next.js byl
opraven PR #43 a produkční dependency audit v jeho post-merge CI je PASS; to
neodstraňuje provozní blokace T029 ani neuděluje release approval.

Historická dokumentační synchronizace PR #33 vycházela z `origin/main`
`9e9e892defd080411870a5cf1be591b551f262d8` (PR #40, post-merge CI
`38138097688` SUCCESS). Nepřináší nové nezávislé ověření produkce.
T030-REWORK je DONE (PR #36), T031-01 DONE (PR #39), T031-02 bylo tehdy
NOT STARTED. Tento stav je překonaný PR #41; aktuální merge/CI evidence je
v `CURRENT_STATE.md` a provozním snapshotu výše.

## Rozsah a evidence veřejných tras

Repozitářové kontrakty byly čteny na baseline; níže uvedený CI běh ověřil čerstvý lokální Supabase se seedem a izolované E2E fixtures. Skutečný vzdálený obsah ani deployment nebyly ověřeny. „Ověřeno“ proto znamená kód a uvedené testovací prostředí.

| Oblast | Ověřený kontrakt a důkaz |
| --- | --- |
| `/` | Public shell, navigace, empty stavy, partnerství, 404, skip link, mobilní menu, canonical, OG, robots a sitemap: `tests/e2e/homepage.spec.ts`, `tests/e2e/foundation.spec.ts`. |
| `/klub`, `/kontakt` | Jediný zdroj `site_settings`, publikovaný klubový text, bezpečný empty/error stav, SEO; `/klub/kontakt` 308: `tests/e2e/club-contact.spec.ts`, `docs/T020_CLUB_CONTACT.md`. |
| `/tymy`, detail | Aktivní tým/sezona a veřejná soupiska, 404, canonical, responsivita a focus: `tests/e2e/teams.spec.ts`, `tests/unit/teams-*.test.ts`. |
| `/hraci`, detail | Publikovaní hráči, časově platná členství, bez soukromých polí v UI, 404, mobilní dlouhé jméno, touch/focus: `tests/e2e/players.spec.ts`, `tests/unit/players-*.test.ts`. |
| `/zapasy`, detail, `/zapasy/archiv` | Jeden `MatchPresentation`, status/skóre, historické snapshoty, stránkování, 404, canonical a noindex: `tests/t024-e2e/matches.spec.ts`, `tests/e2e/standings-statistics.spec.ts`. |
| `/tabulka`, `/statistiky` | Autoritativní `standing_entries`; statistiky mají pravdivý empty state bez schváleného zdroje; 320 px tabulka, focus a SEO: `tests/t025-e2e/standings.spec.ts`. |
| `/novinky`, detail | Publikace/validovaný JSON, stránkování, bezpečné odkazy, 404, canonical, NewsArticle a sitemap: `tests/t026-e2e/news.spec.ts`, `supabase/tests/database/050_public_article_body_contract.test.sql`. |
| `/galerie`, detail | Publikovaná galerie s dostupnými `club-public` médii, stránkování, 404, alt precedence, canonical a ImageGallery: `tests/t027-e2e/gallery.spec.ts`, `supabase/tests/database/060_public_gallery_contract.test.sql`. |
| `/partneri` | Aktivní schválené identity/kategorie, HTTPS odkazy s `noopener noreferrer`, mobilní/desktop rozložení, focus, canonical a sitemap: `tests/t028-e2e/partners.spec.ts`. |

Veřejné repository jsou `server-only`, vybírají konkrétní pole a převádějí je na veřejná DTO. Aplikační chyby nevracejí DB detail; `app/error.tsx` zobrazuje obecný stav. Testy ověřují empty/error, 404, publikaci, navigaci, pořadí, stránkování, klávesnici a horizontální overflow v relevantních trasách. Nejde o vizuální ani automatizovaný WCAG audit skutečného nasazení; ten čeká na preview se schváleným obsahem.

## Historické kontroly původního auditu

| Prostředí | Výsledek |
| --- | --- |
| Post-merge CI T028, přesný baseline HEAD | Format, lint, typecheck, unit/component, dependency audit, secret scan, build bez public env, data-backed build, public bundle scan, Storage smoke, DB lint/advisors, **168 pgTAP**, E2E **48 + 10 + 1 + 5 + 4 + 4 + 1 PASS**. |
| Lokální Windows checkout | `npm test`: **205 PASS / 4 SKIP**; lint, typecheck, dependency audit (**0 zranitelností**), secret scan: **PASS**. `npm run build` s `SITE_URL=http://127.0.0.1:3000`: **PASS** bez public Supabase env; první pokus bez `SITE_URL` skončil očekávanou validační chybou. |
| Formátování | Výchozí `npm run format:check` lokálně hlásí **140** převážně historických CRLF souborů; přesný baseline v Linux CI je **PASS**. Kontrola s `--end-of-line auto` narazila pouze na ignorovaný lokální `supabase/.temp/linked-project.json`. Změněné dokumenty kontrolovat samostatně. |
| Nezávislé review | Read-only kontrola bezpečnosti, rout, SEO a a11y potvrdila P1 Data API grant a známá podmíněná rizika; žádnou další prokázanou P0/P1 regresi nenašla. |

CI log má jeden hydration warning při E2E, který test sám vyvolal změnou textu dlouhého jména v DOM před dokončením hydratace (`tests/e2e/players.spec.ts`); všech 48 obecných E2E testů prošlo. Další LCP/smooth-scroll upozornění zůstávají neblokující výkonový follow-up, bez naměřeného produkčního dopadu.

## Dokumentační REWORK PR #33 — lokální kontrola 11. 10. 2026

- Nedestruktivní merge převzal PR #40; aplikační kód, testy, CI a migrace
  se proti ověřenému `origin/main` nemění. Diff tvoří šest dokumentů.
- Lokálně: lint, typecheck, secret scan a produkční build bez public Supabase
  env (`SITE_URL=http://127.0.0.1:3000`) PASS; Vitest **304 PASS / 6 SKIP**
  (DB integrace bez lokálního Supabase).
- T024 public match E2E: **10/10 PASS**, včetně canonical při stránkování
  archivu, klávesnice a overflow kontrol při 320/390/768/1440 px.
- Historické CI `38027976956` na `38bbe3714406fd4ffdc7c221da6ca22916634a7b`
  selhalo v archive pagination testu: canonical count očekával 1, dostal 2.
  Na aktualizované větvi se chyba lokálně nereprodukovala. To nedokazuje
  trvalou opravu ani příčinu; aplikační oprava není součástí tohoto REWORK.
- Markdown je v `.prettierignore` ignorován; cílený Prettier check jej
  nevaliduje. Samostatně zkontrolovány whitespace, konfliktní značky,
  Markdown bloky, místní odkazy, časový rozsah evidence a konzistence SHA/stavů.
- Přesný finální HEAD, GitHub CI / verify a výsledek T024 na Linuxu patří
  do popisu [PR #33](https://github.com/VTCREATIVEstudio/SPARTA-Sosnov-/pull/33).
  Lokální PASS nenahrazuje CI ani závěrečné review vlastníka.
- Produkce, skutečný obsah a vizuální/WCAG akceptace nasazeného webu nebyly
  nově ověřeny. T029 zůstává **BLOCKED**; PR zůstává DRAFT do rozhodnutí vlastníka.

## Nálezy a zbývající rizika

**Původní závažnosti: P0 0 / P1 2 / P2 1 / P3 3.** Historické read-only ověření
10. 10. 2026 od 02:52 UTC potvrzuje F4-01 v produkční historii a technický
PASS uvedených postflight kontrol. Automatické provedení po merge je doložené
logem Supabase; procesní nález F4-07 měl P1. Vlastník následně potvrdil vypnutí
`Deploy to production`: F4-07 je **MITIGATED / OWNER-CONFIRMED** pro nastavení
integrace, bez přímého přečtení přepínače Codexem. F4-02 a T029 zůstávají
BLOCKED. Podrobná historická evidence a preflight pro další migrace jsou v
[`deployment runbooku`](T029_F4_01_DEPLOYMENT_RUNBOOK.md#historický-read-only-postflight--10-10-2026).

| ID | Priorita | Příčina a dopad | Minimální další krok |
| --- | --- | --- | --- |
| F4-01 | P1 při nálezu | Při postflightu 10. 10. 2026 12/12 interních sloupců zamítnuto katalogově i živým PostgREST (`42501`); všech 31 veřejných sloupců a 7 veřejných embed dotazů prošlo. Historie obsahuje správnou verzi i název migrace. Log Supabase dokládá její provedení 01:18:08 UTC po merge PR #32. | Technická náprava ověřena v uvedeném rozsahu; migraci ani opravu historie neopakovat. Schvalovací proces řeší F4-07. |
| F4-02 | P1 | Původní úplné katalogové porovnání před F4-01 nenašlo neobjasněný drift. Omezený postflight z 10. 10. 2026 potvrdil RLS 31/31, zákaz anon tabulkových zápisů, pět validních FK a migrační historii 12/12. Obsah i Storage byly při postflightu prázdné, hosting/env/doména nepřipravené; linked CLI tehdy vracelo 403. | Získat schválenou obsahovou dávku, veřejná média a hosting; doplnit provozní přístup a akceptační důkazy. F4-02 není PASS jako celek. |
| F4-03 | P3 | Detailní zápasy chybějí v sitemap podle vědomého T024 omezení (`docs/T024_PUBLIC_MATCHES.md`); vyhledávač je musí objevit přes odkazy. | Samostatný bounded slug-only kontrakt, pokud se SEO rozsah rozšíří. |
| F4-04 | P3 | Schválený galerijní fallback vrací prázdný `alt`, pokud oba zdroje textu chybí; bez ověření skutečných fotografií nelze potvrdit obsahovou přístupnost. Není to nová implementační regrese. | Při schvalování skutečného obsahu zkontrolovat významové alt texty u všech publikovaných fotografií. |
| F4-05 | P3 | Windows checkout s CRLF způsobuje lokální selhání výchozího Prettier checku; čistý Linux CI na baseline prošel. | Zachovat cílený check změněných souborů; případnou normalizaci konců řádků řešit samostatně. |
| F4-06 | P2 | RPC je přímo dostupné roli `anon`; jeho JSON obsahuje i interní UUID a `club_side`, které aplikace drží jen v serverovém data-access DTO. UUID nejsou tajné údaje a audit neprokázal přístup k neveřejným zápasům. PgTAP kontroly přesné úplné sady top-level i položkových klíčů prošly v CI PR #32 a post-merge CI. Nový sloupec v CTE se přes `to_jsonb(row_data)` okamžitě projeví v payloadu a přesný test ho zachytí. | Při dalším schváleném review rozhodnout, zda veřejný RPC kontrakt má UUID ponechat; uzavřít nebo vlastníkem výslovně přijmout nejpozději ve finálním auditu. |
| F4-07 | P1 při nálezu | Automatický workflow Supabase nasadil F4-01 po merge PR #32 již 01:18:08 UTC; post-merge CI skončilo až 01:26:32 UTC. Samostatné schválení produkční migrace není doložené. Vlastník 10. 10. 2026 potvrdil vypnutí `Deploy to production`; náprava nastavení je MITIGATED / OWNER-CONFIRMED. Codex přepínač přímo nepřečetl, Dashboard vyžaduje login. | Před dalším migračním merge ověřit, že automatický deploy zůstává vypnutý. Samostatný produkční approval a oprávněná migrační cesta s evidencí historie zůstávají povinné; CLI 403 je nadále stop podmínka pro tuto cestu. |

## Produkční hranice a rozhodnutí

Tento dokumentační REWORK neprovedl produkční zápis, migraci, upload ani
deployment. F4-01 je podle aktuální read-only historie a grants již nasazena;
automatické provedení po merge PR #32 a historický schvalovací nález F4-07 jsou
doloženy výše. Vlastník 10. 10. 2026 potvrdil vypnutí `Deploy to production`,
ale aktuální přepínač nebyl nezávisle přečten. Aktuální Vercel účet nemá
projekt SPARTA; jiný hosting nelze vyloučit. Produkční env, preview, doména,
DNS a TLS zůstávají **UNKNOWN/BLOCKED**. Budoucí hosting musí mít
`NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` a schválené
HTTPS `SITE_URL`; `SUPABASE_SECRET_KEY` zůstává pouze serverové tajemství.
Žádné hodnoty klíčů nebyly vypsány.

**BLOCKED** trvá kvůli zbývajícím podmínkám F4-02: schválený veřejný obsah a média, doplnění obsahu a Storage objektů, hosting a produkční konfigurace, doména/DNS/TLS a zbývající release, akceptační a bezpečnostní evidence. Owner-confirmed náprava F4-07 ani omezený postflight nejsou úplný production-readiness PASS. Se schváleným skutečným obsahem opakovat příslušné DB/RLS, Storage, bezpečnostní a public E2E kontroly na přesném release kandidátovi. Merge a launch vyžadují samostatná výslovná schválení vlastníka.

## T029-F3 — font a obsahový příjem před CMS

Původní běh CI / verify [38007068228](https://github.com/VTCREATIVEstudio/SPARTA-Sosnov-/actions/runs/38007068228)
na PR HEAD `6028fcff7628e51c24532e27411d7c82bc8658e7` selhal při spuštění
obecných E2E: Turbopack nedokázal vyřešit interní modul fontu pro
`next/font/google`. Ostatní předchozí kroky tohoto běhu prošly; veřejné E2E
proto nelze z tohoto běhu prohlásit za PASS. PR #32 nyní používá schválený
Inter z lokálního souboru přes `next/font/local`; zdroj a licence jsou v
`docs/brand/BRAND_CONFIRMATION.md`. Lokální lint, typecheck, unit testy,
build a cílené `foundation.spec.ts` prošly. Úplné CI / verify
[38010940076](https://github.com/VTCREATIVEstudio/SPARTA-Sosnov-/actions/runs/38010940076)
skončilo **SUCCESS** na přesném HEAD
`4df74457ce0814ec208314a16a1eeb4405e384cf`, včetně formátu, lint,
typecheck, testů, DB/PostgREST, obou buildů, secret/dependency kontrol a všech
veřejných E2E sad. PR #32 bylo po schválení vlastníka squash-mergeováno jako
`cecb5a9ce7e76dc99fc5d1b66a29398c115111f6`; post-merge CI / verify
[38012602877](https://github.com/VTCREATIVEstudio/SPARTA-Sosnov-/actions/runs/38012602877)
na tomto přesném SHA skončilo **SUCCESS**, včetně všech veřejných E2E sad.

Historická evidence z října: vlastník určil `fotbal.cz` jako zdroj zápasů,
články a fotografie dodají admin a zpravodaj. Pro veřejné MVP schválil
kontrolovaný jednorázový import před
vznikem CMS; postup a podmínky jsou v
[`T029_PUBLIC_CONTENT_INTAKE.md`](T029_PUBLIC_CONTENT_INTAKE.md). Reálná
obsahová dávka, schválení publikace a veřejné mediální objekty dosud chybí.
Vlastník bude spravovat DNS, Supabase a budoucí hosting, ale hostovací služba,
Vercel účet ani produkční doména zatím nejsou potvrzené. T029 zůstává BLOCKED.

## T029-F1 — návrh nápravy F4-01 v PR #32

Historická příprava před produkční změnou. Stav nasazení v této a následující
sekci T029-F2 je překonaný novým postflightem uvedeným nahoře.

Výchozí PR HEAD `fe108935e71ed575be855e0dd4bfbcdea7267e15`.
Migrace `20261009210000_f4_restrict_anon_public_columns.sql` odebírá tabulkový
`SELECT` a starší sloupcové granty rolím `anon` i `PUBLIC`, poté vrací jen
veřejné sloupce potřebné pro aktuální PostgREST dotazy. Zachovává ID a FK
pro embedy, filtry a pořadí; u médií jde o
`id,bucket_id,object_path,mime_type,width,height,alt_text,status`, u článků o
`id,title,slug,excerpt,body,publication_status,published_at,category_id,cover_media_id,team_id,match_id,meta_title,meta_description`
a u nastavení o
`singleton,official_name,founded_year,default_meta_title,default_meta_description,contact,social_links,favicon_media_id,featured_article_id,featured_gallery_id`.
Interní `original_filename,size_bytes,source_note,uploaded_by,created_at,updated_at`,
`author_profile_id,created_at,updated_at` a `updated_by,created_at,updated_at`
nesmí být přímo čitelné jako `anon`. Efektivní kontrola `has_column_privilege`
v migraci přeruší transakci, pokud další přímý, zděděný nebo `PUBLIC` grant
omezení obejde. `authenticated` a `service_role` si stávající granty ponechají;
RLS se nemění. Veřejné RPC `get_public_matches` tyto tabulky nečte.

`070_f4_anon_column_grants.test.sql` kontroluje tabulkové i efektivní sloupcové
granty, přímé zamítnuté čtení a pozitivní SQL joiny pro novinky, galerii,
partnery, homepage a kontakt. Rozšířená PostgREST integrace ověřuje skutečné
public repository dotazy, embedy, sitemap a zamítnutí interních sloupců; CI
ji spouští až po startu lokálního Supabase. CI / verify
[37993410256](https://github.com/VTCREATIVEstudio/SPARTA-Sosnov-/actions/runs/37993410256)
skončilo **SUCCESS** na přesném PR HEAD
`009fd457f3b5719d29f4b7020a88a8185b513c2e`, včetně PostgREST, DB/RLS
a všech veřejných E2E kroků. F4-01 zůstává **P1 / otevřený** do bezpečného
zavedení migrace na vzdáleném projektu. F4-02
zůstává **P1 / BLOCKED** kvůli zbývajícím produkčním předpokladům. T029/F4 proto nadále
zůstává **BLOCKED**; žádná produkční migrace ani deployment neproběhly.

Lokálně před PR CI: cílený Prettier, lint, typecheck, `npm test` (**205 PASS,
6 SKIP**), build bez public env, secret scan a produkční dependency audit
(**0 nálezů**) prošly. Šest přeskočených testů jsou integrace vyžadující
Supabase; Docker daemon není dostupný, takže lokální DB/pgTAP ani PostgREST
výsledek netvrdíme. Nezávislé read-only review změn nenašlo P0/P1 chybu.
Integrační testy detailů s neexistujícími slugy ověřují syntaxi a oprávnění
embed dotazů, nikoli tvar neprázdných záznamů; existující E2E fixtures kryjí
aplikační převod publikovaných dat.

## T029-F2 — historická vzdálená evidence před postflightem F4-01

Příprava deploymentu F4-01 v PR #32 je popsána v
[`T029_F4_01_DEPLOYMENT_RUNBOOK.md`](T029_F4_01_DEPLOYMENT_RUNBOOK.md).
Obsahuje read-only preflight/postflight SQL, stop conditions, evidenci SQL
Editoru a migration history i bezpečný recovery postup. Je to pouze příprava;
produkční SQL nebylo spuštěno a F4-01, F4-02 i T029 zůstávají BLOCKED.

Záznam aktualizován 10. 10. 2026. Přístup Codex CLI k linked projektu zůstává
omezený (`supabase migration list --linked` vrací 403), ale úplný produkční
katalogový JSON byl v tomto úkolu získán read-only Supabase konektorem a
nezávisle porovnán s oddělenými lokálními databázemi. Žádný produkční zápis,
migrace ani deployment nebyly provedeny; PR #32 bylo následně sloučeno výše.

| Oblast | Stav | Ověřený rozsah / mez evidence |
| --- | --- | --- |
| Historie migrací | **PASS v uvedeném rozsahu** | Read-only Supabase connector potvrdil přesnou shodu všech 11/11 vzdálených verzí a názvů s `main`; F4 migrace `20261009210000` v produkci není. Linked CLI stále vrací 403. |
| RLS | **PASS pro katalogový rozsah** | Úplný snapshot obsahuje 31/31 tabulek s RLS a 142 produkčních policies; katalogové definice odpovídají 11-migrační baseline. |
| Anon Data API a RPC | **PASS katalog / RIZIKO přístupu** | Efektivní anon tabulkové zápisy jsou zakázány 31/31; veřejné čtení 16/16 `articles`, 14/14 `media_assets`, 13/13 `site_settings` a všech 12 interních F4-01 sloupců odpovídá předané produkční evidenci. Produkční `get_public_matches` tělo po normalizaci line endings, `search_path=""` a ACL odpovídají baseline; anon je volatelná role. pgTAP nyní přesně uzamyká JSON klíče `items`, `total` a 24 polí každé položky. |
| Obsahová připravenost | **BLOCKED / UNKNOWN** | Zápasy, články a galerie jsou prázdné; oba Storage buckety mají 0 objektů. Publikační kvalita a úplnost ostatního obsahu nebyla ověřena. |
| F4-01 interní sloupce | **RIZIKO P1 potvrzeno: 12/12** | Předaný audit potvrzuje `has_column_privilege('anon', ..., 'SELECT') = true` pro všech 12 sloupců kontrolovaných migrací. Předchozí údaj 10 vznikl neúplným auditem. Migrační seznam: `media_assets` — `original_filename,size_bytes,source_note,uploaded_by,created_at,updated_at`; `articles` — `author_profile_id,created_at,updated_at`; `site_settings` — `updated_by,created_at,updated_at`. Shoduje se s fail-closed kontrolou v migraci a pgTAP; migrace není nasazena. |
| Storage | **ČÁSTEČNÍ PASS / UNKNOWN dostupnost** | `club-public` nastaven public, `club-originals` private; Storage RLS zapnuto, dle vlastníka anon politika pouze SELECT pro `club-public` a žádná anon zápisová politika. Oba buckety mají 0 objektů, takže čtení reálného veřejného objektu a soulad s obsahem nelze potvrdit. |
| Hosting, env, doména | **BLOCKED / UNKNOWN** | Vlastník potvrzuje, že hosting není založen. Produkční env, DNS/TLS, canonical origin, sitemap a veřejné nasazení proto nejsou ověřitelné ani připravené. |

**Read-only katalogová evidence:** úplné snapshoty potvrzují 31 tabulek, 288
sloupců, 213 constraints, 142 policies, 6 produkčních funkcí a 0 views.
Porovnání s čistou 11-migrační baseline neodhalilo neobjasněný drift. Jedinou
odchylkou je hostovaný `public.rls_auto_enable()` event trigger, který výslovně
předvídá a bezpečnostně omezuje `20260831165000_harden_hosted_database.sql`.
Pět kontrolovaných FK zůstává podle předané evidence validních. Bez výpisu
privátních řádků nebo tajných hodnot.

Úplné katalogové porovnání a výsledky kandidátní F4-01 delta jsou zaznamenány v
[`T029_F4_02_SCHEMA_DRIFT_AUDIT.md`](T029_F4_02_SCHEMA_DRIFT_AUDIT.md). F4-02
zůstává **BLOCKED** kvůli potvrzeným 12/12 interním anon SELECT právům, prázdným
zápasům/článkům/galeriím a nulovým objektům ve Storage, neověřené kvalitě
publikovaného obsahu a nezaloženému hostingu/doméně.

Obsahová data nyní dokazují jen to, že anon může přečíst uvedené počty; prázdné
zápasy/novinky/galerie a prázdné buckety jsou známý obsahový limit, ne technický
PASS. Hosting není založen, takže `NEXT_PUBLIC_SUPABASE_URL`,
`NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`, HTTPS `SITE_URL`, DNS a produkční
canonical/sitemap kontrola zůstávají **UNKNOWN**.

**Historické pořadí navržené před aplikací F4-01 (neopakovat migraci):** před jakýmkoli
provedením znovu potvrdit produkční projekt, plnou historii 11/11 a katalogovou
baseline podle T029-F4-02. Teprve poté vlastník samostatně schválí grantovou
migraci s její fail-closed kontrolou. Ověřit efektivní anon práva i Storage negativně i
pozitivně na reálných schválených veřejných objektech. Před nasazením webu
ověřit hosting/env/doménu a smoke všech tras včetně homepage, kontaktu,
novinek, galerie a partnerů. Při tomto původním auditu neproběhl produkční
zápis, migrace ani deployment. **Tehdejší F4-01 bylo potvrzené P1 riziko (12/12); historie migrací má PASS
v uvedeném rozsahu, F4-02 má další dílčí PASS a RPC security review, ale zůstává
BLOCKED; rozhodnutí T029 zůstává BLOCKED.**

## T029-F4-02 — read-only review `get_public_matches`

Review RPC a úplného katalogu níže proběhlo před následným F4-01 postflightem.
Závěrečný údaj o čitelnosti 12 sloupců popisuje tehdejší stav.

Read-only katalogový dotaz z produkčního projektu `Web_SPARTA_Sosnova` vrátil
úplné `prosrc` RPC i funkční metadata. Tělo se po normalizaci CRLF/CR na LF
shoduje s repozitářovou migrací; současně sedí návratový typ `jsonb`, SQL
`STABLE`, `SECURITY DEFINER`, `search_path=""` a ACL.

Repozitářový kontrakt v migraci
[`20260928153205_t024_match_historical_name_snapshots.sql`](../supabase/migrations/20260928153205_t024_match_historical_name_snapshots.sql)
definuje SQL `STABLE`, `SECURITY DEFINER`, prázdný `search_path`, plně
kvalifikované tabulky, explicitní výběr sloupců, pevný filtr `m.is_public`,
limit 1–100 a žádné dynamické SQL ani zápisové vedlejší účinky. Migrace odvolává
`EXECUTE` od `PUBLIC`, `anon` i `authenticated` a uděluje ho pouze `anon`.
Produkční metadata potvrzují `SECURITY DEFINER`, `search_path=""`, anon
`EXECUTE`, zákaz pro `authenticated` a shodu ACL s 11-migrační baseline.
Úspěšné anon volání potvrzuje efektivní možnost anon funkci vykonat.
`SECURITY DEFINER` je v T024 záměrný:
vrací snapshoty veřejných historických zápasů i po deaktivaci souvisejících
entit, aniž rozšiřuje jejich přímé RLS čtení.

`SECURITY DEFINER` přesto obchází RLS uvnitř funkce, a proto vyžaduje pevný
filtr a úzký návratový seznam. V repozitářovém CTE jsou vedle prezentačních dat
i `id`, `team_season_id`, `team_id`, `opponent_id`, `competition_edition_id`,
`venue_id` a `club_side`. Protože funkce je veřejně volatelná, může je získat
přímý anon volající; server-only aplikace není bezpečnostní hranicí tohoto RPC.
UUID jsou identifikátory, ne přihlašovací tajemství, a předaný audit neprokázal
přístup k neveřejným zápasům. `public_note` je vracen jako schválené veřejné pole.
Tento návratový payload je širší než prezentační DTO posílané komponentám.

Parametry repozitářové migrace jsou pevně typované (`slug`, enum statusu, UUID
relací, časové meze, směr řazení, stránka a offset) a používají se v
porovnáních, ne jako SQL text. Repo funkce nemá parametr pro výběr sloupců,
vypnutí `is_public` ani neomezené vyhledávání. Její volající může filtrovat a
zjišťovat pouze výsledky, které projdou `m.is_public`; `total` vypovídá jen o
této veřejné množině. Velikost stránky je sevřena na 1–100 a offset na
0–1 000 000. Živé parametry nebyly z úplného produkčního SQL ověřeny. Pět
produkčně kontrolovaných FK bylo validních, v `public` nebyla nalezena view a
anon volání proběhlo úspěšně s `items: []`, `total: 0`. Prázdná produkční
množina neověřuje tvar neprázdného výsledku.

pgTAP v `supabase/tests/database/040_public_matches.test.sql` ověřuje anon
`EXECUTE`, zákaz pro `authenticated`, vyloučení neveřejného zápasu, snapshoty,
historické čtení, horní limit i přesnou úplnou sadu JSON klíčů: top-level
`items`/`total` a 24 polí položky. Kandidátní databázová sada prošla všech
207/207 pgTAP testů. CTE předává výsledek přes `to_jsonb(row_data)`, proto každý
budoucí sloupec přidaný do CTE automaticky rozšíří veřejný payload; přesný
allowlist assertion nyní toto regresní riziko F4-06 zachytí.

Security Advisor nález `anon_security_definer_function_executable` je očekávaný
signál veřejně volatelné privilegované funkce; sám o sobě nedokazuje zneužití.
V souladu s T024 a T025 je anonymní veřejné čtení záměrem. V repozitářovém
kontraktu review nenalezlo cestu parametry k obejití `m.is_public` ani
dynamickému SQL; živé tělo produkce se shoduje s tímto kontraktem po normalizaci
line endings. Tento dílčí nález
tehdy neuzavíral F4-02: 12/12 interních sloupců mělo efektivní anon `SELECT` a
hosting, úplná grant audit evidence i obsahová připravenost zůstávají blokované.
F4-01, F4-02 a T029 proto tehdy zůstávaly **BLOCKED**. Pozdější postflight
F4-01 je doložen nahoře; současné blokace T029 nejsou nezavedené granty.
