# SPARTA SOSNOVÁ

> **Rozsah první veřejné verze — schválené MVP B (10. 11. 2026):** postupné spuštění se základním klubovým obsahem; neověřené výsledky a tabulka se nezveřejní. [Rozhodnutí vlastníka a release brány](docs/T029_SCOPE_REVIEW_VARIANT_B.md). T029 nadále **BLOCKED / NO-GO**. Nejde o souhlas s deployem, importem ani veřejným otevřením.

> **Release stav ověřený 10. 11. 2026 — T029 BLOCKED.** PR #64 je sloučeno
> jako `e1886d4`, CI na merge SHA prošlo. Poslední READY Production deployment
> je na `c6e691e`. Deployment `e1886d4` je CANCELED.
> [Aktuální stav](CURRENT_STATE.md) a [release brány](docs/audit-2026/RELEASE_READINESS.md).

Oficiální web a budoucí digitální klubová platforma SPARTA Sosnová.

## Stav projektu

- F0–F2, T014–T028: implementace a příslušné historické merge/CI evidence jsou
  zaznamenány v `docs/TICKETS.md`.
- T029 — veřejný MVP release gate: **BLOCKED**.
- T031-01/02 — offline kontrakty a read-only exporter: **DONE v omezeném rozsahu**;
  úplná záloha a obnova zůstává blokována.
- T033 — veřejný klíč guard a detailní navigace: **DONE**.
- T034 — homepage používá **statický hero bez carouselu** dle rozhodnutí vlastníka 12. 12.; přesný originální asset, práva a crop jsou stále vstupy před publikací. PR #59 carousel se nepřenáší.

Web obsahuje veřejné homepage, klubové, kontaktní, týmové, hráčské, zápasové,
tabulkové, novinkové, galerijní a partnerské routy. Implementované routy samy
nepotvrzují obsahovou úplnost ani veřejné spuštění. K 2. 11. 2026 auditovaný
Supabase snapshot neobsahoval zápasy, tabulku, novinky, galerie ani Storage
soubory. Historie klubu, samostatné vedení, hráčské medailonky a CMS jsou mimo
aktuálně přijatý veřejný MVP rozsah. Podrobnosti uvádí
[Master audit](docs/audit-2026/MASTER_AUDIT_2026.md).

## Stack

- Next.js App Router, React a TypeScript
- Supabase Auth, PostgreSQL a Storage
- Zod
- Vitest a Playwright

## Požadavky

- Node.js `^22.18.0 || >=24.0.0` (doporučená verze 24 jako v CI)
- npm `>=10`
- Docker-kompatibilní runtime pouze pro lokální Supabase

## Lokální vývoj

1. Nainstalujte přesně uzamčené dependencies:

   ```bash
   npm ci
   ```

2. Zkopírujte `.env.example` do `.env.local` a doplňte hodnoty pro zvolený
   Supabase projekt. `SUPABASE_SECRET_KEY` je server-only secret a nesmí být
   vystaven přes `NEXT_PUBLIC_*`, klientský kód ani log.

   Pro produkční data-backed homepage musí být `NEXT_PUBLIC_SUPABASE_URL` a
   `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` dostupné už při `npm run build`.
   Next.js je do buildu staticky vloží; jejich pozdější doplnění pouze do runtime
   prostředí hotový build nepřepne na datovou větev. Build bez obou hodnot vrátí
   na `/` pouze bezpečný veřejný stav nedostupnosti a není způsobilý k launchi.

3. Spusťte vývojový server:

   ```bash
   npm run dev
   ```

4. Otevřete homepage `http://localhost:3000/`. Interní UI smoke route zůstává na
   `http://localhost:3000/foundation` a není indexovaná.

Route `/foundation` není veřejná homepage. Detailní klubové routy vzniknou až v
pozdějších samostatně schválených ticketech.

## Příkazy

| Příkaz | Účel |
|---|---|
| `npm run dev` | spustí Next.js development server |
| `npm run build` | vytvoří production build |
| `npm run start` | spustí vytvořený production build |
| `npm run lint` | spustí ESLint |
| `npm run typecheck` | provede TypeScript kontrolu bez emitování |
| `npm test` | spustí unit, component a integrační testy |
| `npm run test:e2e` | spustí Playwright E2E smoke test |
| `npm run format:check` | ověří formátování |
| `npm run security:dependencies` | provede production dependency audit |
| `npm run security:secrets` | zkontroluje Git-trackované textové soubory na secrets |
| `npm run db:start` | spustí lokální Supabase |
| `npm run db:reset` | aplikuje migrace a seed na lokální databázi |
| `npm run db:lint` | spustí lokální database lint |
| `npm run db:advisors` | spustí lokální Database Advisors |
| `npm run db:test` | spustí pgTAP databázové a RLS testy |
| `npm run db:stop` | zastaví lokální Supabase |

## Struktura repozitáře

```text
app/                 současné Next.js routy a error handling
components/          sdílené komponenty a připravené UI hranice
data-access/         server-only repository/service moduly a bezpečné DTO
docs/                rozhodnutí, workflow, tickety a completion reporty
features/            doménové kontrakty zápasů a médií
lib/                 aplikační kontrakty, env a Supabase klienti
supabase/            config, migrace, seed a pgTAP testy
tests/               unit, component, integration a E2E testy
```

## Kontrola propojení konfigurace

Po nastavení nebo aktualizaci `.env.local` spusťte
`node scripts/check-local-config.mjs`. Skript bezpečně ověří formát veřejných
hodnot a ignorování lokálních souborů, ale **nenahrazuje síťový test**.
Provozní zásady, přehled Production/Preview prostředí a zbývající důkazy
obsahuje `docs/T029_ENV_CONFIGURATION.md`.

## Environment proměnné

| Proměnná | Viditelnost | Účel |
|---|---|---|
| `NEXT_PUBLIC_SUPABASE_URL` | public, build-time | URL Supabase projektu; pro data-backed produkční build povinná |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | public, build-time | publishable key; pro data-backed produkční build povinný, oprávnění stále vynucuje RLS |
| `SITE_URL` | server-only konfigurace | absolutní veřejný origin pro canonical, Open Graph, robots a sitemap |
| `SUPABASE_SECRET_KEY` | server-only | úzké privilegované serverové operace; nikdy do browseru |

Hodnoty ani secrets nepatří do Gitu. Serverová chyba nesmí odhalit secret,
databázový dotaz ani citlivý payload.

## Ověřování

CI instaluje dependencies z lockfilu na Node.js 24 a spouští formátování, lint,
typecheck, testy, dependency audit, secret scan, missing-env production build a
HTTP smoke, čistý lokální Supabase, data-backed production build, public bundle
secret boundary, database lint/advisors, pgTAP databázové a RLS testy a
Playwright smoke test.

Volitelný test `tests/integration/supabase-public-contracts.test.ts` ověřuje
read-only veřejné kontrakty proti zadanému Supabase projektu, pouze pokud jsou v
procesu dostupné obě veřejné Supabase proměnné. Bez nich se bezpečně přeskočí.

## Bezpečnostní hranice

- Veřejné homepage dotazy používají anonymní server-only klient s publishable key
  a respektují RLS; cookie/session klient zůstává oddělený pro autentizované cesty.
- `club-originals` i `club-public` jsou privátní. Veřejné optimalizované varianty se načítají přes kontrolovaný `/api/media/public/{id}` endpoint; jeho odpovědi jsou `no-store` a přímé Storage URL se nevydávají.
- Admin klient a `SUPABASE_SECRET_KEY` se nesmějí importovat do browser kódu.
- Budoucí CMS mutace musí mít serverovou validaci, capability check, RLS a audit.
- Skrytí tlačítka nebo routy v UI není autorizace.

## Workflow

- Pracujte v malé samostatné větvi.
- Před pull requestem spusťte relevantní Quality Gate.
- Merge do `main` vyžaduje samostatné schválení; lokální, PR a post-merge CI jsou
  oddělené důkazy.

Aktuální autoritativní stav je v `CURRENT_STATE.md`, detail práce T014 v
`docs/T014_DATA_APPLICATION_LAYER.md`, uzavření T015 v
`docs/T015_BRAND_ASSET_BASELINE.md` a implementace T016 v
`docs/T016_MVP_PUBLIC_DESIGN_FOUNDATION.md` a uzavření homepage v
`docs/T017_MVP_HOMEPAGE.md`. Implementace dalšího F4 ticketu je v
`docs/T018_MVP_HOMEPAGE_HARDENING.md`.
