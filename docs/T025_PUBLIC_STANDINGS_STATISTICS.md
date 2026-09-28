# T025 — Veřejná tabulka a statistiky

## Stav a výchozí bod

- Ticket: T025 / F4-G, **IN PROGRESS**.
- Základ: `origin/main` SHA `c63ebf38cbf681effcf3ae60eef02abc37f4c8d6`.
- Větev: `codex/t025-public-standings-statistics`.
- T025 nepřidává databázovou migraci, RLS policy, seed ani závislost.
- T025 není DONE před merge a úspěšným post-merge ověřením.

## Veřejný datový kontrakt

`standing_entries` je jediný zdroj soutěžní tabulky. Zobrazení zachovává
databázové `position`, oficiální uložené `points` a generované
`goal_difference = goals_for - goals_against`. Výsledek zápasů se nepoužívá k
rekonstrukci tabulky; body se nepřepočítávají a pořadí se nemění vlastním
tiebreakerem.

Aktivní kontext se odvozuje z veřejných aktivních týmových sezon aktuální
aktivní sezony a `competition_editions` navázaných přes
`competition_team_entries`. Výběr nepoužívá pevné UUID. Je-li aktuálních
relevantních soutěží více, stránka nabídne odkazy podle stabilního slugu soutěže.
Data-access omezuje řádky na `is_public = true` a řadí podle autoritativního
`position`. Prezentační DTO neposílá do UI interní UUID.

Pokud chybí relevantní soutěž nebo veřejné řádky, `/tabulka` vrací pravdivý
empty state a `noindex`; chyby a chybějící veřejná Supabase konfigurace vracejí
obecný bezpečný error state. Tabulka používá sémantické hlavičky a popisek,
klávesnicově fokusovatelný vodorovný overflow a výrazné označení klubového řádku.

## Statistiky

Repozitář a schéma neobsahují schválený veřejný zdroj agregovaných hráčských ani
týmových statistik. `/statistiky` proto zobrazí truthful empty state. Nevznikají
střelci, asistence, starty, minuty, karty ani jiné domyšlené údaje. Nový
statistický model vyžaduje samostatné schválení.

## Datový tok

`/tabulka` → `features/standings/standings-cache.ts` →
`features/standings/standings-data.ts` → `data-access/teams.ts`,
`data-access/competitions.ts`, `data-access/standings.ts` → cookie-free veřejný
Supabase klient → existující RLS. Výsledek je veřejně cachovaný 300 sekund.
Public route nepoužívá service role ani cookie session.

## SEO a responsive

Obě stránky definují vlastní title, description, canonical, robots a Open Graph.
`/tabulka` se indexuje a v sitemap se objeví jen s neprázdným ověřeným obsahem.
Prázdná tabulka i `/statistiky` mají `noindex`; statistiky zatím nejsou v sitemap.
V sitemap není více než jeden záznam pro `/tabulka`.

Responzivní acceptance cíle jsou 320, 390, 768 a 1440 px bez overflow celé
stránky. Vodorovně se může posouvat pouze označený region tabulky.

## Databáze a T024 Security Advisor

Databázové schéma, migrace, RLS, Storage, seed ani anonymous write permissions
se nemění.

Security Advisor aktuálně hlásí WARN `anon_security_definer_function_executable`
pro T024 `public.get_public_matches`. Read-only kontrola živé funkce potvrdila:

- explicitní `REVOKE` pro `PUBLIC`, `anon` a `authenticated`, následovaný
  `GRANT EXECUTE` pouze pro `anon`;
- funkce je `SECURITY DEFINER` se `search_path = ''` a kvalifikovanými názvy;
- filtruje pouze `matches.is_public` a vrací allowlist sloupců;
- limit je 1–100 řádků, offset 0–1 000 000;
- funkce je SQL `STABLE` bez zápisových side effectů;
- veřejné volání anonymního role je záměrnou součástí T024 read modelu.

V tomto auditu nebyla zjištěna zranitelnost. Varování je zaznamenané, ale T024
se kvůli němu nemění.

## Acceptance evidence

- Živá databáze při preflightu: jedna aktivní aktuální relevantní edice,
  `public standing_entries = 0`; tabulky s názvem obsahujícím `statistic`
  neexistují.
- Targeted Prettier: **PASS**.
- `npm run lint`: **PASS**.
- `npm run typecheck`: **PASS**.
- `npm test`: **PASS**, 164 passed, 4 skipped (168 total).
- `npm run build`: **PASS** po nastavení lokálního `SITE_URL`; veřejné Supabase
  proměnné v checkoutu chybí. Bez `SITE_URL` první pokus skončil očekávanou
  chybou konfigurace; opakovaný build proběhl.
- Targeted `npm run test:e2e -- tests/e2e/standings-statistics.spec.ts`:
  **PASS**, 6/6. Ověřuje error-state bez veřejného Supabase prostředí, SEO,
  sitemap policy, klávesnicový focus a overflow stránky na 320/390/768/1440 px.
- Celý `npm run test:e2e`: **35 passed, 12 failed**. Neúspěšné existující
  scénáře homepage, klub/kontakt, týmy a hráči vyžadují veřejné Supabase
  nastavení a ověřený obsah, které lokální prostředí nemá. T025 cílených 6/6
  prošlo i v tomto běhu.
- `npm run security:dependencies`: **PASS**, 0 zranitelností.
- `npm run security:secrets`: **PASS**.
- `git diff --check`: **PASS**.
- Databáze/RLS/Storage/seed/dependencies: **beze změny**.
- PR CI, unresolved review threads a post-merge CI: čekají na otevření PR a
  owner review. Ticket zůstává otevřený a není DONE.
