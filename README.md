# SPARTA SOSNOVÁ

## Project status

- F0 — Audit & Architecture: APPROVED
- F1 — Project Foundation: IN PROGRESS

Tento repozitář v současnosti obsahuje pouze technický foundation. Veřejný klubový web, databáze, Supabase, autentizace, CMS a produkční obsah zatím nejsou implementované.

## Stack

- Next.js App Router
- React
- TypeScript

## Prerequisites

- Node.js `>=20.19.0`
- npm `>=10`

## Local development

1. Nainstalujte dependencies:

   ```bash
   npm install
   ```

2. Vytvořte lokální environment soubor z `.env.example`. Hodnoty Supabase se ve F1 nevyplňují ani nepoužívají.

3. Spusťte development server:

   ```bash
   npm run dev
   ```

4. Otevřete neutrální technickou smoke route: `http://localhost:3000/foundation`.

Tato route není homepage ani veřejný klubový web. Slouží jen pro ověření foundation.

## Commands

| Command | Purpose |
|---|---|
| `npm run dev` | spustí Next.js development server |
| `npm run build` | vytvoří production build |
| `npm run start` | spustí vytvořený production build |
| `npm run lint` | spustí ESLint |
| `npm run typecheck` | provede TypeScript kontrolu bez emitování |
| `npm test` | spustí unit a component testy |
| `npm run test:watch` | spustí Vitest ve watch režimu |
| `npm run test:e2e` | spustí Playwright E2E smoke test |
| `npm run format` | naformátuje neignorované foundation soubory |
| `npm run format:check` | ověří formátování |
| `npm run security:dependencies` | zkontroluje production dependency audit |
| `npm run security:secrets` | zkontroluje běžné secret patterns mimo ignorované soubory |

## Repository structure

```text
app/                 Next.js route a foundation error handling
components/          foundation component a připravené ui/club hranice
data-access/         připravená hranice pro F2
docs/                krátká technická rozhodnutí
features/            připravená hranice pro budoucí domény
lib/                 foundation utility, env validation a safe logging
supabase/            prázdná hranice pro budoucí F2, bez připojení nebo schema
tests/               unit, component a E2E smoke testy
```

## Environment variables

| Variable | Visibility | Purpose in F1 |
|---|---|---|
| `NEXT_PUBLIC_SUPABASE_URL` | public | pouze budoucí F2 contract; nevyplňuje se ve F1 |
| `SUPABASE_ANON_KEY` | server-only | pouze budoucí F2 contract; nevyplňuje se ve F1 |
| `SUPABASE_SERVICE_ROLE_KEY` | server-only | pouze budoucí F2 contract; nevyplňuje se ve F1 a nikdy nejde do klienta |

Hodnoty ani secrets nepatří do Git. Chyba environment validace neodhaluje hodnotu secretu.

## Testing

- Unit: Vitest
- Component: Vitest + Testing Library
- E2E: Playwright

F1 testy ověřují pouze technickou foundation, nikoli klubové funkce.

## CI

GitHub Actions provádí install z lockfile, format check, lint, typecheck, unit/component tests, production build, dependency audit, secret scan a Playwright smoke test. CI nepoužívá produkční secrets, databázi ani deployment.

## Security rules

- Nikdy necommitujte `.env.local`, credentials, tokeny nebo service role keys.
- Nepoužívejte reálná klubová data ani média v local/test prostředí bez výslovného schválení.
- `SUPABASE_SERVICE_ROLE_KEY` nesmí být označený `NEXT_PUBLIC_*` ani importovaný do browser/client komponenty.
- F2 přidá databázi/RLS; F5 přidá CMS a role. F1 je neimplementuje.

## Repository workflow

- Pracujte v malé samostatné větvi.
- Před pull requestem spusťte format check, lint, typecheck, testy a build.
- Main branch má být chráněná přes review a povinné CI checks, pokud to GitHub nastavení repozitáře umožní.

## Implementation phases

`F0 → F1 → F2 → F3 → F4 → F5 → F6 → F7 → F8 → F9`

## Current phase

F1 — Project Foundation
