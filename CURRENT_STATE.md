# SPARTA SOSNOVÁ — AKTUÁLNÍ STAV

**Účel dokumentu:** živý popis skutečného stavu implementace.
**Stav:** AKTIVNÍ — handover před navazujícími F1 tickety
**Poslední kontrola:** 31. 8. 2026

## 1. Aktuální fáze

- F0: **COMPLETE**
- F1: **IN PROGRESS** — foundation je implementována, Quality Gate pokračuje.
- F2: **NOT STARTED**

## 2. Stav repozitáře

- Aktivní větev: `codex/baseline-2026-08-30`
- Aktuální HEAD: `90322751cf5e3de61dd79b27f44210d267f919a9`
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
- security dependency audit: **PASS**
- secret scan: **PASS**
- E2E smoke: **PASS**

Aktuální CI blocker je **Prettier** (`format:check`). Následující známé
blockery jsou řízené samostatnými tickety:
- TypeScript 7 / `typescript-eslint`
- `baseUrl` / TypeScript 7
- Vitest alias `@/...`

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

`main` aktuálně nemá aktivní branch protection. Před uzavřením F1 musí být
tento stav vyřešen nebo výslovně zdokumentován v navazujícím rozhodnutí.

## 8. Další řízený cíl

Dokončit T003, T004 a T005, následně ověřit T007 a uzavřít F1 Quality Gate
v T008. F2 — Databáze a backend — zůstává mimo současný rozsah.
