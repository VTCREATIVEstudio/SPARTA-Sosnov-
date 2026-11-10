# T031-02 — read-only exporter v2

**Stav:** implementace **DONE**, sloučena v [PR #41](https://github.com/VTCREATIVEstudio/SPARTA-Sosnov-/pull/41). Živé připojení ani export nebyly součástí implementačního ověření.
**Základ:** `e22b2a757a2f1011b1c21ebbab17ddb6006caba5` (merge T031-01/T029 docs).
**Produkční cíl:** zakázán. **T029:** BLOCKED.

CLI `npm run content:export` exportuje výhradně 14 explicitních projekcí
odvozených ze strict Zod schémat. Připojení odmítne před `Client.connect()`,
pokud chybí privátní trust soubor, přesný cíl, neskončené owner approval
včetně samostatného `live_export_approved`, odpovídající databázová role,
identické `PGHOST`/`PGPORT`/`PGDATABASE` nebo předepsané TLS nastavení.
Lokální režim navíc přijímá pouze host `127.0.0.1` a databázový port `54322`,
které odpovídají lokálnímu Supabase stacku v `supabase/config.toml`; názvy hostů,
aliasy, jiné IP adresy a jiné porty odmítne. Preview vyžaduje přesnou identitu
schváleného cíle a `verify-full` TLS.
Trust soubor, credentials ani výstup nesmí ležet v repozitáři. Credentials jsou
jen v procesním prostředí a nikdy se nelogují.

Každá projekce se nejprve spočítá a poté načte pomocí explicitního JSON
výběru a keyset stránkování po nejvýše 500 řádcích. Počty i data čte jediný
PostgreSQL klient v `REPEATABLE READ READ ONLY` transakci. Účet musí mít
`BYPASSRLS`, nesmí být superuser, vlastník DB/schématu/tabulek ani člen další
role; nesmí mít žádná zápisová nebo DDL oprávnění. `row_security=off` zde
způsobí chybu při RLS filtrování, tabulky RLS nevypíná. Mismatch historie
migrací, počtů, limitu 10 000 řádků, schématu nebo vazeb ruší transakci.

Úspěšný běh vytvoří v novém privátním adresáři `snapshot-v2.json` a oddělený
`export-protocol-v2.json` s počty, hashi projekcí, fingerprintem DB historie
a lokálních migračních souborů (jeho přesný význam je uveden níže), identitou
neprivilegované role a explicitním `verified-by-exporter`.
Na Windows CLI odstraní zděděná ACL nového adresáře a ověří jediný explicitní
úplný přístup aktuálního uživatelského SID; soubory dědí stejnou ochranu.
Na POSIX ověřuje zákaz skupinového a veřejného přístupu. Každý JSON artefakt
má limit 10 MiB. Při selhání se odstraní již vytvořené soubory; neúplný export
se nevydává za platný.

`migration_fingerprint` svazuje dvě oddělené evidence: seznam `version`/`name`
vrácený databázovou historií `supabase_migrations.schema_migrations` a seznam
lokálních migračních souborů včetně jejich SHA-256. Exportér porovnává DB
historii s lokálními identifikátory `version`/`name`; databáze však SHA-256
obsahu migrací neukládá a tento postup neporovnává úplné databázové schéma
s SQL soubory. Fingerprint proto nedokládá shodu skutečného schématu s migracemi.
Exportér zvlášť ověřuje použité projekce, jejich Zod schémata, počty a aplikační
vazby. Kontrakt T031-01 ani jeho verze se tím nemění.

Snapshot se publikuje exkluzivně jako první. `export-protocol-v2.json` je
poslední potvrzovací artefakt; při selhání jeho publikace se nově zveřejněný
snapshot odstraní. Přerušení procesu před zveřejněním protokolu tak nezanechá
potvrzení úplného exportu.

Syntetický Vitest klient ověřuje 14 projekcí, více stránek při 1 001 řádcích,
jednotnou transakci, odmítnutí neznámého/produkčního cíle, nesoulad role,
nepřesné TLS, chybnou historii migrací a limit řádků. Žádné DB credentials
nebo skutečné klubové záznamy nebyly použity.

## Brány před prvním živým exportem

Tento PR nedodává ani nevytváří trust registry. Vlastník musí nezávisle potvrdit
přesný neprodukční projekt/host, databázové jméno, omezenou roli a platnost
approval; zvlášť musí schválit první živý export, retenci a ochranu souborů.
Poté následuje samostatný operátorský run s novým review. Do té doby se CLI
nespouští na žádném připojeném Supabase projektu.

Závislost `pg@8.23.1` a její typy jsou pouze `devDependencies`; jejich důvod je
zapsán v [DEPENDENCY_DECISIONS.md](DEPENDENCY_DECISIONS.md). Produkční runtime
se nemění. Běžný owner review, CI a merge approval PR jsou stále vyžadovány.
