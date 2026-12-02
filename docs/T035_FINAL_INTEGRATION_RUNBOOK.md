# MASTER 01 / T035 — staging, recovery a integrační runbook

**Aktualizováno:** 1. 12. 2026 — lokální synthetic recovery a exact-head CI PASS; owner-only full recovery zůstává otevřená
**Repo:** `VTCREATIVEstudio/SPARTA-Sosnov-`
**PR:** [#72](https://github.com/VTCREATIVEstudio/SPARTA-Sosnov-/pull/72), draft
**Větev:** `codex/t035-technical-integration`
**Výchozí main:** `46948211e3798db187108168afe75ca4256703b3`

## Stav a bezpečnostní hranice

Tento dokument zachycuje ověřený neprodukční postup a otevřené release brány.
PR #72 zůstává návrhem. Neautorizuje merge, produkční migraci, deployment,
produkční zápis, vytvoření cloudového projektu, placený tarif ani odstranění
záloh či scratch dat. Produkční SQL kontrola používá pouze `SELECT`; hodnoty
proměnných, klíče, hesla, sessions a aplikační řádky se neexportují.

## T035 — lokální ACL restore a ověřené Docker loopback bindings (1. 12. 2026)

Připnutý Supabase CLI `2.116.0` a Docker Engine `29.9.2` spustily na Windows
plný syntetický source/restore scénář. V runu `1796131340921-1` byly z Docker
inspect přímo načteny skutečné bindings obou stacků: DB `5432/tcp` pouze na
`127.0.0.1:56767` a `[::1]:56767`, Kong `8000/tcp` pouze na
`127.0.0.1:56766` a `[::1]:56766`; Storage/REST/Auth neměly host port. Runner
navíc odmítá cokoli mimo `127.0.0.1`/`::1`. Oba testovací stacky používaly
oddělené sítě/volumes. K úpravě globálního nastavení Docker Desktop nedošlo a
existující `t035-rb11-m6-20261201` zůstal mimo rozsah.

### Potvrzená ACL příčina a oprava

Původní target `pg_restore` vytvářel objekty podle zdrojových default
privileges, ale pozitivní ACL příkazy z archivu neodstranily všechna práva
zděděná při vytvoření. V izolovaném restore se prokázaly tyto navíc udělené
identity:

- `anon` na `public.audit_log_id_seq`;
- `authenticated` na `public.get_public_matches(...)`;
- `anon` a `authenticated` na `public.set_match_name_snapshots()`.

První funkce je veřejný RPC s úmyslným anon allowlistem; druhá je
`SECURITY DEFINER` trigger funkce, jejíž anon/auth execute migrace výslovně
odebírá. Obnovený katalog proto před opravou nedodržoval zdrojový privilege
kontrakt. Ve všech třech případech šlo o skutečný ACL drift; praktická
zneužitelnost zvýšeného oprávnění trigger funkce nebyla izolovaným testem
prokázána.

Při archivním restore nyní runner dočasně odebere default ACL `anon` a
`authenticated` vytvořené rolí `postgres` globálně i v `public` pro TABLES,
SEQUENCES a FUNCTIONS. Po `pg_restore` výchozí oprávnění přesně sestaví ze
source katalogového snapshotu; test ověřuje i grantory a grant options. Tento
krok je omezen na jednorázovou syntetickou target databázi, včetně čerstvého
snapshotového rollbacku. `MAINTAIN` je zahrnuto pro PostgreSQL 17.

DDL fingerprint je oddělený od katalogové ACL parity: `pg_dump` zde používá
`--no-privileges`, zatímco tabulkové/sloupcové/sekvenční/funkční/default ACL
entries se porovnávají strukturálně. Diagnostika před opravou našla 35
rozdílů samotného `raw_acl` serializovaného textu a 0 rozdílů dekódovaných
grant identities; pořadí textového ACL proto již nevytváří falešný DDL drift.

### Výsledek syntetického cyklu

Plný lokální recovery run `1796133255857-1` skončil **PASS** včetně PostgreSQL
parity, migrací T031-SEC-04 a T035, přesného Auth loginu/sign-outu, owner i
non-owner RLS, privátního Storage bytes/metadata/owner/anonymous denial,
snapshotového rollbacku a stejné Auth/RLS/Storage kontroly po rollbacku.
Manifest se ověřil; cleanup odstranil testovací kontejnery, sítě, volumes a
pracovní adresář. Produkce ani existující zálohy nebyly použity.

G-03 benchmark PostgreSQL `17.6.1.166` ověřil 10k/100k/300k syntetických
řádků a 11 kombinací filtrů/řazení/stránek s přesnou response parity. Při
300k řádcích a offsetu 200k klesl hluboký plán z `1187.04 ms` a
`98,500,608 B` temp I/O na `215.92 ms` a `9,224,192 B`; čtyři souběžné
požadavky klesly z `8936.63 ms` na `742.60 ms`. Podmínky: 2 CPU, 2 GiB,
`work_mem=4MB`, `network=none`, žádné host porty a data pouze v tmpfs.
Jde výlučně o syntetický strojový výsledek, nikoli produkční SLA.

Lokální kontroly kandidáta: `npm test` **426 PASS / 6 SKIPPED**,
recovery unit **37/37 PASS**, lint/typecheck/syntax/Prettier/secret scan
**PASS**. Kandidátní commit `cc178373d82b8ba321d48455fdec58fdbd7dfd18`
prošel exact-head CI runem
[`46667611056`](https://github.com/VTCREATIVEstudio/SPARTA-Sosnov-/actions/runs/46667611056)
a Auth/Storage post-restart smokem
[`46667611109`](https://github.com/VTCREATIVEstudio/SPARTA-Sosnov-/actions/runs/46667611109).
Full PostgreSQL/Auth/Storage restore zůstal **SKIPPED** podle owner-only
label gate. `t031-full-recovery` label ani jeho description nebyly změněny;
další owner-only běh může povolit jen vlastník pro přesný PR head.

### Nezávislé G-03 review

Review posoudilo PR #72 head `806aa2299daf7057d722a89fbaebe6537166f940`.
Commit `cc178...` mění pouze recovery skripty/testy a stavové dokumenty; SQL
G-03 část je beze změny. Výsledek proto platí i pro aktuální head `cc178...`:
review je **PARTIAL**, bez potvrzené ACL chyby nebo úniku neveřejných dat.
Zůstává podmíněné P2 riziko opakované anonymní náročné zátěže, protože
produkční rate limit nebyl ověřen, a P3 provozní riziko blokace zápisů během
transakčního buildu indexů; cílová velikost tabulky a provozní dopad jsou
**UNKNOWN**. Syntetická výkonová matice na 300k řádcích i exact-head CI prošly.

Produkční zápis, migrace, deployment, merge ani změna cloudové konfigurace
nebyly provedeny. Kandidát zůstává pod nezávislým review a oddělenými
owner/provozními branami.

## Historická diagnostika grant parity (1. 12. 2026)

Přesné `CI / verify` pro HEAD `85fb4cc8179cda1ad6e96ee8034a93746ea9c640`
prošlo v runu [46604524517](https://github.com/VTCREATIVEstudio/SPARTA-Sosnov-/actions/runs/46604524517).
Owner-gated full recovery
[46610083877](https://github.com/VTCREATIVEstudio/SPARTA-Sosnov-/actions/runs/46610083877)
checkoutoval tento SHA a selhal ve fázi `verify restored PostgreSQL parity`.
Runner ohlásil 2 777 cest rozdílu pod `$snapshot.grants.*`. Zdrojová i cílová
topologie, shodné image ID, oddělené sítě/volumes, manifest a cleanup prošly;
následná Auth/Storage post-restart kontrola byla přeskočena po neúspěšné
recovery. Log neobsahuje skutečné rozdílné granty, proto jejich přesná příčina
zůstává **UNKNOWN**.

Kódový commit
`7887b4b148dfca191e2db51f1aa6df442d849433` doplňuje porovnání grantů jako
množiny s přesnými počty výskytů úplných řádků. Rozdíl pouze v pořadí je
normalizován; žádné granty, sloupce ani duplicity se z kontroly rovnosti
nevynechávají. Při nesouladu se vypíší počty zdroj/cíl, rozdíly a nejvýše
8 bezpečných identit ze všech sloupců `information_schema.role_table_grants`;
žádné jiné vlastnosti snapshotových řádků se do diagnostiky nekopírují.
Unit test ověřuje nezávislost na pořadí, zachování duplicit, rozdíl grantora a
nezobrazení vložené syntetické hodnoty mimo allowlist. Kódový commit prošel
`npm test` (424 PASS, 6 SKIPPED), recovery unit testem 35/35, lintem,
typecheckem, syntax kontrolou a Prettier kontrolou změněných souborů.

Verze obsahující tento kód na tehdejším PR HEAD
`06fddb956166a8dceeef6af2d8d02f12d1504ce3` prošla přesným
[`CI / verify` runem 46626053668](https://github.com/VTCREATIVEstudio/SPARTA-Sosnov-/actions/runs/46626053668)
a Auth/Storage post-restart smokem
[46626053636](https://github.com/VTCREATIVEstudio/SPARTA-Sosnov-/actions/runs/46626053636).
Full recovery job byl **SKIPPED**, protože owner-only label description mířil
na starší SHA `85fb4cc8179cda1ad6e96ee8034a93746ea9c640`. Label nebyl změněn;
tyto PASS výsledky neřeší PostgreSQL parity.

Následující dokumentační HEAD
`a28197589f5c113f5421574804ac21cf49a358bd` prošel přesným
[`CI / verify` runem 46628497016](https://github.com/VTCREATIVEstudio/SPARTA-Sosnov-/actions/runs/46628497016)
za 12m49s a Auth/Storage post-restart smokem
[46628497031](https://github.com/VTCREATIVEstudio/SPARTA-Sosnov-/actions/runs/46628497031).
Full recovery job byl **SKIPPED** se stejnou zastaralou label description;
žádný owner-only gate se neupravoval.

Lokální syntetický pokus s CLI `2.118.0` byl bezpečně ukončen před vložením
testovacích dat: kontrola našla host port Kongu `8000/tcp` publikovaný na
`0.0.0.0` a `::`. Cleanup prošel a jiné Docker prostředky zůstaly nedotčené.
Workflow používá Supabase CLI `2.116.0`; jeho Ubuntu runner ověřil pět
loopback bindingů. [Supabase issue #51027](https://github.com/supabase/supabase/issues/51027)
popisuje omezení loopback bindu v Docker Desktop a nastavení „Localhost by
default“, které je nutné ověřit na daném hostu. Globální nastavení Desktopu se
neměnilo a opakovaný lokální start se neprovádí, dokud host binding bezpečně
neprojde preflightem.

Další recovery může určit konkrétní odchylku pouze novým během na finálním
kandidátním SHA. Před spuštěním musí mít label `t031-full-recovery` na PR #72
description přesně odpovídající plnému aktuálnímu HEAD SHA a vlastník jej musí
nově přidat. Brána se neobchází. Merge, produkční zápis, migrace ani
deployment tím nejsou schváleny.

## 1. Opakovatelné neprodukční prostředí

| Varianta | Ověřený stav | Rozhodnutí |
| --- | --- | --- |
| GitHub Actions + Supabase CLI | CI používá nový Ubuntu runner, připnutý CLI `2.116.0`, `npm run db:start`, verziované migrace, seed a syntetické PostgREST/RLS/Auth/Storage kontroly. Bez produkčních DB údajů. | **Používat jako kanonický izolovaný databázový staging.** Každý běh vzniká čistě a nevyžaduje placený cloud. |
| Lokální Supabase | `supabase/config.toml` má porty 54321/54322/54323. Na hostiteli jsou již jiné Supabase/restore kontejnery včetně DB portu 55422; existující stav se nesmí resetovat ani převzít jako čistý staging. | Zatím nezakládat další hostitelský stack. Pro deterministickou kontrolu použít CI runner; lokální start až po samostatné kontrole portů a vlastnictví kontejnerů. |
| Supabase cloud | Dostupný projekt `gugowshjjaooxfpagmje` je produkční; API nyní vrací pouze jeho větev `main`. Žádný samostatný testovací projekt/větev nebyl nalezen. | Cloudový testovací cíl není k dispozici. Jeho vytvoření/konfigurace vyžaduje souhlas vlastníka a nejprve potvrzení bezplatné dostupnosti. |
| Vercel Preview | SSO ochrana `all` je zapnutá. Preview metadata obsahují `SITE_URL`, ale žádné Preview `NEXT_PUBLIC_SUPABASE_*`, `SUPABASE_*` ani `POSTGRES_*` proměnné. Produkční proměnné nebyly dešifrovány ani zobrazeny. | Preview zůstává odpojené od produkční DB a renderuje bezpečné fallbacky. Chceme-li v budoucnu data-backed Preview, musí dostat oddělený testovací Supabase zdroj a syntetická nebo výslovně schválená veřejná data. |

### Opakování CI a Preview smoke

1. Push do neprodukční větve spustí `CI / verify`; jeho Supabase se vytvoří v
   čistém CI runneru z aktuálního repozitáře, migračního řetězce a seedu.
2. Spustí se lint, TypeScript, unit/integration a databázové testy, anonymní
   PostgREST kontrakty, Storage smoke, security kontroly, build a E2E.
3. `npm run test:e2e:preview` samostatně sestaví produkční build bez Supabase
   proměnných a ověří fallbackový Preview kontrakt.
4. CI ukládá screenshoty homepage a `/zapasy` pro 320, 390, 768 a 1440 px;
   při chybě ukládá i Playwright diagnostiku. Artefakt má retenci jeden den.
   Screenshoty nepředstavují pixel-perfect baseline ani QA skutečných dat.
5. Vercel SSO a Deployment Protection se během testu neobcházejí. Po každé
   dokumentační aktualizaci ověřit, že Preview odpovídá přesnému PR head SHA.

Aktuální suite prochází 16 veřejných tras včetně dynamických fallbacků ve
čtyřech šířkách. Kontroluje HTTP 200, hlavní nadpis, banner/main/footer,
konkrétní nedostupný stav, technické/secret-like řetězce, horizontální overflow,
navigační odkazy, mobilní menu a dostupnost administrace. `/admin` zůstává 404
a `noindex`; Preview `robots.txt` blokuje indexaci. Sedm testů pokrývá všechny
tyto scénáře. Ruční kontrola screenshotů 320/390/768/1440 px neukázala
horizontální přetékání ani chybné ořezy. Není to úplný WCAG audit, datová QA,
autentizační test ani živá kontrola nové chráněné Vercel URL.

Předchozí dokumentační revizi `1e5a4afb9fe4034570ca4cfb129565943ffe6324`
ověřil exact-head CI run `46540830259`: **PASS** pro celý workflow, včetně
databázových/RLS testů, Storage a PostgREST smoke, buildů a E2E. Schema snapshoty
a osm vizuálních screenshotů byly staženy mimo repo do
`C:\Users\vacla\.codex\worktrees\t035-technical-integration\artifacts\ci-run-46540830259`.
Preview pro tento SHA dosáhlo READY přes jednorázový per-deployment build override;
nepřihlášený HEAD se přesměroval HTTP 302 na `vercel.com/sso-api`. SSO bypass ani
trvalá změna nastavení nebyly použity. Každý novější PR head musí mít svůj
exact-head CI a Preview průchod.

Implementační revizi `5928479f911fabcfa095ff38e8b27cc61bc7df8d` ověřil
[exact-head CI `46569333847`](https://github.com/VTCREATIVEstudio/SPARTA-Sosnov-/actions/runs/46569333847):
**PASS** pro všechny kroky `CI / verify`, včetně format/lint/typecheck,
unit/component, dependency/secret kontroly, buildů, DB/RLS, Storage, všech E2E
a všech šesti syntetických veřejných kontraktů. Oddělená
[Auth/Storage readiness `46569333702`](https://github.com/VTCREATIVEstudio/SPARTA-Sosnov-/actions/runs/46569333702)
také **PASS**. Plná syntetická PostgreSQL/Auth/Storage restore job byla
**SKIPPED**; label gate vyžaduje zásah vlastníka.

Šest přeskočených testů z výpisu `420 passed, 6 skipped` tvoří všech šest testů
v `tests/integration/supabase-public-contracts.test.ts`; celá sada je pod
`describe.skipIf(!hasRemoteEnvironment)`. V CI běží unit/component krok před
startem lokálního Supabase, takže je tento guard očekávaný. Jednotlivé kontrakty:

| Test | Ověřuje | Význam / pokrytí |
| --- | --- | --- |
| Hráči | Konkrétní publikovaný hráč, členství, sanitizaci interních polí a odmítnutí neplatného slugu. | Vyžaduje skutečný publikovaný obsah; synthetic DB testy neověřují klubovou identitu. |
| Tým | Veřejný tým/sezonu, limity soupisky a staffu, kapitána a vynechání interního pole. | Vyžaduje odpovídající datové vazby. |
| Sportovní výpisy | Neprázdné soutěže, veřejné zápasy, stránkování a tabulku. | Částečně nahrazuje CI databázový/PostgREST a E2E smoke s fixture daty; skutečná produkční sada se netestovala. |
| Veřejný obsah | Limity článků/galerií/událostí, existující partner a oficiální název klubu. | Data-dependent; E2E ověřuje fallbacky, nikoli produkční řádky. |
| Detail a sitemap | Neexistující články/galerie vracejí NOT_FOUND a sitemap paging vrací pole. | Částečně pokryto routovým E2E, skutečný PostgREST obsah chybí. |
| Skrytá pole | Přímé PostgREST čtení tří interních sloupců selže SQLSTATE `42501`. | CI má oddělené syntetické grant/RLS kontrakty 6/6; nejde o stejný dotaz proti produkčním datům. |

Šest přeskočení v unit/component výpisu zůstává očekávaným guardem bez vzdáleného
datasetu. Oddělený závěrečný CI krok však tuto sadu na exact-head skutečně spustil:
**6/6 PASS**. Syntetický seed
[`supabase/fixtures/t035_public_contracts_seed.sql`](../supabase/fixtures/t035_public_contracts_seed.sql)
obsahuje fiktivní hráče, tým, soutěž, zápas, tabulku, 13 článků, 13 galerií,
událost, partnera a nastavení. Načítá se až po všech Playwright E2E, aby
`TRUNCATE` fixture nenahradilo základní `supabase/seed.sql`, které používá běžný
webový smoke. Vícepříkazový SQL soubor se aplikuje fail-fast přes `psql` přímo
v jediném označeném lokálním DB kontejneru; nic se neposílá do cloudu.
Syntetická data ověřují integrační kontrakty, nikoli produkční obsah nebo
identitu klubu.

### Dynamické porty a lokální izolace

CI run `46543258457`, attempt 1, skončil v T026 chybou
`EADDRINUSE 127.0.0.1:54332`. Fixture T026 měla port napevno; záznam běhu
neobsahuje PID ani vlastníka kolidujícího listeneru, takže konkrétní proces je
**UNKNOWN**. T024–T028 nyní spouštějí lokální fixture na portu přiděleném OS a
Next.js URL nastaví až po potvrzení připraveného loopback listeneru. T024–T028
se v tomto worktree ověřily: **24/24 PASS**.

Lokální syntetický Auth/Storage recovery pokus použil Supabase CLI `2.118.0`,
náhodný neobsazený portový blok, unikátní project IDs a dočasné adresáře.
Pokus se zastavil před vytvořením dat ve fázi `source network and loopback
verification`: Kong byl publikován na `0.0.0.0` a `::`, nikoli pouze na
loopback. Stejná bezpečnostní kontrola se neopravovala ani neobcházela. Úklid
ověřil, že po každém pokusu nezůstaly kontejnery, Docker sítě, volumes ani
pracovní adresář. Další lokální pokus je blokovaný, dokud Supabase CLI/Docker
neposkytne podporované loopback-only publikování portů.

## 2. Skutečná produkční obnova a snapshot

Skutečný databázový archiv byl obnoven v M5 scratch databázi na P:
(šifrování svazku nebylo ověřeno) pod PostgreSQL rolí sandboxu, s archivem
připojeným read-only jako `/backup`,
bez síťového rozhraní a bez publikovaných portů. Obnova použila
`--no-owner --no-acl`. M5 kontejner `t031-rb10-m5-20261130` zůstal zastavený;
jeho původní PGDATA a archiv nebyly měněny.

Nový dotaz
[`supabase/audit/t035_sec_04_rollback_snapshot.sql`](../supabase/audit/t035_sec_04_rollback_snapshot.sql)
vrací pouze katalogový JSON: role bez heslových polí, členství včetně grantora
a PostgreSQL 16+ options, vlastníky, raw ACL i jednotlivé grantory/privileges
pro přesných 31 aplikačních tabulek, jejich sloupcové ACL, vlastněnou sekvenci,
devět dotčených funkcí a všechny default ACL. Nečte uživatelské řádky, soubory,
hesla ani Auth sessions. Byl čerstvě spuštěn read-only proti produkci i M6.

Po zjištění příčiny vznikl samostatný M6 clone na `P:\T035-RB11-M6-20261201`
z M5 PGDATA (1 777 souborů, 71 759 287 bajtů). Kontejner
`t035-rb11-m6-20261201` používá stejnou image Supabase PostgreSQL 17.6.1.166,
`network=none`, žádné publikované porty a read-only mount archivu. Databáze
`rb10_restore` byl přepnut na vlastníka `postgres`; vlastník i raw ACL schémat
`public` a `private` se po obnově přesně shodují s produkcí. Aplikační ACL
baseline byla odvozena z čerstvého snapshotu.
Chybějící platformní role/memberships ani default ACL vlastníků
`supabase_admin`/`supabase_auth_admin` se nepřehrávaly.

| Katalogová oblast | Produkce | M5 původní restore | M6 po scoped obnově | Výsledek |
| --- | ---: | ---: | ---: | --- |
| Role mimo `pg_*` | 16 | 14 | 14 | Chybí platformní `cli_login_postgres` a `supabase_realtime_admin`; role nebyly vytvářeny. |
| Role memberships | 25 | 21 | 21 | Platformní metadata zůstala nedotčena; candidate membership guard prošel. |
| Aplikační tabulky/owner | 31, `postgres` | 31, `supabase_admin` | 31, `postgres` | Přesný owner kandidátní migrace v M6. |
| Přímé tabulkové ACL položky | 766 | 0 | 766 | Normalizované granty, grantory a options odpovídají snapshotu. |
| Sloupcové ACL položky | 31 | 0 | 31 | Normalizované položky odpovídají snapshotu. |
| Vlastněná aplikační sekvence | 1, 9 ACL položek | 1, 0 | 1, 9 | Owner `postgres`, normalizované ACL odpovídají snapshotu. |
| Dotčené funkce | 9, 29 ACL položek | 9, 0 | 9, 29 | Owners, ACL, SECURITY DEFINER a funkční settings odpovídají snapshotu. |
| Default ACL | 24 objektů, 300 ACL položek | 0 | 6 `postgres` řádků, 96 ACL položek | Obnoveny `postgres` defaulty pro `public` a `storage`; ostatní platformní defaulty se nepřehrály. |
| Efektivní matice aplikace | 744 položek | 248 rozdílů na každou API roli | Migrační postcondition + pgTAP prošly | M6 baseline před migrací odpovídala normalizovanému produkčnímu snapshotu. |

M6 nejprve prošel aplikačním katalogovým porovnáním. Kandidátní migrace
`20261128085859_t031_sec_04_consolidated_database_security.sql` se aplikovala
lokálně jako `postgres`; její vlastní fail-closed katalogové a efektivní
ACL/RLS kontroly prošly. Přímý databázový test
`080_t031_sec_04_consolidated_database_security.test.sql` pak skončil **22/22
pgTAP PASS**. První pokus odhalil rozdíl v ownerovi databáze/schématu po
`--no-owner --no-acl`; po zarovnání `rb10_restore` a `private` proběhl test znovu
v transakci. Všechna probe data i dočasné pgTAP rozšíření se rollbackem
odstranila.

Po úspěšné migraci se aplikoval samostatný rollback odvozený z raw snapshotu,
uložený na P: jako
`P:\T035-RB11-M6-20261201\rollback_from_source_snapshot.sql`. Také baseline
skript zůstává na témže P: v `restore_baseline.sql`. SHA-256 baseline je
`2E1FEB4B38D21ED09ABFBF8D7BC373E5CD7910F4F81F3761357FBB6FCC1255A4` a rollbacku
`285C3776F9FBDA88698535D6B96E5C138275DFAD39A1146A8C84488B0B85F1D6`.
Po rollbacku
se normalizované grantor/grantee/privilege/grant-option položky a owner shodují
pro 31 tabulek, 31 sloupcových ACL, sekvenci, 9 funkcí a všech 6 `postgres`
default ACL řádků. Shodují se také SECURITY DEFINER a funkční settings. Pořadí
raw ACL textu se může mezi instancemi lišit; srovnání porovnává normalizované
ACL položky. Role/membership metadata a neaplikované platformní default ACL
zůstávají scope-limited a v tabulce výše jsou výslovně odlišeny.

Po dokončení byl kontejner `t035-rb11-m6-20261201` korektně zastaven (`exited`),
bez sítě a s PGDATA zachovanou na P:. Finální adresář PGDATA má 1 779 souborů a
73 068 361 bajtů; počáteční velikost M6 výše označuje přesnou klonovanou
baseline před migrací. M5 i vstupní archiv zůstaly nedotčené.

Produkční role `supabase_admin` má proti sandboxu také odlišné role settings.
Žádné platformní atributy rolí ani chybějící memberships nebyly přehrány.
V M6 je ověřena přítomnost RLS/policies a ACL kontraktu; GoTrue/Auth service ani
syntetické přihlášení proti skutečnému archivu se netestovaly. Produkční
`storage.objects` i backup inventory obsahují 0 objektů; Storage byte
round-trip má stav **N/A**. Předchozí syntetický CI restore
42705680867 pokrýval pouze vlastní syntetická data.

ACL M6 stagingu na P: byla následně opravena jen v přesném scratch adresáři
`P:\T035-RB11-M6-20261201`: zděděné `Everyone: Full Control` bylo odstraněno.
Přístup mají aktuální účet Windows, `SYSTEM` a `BUILTIN\Administrators`;
ACL kontrola prošla na všech 1 809 objektech (1 781 souborů a 28 adresářů),
bez `Everyone` a bez chyb čtení ACL. P: root, M5, archiv a zálohy na D:/E: se
neměnily. `manage-bde -status P:` vyžadoval elevaci, která nebyla provedena;
šifrování P: tedy zůstává **UNKNOWN**.

Historický izolovaný syntetický restore v GitHub Actions
[run `42705680867`](https://github.com/VTCREATIVEstudio/SPARTA-Sosnov-/actions/runs/42705680867),
commit `d783bf7b0e98a504b0b18d81b07f460864c4654d`, skončil **SUCCESS**. Skript
provedl password login syntetické identity po DB/Auth restore, owner/non-owner
RLS probe a Storage private-object byte/metadata parity včetně SHA-256, owner
downloadu a anonymního zamítnutí. Je to syntetický test, nikoli produkční
recovery; neprovádí přihlášení po kandidátní ACL migraci a jejím snapshotovém
rollbacku ve stejném stacku.

Stávající `T031 synthetic recovery` workflow nyní povoluje T035 větev
`codex/t035-technical-integration`. Běžný PR event může spustit syntetickou
Auth readiness; plný Auth/Storage restore zůstává chráněn owner-only labelem
`t031-full-recovery`, jehož popis musí přesně odpovídat aktuálnímu PR #72 HEAD.
Na implementačním HEAD `5928479f911fabcfa095ff38e8b27cc61bc7df8d` proběhla
automatická readiness
[`46569333702`](https://github.com/VTCREATIVEstudio/SPARTA-Sosnov-/actions/runs/46569333702)
s výsledkem **PASS**: po restartu izolovaných služeb prošel admin lookup,
password login i sign-out syntetické identity. Soukromý Storage objekt prošel
uploadem a owner downloadem se stejnou SHA-256
`6b53dee431d1788cf69b2a19ed0e37e7a40dc8dfc541c09bee9649204229f68a`; anonymní
download byl zamítnut (HTTP 400, kód 404) a úklid containerů, sítě, volumes i
pracovního adresáře prošel.

Plný PostgreSQL/Auth/Storage restore job v tomto běhu zůstal **SKIPPED**. Je
chráněn owner-only labelem `t031-full-recovery`, jehož popis musí přesně
odpovídat aktuálnímu PR #72 HEAD. Oddělené DB/RLS testy CI a M6 aplikační
migrace/rollback prošly, ale syntetické přihlášení a autorizace po obnovení
archivu a po každé z ACL migrace/rollbacku ve stejném stacku zůstávají
**NOT VERIFIED**.

T035 remediation rozšířila stávající gated restore job (nevzniká nový workflow
ani PR): v témže obnoveném syntetickém cíli použije `supabase migration up
--local` pro SEC-04 a T035 RPC migrace; zkontroluje migration history,
effective anon/authenticated/service-role RPC práva, 2s timeout, dvě přesně
očekávané nové indexace, grantory, login, owner/non-owner RLS a Authenticated
Storage download oproti anon deny. Digest a počty všech 26 aplikačních fixture
tabulek potvrzují integritu syntetických řádků. Před rollbackem ověří hash
manifestu a smaže pouze výslovný syntetický Storage bucket přes service-role
API. Pak odstraní candidate migrace pouze z dočasného projektu, vrátí databázi
na čerstvou předmigrační baseline resetem a znovu obnoví právě zachycený
syntetický archive; role, schema, normalized ACL/grantory, migration history,
RLS, integrita dat, Auth login a Storage bytes/owner/deny se ověří znovu.
Rollback používá výhradně čerstvou syntetickou snapshot baseline tohoto běhu,
nikoli starý M6 rollback SQL. Změny v recovery kódu jsou zatím **CODE ONLY**:
plný gated job ještě neběžel a žádná kombinovaná PASS se nepředstírá.

Windows local rehearsal zůstává bezpečně blokována dříve, než skript vytvoří
syntetická data: kontrola Kong bindů zaznamenala `0.0.0.0` a `::`, takže běh
skončil bez obcházení guardu. Bezpečné znovuspuštění předpokládá loopback
Docker síť podle [Supabase local development](https://supabase.com/docs/guides/local-development);
CI full restore dál zůstává owner-only. Existující lokální Supabase stack se
kvůli tomuto testu neresetoval.

PAT `SPARTA-T031-DB-TEST` je v Supabase účtu nepřítomný; odvolání je potvrzené.
Jeho typ/scope i historické použití zůstávají **UNKNOWN**: dostupné projektové
unified logs tento rozsah nedokládají a Supabase Free neposkytuje Platform
Audit Logs. PAT autentizuje Management API; konkrétní použité endpointy se z
dostupných důkazů zjistit nepodařilo. Není prokázána vazba na GitHub/Vercel
credentials ani důvod pro blanket rotaci. Další incidentní šetření je přesto
opodstatněné; rotovat jen přístupové údaje, které byly podle dostupných logů
nebo doložené oprávněnosti skutečně dosažitelné či použité.

Na Free je Supabase Auth MFA TOTP dostupné, ale organizace nemůže vyžadovat MFA
pro všechny své členy; org-wide enforcement je Pro/Team/Enterprise. Kontrola
uniklých hesel je také Pro+. Kompenzace: individuální TOTP pro privilegované
účty, unikátní náhodná hesla alespoň 16 znaků v password manageru a serverové
vynucení `aal2` pro budoucí privilegované aplikační identity. Změny tarifu ani
cloudových nastavení se neprovedly.

Aktuální PAT `SPARTA-T031-DB-TEST` je v Supabase účtu nepřítomný; jeho
historické odvolání bylo potvrzeno. Použití/zneužití před odvoláním zůstává
**UNKNOWN**: dostupné projektové unified logs tento rozsah nedokládají a
Supabase Free neposkytuje Platform Audit Logs. Ostatní, nesouvisející tokeny
zůstaly beze změny.

### Bezpečný další recovery průchod

1. Zachovat M5 a archiv jako read-only referenci; M6 PGDATA i dva snapshotové
   SQL soubory ponechat na P: pro případnou kontrolu. Nic automaticky nemazat.
2. Před další recovery operací obnovit read-only produkční snapshot, zkontrolovat
   identitu zdrojové kopie a v novém scratchi opakovat isolated M6 postup.
3. Auth/Storage post-restart readiness na kódovém SHA
   `8d0116e7ef74b04b5e5e75d3c6658a1785d26eb4` v běhu `46586336973` **PASS**.
   Plný syntetický DB/Auth/Storage restore zůstal **SKIPPED** bez owner-only
   label. Spustí jej pouze vlastník labelem `t031-full-recovery`, jehož popis
   přesně odpovídá aktuálnímu PR #72 HEAD. Ověřit Auth login, RLS a Storage
   byte/permissions report po restore, migraci i rollbacku; nikdy nepředávat
   produkční credentials.
4. Kandidátní ACL migrace a snapshot rollback zůstávají samostatným M6 DB-only
   důkazem; kombinovaný syntetický recovery běh Auth login/RLS po obnově,
   migraci i rollbacku dosud neprokázal. Neprohlašovat jej za PASS bez nového
   owner-gated izolovaného důkazu.
5. Produkční migraci, merge a deployment držet odděleně; každá operace čeká na
   vlastní výslovný souhlas a splnění owner/infra bran.

## 3. G-03 — `public.get_public_matches`

- Nezávislé G-03 review posuzovalo `85e99739d2ff46aa005fabb2dfaf10cb5df9b9ca`.
  Ve srovnání s výchozím PR #72 HEAD `6bd43092f31769b84666e09f20d58ef6b42cf11b`
  nebyla v SQL RPC změna; výkonnostní P1/P2 tedy byly stále aktuální.
- Funkce zachovává veřejné zápasy s historickými vazbami, které anonymní
  invoker kvůli RLS nemusí přímo přečíst. Zůstává `SECURITY DEFINER`, vlastník
  `postgres`, prázdný `search_path`, plně kvalifikované tabulky a filtr
  `m.is_public`. Výběr zůstává explicitní, včetně historických snapshotů jmen.
  Typované filtry a statické větve řazení nevytvářejí dynamické SQL.
- Konzumenti zdroje jsou pouze `getPublicMatches()` a `getPublicMatchBySlug()`
  v `data-access/matches.ts`; testy pokrývají obě cesty. Serverový mapper
  potřebuje `club_side` k výpočtu home/away. Veřejný presentation DTO raw UUID a
  `club_side` odstraňuje a UI používá slugy. Přímé anon RPC stále vydává vybraná
  UUID a `club_side`; UUID nejsou tajemství ani autorizační schopnost, ale pro
  nynější UI jsou nadbytečnou informací. Odstranění z přímého RPC by změnilo
  veřejný payload a čeká na rozhodnutí vlastníka.
- Kandidátní RPC zachovává `items`, přesný `total`, řazení i filtry. Stránka
  nejprve vybírá nejvýše 100 ID z úzké matching množiny a až pak provede
  prezentační JOINy. Matching CTE se nematerializuje širokým řádkem. Přidává
  částečné indexy `matches_public_kickoff_asc_id_idx(kickoff_at ASC,id ASC)` a
  `matches_public_kickoff_desc_id_idx(kickoff_at DESC,id ASC)` pod `is_public`.
  Hranice zůstávají page size 1–100 a offset 0–1 000 000. Přesný total stále
  prochází celým filtrem; změna na přibližný total nebo jiný veřejný kontrakt
  nebyla provedena.
- Funkce nastavuje `statement_timeout=2s`; produkční read-only role `anon` má
  obecné 3s timeout nastavení. Exact-head `CI / verify` `46586337253` na
  kódovém SHA `8d0116e7ef74b04b5e5e75d3c6658a1785d26eb4` **PASS**. Přímý smoke
  volal anonymous PostgREST RPC přes POST i GET a ověřil vypršení testovací
  funkce se SQLSTATE `57014`. Timeout omezuje práci jednoho volání, nikoli počet opakovaných
  přímých anonymních volání. Limiter Next.js se na přímé RPC nevztahuje; nebyl
  nalezen ověřený per-IP limiter pro GET/HEAD. Veřejný objem stále vyžaduje
  owner review/přijetí tohoto zbytkového rizika nebo schválenou architekturu,
  která vynutí limiter. Supabase dokumentuje function-level timeout v
  [Postgres timeouts](https://supabase.com/docs/guides/database/postgres/timeouts)
  a odděluje API-side IP limity pro write verbs v
  [Securing your API](https://supabase.com/docs/guides/api/securing-your-api).
- Benchmark proti původní RPC použil přesně stejný pinned PostgreSQL
  `17.6.1.166`, 2 CPU, 2 GiB limit, `work_mem=4MB`, Docker `network=none`, žádné
  publikované porty a tmpfs-only data. Ověřil 10k/100k/300k syntetických řádků
  (90 % veřejných), přesnou paritu v 11 případech: oba směry řazení, shodné
  časy, status/date, tým, soutěž, slug, page size 100, offset 200k i neplatné
  řazení. Každý plán se pětkrát opakoval s `EXPLAIN (ANALYZE, BUFFERS)`.

| 300k řádků, 270k veřejných | Původní RPC | Kandidát | Rozdíl |
| --- | ---: | ---: | ---: |
| offset 200k: execution | 1,117.95 ms | 183.32 ms | −83.6 % |
| offset 200k: diskové temp I/O | 98,500,608 B | 9,224,192 B | −90.6 % |
| 4 souběžné deep-page volání: wall time | 8,401.88 ms | 720.67 ms | −91.4 % |
| 4 souběžné klientské latence | 8,163–8,390 ms | 631–711 ms | nižší v každém vzorku |

  Výsledek platí pro tuto syntetickou kardinalitu a izolované podmínky, ne pro
  produkční objem/latenci. Pět opakování není statistický P95. Benchmark skript
  `npm run test:t035:matches` lze opakovat; přesný PostgREST/RLS/SQL timeout
  smoke patří do CI, aby se neměnila existující lokální Supabase data.
- RLS/ACL regresní test zůstává 40 pgTAP assertions v
  `supabase/tests/database/040_public_matches.test.sql`; doplňuje assertion
  přesného function-level timeoutu. Direct anonymous smoke zachovává existence
  `items`, číselný přesný `total` a maximum 100 položek pro POST/GET.
- P1: práce na jeden call je měřitelně podstatně omezena a má 2s DB timeout,
  ale neexistuje systémový důkaz omezení opakovaného přímého request volume.
  Požadavek na per-IP zaštítění, revokaci anon RPC nebo změnu přesného totalu
  mění veřejný kontrakt/architekturu a je předložen k owner rozhodnutí.

### Předání pro cílené nezávislé G-03 review

- Review baseline: `85e99739d2ff46aa005fabb2dfaf10cb5df9b9ca`; tento review
  posuzoval předchozí SQL RPC a jeho P1/P2 nálezy zůstaly aktuální na počátečním
  kódovém HEAD. Cílené opakované review musí posoudit aktuální full HEAD PR #72,
  včetně případných následných dokumentačních commitů.
- Remediated SQL candidate: kódový SHA
  `8d0116e7ef74b04b5e5e75d3c6658a1785d26eb4`. Review scope: efektivní práva a
  hranice `SECURITY DEFINER`; zachování `is_public`, přesného totalu, filtrů,
  řazení, stránkování a veřejného payloadu; plán indexů/úzké stránky; přiložené
  before/after `EXPLAIN ANALYZE`, temp I/O a souběh; 2s timeout a omezení
  opakovaných přímých anon požadavků.
- P2 regression matrix a přesný PostgREST GET/POST+timeout smoke jsou PASS v
  exact-head CI `46586337253`. Syntetické výsledky nejsou produkční latence ani
  limit objemu. Zbytkový risk přímého opakovaného volání a veřejné nadbytečné
  UUID/`club_side` musí nezávislý reviewer výslovně vyhodnotit; jejich odstranění
  by změnilo RPC payload nebo architekturu a zatím nebylo provedeno.
- Review také musí zvážit creator-wide globální default ACL SEC-04; scratch-schema
  effective-privilege test je PASS, ale budoucí helper objects vytvořené rolí
  `postgres` vyžadují explicitní opt-in grant. CI PASS sám o sobě není review
  approval, owner risk acceptance ani povolení k merge/produkční změně.

### Globální default ACL a budoucí objekty

- Čerstvý produkční read-only katalog ukázal vytvářející roli `postgres` pro
  aplikační objekty; Supabase Auth a Storage používají vlastní
  `supabase_auth_admin` a `supabase_storage_admin`. Candidate SEC-04 mění pouze
  defaults `postgres`; platform-owned role defaults nejsou replayovány.
- Omezení musí zahrnout global default ACL, protože schema-level `REVOKE` není
  schopno zrušit práva zděděná z globálních defaults. To záměrně mění budoucí
  objekty `postgres` napříč schématy; pomocné schéma by bez explicitního grantu
  zůstalo zavřené pro API role. Nový test vytváří budoucí table, sequence a
  function mimo aplikační schémata, ověřuje efektivní deny pro
  `anon`/`authenticated`/`PUBLIC` a zkouší explicitní opt-in grant.
- Toto je creator-wide dopad, nikoli jen 31 aplikačních tabulek. Vlastník musí
  potvrdit, že budoucí `postgres`-created helper objects dostanou potřebné
  oprávnění explicitně. Test i exact-head CI `46586337253` jsou PASS; toto
  creator-wide rozhodnutí zůstává owner review bodem.

## 4. Release status a pořadí

### Konsolidace PR #70 / #71 / #72

- PR #70 (`ea37737bc2937d006ba2e3446670de0079d18487`) mění 12 cest; všech
  12 je přítomno v ověřeném PR #72 kódovém SHA
  `8d0116e7ef74b04b5e5e75d3c6658a1785d26eb4`.
  Deset blobů je totožných. `.github/workflows/ci.yml` a `CURRENT_STATE.md`
  obsahují novější integraci T035; žádná změněná cesta z #70 nechybí.
- PR #71 (`95849136db7559f712b37723f84a6e1608cb791f`) mění čtyři cesty
  (`package.json`, `package-lock.json` a dvě dependency dokumentace); všechny
  čtyři blob obsahem přesně odpovídají ověřenému PR #72 kódovému SHA výše.
- PR #72 doplňuje samostatné T035 integrační/recovery práce. Grafy commitů PRů
  jsou rozvětvené, takže jde o prokázanou náhradu obsahu/cest, nikoli o
  ancestry-based supersede. K 1. 12. jsou #70, #71 i #72 OPEN/DRAFT.
  #70/#71 zůstávají otevřené; uzavřít je může až vlastník po nezávislém G-03
  review a ověření, že #72 zachovává požadovaný obsah. Žádný PR nebyl uzavřen.
- Oprava Next.js z #71 zůstává v #72: `next` i `eslint-config-next` jsou
  `16.4.6` v `package.json`/lockfile; přesný CI dependency audit prošel.
  Next.js vendor označil [`16.4.5` jako první opravené vydání listopadových
  advisories](https://nextjs.org/blog/november-2026-security-release);
  `16.4.6` je vyšší patch ve stejné řadě. V PR #72 nebyl zjištěn
  návrat na původní zasaženou `16.4.2`.

| Položka | Stav 1. 12. 2026 | Kdo/kde ověří |
| --- | --- | --- |
| Vzdálený `main` | `46948211e3798db187108168afe75ca4256703b3`; před tvorbou finálního kandidáta vždy obnovit. | Operátor před merge |
| GitHub | Repo je private. Čtení branch protection i rulesets API vrátilo 403 s požadavkem na GitHub Pro nebo public repo; tarifní pole repo API je null. Efektivní enforcement a required checks nelze přes současné oprávnění ověřit. | Vlastník: organizace **VTCREATIVEstudio → Settings → Billing & licensing → Plans and usage** (ověřit Free); repo [Settings → Branches](https://github.com/VTCREATIVEstudio/SPARTA-Sosnov-/settings/branches) a [Settings → Rules](https://github.com/VTCREATIVEstudio/SPARTA-Sosnov-/settings/rules). Pokud Free/private neumožňuje vynucení, ponechat ruční owner gate. |
| Vercel Preview protection | `SSO` enabled pro všechna nasazení; žádný bypass použit. | [Deployment Protection](https://vercel.com/vaclav2/sparta-sosnova/settings/deployment-protection) |
| Vercel | Tým `vaclav2` má Hobby plan; projekt `sparta-sosnova` je Git-linked na tento repo a SSO protection `all` je zapnutá. API nevrátilo production branch ani Ignore Build Step. Poslední přímé UI ověření 30. 11. ukazovalo `Don’t build anything` / `exit 0`; aktuální PR Vercel check byl „Canceled by Ignored Build Step“, nikoli nasazení. Produkční branch a kompletní mechanismy deploymentu jsou **UNKNOWN**. Tento Ignore Build Step ruší běžný Git build; sám o sobě nevylučuje ruční Redeploy, CLI ani Deploy Hooks. | Vlastník: **Project → Settings → Environments → Production → Branch Tracking** má být `main`; **Settings → Build and Deployment → Ignored Build Step** potvrdit `Don’t build anything` / `exit 0`; **Settings → Git → Deploy Hooks** zkontrolovat aktivní hooks bez sdílení URL/tajemství. Viz [Vercel project settings](https://vercel.com/docs/project-configuration/project-settings), [Git settings](https://vercel.com/docs/project-configuration/git-settings). |
| Supabase GitHub integration | Projekt `gugowshjjaooxfpagmje` je `ACTIVE_HEALTHY`, ale nastavení integrace a `Deploy to production` Supabase MCP nezpřístupňuje. Poslední dashboard průchod neprokázal zapnutý GitHub migration trigger; přepínač a merge trigger jsou **UNKNOWN**. Produkční historie končí `20261009210000`; T031 kandidát se nenasadil. | Vlastník: **Project Settings → Integrations → GitHub Integration**; potvrdit repo/branch a `Deploy to production` = OFF. |
| GitHub Actions | V repozitáři jsou jen `.github/workflows/ci.yml` a `.github/workflows/t031-recovery-synthetic.yml`. Oba mají `contents: read`; nebyl nalezen Vercel deploy, `supabase db push`, remote migration up ani cloud production environment. CI používá lokální Supabase a syntetická data. | Žádná akce nyní nedostává oprávnění pro produkční zápis ani deployment. |
| Kandidátní ACL migrace | Do produkce nenasazena. M6 isolated migration + snapshot-derived rollback prošly pro scoped aplikační baseline; chybí owner approval a plná platformní role/default-ACL parity. Migrace mění future defaults `postgres` globálně pro funkce a v `public`/`private`. | Owner review + fresh rollback baseline před jakýmkoli produkčním krokem |

### Release runbook — pouze po vyřešení všech předchozích bran

1. Fresh-read `origin/main`, PR head, open reviews, exact CI jobs a status
   zálohy; žádný zastaralý snapshot nepřebírat.
2. Před ACL migrací zachytit a zkontrolovat `t035_sec_04_rollback_snapshot.sql`
   na produkci a izolované obnově; porovnat role/options/grantors/owners/raw
   ACL/default ACL/effective matrix. Ověřit migraci **a** snapshot-derived
   rollback na přesně shodné baseline.
3. Vlastník ověří GitHub enforcement, Vercel automatic build/production
   settings, Deployment Protection a Supabase `Deploy to production`.
4. Vlastník zvlášť schválí merge PR #72. Merge provede přes GitHub PR; žádný
   přímý zápis do `main`.
5. Pokud migrace zůstane součástí merge, vyžadovat explicitní samostatné
   schválení její produkční aplikace. Před ní potvrdit fresh backup, migration
   runner/role a stejný přesný rollback snapshot. Nejprve provést migraci a
   ACL/RLS postflight podle schváleného pořadí, potom deploy aplikace; neznámý
   výsledek znamená STOP, ne retry.
6. Po každé schválené operaci ověřit migraci history, nové ACL a efektivní
   práva, public/admin smoke, ochranu dat, Vercel commit/alias a CI. Při
   neshodě použít jen předem otestovaný rollback z aktuálního snapshotu.

## 5. Jeden konsolidovaný seznam kroků vlastníka

Bez tajných údajů a screenshotů s credentials:

1. **Syntetický recovery:** v otevřeném PR #72 nastavit `t031-full-recovery`
   tak, aby popis labelu přesně odpovídal aktuálnímu plnému HEAD SHA, a přidat
   jej k PR. Ověřit Auth login, owner/non-owner RLS, Storage byte integrity a
   oprávnění po restore, kandidátní migraci i snapshotovém rollbacku. Label
   nespouští produkční práci. Nezaměňovat syntetickou obnovu s obnovou skutečného
   archivu ani plnou platformní paritou.
2. **Vercel Preview přesný HEAD:** po přihlášení vlastníka v projektu
   **Deployments → deployment pro aktuální PR #72 SHA → ⋯ → Redeploy** vypnout
   pouze volbu **Use project's Ignore Build Step** a potvrdit, že cíl je Preview.
   Ověřit `READY` a shodu deployment SHA; ponechat project-wide Ignore Build Step
   i SSO `all` beze změny. Nejde-li canceled deployment redeployovat, vlastník
   vybere aktuální PR SHA pro Preview bez úpravy projektového nastavení. Oficiální
   [Vercel runbook](https://vercel.com/docs/project-configuration/project-settings)
   potvrzuje per-redeployment checkbox. Deploy API s `projectSettings` jsem
   nepoužil, protože API dokumentace uvádí uložení nastavení pro další deploymenty;
   to by překročilo zákaz trvalé cloudové změny ([API](https://vercel.com/docs/rest-api/deployments/create-a-new-deployment)).
3. **Provozní přepínače:** v GitHub **Settings → Branches / Rules** ověřit
   `main` a required `CI / verify`. Private + Free API vynucení neumožňuje;
   pokud zůstává Free/private, zachovat ruční owner gate a CI kontrolu.
   Ve Vercel **Project → Settings → Environments → Production → Branch Tracking**
   ověřit `main`, **Settings → Build and Deployment → Ignored Build Step**
   `Don’t build anything` / `exit 0`, **Settings → Git → Deploy Hooks** a
   nepoužívané deployment mechanismy; ponechat SSO `all`. Ignore Build Step
   neblokuje ruční Redeploy s odškrtnutým skipem ani externí CLI/hook. V Supabase
   **Project Settings → Integrations → GitHub Integration** potvrdit správné
   repo/branch a `Deploy to production` = OFF.
4. **Auth a incident:** na Free zapnout TOTP MFA individuálně pro Supabase,
   GitHub a Vercel privilegované účty; v aplikaci vyžadovat AAL2 serverově,
   pokud/ až budou privilegované identity zavedeny. Používat náhodná unikátní
   hesla délky alespoň 16 znaků v password manageru. Supabase leaked-password
   protection i org-wide vynucení MFA vyžadují Pro;
   [password security](https://supabase.com/docs/guides/auth/password-security),
   [TOTP MFA](https://supabase.com/docs/guides/auth/auth-mfa/totp),
   [org MFA enforcement](https://supabase.com/docs/guides/platform/mfa/org-mfa-enforcement).
   PAT byl odvolán; jeho typ/scope i historické použití jsou **UNKNOWN**.
   [Supabase PAT](https://supabase.com/docs/guides/platform/personal-access-tokens)
   je management API credential; provést rozsahové incidentní šetření z
   dostupných logů a další credential rotovat jen pokud jeho vazbu na PAT nebo
   skutečné použití nelze bezpečně vyloučit. Blanket rotace se nedoporučuje.
5. **Disk a review:** vlastník s potřebným oprávněním ověří šifrování P: ve
   Windows BitLocker settings; nic z M5, M6 ani backupů na D:/E: nemazat.
   Samostatné nezávislé vlákno musí dokončit G-03 review. Poté vlastník
   rozhodne o uzavření PR #70/#71 jako nahrazených až po review exact-head
   #72 a rozhodne odděleně o merge, produkční migraci a deploymentu. Do té
   doby nic z uvedeného neprovádět.

**Předchozí integrační běh:** exact-head CI `46569333847` na
`5928479f911fabcfa095ff38e8b27cc61bc7df8d` byl **PASS** pro tehdejší workflow;
syntetické public contracts byly **6/6 PASS** a Auth/Storage readiness
`46569333702` prošla. Full recovery job byl **SKIPPED** owner-only label gate.
Tento historický PASS není důkaz pro následující commit.

**Aktuální remediation kandidát:** kódový SHA
`8d0116e7ef74b04b5e5e75d3c6658a1785d26eb4` má exact-head `CI / verify`
`46586337253` **PASS**, včetně direct anonymous PostgREST timeout smoke, P2
regresní/performance matice, DB/RLS, Storage a E2E. Přímý Auth/Storage
post-restart smoke `46586336973` je **PASS**. Vercel pro tento přesný SHA
`dpl_AVV3tU8YdMdMY3NqmzPvp6g32Xfr` je `CANCELED` kvůli Ignored Build Step;
není to Preview důkaz. Supabase Preview je SKIPPED. Full recovery job je
**SKIPPED** bez owner-only label; kód je připraven, jeho restore/migration/rollback
Auth+RLS+Storage výsledek je **NOT VERIFIED**. Skutečná obnova DB/Auth/Storage
archivu zůstává odlišným, neprokázaným rozsahem.

EADDRINUSE původně vyvolal napevno nastavený port T026; T024–T028 nyní používají
OS-assigned porty. Identita konkrétního kolizního listeneru zůstává UNKNOWN.
Lokální Kong bind kontrola bezpečně zastavila recovery před daty. M6 ACL
migrace/rollback je scope-limited PASS; jeho platformní parita a P: encryption
zůstávají omezené/UNKNOWN. T035 je **PARTIAL / BLOCKED** do exact-SHA Vercel
Preview, owner full synthetic restore, opakovaného nezávislého G-03 review, provozních
nastavení a incidentních kroků. PR #70/#71 zůstávají OPEN/DRAFT. `READY FOR
OWNER MERGE REVIEW` ani `READY FOR FEATURE DEVELOPMENT` neplatí.

## T035 — remediation recovery parity failure #67 (1. 12. 2026)

### Důkaz z běhu

Kompletní Actions log [runu #67 / 46597162422](https://github.com/VTCREATIVEstudio/SPARTA-Sosnov-/actions/runs/46597162422)
má 494 řádků. Job `Synthetic PostgreSQL, Auth, and Storage restore` checkoutoval
přesný SHA `b235edbac68289d9615c4da68eef14a6ea5ba43f`. Loopback topology source
i restore stacku prošla; služby měly shodné image digests, sítě a volumes byly
disjunktní, PostgreSQL archive manifest ověřen a po restartu bylo znovu
spočítáno pět loopback port bindingů. Selhání nastalo až ve fázi
`verify restored PostgreSQL parity`. Cleanup ověřil nepřítomnost kontejnerů,
sítí, volumes i pracovního adresáře.

Výstup #67 uvádí pouze souhrnnou chybu zahrnující role, table/default grants,
RLS, event triggers, Auth/app migration history a probe rows. Snapshoty se po
selhání smažou; původní běh nemá artefakt s konkrétním rozdílem a jeho pole tedy
nelze zpětně určit. Jde o omezení dostupných důkazů, ne o prokázanou odchylku
žádné z uvedených kategorií.

### Cílená oprava a diagnostika

Snapshot `information_schema.role_table_grants` dříve řadil agregaci jen podle
schématu, tabulky, příjemce a typu oprávnění. Granty, které se v těchto čtyřech
sloupcích shodují a liší se grantorem či atributem, tak neměly úplný
deterministický klíč řazení. Kandidát řadí celý `jsonb` záznam s `COLLATE "C"`;
žádné granty ani pole parity se nevynechávají a equality gate zůstává přísný.
Před touto gate navíc vypíše nejvýše 12 přesných JSON cest k rozdílu, případný
počet dalších cest a žádné hodnoty snapshotu. Pokud gate znovu selže, log určí
konkrétní část/field bez zveřejnění dat.

Tato příčina odpovídá nedostatečnému řazení v kódu, ale run #67 neposkytuje
dostupný důkaz, že právě takový grant-order rozdíl způsobil jeho selhání.
Potvrzení nebo vyvrácení vyžaduje nové owner-gated recovery na finálním SHA.
Lokální plný Supabase stack se zde znovu nespouštěl: dřívější lokální pokus
bezpečně zastavil wildcard Kong bind a existující projektové kontejnery zůstaly
nedotčeny. Run #67 samotný byl izolovaný syntetický recovery běh.

### Kandidát a další brána

Unit test `tests/unit/t031-recovery-restore.test.mjs` prošel **34/34**; Prettier,
ESLint a `node --check` změněných skriptů také prošly. Code commit
`e171d482be764d11ce54497c216b245f38c2bc5d` prošel přesným
[`CI / verify` runem 46601985747](https://github.com/VTCREATIVEstudio/SPARTA-Sosnov-/actions/runs/46601985747)
a syntetickým Auth/Storage post-restart smokem
[46601986075](https://github.com/VTCREATIVEstudio/SPARTA-Sosnov-/actions/runs/46601986075).
Full recovery job **zůstal SKIPPED**: PR workflow událost nebyla novým owner
`labeled` povolením pro aktuální SHA. CI PASS a post-restart PASS nenahrazují
DB/Auth/Storage restore + migration + rollback PASS.

Vercel Preview pro code SHA `e171d482be764d11ce54497c216b245f38c2bc5d` je
`READY` jako `dpl_GjSbq11VndomDzmT4uFwgVWP3tFU`. Git-triggered Preview byl
Ignore Build Stepem zrušen; následný deployment použil jednorázový
`commandForIgnoringBuildStep=exit 1`, `target` zůstal nevyplněn (Preview) a
projektové nastavení se neměnilo. Log potvrzuje SHA a branch. Build warningy
jsou: široký Node engine range dovolující budoucí major upgrade, npm `cache-dir`
env config, deprecated ESLint 9.39.5 a npm `allowScripts` upozornění pro
`unrs-resolver` postinstall. Build přesto skončil `READY`; nejde o recovery
důkaz ani důvod k nesouvisejícímu dependency upgrade.

Aktuální PR label `t031-full-recovery` má stále description
`b235edbac68289d9615c4da68eef14a6ea5ba43f`, které už neodpovídá headu. Po
závěrečném dokumentačním commitu musí vlastník nastavit jeho description na
přesný aktuální 40znakový PR head SHA a přidat label. Toto povolí pouze jeden
owner-gated běh na přesném checkoutu. Merge, produkční zápis, migrace ani
deployment tím nejsou schváleny. T035 zůstává **PARTIAL / BLOCKED**, dokud tento
full recovery a ostatní povinné nezávislé/provozní brány neskončí PASS.
