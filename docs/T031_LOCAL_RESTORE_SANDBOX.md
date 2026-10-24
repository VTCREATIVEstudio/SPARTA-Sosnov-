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

#### Izolace a umístění

Tento návrh je pro nový Supabase lokální projekt `sparta-sosnova-rr01`.
Předběžná kontrola Dockeru 24. 10. 2026 nezjistila používání portů 56421–56428
ani kolizi uvedených jmen. Nová projektová složka zatím neexistuje.

| Účel | Přesná identita / cesta | Rozsah |
| --- | --- | --- |
| Supabase pracovní projekt | `C:\Users\vacla\Desktop\webovky\Pripraveno_pro_web_2026-10-23\supabase-backup-restore\restore-sandbox-rr01\` | Nová složka; povoleny jen `supabase\config.toml` a CLI-generated `supabase\.temp\*`; konfigurace nastaví `project_id = "sparta-sosnova-rr01"`. |
| Zdrojové exporty a citlivé artefakty | `E:\VÁCLAV-záloha_osobní+fotbal+studio\zálohaPC\FOTBAL\Sparta Sosnová\T031-RR-01\source\` | Povolené soubory: `source.roles.sql`, `source.schema.sql`, `source.data.sql`, `source.migration-history-schema.sql`, `source.migration-history-data.sql`, `source.inventory.json`, `source.acl.json`, `source.manifest.json`, `source.SHA256SUMS`. Nadřazená složka existuje; šifrování, ACL a stav synchronizace tohoto umístění nejsou ověřené. Pokud před exportem nelze potvrdit lokální nesynchronizované úložiště a přístup jen vlastníka, export se nespustí. |
| Výstupy sandboxu | `E:\VÁCLAV-záloha_osobní+fotbal+studio\zálohaPC\FOTBAL\Sparta Sosnová\T031-RR-01\target\` | Povolené soubory: `target.default-privileges.json`, `target.catalog-before.json`, `target.catalog-after.json`, `target.acceptance.json`, `target.log.redacted.txt`, `target.SHA256SUMS`. Bez hesel, URL s credentials, Auth tokenů nebo plného SQL data dumpu v logu. Stejná ACL/šifrovací brána jako `source`. |
| Docker síť | `supabase_network_sparta-sosnova-rr01` | Oddělená nová síť; žádný kontejner se nepřipojuje do sítí `sparta-sosnova` ani `sparta-sosnova-restore`. |
| DB volume | `supabase_db_sparta-sosnova-rr01` | Jediný trvalý databázový volume pro tento sandbox. |
| Storage volume | `supabase_storage_sparta-sosnova-rr01` | Pouze pokud bude po schválení zapnut lokální Storage API test; žádné objekty ze zdroje se nyní nepřenášejí. |
| Kontejnery | `supabase_db_sparta-sosnova-rr01`; volitelně `supabase_auth_sparta-sosnova-rr01`, `supabase_storage_sparta-sosnova-rr01`, `supabase_rest_sparta-sosnova-rr01`, `supabase_kong_sparta-sosnova-rr01` | DB vždy; další uvedené pouze pro schválené loopback Auth/Storage API acceptance. Studio, Inbucket, Analytics, Realtime a Edge Runtime vypnuté. |
| Project ID / image | `sparta-sosnova-rr01`; CLI `2.118.0`, DB image `public.ecr.aws/supabase/postgres:17.6.1.166` | Verze odpovídají ověřenému zdroji, ne staršímu vadnému restore. Před restore se skutečné image/tagy ověří přes `docker inspect`; odchylka zastaví postup. |

Přidělené porty v `supabase/config.toml`:

| Služba | Port | Plán |
| --- | ---: | --- |
| API/Kong | 56421 | Pouze při lokálním Auth/Storage acceptance; jinak vypnuto. |
| PostgreSQL | 56422 | DB cíle. |
| Studio | 56423 | Vypnuto. |
| Inbucket UI | 56424 | Vypnuto. |
| Inbucket SMTP | 56425 | Vypnuto. |
| Inbucket POP3 | 56426 | Vypnuto. |
| Analytics | 56427 | Vypnuto. |
| Realtime | 56428 | Vypnuto. |

Zdroj zůstane na `54322`, vadný restore na `55422`; jejich kontejnery,
volumes, sítě i konfigurace se nezastavují ani neupravují. Při startu nového
projektu zkontrolovat `docker inspect` port bindingy před jakýmkoli restore.
Přijatelné jsou jen `127.0.0.1` bindingy pro povolené API/DB porty. Pokud
Supabase CLI/Docker publikuje port na `0.0.0.0` nebo `::` a nelze to předem
omezit, **nepokračovat ke restore**; vyžádat si nové rozhodnutí o bezpečném
lokálním přístupu. Žádná veřejná ani LAN dostupnost není součástí schválení.

#### Předrestore kontrola default privileges — povinná brána

Aktuální [Supabase CLI `db dump` dokumentace](https://supabase.com/docs/reference/cli/supabase-db-dump)
výslovně upozorňuje, že obnovené tabulky dědí všechna default privileges
cílové DB. Před dumpem se ze zdroje na `127.0.0.1:54322` read-only získá
efektivní ACL pro `PUBLIC`, `anon`, `authenticated` a `service_role` a
`pg_default_acl` po rolích/schématech. V novém cíli se nejprve zjistí
`session_user`, `current_user`, role, vlastníci, globální i per-schema
`pg_default_acl` a skutečná role, pod kterou restore vytváří objekty.

Ještě před aplikací `schema.sql` se pouze v novém schváleném cíli provede
následující preflight pro každou ověřenou roli vytvářející objekty. Placeholder
`<restore_ddl_role>` se nahradí konkrétní rolí ověřenou z cíle; příkazy se
nespouštějí vůči zdroji ani portu `55422`:

```sql
ALTER DEFAULT PRIVILEGES FOR ROLE <restore_ddl_role>
  IN SCHEMA public REVOKE ALL ON TABLES FROM PUBLIC, anon, authenticated;
ALTER DEFAULT PRIVILEGES FOR ROLE <restore_ddl_role>
  IN SCHEMA public REVOKE ALL ON SEQUENCES FROM PUBLIC, anon, authenticated;
ALTER DEFAULT PRIVILEGES FOR ROLE <restore_ddl_role>
  REVOKE EXECUTE ON FUNCTIONS FROM PUBLIC;
ALTER DEFAULT PRIVILEGES FOR ROLE <restore_ddl_role>
  IN SCHEMA public REVOKE EXECUTE ON FUNCTIONS FROM anon, authenticated;
```

První příkaz odpovídá Supabase doporučení; sekvence a funkce jsou zahrnuté,
protože právě tam byly také zjištěny nadbytečné granty. Před pokračováním se
znovu načtou default ACL a efektivní oprávnění. Po obnově se porovná skutečné
ACL každého objektu se zdrojovým allowlistem; explicitní zdrojové granty se
smějí obnovit jen tehdy, když jsou doložené. Neznámý owner, neúspěšné revoke,
grant pro `PUBLIC`/`anon` navíc nebo `TRUNCATE` mimo schválený kontrakt znamená
stop před importem dat. Default ACL cíle zůstanou záměrně omezenější než
zdrojové široké defaulty; rozhodující pro PASS jsou bezpečný target default a
shoda efektivních oprávnění obnovených objektů se zdrojovým allowlistem.

#### Povolené zápisy po samostatném schválení

Současná práce nezapisuje žádnou databázi. Následující uzavřený seznam je
návrhem budoucího oprávnění; žádná jiná cesta ani cíl nejsou povoleny:

1. **Repo/GitHub:** pouze aktualizace tohoto dokumentačního DRAFT PR #51 a
   jeho CI. Bez merge.
2. **Zdroj `54322`:** žádné DB zápisy. Povolené jen read-only katalogové
   dotazy a lokální logické exporty do uvedené `source\` složky, po ověření
   její ochrany. Žádné přihlášení na vzdálený host.
3. **Nový sandbox:** vytvořit pouze uvedenou pracovní složku/config, síť,
   kontejnery a nové `rr01` volumes. SQL zápisy jsou omezené na aplikaci
   schválených `roles.sql` pouze po explicitní role-diff kontrole; poté
   předrestore `ALTER DEFAULT PRIVILEGES` v novém cíli; následně `schema.sql`,
   `data.sql`, oddělené schema/data historie `supabase_migrations` a přesně
   vybrané projektové Auth/Storage trigger/policy definice dohledané v
   verzovaných migracích.
   Před každým SQL souborem platí `ON_ERROR_STOP`; žádný příkaz nemíří na jiné
   host/port než nový target `127.0.0.1:56422`.
4. **Testovací data:** pouze jednoznačně označené syntetické fixtures v novém
   cíli, explicitní ID, transaction rollback a následný read-only důkaz nulového
   zbytku. Pokud schválený Storage API test vyžádá objekt, povolen je právě
   jeden syntetický PNG pod `club-public/T031-RR-01/<run-id>.png`; upload i
   následné smazání pouze přes lokální API na `127.0.0.1:56421`, poté ověřit
   nulový počet objektu i souboru. Bez API loopback bindingu se tento test
   neprovede.
5. **Artefakty:** pouze vytvoření výše uvedených souborů v `source\` a
   `target\`; šifrování/ACL musí být ověřené před prvním zápisem. SQL dumps,
   credentialy a plná Auth data se nepřidávají do repozitáře, PR ani CI.

Výslovně zakázané jsou jakékoli zápisy na `54322` a `55422`, vzdálené DB/API,
produkční credentials, `db reset`, `db push`, SQL migrace na existujících
instancích, změna Windows firewallu, jiné Docker volumes/sítě, změna rolí mimo
kontrolovaný cílový `roles.sql`, import Storage řádků přímo do
`storage.objects`, mazání kontejnerů/volumes, merge a deployment.

#### Postup po schválení

1. Ověřit ochranu obou artefaktových složek a nulový obsah cílových
   `source\`/`target\`; znovu ověřit porty, Docker jména a žádné lokální
   připojení na vzdálený projekt. Zachovat existující manifest a SQL artefakty.
2. Získat přesné původní dumpy/manifest, pokud se najdou. Pokud ne, výslovně
   označit pokus jako nový lokální reprodukční export, ne jako bit-for-bit
   opakování původního postupu. Zaznamenat CLI/PG/image verze, příkazy a
   před/po inventáře; exportovat jen lokální zdroj read-only.
3. Vytvořit `sparta-sosnova-rr01` s novou sítí a volumes, bez linku na remote.
   Zkontrolovat loopback bindingy, image tags a skutečný prázdný target; jinak
   stop bez restore.
4. Porovnat role a `pg_default_acl` se zdrojem. Aplikovat `roles.sql` pouze
   pokud diff dokládá nutnou roli a target-only změnu; neprovádět neověřené
   změny systémových rolí. Potom znovu ověřit skutečnou creator role.
5. Spustit a uložit ACL default-privileges preflight výše **před** aplikací
   schema SQL. Jeho hodnoty včetně creator role a výsledného `pg_default_acl`
   vložit do manifestu bez credentials. Obnovu provést s `ON_ERROR_STOP`;
   schema nejdříve, data a migration history jen po úspěšném schema/ACL gate.
   Použít cílovou transakci podle doporučeného Supabase CLI postupu, pokud to
   konkrétní SQL soubory dovolí; jinak zastavit a zdokumentovat konflikt.
6. Aplikovat pouze ověřené projektové změny v `auth`/`storage` z verzovaných
   migrací (`20260831160000_foundation_and_identity.sql` a
   `20260831163000_rls_and_storage.sql`), ne kopírováním celých managed
   schémat. Supabase dokumentace upozorňuje, že managed `auth`/`storage`
   vyžadují separátní postup; migrace history se obnovuje explicitním
   `--schema supabase_migrations`. Žádné vzdálené `db diff --linked`.
7. Provést acceptance srovnání níže. Jakýkoli nevysvětlený rozdíl, ACL navíc,
   nepovolený bind, neověřená artefaktová ochrana, neznámý původ vstupu nebo
   zbytkový fixture znamená `BLOCKED`; zachovat sandbox pro diagnostiku,
   nemazat jej.

Referenční postupy: [Supabase `db dump` a default privileges](https://supabase.com/docs/reference/cli/supabase-db-dump)
a [Backup/Restore CLI — migration history a změny `auth`/`storage`](https://supabase.com/docs/guides/platform/migrating-within-supabase/backup-restore).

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
  routine `EXECUTE` a global/per-schema default ACL před i po restore. Ověřit,
  že výchozí revoke proběhl pod každou skutečnou creator role. Nulový
  nevysvětlený nadbytek je podmínka PASS.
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

Vlastník schválil přesně vymezený lokální sandboxový pokus v komentáři PR #51
pro HEAD `74eb08e795bb420ce19a1e3b989036c69891a161`. Toto schválení
nepřebíjí bezpečnostní brány uvedené výše. Při následném preflightu 24. 10.
2026 kontrola `manage-bde -status E:` skončila chybou „An attempt to access a
required resource was denied“; šifrování E: proto zůstává **UNKNOWN**. ACL
existující nadřazené složky `E:\VÁCLAV-záloha_osobní+fotbal+studio\zálohaPC\FOTBAL\Sparta
Sosnová` dědí `Modify` pro `NT AUTHORITY\Authenticated Users` a `ReadAndExecute`
pro `BUILTIN\Users`, což nesplňuje požadavek na přístup omezený na vlastníka.
Synchronizaci umístění se nepodařilo nezávisle potvrdit jako vypnutou; cílová
podsložka `T031-RR-01` dosud neexistuje. Přestože svazek hlásil NTFS, Healthy a
přibližně 666 GB volného místa, kapacita neodstraňuje selhání ochrany úložiště.

Podle stop podmínek se práce zastavila **před exportem, vytvořením sandboxu,
restore i databázovým přístupem**. Žádný artefakt na E: nebyl vytvořen; do DB
na `54322` ani `55422` nebyl proveden žádný příkaz. Nové projektové Docker
resource names `sparta-sosnova-rr01` nebyly vytvořeny. Původní databáze i
vadný restore zůstaly beze změny. Další krok vyžaduje opravu/ověření ACL,
ověřitelný důkaz šifrování a nesynchronizovaného umístění a následnou novou
kapacitní kontrolu. Toto není rozšíření schváleného DB scope.

T031-RR-01 zůstává **BLOCKED — schválení existuje, ale bezpečnostní preflight
artefaktového úložiště neprošel; acceptance nespouštěno**; T029 zůstává
**BLOCKED**.
