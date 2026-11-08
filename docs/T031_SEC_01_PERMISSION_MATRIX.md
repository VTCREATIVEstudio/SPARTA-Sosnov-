# T031-SEC-01 — aplikační oprávňovací matice Supabase

**Návrh pro review, nikoli produkční změna.** Baseline: PR #61 merge `c6e691e102f19e2e1a9295d7a3d43356a74d0a16`, jeho `CI / verify` run `42517691258` prošel. Matice vychází z migrací repozitáře a read-only katalogového preflightu z 8. 11. 2026. Výsledek této větve je pouze kód a CI izolované databáze; neprokazuje produkční aplikaci opravy ani obnovu.

## Tabulky `public`

`SELECT` u `authenticated` znamená grant podmíněný RLS. DML u něj znamená pouze oprávnění na úrovni SQL; řádkové operace dále omezují existující capability policies. `service_role` je serverová privilegovaná role, která obchází RLS; nikdy nesmí být vystavena klientovi.

| Tabulka | anon | authenticated | service_role | RLS / záměr |
|---|---|---|---|---|
| `media_assets` | SELECT – sloupce F4 | SELECT + CRUD | ALL | Veřejné aktivní varianty; administrace vyžaduje `media.manage`. |
| `seasons` | SELECT | SELECT + CRUD | ALL | Veřejně aktivní; zápis `sports.manage`. |
| `teams` | SELECT | SELECT + CRUD | ALL | Veřejně aktivní; zápis `sports.manage`. |
| `players` | SELECT | SELECT + CRUD | ALL | Veřejně publikovaní; zápis `sports.manage`. |
| `staff_members` | SELECT | SELECT + CRUD | ALL | Veřejně publikovaní; zápis `sports.manage`. |
| `competitions` | SELECT | SELECT + CRUD | ALL | Veřejně aktivní; zápis `sports.manage`. |
| `opponents` | SELECT | SELECT + CRUD | ALL | Veřejně aktivní; zápis `sports.manage`. |
| `venues` | SELECT | SELECT + CRUD | ALL | Veřejně aktivní; zápis `sports.manage`. |
| `article_categories` | SELECT | SELECT + CRUD | ALL | Aktivní kategorie; zápis dle `content.manage`. |
| `partner_tiers` | SELECT | SELECT + CRUD | ALL | Aktivní úrovně; zápis `partners.manage`. |
| `team_seasons` | SELECT | SELECT + CRUD | ALL | Aktivní týmové sezony; zápis `sports.manage`. |
| `player_team_memberships` | SELECT | SELECT + CRUD | ALL | Aktivní členství zveřejněných hráčů; zápis `sports.manage`. |
| `team_staff_memberships` | SELECT | SELECT + CRUD | ALL | Aktivní členství zveřejněného staffu; zápis `sports.manage`. |
| `competition_editions` | SELECT | SELECT + CRUD | ALL | Aktivní ročníky; zápis `sports.manage`. |
| `competition_team_entries` | SELECT | SELECT + CRUD | ALL | Jen aktivní ročníky; zápis `sports.manage`. |
| `matches` | SELECT | SELECT + CRUD | ALL | Jen `is_public`; zápis `sports.manage`; veřejný RPC má samostatný kontrakt. |
| `standing_entries` | SELECT | SELECT + CRUD | ALL | Jen `is_public`; zápis `sports.manage`. |
| `club_pages` | SELECT | SELECT + CRUD | ALL | Publikovaný obsah; zápis `content.manage`. |
| `articles` | SELECT – sloupce F4 | SELECT + CRUD | ALL | Publikovaný obsah; zápis `content.manage`. |
| `galleries` | SELECT | SELECT + CRUD | ALL | Publikovaný obsah; zápis `content.manage`. |
| `gallery_media` | SELECT | SELECT + CRUD | ALL | Jen média publikované galerie; zápis `content.manage`. |
| `partners` | SELECT | SELECT + CRUD | ALL | Aktivní partneři; zápis `partners.manage`. |
| `events` | SELECT | SELECT + CRUD | ALL | Publikované události; zápis `events.manage`. |
| `site_settings` | SELECT – sloupce F4 | SELECT + UPDATE | ALL | Veřejné nastavení; změna `settings.manage`. |
| `redirects` | SELECT | SELECT + CRUD | ALL | Aktivní přesměrování; zápis `redirects.manage`. |
| `profiles` | — | SELECT + UPDATE + DELETE | ALL | Vlastní čtení; úpravu/smazání řídí `users.manage`; vznik přes Auth trigger. |
| `roles` | — | SELECT + CRUD | ALL | Čtení autentizovaní; zápis `users.manage`. |
| `capabilities` | — | SELECT + CRUD | ALL | Čtení autentizovaní; zápis `users.manage`. |
| `role_capabilities` | — | SELECT + CRUD | ALL | Čtení autentizovaní; zápis `users.manage`. |
| `user_roles` | — | SELECT + CRUD | ALL | Vlastní role nebo `users.manage`; zápis `users.manage`. |
| `audit_log` | — | SELECT | ALL | Čtení `audit.read`; zápis pouze vnitřním auditním mechanismem. |

### Společná omezení tabulek

- `anon`: žádné INSERT/UPDATE/DELETE/TRUNCATE/REFERENCES/TRIGGER/MAINTAIN; jeho současný veřejný SELECT allowlist a tři F4 sloupcové allowlisty se nemění.
- `authenticated`: žádné TRUNCATE/REFERENCES/TRIGGER/MAINTAIN. SQL DML matrix je přesně 28 INSERT, 30 UPDATE a 29 DELETE tabulek; výjimky jsou `profiles`, `site_settings`, `audit_log` dle tabulky výše.
- `service_role`: zachovat současné ALL na 31 tabulkách, protože serverové použití potřebuje privilegovanou cestu. Role není klientská identita a vyžaduje samostatnou kontrolu úniku secrets.
- Sekvence: `anon` a `authenticated` bez oprávnění; `service_role` zachová USAGE/SELECT pro generování ID, bez UPDATE.

## Funkce a RPC

| Funkce | anon | authenticated | service_role | Účel a bezpečnostní podmínka |
|---|---|---|---|---|
| `public.get_public_matches(text, match_status, uuid, uuid, timestamptz, timestamptz, text, integer, integer)` | EXECUTE | — | — | Veřejné čtecí RPC; `SECURITY DEFINER`, prázdný `search_path`, kvalifikované objekty, omezené parametry/JSON allowlist. Vyžaduje nezávislé security review a přijetí vlastníkem (G-03 zůstává otevřený). |
| `public.is_valid_slug(text)` | — | EXECUTE | EXECUTE | Check-constraint helper; zachovat volání při povolených DML zápisech. |
| `public.set_updated_at()` | — | — | — | Trigger-only; přímé RPC není potřeba. |
| `public.prevent_audit_log_mutation()` | — | — | — | Trigger-only; přímé RPC není potřeba. |
| `public.set_match_name_snapshots()` | — | — | — | Trigger-only; přímé RPC není potřeba. |
| `private.has_capability(text)` | — | EXECUTE | — | RLS helper; private schema má USAGE pouze pro authenticated. SECURITY DEFINER a kvalifikace objektů podle stávající migrace. |
| `private.is_valid_public_content_link(text)` | — | EXECUTE | EXECUTE | Check-constraint helper zachovaný pro DML. Private schema není exponováno Data API. |
| `private.is_valid_public_article_body(jsonb)` | — | EXECUTE | EXECUTE | Check-constraint helper zachovaný pro DML. Private schema není exponováno Data API. |
| `private.handle_new_auth_user()` | — | — | — | Auth trigger, přímé EXECUTE aplikační role není potřeba. |
| `public.rls_auto_enable()` | dle platformního hardeningu | dle platformního hardeningu | beze změny | Platformní helper se touto migrací nemění. Existující hardening zakazuje anon/auth/public, pokud objekt existuje. |

Veřejný `get_public_matches` se záměrně neuděluje `service_role`: repozitářské volání probíhá přes veřejný match data-access a RPC kontrakt náleží anonymnímu rozhraní. Stávající migrační ACL již authenticated zakazovalo; tato oprava navíc explicitně odstraní případné `PUBLIC`/service execute.

## Výchozí ACL

| Vlastník nového objektu | Veřejné tabulky | Veřejné sekvence | Funkce |
|---|---|---|---|
| `postgres` – návrh | Bez implicitních práv pro anon/authenticated/service_role | Bez implicitních práv pro anon/authenticated/service_role | Bez implicitního EXECUTE pro anon/authenticated/service_role ani PUBLIC. Volatelnost musí migrace udělit výslovně. |
| `supabase_admin` – systémové | Nezměněno / BLOCKED mimo oprávnění aplikace | Nezměněno / BLOCKED | Nezměněno / BLOCKED. Platformní superuser a spravované objekty nelze bezpečně řešit aplikační migrací. |

Odvolání default `EXECUTE` pro `PUBLIC` na úrovni role `postgres` je globální, protože PostgreSQL neumí schema-level `REVOKE` přebít globální výchozí ACL. Týká se budoucích funkcí vytvořených rolí `postgres` napříč schématy. Změna nemění existující funkce. Každá nová funkce v budoucí migraci musí výslovně zdokumentovat a udělit potřebné EXECUTE; CI test ověřuje nové `public` objekty. Dopad na budoucí systémové migrace vytvořené jako `postgres` je provozní riziko, které musí před produkční aplikací posoudit DBA; `supabase_admin` zůstává mimo tuto změnu.

## Přesný navržený rozdíl oproti baseline

1. Odebrat `authenticated` a `anon` efektivní `TRUNCATE`, `REFERENCES`, `TRIGGER`, `MAINTAIN` na všech 31 tabulkách. Předchozí katalog ukazoval `authenticated` všechna tato práva na 31/31; `anon` neměl DML, ale tato práva nebyla akceptována.
2. Nahradit široké DML pro `authenticated`: `profiles` bez INSERT, `site_settings` bez INSERT/DELETE, `audit_log` bez veškerého DML. Ostatní tabulky si ponechají CRUD pod RLS.
3. Odebrat app-role oprávnění k sekvencím; odebrat pouze UPDATE `service_role`.
4. Nastavit užší default ACL pro budoucí objekty vytvořené `postgres`; neměnit `supabase_admin`.
5. Funkční ACL explicitně vymezit pro public RPC, constraint/trigger helpery a private helpers. Stávající veřejné sloupcové SELECT a Storage tabulky/policies se nemění.

## Závislosti a stav gapů

- Testy jsou syntetické pgTAP v CI izolované databázi; **nejsou důkazem aplikace do produkce ani úplné obnovy**.
- G-01 zůstává BLOCKED; bez ověřené kompletní zálohy/obnovy se produkční databáze nesmí měnit.
- G-02 zůstává BLOCKED do nezávislé review této matice, úspěšné plné kontrolované obnovy a parity zdroje/cíle. Úprava postgres-owned ACL neřeší nedotčené `supabase_admin` defaults.
- G-03 zůstává PARTIAL do nezávislé security review a zaznamenaného přijetí přesného SQL kontraktu a SHA vlastníkem.
- Před produkčním použitím: ověřit aktuální cílový katalog a migraci, potvrdit dopad globálního default EXECUTE s DBA, ověřit úplnost recovery gate, získat samostatné schválení vlastníka a připravit rollback.
