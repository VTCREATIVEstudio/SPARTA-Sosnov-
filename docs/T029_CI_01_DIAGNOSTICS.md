# T029-CI-01 — Post-merge CI diagnostika

**Datum ověření:** 23. 10. 2026

**Rozsah:** read-only analýza CI runu a cílená oprava E2E testu `/hraci`. Bez
změn aplikační logiky, databáze, migrací, Storage, hostingu nebo produkce.

## Ověřený CI stav

- `main` při auditu: `c8c6661e50415c5bc43115d8d73f58c6de958429`.
- GitHub Actions run `39890007172`, attempt 1, skončil neúspěchem v kroku
  `T024 public match E2E`; obecné E2E před ním vykázalo 48/48 PASS.
- Attempt 1 spustil T024 fixture `tests/e2e/fixtures/t024-public-api.mjs`,
  jehož `server.listen(54330, "127.0.0.1")` skončil `EADDRINUSE`. T024 webServer
  proto nedosáhl vlastních browser testů. Následující E2E kroky byly přeskočeny.
- Předchozí CI run `39886445240` na předchozím `main` `4910c149…` prošel T024.
  Mezi těmito SHA jsou pouze dokumentační změny z PR #42; testovací konfigurace,
  fixture, procesní lifecycle ani aplikační kód se nezměnily.
- Opakování téhož runu (`39890007172`, attempt 2) na stejném SHA skončilo
  **SUCCESS**: obecné E2E 48/48, T024 10/10, missing-environment E2E a T025,
  T026, T027, T028 PASS. Kompletní pořadí kroků a závěry jsou dostupné v
  [GitHub Actions runu](https://github.com/VTCREATIVEstudio/SPARTA-Sosnov-/actions/runs/39890007172).

## Diagnóza kolize portu 54330

Workflow `.github/workflows/ci.yml` provádí E2E sady sekvenčně. Obecná sada
poslouchá na portu 3000; jediným repozitářovým listenerem portu 54330 je T024
fixture. Playwright T024 konfigurace spouští tuto fixture a
`scripts/start-t024-dev.mjs`; fixture má handlery SIGINT/SIGTERM pro uzavření
serveru a startovací skript ukončuje Next child proces a obnovuje dočasně
změněné konfigurační soubory. CI záznam však neobsahuje PID ani diagnostiku
předchozího listeneru. Neúspěšný upload artifactu `test-results/` neposkytl
procesní důkaz.

Je proto potvrzeno pouze to, že při prvním pokusu byl port obsazen před
úspěšným bindem T024 fixture. Vlastník portu ani důvod jeho přítomnosti nejsou
z logu zjistitelné (**UNKNOWN**); nelze tvrdit, že šlo o konkrétní osiřelý
proces. Stejný SHA při opakování prošel bez kolize a bez změny konfigurace.
Klasifikace: **nereprodukované přechodné selhání**, bez důkazu regrese Next.js
16.4.2 či dlouhodobého problému. Při recidivě je potřeba zachytit listener/PID
na runneru před startem T024; zatím nebyla přidána spekulativní změna portu,
timeoutu ani lifecycle.

## Hydration warning na `/hraci`

V obou pokusech obecné E2E logovalo React hydration mismatch v
`components/players/players-content.tsx` na `<h3>{player.displayName}</h3>`.
Rozdíl `Michal Podroužek` versus dlouhý řetězec `M` odpovídá testu v
`tests/e2e/players.spec.ts`: po `page.goto("/hraci")` test přepisoval
`textContent` SSR nadpisu přímo přes DOM před zaručeným dokončením hydratace.
To soupeřilo s Reactem spravovaným stromem; test běžel dál a ověřoval následný
layout, takže samotný zelený počet testů warning nezneplatňuje.

T029-CI-01 odstraňuje přepis Reactem spravovaného nadpisu. Test nyní ověřuje na
skutečné stránce CSS kontrakt `overflow-wrap: anywhere` a stávající absenci
horizontálního overflow na mobilech 320 a 390 px. Pro zachování scénáře dlouhého
jména používá klon karty připojený mimo Reactem spravovaný strom; syntetický text
se tak nepere s hydratací aplikace. Aplikační komponenta ani styly se nemění.
Lokální Playwright běh `tests/e2e/players.spec.ts` po úpravě prošel 9/9 a
hydration mismatch v jeho výstupu nebyl. CI run PR #44 `39892491715` na headu
`1e8005d10f00f17e7bc4ea3ddaeb7d81b7ccaa5c` skončil **SUCCESS** za 18m04s:
obecné E2E 48/48, T024 10/10, missing-environment E2E a T025–T028 PASS.
Prohledání úplného logu tohoto běhu nenašlo `Hydration failed`,
`Hydration mismatch` ani `EADDRINUSE`.

CI run `39903559133` na přesném PR headu
`3ab5025749e44dbcc5d88b94aecee988feb50d00` skončil **SUCCESS**. Potvrdil obecné
E2E 48/48, T024 10/10, missing-environment E2E a T025–T028 PASS. Úplný log
tohoto běhu neobsahuje `Hydration failed`, `Hydration mismatch` ani
`EADDRINUSE`. Jde o ověření headu před aktuálním review reworkem; nová CI pro
review opravy je uvedena u PR #44.

## Výsledek a omezení

- Portová kolize: první pokus fail, opakovaný pokus PASS; PID a důvod zůstávají
  nedoložené.
- Hydration mismatch: reprodukovatelný testový race, cíleně opraven v E2E testu;
  na ověřeném headu `3ab5025` se v lokálním Playwright výstupu ani CI logu
  neopakoval. Review oprava zachovává zděděnou hodnotu `overflow-wrap` na
  odpojené testovací kartě a znovu ověřuje skutečné zalomení dlouhého jména.
- Žádný produkční zásah, DB změna, migrace, Storage operace ani deployment.
- Nové CI neprokazuje, že se portová kolize už nikdy nemůže objevit.
