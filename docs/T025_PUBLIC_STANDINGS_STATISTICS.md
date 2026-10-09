# T025 — Veřejná tabulka a statistiky

## Stav a výchozí bod

- Ticket: T025 / F4-G, **DONE**; implementace i follow-up PR #28 jsou v `main`.
- Implementační základ: `origin/main` SHA `c63ebf38cbf681effcf3ae60eef02abc37f4c8d6`.
- Sloučeno přes PR #27 dne 29. 9. 2026 jako merge SHA
  `46b804dc2338323de23a638e92456b312b1bb417`.
- Větev: `codex/t025-public-standings-statistics`.
- T025 nepřidává databázovou migraci, RLS policy, seed ani závislost.
- Post-merge CI / verify run `36516121006` nad přesným merge SHA skončil
  **SUCCESS**. PR #28 byl sloučen jako `3bbf7e6c1f39a29d2c1812eee5d28984ceef9f1e`;
  druhý post-merge CI pokus `37946177808` na přesném SHA skončil **SUCCESS**.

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

- Historický databázový preflight: tehdy jedna aktivní aktuální relevantní edice,
  `public standing_entries = 0`; tabulky s názvem obsahujícím `statistic`
  neexistovaly. Tento snapshot nepotvrzuje současný stav produkčních dat.
- Cílené T025 Playwright ověření: **5/5 PASS**. READY a EMPTY jsou oddělené
  scénáře; READY ověřuje DB pořadí a uložené hodnoty, označení SPARTA,
  neveřejný řádek, sémantickou tabulku, horizontální scroll a fokus při 320 px,
  canonical a robots. Další scénáře ověřují přepnutí z prázdné soutěže,
  malformed/repeated/unknown `soutez` a noindex stav.
- Regresní testy T025: **37 passed** napříč standings data/cache/content/SEO,
  sitemap a data-access.
- `npm test`: **176 passed, 4 skipped** (180 total).
- `npm run lint`: **PASS**.
- `npm run typecheck`: **PASS**.
- Targeted Prettier: **PASS**.
- `git diff --check`: **PASS**.
- CI pro PR #27: run `36515125994` na přesném finálním PR HEAD
  `a059d69d9e732f4057f4ec0b8e2fca5a0c46d85a` skončil **SUCCESS**.
- Post-merge CI / verify: run `36516121006` na přesném merge SHA
  `46b804dc2338323de23a638e92456b312b1bb417` skončil **SUCCESS**; zahrnul
  buildy, databázové a RLS kontroly, T024 E2E a targeted T025 Playwright.
- Review PR #27 před merge: všech 13 tehdejších vláken bylo vyřešeno. Fresh
  Codex review finálního PR HEAD `a059d69d9e732f4057f4ec0b8e2fca5a0c46d85a`
  nenašlo major issues.
- Čtyři původní P2 review připomínky byly vyřešeny: EMPTY zachovává kontext
  soutěží a přepínač edic; transientní Supabase read rejection uniká z
  `unstable_cache` a bezpečný error stav vzniká až v `readPublicStandings`;
  `soutez` se validuje jako slug včetně repeated/malformed/unknown variant,
  které jsou explicitní noindex stavy mimo persistentní cache; whitespace-only
  `name_override` se normalizuje na fallback `team.name`.
- Následné review otevřelo P2 pro výběr sitemap edice při více než 1 000 řádcích
  a P3 pro levé zarovnání názvu v řádkové hlavičce. Cílené opravy včetně P2
  regresního testu byly sloučeny přes PR #28 jako `3bbf7e6`.
- Databáze/RLS/Storage/seed: **beze změny**. PR #28 aktualizoval existující
  produkční závislosti kvůli CI dependency auditu; detail je v
  `docs/DEPENDENCY_DECISIONS.md`.
- T026 Public News následuje po dokončeném T025 v samostatné feature větvi.
