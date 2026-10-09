# F4 Final Quality Gate — veřejné MVP

**Ticket:** T029 · **stav:** BLOCKED · **audit:** 9. 10. 2026

**Baseline:** `origin/main` = `3cfe94b9d99d3509cf93ea7b510ce2948c715e3c`; čistý strom před založením `codex/f4-final-quality-gate`.

**T028:** PR #31, merge SHA shodné s baseline, post-merge CI / verify [37981876443](https://github.com/VTCREATIVEstudio/SPARTA-Sosnov-/actions/runs/37981876443) **SUCCESS** na přesném SHA.
**Rozhodnutí:** **BLOCKED pro přijetí F4 a předprodukční přípravu**. Jde o auditní výsledek, nikoli o schválení produkčního nasazení.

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

## Kontroly

| Prostředí | Výsledek |
| --- | --- |
| Post-merge CI T028, přesný baseline HEAD | Format, lint, typecheck, unit/component, dependency audit, secret scan, build bez public env, data-backed build, public bundle scan, Storage smoke, DB lint/advisors, **168 pgTAP**, E2E **48 + 10 + 1 + 5 + 4 + 4 + 1 PASS**. |
| Lokální Windows checkout | `npm test`: **205 PASS / 4 SKIP**; lint, typecheck, dependency audit (**0 zranitelností**), secret scan: **PASS**. `npm run build` s `SITE_URL=http://127.0.0.1:3000`: **PASS** bez public Supabase env; první pokus bez `SITE_URL` skončil očekávanou validační chybou. |
| Formátování | Výchozí `npm run format:check` lokálně hlásí **140** převážně historických CRLF souborů; přesný baseline v Linux CI je **PASS**. Kontrola s `--end-of-line auto` narazila pouze na ignorovaný lokální `supabase/.temp/linked-project.json`. Změněné dokumenty kontrolovat samostatně. |
| Nezávislé review | Read-only kontrola bezpečnosti, rout, SEO a a11y potvrdila P1 Data API grant a známá podmíněná rizika; žádnou další prokázanou P0/P1 regresi nenašla. |

CI log má jeden hydration warning při E2E, který test sám vyvolal změnou textu dlouhého jména v DOM před dokončením hydratace (`tests/e2e/players.spec.ts`); všech 48 obecných E2E testů prošlo. Další LCP/smooth-scroll upozornění zůstávají neblokující výkonový follow-up, bez naměřeného produkčního dopadu.

## Nálezy a zbývající rizika

**Počty: P0 0 / P1 2 / P2 0 / P3 3.** P1 opravy nebyly součástí tohoto dokumentačního PR.

| ID | Priorita | Příčina a dopad | Minimální další krok |
| --- | --- | --- | --- |
| F4-01 | P1 | `anon` má tabulkový `SELECT` na `media_assets`, `articles` a `site_settings` (`supabase/migrations/20260831163000_rls_and_storage.sql`); RLS omezuje řádky, ne sloupce. Přímé Data API může u veřejných řádků číst `original_filename`, `source_note`, `uploaded_by`, `author_profile_id`, `updated_by`, i když je UI DTO nevydá. Skutečné vyplněné vzdálené hodnoty nebyly ověřeny. | Samostatně schválit úzké sloupcové granty nebo veřejný read model; ověřit závislé joins, negativní anon testy a pořadí DB migrace před app rolloutem. |
| F4-02 | P1 | Read-only `supabase migration list --linked` na propojeném projektu `gugowshjjaooxfpagmje` vrátil **403** (nedostatečné oprávnění). Není potvrzena shoda vzdálených migrací včetně T026, skutečný obsah, Storage objekty, produkční env ani deployment/DNS. Lokálně není `.env.local`, produkční env, Vercel CLI ani projektové propojení. CI ověřuje pouze čerstvou lokální DB. | Oprávněný vlastník provede read-only inventuru migrací/schématu, anon Data API a Storage, publikovaného obsahu, env názvů a domény; evidence se připojí před změnou rozhodnutí. |
| F4-03 | P3 | Detailní zápasy chybějí v sitemap podle vědomého T024 omezení (`docs/T024_PUBLIC_MATCHES.md`); vyhledávač je musí objevit přes odkazy. | Samostatný bounded slug-only kontrakt, pokud se SEO rozsah rozšíří. |
| F4-04 | P3 | Schválený galerijní fallback vrací prázdný `alt`, pokud oba zdroje textu chybí; bez ověření skutečných fotografií nelze potvrdit obsahovou přístupnost. Není to nová implementační regrese. | Při schvalování skutečného obsahu zkontrolovat významové alt texty u všech publikovaných fotografií. |
| F4-05 | P3 | Windows checkout s CRLF způsobuje lokální selhání výchozího Prettier checku; čistý Linux CI na baseline prošel. | Zachovat cílený check změněných souborů; případnou normalizaci konců řádků řešit samostatně. |

## Produkční hranice a rozhodnutí

Ve F4 auditu nebyla provedena produkční migrace, zápis do Supabase, upload ani deployment. Stav migrací a publikovaného obsahu na vzdáleném projektu je **UNKNOWN**, nikoli PASS. `NEXT_PUBLIC_SUPABASE_URL` a `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` musí být dostupné při data-backed buildu, `SITE_URL` musí odpovídat schválené HTTPS doméně; `SUPABASE_SECRET_KEY` zůstává pouze serverové tajemství. Existence a hodnoty produkčních proměnných nebyly ověřeny.

**BLOCKED** trvá do vyřešení F4-01 a dodání evidence F4-02. Poté opakovat cílené DB/RLS, Storage, bezpečnostní a public E2E kontroly na přesném PR HEAD, nechat projít CI / verify, předložit změnu k review a vyžádat si výslovné schválení vlastníka před merge. Launch vyžaduje samostatné rozhodnutí.

## T029-F1 — návrh nápravy F4-01 v PR #32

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
zůstává **P1 / BLOCKED** do doložené oprávněné read-only kontroly vzdáleného
Supabase, obsahu, Storage a produkčních předpokladů. T029/F4 proto nadále
zůstává **BLOCKED**; žádná produkční migrace ani deployment neproběhly.

Lokálně před PR CI: cílený Prettier, lint, typecheck, `npm test` (**205 PASS,
6 SKIP**), build bez public env, secret scan a produkční dependency audit
(**0 nálezů**) prošly. Šest přeskočených testů jsou integrace vyžadující
Supabase; Docker daemon není dostupný, takže lokální DB/pgTAP ani PostgREST
výsledek netvrdíme. Nezávislé read-only review změn nenašlo P0/P1 chybu.
Integrační testy detailů s neexistujícími slugy ověřují syntaxi a oprávnění
embed dotazů, nikoli tvar neprázdných záznamů; existující E2E fixtures kryjí
aplikační převod publikovaných dat.

## T029-F2 — vzdálená read-only verifikace

Kontrola 9. 10. 2026 nad PR HEAD `009fd457f3b5719d29f4b7020a88a8185b513c2e`.
Aktuální CLI 2.118.0 je přihlášeno: `supabase projects list --output-format json`
skončilo 0 a vrátilo dva dostupné projekty, ale **ne** cílový projekt
`gugowshjjaooxfpagmje`. Lokální link ukazuje na cílový ref. Jediný aktuální
read-only pokus `supabase migration list --linked --log-level error` skončil
`DbConfigLoginRoleStatusError` / **403** „Your account does not have the
necessary privileges“. Po 403 nebyl zkoušen jiný účet, token ani přístupová
cesta do databáze.

| Oblast | Stav a přesný rozsah evidence |
| --- | --- |
| Přístup k projektu | **BLOCKED** — cílový ref není v projektech dostupných aktuálnímu CLI účtu; linked migrace vrací 403. |
| Historie migrací a schéma | **UNKNOWN vzdáleně** — lokálně je 12 migračních souborů; F4 grantová migrace je poslední. CI ověřilo aplikaci na čerstvé lokální DB, nikoli shodu vzdálených 11 předchozích migrací, drift nebo kompatibilitu živého schématu. |
| `anon` Data API, RLS a veřejná RPC | **UNKNOWN vzdáleně** — efektivní granty, RLS politiky a RPC jsou doložené jen v lokálním CI. Produkční anonymní odpovědi ani negativní přímý SELECT nebyly dostupné. |
| Storage | **UNKNOWN vzdáleně** — lokální CI Storage smoke prošel; výčet živých `club-public` objektů, jejich čitelnost a soulad s publikovanými médii nebyly ověřeny. Soukromý `club-originals` nebyl čten. |
| Publikovaný obsah | **UNKNOWN vzdáleně** — počty publikovaných novinek, galerií, partnerů, týmů/hráčů, zápasů a nastavení ani dostupnost obrázků nebyly zjištěny. |
| Produkční env a doména | **UNKNOWN** — v tomto procesu nejsou produkční proměnné a lokální `.env.local`, `.env.production`, `.env.production.local` neexistují; GitHub Actions vrací prázdné seznamy repository-level variables/secrets a GitHub deployments. To nedokazuje stav externího hostingu. `.env.example` obsahuje pouze lokální/ukázkové hodnoty; schválená produkční HTTPS doména není v repozitáři doložena. |

**Minimální krok vlastníka:** u cílového projektu přidělit účtu používanému
pro audit projektově omezenou roli **Read-Only**, pokud ji plán podporuje,
a potvrdit viditelnost projektu. [Supabase Access Control](https://supabase.com/docs/guides/platform/access-control)
uvádí tuto roli a SELECT-only SQL Editor na Team/Enterprise plánech. Pokud
vlastník nechce zpřístupnit širší čtecí plochu této role (dokumentace uvádí
i přístup k Edge Function secrets), plán či endpoint roli nepodporuje,
oprávněný vlastník provede níže uvedený
read-only checklist a předá pouze redigovaný výsledek bez tajných hodnot a
soukromého obsahu. Není potřeba sdílet DB heslo ani service/secret key.

Po obnovení oprávnění porovnat seřazené verze `supabase_migrations.schema_migrations`
s 12 lokálními soubory; před plánovaným nasazením F4 musí být potvrzeno všech
11 předchozích verzí a absence nečekaného driftu. Read-only SQL metadaty
ověřit existenci sloupců/FK tří tabulek, `relrowsecurity`, relevantní
`pg_policies`, efektivní `has_table_privilege` a `has_column_privilege` pro
`anon` včetně zakázaných sloupců a `get_public_matches` EXECUTE. Anonymním
publishable klíčem ověřit skutečné PostgREST public selecty/embedy i zamítnuté
interní sloupce; veřejné Storage objekty ověřit HEAD/GET jen u publikovaných
schválených médií. Zaznamenat pouze agregované počty publikovaného obsahu,
nikoli soukromé řádky či cesty. U hostingu potvrdit existenci a správné cílení
`NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` a HTTPS
`SITE_URL`, serverové oddělení případného `SUPABASE_SECRET_KEY`, DNS/TLS a
canonical/sitemap doménu — bez výpisu hodnot klíčů.

**Pořadí pro pozdější schválené nasazení:** nejprve dokončit výše uvedený
read-only baseline a ověřit migrace/obsah/env/doménu; pak samostatně schválit
produkční změnu. Grantovou migraci aplikovat až po shodě historie a schématu,
v její transakci nechat proběhnout fail-closed kontrolu efektivních práv.
Následně před aplikací webu opakovat negativní anon Data API dotazy a pozitivní
PostgREST/Storage kontrakty, poté smoke všech veřejných tras včetně novinek,
galerie, partnerů, homepage a kontaktu. Při selhání zastavit rollout a opravit
jen konkrétní chybějící veřejný sloupec; nevracet plošný tabulkový SELECT.
Tento záznam nic z uvedeného na produkci neprovedl. **F4-02 a T029: BLOCKED.**
