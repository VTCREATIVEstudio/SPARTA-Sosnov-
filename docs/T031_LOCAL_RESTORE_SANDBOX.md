# T031 — lokální restore sandbox

**Dílčí read-only kontrola:** 23. 10. 2026; katalogy a RLS 24. 10. 2026
**Aktualizace T031-RR-01:** 24. 10. 2026
**Stav:** **PARTIAL LOCAL VERIFICATION** — izolace instancí a vybrané
tabulkové vlastnosti byly ověřeny. **Kompletní správnost obnovy NOT VERIFIED**;
vzdálená záloha a její restore **BLOCKED / NOT VERIFIED**.  
**Rozsah:** pouze lokální Docker/Supabase. Žádné vzdálené databázové operace,
produkční zápisy ani změny původního projektu.

## Výsledek

Lokální manifest v `supabase-backup-restore/local-restore-test-2026-10-23/`
uvádí export z lokálního projektu `sparta-sosnova` a obnovu do
`sparta-sosnova-restore`. Při tomto ověření nebyla obnova znovu spuštěna;
read-only dotazy porovnaly jen dále uvedené vlastnosti zdroje a cíle.
**Nejde o potvrzení věrnosti celého schématu, práv ani úplné restore.**

- Obě databáze běží na PostgreSQL 17.6; každá má 70 tabulek, z toho 31 v
  `public`; obě mají `auth.users=0`, `storage.objects=0` a
  `storage.buckets=2`.
- Podpis sloupců napříč 70 tabulkami je shodný.
- Počty řádků se shodují ve všech 70 tabulkách. Obsahové hashe se shodují v
  68 tabulkách; rozdíly jsou pouze v lokálních systémových evidencích
  `storage.migrations` a `supabase_functions.migrations`.
- PostgreSQL system identifiers jsou odlišné. Docker labels, sítě a databázové
  volumes mají samostatné identity `sparta-sosnova` a `sparta-sosnova-restore`.
- SQL dump nezahrnuje fyzické soubory objektů Storage; jejich backup/restore
  nebyl součástí této rehearsal. Manifest uvádí nulový počet
  `auth.users`/`storage.objects` na zdroji a dva buckety.

## Porty a konfigurace

Původní projekt zabírá API/Kong `54321`, databázi `54322`, Studio `54323`,
Inbucket UI `54324` a Analytics `54327`. Právě `54324` a `54327` kolidovaly
s výchozím rozsahem pro druhou lokální instanci. Původní databáze ani kontejnery
nebyly zastaveny ani změněny.

Sandbox má projekt ID `sparta-sosnova-restore` a v `supabase/config.toml`
samostatné porty API `55421`, DB `55422`, Studio `55423`, Inbucket UI/SMTP/POP3
`55424`/`55425`/`55426`. Analytics, API, Studio, Auth, Storage, Realtime,
Inbucket a Edge Runtime jsou v konfiguraci vypnuté. CLI `supabase start --help`
uvádí názvy služeb pro `--exclude`; spuštění s jejich vyloučením ponechalo
aktivní pouze databázi. `supabase status` potvrdilo DB port `55422`, bez API,
Studio, Mailpit a linku na vzdálený projekt. Ostatní nakonfigurované porty
nejsou obsazené sandboxem. CLI výstup s klíči není součástí této evidence.

## Exportní soubory

SHA-256 z lokálního exportního adresáře odpovídají hodnotám v jeho manifestu:

| Soubor | Bajty | SHA-256 |
| --- | ---: | --- |
| `schema.sql` | 109627 | `C30A6B3FE1AFBBC48E0CD42B6AD42337923B5B8A2435544210AF90D4377E164B` |
| `data.sql` | 41567 | `153EBD21C01006B41E3D14F1354140A6D4E35D2A762DD7B52824E11DBCF5392E` |
| `roles.sql` | 370 | `168A95A9C745AF5ED4679751F90419AC9DC434240A213B03E32A06D5664C2308` |

Manifest uvádí, že `schema.sql` a `data.sql` byly aplikovány do prázdného
sandboxu v jedné transakci; nekompatibilní `roles.sql` nebyl aplikován.
Hash kontroluje integritu souborů od pořízení manifestu, ale manifest není
digitálně podepsané potvrzení vzdáleného původu. Lokální manifest a dílčí
kontroly **neprokazují kompletní správnost lokální ani vzdálené obnovy**.

## Neověřené vlastnosti a další brány

- **T031-RV-01 / P2 — BLOCKED:** cílené read-only porovnání a sandboxový RLS
  probe jsou provedeny 24. 10. 2026, ale nalezené rozdíly dokazují, že aktuální
  restore není věrnou kopií zdroje a bezpečnostní parity nebylo dosaženo.

## T031-RV-01 — katalogy, oprávnění a RLS (24. 10. 2026)

Původní DB `sparta-sosnova` (`54322`) a restore DB
`sparta-sosnova-restore` (`55422`) byly připojeny read-only pro katalogové
porovnání. Docker inspect potvrdil odlišné project labels, sítě a named
volumes; restore síť obsahovala pouze kontejner DB. Aktivní byly dva DB
kontejnery, bez připojených restore API/Auth/Storage/Realtime služeb. Žádná
instance nebyla zastavena a zdrojová DB nebyla zapisována.

| Kontrola | Zdroj | Restore | Výsledek |
| --- | ---: | ---: | --- |
| RLS policies napříč aplikačními/platform schemas | 147 | 142 | 5 chybí v `storage.objects` |
| Netriviální triggery | 35 | 34 | chybí `auth.users.on_auth_user_created` |
| Indexy | 282 | 280 | 2 chybí spolu s migračními tabulkami |
| Constraints | 376 | 374 | 2 chybí spolu s migračními tabulkami |
| Sequences | 4 | 4 | počet shodný |
| Views | 3 | 3 | počet shodný |
| Extensions | 5 | 5 | názvy i verze shodné |

Restore navíc neobsahuje schema `supabase_migrations` a tabulky
`schema_migrations` a `seed_files` (včetně jejich dvou PK indexů a dvou PK
constraints). To odpovídá části rozdílů indexů/constraints a je důležitý rozdíl
pro další správu migrací. Schema-only `pg_dump` porovnání bez ownerů a ACL
nenašlo další definice rozdílných aplikačních funkcí; rozdíl v podmíněném
`cron.job_run_details` revoke je platformní DDL text. Tento výsledek nenahrazuje
ověření rolí a oprávnění níže.

Šest kontrolovaných rolí (`anon`, `authenticated`, `authenticator`, `postgres`,
`service_role`, `supabase_admin`) mělo shodné atributy. Počty vlastníků
PostgreSQL relací jsou `postgres`: 154 zdroj / 150 restore (rozdíl odpovídá
čtyřem chybějícím relacím migrací); vlastníci sedmi aplikačních rutin jsou
shodní. Schema owner count je 4 / 3 v důsledku chybějícího `supabase_migrations`.
GRANTy se však **neshodují**:

- Zdroj: `anon` má `SELECT` grant na 25 tabulek `public` a žádná tabulková
  DML oprávnění.
- Restore: `anon` má `SELECT` na 31 tabulkách `public` a `INSERT`, `UPDATE`,
  `DELETE`, `TRUNCATE` na všech 31. To je 124 nadbytečných zápisových grantů.
- Restore navíc uděluje `anon` `ALL` na `public.audit_log_id_seq` a
  `EXECUTE` na `public.set_match_name_snapshots()`; zdroj tato práva `anon`
  neuděluje. Restore uděluje `authenticated` také `EXECUTE` na tuto funkci a
  `public.get_public_matches()`; zdroj uděluje druhou funkci pouze
  `service_role`.
- V `storage` jsou zjištěny shodné počty tabulkových grantů (`anon`: 9 SELECT;
  `authenticated`: 12 DML grantů), ale restore postrádá pět policies včetně
  veřejného čtení `club-public` a policies pro správu médií. Storage API je
  v restore vypnuté, proto jeho endpoint chování nebylo testováno.

V restore sandboxu proběhl transakční RLS probe na `audit_log`: vytvořil se
syntetický marker s explicitním ID, role `anon` jej neviděla, `UPDATE` a
`DELETE` ovlivnily nula řádků a transakce skončila `ROLLBACK`. Následný dotaz
potvrdil marker count 0. Samostatný anon `INSERT` probe byl odmítnut hlášením
`new row violates row-level security policy` a nezanechal marker. Neúspěšný
první syntetický insert s neplatnou hodnotou spotřeboval netransakční sequence
hodnotu; `audit_log_id_seq` byla vrácena na původní pozorovanou hodnotu `3` a
ověřena. Úspěšný fixture používal explicitní ID. Tím se ověřilo konkrétní
chování RLS pro `audit_log`, nikoli všechny policies nebo Storage API.

**Rozhodnutí:** lokální obnova **BLOCKED / NOT VERIFIED**. Shodné řádkové hashe
a tabulkové podpisy nepřebíjejí chybějící objekty ani široké granty `anon`.
Žádná oprava, migrace ani nový restore nebyly provedeny; tento ticket pouze
diagnostikuje rozdíly a bezpečné RLS chování. P2 z PR #46 je proto evidenčně
vyhodnoceno, ale technicky neuzavřeno. Oprava/nová obnova vyžaduje samostatné
schválené pokračování na kopii sandboxu.

- Úplný export/záloha vzdáleného Supabase projektu a potvrzení jeho původu.
- Izolovaná obnova této vzdálené zálohy a integrity DB; přístup k ní nebyl
  v této práci použit. Historický manifest zmiňuje předchozí CLI `403`, který
  zde nebyl znovu ověřován.
- Samostatná záloha a obnova souborů Storage.
- T029 dále blokují schválený obsah a média, preview/hosting, finální bezpečnostní
  a release QA. Toto dílčí lokální ověření T029 neodblokuje.

Nebyl spuštěn `db reset`, `db push`, nový import ani nové restore. Nebyla
zastavena ani změněna původní lokální instance.

## T031-RR-01 — příčiny rozdílů a plán třetí obnovy (24. 10. 2026)

### Ověřená příčina a hranice důkazů

- Obě aktuální DB odpovídají PostgreSQL `17.6` (`server_version_num=170006`).
  Zdroj běží v image `supabase/postgres:17.6.1.166`, restore v
  `17.6.1.171`. Nainstalované Supabase CLI je `2.118.0`; `pg_dump 17.6` je
  dostupný uvnitř obou DB kontejnerů, na hostiteli příkaz `pg_dump` dostupný
  není. Rozdílný patch image je relevantní platformní proměnná, sám ale
  nevysvětluje chybějící projektové policies ani rozdílná ACL.
- Historický manifest popisuje tři soubory (`roles.sql`, `schema.sql`,
  `data.sql`), aplikaci `schema.sql` a `data.sql` do prázdného DB sandboxu
  v jedné transakci a vynechání `roles.sql` jako nekompatibilního. Samotný
  manifest ani tyto SQL soubory nebyly v dokumentované cestě ani v checkoutu
  dostupné k opětovnému ověření; jejich původní obsah, přesné CLI příkazy,
  pořadí výstupu a psql volby proto zůstávají **UNKNOWN**. Hash v historické
  dokumentaci ověřuje tehdejší zaznamenaný soubor, nikoli nynější dostupnost
  nebo jeho původ.
- Doložený příkaz `supabase db dump` v runbooku používá výchozí schema dump.
  Ověřená omezení tohoto postupu uvádějí, že výchozí schema dump nezahrnuje
  managed `auth` a `storage`; samostatná tabulka runbooku dále vyžaduje
  samostatný postup pro `supabase_migrations`, Auth data a Storage metadata.
  To vysvětluje, proč prostá aplikace těchto souborů nezaručuje přenos pěti
  `storage.objects` policies, triggeru `auth.users.on_auth_user_created` ani
  schema/tabulek `supabase_migrations`. Restore navíc běžel s
  `auth.enabled=false` a `storage.enabled=false` a bez těchto služeb; jejich
  databázové objekty proto nebyly znovu vytvořeny službovým bootstrapem.
- Aktuální výchozí ACL pro nové public tabulky a sekvence jsou v obou DB
  shodné a přidělují `anon` široká práva. Ve zdroji jsou konkrétní existující
  objekty následně omezené individuálními ACL; v restore tato omezení
  v efektivních právech chybí. Stejný mechanismus `PUBLIC EXECUTE` je nutné
  kontrolovat u funkcí. Protože původní dumpy ani příkaz obnovy nejsou k
  dispozici, nelze odlišit, zda chybějící `REVOKE` nebylo v exportu, nebo
  nebylo zachováno/aplikováno při restore. Jistý výsledek je nebezpečný
  efektivní stav restore: `anon` má `INSERT`, `UPDATE`, `DELETE`, `TRUNCATE`
  na všech 31 public tabulkách a `ALL` na `public.audit_log_id_seq`; dále má
  `EXECUTE` na `public.set_match_name_snapshots()`. Restore uděluje
  `authenticated` také `EXECUTE` na tuto funkci a `public.get_public_matches()`.
- Pět chybějících Storage policies je `storage_public_variants_read`,
  `storage_media_admin_read`, `storage_media_admin_insert`,
  `storage_media_admin_update` a `storage_media_admin_delete`. Existují na
  zdroji, v restore katalogu chybí. Storage endpoint nebyl zapnutý, proto
  jejich HTTP/API chování není ověřené.
- `supabase_migrations.schema_migrations` a `seed_files` chybí v restore;
  jejich dva indexy a dva constraints vysvětlují rozdíl katalogových počtů.
  Obsahové a řádkové shody z PR #46/#50 tím nejsou zpochybněny, ale nestačí
  k prokázání úplnosti.

**Klasifikace:** vynechaná managed/system schémata jsou doloženým nedostatkem
exportního rozsahu; vypnuté Auth/Storage služby jsou doloženým nedostatkem
konfigurace cíle pro obnovu těchto objektů. Nadbytečné ACL jsou potvrzenou
vadou výsledku, ale přesná fáze jejich vzniku (`dump` versus `restore`) zůstává
bez původních souborů **UNKNOWN**. Ani CLI verzi původního exportu nelze
nezávisle ověřit. Příčinu proto nelze uzavřít jako jedinou chybu exportu nebo
jedinou chybu restore.

### Návrh bezpečné opravy — třetí sandbox, pouze po schválení

1. Předem předložit vlastníkovi tento plán, přesnou cílovou složku, nové
   project ID, porty, Docker volumes/síť a seznam zamýšlených zápisů. Počkat
   na výslovné schválení vytvoření třetího sandboxu a obnovy.
2. Zachovat oba existující projekty beze změny. Nový sandbox musí mít novou
   identitu, oddělené porty/volumes/síť a nesmí používat `--project-id`
   existující instance, production env/credentials ani link na vzdálený projekt.
   Před startem pouze ověřit kolize portů a identity Docker prostředků.
3. Získat přesný původní export, manifest a příkazy. Pokud nejsou dostupné,
   neoznačovat pokus za reprodukci původní obnovy; nejdříve samostatně schválit
   read-only export výhradně z lokálního zdroje a pořídit kontrolní inventář
   před/po exportu.
4. Pinovat a zaznamenat stejnou Supabase CLI/PG klientskou verzi, image tags,
   konfiguraci služeb a příkazy. Oddělit projektová schémata, roles, Auth,
   Storage SQL metadata, `supabase_migrations` a soubory Storage do výslovných
   kategorií. Managed schémata neobnovovat slepým SQL kopírováním: nejprve
   určit podporovaný postup a kompatibilitu platformního cíle.
5. Před aplikací schema SQL vytvořit kontrolu ACL: vygenerovat efektivní
   `GRANT`/`REVOKE` kontrakt zdroje (včetně `PUBLIC`, tabulek, sekvencí,
   funkcí a default privileges) a ověřit, že dump skutečně obsahuje odpovídající
   revoke/regrant. Restore musí přestat, pokud ACL výstup není úplný nebo
   přináší `anon`/`PUBLIC` práva mimo zdrojový allowlist. Nepoužít široké
   dodatečné GRANTy jako opravu.
6. Obnovu provést jen v novém sandboxu s `ON_ERROR_STOP` a transakčním
   rollbackem tam, kde jej zvolený dump formát dovolí. Zapnout Auth/Storage
   pouze v izolované lokální konfiguraci, pokud acceptance vyžaduje test jejich
   triggerů/policies; bez veřejného bindu, produkčních klíčů a vzdálených URL.
   Fyzické Storage soubory řešit odděleným schváleným download/restore tokem
   přes Storage API, ne zápisem do `storage.objects`.
7. Provést acceptance srovnání níže. Jakýkoli nevysvětlený rozdíl, ACL navíc,
   chybějící služba, neznámý původ vstupu nebo zbytkový fixture znamená
   `BLOCKED`; zastavit a zachovat sandbox pro diagnostiku, nemazat jej.

### Acceptance testy pro schválený třetí sandbox

- **Identita a verze:** odlišné system identifier, project ID, kontejnery,
  volumes a síť; stejné deklarované CLI/PG major a podporované image tags;
  zdroj a druhý restore zůstávají dostupné.
- **Struktura:** porovnat schemas, relace, sloupce, typy, defaults, constraints,
  views, extensions a vlastníky; `supabase_migrations.schema_migrations` i
  `seed_files` musí odpovídat schválenému baseline/migračnímu postupu.
- **RLS a Storage:** přesná množina policies (název, tabulka, příkaz, role,
  `USING`, `WITH CHECK`) a RLS flags; přítomnost výše uvedených pěti Storage
  policies. Ověřit Storage API pouze proti lokálnímu sandboxu a fixtures.
- **GRANTy:** porovnat ACL i efektivní `has_*_privilege` pro
  `anon`/`authenticated`/`service_role`/`PUBLIC` na public tables, columns,
  sequences a routines; samostatně `TRUNCATE`, sekvenční `USAGE/SELECT/UPDATE`,
  routine `EXECUTE` a default ACL. Nulový nevysvětlený nadbytek je podmínka PASS.
- **Funkce a triggery:** porovnat definice/hash, ownera, security mode,
  `search_path` a execute ACL všech aplikačních routines; porovnat úplné trigger
  definice včetně `auth.users.on_auth_user_created`.
- **Indexy a migrace:** porovnat definice a validitu všech indexů, constraints,
  migration versions/checksums a seed evidence; každý rozdíl musí mít předem
  schválené vysvětlení.
- **Bezpečnostní chování:** bezprodukční fixture v transakci; jako `anon`
  ověřit pouze schválené veřejné SELECT, odmítnuté INSERT/UPDATE/DELETE a
  chybějící `TRUNCATE` privilege; ověřit hranice `authenticated` přes RLS.
  Transakci rollbacknout a následně potvrdit nulový fixture. Test Storage
  upload/delete jen lokálně po zapnutí služby a s unikátním testovacím bucketem;
  následné cleanup musí být výslovně v plánu, kontrolováno a ověřeno.
- **Data a objekty:** přesné počty/hashes tabulek podle schválené allowlist,
  Auth user inventory pouze pokud je její obnova schválená, bucket/object
  metadata a per-object SHA-256 souborů. Tajných Auth údajů se report nesmí
  dotknout.

### Stop point a stav

Třetí sandbox nebyl vytvořen a žádný restore ani databázový zápis nebyl
proveden. K jeho vytvoření a zápisové obnově je nutné samostatné výslovné
schválení vlastníka nad výše uvedeným plánem. T031-RR-01 zůstává
**BLOCKED — plán připraven, acceptance zatím nespouštěno**; T029 zůstává
**BLOCKED**.
