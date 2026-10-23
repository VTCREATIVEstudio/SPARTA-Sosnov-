# T031-RB-01 — příprava vzdálené zálohy Supabase Free

**Datum přípravy:** 23. 10. 2026
**Revize PR #47:** 24. 10. 2026

**Rozhodnutí pro první vzdálenou zálohu:** **BLOCKED**
**Rozsah této etapy:** dokumentace a ověření příkazů jen na místní testovací
databázi. Žádné vzdálené DB/Storage volání, produkční změny, importy, migrace,
deployment ani mazání dat či kontejnerů.

Tento postup připravuje ruční logickou zálohu bez placených Supabase funkcí.
Nejde o fyzický snapshot, automatickou zálohu Supabase ani důkaz vzdálené
úplnosti či obnovitelnosti. Bez zvlášť ověřeného exportu Auth a Storage nelze
výsledek označit za úplnou zálohu projektu.

## Evidence při revizi PR #47

- `git fetch origin` ověřil `origin/main` na
  `41c90514ff6e8dc832c642eadfe8f122b9ff3c22`: merge PR #46, který obsahuje
  také PR #49 `66699eb115d27690ed0ca8fc4450f7b6c49ee7e8` a closeout PR #48
  `45c150cd04585658ceee76cb676ea6e71b0ddb91`.
- PR #46 je **MERGED** jako `41c90514ff6e8dc832c642eadfe8f122b9ff3c22`.
  Jeho finální head `b8acd9019d5e9318bf40d3de1277db8e8ca5f487` prošel
  [CI 40031366336](https://github.com/VTCREATIVEstudio/SPARTA-Sosnov-/actions/runs/40031366336).
- PR #47 zůstává **DRAFT** na větvi `codex/t031-rb-01-remote-backup`.
  Aktualizace vůči `main` proběhla až po ověření merge #46; konflikt registru
  ticketů byl vyřešen zachováním kompletního novějšího obsahu #46 i #48.
  PR #46 ani #48 se touto revizí nemění.
- PR #46 popisuje lokální obnovu `sparta-sosnova` →
  `sparta-sosnova-restore`. Jeho dokument uvádí 70 tabulek se shodnými počty
  řádků a sloupcovými podpisy, obsahové hashe shodné v 68 tabulkách.
  Jde o **PARTIAL LOCAL VERIFICATION**, nikoli kompletní restore PASS:
  chybí porovnání RLS, funkcí, triggerů, indexů, constraints, sekvencí,
  vlastníků/GRANTů a behavior testy v izolovaném sandboxu.
  Samotný manifest a dump soubory nebyly v aktuálním checkoutu ani v PR tree
  dostupné, proto zde jejich hodnoty nejsou nezávisle přepočítané.
- Instalované Supabase CLI je `2.118.0`; lokální `supabase db dump --help`
  potvrzuje `--db-url`, `--local`, `--data-only`, `--role-only`, `--schema`,
  `--exclude`, `--use-copy`, `--file` a `--dry-run`. Nápověda uvádí dostupnou
  novější verzi `2.122.0`; tato etapa CLI neaktualizovala.
- Aktuální CLI dokumentace popisuje tři oddělené logické exporty: role,
  schéma a data. Základní **schématový** dump vylučuje `auth`, `storage`
  a další spravovaná schémata; neobsahuje data ani role. U CLI 2.118.0 však
  `--data-only` zahrnuje data `auth` a `storage`, kromě interních migračních
  tabulek. Nelze přenášet závěr o schema-only dumpu na datový export.
  [CLI backup/restore](https://supabase.com/docs/guides/platform/migrating-within-supabase/backup-restore)
  · [CLI reference](https://supabase.com/docs/reference/cli/supabase-db-dump)
- Free plán nemá stažitelné automatické databázové zálohy; Supabase doporučuje
  pravidelný CLI export a off-site kopii. Aktuální kvóty a přenos dat je nutné
  zkontrolovat před exportem. [Database Backups](https://supabase.com/docs/guides/platform/backups)
  · [Free plan](https://supabase.com/docs/guides/deployment/going-into-prod)

## Selhání CI a podmínka integrace

CI [40022697797](https://github.com/VTCREATIVEstudio/SPARTA-Sosnov-/actions/runs/40022697797)
na původním headu #47 `2508ba1b9153160a045f6562853d2404c3890975` prošlo
format/lint/typecheck/unit testy a selhalo v `Dependency audit`: právě jedna
HIGH zranitelnost Zod `<4.6.6`,
[GHSA-mrhx-c7xc-m3w5](https://github.com/advisories/GHSA-mrhx-c7xc-m3w5).
Následný secret scan, build, DB a E2E kroky byly **SKIPPED**, nikoli PASS.
PR #49 již opravilo závislost v `main` (`^4.6.6`, lockfile `4.6.7`).
V #47 se nepřidává druhá dependency oprava ani se neoslabuje audit.

Podmínka pořadí byla splněna: #46 bylo nejprve sloučeno a ověřeno, potom
se aktuální `origin/main` začlenilo do existující větve #47 bez přepisování
historie. `docs/TICKETS.md` zachovává celou novější dokumentaci T032 z #48
i dílčí restore evidence z #46 a přidává sekci T031-RB-01.
Kompletní `CI / verify` je nutné vyhodnotit na výsledném přesném headu;
stav #46–#49 znovu ověřit před review. PASS není oprávnění k merge;
#47 zůstává DRAFT do kontroly
vlastníkem. Žádný merge PR, deployment ani vzdálený export se zde nepovoluje.

## Historická chyba CLI 403

V historickém read-only příkazu `supabase migration list --linked` (9. 10. 2026) CLI oznámilo `Initialising login role...` a následně:

```text
DbConfigLoginRoleStatusError
unexpected login role status 403
Your account does not have the necessary privileges to access this endpoint.
```

**Doložená klasifikace:** authorization/permission odmítnutí endpointu Supabase
Management API při inicializaci login role. Chyba konkrétně uvádí nedostatečná
oprávnění účtu.

- **Přihlášení:** log nedokládá chybný DB password ani neplatný Supabase login.
  403 s textem „account does not have the necessary privileges“ ukazuje na
  nedostatečné oprávnění pro daný endpoint; úplný stav identity/tokenu nebyl
  samostatně ověřen.
- **Oprávnění:** potvrzený problém je oprávnění účtu k Management API endpointu
  použitému při `--linked` operaci. Přesná požadovaná role nebyla v logu
  určena.
- **Databázové připojení:** příkaz skončil při `Initialising login role`.
  V logu není chyba Postgres autentizace, DNS/TCP/TLS ani navázání DB spojení;
  nelze tedy tvrdit, že se DB pokus vůbec uskutečnil. Přístup k API a přístup
  k Postgresu jsou oddělené vrstvy.

Pro budoucí zálohu použít explicitní `--db-url`, nikoli `--linked`, aby se
vyhnula této konkrétní Management API cestě. To samo o sobě nedokládá, že DB
heslo, síťová cesta ani Storage přístup fungují. Žádný nový vzdálený pokus
neproběhl.

## Bezpečné zadání přístupu

Pro DB CLI se nepoužívá `supabase login`, pokud se přistupuje přes explicitní
Postgres URL. URL neobsahuje heslo; heslo se zadá do skrytého PowerShell promptu
a vloží jen do proměnné procesu `PGPASSWORD`. Níže uvedený způsob byl ověřen na
místní testovací DB s CLI 2.118.0.

```powershell
if (Test-Path Env:PGPASSWORD) { throw 'Use a clean process without PGPASSWORD' }
$secure = Read-Host 'Postgres password' -AsSecureString
$bstr = [Runtime.InteropServices.Marshal]::SecureStringToBSTR($secure)
try {
  $env:PGPASSWORD = [Runtime.InteropServices.Marshal]::PtrToStringBSTR($bstr)
  # Teprve v samostatne schvalenem behu s overenym TLS a cilem:
  # supabase db dump --db-url $dbUrl --role-only --file "$backupDir\roles.sql"
  # if ($LASTEXITCODE -ne 0) { throw 'Role export failed' }
} finally {
  Remove-Item Env:PGPASSWORD -ErrorAction SilentlyContinue
  [Runtime.InteropServices.Marshal]::ZeroFreeBSTR($bstr)
  $secure.Dispose()
  Remove-Variable bstr, secure -ErrorAction SilentlyContinue
}
```

Ukázka pouze ilustruje životnost hesla; neprovádí export. Před promptem musí
být ověřený absolutní `$backupDir` mimo repo/cloud sync/web root, jeho ACL,
šifrování, volné místo a prázdný cíl bez reparse points. `$dbUrl` smí obsahovat
jen vlastníkem potvrzený host, port, databázi a uživatele, bez hesla.
Předchozí `PGPASSWORD` nesmí být nastavené; nepřepisovat jiné přístupové údaje.
Stejný prompt/procesní proměnnou použít pro další dva CLI dumpy. Nespouštět
`--debug` ani `--dry-run` se skutečnými credentials: dry-run CLI 2.118.0 vypisuje
skript včetně `PGPASSWORD`. Dry-run smí používat pouze fiktivní lokální URL
a prázdné `PGPASSWORD`. Nevkládat URL s heslem do příkazu, souboru, repozitáře, terminálového
transkriptu ani chatu a neukládat hodnotu do `$PROFILE`, `.env*`, CI nebo
clipboardu. Vypnout session/terminal recording. Chránit výstupní adresář ACL
jen pro zálohovací účet a šifrovaným lokálním diskem. `PGPASSWORD` je krátce
čitelná pro proces a správce místního systému; není to ochrana proti lokálnímu
administratorovi. Po chybě nepublikovat celý debug log; nejdřív redigovat URL,
tokeny, e-mailové adresy a osobní data.

Pro DB připojení získat host/port z Dashboard > Connect; dokumentace doporučuje
session pooler, pokud přímé IPv6 připojení není dostupné; transaction pooler
pro dump nepoužívat. Ověřit TLS, certifikát/hostname a přesný
název cílového projektu ještě před zadáním hesla. Samotné přidání
`sslmode=verify-full` do URL není důkaz, že jej CLI předalo kontejnerovému
`pg_dump`: lokální dry-run 2.118.0 takové předání neprokázal. Dokud se
neověří skutečná konfigurace klienta a odmítnutí chybného certifikátu/hostname
na izolovaném testu, vzdálený běh je BLOCKED. Nepoužívat reset hesla jako
diagnostický krok.

Storage je samostatná autorizace. Vygenerované Supabase S3 access keys mají plný
přístup ke všem bucketům a obcházejí RLS; nejsou read-only credentials.
Dokumentovanou kandidátní cestou je S3 session token s existující uživatelskou
JWT, která vynucuje RLS. Tato session sama o sobě nepřidává oprávnění: existující
policy musí dovolit pouze potřebné operace pro výpis a stažení všech objektů v
každém bucketu. Supabase rozlišuje policy pro výpis objektů a jejich čtení;
private bucket vyžaduje autorizované stažení. Veřejný bucket umožňuje veřejné
čtení objektů, ale výpis může být samostatně omezen. Ověřit přístup zvlášť pro
list i get/download. CLI `storage ls/cp` přes `--linked` je další kandidát, ale
jeho Management API přihlášení a oprávnění nejsou tímto runbookem ověřeny.
Pokud žádná již existující read-only cesta nepokrývá kompletní inventář a
stahování, Storage export je BLOCKED; neměnit policy, nepovolovat S3 ani
nevytvářet privilegovaný klíč v rámci této etapy. [S3 authentication](https://supabase.com/docs/guides/storage/s3/authentication) · [Storage access control](https://supabase.com/docs/guides/storage/security/access-control) · [Private and public buckets](https://supabase.com/docs/guides/storage/buckets/fundamentals)

Auth schéma a úplnost jeho dat vyžadují samostatné ověření: SQL Editor export `auth.users`
do CSV pomáhá inventarizaci, ale nezachovává všechny Auth tabulky/stav nutné k
obnově. Oficiální KB uvádí `pg_dump`/`psql` celého `auth` schématu jako jednu
možnost migrace, zároveň výslovně nemá univerzální skript. Před použitím musí
být na lokálním testovacím Supabase stacku zdokumentováno, které tabulky lze
exportovat a obnovit bez konfliktu s platformou, a musí být ověřen výsledný Auth
stav. V původní etapě byl doložen pouze schema-only test, nikoli úplnost
Auth dat ani jejich restore (viz „Historické lokální ověření z 23. 10. 2026“).
`--data-only` může exportovat hashe hesel, osobní údaje a session/refresh tokeny
z Auth tabulek. Celý `data.sql` proto považovat za citlivý od vytvoření;
neotevírat ho v chatu, CI artefaktech ani veřejných logách. Produkční
session/refresh tokeny se nesmí přenést do sandboxu bez samostatného
schváleného postupu. JWT signing secret a API keys se zde vůbec neexportují
a nesmí se kopírovat do runbooku ani manifestu. Změna nebo nepřenesení JWT secretu má dopad na platnost
existujících tokenů; v této etapě se secrets nijak neexportují. [Export users](https://supabase.com/docs/guides/auth/managing-user-data) · [Migrate Auth users](https://supabase.com/kb/troubleshooting/migrating-auth-users-between-projects)

## Plán DB exportu

Po schválení všech předpokladů vytvořit nový UTC adresář mimo repo, bez symlinků
do workspace. Použít stejnou verzi CLI pro všechny části; nejprve zkontrolovat
`supabase --version`, `supabase db dump --help` a TLS/hostname. V budoucím
schváleném běhu jsou očekávané příkazy (nyní je nespouštět):

```powershell
supabase db dump --db-url $dbUrl --role-only --file "$backupDir\roles.sql"
supabase db dump --db-url $dbUrl --file "$backupDir\schema.sql"
supabase db dump --db-url $dbUrl --use-copy --data-only `
  --exclude storage.buckets_vectors --exclude storage.vector_indexes `
  --file "$backupDir\data.sql"
```

Každý příkaz musí skončit s exit code 0 a neprázdným souborem. CLI dump je
logický export přes Postgres; neprovádí `db push`, reset, migraci ani SQL zápis.
Stále čte značný objem dat a může zatížit DB/spotřebovat přenos. Rozdělené
schéma, data a role jsou pořízené v různých časech; zaznamenat začátek/konec a
předem sjednat krátké okno bez změn, jinak nelze tvrdit společný atomický
snapshot.

Zacházení se systémovými oblastmi:

| Oblast                                               | Zacházení při záloze                                                                                                                                                                                                                                                                                                                           |
| ---------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Projektová schémata/tabulky, funkce, policy a granty | `schema.sql` + `data.sql`; obsah a povolení ověřit proti inventory.                                                                                                                                                                                                                                                                            |
| Cluster role                                         | `roles.sql`; hesla vlastních LOGIN rolí nejsou obnovena automaticky a musí se po obnově řešit samostatně.                                                                                                                                                                                                                                      |
| `supabase_migrations`                                | Pokud se má zachovat CLI historie, exportovat schema i data zvlášť podle oficiálního postupu; porovnat s verzovanými migracemi.                                                                                                                                                                                                                |
| `auth`                                               | Schématový dump ho vylučuje; datový dump CLI 2.118.0 Auth zahrnuje kromě `auth.schema_migrations`. Ověřit úplnost každé potřebné tabulky a kompatibilitu cíle. CSV `auth.users` není úplná záloha. Data včetně hashů hesel a tokenů chránit; spravované schéma ani produkční sessions neobnovovat naslepo. Obnovitelnost zůstává NOT VERIFIED. |
| `storage` SQL metadata                               | Schématový dump ho vylučuje; datový dump CLI 2.118.0 metadata zahrnuje kromě `storage.migrations` a explicitně vyloučených vector tabulek. Metadata číst jako read-only a inventarizovat odděleně. Neobnovovat interní tabulky služby ani řádky `storage.objects` přímo.                                                                       |
| Extension/platform/system schemas                    | Výchozí dump je vylučuje. Inventarizovat instalované extensions/verze, vlastní nastavení, publikace a platformové konfigurace; obnovovat je do kompatibilního sandboxu podle oficiálních postupů, ne kopírováním interních systémových tabulek.                                                                                                |
| Storage soubory                                      | DB dump je neobsahuje. Samostatně stáhnout každý objekt přes ověřenou read-only cestu.                                                                                                                                                                                                                                                         |

Pro vlastní změny v `auth`/`storage` použít migrační soubory nebo vhodný
read-only schema diff; Supabase dokumentace varuje, že managed objekty jsou
vyloučeny a některé uživatelské objekty vytvořené uvnitř těchto schémat diff
také nemusí zachytit. Migrace se nyní nespouští. [Custom auth/storage schema](https://supabase.com/docs/guides/platform/migrating-within-supabase/backup-restore#schema-changes-to-auth-and-storage)

## Storage export a úplnost

Před exportem zjistit přes metadata a UI počet bucketů, počet objektů a součet
velikostí; ověřit stránkování inventáře, private/public bucket status a file
metadata. CLI `supabase storage ls` a `cp` umí list/copy pro linked projekt;
pro S3-compatible endpoint jsou k dispozici i klienti jako rclone. Používat
jen `ls` a download/copy do lokální cesty; nikdy `mv`, `rm`, upload ani
bucket/config mutaci. Supabase uvádí, že Storage metadata jsou oddělená od
fyzických objektů, a S3 versioning není podporován. [Download objects](https://supabase.com/docs/guides/storage/management/download-objects)
· [S3 compatibility](https://supabase.com/docs/guides/storage/s3/compatibility)

Pro každý objekt uložit bucket, přesný object key, velikost, Content-Type,
cache/content metadata dostupná z API a SHA-256 stažených bytů. Zachovat přesné
cesty a rozlišit case. Počet objektů a součet bytů musí sedět s inventářem před
a po stahování. Shodné counts/bajty samy nevylučují přepsání objektu:
porovnat i dostupné verze/ETag a časy změn před a po stažení; ETag nenahrazuje
SHA-256. Při neověřitelné změně označit běh `INCOMPLETE`.
Object key nepoužívat přímo jako Windows cestu: odmítnout traversal, absolutní
cesty, reparse points a kolize NTFS (case, rezervované názvy, ADS). Ukládat
pod bezpečnými unikátními ID s přesným key v chráněném manifestu; nikdy
nepřepsat existující soubor. Jestli se inventář nebo DB metadata mění během běhu, celý běh
není konzistentní a musí být označen jako neúplný; mazání/obnovení verze není
možné přes S3 versioning.

Storage download spotřebovává egress. Předem porovnat velikost zálohy s aktuální
Free kvótou a skutečně zbývajícím egress v Dashboard; neřídit se historickým
číselným limitem. Započítat DB i Storage a případná opakování, stanovit
rozpočtový limit. Pokud by export mohl překročit zbývající kvótu, zastavit a
vyžádat rozhodnutí; žádná placená služba se tímto plánem nepovoluje.

## SHA-256, původ a manifest

V manifestu (bez tajných údajů) zaznamenat:

- náhodné ID zálohy, UTC start/end, stav `COMPLETE`/`INCOMPLETE`;
- stabilní projekt ref, očekávaný host/region, DB major version, CLI a PostgreSQL
  client verzi, typ endpointu (direct/session pooler; nikdy credentials);
- exportní soubory, bajty, SHA-256, exit code a řádky stderr po redakci;
- inventář exportovaných schémat/tabulek/rolí/extensions, counts před/po,
  seznam vědomě vyloučených oblastí a důvod;
- Storage bucket/object counts, total bytes, per-object hash a metadata;
- původ manifestu a ověřovatele; podpis manifestu pouze existujícím
  schváleným lokálním klíčem mimo zálohu/repo. SHA-256 zajišťuje kontrolu
  integrity po vytvoření, sama o sobě nedokazuje původ ani autorství.

Po každém exportu použít `Get-FileHash -Algorithm SHA256` nebo
`Get-ChildItem -File | Get-FileHash -Algorithm SHA256`; výsledek porovnat s
nezávisle vygenerovaným manifestem. Druhá kopie musí mít stejné hash hodnoty.
Zálohu držet mimo Git a mimo web root na existujícím šifrovaném disku; mít dvě
kopie na odlišných existujících úložištích. Nepředpokládat, že existuje
šifrování, off-site kopie nebo podpis, dokud se jejich stav neověří.

## Úplnost, konzistence a izolovaná obnova

Před exportem a po něm porovnat read-only inventáře (schémata, tabulky, řádky,
sequences, extensions, policies/grants, role, Auth a Storage počty). Pro SQL
soubor ověřit, že je neprázdný a syntakticky čitelný; data/count checks se
provádějí pouze na obnoveném sandboxu. U Storage ověřit počet objektů, celkové
bajty a SHA-256 každého staženého souboru. Jakýkoli nesoulad dává výsledek
`INCOMPLETE`, ne zálohu.

Restore ověřit pouze do nového izolovaného Supabase/Docker projektu s novými
project ID, porty, volumes a sítí, bez produkčních secrets a bez připojení
k produkčnímu API. Nezastavovat ani nepřepisovat existující kontejnery
`sparta-sosnova` nebo `sparta-sosnova-restore`. Obnovit DB do prázdného cíle v
jedné transakci s `ON_ERROR_STOP`; role/platform extensions, migrace a Auth
vyžadují samostatný postup. Restore Storage souborů se dělá jen do izolovaných
lokálních bucketů a přes Storage API; ne vkládáním řádků do `storage.objects`.

Porovnat schema signatures, řádky každé tabulky, klíčové constrainty, policies,
role/granty, auth user counts, bucket/object metadata a hash souborů. Výsledek
musí mít nulové nevysvětlené rozdíly. Uvést přesný source snapshot, target
identity, časy, CLI verze a testovací data. Úspěšná lokální rehearsal není
důkaz vzdálené obnovy.

## Historické lokální ověření z 23. 10. 2026

Pouze lokální izolovaná databáze `sparta-sosnova-restore` na `55422` byla
čtena. Heslo z lokálního testu nebylo součástí výstupu ani uloženo do repo.
CLI `2.118.0` vytvořila `roles.sql`, `schema.sql`, `data.sql` přes explicitní
`--db-url` a dočasné `PGPASSWORD` bez hesla v URL. Exporty byly zaznamenány v lokálním
`%TEMP%\t031-rb-local-cli-validation-env`; jejich tehdejší lokální testovací snapshot
byl:

| Soubor       |  Bajty | SHA-256                                                            |
| ------------ | -----: | ------------------------------------------------------------------ |
| `roles.sql`  |    370 | `168A95A9C745AF5ED4679751F90419AC9DC434240A213B03E32A06D5664C2308` |
| `schema.sql` | 110408 | `454AFC20BAA8B2871823B3F2FE5F9DF9328362E624E53743BCA66FE3B123C57F` |
| `data.sql`   |  41567 | `9A42BA95DF7EC14F81CFB04B86A08D96ABD1C854BE8CC3B9BCCC40E40F6A0BE5` |

Úspěch dokládá jen lokální CLI export. Navíc proběhl read-only schema-only test Auth na existujícím izolovaném DB kontejneru `supabase_db_sparta-sosnova-restore`:

```powershell
docker exec supabase_db_sparta-sosnova-restore pg_dump --schema-only --no-owner --no-acl --schema=auth --username=supabase_admin postgres
```

Příkaz skončil s exit code 0; zachycené schéma obsahovalo definice `auth.users` a `auth.sessions`. Výstup byl zpracován pouze v paměti a nebyl uložen do repozitáře ani logu. Tento test neexportoval Auth řádky, neověřil citlivé uživatelské údaje ani restore Auth. Tato etapa neprovedla restore; dřívější
PR #46 uvádí lokální DB compare, ale samotné exportní soubory/manifest zde
nebyly dostupné k nezávislé kontrole. Vzdálený původ, kompletní Auth export,
Storage export a vzdálený restore zůstávají **NOT VERIFIED**.

## Checklist před prvním vzdáleným read-only exportem

- [ ] Vlastník potvrdí přesný projekt ref/host a svůj aktuální přístup; žádný
      historický ref nepoužívat bez ověření v Dashboard.
- [ ] Vyřešit 403 na úrovni účtu/Management API, pokud bude pro zvolenou metodu
      potřeba; samostatně ověřit Postgres přihlašovací údaj a síťovou cestu.
- [ ] Schválit konkrétní nízko-zátěžové okno a očekávané maximální DB/egress
      bajty. Ověřit aktuální Free kvóty; nepovolit překročení/cost.
- [ ] Potvrdit, že CLI/pg_dump přes `--db-url` se připojí přímo k očekávané DB
      a používá TLS. Zde se zatím nic vzdáleně nezkoušelo.
- [ ] Vyřešit úplný Auth/users export a ověřit, co lze skutečně obnovit bez
      narušení platform-managed Auth. CSV `auth.users` nepovažovat za obnovitelnou
      zálohu; kandidátní `pg_dump` postup ověřit nejprve jen lokálně.
- [ ] Vybrat pro Storage fungující pouze-čtecí credential/RLS cestu; S3
      access keys s full access/RLS bypass nejsou pro tento read-only gate přijatelné.
      Ověřit list i download všech veřejných i privátních bucketů bez změny policies.
- [ ] Potvrdit kopírovací cíl, ACL, šifrování, volné místo a existenci druhé
      kopie; cíl není Git, chat, cloud sync ani veřejný bucket.
- [ ] Připravit nový izolovaný restore sandbox bez produkčních env/keys a
      předem zkontrolovat, že jeho ports/volumes/network nekolidují.
- [ ] Teprve po těchto bodech provést jednorázový vzdálený read-only export;
      nikdy nespouštět reset/push/migration/restore proti zdroji.

## Rozhodnutí

**BLOCKED** pro první vzdálenou zálohu a její restore. Historický 403 je oprávnění
Management API; Auth, Storage a izolovaný remote restore nemají dokončený
ověřený postup. Lokální CLI export prošel, ale žádný vzdálený dotaz ani export
v této etapě neproběhl. Revize #47 provedla jen lokální dry-run s fiktivním
`127.0.0.1:1` a bez hesla; nevytvořila nový DB export ani neprovedla restore.
Aktualizace větve po merge #46 nenahrazuje schválení vlastníkem ani důkaz
obnovitelnosti vzdálené zálohy. T029 zůstává **BLOCKED**.
