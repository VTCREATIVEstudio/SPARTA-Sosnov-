# T031 — lokální restore sandbox

**Dílčí read-only kontrola:** 23. 10. 2026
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

- **P2 otevřeno:** read-only porovnání definic a oprávnění zdroje/cíle
  pro RLS policies a flags, funkce, triggery, indexy, constraints, sekvence,
  views, extensions, vlastníky a GRANTy; system/migration odchylky
  vyhodnotit zvlášť.
- **P2 otevřeno:** bezpečně ověřit RLS, čtení a zápisy pouze v izolovaném
  restore sandboxu; žádné zápisy do původní lokální ani vzdálené DB.
  Bez těchto důkazů nelze vyhlásit kompletní lokální restore PASS.
- Úplný export/záloha vzdáleného Supabase projektu a potvrzení jeho původu.
- Izolovaná obnova této vzdálené zálohy a integrity DB; přístup k ní nebyl
  v této práci použit. Historický manifest zmiňuje předchozí CLI `403`, který
  zde nebyl znovu ověřován.
- Samostatná záloha a obnova souborů Storage.
- T029 dále blokují schválený obsah a média, preview/hosting, finální bezpečnostní
  a release QA. Toto dílčí lokální ověření T029 neodblokuje.

Nebyl spuštěn `db reset`, `db push`, nový import ani nové restore. Nebyla
zastavena ani změněna původní lokální instance.
