# T014 — Completion report

## ID a stav

- Ticket: `T014`
- Oblast: krok 4 — datová a aplikační vrstva
- Stav: `REVIEW`
- Větev: `codex/t014-data-application-layer`
- Výchozí revize: `origin/main` na merge commitu `f70ed7f`

## Shrnutí

T014 přidává server-only datovou vrstvu nad existujícím Supabase schématem.
Veřejné dotazy validují vstupy i databázové odpovědi, vybírají pouze potřebná
pole, vracejí bezpečné DTO a používají omezené deterministické stránkování.
Auditní služba zapisuje append-only záznam až po ověření identity aktéra z
claims. T014 nemění databázové schéma, RLS, Storage ani vzdálená data.

## Změněné soubory

- `AGENTS.md` — Next.js 16 automaticky doplnil závazná pravidla pro agenty.
- `README.md` — aktuální stav projektu, runtime, env a příkazy.
- `data-access/matches.ts` — plný veřejný match repository a DTO.
- `docs/DEPENDENCY_DECISIONS.md` — zdůvodnění minima Node.js 22.
- `docs/TICKETS.md` — T014 ve stavu `REVIEW`.
- `CURRENT_STATE.md` — skutečný stav T014 a ověřovací důkazy.
- `next-env.d.ts` — soubor automaticky regenerovaný Next.js 16.
- `package.json`, `package-lock.json` — runtime `node >=22.0.0`.
- `vitest.config.mts` — testovací alias pro `server-only`.

## Přidané soubory

- `data-access/articles.ts`
- `data-access/audit.ts`
- `data-access/competitions.ts`
- `data-access/events.ts`
- `data-access/galleries.ts`
- `data-access/partners.ts`
- `data-access/site.ts`
- `data-access/standings.ts`
- `data-access/teams.ts`
- `features/media/public-media.ts`
- `lib/application/contracts.ts`
- `lib/application/errors.ts`
- `tests/integration/data-access.test.ts`
- `tests/integration/supabase-public-contracts.test.ts`
- `tests/stubs/server-only.ts`
- `tests/unit/application-contracts.test.ts`
- `tests/unit/audit-contracts.test.ts`
- `supabase/.gitignore`
- `docs/T014_DATA_APPLICATION_LAYER.md`
- `docs/T014_COMPLETION_REPORT.md`

Odstraněné soubory: žádné.

## Kontroly

| Kontrola | Výsledek |
|---|---|
| `npm ci` | PASS; 461 balíčků, 0 zranitelností |
| cílený Prettier pro soubory T014 | PASS |
| `npx prettier --check . --end-of-line auto` | PASS |
| `npm run format:check` | FAIL lokálně; 9 dříve existujících CRLF souborů |
| `npm run lint` | PASS |
| `npm run typecheck` | PASS |
| `npm test` | PASS; 23 testů, 3 volitelné remote testy přeskočeny bez env |
| remote public contract test | PASS; 3/3, read-only, publishable key |
| `npm run build` | PASS; Next.js 16.3.2 |
| `npm run security:dependencies` | PASS; 0 zranitelností |
| `npm run security:secrets` | PASS |
| `npm run test:e2e` | PASS; 1/1 Chromium smoke |
| `git diff --check` | PASS; pouze informační LF/CRLF warningy |

Lokální `npm ls --depth=0` skončilo kódem 0. Npm zobrazuje dva platformní
neuzamčené pomocné balíčky Sharp (`@emnapi/runtime` a `@img/sharp-wasm32`) jako
`extraneous`; vznikly při lokální instalaci/build procesu a nemění manifest ani
lockfile.

## Bezpečnost

- Admin Supabase client je importován pouze v `server-only` auditním modulu.
- Aktér auditu není převzat ze vstupu; získává se z `auth.getClaims()`.
- Auditní metadata odmítají tokeny, klíče, cookies, hesla, autorizační údaje a
  vnořené payloady.
- Veřejná DTO neobsahují originální názvy souborů, upload aktéra, interní
  poznámky ani serverový secret.
- Vzdálené ověření bylo pouze čtecí. Nebyla spuštěna migrace ani zápis dat.

## Známé problémy a omezení

- Standardní Prettier kontrola na tomto Windows checkoutu rozlišuje CRLF v devíti
  dříve existujících souborech. Přepis těchto nesouvisejících souborů není součástí
  T014; obsahová kontrola s `--end-of-line auto` prochází.
- Docker runtime není na pracovním počítači dostupný. Proto nebyly znovu spuštěny
  lokální DB/RLS testy; T014 nemění schéma a poslední F2 PR CI má 89/89 pgTAP
  testů PASS.
- Cílový projekt nemá publikované články ani galerie. Jejich neprázdné detailní
  DTO proto nebylo možné ověřit bez nepovoleného vložení umělých dat.
- Capability guardy budoucích CMS mutací jsou výslovně mimo T014. Každá budoucí
  mutace musí ověřit capability před voláním auditní služby.

## Dokumentace

Aktualizovány `README.md`, `CURRENT_STATE.md`, `docs/TICKETS.md`,
`docs/DEPENDENCY_DECISIONS.md` a detail T014. Tento report je závěrečný důkaz pro
review; neznamená schválení merge ani zahájení další fáze.

## Doporučený další krok

Provést uživatelský review T014. Po výslovném schválení vytvořit soustředěný
commit a případně Pull Request. Bez tohoto schválení nepokračovat do dalšího
ticketu ani do administrace/CMS.
