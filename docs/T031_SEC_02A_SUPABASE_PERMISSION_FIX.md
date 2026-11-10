# T031-SEC-02A — příprava opravy Supabase ACL

**Stav:** `READY FOR OWNER REVIEW` po lokálním syntetickém ověření a úspěšném
CI `42873769078` na přesném HEAD `a391e08bdbb0ad9b62fdd0465a1a8652a4fda901`.
Produkční aplikace je samostatně
`BLOCKED` do splnění recovery a schvalovacích bran.
**Základ:** `origin/main` `46948211e3798db187108168afe75ca4256703b3`.
**Implementační větev:** `codex/t031-sec-02a`.
**Rozsah:** databázová oprávnění PostgreSQL; žádný produkční SQL příkaz,
Supabase/Vercel nastavení, Storage policy ani Auth policy se nemění.

## Zjištění a zdroje ACL

- Repo migrace `20260831163000_rls_and_storage.sql` uděluje roli
  `authenticated` `SELECT, INSERT, UPDATE, DELETE` na všech 31 aplikačních
  tabulkách. Tato běžná CRUD práva ponecháváme; řádky dále filtrují současné
  capability policies a RLS.
- Stejná migrace uděluje `anon` pouze tabulkový `SELECT` na 25 veřejných
  tabulkách, včetně tří, které T029 omezuje na sloupcové granty. Výsledný
  kontrakt je 22 tabulkových grantů plus sloupcové granty pro `media_assets`,
  `articles` a `site_settings`; zachováváme ho.
- T031-RB/RV-02 katalogový preflight z 8. 11. 2026 zaznamenal efektivní
  `authenticated TRUNCATE` na 31/31 tabulkách. Preflight přiřadil explicitní
  DML k repozitářské migraci, ale původ `TRUNCATE` a výchozích ACL k platformním
  grantům. Ve `pg_default_acl` byly široké granty pro `anon` a `authenticated`
  pod rolemi `postgres` i `supabase_admin`; historický výpis neprokazuje
  `REFERENCES`/`TRIGGER` jako efektivní právo na každé existující tabulce.
  Kandidát je proto na všech 31 tabulkách bezpečně odvolává, aniž by tvrdil
  konkrétní neověřené předchozí počty těchto dvou práv.
- `supabase_admin` je platformně spravovaná role. Její výchozí ACL ani členství
  migrace nemění. Kandidát koriguje nové objekty vytvářené `postgres`; objekty,
  které by v budoucnu vytvořilo `supabase_admin`, mohou nadále dostat platformní
  granty. Přesný produkční migration owner a aktuální grantor musí DBA ověřit
  před jakoukoli budoucí produkční aplikací.

## Matice 31 tabulek před/po

Tabulka uvádí kontrakt repozitáře a známý produkční preflight; sloupec
`T/R/T před` odděluje skutečně doložené `TRUNCATE` od práv, jejichž efektivní
počty preflight neuváděl. Po opravě se všechna tři práva efektivně ověřují jako
odebraná. `service_role` je privilegovaná serverová identita a zůstává beze
změny.

| Tabulka | anon SELECT před/po | authenticated SELECT + DML před/po | T/R/T před → po | service_role |
|---|---|---|---|---|
| `media_assets` | sloupce / stejné | SELECT + CRUD / stejné | TRUNCATE doloženo; REFERENCES/TRIGGER UNKNOWN → žádné | beze změny |
| `seasons` | tabulkový / stejné | SELECT + CRUD / stejné | TRUNCATE doloženo; REFERENCES/TRIGGER UNKNOWN → žádné | beze změny |
| `teams` | tabulkový / stejné | SELECT + CRUD / stejné | TRUNCATE doloženo; REFERENCES/TRIGGER UNKNOWN → žádné | beze změny |
| `players` | tabulkový / stejné | SELECT + CRUD / stejné | TRUNCATE doloženo; REFERENCES/TRIGGER UNKNOWN → žádné | beze změny |
| `staff_members` | tabulkový / stejné | SELECT + CRUD / stejné | TRUNCATE doloženo; REFERENCES/TRIGGER UNKNOWN → žádné | beze změny |
| `competitions` | tabulkový / stejné | SELECT + CRUD / stejné | TRUNCATE doloženo; REFERENCES/TRIGGER UNKNOWN → žádné | beze změny |
| `opponents` | tabulkový / stejné | SELECT + CRUD / stejné | TRUNCATE doloženo; REFERENCES/TRIGGER UNKNOWN → žádné | beze změny |
| `venues` | tabulkový / stejné | SELECT + CRUD / stejné | TRUNCATE doloženo; REFERENCES/TRIGGER UNKNOWN → žádné | beze změny |
| `article_categories` | tabulkový / stejné | SELECT + CRUD / stejné | TRUNCATE doloženo; REFERENCES/TRIGGER UNKNOWN → žádné | beze změny |
| `partner_tiers` | tabulkový / stejné | SELECT + CRUD / stejné | TRUNCATE doloženo; REFERENCES/TRIGGER UNKNOWN → žádné | beze změny |
| `team_seasons` | tabulkový / stejné | SELECT + CRUD / stejné | TRUNCATE doloženo; REFERENCES/TRIGGER UNKNOWN → žádné | beze změny |
| `player_team_memberships` | tabulkový / stejné | SELECT + CRUD / stejné | TRUNCATE doloženo; REFERENCES/TRIGGER UNKNOWN → žádné | beze změny |
| `team_staff_memberships` | tabulkový / stejné | SELECT + CRUD / stejné | TRUNCATE doloženo; REFERENCES/TRIGGER UNKNOWN → žádné | beze změny |
| `competition_editions` | tabulkový / stejné | SELECT + CRUD / stejné | TRUNCATE doloženo; REFERENCES/TRIGGER UNKNOWN → žádné | beze změny |
| `competition_team_entries` | tabulkový / stejné | SELECT + CRUD / stejné | TRUNCATE doloženo; REFERENCES/TRIGGER UNKNOWN → žádné | beze změny |
| `matches` | tabulkový / stejné | SELECT + CRUD / stejné | TRUNCATE doloženo; REFERENCES/TRIGGER UNKNOWN → žádné | beze změny |
| `standing_entries` | tabulkový / stejné | SELECT + CRUD / stejné | TRUNCATE doloženo; REFERENCES/TRIGGER UNKNOWN → žádné | beze změny |
| `club_pages` | tabulkový / stejné | SELECT + CRUD / stejné | TRUNCATE doloženo; REFERENCES/TRIGGER UNKNOWN → žádné | beze změny |
| `articles` | sloupce / stejné | SELECT + CRUD / stejné | TRUNCATE doloženo; REFERENCES/TRIGGER UNKNOWN → žádné | beze změny |
| `galleries` | tabulkový / stejné | SELECT + CRUD / stejné | TRUNCATE doloženo; REFERENCES/TRIGGER UNKNOWN → žádné | beze změny |
| `gallery_media` | tabulkový / stejné | SELECT + CRUD / stejné | TRUNCATE doloženo; REFERENCES/TRIGGER UNKNOWN → žádné | beze změny |
| `partners` | tabulkový / stejné | SELECT + CRUD / stejné | TRUNCATE doloženo; REFERENCES/TRIGGER UNKNOWN → žádné | beze změny |
| `events` | tabulkový / stejné | SELECT + CRUD / stejné | TRUNCATE doloženo; REFERENCES/TRIGGER UNKNOWN → žádné | beze změny |
| `site_settings` | sloupce / stejné | SELECT + CRUD / stejné | TRUNCATE doloženo; REFERENCES/TRIGGER UNKNOWN → žádné | beze změny |
| `redirects` | tabulkový / stejné | SELECT + CRUD / stejné | TRUNCATE doloženo; REFERENCES/TRIGGER UNKNOWN → žádné | beze změny |
| `profiles` | žádný / stejné | SELECT + CRUD / stejné | TRUNCATE doloženo; REFERENCES/TRIGGER UNKNOWN → žádné | beze změny |
| `roles` | žádný / stejné | SELECT + CRUD / stejné | TRUNCATE doloženo; REFERENCES/TRIGGER UNKNOWN → žádné | beze změny |
| `capabilities` | žádný / stejné | SELECT + CRUD / stejné | TRUNCATE doloženo; REFERENCES/TRIGGER UNKNOWN → žádné | beze změny |
| `role_capabilities` | žádný / stejné | SELECT + CRUD / stejné | TRUNCATE doloženo; REFERENCES/TRIGGER UNKNOWN → žádné | beze změny |
| `user_roles` | žádný / stejné | SELECT + CRUD / stejné | TRUNCATE doloženo; REFERENCES/TRIGGER UNKNOWN → žádné | beze změny |
| `audit_log` | žádný / stejné | SELECT + CRUD grant / stejné; RLS zakazuje přímý zápis | TRUNCATE doloženo; REFERENCES/TRIGGER UNKNOWN → žádné | beze změny |

Pro každou tabulku znamená `CRUD` výhradně SQL grant. Nemění capability/RLS
rozhodnutí o řádcích ani neopravňuje ke změně role nebo capability.

Historický hosted preflight výslovně doložil `authenticated TRUNCATE` 31/31,
ale nezveřejnil přesný efektivní počet `REFERENCES`/`TRIGGER` pro produkční
tabulky; proto je tam hodnota **UNKNOWN**. Nezávislý nový Supabase syntetický
baseline vytvořený ze současných repo migrací ukázal před kandidátem všechny
tři granty 31/31 a po migraci 0/31. Tato syntetická čísla nejsou tvrzením o
aktuálním produkčním katalogu.

## Sekvence, funkce a RLS

- Izolovaný baseline obsahuje jednu public sekvenci `audit_log_id_seq`:
  `anon` bez práv, `authenticated` a `service_role` mají efektivní
  `USAGE/SELECT/UPDATE`; kandidát ponechává přesně stejnou matici. Efektivní
  `authenticated UPDATE` na této existující sekvenci zůstává záměrně mimo
  tento minimální rozsah a vyžaduje samostatnou revizi. Nové postgres-owned
  sekvence nemají implicitní práva pro žádnou API roli.
- Nové `postgres` public tabulky, sekvence a funkce: bez implicitních grantů
  pro `anon`, `authenticated` a `service_role`; budoucí migrace musí udělit
  konkrétní oprávnění vedle vytvoření objektu.
- Nové funkce vytvořené jako `postgres`: globálně bez implicitního `EXECUTE`
  pro `PUBLIC`. PostgreSQL neumí zrušit globální výchozí PUBLIC grant pouze
  změnou pro `public`; proto tato část ovlivní funkce `postgres` ve všech
  schématech, nejen v `public`.
- Existující funkční ACL se nemění. Izolovaný efektivní EXECUTE snapshot
  (včetně členství rolí) ověřuje přesný allowlist před/po. `get_public_matches`
  je volatelné pro `anon`, nevolatelné pro `authenticated` a v syntetické
  Supabase hierarchii efektivně také pro `service_role`; tato zděděná serverová
  možnost zůstává beze změny. Plná databázová sada ověřuje RPC JSON kontrakt a
  administrátorské capability toky.
- Efektivní EXECUTE matice v izolovaném Supabase baseline (kandidát ji
  nezměnil):

  | Funkce | anon | authenticated | service_role |
  |---|---:|---:|---:|
  | `public.get_public_matches(...)` | ano | ne | ano |
  | `public.is_valid_slug(text)` | ano | ano | ano |
  | `public.prevent_audit_log_mutation()` | ano | ano | ano |
  | `private.handle_new_auth_user()` | ne | ne | ne |
  | `private.has_capability(text)` | ne | ano | ne |
  | `private.is_valid_public_article_body(jsonb)` | ne | ano | ano |
  | `private.is_valid_public_content_link(text)` | ne | ano | ano |
  | `public.set_match_name_snapshots()` | ne | ne | ano |
  | `public.set_updated_at()` | ano | ano | ano |

  Trigger-only funkce v této tabulce nejsou tímto ticketem zpřísněny; jejich
  zbytečně široká efektivní EXECUTE práva jsou samostatný follow-up k revizi,
  nikoli regresní změna tohoto kandidáta.
- Migrace neobsahuje žádný příkaz pro RLS, policies, Auth, Storage nebo data.
  Test ověřuje aktivní RLS 31/31 a přítomnost reprezentativních policies.

## Izolované ověření a opakovatelnost

`scripts/t031-sec-02a-isolated-verify.ps1` sestaví pod `%TEMP%` jednorázový
Supabase projekt s jedinečným `project_id`, vlastní Docker network a novými
Docker resources. Použije
jen postgres container; migrační data seeduje jako jedinou syntetickou
kategorii a vynechá klubový roster. Před kandidátem i po něm uloží CSV efektivní
matice všech 31 tabulek, public sekvencí a allowlistu funkcí. Spustí schema,
capability a SEC-02A pgTAP testy. Skript ověřuje volné testovací porty a používá
výhradně `--local`/`--workdir`, bez `.env`, `supabase link`, produkčního
připojovacího řetězce nebo secrets. Vlastní network izoluje lokální kontejnery
od ostatních Docker projektů; produkční endpoint ani credential testu
neposkytuje. Po běhu zastaví a odstraní jen svůj nově vytvořený
syntetický projekt; nepoužívá ani nezastavuje jiné Docker volumes/projekty.

CI navíc běží na čerstvém GitHub runneru a ověřuje plnou databázovou sadu,
PostgREST public kontrakty, všechny existující capability testy, produkční
build a MVP B veřejné E2E trasy. To doplňuje syntetický ACL-focused lokální
běh; CI nikdy nepoužívá Supabase/Vercel produkční secrets.

Výsledek přesného běhu je v této sekci doplněn před vytvořením Draft PR.
Syntetická lokální kontrola neprokazuje hostovanou roli/inheritance paritu.

## Rizika a otevřené podmínky

1. **Platformní `supabase_admin` default ACL zůstává.** Migrační SQL nesmí
   zasahovat do platformní role. Pokud produkční migrace/object provisioning
   používá jako owner `supabase_admin`, ochrana nových objektů není touto
   migrací úplná. DBA musí ověřit owner/grantor a Supabase role graph na
   schváleném read-only snapshotu; `service_role` může efektivní oprávnění
   dědit z platformní role.
2. **Globální výchozí EXECUTE.** Změna pro `postgres` zasáhne nové funkce ve
   všech schématech. Každá budoucí DB migrace i systémový updater musí udělit
   nutný EXECUTE explicitně. Výchozí chování budoucí platformní migrace musí
   před nasazením posoudit DBA.
3. **Granty pro nově vytvořené objekty.** Nová public tabulka/sekvence/funkce
   nebude dostupná Data API rolím, dokud její migrace výslovně neudělí práva.
   Je to záměrný opt-in model a může odhalit opomenutý GRANT až při CI.
4. **Historický preflight není aktuální produkční stav.** V režimu tohoto
   úkolu se produkce nekontaktuje; katalogové závěry jsou datované 8. 11. 2026.
5. **Recovery gate zůstává samostatná.** Úspěch lokální/CI validace neopravňuje
   produkční SQL ani nepotvrzuje úplnou zálohu/obnovu DB/Auth/Storage.

## Produkční postup — pouze návrh, nespouštět v rámci T031-SEC-02A

1. Získat samostatný souhlas vlastníka pro přesný merge SHA a produkční okno.
2. Splnit T031 recovery gate: nová chráněná záloha a úspěšně ověřená úplná
   izolovaná obnova DB/Auth/Storage; uložit manifest/hash a akceptovaný report.
3. DBA ověří aktuální identitu projektu/verze, migraci, vlastníka objektů,
   `pg_auth_members`, `pg_default_acl`, efektivní `has_table_privilege`/
   `has_sequence_privilege`/`has_function_privilege` a záznamy migration owner.
   Zvlášť rozhodne, zda `postgres` nebo `supabase_admin` vytváří app objekty.
4. Zachytit read-only představový snapshot direct i effective ACL všech
   31 tabulek, sekvencí, API funkcí a default ACL pro dotčené ownery; připravit
   přesný rollback SQL z tohoto snapshotu. Bez úplného snapshotu neaplikovat.
5. Zkontrolovat přesný PR SHA, nezávislý SQL/security review a
   `CI / verify = PASS`. Ověřit způsob a čas aplikace migrace; merge samo o sobě
   není souhlas k deployi.
6. V samostatně schváleném produkčním okně spustit migraci jednou jako
   `postgres`, bez ručního přepisu SQL. Poté zopakovat catalog matrix,
   `get_public_matches` anon/blocked authenticated smoke, public read a
   capability-based admin INSERT/UPDATE/DELETE smoke. Bez zápisů do Storage.
7. Při jakémkoli nečekaném grant/owner/RLS/API rozdílu zastavit další změny,
   zachovat důkazy a provést níže popsaný rollback podle přesného snapshotu.

V T031-SEC-02A se tento postup nespouští.

## Návratový postup — přes cílový snapshot, nespouštět nyní

1. Použít jen rollback SQL předem vygenerované z kroku 4 výše a schválené
   vlastníkem/DBA. Nevracet celý soubor historických grantů ani nespouštět
   `GRANT ALL` bez porovnání s výchozím snapshotem.
2. Vrátit přímá `TRUNCATE, REFERENCES, TRIGGER` oprávnění na existujících
   tabulkách pouze konkrétním rolím/grantorům, které je měly před migrací.
3. Vrátit default ACL pro `postgres` v `public` a globální `PUBLIC EXECUTE`
   podle zachyceného stavu, ne odhadnutými plošnými granty.
4. Znovu ověřit matici práv, RPC, RLS/capability testy a nové objekty. Pokud
   přesné ACL obnovit nelze, rollback neprovádět naslepo; eskalovat DBA.

## Aktuální doporučení a dokumentace

- [Supabase: Securing your API](https://supabase.com/docs/guides/api/securing-your-api)
  rozlišuje grants od RLS, doporučuje explicitní opt-in granty a vysvětluje
  globální `PUBLIC EXECUTE` i Supabase-managed `supabase_admin` defaults.
- [Supabase changelog: tabulky nejsou nově automaticky vystaveny](https://supabase.com/changelog/45329-breaking-change-tables-not-exposed-to-data-and-graphql-api-automatically)
  popisuje změnu pro nové projekty; nesanuje již existující projekty ani jejich
  legacy ACL.
- [PostgreSQL 17: ALTER DEFAULT PRIVILEGES](https://www.postgresql.org/docs/17/sql-alterdefaultprivileges.html)
  stanovuje owner-specific tvorbu default ACL a to, že schema-level revoke
  nemůže odstranit globální grant.

## Kontroly

| Kontrola | Výsledek |
|---|---|
| Přesný základ a nová větev | ověřeno: `46948211e3798db187108168afe75ca4256703b3` |
| Izolovaný syntetický projekt | **PASS** — CLI `2.118.0`, Docker `29.9.2`, projekt `t31s02a-0854503`, vlastní Docker network, synthetic-only fixture; po běhu ověřeno zastavení/odstranění vlastního kontejneru, volume a networku |
| Před/po matice tabulek | **PASS** — 31 tabulek × 3 role; před authenticated T/R/T 31/31, po 0/31; výpis kontroluje, že ostatní efektivní ACL tabulek zůstaly identické |
| Sekvence a execute | **PASS** — existující sekvence a 9 aplikačních funkcí stejné před/po; veřejný RPC anon allowed/authenticated denied; nové table/sequence/function ACL bez implicitního přístupu API rolí |
| pgTAP T031-SEC-02A | **PASS** — 94/94 v 3 syntetických souborech (`000`, `010`, `080`), včetně capability/RLS testů |
| Veřejný MVP B E2E / úplné databázové CI | **PASS** — GitHub Actions `42873769078`, přesný HEAD `a391e08bdbb0ad9b62fdd0465a1a8652a4fda901`; verify 10m35s, včetně PostgREST, DB/RLS a veřejných MVP B Playwright tras |
| Produkční zápis / Vercel / merge | **neprovedeno a zakázáno rozsahem** |
