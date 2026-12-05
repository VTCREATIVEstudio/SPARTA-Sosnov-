# Dependency decisions

Tento seznam zachycuje pouze dependencies přidané pro F1 — Project Foundation. Žádná z nich nepřidává databázi, autentizaci, CMS ani klubovou funkci.

| Dependency | Verze | Účel | Proč není nativní alternativa dostačující | Zvážená alternativa | Riziko / kde se používá |
|---|---:|---|---|---|---|
| `next` | `16.3.3` | full-stack App Router framework | schválený framework projektu | samostatný frontend/backend — zamítnuto architekturou | framework update; celý projekt |
| `react`, `react-dom` | `^19.2.8` | rendering Next.js aplikace | vyžaduje Next.js | jiný UI runtime — mimo architekturu | update kompatibility; app |
| `typescript` | `6.0.3` | strict statická kontrola | JavaScript neposkytuje požadovanou typovou bezpečnost | JavaScript — zamítnut Project Specification | compiler update; celý projekt |
| `eslint`, `eslint-config-next` | `^9.39.5`, `16.3.3` | lint TypeScriptu, Reactu a Next konvencí | Next `next lint` již není samostatný workflow; potřebujeme CI příkaz | jen TypeScript — nepokrývá React/Next konvence | config compatibility; CI a lokální kontrola |
| `prettier`, `eslint-config-prettier` | `^3.9.6`, `^10.1.8` | stabilní formátování bez konfliktu s linterem | ESLint formátování nepoužíváme, aby se nemíchaly odpovědnosti | ruční styl — nevede k konzistentním diffům | format config; lokální a CI |
| `vitest`, `vite`, `@vitejs/plugin-react`, `jsdom` | `^4.1.11`, `^8.2.2`, `^6.1.0`, `^27.4.0` | rychlé unit/component testy s React JSX | Next nemá plnohodnotný unit/component runner | druhý runner — zbytečná duplicita | test tooling update; `tests/` |
| `@testing-library/react`, `@testing-library/jest-dom` | `^16.3.2`, `^7.0.1` | test přístupného chování komponent | low-level React test API by vedlo k testům interní implementace | snapshot-only testy — nedostatečné pro accessibility | test only; `tests/components` |
| `@playwright/test` | `^1.62.1` | E2E smoke browser test | unit test neprokáže routing/dev server | druhý E2E runner — zbytečný | browser binary/CI čas; `tests/e2e` |
| `zod` | `^4.6.6` | jeden schema mechanismus pro environment a budoucí validace | ruční validace je náchylná k rozdílům server/client | více validačních knihoven — zbytečná duplicita | schema API update; `lib/env.ts`, budoucí F2/F5 |

Významnou novou dependency lze přidat až s aktualizací této tabulky a konkrétním důvodem.

## ADMIN FINAL — ověření a normalizace uploadů médií

| Dependency | Verze | Účel | Proč není nativní alternativa dostačující | Zvážená alternativa | Riziko / kde se používá |
|---|---:|---|---|---|---|
| `sharp` | `0.35.5` | Dekódovat skutečný obsah obrázku, ověřit rozměry a orientaci, odstranit vložená metadata a vytvořit normalizovaný WebP pro řízené veřejné použití | MIME hlavička a přípona neprokazují skutečný typ; Node.js nemá dekodér a bezpečný obrazový resizer | Ruční parsování formátů — nepokrývá bezpečně JPEG/PNG/WebP/AVIF ani EXIF; upload originálu beze změny — neověří ani neredukuje obsah | CPU a paměť při dekódování; pouze serverová route `app/api/admin/media/upload/route.ts`, s limitem bajtů a pixelů |

Balíček již byl v uzamčeném stromu tranzitivní; ADMIN FINAL připíná stejnou
verzi jako přímou produkční dependency, aby route importovala explicitní,
stabilní runtime kontrakt. Verze se nemění a nová binární verze se nestahuje.
Výstupní a původní objekty ukládají rozdílné bezpečné cesty; originál zůstává
v soukromém bucketu.

## T031-02 — read-only exportní nástroj

| Dependency | Verze | Účel | Proč není nativní alternativa dostačující | Zvážená alternativa | Riziko / kde se používá |
|---|---:|---|---|---|---|
| `pg` (dev only) | `8.23.1` | Přímé PostgreSQL připojení pro operátorský CLI export v jediné read-only transakci | Node.js nemá vestavěný PostgreSQL klient; Supabase REST API nedává společný transakční snapshot ani tento přímý SQL preflight | Supabase REST — nesplňuje transakční a úplnostní kontrakt | Pouze `scripts/content-export.mjs`; není součástí webového runtime |
| `@types/pg` (dev only) | `8.23.1` | Typy pro exportní CLI | Nativní typy Node.js protokol PostgreSQL nepokrývají | Vlastní ruční typy — duplicitní a křehké | Pouze TypeScript kontrola exportního CLI |

Obě balíčky jsou přesně připnuté vývojové závislosti; produkční závislosti,
webový bundle ani runtime autentizace se nemění. Export vyžaduje mimo-repo
trust konfiguraci s výslovným schválením cíle, role a prvního živého exportu.

### Existující bezpečnostní dluh ve vývojových závislostech — 11. 10. 2026

Plný `npm audit` nad PR #41 hlásí 7 HIGH záznamů v nástrojovém řetězci:
`brace-expansion` (včetně vnořených verzí), `braces`, `js-yaml`,
`@next/eslint-plugin-next`, `eslint-config-next`, `fast-glob` a `micromatch`.
Přímé advisories se týkají DoS v parsování závorek a YAML merge klíčů; další
záznamy jsou tranzitivní dopad lint řetězce. Konkrétní odkazy: GHSA-q2hr-2g5m-vwhr,
GHSA-qhr7-859c-m2p7, GHSA-6j4f-fj2g-mc7p, GHSA-vfj7-8cjw-p6xm a
GHSA-2883-xcg3-v3hh.

Srovnání `package-lock.json` s `origin/main` potvrzuje, že verze všech
zranitelných balíčků jsou stejné jako před PR #41. Nové `pg` a `@types/pg` jsou
jen vývojové závislosti a produkční audit je bez nálezů. NPM nabízí pro část
lint řetězce downgrade `eslint-config-next` na 14.2.35, který není kompatibilní
s používaným Next 16; automatický downgrade ani nesouvisející změny dependency
řetězce se proto neprovádějí. Tento stav zůstává evidovaným bezpečnostním dluhem
k samostatnému posouzení a opravě.

## T022 — bezpečnostní patch Next.js a sharp

Vlastník dne 9. 9. 2026 schválil samostatný ticket až po PR a review.
`next` a `eslint-config-next` se sjednocují na přesné verzi `16.3.3`.
Verze opravuje critical Windows RCE [GHSA-p293-qw3h-jr36](https://github.com/vercel/next.js/security/advisories/GHSA-p293-qw3h-jr36),
která postihuje dosavadní `16.3.2`. Advisory neuvádí náhradní workaround.
Vlastník dále schválil tranzitivní `sharp@0.35.3` → `0.35.4` a jeho platformní
balíčky v lockfile kvůli high nálezu
[GHSA-rgj7-g3m4-5g8c](https://github.com/lovell/sharp/security/advisories/GHSA-rgj7-g3m4-5g8c).
`sharp` zůstává optional závislostí Next.js v rozsahu `^0.35.3`; nepřidává se
přímá dependency ani override. Patch obsahuje opravené libvips/libheif binárky.
Jde o patch existujících dependencies; architektura a runtime kontrakt zůstávají.

Lockfile mění pouze kořenové deklarace, balíčky rodiny Next.js a sharp, včetně
platformních SWC a sharp/libvips variant. Zachovává existující optional záznamy
`@emnapi` a ostatní verze. Vedlejší změny vytvořené lokálním npm byly odstraněny před
ověřením čistou instalací pomocí projektového `npm@11.17.0`.
Detailní rozsah, kontroly a další krok jsou v `docs/T022_NEXT_SECURITY.md`.

### CI security refresh — 8. 10. 2026

CI `Dependency audit` při T025 review follow-upu nově zachytil produkční nálezy
v `next`, `sharp` a `source-map-js`. Bez přidání balíčků se aktualizují přesné
verze `next` a `eslint-config-next` z `16.3.3` na `16.3.8`, tranzitivní
`sharp` z `0.35.4` na `0.35.5` včetně platformních balíčků a
`source-map-js` z `1.2.1` na `1.2.2`. Next.js `16.3.8` je nejbližší patch
release obsahující bezpečnostní opravy uvedené v CI; verze sharp a source-map-js
odpovídají jejich patched versions.

Změny jsou omezené na stávající závislosti a lockfile. `npm audit
--omit=dev --audit-level=high` po úpravě hlásí **0 vulnerabilities**. Všechny
kontroly aktualizovaného lockfile a aplikace musí projít před merge PR #28.

### T029-S1 — bezpečnostní aktualizace Next.js — 23. 10. 2026

CI PR #42 nad Next.js `16.3.8` zachytilo kritické GHSA
[GHSA-2464-fhr4-w9xw](https://github.com/vercel/next.js/security/advisories/GHSA-2464-fhr4-w9xw)
a [GHSA-673q-mjm6-r5xr](https://github.com/vercel/next.js/security/advisories/GHSA-673q-mjm6-r5xr)
a high GHSA
[GHSA-p3m5-59mp-jv5r](https://github.com/vercel/next.js/security/advisories/GHSA-p3m5-59mp-jv5r).
Oznámení Next.js uvádí opravu v řadě `16.4.1`; T029-S1 sjednocuje
`next` a `eslint-config-next` na `16.4.2`, nejnovější ověřené stabilní vydání
při přípravě změny. Next.js `16.4.2` deklaruje Node.js `>=20.9.0` a React /
React DOM `^19.0.0`; projektový Node.js 24 a React `19.2.8` tomuto rozsahu
vyhovují.

Lockfile mění pouze přímé verze Next.js a odpovídající balíčky `@next/*` /
`eslint-config-next`; ostatní vyřešené verze zůstávají stejné. Produkční
`npm audit --omit=dev --audit-level=high` při lokálním ověření hlásí **0
vulnerabilities**. Plný vývojový audit stále hlásí existující high nálezy
v lintovacím řetězci a další vývojové nálezy; nejsou zahrnuté v produkčním
auditu ani řešené změnou architektury v rámci T029-S1. Přesné kontroly a jejich
rozsah jsou v PR a jeho CI; tento záznam sám o sobě nepředstavuje provozní
ověření, deployment ani schválení merge.

### Security Dependencies Audit — 23. 10. 2026

Samostatný audit vycházející z `main` `09cff92f6ba8ad8fb16de5d5fc562f2a4433af05`
řeší vývojové nálezy z aktuálního `npm audit`: `vite` `8.2.2` → `8.3.5`,
`vitest` a `@vitest/mocker` `4.1.11` → `4.1.12`, `brace-expansion`
`1.1.18` → `1.1.21` a vnořené `5.0.9` → `5.0.12`, `js-yaml` `4.3.1` →
`4.3.2`. Jde o kompatibilní aktualizace v existujících major řadách;
`package.json`, produkční závislosti a architektura se nemění. Souhrn každého
advisory, cesty závislostmi a dopad je v
[`docs/DEPENDENCY_SECURITY_AUDIT_2026-10-23.md`](DEPENDENCY_SECURITY_AUDIT_2026-10-23.md).

Audit na `main` hlásil 3 HIGH a 2 MODERATE zranitelné balíčky (12 advisory
záznamů včetně vícenásobných postižených major rozsahů). Po cílené aktualizaci
plný audit i `npm audit --omit=dev` hlásí 0 nálezů. Aktualizace `vite` přináší
také opravy jeho dodavatelského řetězce `rolldown` a jeho bindingů, `postcss`,
`nanoid` a `picomatch`; přesné verze jsou v lockfile. Změna zůstává na draft PR
a nepředstavuje schválení merge, deployment ani uzavření T029.

### Produkční audit follow-up — Zod GHSA-mrhx-c7xc-m3w5 — 23. 10. 2026

CI dependency audit run `40022697797` na T031-RB-01 headu `2508ba1` nově
zachytil high advisory pro přímou runtime dependency `zod@4.4.3`.
[GitHub Advisory Database](https://github.com/advisories/GHSA-mrhx-c7xc-m3w5)
uvádí affected versions `<4.6.6` a patched version `4.6.6`; upstream
[release 4.6.6](https://github.com/colinhacks/zod/releases/tag/v4.6.6)
uvádí kontrolu explicitních array/set/map size bounds před parsováním položek.
Deklarovaný rozsah se posouvá na `^4.6.6`, lockfile řeší `4.6.7` (vydání
ověřené v upstream releases). Nejde o novou dependency ani major upgrade.

Projektový Zod výpis ukazuje, že intake manifesty již mají horní limity; bez
limitu zůstávají některé lokální operator-config seznamy a interně generované
report issues. V `app/` a `lib/` nebyla nalezena `z.array` validace request body.
Tento update řeší auditovaný rozsah verze, ale nenahrazuje explicitní limity
pro budoucí veřejné vstupy. Ověření opravy je v samostatném security draft PR;
`T031-RB-01` a `T029` si zachovávají samostatný stav a produkční deploy není
součástí změny.

## T014 — minimální verze Node.js

Instalovaný `@supabase/supabase-js` `2.112.4` deklaruje runtime `node >=22.0.0`.
Projekt proto od T014 používá stejné minimum v `package.json`, `package-lock.json`
a `README.md`. Lokální vývoj i CI již používají Node.js 24. Nejde o změnu
dependency ani její verze, pouze o narovnání runtime kontraktu podle skutečně
instalovaného balíčku.

## IMPLEMENTATION OPEN QUESTION — F1-OQ-01

**Konflikt:** Aktuálně instalovaný `typescript` `7.0.2` je mimo peer rozsah `>=4.8.4 <6.1.0` balíčků `typescript-eslint`, které používá `eslint-config-next` `16.3.2`. NPM proto při instalaci hlásí peer-dependency warning. Tento stav není vhodný pro schválený F1 Quality Gate, protože lint tooling nemá deklarovanou kompatibilitu.

**Dotčené dokumenty:** `IMPLEMENTATION_PLAN.md` v1.0 (TypeScript, ESLint/Next.js baseline), F1 Master Prompt §6 a `TECHNICAL_ARCHITECTURE.md` v1.1 (Next.js + TypeScript).

**Dopad:** Stack Next.js + React + TypeScript se nemění, ale konkrétní verzi TypeScriptu je nutné zarovnat s deklarovaně podporovaným rozsahem linteru před uzavřením F1.

**Stav:** APPROVED / RESOLVED

**Schválená varianta:** TypeScript `6.0.3`.

**Důvod:** Kompatibilita s `typescript-eslint` / `eslint-config-next` a odstranění současných F1 Quality Gate blockerů.

**Implementace:** Implementováno v T003 včetně odstranění nepotřebného `baseUrl` a TypeScript 6 kompatibility `sanitizeContext`.

## T031-DEP-01 — Next.js security advisory remediation — 28. 11. 2026

Na `origin/main` `46948211e3798db187108168afe75ca4256703b3` byly přímé
závislosti `next` a `eslint-config-next` ve verzi `16.4.2`. Oficiální Next.js
security release a GitHub Advisory Database uvádějí první opravenou verzi
`16.4.5` pro sedm listopadových advisories. Pro projekt se volí `16.4.6`,
nejnovější ověřená stabilní verze řady `16.4`, kterou aktuální `npm audit`
doporučuje jako bezpečný fix; toto vydání navíc obsahuje zpětně převzaté opravy
chyb. Oba balíčky zůstávají sjednocené na přesné verzi `16.4.6`.

React/React DOM (`19.2.8`), ESLint (`9.39.5`), TypeScript (`6.0.3`) a Node.js
runtime se nemění. Next.js `16.4.6` deklaruje Node.js `>=20.9.0` a React / React
DOM `^19.0.0`; CI i lokální prostředí používají Node.js 24. Podrobné advisory,
dopad na aplikaci, baseline a validační výsledky jsou v
[`docs/T031_DEP_01_NEXTJS_SECURITY.md`](T031_DEP_01_NEXTJS_SECURITY.md).

Nejde o major upgrade, novou dependency, override, aplikační refactoring ani
Supabase změnu. `npm audit fix --force` nebyl použit. Plný audit po změně
zachovává samostatný, již existující moderate nález v transitive ESLint /
TypeScript-ESLint vývojovém řetězci; produkční audit je bez nálezů. Jeho další
aktualizace není součástí tohoto ticketu.

### T031-GATE-02 follow-up — vývojový minimatch advisory — 30. 11. 2026

Rozsah T031-GATE-02 zahrnuje také zbývající development-only GHSA-g3hv-75wg-m249.
Použitý kompatibilní `npm audit fix` mění pouze `package-lock.json`: transitivní
`typescript-eslint` se aktualizuje na `8.74.0` a `minimatch` na `11.0.9`.
Nevzniká nová přímá ani produkční dependency, major override ani změna
`package.json`. `npm ci` nad upraveným lockfile, plný i produkční audit hlásí
0 advisories. ESLint, TypeScript, 420 unit testů a Prettier prošly lokálně;
produkční build a E2E čekají na CI nového přesného PR HEAD, protože lokální
Docker/Supabase služba není dostupná. První linuxový CI pokus odhalil, že
Windows regenerace odstranila dva volitelné `@emnapi` záznamy potřebné pro
Linux `npm ci`; oba záznamy jsou zachovány z původního validního lockfile a
nový přesný CI běh je nutný. Tato revize nahrazuje dřívější odklad minimatch
opravy v rámci T031-DEP-01; merge nadále vyžaduje owner review.

### MASTER 04 follow-up — vývojové advisories cross-spawn/ws — 4. 12. 2026

Lokální úplný npm audit po čistém npm ci nad main d70b3c7 nově zachytil
development-only cross-spawn 7.0.6 (přes ESLint) a ws 8.21.3 (přes jsdom).
GitHub Reviewed advisories uvádějí opravené verze cross-spawn 7.1.0 a ws
8.23.0: [GHSA-ghv9-86vm-4v8m](https://github.com/advisories/GHSA-ghv9-86vm-4v8m),
[GHSA-m6qr-m48x-3xhh](https://github.com/advisories/GHSA-m6qr-m48x-3xhh),
[GHSA-37g9-w4hg-h9qr](https://github.com/advisories/GHSA-37g9-w4hg-h9qr).
Kompatibilní npm audit fix --package-lock-only aktualizoval existující tranzitivní
balíčky na cross-spawn 7.1.2 a ws 8.23.1 bez --force; package.json, přímé a
produkční dependencies se nemění. Dva validní volitelné @emnapi záznamy pro
Linux/WASM byly zachovány z původního lockfile.

Čistý npm ci po úpravě dokončil instalaci a úplný audit se změnou lockfile hlásí
0 zranitelností. npm audit --omit=dev také hlásí 0. Lokálně prošly
format:check, lint, typecheck, 436 unit testů, dependency audit a secret scan.
Exact-head CI běh [#47368255249](https://github.com/VTCREATIVEstudio/SPARTA-Sosnov-/actions/runs/47368255249)
skončilo SUCCESS; oba syntetické DB/Auth/Storage recovery joby v běhu
[#47368255103](https://github.com/VTCREATIVEstudio/SPARTA-Sosnov-/actions/runs/47368255103)
také PASS. Post-merge CI na main SHA 501a21c skončilo SUCCESS pod ID
[#47370930043](https://github.com/VTCREATIVEstudio/SPARTA-Sosnov-/actions/runs/47370930043).
Supabase Preview workflow check byl SKIPPED, nikoli PASS; úplná hostovaná
recovery a Auth/Storage/RLS zůstávají NOT VERIFIED. Toto je oprava existujících
vývojových závislostí, nikoli nová dependency nebo runtime změna.
