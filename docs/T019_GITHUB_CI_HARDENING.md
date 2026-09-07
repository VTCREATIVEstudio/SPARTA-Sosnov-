# T019 — GitHub & CI hardening

## Metadata

- ID: `T019`
- Fáze: Git / CI
- Priorita: `P1`
- Stav: `DONE`
- Větev: `codex/t019-github-ci-hardening`
- Cílová větev: `main`
- Pull Request: #14 — `T019: GitHub & CI hardening`

## Cíl

Zpevnit procesní Git/Codex governance a GitHub Actions CI bez změny aplikační
funkcionality, databáze, závislostí nebo secrets. Repository settings byly
změněny až ve schváleném post-merge follow-upu.

## Implementovaný rozsah

### Main branch policy

- `main` je procesně read-only;
- Codex nesmí implementovat, commitovat ani pushovat přímo do `main`;
- každá změna vzniká v samostatné `codex/*` větvi z aktuálního `main`;
- každá změna vstupuje do `main` pouze přes Pull Request;
- `CI / verify` musí být před merge ve stavu **PASS**;
- **PASS** v CI není samo o sobě oprávnění k merge;
- merge vyžaduje explicitní schválení vlastníka;
- force push do `main` je zakázán a historie `main` se nepřepisuje.

### GitHub Actions hardening

- workflow zůstává pojmenované `CI` a zachovává job ID `verify`;
- triggery zůstávají `pull_request` a `push` do `main`;
- oprávnění zůstává omezené na `contents: read`;
- `actions/checkout` používá pinned full-length SHA pro `v7.0.1` a
  `persist-credentials: false`;
- `actions/setup-node` používá pinned full-length SHA pro `v7.0.0`;
- `supabase/setup-cli` používá pinned full-length SHA pro `v3.0.0`, přičemž
  Supabase CLI zůstává na verzi `2.116.0`;
- runner je explicitně `ubuntu-24.04`;
- job `verify` má `timeout-minutes: 20`;
- workflow-level concurrency používá pro Pull Request stabilní ref, takže ruší
  jeho zastaralý běh, a pro každý push do `main` unikátní `github.run_id`, takže
  se `main` běhy navzájem neruší ani nenahrazují.

Syntaxe concurrency byla ověřena proti aktuální oficiální dokumentaci GitHub
Actions. Zadané SHA byly ověřeny proti release tagům v oficiálních repozitářích
jednotlivých Actions.

## Zachovaná Quality Gate

Workflow nadále bez `continue-on-error` obsahuje:

- `npm ci`;
- format check;
- lint;
- typecheck;
- unit/component testy;
- dependency audit;
- secret scan;
- build bez Supabase public env;
- missing-env smoke;
- Supabase start;
- Storage access smoke;
- production build;
- public bundle secret scan;
- database lint;
- database advisors;
- RLS/database testy;
- instalaci Playwright browseru;
- E2E.

## Mimo rozsah

Implementační Pull Request T019 nemění frontend, UI, databázi, migrace, RLS,
seed, Supabase produkci, Node major, Supabase CLI `2.116.0`, package
dependencies, hosting, secrets, GitHub repository settings ani historické
větve. Po merge byla změněna pouze dvě níže doložená repository settings.

## Ověření

Lokální kontroly 7. 9. 2026:

- cílený Prettier pro změněné soubory s Windows EOL postupem: **PASS**;
- `npm run format:check`: **FAIL — existující Windows CRLF baseline**; kontrola
  označila 69 nezměněných aplikačních souborů mimo T019, proto nebyl rozsah
  rozšířen hromadným přeformátováním;
- `npm run lint`: **PASS**;
- `npm run typecheck`: **PASS**;
- `npm test`: **PASS — 53 testů**, tři volitelné testy **SKIPPED**;
- `npm run security:dependencies`: **PASS — 0 zranitelností**;
- `npm run security:secrets`: **PASS**;
- `SITE_URL=http://127.0.0.1:3000 npm run build`: **PASS**; bez povinného
  lokálního `SITE_URL` build podle existujícího env kontraktu nejprve selhal.

Statická kontrola workflow potvrdila všechny požadované Quality Gate kroky,
pinned full-length SHA s release komentáři, `persist-credentials: false`, runner,
timeout, permissions, triggery a absenci `continue-on-error`.

Definitivní gate GitHub `CI / verify` byla splněna před merge i po merge na
`main`. Úspěšné CI samo o sobě merge neopravňovalo; merge následoval až po
explicitním schválení vlastníka.

## Manuální GitHub Settings follow-up

Po squash merge a úspěšném post-merge `CI / verify` na `main` byly na základě
explicitního schválení vlastníka provedeny a ověřeny tyto kroky:

1. `Require actions to be pinned to a full-length commit SHA`: **zapnuto**;
2. ruleset `SPARTA SOSNOVÁ`: **Active**, target `Default`, jeden skutečný cíl
   `main`;
3. skutečný enforcement: **Not enforced** — GitHub uvádí, že rulesety se na
   tomto private repository nezačnou vynucovat bez GitHub Team organization
   account.

Jiná administrátorská GitHub nastavení nebyla změněna.

## Closeout

- squash merge PR #14:
  `02343e2b3a5c147ce8c08fa0080e0338b8b8d236`;
- finální PR `CI / verify` `34110620850`: **PASS**;
- post-merge `CI / verify` `34111617820` na `main` a přesném merge SHA:
  **PASS**;
- GitHub Settings follow-up: **proveden a ověřen**;
- výsledný stav: `T019 = DONE`.
