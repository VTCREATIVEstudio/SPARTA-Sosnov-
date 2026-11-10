# T031 — syntetická záloha a obnova v GitHub Actions

## Stav po sloučení — 10. 11. 2026

[PR #64](https://github.com/VTCREATIVEstudio/SPARTA-Sosnov-/pull/64) je
**MERGED** jako squash `e1886d44536fc2b614edfdf4f177161bc32d9df6`.
[CI / verify 42807953398](https://github.com/VTCREATIVEstudio/SPARTA-Sosnov-/actions/runs/42807953398)
prošlo na merge SHA. [Poslední sonda PR 42800722520](https://github.com/VTCREATIVEstudio/SPARTA-Sosnov-/actions/runs/42800722520)
na `eb4ce0603f7888b0faed70e7f4f9f560a1d95bf4` prošla přes interní Kong po
restartu Auth a Storage. Plný restore v ní byl **SKIPPED**. Jediný plný
**M4 VERIFIED PASS** patří k `d783bf7b0e98a504b0b18d81b07f460864c4654d`.
Produkční obnova zůstává **BLOCKED / NOT VERIFIED**.

## Historický průběh M0–M5 před sloučením

- **M0 PASS.** Na začátku byly worktree a vzdálená větev PR #64 shodné a čisté
  na SHA `267c511ece088101ad18ad1993d8a281b0b0dc76`. Vzdálený `main` i merge
  base byly `c6e691e102f19e2e1a9295d7a3d43356a74d0a16`. CI / verify byl úspěšný.
  Vercel metadata potvrdila jeden připojený projekt v týmu, root repozitáře
  a produkční větev `main`. První kandidát obsahuje branch-only opt-out
  v `vercel.json`. Pět posledních Supabase Preview kontrol pro tuto větev
  uvedlo, že k ní není přiřazena Supabase větev. Změny se nedotýkají adresáře
  `supabase/` a používají existující PR a větev.
- **M1 PASS.** [Běh 42700743574](https://github.com/VTCREATIVEstudio/SPARTA-Sosnov-/actions/runs/42700743574) na SHA d6b81f6ba8b5cdec95e8ac54ce98019f6cf9a0b3 prošel interním Auth a Storage, kontrolou SHA-256 a úklidem. Obě služby byly připravené po pěti vzorcích, za 2 052 ms. Plný recovery job a Supabase Preview byly přeskočeny. Vercel evidoval nula deploymentů pro SHA.

  **Rozsah sondy.** Sonda používá skutečné SDK v existující síti syntetického
  stacku. Vytvoří jednu identitu před restartem a po něm přes interní Kong
  ověří přihlášení, privátní Storage a úklid. Předchozí výsledky níže patří
  hostitelské transportní variantě. Kompletní restore má samostatnou bránu.
  První [běh M1](https://github.com/VTCREATIVEstudio/SPARTA-Sosnov-/actions/runs/42699879250)
  na SHA `b60762a496dda4480a74d5c5e49e41b6338ae8c5` prošel Auth lookupem
  a přihlášením. Storage vytvoření bucketu vrátilo HTTP 502. Úklid prošel,
  Supabase Preview a plný job byly přeskočeny a Vercel evidoval nula
  deploymentů pro SHA. Druhý kandidát ověřuje dostupnost čtecího Storage
  endpointu spolu s Auth ve stejném limitu vzorkování před jediným pokusem
  o vytvoření bucketu.

- **M2 implementován.** Recovery používá stejný SDK klient a síť jako sonda.
  Před a po obnově ověřuje všech šest položek manifestu, na cíli kontroluje
  RLS a celkový PASS publikuje po ověřeném úklidu. Cílená sada M2 prošla 29/29.
- **M3 PASS.** Kandidát d783bf7b0e98a504b0b18d81b07f460864c4654d byl tehdejší HEAD
  draftu PR #64. [Omezená sonda](https://github.com/VTCREATIVEstudio/SPARTA-Sosnov-/actions/runs/42702637643)
  ověřila checkout SHA, interní Auth a Storage, anonymní odmítnutí (HTTP 400,
  kód Storage 404) a úklid. ID obrazů PostgreSQL, Kong, Auth a Storage jsou
  shodná s M1. [CI / verify](https://github.com/VTCREATIVEstudio/SPARTA-Sosnov-/actions/runs/42702637581)
  prošel včetně formátu, obou buildů, databázových a RLS kontrol a E2E.
  Lokálně prošlo 31 cílených a 388 celkových testů (6 přeskočeno), lint,
  typecheck, kontrola secrets a audit produkčních závislostí. Výchozí
  Windows format check narazil na CRLF checkout, kontrola s end-of-line auto prošla.
  Plný recovery job a Supabase Preview byly přeskočeny. Vercel eviduje nula
  deploymentů pro všechny tři pushnuté SHA M0–M3.
- **M4 VERIFIED PASS.** Vlastník `VTCREATIVEstudio` schválil jediný běh pro
  přesný SHA `d783bf7b0e98a504b0b18d81b07f460864c4654d`. Label
  `t031-full-recovery` měl při spuštění popis přesně rovný tomuto SHA a po
  dokončení byl odebrán. [Běh 42705680867](https://github.com/VTCREATIVEstudio/SPARTA-Sosnov-/actions/runs/42705680867)
  skončil `SUCCESS`, pokus 1; plný job běžel 7m24s a jeho checkout i interní
  kontrola potvrdily schválený SHA. Ověřena byla oddělená syntetická source a
  restore topologie, pět loopback vazeb v každém stacku a shodné obrazy DB,
  Kong, Auth a Storage s M1. PostgreSQL restore a parita schématu, rolí,
  tabulkových i výchozích grantů, RLS, policies, triggerů, migrační historie
  a aplikačních dat prošly.
  Obnovená Auth identita se úspěšně vyhledala, přihlásila heslem a odhlásila.
  Privátní Storage bajty a metadata (bucket nastavení, vlastník, MIME, velikost,
  cache-control a user metadata) byly shodné; anonymní download byl odmítnut
  HTTP 400 / Storage 404. SHA-256 manifest byl ověřen před obnovou i po ní,
  digest `b1b1e5fd92db6164ad7454173e3f7ea1a8c76495d638ff46c68874f1e600633b`.
  Cleanup potvrdil odstranění běhových kontejnerů, sítí, volumes a dočasného
  adresáře. Běh nepublikoval artefakty. Label byl následně odebrán. PR #64
  v době dokončení M4 zůstal Draft na testovaném SHA. Ověření M4 platí pouze
  pro izolovaný syntetický běh v GitHub Actions.
- **M5 PASS — review a předání.** Závěrečný read-only review porovnal PR diff,
  trigger bránu, checkout pin a důkazy běhu s testovaným SHA. Nenašel důvod
  měnit kód. Výsledky M4 a stav předání jsou zaznamenány také v `CURRENT_STATE.md`.
  Dokumentační uzavření bylo pushnuto samostatně jako commit
  `ba586ed71ec50bdef6a05ae18a2e932de73262e1`; jeho [CI / verify](https://github.com/VTCREATIVEstudio/SPARTA-Sosnov-/actions/runs/42799032336)
  i [omezená sonda](https://github.com/VTCREATIVEstudio/SPARTA-Sosnov-/actions/runs/42799032674)
  skončily PASS a plný restore job byl SKIPPED. Tento dokumentační SHA není
  plně obnoveným kandidátem: M4 VERIFIED PASS zůstává svázáno výhradně s
  implementačním SHA `d783bf7b0e98a504b0b18d81b07f460864c4654d`; po M4 se plný
  restore neopakoval. M4/M5 nepovolily merge, produkční přístup, export,
  migraci ani deployment. Produkční obnovitelnost zůstává samostatnou branou.

## Historická diagnostika před variantou B a M4

**Tehdejší stav implementace:** cílené regresní testy transportu a SDK `{ error }`,
životního cyklu cílových služeb, Auth/FK pořadí, oprávnění, migračního baseline,
PostgreSQL TOC a Auth HTTP readiness **PASS (23/23 lokálně)**. Tehdy poslední plný recovery run
[42669111871](https://github.com/VTCREATIVEstudio/SPARTA-Sosnov-/actions/runs/42669111871)
na HEAD `df6e149a7a18e517759424bd14f91792592a7325` vytvořil SHA-256 manifest
`21445b096314bb152e4e3ffb02f06a2de4b3abc614bd37e3c41aeff729e56b45`, obnovil
PostgreSQL, snapshot i schema fingerprint, ale Auth admin lookup skončil na
`TypeError fetch failed`, `EPIPE`, `errno=-32`, `syscall=write`. Storage fáze se
nespustila.

Omezený A/B transportní run
[42677320031](https://github.com/VTCREATIVEstudio/SPARTA-Sosnov-/actions/runs/42677320031)
na kódu `63b18ca96795fb9b0e6adc61e44e634d063c5066` prošel. Před restartem
vrátily host loopback, interní Kong i přímý Auth endpoint HTTP 200. Po restartu
první vzorek (3,215 s po dokončení startovacích příkazů) zaznamenal host
`ETIMEDOUT`, Kong `ECONNREFUSED` a přímý Auth `/health` HTTP 200. Při dalším
vzorku v 5,157 s už všechny tři cesty vracely HTTP 200; od začátku restartu to
bylo 10,304 s. V průběhu prvního vzorku byly Kong i Auth ve stavu `starting`, DB
byla `healthy`. Následný Auth admin lookup i heslové přihlášení vrátily HTTP 200;
odhlášení HTTP 204. Tato posloupnost podporuje hypotézu krátké nepřipravenosti
Kong/host cesty, nikoli nedostupnosti přímého Auth. Auth API operace následovaly
po opětovné kontrole statusu a topologie (zhruba 11 s po vzorku se všemi 200),
nejde tedy o nulovou prodlevu po readiness.

Auth-only run
[42679132716](https://github.com/VTCREATIVEstudio/SPARTA-Sosnov-/actions/runs/42679132716)
po restartu doložil přechodnou nedostupnost host loopback API: interní Kong i
přímý Auth endpoint již vracely HTTP 200 a kontejnery byly healthy, ale host
cesta stále timeoutovala (`ETIMEDOUT`). Hlavní `t031-recovery-synthetic.mjs`
proto nyní před obnoveným Auth admin lookupem provede omezené čtecí sondování
host `/auth/v1/health` endpointu a pokračuje pouze po HTTP 200. Mezi poslední
sondou a jednorázovým lookupem neprovádí další status/topology operace.
Supabase SDK Auth requesty jsou směrovány přes `createFreshFetch` s
`agent: false` a `Connection: close`; Storage i ostatní SDK cesty zachovávají
nativní `fetch` kvůli kompatibilitě s upload body. Auth-only readiness skript
sdílí stejný časový plán, timeout a smyčku. Lokální cílené testy po změně
prošly **23/23**, včetně skutečných `supabase-js` admin lookupů na dvou
odlišných TCP socketech, pořadí probe→lookup a fail-closed chování. Po změně
automaticky proběhl Auth-only run
[42684709252](https://github.com/VTCREATIVEstudio/SPARTA-Sosnov-/actions/runs/42684709252).
CI regresní krok prošel a plný recovery job byl **SKIPPED**. Readiness sonda
po restartu v 2,351 s zaznamenala host `ECONNRESET`, Kong `ECONNREFUSED` a
přímý Auth HTTP 200; v 5,336 s host `ETIMEDOUT`, zatímco Kong/Auth vracely HTTP
200; v 9,514 s host stále `ETIMEDOUT`, Kong/Auth HTTP 200 a oba kontejnery byly
healthy. Ověření host HTTP readiness tak skončilo fail-closed před Auth lookupem.
Tato evidence lokalizuje selhání na host loopback cestu vůči funkčním interním
endpointům; konkrétní nižší příčina síťové vrstvy zůstává neurčena. Kompletní
recovery po změně neběžel.

Auth-only workflow používá unikátní syntetickou identitu, izolovanou síť a
oddělené volumes; plný restore job zůstal v bězích A/B i `42684709252`
**SKIPPED**. Poslední sonda fail-closed před Auth lookupem kvůli host loopback
timeoutu. V této etapě byla plná syntetická DB/Auth/Storage obnova
**PARTIAL / BLOCKED** a obnova Storage souborů a metadat **NOT TESTED**.
PR #64 byl tehdy Draft. Pozdější M4 doložil celý syntetický rozsah.

**Rozsah:** izolovaný syntetický PostgreSQL/Auth/Storage zdroj a čistý restore cíl
**Produkční export, připojení, migrace a deployment:** neprovedeny

## Důvod samostatného workflow

CI na `main` už spouští `supabase start` na `ubuntu-24.04` s CLI `2.116.0`.
Obsahuje aplikační kontroly a Storage API smoke, neprovádí však úplnou obnovu.
Výchozí ověřený bod před PR #64 byl `main` SHA
`c6e691e102f19e2e1a9295d7a3d43356a74d0a16`; CI run
[42517691258](https://github.com/VTCREATIVEstudio/SPARTA-Sosnov-/actions/runs/42517691258)
skončil **SUCCESS** a jeho kroky `Start local Supabase` i
`Storage public and private access smoke` prošly. Jde o důkaz existujícího
runneru a API smoke testu, nikoli úplné obnovy.
Samostatné `.github/workflows/t031-recovery-synthetic.yml` běží výhradně při
otevření nebo změně PR a reaguje na kód obnovy, jeho regresní testy, CI
závislosti a Supabase konfiguraci; změna samotné stavové dokumentace plný běh
nespustí. Před Supabase CLI a startem stacku spustí cílené regresní testy
`tests/unit/t031-recovery-restore.test.mjs`. Nemá oprávnění zápisu
(`contents: read`), nepoužívá repozitářové secrets a checkout neuchovává GitHub
credentials.

Při běžné PR události workflow nejprve spustí regresní testy a jednosložkový
Auth readiness test po restartu. Použije unikátní syntetickou identitu, lokální
loopback endpoint, samostatnou projektovou síť a oddělené DB/Storage volumes;
produkční proměnné se do CLI prostředí nepředávají. Nevytváří SQL dumpy ani
artefakty a výstup neobsahuje klíče, heslo, token ani tělo HTTP odpovědi.
CLI prostředí vynechá všechny `SUPABASE_*`, `DATABASE_URL`, `PG*` a
`POSTGRES_*` proměnné.
Ověří surovou HTTP odpověď `/auth/v1/health`, stav kontejnerů Kong/Auth, admin
lookup služby Auth a heslové přihlášení uživatele po restartu. Tak se rozliší
transportní chyba, HTTP odpověď a chyba autentizace; `supabase status` slouží
jen k získání lokálních endpointů a klíčů, nikoli jako důkaz dostupnosti API.

## Syntetický postup

Skript `scripts/t031-recovery-synthetic.mjs` odmítá běžet mimo GitHub Actions.
V `$RUNNER_TEMP` vytvoří dva dočasné projekty s odlišnými Supabase project IDs.
Z kopie lokální konfigurace vypne repo seed a do každého projektu přidá pouze
jednu vlastní testovací migraci. Nevkládá skutečná klubová data ani nečte
produkční exporty. Vygeneruje syntetického Auth uživatele, privátní Storage
bucket a testovací soubor.

Zdrojem zálohy je plný logický `pg_dump` databáze, oddělený `pg_dump` dat Auth,
export syntetické role bez hesel, metadata Storage a skutečné bajty souboru
stažené přes Storage API. Storage metadata se při obnově znovu vytvářejí přes
API; skript přímo nezapisuje do `storage.objects`. SHA-256 manifest pokrývá
všech šest záložních a obnovovacích souborů a kontroluje se před obnovou i po ní. Záloha zůstává
v dočasném adresáři runneru; workflow nic neuploaduje jako artefakt a adresář
se po běhu odstraní.

Restore probíhá do nového Supabase stacku, jehož databáze předem neobsahuje
syntetickou tabulku, účet, bucket ani objekt. Test kontroluje loopback adresy
API a DB, skutečná publikovaná Docker port-bindings, project-specific sítě,
pojmenované volumes a jejich oddělení mezi zdrojem a cílem. Připojuje se přes
Auth a Storage API, zkouší heslové přihlášení, privátní přístup k souboru,
RLS viditelnost řádku, obsahové hashe a paritu PostgreSQL schématu, rolí,
grantů, policies a migrační historie.

Po ověření prázdného cíle se aplikuje stejná syntetická migrace jako výchozí
schéma cíle. Předchozí běh
[42553438787](https://github.com/VTCREATIVEstudio/SPARTA-Sosnov-/actions/runs/42553438787)
selhal při PostgreSQL obnově policy, jejíž tabulka v cíli neexistovala. Cílová
migrace nyní proběhne před `pg_restore --clean` a skript ověřuje, že tabulka
existuje.

## Rozsah selektivní PostgreSQL obnovy

`pg_restore --use-list` aktivuje pouze TOC položky ze schémat `public` a
`supabase_migrations` a případné event triggery přítomné ve zdroji, ale chybějící
v čistém cíli. Přesný seznam povinně obsahuje syntetickou probe tabulku, její
data, ACL, RLS a policy a tabulku i řádek migrační historie. Shodné event
triggery spravované Supabase se ponechávají z cíle; jejich jméno, vlastník,
funkce, událost, stav a tagy se porovnávají. `DEFAULT ACL` i položky ostatních
schémat nejsou aktivní v restore listu. Auth data se obnovují samostatným
data-only archivem před aplikačními FK; Storage metadata a skutečné bajty se
obnovují přes API.

Integrované syntetické běhy zaznamenaly 12 vybraných TOC položek, 6 shodných
event triggerů ponechaných z cíle a 569 položek mimo výběr. V tomto fixture
569 položek pochází z čistého Supabase baseline a `pg_restore --clean` je
nedropuje ani znovu nevytváří, protože jsou v seznamu zakomentované. Tento
výběr omezuje restore na aplikační probe, její data/oprávnění/RLS, syntetickou
migrační historii a případné source-only triggery. Je bezpečný pouze pro tento
čistý izolovaný cíl, který vzniká stejným připnutým Supabase CLI/image baseline;
platformní Auth/Storage objekty a shodné platformní triggery se zachovají z cíle.
Kontrola
PostgreSQL snapshotu a úplného schema fingerprintu po obnově ověřila paritu
celého syntetického schématu, rolí, grantů, RLS, policy, event triggerů a
migrační historie. Dokládá to izolovaný fixture s aktuálním Supabase CLI/image
baseline, nikoli obecně bezpečný výběr pro neověřený cíl ani produkční schéma
nebo data. `pg_restore --clean` čistí pouze objekty uvedené v restore listu;
ostatní položky jsou v seznamu zakomentované a nejsou cílem operace; viz také
[dokumentaci PostgreSQL `pg_restore`](https://www.postgresql.org/docs/17/app-pgrestore.html).

Předchozí chyba `database.dump` je zachycena regresním testem pořadí: migrace,
`db reset`, kontrola cílového baseline, zastavení ne-DB služeb, pak nové
zkopírování `database.dump` do běžícího DB kontejneru a `pg_restore`. Reset tak
nemůže odstranit dočasnou kopii v `/tmp`; zdrojový soubor v runneru se ověřuje
SHA-256 manifestem před obnovou i po ní. Auth data se obnovují transakčně před
aplikačními FK a PostgreSQL archiv se obnovuje jedinou transakcí s
`--exit-on-error`.

## Řízený A/B transportní probe

V předchozích bězích skončil Auth admin lookup na `fetch failed`. Větev
`result.error` obcházela formatter transportní příčiny a stav služeb; tato chyba
diagnostiky je opravena a regresně pokryta. Nynější `createFreshFetch()` používá
`agent: false` a `Connection: close`, zaznamená HTTP status nebo sanitizovaný
transportní kód a nevrací tělo ani URL. A/B sonda jde z runneru přes host
loopback a z izolovaného Studio kontejneru přes interní Kong i přímo do Auth.

Run [42677320031](https://github.com/VTCREATIVEstudio/SPARTA-Sosnov-/actions/runs/42677320031)
porovnal všechny tři cesty na jedné nové syntetické instanci před restartem a
po něm. Vzorkování je omezené na offsety 0, 100, 250, 500, 1 000, 2 000, 4 000
a 8 000 ms; zmeškané offsety se přeskočí. Každý endpoint dostává vlastní čerstvé
spojení. Zaznamenají se pouze název cesty, HTTP status nebo transportní kód,
doba requestu a sanitizovaný stav kontejnerů. Syntetický anon key se předává
pouze v paměti/stdin a do logu nejde; těla odpovědí, session, user ID ani klíče
se nevypisují.

Výsledek: před restartem všechny cesty HTTP 200. První vzorek po startovacích
příkazech: host `ETIMEDOUT` za 1 300 ms, Kong `ECONNREFUSED` za 174 ms, přímý Auth
HTTP 200 za 138 ms. Při vzorku v 5 157 ms všechny cesty vrátily HTTP 200; doba
od restart requestu k tomuto vzorku byla 10 304 ms. Stav služeb bezprostředně
před vzorkováním uváděl `auth:running/starting`, `kong:running/starting` a
`db:running/healthy`. Následný syntetický admin lookup i login uspěly (HTTP 200)
a sign-out vrátil HTTP 204. Nejpravděpodobnější vysvětlení předchozího selhání
je přechodná nepřipravenost Kong/host cesty; jde o silnou podporu hypotézy, ne
o přímé potvrzení interní příčiny `EPIPE` z plného běhu.

Sonda neprováděla retry žádného mutačního Auth API požadavku; po HTTP readiness
proběhl jeden admin lookup, jeden password login a jeden sign-out. Běh ověřuje
transportní připravenost a funkční Auth API v syntetickém stacku, nikoli obnovení
Auth databáze ani Storage souborů.

Běh
[42554222305](https://github.com/VTCREATIVEstudio/SPARTA-Sosnov-/actions/runs/42554222305)
potvrdil prázdný preflight, oddělené kontejnery/sítě/volumes a manifest
`6481a9c462d2e5ef5c1447d6d1513d0f56b8703bd09ac87ae81a63fa1ce4cf21`, potom
selhal s `pg_restore: error: could not open input file "/tmp/database.dump":
No such file or directory`. Důvodem byl reset cílové DB mezi kopírováním dumpu
a `pg_restore`; dump se nyní kopíruje znovu až po resetu a po zastavení ostatních
služeb cílového stacku.

Běh
[42558741109](https://github.com/VTCREATIVEstudio/SPARTA-Sosnov-/actions/runs/42558741109)
potvrdil, že obnova vynechává platformní Storage položky (`selected=22`, šest
shodných event triggerů ponecháno z cíle, 559 položek ponecháno z čistého
baseline). Poté selhal přesně při obnově FK:
`insert or update on table "t031_recovery_probe" violates foreign key constraint
"t031_recovery_probe_owner_id_fkey"`, protože `auth.users` ještě neobsahovala
syntetickou identitu odkazovanou aplikačním řádkem. Skript proto nyní obnovuje
role, Auth data a teprve poté aplikační PostgreSQL archiv s jeho FK.

Následující běh
[42559964247](https://github.com/VTCREATIVEstudio/SPARTA-Sosnov-/actions/runs/42559964247)
potvrdil průchod PostgreSQL restore i závislostí aplikačního FK, ale zastavil se
v Auth fázi s `ERROR: must be owner of table audit_log_entries` při příkazu
`ALTER TABLE auth.audit_log_entries DISABLE TRIGGER ALL`. `--disable-triggers`
tedy vyžadoval vlastnictví platformní Auth tabulky. Skript příznak odstranil;
datový Auth dump se obnovuje transakčně bez vypínání triggerů, aby zachoval
kontroly omezení a nepotřeboval změnit vlastníky platformních tabulek.

Běh
[42561038792](https://github.com/VTCREATIVEstudio/SPARTA-Sosnov-/actions/runs/42561038792)
potvrdil obnovu aplikačního PostgreSQL archivu i Auth dat bez vypínání triggerů,
potom selhal s `ERROR: permission denied for table schema_migrations` při
`COPY auth.schema_migrations`. Jde o interní migrační stav Auth stacku, který
vytvořil stejný Supabase CLI baseline zdroje i cíle. Auth export proto vynechává
pouze data z `auth.schema_migrations`; cílový baseline zůstává a jeho parita se
nově ověřuje. Uživatelská data Auth se nadále exportují a obnovují jako
samostatný data-only archiv. Aplikační migrační historie v
`supabase_migrations.schema_migrations` se obnovuje z hlavního dumpu.

Běh
[42654999735](https://github.com/VTCREATIVEstudio/SPARTA-Sosnov-/actions/runs/42654999735)
ověřil, že předchozí chyba životního cyklu byla opravena: cílový DB kontejner
zůstal zdravý, po CLI startu se explicitně spustilo 11 zastavených ne-DB služeb,
restore topology prošla a kontrolní PostgreSQL snapshot byl shodný. Manifest
syntetických záložních souborů prošel s digestem
`13ce09db71ae90aa75b7145549f6313ab44ffa1a0d275b162ced5ea2f4614294`; obnova
`pg_restore` tedy dokončila data a cílový schema snapshot odpovídal. Následná
kontrola úplného DDL fingerprintu selhala. Jde o konkrétní známou fázi chyby,
ale poslední běh neuchoval SQL diagnostiku; doplněný safe diff nyní vypisuje
nejvýše 12 odlišných objektů bez SQL těl. Lokální regresní test této diagnostiky
prošel 12/12. Zatím není prokázána úplná PostgreSQL schema parita ani Auth API
a Storage souborová obnova.

Běh
[42657577343](https://github.com/VTCREATIVEstudio/SPARTA-Sosnov-/actions/runs/42657577343)
zopakoval úspěšné vytvoření a ověření syntetického manifestu
`1ecdaf9e3d82bbda0fe4cf88c0e115fd40af170ad3156a3377c119d6e59fa071`, oddělení
source/restore sítí a volumes, obnovu `pg_restore`, start 11 služeb a paritu
PostgreSQL snapshotu. Sanitizovaný diff hlásil pouze `EVENT TRIGGER -
pgrst_drop_watch` a `preamble`. Catalog snapshot event triggerů přitom prošel.
PostgreSQL 17 `pg_dump` při neuvedení `--restrict-key` generuje náhodný psql
`\restrict` klíč; jeho startovní a koncový řádek jsou bezpečnostní obálka
skriptu, nikoli DDL. Parser započítal startovní klíč do preamble a koncový do
posledního event trigger bloku. Lokální fixture s odlišnými klíči reprodukovala
oba falešné rozdíly a prošla po normalizaci; kontrola nadále zachytí skutečné
DDL a duplicitní názvy constraintů. Viz
[PostgreSQL 17 pg_dump documentation](https://www.postgresql.org/docs/17/app-pgdump.html).
Normalizace se používá pouze pro porovnání schema-only fingerprintu; archiv
`database.dump` a SHA-256 manifest se nemění. Auth login ani Storage file
restore se kvůli této chybě ještě neprovedly.

Běh
[42659302247](https://github.com/VTCREATIVEstudio/SPARTA-Sosnov-/actions/runs/42659302247)
na HEAD `519d5bebddd87d38e4d90af9b19be9e5275ef149` prošel schema fingerprintem
a ověřil manifest `9eb4f619df9fe5f0499b2cbb513c7137a06fad1fc3fbdbf7d75c98a6a6bf5fdb`,
obnovu PostgreSQL, restart 11 služeb, topology i katalogový snapshot. V části
`restore Auth behavior` selhal první `auth.admin.getUserById` transportní chybou
`fetch failed`. Běh neobsahuje vnořený síťový kód ani stav služeb v okamžiku
chyby, takže přesná příčina zatím **UNKNOWN**; může jít o transport nebo
readiness Auth endpointu. Lokální zdroj nainstalované verze `auth-js` ukazuje,
že klient zabalí native fetch error do `AuthRetryableFetchError` a jeho
transportní `cause` zahodí. Diagnostika nyní zachytí chybu uvnitř fetch wrapperu
ještě před zabalením a při selhání vypíše pouze code/errno/syscall i stav
cílových kontejnerů; test nad skutečným Supabase Auth klientem prokázal, že
wrapper zachová původní chybu a log neobsahuje URL ani credentials. Storage API
obnova se nespustila. Další recovery běh má určit konkrétní překážku Auth bez
změny portů nebo sítí.

Běh
[42562111764](https://github.com/VTCREATIVEstudio/SPARTA-Sosnov-/actions/runs/42562111764)
prošel cílenými regresními testy a vytvořením oddělených source/restore
stacků, ale při PostgreSQL obnově selhal přesně na `ROW SECURITY storage.objects`:
`ERROR: must be owner of table objects` při
`ALTER TABLE storage.objects ENABLE ROW LEVEL SECURITY`. Omezená lokální
syntetická PostgreSQL 17 reprodukce s platformním vlastníkem tabulky a
samostatným restore aktérem zachytila tutéž chybu; běžela s `--network none` a
bez publikovaných portů. Oprava přestává obnovovat Storage ACL, RLS a policies
z archivu. Čistý restore stack už má tyto platformní objekty vytvořené stejnou
syntetickou migrací jako source; výsledné granty, policies a úplný schema
fingerprint se dál porovnávají. Test
`tests/unit/t031-recovery-restore.test.mjs` nyní výslovně kontroluje, že položka
TOC `ROW SECURITY storage objects` ani Storage ACL/policies nejsou vybírány.

Následující recovery běh
[42563727756](https://github.com/VTCREATIVEstudio/SPARTA-Sosnov-/actions/runs/42563727756)
potvrdil, že restore pokračoval za `storage.objects`; TOC měl `selected=18`,
šest shodných event triggerů ponechaných v cíli a 563 položek z čistého
platformního baseline. Manifest byl ověřen před obnovou; SHA-256 souboru
`SHA256SUMS` byl `20fc0b9603f40bc2ec22b88350bd1d354200c28c79148c5e1033ca1dbaaa0e1a`.
Restore pak selhal při `DEFAULT ACL`:
`ERROR: permission denied to change default privileges` pro
`ALTER DEFAULT PRIVILEGES FOR ROLE supabase_admin IN SCHEMA public GRANT ALL ON SEQUENCES TO postgres`.
Stejně jako Storage RLS jde o role/platformní baseline z čistého stacku, který
zdroj i cíl inicializují stejným CLI a syntetickou migrací. Obnova nyní tyto
`DEFAULT ACL` položky zachová z cíle; `snapshotSql` porovnává jejich vlastníka,
schéma, typ objektu a ACL, zatímco úplný schema fingerprint zůstává druhou
kontrolou. Regresní TOC fixture zahrnuje default ACL `supabase_admin` a ověřuje,
že se nepředává `pg_restore`. Omezený PostgreSQL 17 test s `--network none`,
bez publikovaných portů a pouze se syntetickou rolí reprodukoval přesnou chybu
`permission denied to change default privileges`; stejný snapshot dotaz vrátil
ACL s vlastníkem `supabase_admin`. Dočasný kontejner se odstranil. Cílený
regresní soubor po změně prošel 8/8 testů.

Recovery běh
[42564716248](https://github.com/VTCREATIVEstudio/SPARTA-Sosnov-/actions/runs/42564716248)
na `102db0589e1ef0382d1db0538c112d136a18248d` prošel filtrem default ACL:
`selected=12`, šest shodných event triggerů zůstalo v cíli, 569 platformních
položek se přeskočilo a manifest `SHA256SUMS` měl SHA-256
`df0805eaacc07d7ef9295f453da84068da9698eff6e6511f165b63269ebaced6`.
PostgreSQL restore skončil bez chyby. Po `supabase start` selhal následný
preflight `getStatus` zprávou `local Supabase status omitted required fields:
API_URL, SERVICE_ROLE_KEY, ANON_KEY`; `DB_URL` byl přítomen. Hodnoty statusu se
kvůli klíčům nevypisují. Kód nyní přidá jen názvy služeb, Docker stav, health a
exit kód; nepřidává env proměnné, klíče ani logy kontejnerů. Regresní testy
ověřují, že diagnostika tyto hodnoty neodhaluje. Skutečný stav kontejnerů tohoto
již odstraněného runneru nelze zpětně zjistit.

Následující běh
[42566623678](https://github.com/VTCREATIVEstudio/SPARTA-Sosnov-/actions/runs/42566623678)
na `fc78d3014318128942f5cd272dbbb96797c7a87f` potvrdil, že chybějící status
pole odpovídají zastaveným službám: `db:running/healthy/exit-0`, zatímco
`kong`, `auth`, `rest`, `storage`, `realtime`, `inbucket`, `studio`, `pg`,
`edge`, `vector` a `analytics` byly `exited`. Tím se vysvětluje absence
`API_URL`, `SERVICE_ROLE_KEY` a `ANON_KEY`; `DB_URL` zůstala dostupná.
SHA-256 manifestu byl
`6654a13854f12c5691d9c5cf90a7c60f5840c70a94056b76f4e74bd9de36e8e9`.
Sanitizovaný výpis kontejnerů byl přesně `db:running/healthy/exit-0,
studio:exited/unhealthy/exit-143, pg:exited/unhealthy/exit-0, edge:exited/exit-15,
storage:exited/unhealthy/exit-0, rest:exited/exit-0,
realtime:exited/unhealthy/exit-0, inbucket:exited/unhealthy/exit-0,
auth:exited/unhealthy/exit-0, kong:exited/unhealthy/exit-0,
vector:exited/unhealthy/exit-137, analytics:exited/unhealthy/exit-137`.
`supabase start` vrátil úspěch, ale po DB-only obnově neobnovil zastavené
služby. Oprava po CLI startu vybere jen `exited`/`created` kontejnery z cílového
projektu mimo DB, spustí je bez změny portů nebo sítí a čeká nejvýše 30 sekund
na status. Regrese ověřuje, že běžící DB ani běžící služby znovu nestartuje;
lokální regresní sada prošla 11/11.

## Lokální omezený PostgreSQL regresní test

Před dalším plným CI jsem reprodukoval chyby na dočasných PostgreSQL 17
kontejnerech s `--network none`, bez publikovaných portů. Zdroj měl ID
`d5305f761a1237cbe7ce2f226754f87732aa7da3b517c5779fba489ee1bd2486`; po
výměně target kontejneru se ID změnilo z
`9ca1ad12339f01c6bd197b2ed3bb5479588f56db82d3e61d5429e2ab7b2b8600` na
`961840cfd58731160b7db9bd42bcf06cdc7ce4ef5c39fe706641be9e0222a162` a
`/tmp/database.dump` v nástupnickém kontejneru chyběl. Kopie po resetu dovolila
`pg_restore --list`; použitý umělý archiv měl SHA-256
`39261e4f3b5ed1404947160c6552df361b7b2df936ab2c25a336b9710a10617d`.

Samostatný restore výběru s policy do DB bez výchozí tabulky selhal na
neexistující `public.t031_recovery_probe`. Úplný `pg_restore --clean` reprodukoval
poslední CI chybu:
`ERROR: must be owner of table vector_indexes` při
`ALTER TABLE ... storage.vector_indexes DROP CONSTRAINT ...`. Selektivní seznam
TOC pak obnovil `public`, `supabase_migrations` a syntetické ACL/RLS policies
pro `storage.objects`; platformní Storage tabulky zůstaly z čistého Supabase
baseline. Ověření po obnově prošlo: anon viděl 0 řádků, authenticated 1,
migrační historie 1, obě syntetické policies 1 a vlastník
`storage.vector_indexes` zůstal `supabase_storage_admin`.

Dočasné kontejnery a jejich anonymous volumes byly odstraněny přes `--rm`;
SHA-ověřený syntetický archiv byl smazán. Tento lokální test pokrývá PostgreSQL
TOC, pořadí resetu a clean restore; neprovádí Auth/Storage API ani nenahrazuje
následující plný CI běh.

Samostatný Auth-role test ověřil dump/restore s tabulkami vlastněnými rolí
`auth_owner` a cílovým inserterem `restore_actor`. Dva PostgreSQL 17 kontejnery
měly `--network none`, prázdná port bindings a oddělené anonymous volumes.
`pg_restore --disable-triggers` skončil reprodukovatelně na
`ERROR: must be owner of table users`; stejný data-only dump bez tohoto příznaku
se úspěšně obnovil a vrátil paritu `auth.users:audit_log_entries = 1:1`.
Následující test přidal platformní `auth.schema_migrations`: neomezený dump
reprodukoval `permission denied for table schema_migrations`, dump s
`--exclude-table-data=auth.schema_migrations` obnovil uživatelská data a
zachoval jeden řádek cílového migračního baseline. Zdrojový container ID
`fce1c2f1c5d9c7b5c5c0793a4ac37fe0b5144934c6e6da637b86109ef0b088c6`, target
`1ac957f31e80daa8bdd60008b1420d9a74dcd32641cb50e120d80e6e59586d2e`; obě
prostředí měla `--network none`, bez port bindings a s odlišnými anonymous
volumes. Kontejnery, volumes i dočasné dumpy byly ověřeny jako odstraněné.
Testy nevolaly Supabase Auth API.

Po chybě FK jsem ověřil pořadí na dvou dalších izolovaných PostgreSQL 17
kontejnerech: `--network none`, bez port bindings, s navzájem odlišnými
anonymous volumes. Zdrojový container ID byl
`98d96c381f5d8830b0e3f2bc11ccba2d053e0b944410d499248465525a4cc1de`, target
`3f8b97fab5cf570b3d7ec44d416ae1cbbaddda9c770812b669b8611764ab6a32`. Restore
aplikačního dumpu před Auth nejprve reprodukoval FK chybu; datový Auth dump
obnovený před aplikačním dumpem prošel a join syntetického uživatele s
`public.t031_recovery_probe` vrátil 1 řádek. Oba kontejnery i jejich volumes
byly odstraněny; dočasné archivní soubory byly ověřeny a odstraněny. Test
neověřuje přihlášení přes Supabase Auth API ani Storage API.

Plný PostgreSQL archive obsahuje event triggery a další objekty spravované
Supabase stackem. Lokální role `postgres` některé z nich nemůže odstranit ani
znovu vytvořit; poslední selhání doložilo tuto hranici na
`storage.vector_indexes`. TOC seznam obnovuje aplikační `public` schéma a
`supabase_migrations`. Platformní `storage.objects` ACL, RLS, policies a
`DEFAULT ACL` položky zůstávají z čistého stacku; source i restore je vytvářejí
stejnou Supabase inicializací a syntetickou migrací. Snapshot porovnává tabulkové
granty, default ACL, policies a event triggery; schema fingerprint ověřuje úplné
DDL po obnově.
Skript porovná katalog event triggerů zdroje a cíle; shodné platformní
triggery v cíli zachová, zdrojové triggery, které v cíli chybí, obnoví.
Nečekané triggery jen v cíli nebo rozdílná definice stejnojmenného triggeru
obnovu zastaví. `database.dump` zůstává beze změny v manifestu. Selektivní TOC
list používá oficiální
[PostgreSQL `pg_restore --use-list`](https://www.postgresql.org/docs/17/app-pgrestore.html)
mechanismus.

Každý stack používá vlastní Docker bridge síť vytvořenou s
`com.docker.network.bridge.host_binding_ipv4=127.0.0.1`; `--network-id` se
předává všem příkazům Supabase CLI. Tato vazba vychází z doporučeného postupu
pro lokální stack v [Supabase Local Development & CLI](https://supabase.com/docs/guides/local-development)
a v CI se ověřuje proti skutečným publikovaným host IP adresám.

## Rozsah a omezení důkazu

Test obnovuje všechny objekty své syntetické Supabase databáze a záměrně
kontroluje samostatný Auth export i Storage bajty/metadata. Aplikační schéma je
syntetická probe tabulka s vlastní RLS; tento test nepředstavuje obnovu
produkčního schématu, dat, provider konfigurace, JWT secretů ani produkčních
credentials. Systémové role, které již vytváří nově inicializovaný Supabase
stack, se neimportují znovu; jejich vlastnosti a granty se porovnávají a
samostatná exportní/obnovovací cesta se zkouší na vlastní syntetické NOLOGIN
roli. Storage object ID a systémové časy se při API obnově znovu generují;
porovnávají se obsah, bucket settings, vlastník, MIME typ, velikost,
cache-control a user metadata.

Supabase potvrzuje migraci všech tabulek Auth schématu včetně hashů hesel přes
plný `.backup` nebo SQL export/import (`pg_dump`/`psql`), bez univerzálního
skriptu jen pro Auth: [Auth migration guide](https://supabase.com/kb/troubleshooting/migrating-auth-users-between-projects).
Obecné kroky logické zálohy/obnovy jsou v
[CLI backup/restore guide](https://supabase.com/docs/guides/platform/migrating-within-supabase/backup-restore).
Supabase odděluje Storage metadata od souborových bajtů; úplná záloha musí
zahrnout obojí. Test bajty stahuje a obnovuje přes Storage API a metadata
porovnává s databází: [Storage schema](https://supabase.com/docs/guides/storage/schema/design),
[Storage backup/restore](https://supabase.com/docs/guides/platform/migrating-within-supabase/backup-restore).

Při první konkrétní chybě se zaznamená přesná fáze a sanitizovaný výstup.
Případné selhání síťové vazby nebude následováno automatickými pokusy o změnu
Docker portů. Žádný workflow výsledek sám o sobě nedokládá obnovu produkce.

## Historické běhy před M4 a stav produkční obnovy

- Před M4 skončil plný syntetický recovery běh
  [42669111871](https://github.com/VTCREATIVEstudio/SPARTA-Sosnov-/actions/runs/42669111871)
  na `df6e149` jako **PARTIAL / BLOCKED**: PostgreSQL restore, snapshot a schema
  fingerprint prošly; Auth API admin lookup selhal na `EPIPE` po `fetch failed`.
- Auth-only A/B běh
  [42677320031](https://github.com/VTCREATIVEstudio/SPARTA-Sosnov-/actions/runs/42677320031)
  prokázal startovací okno host/Kong cesty a následné HTTP 200 všech tří cest,
  včetně úspěšného syntetického lookupu a přihlášení. Plný restore po opravě
  záměrně neběžel.
- Obnova Storage bajtů a metadat v uvedených diagnostických bězích byla
  **NOT TESTED**. Plný běh skončil před Storage fází a A/B test ji neobsahoval.
- Produkční T029 obnova: **BLOCKED / NOT VERIFIED**.
- Dřívější lokální evidence zaznamenala zachovaný primární VeraCrypt trezor
  a externí offline kopii ve stavu **PENDING**.
