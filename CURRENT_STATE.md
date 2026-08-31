# SPARTA SOSNOVÁ — AKTUÁLNÍ STAV

**Účel dokumentu:** živý popis skutečného stavu implementace.
**Stav:** F1 TECHNICAL QUALITY GATE PASS — čeká na final review a merge rozhodnutí
**Poslední kontrola:** 31. 8. 2026

## 1. Aktuální fáze

- F0: **COMPLETE**
- F1: **REVIEW** — technický Quality Gate je splněný; čeká na final review a merge rozhodnutí.
- F2: **NOT STARTED**

## 2. Stav repozitáře

- Aktivní větev: `codex/baseline-2026-08-30`
- Pracovní strom: čistý.
- Remote `origin` je nastaven na cílový GitHub repozitář.
- GitHub baseline je vytvořen a publikován v Pull Requestu #2.
- PR #2 je otevřený a není mergnutý.
- `main` zůstává na `160af6d26f8d540a1a618ee1cbac7fa107650dbc`.

## 3. Implementovaný základ

Lokálně je potvrzeno:
- základ aplikace Next.js
- React
- TypeScript ve strict režimu
- ESLint
- Prettier
- Vitest
- Playwright
- validace prostředí pomocí Zod
- bezpečnostní hlavičky
- skript pro audit závislostí
- skript pro kontrolu secrets
- konfigurace GitHub Actions CI
- foundation route a testy

## 4. Současný rozsah aplikace

Implementovaná veřejná route je neutrální technická route:
`/foundation`

Nejde o veřejnou homepage klubu.

Zatím nejsou implementovány:
- databáze Supabase
- autentizace
- autorizace/RBAC
- RLS
- Storage a backend médií
- fotbalový datový model
- správa zápasů
- týmy a hráči
- novinky
- galerie
- partneři
- veřejný klubový web
- administrace/CMS

## 5. F1 Quality Gate

Potvrzené kontroly:
- `npm ci`: **PASS**
- `npm run format:check`: **PASS**
- `npm run lint`: **PASS**
- `npm run typecheck`: **PASS**
- `npm test`: **PASS**
- `npm run build`: **PASS**
- security dependency audit: **PASS**
- secret scan: **PASS**
- E2E smoke: **PASS**

GitHub CI běh `33343464369` pro aktuální aplikační změny prošel: instalace,
formátování, lint, typecheck, unit/component testy, production build, audit
závislostí, secret scan, instalace Playwrightu a E2E smoke test.

T003 (TypeScript), T004 (Prettier), T005 (Vitest alias), T006 (E2E), T007
(production build) a T010 (bezpečnostní review nálezy) jsou splněné. Nejsou
známé technické F1 blockery. T008 je ve stavu REVIEW: F1 je technicky připravena
k final review a merge rozhodnutí pro PR #2.

Neomezující tooling poznámka: Vitest při lokálním běhu upozorňuje na budoucí
výchozí Vite config loader pro CommonJS konfiguraci; testy i CI přesto procházejí.

F2 nesmí začít před dokončením F1 Quality Gate a výslovným přijetím F1.

## 6. Dokumentace

Projekt obsahuje hlavní specifikace, architekturu, design, CMS
a implementační plán.

Tento workflow přidává:
- `AGENTS.md`
- `CURRENT_STATE.md`
- `docs/CODEX_DEVELOPMENT_WORKFLOW.md`
- `docs/TICKETS.md`
- `docs/CODEX_TASK_TEMPLATE.md`
- `docs/CODEX_COMPLETION_REPORT.md`
- `docs/QA_CHECKLIST.md`

`PROJECT_HANDOVER.md` zůstává předávacím/historickým dokumentem a není
nahrazen dokumentem CURRENT_STATE.md.

## 7. GitHub governance

`main` nemá aktivní branch protection ani vynucené status checks (`protected: false`).
Jde o governance položku, nikoli technický F1 blocker; před merge musí být tento
stav výslovně přijat nebo upraven vlastníkem repozitáře.

## 8. Další řízený cíl

Final review a merge rozhodnutí pro PR #2. F2 — Databáze a backend — zůstává
**NOT STARTED** a nesmí začít před výslovným přijetím F1.
