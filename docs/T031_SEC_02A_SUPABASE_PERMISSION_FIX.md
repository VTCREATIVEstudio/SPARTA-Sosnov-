# T031-SEC-02A — příprava opravy Supabase ACL

**Stav:** validační balík se dokončuje na navazujícím HEAD PR #69; výsledný
stav, CI a nezávislé review budou zapsány po ověření přesného SHA. Produkční aplikace je samostatně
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

Nezávislé review T031-SEC-02B identifikovalo tři mezery: příliš široký cíl
`ON ALL TABLES`, chybějící PostgreSQL 17 `MAINTAIN` a kontrolu jen role
`authenticated`. Kandidát je řeší přes přesný allowlist 31 aplikačních
tabulek, kontrolu efektivních oprávnění pro `anon` i `authenticated` a
zařazení `MAINTAIN` do migrace, testů i katalogové matice. Migrace před
jakoukoli změnou ověří vlastníka všech 31 tabulek a po REVOKE ověří výsledná
efektivní práva; odlišný vlastník, PUBLIC/inherited grant nebo další grantor,
který ponechá oprávnění, způsobí rollback celé migrace. Izolovaný harness
navíc porovnává efektivní práva všech 31 tabulek pro tři API role a snapshot
všech public relací, aby potvrdil, že mimoallowlistové objekty zůstaly beze
změny.

Následné nezávislé review rozšířilo adversarial kontrolu o default ACL
udělená `PUBLIC` pro tabulky/sekvence a grants rodičovských rolí zděděných
`anon`/`authenticated`. Migrace je bez zvláštního dopadového rozhodnutí
neodvolává: po cílených REVOKE kontroluje globální i schema-specific katalog
pomocí `pg_has_role(..., 'USAGE')` a při zbylém efektivním default grantu
vyvolá chybu před commitem. Izolovaný harness ověřuje obě varianty pro
`public` i `private` a kontroluje rollback původní ACL.

Tabulka uvádí kontrakt repozitáře a známý produkční preflight; sloupec
`T/R/T/M před` odděluje skutečně doložené `TRUNCATE` od práv, jejichž efektivní
počty preflight neuváděl. Po opravě se všechna čtyři práva efektivně ověřují jako
odebraná. `service_role` je privilegovaná serverová identita a zůstává beze
změny.

| Tabulka | anon SELECT před/po | authenticated SELECT + DML před/po | T/R/T/M před → po | service_role |
|---|---|---|---|---|
| `media_assets` | sloupce / stejné | SELECT + CRUD / stejné | authenticated TRUNCATE doloženo; ostatní před práva UNKNOWN → žádná | beze změny |
| `seasons` | tabulkový / stejné | SELECT + CRUD / stejné | authenticated TRUNCATE doloženo; ostatní před práva UNKNOWN → žádná | beze změny |
| `teams` | tabulkový / stejné | SELECT + CRUD / stejné | authenticated TRUNCATE doloženo; ostatní před práva UNKNOWN → žádná | beze změny |
| `players` | tabulkový / stejné | SELECT + CRUD / stejné | authenticated TRUNCATE doloženo; ostatní před práva UNKNOWN → žádná | beze změny |
| `staff_members` | tabulkový / stejné | SELECT + CRUD / stejné | authenticated TRUNCATE doloženo; ostatní před práva UNKNOWN → žádná | beze změny |
| `competitions` | tabulkový / stejné | SELECT + CRUD / stejné | authenticated TRUNCATE doloženo; ostatní před práva UNKNOWN → žádná | beze změny |
| `opponents` | tabulkový / stejné | SELECT + CRUD / stejné | authenticated TRUNCATE doloženo; ostatní před práva UNKNOWN → žádná | beze změny |
| `venues` | tabulkový / stejné | SELECT + CRUD / stejné | authenticated TRUNCATE doloženo; ostatní před práva UNKNOWN → žádná | beze změny |
| `article_categories` | tabulkový / stejné | SELECT + CRUD / stejné | authenticated TRUNCATE doloženo; ostatní před práva UNKNOWN → žádná | beze změny |
| `partner_tiers` | tabulkový / stejné | SELECT + CRUD / stejné | authenticated TRUNCATE doloženo; ostatní před práva UNKNOWN → žádná | beze změny |
| `team_seasons` | tabulkový / stejné | SELECT + CRUD / stejné | authenticated TRUNCATE doloženo; ostatní před práva UNKNOWN → žádná | beze změny |
| `player_team_memberships` | tabulkový / stejné | SELECT + CRUD / stejné | authenticated TRUNCATE doloženo; ostatní před práva UNKNOWN → žádná | beze změny |
| `team_staff_memberships` | tabulkový / stejné | SELECT + CRUD / stejné | authenticated TRUNCATE doloženo; ostatní před práva UNKNOWN → žádná | beze změny |
| `competition_editions` | tabulkový / stejné | SELECT + CRUD / stejné | authenticated TRUNCATE doloženo; ostatní před práva UNKNOWN → žádná | beze změny |
| `competition_team_entries` | tabulkový / stejné | SELECT + CRUD / stejné | authenticated TRUNCATE doloženo; ostatní před práva UNKNOWN → žádná | beze změny |
| `matches` | tabulkový / stejné | SELECT + CRUD / stejné | authenticated TRUNCATE doloženo; ostatní před práva UNKNOWN → žádná | beze změny |
| `standing_entries` | tabulkový / stejné | SELECT + CRUD / stejné | authenticated TRUNCATE doloženo; ostatní před práva UNKNOWN → žádná | beze změny |
| `club_pages` | tabulkový / stejné | SELECT + CRUD / stejné | authenticated TRUNCATE doloženo; ostatní před práva UNKNOWN → žádná | beze změny |
| `articles` | sloupce / stejné | SELECT + CRUD / stejné | authenticated TRUNCATE doloženo; ostatní před práva UNKNOWN → žádná | beze změny |
| `galleries` | tabulkový / stejné | SELECT + CRUD / stejné | authenticated TRUNCATE doloženo; ostatní před práva UNKNOWN → žádná | beze změny |
| `gallery_media` | tabulkový / stejné | SELECT + CRUD / stejné | authenticated TRUNCATE doloženo; ostatní před práva UNKNOWN → žádná | beze změny |
| `partners` | tabulkový / stejné | SELECT + CRUD / stejné | authenticated TRUNCATE doloženo; ostatní před práva UNKNOWN → žádná | beze změny |
| `events` | tabulkový / stejné | SELECT + CRUD / stejné | authenticated TRUNCATE doloženo; ostatní před práva UNKNOWN → žádná | beze změny |
| `site_settings` | sloupce / stejné | SELECT + CRUD / stejné | authenticated TRUNCATE doloženo; ostatní před práva UNKNOWN → žádná | beze změny |
| `redirects` | tabulkový / stejné | SELECT + CRUD / stejné | authenticated TRUNCATE doloženo; ostatní před práva UNKNOWN → žádná | beze změny |
| `profiles` | žádný / stejné | SELECT + CRUD / stejné | authenticated TRUNCATE doloženo; ostatní před práva UNKNOWN → žádná | beze změny |
| `roles` | žádný / stejné | SELECT + CRUD / stejné | authenticated TRUNCATE doloženo; ostatní před práva UNKNOWN → žádná | beze změny |
| `capabilities` | žádný / stejné | SELECT + CRUD / stejné | authenticated TRUNCATE doloženo; ostatní před práva UNKNOWN → žádná | beze změny |
| `role_capabilities` | žádný / stejné | SELECT + CRUD / stejné | authenticated TRUNCATE doloženo; ostatní před práva UNKNOWN → žádná | beze změny |
| `user_roles` | žádný / stejné | SELECT + CRUD / stejné | authenticated TRUNCATE doloženo; ostatní před práva UNKNOWN → žádná | beze změny |
| `audit_log` | žádný / stejné | SELECT + CRUD grant / stejné; RLS zakazuje přímý zápis | authenticated TRUNCATE doloženo; ostatní před práva UNKNOWN → žádná | beze změny |

Pro každou tabulku znamená `CRUD` výhradně SQL grant. Nemění capability/RLS
rozhodnutí o řádcích ani neopravňuje ke změně role nebo capability.

Historický hosted preflight výslovně doložil `authenticated TRUNCATE` 31/31,
ale nezveřejnil přesný efektivní počet `REFERENCES`/`TRIGGER` pro produkční
tabulky; proto je tam hodnota **UNKNOWN**. Nezávislý nový Supabase syntetický
baseline vytvořený ze současných repo migrací ukázal před kandidátem všechny
čtyři granty 31/31 pro anon i authenticated a po migraci 0/31. Tato syntetická
čísla nejsou tvrzením o aktuálním produkčním katalogu.

## Sekvence, funkce a RLS

- Izolovaný baseline obsahuje jednu public sekvenci `audit_log_id_seq`:
  `anon` bez práv, `authenticated` a `service_role` mají efektivní
  `USAGE/SELECT/UPDATE`; kandidát ponechává přesně stejnou matici. Efektivní
  `authenticated UPDATE` na této existující sekvenci zůstává záměrně mimo
  tento minimální rozsah a vyžaduje samostatnou revizi. Nové postgres-owned
  sekvence nemají implicitní práva pro žádnou API roli.
- Nové `postgres` tabulky, sekvence a funkce ve všech schématech: bez
  implicitních grantů pro `anon` a `authenticated`. Globální defaults těchto
  rolí se čistí pro všechny tři typy objektů; schema-specific defaults se
  čistí ve všech existujících schématech, kde má `postgres` záznam v
  `pg_default_acl`. Kandidát zachovává defaults `service_role` a test ověřuje
  jejich efektivitu pro tabulky, sekvence i funkce v `public` i `private`.
  Skutečný hosted `service_role` default ACL zůstává neznámý až do schváleného
  read-only preflightu. Budoucí migrace musí udělit konkrétní oprávnění
  `anon`/`authenticated` vedle vytvoření objektu.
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
matice všech 31 tabulek, sekvencí a allowlistu funkcí. Spustí schema,
capability a SEC-02A pgTAP testy, read-only katalogový preflight
`supabase/audit/t031_sec_02b_catalog_preflight.sql` a šest fail-closed
varianty (jiný owner, inherited role, alternativní grantor, PUBLIC grant,
PUBLIC default ACL a default ACL zděděné přes rodičovskou roli). Adversarial
pre-candidate fixture leží v `supabase/audit/t031_sec_02a_adversarial_default_acl_seed.sql`, mimo
automaticky spouštěný strom databázových testů.
Skript ověřuje volné testovací porty a používá
výhradně `--local`/`--workdir`, bez `.env`, `supabase link`, produkčního
připojovacího řetězce nebo secrets. Vlastní network izoluje lokální kontejnery
od ostatních Docker projektů; produkční endpoint ani credential testu
neposkytuje. Po běhu zastaví a odstraní jen svůj nově vytvořený
syntetický projekt; nepoužívá ani nezastavuje jiné Docker volumes/projekty.

CI navíc běží na čerstvém GitHub runneru a ověřuje plnou databázovou sadu,
PostgREST public kontrakty, všechny existující capability testy, produkční
build a MVP B veřejné E2E trasy. To doplňuje syntetický ACL-focused lokální
běh; CI nikdy nepoužívá Supabase/Vercel produkční secrets.

Syntetická lokální kontrola neprokazuje hostovanou roli/inheritance paritu;
aktuální kontrolní SHA/run jsou uvedeny v PR #69. Read-only katalogový
preflight pro owner review je použitelný proti schválenému snapshotu; v tomto
úkolu se nespouští proti produkci.

## Rizika a otevřené podmínky

1. **Platformní `supabase_admin` default ACL zůstává.** Migrační SQL nesmí
   zasahovat do platformní role. Pokud produkční migrace/object provisioning
   používá jako owner `supabase_admin`, ochrana nových objektů není touto
   migrací úplná. DBA musí ověřit owner/grantor a Supabase role graph na
   schváleném read-only snapshotu; `service_role` může efektivní oprávnění
   dědit z platformní role.
2. **Defaults platí pouze pro objekty vytvořené `postgres`.** Globální
   výchozí ACL pro `postgres` se mění ve všech schématech a současné
   schema-specific záznamy `postgres` v `pg_default_acl` se čistí také.
   Změna `PUBLIC EXECUTE` zasáhne nové funkce ve všech schématech. Každá
   budoucí DB migrace i systémový updater musí nutné grants udělit explicitně.
   Defaults jiných creator rolí, včetně platformně spravovaného
   `supabase_admin`, zůstávají beze změny.
3. **PUBLIC nebo zděděné table/sequence defaults.** Pokud po cílených
   REVOKE zůstane pro `anon`/`authenticated` dostupný default grant přes
   `PUBLIC` nebo rodičovskou roli, migrace selže před commitem. DBA musí
   z read-only katalogového preflightu určit ownera, grantora a efekt membership
   cesty a teprve potom schválit přesně cílenou úpravu kandidáta. Migrační SQL
   takovou ACL bez dopadového posouzení neodvolává.
4. **Granty pro nově vytvořené objekty.** Nová tabulka/sekvence/funkce
   vytvořená jako `postgres` nebude dostupná `anon` ani `authenticated`, dokud
   její migrace výslovně neudělí práva; defaults `service_role` se zachovávají.
   Je to záměrný opt-in model a může odhalit opomenutý GRANT až při CI.
5. **Historický preflight není aktuální produkční stav.** V režimu tohoto
   úkolu se produkce nekontaktuje; katalogové závěry jsou datované 8. 11. 2026.
6. **Recovery gate zůstává samostatná.** Úspěch lokální/CI validace neopravňuje
   produkční SQL ani nepotvrzuje úplnou zálohu/obnovu DB/Auth/Storage.

## Produkční postup — pouze návrh, nespouštět v rámci T031-SEC-02A

1. Získat samostatný souhlas vlastníka pro přesný merge SHA a produkční okno.
2. Splnit T031 recovery gate: nová chráněná záloha a úspěšně ověřená úplná
   izolovaná obnova DB/Auth/Storage; uložit manifest/hash a akceptovaný report.
3. DBA ověří aktuální identitu projektu/verze, migraci, vlastníka objektů,
   `pg_auth_members`, `pg_default_acl`, efektivní `has_table_privilege`/
    `has_sequence_privilege`/`has_function_privilege` a záznamy migration owner
    pomocí read-only dotazů v `supabase/audit/t031_sec_02b_catalog_preflight.sql`.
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
2. Vrátit přímá `TRUNCATE, REFERENCES, TRIGGER, MAINTAIN` oprávnění na existujících
   tabulkách pouze konkrétním rolím/grantorům, které je měly před migrací.
3. Vrátit global i schema-specific default ACL pro `postgres` v každém
   dotčeném schématu a globální/schémové `PUBLIC EXECUTE` podle zachyceného
   stavu, ne odhadnutými plošnými granty.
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
- [PostgreSQL 17: REVOKE](https://www.postgresql.org/docs/17/sql-revoke.html)
  popisuje přímé grantory, členství rolí a efektivní oprávnění.
- [Supabase KB: nelze měnit default privileges `supabase_admin`](https://supabase.com/kb/troubleshooting/cant-change-the-default-privileges-of-supabase_admin-in-the-public-schema-448af9)
  potvrzuje, že tuto platformní ACL spravuje Supabase a projektová migrace ji
  nemá upravovat.

## Kontroly

| Kontrola | Výsledek |
|---|---|
| Výchozí `main` / PR baseline | **PASS** — `origin/main` = `46948211e3798db187108168afe75ca4256703b3`; PR #69 byl otevřený Draft na `77dc5fada3bc73cec4022e28c0739872d50e6e0f` |
| Izolovaný syntetický projekt | **PASS** — CLI `2.118.0`, projekt `t31s02a-0457123`, výhradně syntetická data a vlastní Docker network; po běhu ověřeno odstranění vlastního kontejneru, volume i networku |
| Před/po matice a rozsah | **PASS** — všech 31 tabulek × 3 API role; anon/authenticated nemají T/R/T/MAINTAIN po změně; authenticated CRUD, anon veřejná čtení, service_role defaults, existující sekvence/RPC a mimoallowlistový canary zůstaly zachovány |
| Default ACL a EXECUTE | **PASS** — globální i schema-specific grants pro `anon`/`authenticated` a PUBLIC EXECUTE ověřeny v `public`/`private`; PUBLIC table/sequence a zděděné role defaults způsobí fail-closed; 6 katalogových preflight dotazů projde |
| pgTAP / fail-closed varianty | **PASS** — 104/104 assertions napříč `000`, `010`, `080` ve fixture i CI-like čisté databázi; šest variant (jiný owner, table inheritance, alternate grantor, PUBLIC objekt, PUBLIC defaults a inherited defaults) vrátilo transakci a zachovalo ACL |
| Lint / typecheck / unit / build | **PASS** — eslint, `tsc`, 420 unit/component testů (6 skipped) a produkční build s `SITE_URL` syntetického loopbacku; bez veřejné Supabase konfigurace |
| Formátování | **PARTIAL** — změněné Markdown dokumenty PASS; PowerShell parser PASS; repo-wide `format:check` hlásí 236 souborů v již existujícím stromu a Prettier nepodporuje PowerShell/SQL |
| CI / verify `f0ce155` | **PASS** — run `42893928917` na přesném SHA `f0ce155c3c72e5942afad9b730c5a2b9443b0e63`; všechny formátovací, aplikační, Supabase DB/RLS, Storage/PostgREST a veřejné MVP B E2E kroky prošly. Předchozí `42889978004` na `8b06a6a` selhal kvůli fixture discovery a nepřítomnému alternate-owner role; obě příčiny jsou opravené. |
| Nezávislé review `f0ce155` | **PASS** — read-only review přesného SHA bez nových nálezů; potvrdilo fail-closed ACL, přesný REVOKE rozsah, zachování API/RLS/Auth/Storage/capabilities a zdokumentované owner/platformní limity. |
| Produkční SQL / Supabase, Storage, Vercel / merge | **neprovedeno** — výslovně zakázáno rozsahem; produkce zůstává **BLOCKED** |
