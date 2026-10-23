# T031 — lokální restore sandbox

**Dílčí read-only kontrola:** 23. 10. 2026; katalogy a RLS 24. 10. 2026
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
