# Dependency security audit — 23. 10. 2026

## Rozsah a baseline

Audit byl proveden v čistém worktree z aktuálního `origin/main`
`09cff92f6ba8ad8fb16de5d5fc562f2a4433af05`, na větvi
`codex/security-dependencies-audit`. Čtyři necommitnuté QA změny v
`C:\Users\vacla\.codex\worktrees\t029-local-qa\webovky_sosnova` zůstaly beze
změny.

Výchozí `npm audit --json`: **5 balíčků, 3 HIGH, 2 MODERATE**; produkční
`npm audit --omit=dev`: **0 nálezů**. NPM metadata obsahovala 12 GHSA záznamů;
některé záznamy pro `brace-expansion` opakují tentýž advisory pro odlišné
major rozsahy. Všechna zranitelná místa byla pouze v dev dependency stromu.

## Každý advisory a oprava

| Balíček / závažnost | Advisory a příčina | Cesta závislostmi | Oprava a dopad |
|---|---|---|---|
| `brace-expansion` / HIGH | [GHSA-q2hr-2g5m-vwhr](https://github.com/advisories/GHSA-q2hr-2g5m-vwhr): kvadratické CPU při přepisu brace vzoru | `eslint` → `minimatch` → `brace-expansion` `1.1.18`; také vnořený rozsah `5.0.9` pod ESLint Next configem | `1.1.21` a `5.0.12`; opraveny obě instalované větve bez změny přímých závislostí |
| `brace-expansion` / HIGH | [GHSA-qhr7-859c-m2p7](https://github.com/advisories/GHSA-qhr7-859c-m2p7): rekurzivní zanořené skupiny mohou vyčerpat zásobník | Stejné dvě instalované větve výše | Stejné opravené verze `1.1.21` a `5.0.12` |
| `brace-expansion` / HIGH | [GHSA-6j4f-fj2g-mc7p](https://github.com/advisories/GHSA-6j4f-fj2g-mc7p): neomezená rekurze v `parseCommaParts` | Stejné dvě instalované větve výše | Stejné opravené verze `1.1.21` a `5.0.12` |
| `js-yaml` / HIGH | [GHSA-2883-xcg3-v3hh](https://github.com/advisories/GHSA-2883-xcg3-v3hh): prázdné YAML merge zdroje mohou spotřebovat CPU i s `maxTotalMergeKeys` | `eslint` → `@eslint/eslintrc` → `js-yaml` `4.3.1` | `4.3.2`; pouze vývojové lint tooling |
| `vite` / HIGH | [GHSA-698v-4r3x-3vcv](https://github.com/advisories/GHSA-698v-4r3x-3vcv): `launch-editor` na Windows neescapuje `%` v argumentech | Přímá dev dependency `vite` `8.2.2` | `8.3.5`; stejná major řada, nástroj pro testy/dev server |
| `vite` / HIGH | [GHSA-r825-w8mm-5pxw](https://github.com/advisories/GHSA-r825-w8mm-5pxw): interpretace CLI přepínačů editoru může spustit příkaz | Stejná cesta přes `vite` | `8.3.5`; žádný runtime kód webu |
| `vite` / HIGH | [GHSA-587h-7wmj-h5pm](https://github.com/advisories/GHSA-587h-7wmj-h5pm): obcházení kontroly existence souboru v `launch-editor` na Windows | Stejná cesta přes `vite` | `8.3.5`; stejná major řada |
| `vite` / HIGH | [GHSA-9jrq-w75r-8gcw](https://github.com/advisories/GHSA-9jrq-w75r-8gcw): cross-origin script execution přes vlastní middleware Vite | Stejná cesta přes `vite` | `8.3.5`; pouze vývojový/testovací server |
| `vite` / HIGH | [GHSA-rq7h-c2jc-7f22](https://github.com/advisories/GHSA-rq7h-c2jc-7f22): zpřístupnění souborů mimo `server.fs.allow` při shodě projektové a systémové cesty na ne-Windows systémech | Stejná cesta přes `vite` | `8.3.5`; Vite není součástí produkčního bundle |
| `vite` / HIGH | [GHSA-vfpm-58rq-9qcg](https://github.com/advisories/GHSA-vfpm-58rq-9qcg): endpoint `?vite-wasm-instance` zpřístupní první 4 bajty souborů mimo `server.fs` | Stejná cesta přes `vite` | `8.3.5`; pouze dev server |
| `vitest` / MODERATE | [GHSA-qxg6-89mg-rqv8](https://github.com/advisories/GHSA-qxg6-89mg-rqv8): code injection přes neověřenou registraci ručního mocku | Přímá dev dependency `vitest` `4.1.11` → `@vitest/mocker` | `vitest` / `@vitest/mocker` `4.1.12`; opravený patch v rámci major řady |
| `vitest` / MODERATE | [GHSA-xp26-3454-mjgp](https://github.com/advisories/GHSA-xp26-3454-mjgp): Windows backslash obchází allowlist přesměrování `@vitest/mocker` | Stejná cesta přes `vitest` | `vitest` / `@vitest/mocker` `4.1.12` |

## Změny a ověření

- Změněn pouze `package-lock.json`; žádné nové závislosti, override, major
  upgrade, runtime dependency ani aplikační kód.
- Vite update zahrnuje kompatibilní aktualizace jeho závislostí `rolldown` a
  platformních bindingů, `@oxc-project/types`, `postcss`, `picomatch` a `nanoid`.
- Čistá instalace `npx npm@11.17.0 ci`: PASS; audit po instalaci: **0
  zranitelností**. `npm audit --omit=dev` / `npm run security:dependencies`:
  **0**.
- `npm run format:check -- --end-of-line crlf`, lint, typecheck, secret scan:
  **PASS**. Standardní Windows `npm run format:check` bez CRLF přepínače
  vypsal line-ending drift; žádný hromadný reformat neproběhl.
- Unit/component: **312 passed, 6 skipped** (53 souborů passed, 1 skipped).
- Lokální Supabase: db lint **PASS**, advisors **bez nálezů**, pgTAP
  **207/207 PASS**, PostgREST public contract **6/6 PASS**, Storage security
  smoke **PASS**. T029 schema snapshots pro 11-migrační baseline a 12-migrační
  kandidát byly pořízeny v odděleném izolovaném stacku.
- Produkční build bez public Supabase env: **PASS**; build s lokálním public
  Supabase env: **PASS**; kontrola veřejného bundle secret hranice: **PASS**.
- Playwright browser testy: obecný smoke **48/48**, T024 **10/10**, T024 no-env
  **1/1**, T025 **5/5**, T026 **4/4**, T027 **4/4**, T028 **1/1**. Samostatný
  produkční route smoke bez public Supabase env ověřil **10/10 HTTP 200** a bez
  interních/tajných markerů.
- GitHub CI run `39972540496` na přesném PR head
  `c0b7a2b9045a02ab690c637c7d81c744f118d129`: **SUCCESS** (7m38s), všechny
  kroky prošly. Supabase Preview check byl přeskočen; není součástí standardního
  CI `verify` a jeho stav zůstává oddělený.
- Tento audit neuzavírá ani neodblokovává T029; schválený obsah a média, dávka
  v4, hosting, záloha/obnova, preview a zbývající release QA nejsou součástí
  tohoto dependency-only scope.

## Finální GitHub closeout — 23. 10. 2026

- PR [#45](https://github.com/VTCREATIVEstudio/SPARTA-Sosnov-/pull/45):
  **MERGED** (squash) z finálního head
  `854621ad8d52b944367c723abf8d5f8eb934be14`.
- Historický merge commit PR #45 (tehdejší `main` před PR #49):
  `bf3695e3548b91521ddc0b1c08d46ed4dc8dedb8`.
- PR CI [`39973729179`](https://github.com/VTCREATIVEstudio/SPARTA-Sosnov-/actions/runs/39973729179):
  **SUCCESS** na finálním head.
- Post-merge push CI [`39976556027`](https://github.com/VTCREATIVEstudio/SPARTA-Sosnov-/actions/runs/39976556027):
  **SUCCESS** na přesném merge SHA. Job `verify` je úspěšný.
- Dříve uváděný PR CI `39972540496` / head `c0b7a2b...` je
  **historický** mezivýsledek, nikoli finální review/head evidence.
- V PR nebyly nevyřešené review threads. Codex code review pro finální
  head bylo dokončeno bez nálezů. Nedošlo k deploymentu, vzdálenému
  importu ani produkčnímu zápisu.
- T032 **DONE**. T029 **BLOCKED** — nadále chybí předprodukční
  podmínky: schválený obsah a média, záloha a restore test, hosting,
  preview a závěrečné release QA.

### Navazující oprava produkční závislosti (samostatný scope)

- PR [#49](https://github.com/VTCREATIVEstudio/SPARTA-Sosnov-/pull/49)
  bylo squash-mergeováno jako `66699eb115d27690ed0ca8fc4450f7b6c49ee7e8`.
  Aktualizovalo Zod `4.4.3` → `4.6.7` kvůli `GHSA-mrhx-c7xc-m3w5`.
- Finální PR CI `40023998737` a post-merge CI `40026528989`:
  **SUCCESS** na příslušných přesných SHA. T029 nadále **BLOCKED**.
