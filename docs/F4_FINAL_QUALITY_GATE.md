# F4 Final Quality Gate — veřejné MVP

**Ticket:** T029 · **stav:** BLOCKED · **audit:** 10. 10. 2026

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

**Počty: P0 0 / P1 2 / P2 1 / P3 3.** F4-01 oprava je připravena v PR #32,
ale není nasazena; vzdálené ověření F4-02 je částečné a blokované.

| ID | Priorita | Příčina a dopad | Minimální další krok |
| --- | --- | --- | --- |
| F4-01 | P1 | Vlastník potvrdil `has_column_privilege('anon', ..., 'SELECT') = true` pro všech 12 interních sloupců kontrolovaných F4-01 migrací. Migrace není nasazena, takže produkční riziko trvá. | Požadovat samostatné schválení migrace; po jejím pozdějším nasazení ověřit negativní anon a pozitivní public dotazy. V tomto PR se produkční změna nedělá. |
| F4-02 | P1 | Předaná evidence potvrzuje migrace 11/11, `public`: 31 tabulek / 288 sloupců / 213 constraints / 142 policies / 6 funkcí, RLS 31/31 a zákaz anon tabulkových zápisů 31/31; také čtení 16/16 `articles`, 14/14 `media_assets`, 13/13 `site_settings`, efektivní anon SELECT 12/12 interních sloupců F4-01 a pět validních FK. Skutečný drift zůstává UNKNOWN: produkční a lokální katalogové snapshoty nebyly nezávisle porovnány. Neprázdný obsah a hosting/env/doména zůstávají neověřené nebo nepřipravené. CLI účet Codexu nemá přístup (403). | Spustit postup ve `docs/T029_F4_02_SCHEMA_DRIFT_AUDIT.md`, doplnit zbývající živou RPC/grant evidenci, veřejná obsahová data a po zřízení hostingu ověřit env, doménu a objekty. F4-02 není PASS jako celek. |
| F4-03 | P3 | Detailní zápasy chybějí v sitemap podle vědomého T024 omezení (`docs/T024_PUBLIC_MATCHES.md`); vyhledávač je musí objevit přes odkazy. | Samostatný bounded slug-only kontrakt, pokud se SEO rozsah rozšíří. |
| F4-04 | P3 | Schválený galerijní fallback vrací prázdný `alt`, pokud oba zdroje textu chybí; bez ověření skutečných fotografií nelze potvrdit obsahovou přístupnost. Není to nová implementační regrese. | Při schvalování skutečného obsahu zkontrolovat významové alt texty u všech publikovaných fotografií. |
| F4-05 | P3 | Windows checkout s CRLF způsobuje lokální selhání výchozího Prettier checku; čistý Linux CI na baseline prošel. | Zachovat cílený check změněných souborů; případnou normalizaci konců řádků řešit samostatně. |
| F4-06 | P2 | RPC je přímo dostupné roli `anon`; jeho JSON obsahuje i interní UUID a `club_side`, které aplikace drží jen v serverovém data-access DTO. UUID nejsou tajné údaje a audit neprokázal přístup k neveřejným zápasům. Tato větev přidává pgTAP kontroly přesné úplné sady top-level i položkových klíčů bez změny API; DB test zatím čeká na CI, protože lokální PostgreSQL/Docker neběží. Nový sloupec v CTE se přes `to_jsonb(row_data)` okamžitě projeví v payloadu a přesný test ho zachytí. | Nechat pgTAP projít v CI; při dalším schváleném review rozhodnout, zda veřejný RPC kontrakt má UUID ponechat. |

## Produkční hranice a rozhodnutí

Nebyla provedena produkční migrace, zápis do Supabase, upload ani deployment. Vlastník hlásí, že hosting není založen; produkční env a doména proto nejsou připravené k ověření a zůstávají **UNKNOWN/BLOCKED**. Při budoucím hostingu musí být dostupné `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` a schválené HTTPS `SITE_URL`; `SUPABASE_SECRET_KEY` smí zůstat pouze serverové tajemství. Žádné hodnoty klíčů nebyly vypsány.

**BLOCKED** trvá do bezpečného vyřešení F4-01 a doplnění zbývající evidence F4-02. Vlastník dodal částečný vzdálený audit popsaný níže; ten není úplný production-readiness PASS. Poté opakovat cílené DB/RLS, Storage, bezpečnostní a public E2E kontroly na přesném PR HEAD, nechat projít CI / verify, předložit změnu k review a vyžádat si výslovné schválení vlastníka před merge. Launch vyžaduje samostatné rozhodnutí.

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

## T029-F2 — vzdálená evidence od vlastníka

Příprava deploymentu F4-01 v PR #32 je popsána v
[`T029_F4_01_DEPLOYMENT_RUNBOOK.md`](T029_F4_01_DEPLOYMENT_RUNBOOK.md).
Obsahuje read-only preflight/postflight SQL, stop conditions, evidenci SQL
Editoru a migration history i bezpečný recovery postup. Je to pouze příprava;
produkční SQL nebylo spuštěno a F4-01, F4-02 i T029 zůstávají BLOCKED.

Záznam aktualizován 10. 10. 2026 podle předaných read-only výsledků produkčního
auditu Supabase. Výsledky níže jsou předané auditní důkazy, nikoli nezávisle
reprodukované přístupem Codex CLI. Přístup CLI zůstává
omezený: projekt `gugowshjjaooxfpagmje` není v seznamu přístupných projektů a
`supabase migration list --linked` vrací 403.

| Oblast | Stav | Ověřený rozsah / mez evidence |
| --- | --- | --- |
| Historie migrací | **PASS v uvedeném rozsahu** | Předaný read-only audit potvrdil přesnou shodu všech 11/11 vzdálených verzí a názvů s repozitářem. Repo verze jsou `20260831160000`, `20260831161000`, `20260831162000`, `20260831163000`, `20260831164000`, `20260831165000`, `20260906190035`, `20260928125841`, `20260928153205`, `20261009120000`, `20261009140000`. Výstup nebyl nezávisle reprodukován přes CLI; F4 migrace `20261009210000` není nasazena. |
| RLS | **ČÁSTEČNÍ PASS** | RLS zapnuto na 7 kontrolovaných veřejných tabulkách dle vlastníka. Názvy 7 tabulek, všechny politiky a zbylé veřejné tabulky nejsou v dodaném výstupu uvedeny; úplné RLS pokrytí je **UNKNOWN**. |
| Anon Data API a RPC | **ČÁSTEČNÍ PASS / RIZIKO** | Anon pozorované počty zůstávají 36 hráčů, 1 tým, 3 partneři a 2 kategorie partnerů; zápasy, články a galerie mají 0 řádků. Všech 12 chráněných sloupců existuje a efektivní anon `SELECT` na nich zůstává. `get_public_matches` je anon volatelné, v produkci v read-only transakci vrátilo `items: []`, `total: 0`; detail je v T029-F4-02 níže. |
| Obsahová připravenost | **BLOCKED / UNKNOWN** | Zápasy, články a galerie jsou prázdné; oba Storage buckety mají 0 objektů. Publikační kvalita a úplnost ostatního obsahu nebyla ověřena. |
| F4-01 interní sloupce | **RIZIKO P1 potvrzeno: 12/12** | Předaný audit potvrzuje `has_column_privilege('anon', ..., 'SELECT') = true` pro všech 12 sloupců kontrolovaných migrací. Předchozí údaj 10 vznikl neúplným auditem. Migrační seznam: `media_assets` — `original_filename,size_bytes,source_note,uploaded_by,created_at,updated_at`; `articles` — `author_profile_id,created_at,updated_at`; `site_settings` — `updated_by,created_at,updated_at`. Shoduje se s fail-closed kontrolou v migraci a pgTAP; migrace není nasazena. |
| Storage | **ČÁSTEČNÍ PASS / UNKNOWN dostupnost** | `club-public` nastaven public, `club-originals` private; Storage RLS zapnuto, dle vlastníka anon politika pouze SELECT pro `club-public` a žádná anon zápisová politika. Oba buckety mají 0 objektů, takže čtení reálného veřejného objektu a soulad s obsahem nelze potvrdit. |
| Hosting, env, doména | **BLOCKED / UNKNOWN** | Vlastník potvrzuje, že hosting není založen. Produkční env, DNS/TLS, canonical origin, sitemap a veřejné nasazení proto nejsou ověřitelné ani připravené. |

**Zbývající read-only evidence:** předaný audit potvrzuje 11/11 verzí a názvů,
pět validních FK a absenci views v `public`; úplný seznam kontrolovaných RLS
tabulek, schema drift a allowlist grantů mimo níže uvedené sloupce nebyly
předány. Výčet 12 chráněných interních sloupců v migraci odpovídá potvrzenému
rozsahu. Bez výpisu privátních řádků nebo tajných hodnot.

Aktualizovaná owner evidence doplňuje, že RLS je zapnuto na 31/31 tabulkách,
anon tabulkové zápisy jsou zakázány na 31/31 a `public` má 31 tabulek, 288
sloupců, 213 constraints, 142 policies a 6 funkcí. Předchozí caveat o rozsahu
RLS se tím zužuje na chybějící nezávislý katalogový snapshot a úplné granty.
Postup reprodukce je v
[`T029_F4_02_SCHEMA_DRIFT_AUDIT.md`](T029_F4_02_SCHEMA_DRIFT_AUDIT.md);
skutečný drift zůstává **UNKNOWN** do porovnání snapshotů.

Obsahová data nyní dokazují jen to, že anon může přečíst uvedené počty; prázdné
zápasy/novinky/galerie a prázdné buckety jsou známý obsahový limit, ne technický
PASS. Hosting není založen, takže `NEXT_PUBLIC_SUPABASE_URL`,
`NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`, HTTPS `SITE_URL`, DNS a produkční
canonical/sitemap kontrola zůstávají **UNKNOWN**.

**Pořadí budoucího nasazení po samostatném schválení:** ověřit úplná vzdálená
čísla verzí, absenci driftu a živé schéma/FK; teprve pak schválit a aplikovat grantovou migraci s její
fail-closed kontrolou. Ověřit efektivní anon práva i Storage negativně i
pozitivně na reálných schválených veřejných objektech. Před nasazením webu
ověřit hosting/env/doménu a smoke všech tras včetně homepage, kontaktu,
novinek, galerie a partnerů. Produkční zápis, migrace, deployment ani merge
neproběhly. **F4-01 je potvrzené P1 riziko (12/12); historie migrací má PASS
v uvedeném rozsahu, F4-02 má další dílčí PASS a RPC security review, ale zůstává
BLOCKED; rozhodnutí T029 zůstává BLOCKED.**

## T029-F4-02 — read-only review `get_public_matches`

Audit produkčního projektu `Web_SPARTA_Sosnova` byl předán jako read-only
výsledek. Přesné SQL tělo z produkce ani jeho hash nebyly přiloženy, takže shoda
živého těla s repozitářovou migrací níže není nezávisle reprodukovaná.

Repozitářový kontrakt v migraci
[`20260928153205_t024_match_historical_name_snapshots.sql`](../supabase/migrations/20260928153205_t024_match_historical_name_snapshots.sql)
definuje SQL `STABLE`, `SECURITY DEFINER`, prázdný `search_path`, plně
kvalifikované tabulky, explicitní výběr sloupců, pevný filtr `m.is_public`,
limit 1–100 a žádné dynamické SQL ani zápisové vedlejší účinky. Migrace odvolává
`EXECUTE` od `PUBLIC`, `anon` i `authenticated` a uděluje ho pouze `anon`.
Předaný produkční audit potvrzuje `SECURITY DEFINER`, veřejnou spustitelnost,
explicitní výběr, filtr `m.is_public` a limit nejvýše 100; úplné živé tělo,
`search_path` a přesná ACL nebyly předány. Úspěšné anon volání potvrzuje
efektivní možnost anon funkci vykonat. `SECURITY DEFINER` je v T024 záměrný:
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
historické čtení a horní limit. Kontrola klíčů ověřuje čtyři snapshoty a zákaz
několika starých aliasů, nikoli přesnou úplnou sadu JSON klíčů. CTE předává
výsledek přes `to_jsonb(row_data)`, proto každý budoucí sloupec přidaný do CTE
bude automaticky součástí veřejného payloadu. To je regresní riziko F4-06,
nikoli důkaz současného úniku neveřejného sloupce.

Security Advisor nález `anon_security_definer_function_executable` je očekávaný
signál veřejně volatelné privilegované funkce; sám o sobě nedokazuje zneužití.
V souladu s T024 a T025 je anonymní veřejné čtení záměrem. V repozitářovém
kontraktu review nenalezlo cestu parametry k obejití `m.is_public` ani
dynamickému SQL; bez přesného živého SQL nelze stejné tvrzení plně vztáhnout na
produkci. Tento dílčí nález
neuzavírá F4-02: 12/12 interních sloupců má stále efektivní anon `SELECT` a
hosting, úplná grant audit evidence i obsahová připravenost zůstávají blokované.
F4-01, F4-02 a T029 proto zůstávají **BLOCKED**.
