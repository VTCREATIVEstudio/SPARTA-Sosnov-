# T031-DEP-01 — Next.js security advisory remediation

**Stav:** READY FOR OWNER MERGE REVIEW — Draft PR #71 je otevřen; CI `verify` prošlo na implementačním commitu `86f36b44ec9fc4524ce0ef55abdd040ba523deb8`. Po této zprávě následuje dokumentační commit a jeho vlastní CI ověření.
**Datum:** 28. 11. 2026
**Základ:** `origin/main` `46948211e3798db187108168afe75ca4256703b3` (#68)
**Izolovaná větev:** `codex/t031-dep-01-nextjs-security`

## Souhrn

Na výchozím `main` byly přímé závislosti `next` a `eslint-config-next` ve verzi
`16.4.2`. Plný npm audit na tomto stavu identifikoval sedm Next.js advisories;
všechny se týkají verzí zahrnujících `16.4.2`. První opravená Next.js verze je
`16.4.5`. Aktualizace používá `16.4.6`, kterou dnešní audit doporučil jako fix
a která zůstává v současné major/minor řadě.

`16.4.2` také při baseline `next build` ukončilo build explicitním
`SecurityFatalError` s doporučením aktualizovat Next.js. Po opravě je nutné
potvrdit, že tato bezpečnostní gate zmizela a aplikace projde produkčním buildem.

## Advisory

| CVE | GHSA | Závažnost | Dotčené Next.js verze | Opraveno od |
|---|---|---|---|---|
| CVE-2026-119790 | [GHSA-mfr8-8qww-v76h](https://github.com/advisories/GHSA-mfr8-8qww-v76h) | GitHub: Moderate; Next.js blog: High | `>=16.3.0 <=16.4.4` | `16.4.5` |
| CVE-2026-119351 | [GHSA-vc7v-qv4w-wrv8](https://github.com/advisories/GHSA-vc7v-qv4w-wrv8) | Moderate | `>=16.2.0 <=16.4.4` | `16.4.5` |
| CVE-2026-119349 | [GHSA-rhh4-g77r-r9qj](https://github.com/advisories/GHSA-rhh4-g77r-r9qj) | Moderate | `>=16.0.0 <=16.4.4` | `16.4.5` |
| CVE-2026-119350 | [GHSA-vvgp-ww4w-46vf](https://github.com/advisories/GHSA-vvgp-ww4w-46vf) | Moderate | `>=16.4.0 <=16.4.4` | `16.4.5` |
| CVE-2026-119348 | [GHSA-pc58-hwjq-p385](https://github.com/advisories/GHSA-pc58-hwjq-p385) | Moderate | `>=16.0.0 <=16.4.4` | `16.4.5` |
| CVE-2026-119346 | [GHSA-f3mh-rxg3-f5g2](https://github.com/advisories/GHSA-f3mh-rxg3-f5g2) | Moderate | `>=16.0.0 <=16.4.4` | `16.4.5` |
| CVE-2026-119347 | [GHSA-7qx7-33qx-rqx2](https://github.com/advisories/GHSA-7qx7-33qx-rqx2) | Moderate | `>=16.0.0 <=16.4.4` | `16.4.5` |

The GitHub Advisory Database classifies CVE-2026-119790 as Moderate while the
upstream Next.js security release describes the same cross-tenant cache issue
as High. The discrepancy is preserved here; the security update is justified
under the higher vendor rating as well.

The November 2026 upstream release reports that these fixes were shipped in
Next.js `16.4.5` (Active LTS) and `15.5.29` (Maintenance LTS). Version `16.4.6`
is the same supported `16.4` line and includes further backported bug fixes.

## Applicability and operational impact

- The project uses `unstable_cache` in its public data layer, but repository
  search found no `use cache` directive and `next.config.ts` does not enable
  `cacheComponents`. The cache disclosure / poisoning advisories that require
  Cache Components and `use cache` are therefore not directly reachable in the
  current configuration.
- The app uses the built-in Next.js image optimizer and allows remote images
  from the configured public Supabase Storage path. `dangerouslyAllowSVG` is
  not enabled; the SVG advisory describes a bypass of the default rejection.
  Whether an attacker-controlled SVG can enter that allowlisted path and the
  precise production image backend behavior are not verified here, so this
  route is treated as conditionally reachable rather than dismissed.
- Repository search found no application route handler or Edge runtime route
  that sets cookies or forwards fetched `Response` objects unchanged. The
  corresponding route-specific advisories were not matched to an application
  handler in this source snapshot.
- The fallback-shell advisory requires Cache Components in a self-hosted
  `next start` setup; this project does not enable Cache Components. A live
  deployment topology and current production configuration were not inspected
  or changed by this ticket.
- No Supabase project, database, migration, Storage object, deployment or Vercel
  setting was changed. Next.js continues to declare Node.js `>=20.9.0` and React
  / React DOM `^19.0.0`; project CI uses Node 24 and direct React packages stay
  at `19.2.8`. Vercel documents Node.js 24 as its current default and supports
  major-version runtime selection; this dependency-only update does not alter
  its runtime configuration. The CI result, not this compatibility check,
  determines build compatibility.

Exploitability is not claimed for any route without a matching code path and
necessary runtime conditions. The package-level advisory remains sufficient
reason to move off the affected version, and build-time security blocking makes
the current Next.js version operationally unsuitable for a successful build.

## Dependency decision

| Package | Before | After | Reason |
|---|---:|---:|---|
| `next` | `16.4.2` | `16.4.6` | Patched at `16.4.5`; `16.4.6` is the audit-recommended current patch in the same line. |
| `eslint-config-next` | `16.4.2` | `16.4.6` | Keep the Next-aware lint rules and their `@next/eslint-plugin-next` on the same release as the framework. |
| `react`, `react-dom` | `19.2.8` | unchanged | Compatible with Next's declared `^19.0.0` peer range. |
| `eslint` | `9.39.5` | unchanged | Satisfies `eslint-config-next@16.4.6` peer requirement `>=9.0.0`. |
| `typescript` | `6.0.3` | unchanged | No version-16.4.6 compatibility change required. |

Node.js was `24.13.0` locally; the repository CI workflow uses Node.js 24. No
major dependency upgrade, new direct dependency, override, or broad `npm audit
fix` was used. `npm audit fix --force` was not used.

## Baseline checks before the update

The baseline was installed with `npx npm@11.17.0 ci` on Node.js `24.13.0`.

| Check | Baseline result |
|---|---|
| Full `npm audit` | FAIL by design: 8 Moderate package findings, including 7 Next.js advisories and a separate transitive ESLint / TypeScript-ESLint `minimatch` advisory cluster; 0 High / Critical. |
| `npm audit --omit=dev --audit-level=high` | Exit 0, but JSON showed one Moderate Next.js finding. |
| Lint | PASS. |
| Typecheck | PASS. |
| Unit/component tests | 57 files passed, 1 skipped; 420 tests passed, 6 skipped. |
| Secret scan | PASS. |
| Production build | FAIL after compilation and route generation: Next.js `16.4.2` stopped at `SecurityFatalError` because the installed version is affected by a known security vulnerability. |
| Format check | Default Windows checkout check reported 237 files. Git records these files as LF and `core.autocrlf=true` checks them out as CRLF; the same baseline passes Prettier with `--end-of-line crlf`. This is a local line-ending mismatch, not a formatting rewrite in this task. |

## Post-update validation

The dependency lockfile was cleanly installed with `npx npm@11.17.0 ci`.

| Check | Post-update result |
|---|---|
| Full `npm audit` | Exit 1 with 7 Moderate findings in the pre-existing development ESLint / TypeScript-ESLint chain (`minimatch`, GHSA-g3hv-75wg-m249); 0 High / Critical. No Next.js advisory remains. These findings were present in the baseline and are outside this Next.js-only update. |
| `npm run security:dependencies` (`npm audit --omit=dev --audit-level=high`) | PASS, 0 vulnerabilities. |
| Prettier | PASS using `npm run format:check -- --end-of-line crlf` to account for this Windows worktree's CRLF checkout. The default command reports EOL-only differences across existing files. |
| Lint | PASS. |
| Typecheck | PASS. |
| Unit/component tests | 57 files passed, 1 skipped; 420 tests passed, 6 skipped. Same totals as baseline. |
| Production build | PASS with Next.js `16.4.6`, `SITE_URL=http://127.0.0.1:3000` and empty public Supabase config. The baseline `SecurityFatalError` is gone; route generation completed. |
| E2E | Bez `SITE_URL` a testovacích Supabase proměnných nešlo aplikaci spustit; po jejich doplnění, ale stále bez DB, původní běh skončil 30 passed / 19 failed kvůli chybějícím testovacím datům. Příčina nebyla regresí Next.js. Následně byly migrace a schválená syntetická `supabase/seed.sql` spuštěny v izolovaném projektu Supabase na portech 64320–64329; s `SITE_URL=http://127.0.0.1:3000`, URL a publishable klíčem této instance prošlo všech 49 scénářů (36,2 s). Produkční ani původní checkoutová Supabase instance nebyly použity. |
| Secret scan | PASS (`npm run security:secrets`). |
| Database tests | GitHub CI PASS: database and RLS tests, DB lint/advisors, T029 snapshots and Storage/PostgREST contract checks. Local E2E fixture used only synthetic migration/seed data. |
| `git diff --check` | PASS. |

### GitHub CI

Draft PR [#71](https://github.com/VTCREATIVEstudio/SPARTA-Sosnov-/pull/71)
proti `main`; CI run
[46161530297](https://github.com/VTCREATIVEstudio/SPARTA-Sosnov-/actions/runs/46161530297)
prošel jako `verify: PASS` za 8m44s na implementačním HEAD
`86f36b44ec9fc4524ce0ef55abdd040ba523deb8`. Formátování, lint, typecheck,
unit/component testy, produkční dependency audit, secret scan, build, Supabase
synthetic DB/RLS kontroly a standardní i ticketové E2E kroky skončily PASS.
Vercel status byl `pass` s poznámkou `Canceled by Ignored Build Step`; Preview
build se tedy neprovedl. Produkční deployment neproběhl. Dokumentační commit
po tomto CI běhu vyvolá nové ověření přesného finálního HEAD.

## Zbývající vývojové advisory

`npm audit` hlásí sedm Moderate záznamů, ale všechny ukazují na jediný
[GHSA-g3hv-75wg-m249](https://github.com/advisories/GHSA-g3hv-75wg-m249) /
CVE-2026-118764 pro `minimatch`. GitHub Advisory Database / npm rozsah je
`>=7.0.0 <11.0.1`; upstream advisory uvádí reprodukovaně zasaženou verzi
`10.2.6`. Opraveno od `11.0.1`. Sedm záznamů v auditním stromu jsou transitivní uzly
`minimatch`, `@typescript-eslint/typescript-estree`, `parser`, `type-utils`,
`utils`, `eslint-plugin` a zastřešující `typescript-eslint`; nejde o sedm
nezávislých CVE. Všechny jsou development-only pod
`eslint-config-next > typescript-eslint` a z produkčního auditu jsou vyloučeny.

Mechanismus vyžaduje zpracování útočníkem ovládaného glob patternu; v aplikaci
se tato závislost používá při lintování/build tooling, ne v runtime požadavků.
Praktický produkční dopad je proto nízký, ale CI/build prostředí má omezenou
expozici, pokud zpracuje útočníkem ovlivnitelný pattern. Odložení do samostatného
úkolu je přijatelné při zachování produkčního auditu bez nálezů a při standardním
review změn spouštěných v CI.

Doporučení: samostatný, cílený update `typescript-eslint` toolchainu. Pouze
read-only `npm audit fix --dry-run` navrhl přejít na rodinu
`typescript-eslint@8.74.0` a `minimatch@11.0.9`, s přidáním a odebráním
transitivních balíčků. Tento návrh nebyl aplikován. Před přijetím ověřit ESLint,
TypeScript type-aware pravidla a kompletní CI. Neprovádět plošný ESLint major
upgrade ani major override `minimatch` bez kompatibilitního testu.

E2E s výchozím `origin/main` a totožnou izolovanou syntetickou fixture: první
spuštění Next.js 16.4.2 skončilo bezpečnostní stopkou frameworku ještě před
Playwrightem; opakované spuštění pak dokončilo 48/49 scénářů. Jediné selhání
bylo v mobilní klávesnicové navigaci (`aria-expanded` zůstalo `false` po Enter).
Aktualizovaná větev se stejnou fixture dokončila 49/49. Protože aplikace a E2E
kód jsou stejné, baseline selhání je zaznamenáno jako dosud nevysvětlený
nestabilní/behaviorální rozdíl, nikoli jako regrese zavedená aktualizací.

Lokální testy aplikace a bezpečnostní kontroly jsou splněny. Commit a Draft PR
jsou vytvořené; po reportovacím commitu je nutné potvrdit CI na přesném finálním
HEAD. `npm audit fix --force` nebyl použit. Nevznikla žádná migrace, změna
Vercel konfigurace ani produkční deployment.

## Changed files

- `package.json` — exact versions of `next` and `eslint-config-next` only.
- `package-lock.json` — matching Next.js, ESLint/TypeScript-ESLint and
  `minimatch` updates, retaining optional platform packages for Linux and Windows.
- `docs/DEPENDENCY_DECISIONS.md` — decision log.
- `docs/T031_DEP_01_NEXTJS_SECURITY.md` — advisory and validation report.

## Remaining risks and integration order

- The public image optimization route uses an allowlisted Supabase Storage
  path. An attacker-controlled SVG in that path and its production image
  backend were not verified, so the SVG advisory's practical exposure remains
  conditional until content/backend evidence is available.
- The remaining development-only `minimatch` advisory is addressed by the
  scoped T031-GATE-02 follow-up. A lockfile-only compatible update to
  `typescript-eslint@8.74.0` / `minimatch@11.0.9` was added. Full and production
  audits, lint, typecheck, 420 unit tests, Prettier and secret scan pass locally.
  The first CI install found two optional `@emnapi` lock records missing after
  Windows regeneration; those Linux-required records were restored and `npm ci`
  passes locally. CI for the corrected exact HEAD must still verify the build
  and E2E; local Docker was unavailable. No direct/runtime dependency,
  application code, database migration or Vercel configuration changed.
- Review this narrow Next.js security change before PR #70 because the baseline
  build stopped on Next's security fatal. PR #70 modifies the CI workflow and
  database ACL migrations but not the same package files; it remains untouched.
  If #70 merges first, rebase this branch on the new `main` and rerun all checks
  without editing #70.

## Sources

- [Next.js November 2026 Security Release](https://nextjs.org/blog/november-2026-security-release)
- [Next.js v16.4.5 release](https://github.com/vercel/next.js/releases/tag/v16.4.5)
- [Next.js v16.4.6 release](https://github.com/vercel/next.js/releases/tag/v16.4.6)
- [Vercel supported Node.js versions](https://vercel.com/docs/functions/runtimes/node-js/node-js-versions)
- Individual GitHub advisories linked in the table above.
