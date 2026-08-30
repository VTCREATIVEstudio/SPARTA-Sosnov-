# Dependency decisions

Tento seznam zachycuje pouze dependencies přidané pro F1 — Project Foundation. Žádná z nich nepřidává databázi, autentizaci, CMS ani klubovou funkci.

| Dependency | Verze | Účel | Proč není nativní alternativa dostačující | Zvážená alternativa | Riziko / kde se používá |
|---|---:|---|---|---|---|
| `next` | `^16.3.2` | full-stack App Router framework | schválený framework projektu | samostatný frontend/backend — zamítnuto architekturou | framework update; celý projekt |
| `react`, `react-dom` | `^19.2.8` | rendering Next.js aplikace | vyžaduje Next.js | jiný UI runtime — mimo architekturu | update kompatibility; app |
| `typescript` | `^7.0.2` | strict statická kontrola | JavaScript neposkytuje požadovanou typovou bezpečnost | JavaScript — zamítnut Project Specification | compiler update; celý projekt |
| `eslint`, `eslint-config-next` | `^9.39.5`, `^16.3.2` | lint TypeScriptu, Reactu a Next konvencí | Next `next lint` již není samostatný workflow; potřebujeme CI příkaz | jen TypeScript — nepokrývá React/Next konvence | config compatibility; CI a lokální kontrola |
| `prettier`, `eslint-config-prettier` | `^3.9.6`, `^10.1.8` | stabilní formátování bez konfliktu s linterem | ESLint formátování nepoužíváme, aby se nemíchaly odpovědnosti | ruční styl — nevede k konzistentním diffům | format config; lokální a CI |
| `vitest`, `vite`, `@vitejs/plugin-react`, `jsdom` | `^4.1.11`, `^8.2.2`, `^6.1.0`, `^27.4.0` | rychlé unit/component testy s React JSX | Next nemá plnohodnotný unit/component runner | druhý runner — zbytečná duplicita | test tooling update; `tests/` |
| `@testing-library/react`, `@testing-library/jest-dom` | `^16.3.2`, `^7.0.1` | test přístupného chování komponent | low-level React test API by vedlo k testům interní implementace | snapshot-only testy — nedostatečné pro accessibility | test only; `tests/components` |
| `@playwright/test` | `^1.62.1` | E2E smoke browser test | unit test neprokáže routing/dev server | druhý E2E runner — zbytečný | browser binary/CI čas; `tests/e2e` |
| `zod` | `^4.4.3` | jeden schema mechanismus pro environment a budoucí validace | ruční validace je náchylná k rozdílům server/client | více validačních knihoven — zbytečná duplicita | schema API update; `lib/env.ts`, budoucí F2/F5 |

Významnou novou dependency lze přidat až s aktualizací této tabulky a konkrétním důvodem.

## IMPLEMENTATION OPEN QUESTION — F1-OQ-01

**Konflikt:** Aktuálně instalovaný `typescript` `7.0.2` je mimo peer rozsah `>=4.8.4 <6.1.0` balíčků `typescript-eslint`, které používá `eslint-config-next` `16.3.2`. NPM proto při instalaci hlásí peer-dependency warning. Tento stav není vhodný pro schválený F1 Quality Gate, protože lint tooling nemá deklarovanou kompatibilitu.

**Dotčené dokumenty:** `IMPLEMENTATION_PLAN.md` v1.0 (TypeScript, ESLint/Next.js baseline), F1 Master Prompt §6 a `TECHNICAL_ARCHITECTURE.md` v1.1 (Next.js + TypeScript).

**Dopad:** Stack Next.js + React + TypeScript se nemění, ale konkrétní verzi TypeScriptu je nutné zarovnat s deklarovaně podporovaným rozsahem linteru před uzavřením F1.

**Varianty:**

1. Připnout TypeScript na aktuálně dostupnou kompatibilní řadu `6.0.3`.
2. Ponechat TypeScript 7 a čekat na verzi `eslint-config-next` / `typescript-eslint` s deklarovanou podporou TypeScriptu 7.

**Doporučené řešení:** Varianta 1. Zachová schválenou architekturu a odstraňuje neověřenou peer kompatibilitu bez přidání nové technologie.

**Rozhodnutí:** ČEKÁ NA SCHVÁLENÍ. Verze TypeScriptu se automaticky nemění.
