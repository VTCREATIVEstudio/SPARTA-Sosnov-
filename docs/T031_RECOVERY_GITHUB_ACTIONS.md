# T031 — syntetická záloha a obnova v GitHub Actions

**Stav implementace:** obnova ověřována; poslední běh
[42554222305](https://github.com/VTCREATIVEstudio/SPARTA-Sosnov-/actions/runs/42554222305)
selhal v PostgreSQL fázi, protože po přípravě cílového baseline nebyl archiv
znovu dostupný v DB kontejneru; cílená oprava čeká na CI ověření.
**Rozsah:** izolovaný syntetický PostgreSQL/Auth/Storage zdroj a čistý restore cíl
**Produkční export, připojení, migrace a deployment:** neprovedeny

## Důvod samostatného workflow

CI na `main` už spouští `supabase start` na `ubuntu-24.04` s CLI `2.116.0`.
Obsahuje aplikační kontroly a Storage API smoke, neprovádí však úplnou obnovu.
Výchozí ověřený bod je `main` SHA
`c6e691e102f19e2e1a9295d7a3d43356a74d0a16`; CI run
[42517691258](https://github.com/VTCREATIVEstudio/SPARTA-Sosnov-/actions/runs/42517691258)
skončil **SUCCESS** a jeho kroky `Start local Supabase` i
`Storage public and private access smoke` prošly. Jde o důkaz existujícího
runneru a API smoke testu, nikoli úplné obnovy.
Samostatné `.github/workflows/t031-recovery-synthetic.yml` běží výhradně při
otevření nebo změně PR a reaguje jen na soubory testu, jeho závislosti a tuto
evidenci. Nemá oprávnění zápisu (`contents: read`), nepoužívá repozitářové
secrets a checkout neuchovává GitHub credentials.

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

Po ověření prázdného cíle se dočasně aplikuje stejná syntetická migrace jako
výchozí schéma cíle. `pg_restore --clean` tak může nejdřív bezpečně odstranit
testovací policy a tabulku v opačném pořadí závislostí a následně ověřit jejich
obnovu ze zálohy. Bez tohoto výchozího schématu PostgreSQL odmítá
`DROP POLICY IF EXISTS ... ON public.t031_recovery_probe`, protože samotná
klauzule `IF EXISTS` nepřekryje neexistující tabulku. Předchozí běh
[42553438787](https://github.com/VTCREATIVEstudio/SPARTA-Sosnov-/actions/runs/42553438787)
zastavil obnovu přesně na této chybě. Následující běh
[42554222305](https://github.com/VTCREATIVEstudio/SPARTA-Sosnov-/actions/runs/42554222305)
potvrdil úspěšný čistý preflight, oddělené kontejnery/sítě/volumes a SHA-256
manifest `6481a9c462d2e5ef5c1447d6d1513d0f56b8703bd09ac87ae81a63fa1ce4cf21`;
selhal až s přesným chybějícím souborem
`pg_restore: error: could not open input file "/tmp/database.dump": No such
file or directory`. Skript nyní kopíruje archiv znovu po přípravě/resetu cíle
a před spuštěním obnovy.

Plný PostgreSQL archive obsahuje event triggery spravované Supabase stackem;
lokální role `postgres` je v čistém cíli nemůže odstranit ani znovu vytvořit.
Po startu cíle skript porovná katalog zdroje a cíle a v PostgreSQL TOC listu
vynechá jen položky, které už v cíli existují se stejným vlastníkem, událostí,
stavem, funkcí a tagy. Zdrojové triggery, které v čistém cíli chybí, se dál
obnovují. Nečekané triggery jen v cíli nebo rozdílná definice stejnojmenného
triggeru obnovu zastaví před vytvořením manifestu. Po obnově se kontroluje úplná
parita katalogu event triggerů i schema fingerprint. `database.dump` zůstává
beze změny v manifestu. Selektivní TOC list používá oficiální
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

## Stav obnovy mimo syntetický CI

- Syntetický recovery běh: **NOT TESTED**, dokud není zaznamenán výsledek
  přesného PR headu.
- Produkční T029 obnova: **BLOCKED / NOT VERIFIED**.
- Primární VeraCrypt trezor zůstává zachován; externí offline kopie je
  **PENDING**.
- PR #62 a PR #63 zůstávají beze změny ve stavu Draft; žádný PR se nemerguje.
