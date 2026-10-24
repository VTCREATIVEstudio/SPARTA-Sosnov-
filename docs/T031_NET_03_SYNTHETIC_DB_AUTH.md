# T031-NET-03 D5 — syntetická PostgreSQL a Supabase Auth

**Datum:** 24. 10. 2026
**Výsledek:** **SYNTHETIC DB + AUTH PASS**
**Větev / HEAD při closeoutu:** `codex/t031-net-02` / `e1791e53a4a48d7f91d8d81978f6612222bf0d6e`
**Rozsah:** nový izolovaný lokální sandbox D5; bez produkčních dat, vzdáleného
Supabase, exportu nebo obnovy.

## Windows SQL bind mounty a řešení image `COPY`

Při prvním NET-03 pokusu inicializace PostgreSQL selhala, když `psql` vnímal
`98-webhooks.sql` jako adresář. Kontrolovaná D2 sonda potvrdila, že všech sedm
Windows zdrojů bylo běžnými neprázdnými soubory a Docker metadata ukazovala
read-only bindy na očekávané cíle, zatímco Linuxová sonda viděla na všech
sedmi cílech adresáře. Tím se reprodukovala podmínka původní chyby. Přesný
nízkoúrovňový mechanismus převodu cest Windows/Docker Desktop zůstal
**UNKNOWN**; tvrzení o konkrétní chybě Docker Desktop by přesahovalo důkazy.

Oprava diagnostického postupu byla ověřena zabudováním sedmi zdrojových SQL
souborů do samostatného image pomocí Dockerfile `COPY --chmod=0444`, bez SQL
bind mountů. Sonda nad výsledným image ověřila, že všech sedm cílových objektů
jsou běžné neprázdné soubory otevřitelné pro čtení, včetně `98-webhooks.sql`.
Zdroje odpovídaly upstream Supabase commitu
[`bc27d2661edd09a5d0b8d76ce33da6d4071a756e`](https://github.com/supabase/supabase/tree/bc27d2661edd09a5d0b8d76ce33da6d4071a756e/docker/volumes/db).
Tento výsledek ověřuje použití `COPY` v sandboxu; neurčuje přesný původ
Windows bind mount chyby.

D3 image a D4/D5 PostgreSQL běhy vycházely z připnutého základu
`public.ecr.aws/supabase/postgres:17.6.1.171`. D4 preflight zaznamenal, že
referencovaná upstream Compose revize volí image `17.6.1.136`; syntetický
výsledek proto nedokládá test celé upstream Compose sady ani totožnost těchto
tagů.

## D4 — ověřená inicializace PostgreSQL

D4 použilo tento ověřený image a nové, oddělené D4 config a PGDATA volumes.
Inicializační log potvrdil dokončení platformních init skriptů a zmínil všech
sedm očekávaných souborů. PostgreSQL dosáhlo stavu `healthy` a následovalo pět
úspěšných healthchecků. Před dokončením initu se objevil jeden záznam `FATAL`
pro dosud neexistující roli `postgres`; jeho zdroj zůstal **UNKNOWN**. Po
dokončení inicializace nebyla zaznamenána další neočekávaná chyba. D4 DB byla
poté zastavena a skončila `exited (0)`. D4 volumes nebyly použity ani čteny
během D5.

## D5 — DB a Auth

Projekt `sparta-sosnova-net03-d5-01` použil nové, samostatné PGDATA a DB-config
volumes a novou síť `sparta-sosnova-net03-d5-01-internal`. Síť byla ověřena
jako `internal=true`; služby neměly publikované host porty a Auth neměla
volumes. Během testu neměla Auth výchozí routu. DB vycházela z připnutého D3
image ID `sha256:3c9bec6d5dbb06a24e99a61797e2cc8cf599ed5da46bf811a49da90751e326a5`.

- PostgreSQL jednou dokončilo inicializaci a dosáhlo `healthy` ve třech
  po sobě jdoucích kontrolách.
- V novém D5 config volume vznikl nový `pgsodium_root.key`. Ověřena byla
  existence a metadata běžného neprázdného souboru; jeho obsah ani hash nebyly
  čteny. Jde o výsledek skutečné inicializace D5, nikoli o vlastnost čistého
  image.
- Role `supabase_auth_admin` byla přítomna. Pozitivní TCP přihlášení přes
  interní adresu `db:5432` uspělo; negativní heslo bylo odmítnuto chybou
  PostgreSQL autentizace, nikoli chybou spojení. Hodnoty hesel se do tohoto
  záznamu nepřenášejí.
- GoTrue image `v2.197.0` úspěšně běželo proti D5 DB. Jeho log potvrdil
  „75 migrations applied successfully“. To dokládá automatické migrace
  GoTrue provedené tímto startem, nikoli úplnou migrační historii DB.
- Auth byla opakovaně `healthy`; interní health endpoint uspěl. DB zůstala
  `healthy` po dobu Auth testu. V průběhu úspěšného běhu Auth nebyly logy
  klasifikovány s `ERROR`, `FATAL` ani `PANIC`.
- Auth byla zastavena jako první a DB následně. Oba kontejnery jsou nyní
  `exited`, exit code `0`; D5 volumes a interní síť zůstaly zachované.

## Stav důkazů

- **VERIFIED — skutečný filesystem:** D3 image `/etc/postgresql-custom` je
  adresář se standardními konfiguračními soubory a podadresáři. `conf.d` je
  skutečný adresář; výpis metadat neobsahoval symlinky. Čistý image
  neobsahoval `pgsodium_root.key`.
- **VERIFIED — Docker volume copy-up:** dokumentované chování Dockeru při
  připojení nového prázdného volume je zkopírování existujícího obsahu image
  na cílové cestě; lze jej potlačit volbou `volume-nocopy`.
  [Docker volumes](https://docs.docker.com/engine/storage/volumes/)
- **VERIFIED — D4 inicializace:** výše uvedený log dokončení a úspěšné
  healthchecky; D4 zůstalo odděleným projektem.
- **VERIFIED — D5 syntetická DB + Auth:** inicializace DB, samostatný nový
  pgsodium klíč, pozitivní i negativní ověření hesla role, 75 migrací GoTrue,
  healthchecky a zastavení služeb.
- **LIKELY — použití pro nové prázdné config volume:** struktura image a
  copy-up podporují použití nového prázdného D5 config volume bez ručního
  kopírování z D4. Toto nevyžaduje totožnost D4 a D5 config volumes.
- **UNKNOWN — úplná migrační historie DB:** nezávislé porovnání všech DB
  migrací ani repozitářových migrací tohoto sandboxu nebylo provedeno. 75
  migrací v logu patří GoTrue.
- **UNKNOWN — vzdálená obnova:** nebyla provedena ani prokázána skutečná
  vzdálená záloha a obnova, včetně Auth/Storage souborů.
- **UNKNOWN — opakovatelnost nového klíče:** vznik klíče byl ověřen při této
  inicializaci. Budoucí nová inicializace vyžaduje vlastní kontrolní bod.

## Omezení reprodukovatelnosti — dodatek 24. 10. 2026

T031-NET-02-REVIEW-02 nemění výsledek **SYNTHETIC DB + AUTH PASS** tohoto
konkrétního D5 běhu. V tomto PR nejsou uloženy Dockerfile D3, úplná Compose
konfigurace D5 ani úplný manifest vstupů a image digestů potřebný pro nové
nezávislé sestavení. Jejich úplná podoba a přesná posloupnost příkazů jsou
v rámci této evidence **UNKNOWN**. Zaznamenané D3 image ID identifikuje
použitý lokální image; samo není reprodukčním receptem ani registry digestem
pro jeho nové stažení. Dostupnost tohoto image pro budoucí běh nebyla při
dokumentační opravě ověřována (**UNKNOWN**).

Commit `bc27d2661edd09a5d0b8d76ce33da6d4071a756e` určuje výše uvedené zdroje
sedmi SQL souborů. Nesmí být automaticky zaměněn za úplný manifest NET-02.
Historický override v `scripts/t031-net-02/` používá SQL bind mounty a jiné
síťové uspořádání; není konfigurací D5 s image `COPY` a interní sítí bez host
portů. Rozdíl PostgreSQL tagů `17.6.1.171` a `17.6.1.136` zůstává výslovně
zachován. Opakovatelnost nového sestavení a inicializace vyžaduje samostatné
ověření; záznam PASS nedokládá úplnou lokální ani vzdálenou obnovitelnost.

## Rozsah a zachování prostředků

NET-02 zůstává historicky **SYNTHETIC / PARTIAL**; D5 je samostatný navazující
výsledek a nedoplňuje neprovedené acceptance testy NET-02. D5 neověřuje úplnou
lokální ani vzdálenou obnovitelnost. T031-RR-01 zůstává **BLOCKED**: bezpečnostní
preflight cílového úložiště E: nebyl prokazatelný (`manage-bde -status E:`
vrátil access denied, rodičovská složka uděluje `Modify` skupině
`Authenticated Users` a nesynchronovaný stav úložiště nelze nezávisle potvrdit).
RR01 se proto zastavilo před exportem, vytvořením sandboxu a restore.

T029 zůstává **BLOCKED** kvůli neověřenému schválení obsahu a fotografických
práv, chybějící dávce obsahu v4, neověřenému hostingu/preview, chybějící
doložené úplné záloze a obnově a nedokončené finální bezpečnostní a release QA.
T031-RV-01 zároveň zůstává blokováno rozdíly v lokálním restore: chybí pět
Storage policies, Auth trigger a migrační evidence; restore navíc obsahuje
nežádoucí `anon` DML granty na public tabulkách.

Při tomto dokumentačním closeoutu nebyly provedeny Docker start/restart/create,
databázové příkazy, migrace, export, restore ani deployment. D4, NET03, RR01,
zdrojový i restore stack nebyly měněny. D5 DB a Auth zůstaly zastavené a jejich
prostředky nebyly odstraněny. Nebyly čteny `.env`, credentials, klíče ani obsah
databázových volumes; syrové logy, SQL dumpy a citlivé hodnoty nejsou součástí
tohoto dokumentu.
