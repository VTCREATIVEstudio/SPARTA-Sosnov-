# SPARTA SOSNOVÁ — INSTRUKCE PRO CODEX

## 1. Projekt
Oficiální web a digitální klubová platforma SPARTA Sosnová.

Projekt zahrnuje veřejný web, fotbalová data, správu obsahu,
administraci, média, partnery, autentizaci a autorizaci.

## 2. Zdroj pravdy
Schválená projektová dokumentace je závazným zdrojem požadavků.

Hlavní technický zdroj:
- TECHNICAL_ARCHITECTURE.md

Zdroj implementačního plánování:
- IMPLEMENTATION_PLAN.md

Produktové požadavky:
- MASTER_PROJECT_BRIEF.md
- Project_Specification.md
- Website_Structure.md
- Design_System.md
- BRAND_GUIDELINES.md
- ADMIN_CMS_SPECIFICATION.md

Provozní a stavové dokumenty:
- CURRENT_STATE.md
- PROJECT_HANDOVER.md
- docs/CODEX_DEVELOPMENT_WORKFLOW.md
- docs/TICKETS.md

Rozhodnutí o závislostech:
- docs/DEPENDENCY_DECISIONS.md

Při rozporu dokumentů nesmí Codex sám rozhodnout.
Rozpor musí identifikovat, zastavit práci, pokud ovlivňuje daný úkol,
a vyžádat si rozhodnutí.

Historie konverzací je pouze doplňující kontext, nikoli zdroj pravdy.

## 3. Architektura
Dodržuj schválenou architekturu:
- Next.js
- React
- TypeScript
- Supabase
- PostgreSQL
- Zod
- Vitest
- Playwright

Alternativní architekturu nezaváděj bez výslovného schválení.

## 4. Rozsah práce
Pracuj pouze v rozsahu zadaného úkolu.

Nedělej:
- nesouvisející refaktoring,
- odstraňování existující funkcionality,
- redesign nesouvisejících částí,
- změny nesouvisejících databázových struktur,
- přidávání nesouvisejících závislostí.

Pokud je nutná práce mimo rozsah, nejprve ji nahlas.

## 5. Plánování
U komplexních nebo průřezových úkolů:
1. prozkoumej repozitář;
2. přečti relevantní dokumentaci;
3. určete zasažené systémy;
4. vytvoř implementační plán;
5. identifikuj rizika a závislosti;
6. teprve potom implementuj.

Malé a jednoznačné úkoly lze implementovat přímo.

### Kontinuita implementace a důkazů

Před každým novým úkolem ověř existující implementaci, relevantní technické důkazy a předchozí rozhodnutí vlastníka. Pokud je požadavek již splněn v doloženém rozsahu, neopakuj jeho implementaci ani kontrolu. Pokud je splněn částečně, pracuj pouze na přesně chybějícím rozdílu. Opakování kontroly musí mít konkrétní technické odůvodnění, například změnu SHA/checkpointu, prostředí, cíle či požadavku, nebo neplatnost původního důkazu. U každého použitého důkazu zaznamenej jeho rozsah a omezení; `UNKNOWN`, `SKIPPED` ani historický či syntetický výsledek nevydávej za současný produkční `PASS`.

## 6. Nejasnosti
Nikdy nehádej v otázkách:
- požadavků,
- architektury,
- databázových vztahů,
- oprávnění,
- bezpečnosti,
- schválených rozhodnutí.

Při nejasnosti se zastav a problém nahlas.

## 7. Závislosti
Nové produkční závislosti nepřidávej bez zdůvodnění.
Schválené rozhodnutí o závislosti zaznamenej do
docs/DEPENDENCY_DECISIONS.md.

## 8. Bezpečnost
Nikdy nevystavuj secrets.
Serverové secrets nesmí být v proměnných NEXT_PUBLIC_*.
Dodržuj autentizaci, autorizaci, capability kontroly,
serverovou autorizaci, RLS a validaci vstupů.

Viditelnost prvku v UI není bezpečnostní hranice.

## 9. Databáze
Používej jeden autoritativní datový model.
Změny databáze musí zohlednit vztahy, omezení, indexy, RLS,
migrace a zpětnou kompatibilitu.

## 10. Uživatelské rozhraní
Dodržuj Design_System.md a BRAND_GUIDELINES.md.
Preferuj existující komponenty a designové tokeny.
Nepřidávej generické fotbalové šablony, nekontrolované gradienty,
zbytečné animace ani vizuální chaos.

## 11. Testování
Spouštěj kontroly relevantní k provedené změně. U příslušných milníků:
- npm run format:check
- npm run lint
- npm run typecheck
- npm test
- npm run build
- npm run test:e2e

Nikdy netvrď, že kontrola prošla, pokud nebyla skutečně spuštěna.

## 12. Git
Commity a změny udržuj soustředěné.
Nepřepisuj historii ani nemaž větve bez výslovného schválení.
Nekombinuj nesouvisející práci do jednoho úkolu.

`main` je procesně read-only:

- Codex nesmí implementovat, commitovat ani pushovat přímo do `main`.
- Každá změna vzniká v samostatné `codex/*` větvi z aktuálního `main`.
- Každá změna vstupuje do `main` pouze přes Pull Request.
- `CI / verify` musí být před merge ve stavu **PASS**.
- **PASS** v CI není samo o sobě oprávnění k merge.
- Merge vyžaduje explicitní schválení vlastníka.
- Force push do `main` je zakázán a historie `main` se nepřepisuje.

## 13. STOP POINTY
Po významném milníku nebo architektonické změně se zastav.
Nepokračuj automaticky do další fáze.
Čekej na kontrolu a schválení.

## 14. Completion report
Každý úkol musí uvést:
- ID úkolu a stav,
- shrnutí,
- změněné soubory,
- přidané/odstraněné soubory,
- spuštěné kontroly a výsledky,
- výsledek buildu, pokud je relevantní,
- bezpečnostní kontroly, pokud jsou relevantní,
- známé problémy,
- aktualizaci dokumentace,
- doporučený další krok.

## 15. Aktuální stav
Před větší prací přečti CURRENT_STATE.md.
Po schváleném milníku aktualizuj CURRENT_STATE.md tak, aby popisoval
skutečný stav repozitáře, nikoli plánovanou budoucnost.

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

## Code Review Rules

### Autorizace a administrace

- Ověřuj oprávnění na serveru u každé chráněné operace.
- Skrytí prvku v UI nepovažuj za autorizaci.
- Změny rolí a capabilities nesmí umožnit eskalaci oprávnění.

### Supabase a databáze

- Kontroluj RLS, grants, RPC a Storage policies.
- Ověřuj oddělení veřejných a interních dat.
- Migrace nesmí neúmyslně rozšířit přístup k datům.
- Rozlišuj lokální, syntetické, hosted a produkční důkazy.

### Média a soukromí

- Veřejně zpřístupňuj pouze schválená média.
- Kontroluj revokaci médií, cache a přístup ke Storage.
- Nezveřejňuj interní metadata ani citlivé údaje.

### Tajemství a konfigurace

- Serverové klíče nesmí být dostupné klientovi.
- Kontroluj logy, CI a chybové výstupy na únik tajemství.
- Nepovažuj veřejný publishable klíč za privilegovaný klíč.

### Nasazení a obnova

- Kontroluj nežádoucí deploymenty a databázové zápisy.
- Respektuj schválené release gates a hranice prostředí.
- Historický nebo syntetický PASS nevydávej za produkční PASS.

### Kvalita nálezů

- Hláš konkrétní, doložitelné chyby způsobené změnou.
- Uveď dotčený soubor, scénář a dopad.
- Nevytvářej kosmetické připomínky bez významného dopadu.
- Rozlišuj potvrzené chyby a neověřená rizika.
