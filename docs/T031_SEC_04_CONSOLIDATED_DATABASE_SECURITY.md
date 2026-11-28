# T031-SEC-04 — konsolidované databázové zabezpečení

**Stav:** kandidát pro Draft PR, bez produkční aplikace.
**Základ:** `origin/main` `46948211e3798db187108168afe75ca4256703b3`.
**Migrační historie:** ověřená produkční historie i základní větev mají 12 migrací; kandidátní migrace PR #62 a #69 nejsou aplikované. Tento návrh proto přidává jedinou novou migraci (12 → 13) a nepřepisuje dosavadní historii.

## Rozsah

Kandidát sjednocuje schválený záměr PR #62 a #69 do scoped migrace s explicitním allowlistem 31 aplikačních tabulek, jejich vlastněných sekvencí a devíti aplikačních funkcí. Odstraní také historické přímé sloupcové ACL `PUBLIC`/`anon`/`authenticated` na těchto tabulkách a F4 sloupce obnoví pouze přesným allowlistem. Nezasahuje do jiných objektů v `public`, do existujících definic RLS, Auth, Storage ani dat.

| Role | Aplikační tabulky | Sekvence vlastněné aplikačními tabulkami |
|---|---|---|
| `anon` | `SELECT` na 22 schválených veřejných tabulkách a sloupcové `SELECT` podle F4 na `media_assets`, `articles` a `site_settings`; bez DML a ne-RLS práv | bez práv |
| `authenticated` | `SELECT` na všech 31 tabulkách; 28 `INSERT`, 30 `UPDATE`, 29 `DELETE` podle explicitních seznamů; bez `TRUNCATE`, `REFERENCES`, `TRIGGER`, `MAINTAIN` | bez práv |
| `service_role` | zachování všech osmi dosavadních tabulkových práv na 31 tabulkách | pouze `USAGE` a `SELECT`; bez `UPDATE` |

Přesná tabulková DML matice je v SQL allowlistech migrace a v pgTAP regresním testu. Z přímých sloupcových ACL nezůstane žádné právo pro `PUBLIC` ani `authenticated`; `anon` má jen přesnou F4 `SELECT` allowlistu. Výběr schválených veřejných řádků na 22 tabulkách dává tabulkový grant a F4 citlivé tabulky používají pouze uvedené sloupce. RLS/capability policies dál rozhodují o řádcích.

## Funkce a RPC

Migrační allowlist stanovuje efektivní `EXECUTE` takto:

| Funkce | `anon` | `authenticated` | `service_role` |
|---|---:|---:|---:|
| `public.get_public_matches(...)` | ano | ne | ano |
| `public.is_valid_slug(text)` | ne | ano | ano |
| `public.set_updated_at()` | ne | ne | ne |
| `public.prevent_audit_log_mutation()` | ne | ne | ne |
| `public.set_match_name_snapshots()` | ne | ne | ne |
| `private.has_capability(text)` | ne | ano | ne |
| `private.is_valid_public_content_link(text)` | ne | ano | ano |
| `private.is_valid_public_article_body(jsonb)` | ne | ano | ano |
| `private.handle_new_auth_user()` | ne | ne | ne |

`get_public_matches` zachovává výslovně požadované anonymní i serverové volání. Současně odstraňuje `PUBLIC` přístup a odmítá `authenticated`.

## Default ACL a bezpečnostní guardy

- Default ACL přímých grantů `service_role` se porovnávají před a po migraci a musejí zůstat shodné; `supabase_admin` a default ACL ostatních creator rolí se nemění.
- Pro budoucí objekty vytvořené jako `postgres` se odstraňují defaulty `anon`/`authenticated` a app-schema defaulty `public`/`private`.
- Globální default revokace `anon`/`authenticated` pro tabulky, sekvence a funkce a globální `PUBLIC EXECUTE` se vztahují na budoucí objekty `postgres` ve všech schématech. PostgreSQL nedovoluje schema-level `REVOKE` zrušit globální default. Existující platformní objekty se nemění; budoucí volatelné funkce musejí dostat explicitní grant. Default ACL ostatních creator rolí zůstávají beze změny.
- Migrace se provede jen jako `postgres`; skončí chybou při chybějící tabulce/funkci, neočekávaném vlastníkovi nebo grantorovi, grant option, zděděném členství API rolí, nesouladu očekávaných práv `service_role`, nebezpečné default ACL nebo vypnutém RLS. Pět historických rolových tabulek již v baseline RLS nevynucuje; migrace jejich režim nemění.
- Všechny ACL změny jsou v jedné transakci. Neshoda v pozdním postcondition guardu migraci vrátí zpět.
- Sekvenční allowlist je odvozen výhradně z identity/serial sekvencí vlastněných 31 aplikačními tabulkami.

## Ověření

`supabase/tests/database/080_t031_sec_04_consolidated_database_security.test.sql` kontroluje 31 × 3 roli, grant options, PUBLIC grants, přesnou F4 sloupcovou allowlistu, zapnuté RLS a existující policies, aplikační sekvence a přesnou EXECUTE matici včetně `get_public_matches`. Stávající databázové testy pokrývají capability a Auth trigger; CI workflow navíc spouští PostgREST veřejné kontrakty a Auth/Storage smoke.

`scripts/t031-sec-04-isolated-verify.ps1` vytváří jedinečný lokální Supabase projekt a Docker síť. Ověřuje čistý základ i kandidáta, úplnou matici před/po, nezměněné objekty mimo allowlist i přesnou shodu všech přímých `service_role` default ACL, adversariální granty, chybějící tabulku, owner/grantor, dědičnost, konflikt default ACL a pozdní rollback při vypnutém RLS. Produkční endpointy ani secrets nepoužívá.

CI snapshot T029 byl aktualizován na 12-migrační baseline a 13-migračního kandidáta. Přesné výsledky běhů jsou uvedeny v completion reportu PR.

## Omezení a provozní brána

Tento kandidát nic neaplikuje do produkce a nedokládá aktuální zálohu ani úplnou obnovu DB/Auth/Storage. Produkční migrace vyžaduje nový read-only ACL snapshot, identitu migration runneru, chráněnou zálohu, úplnou izolovanou obnovu, schválený rollback a samostatný souhlas vlastníka. Draft PR ani úspěšné CI nejsou schválením merge nebo migrace.
