# ADMIN FINAL — validační a release runbook

## Stav kandidáta

- Zdroj: origin/main na SHA `4afe573bbbcac0817100da89483ba44294ef1ffb`.
- Větev: `codex/admin-final`, PR [#96](https://github.com/VTCREATIVEstudio/SPARTA-Sosnov-/pull/96) draft/open; základ `4afe573bbbcac0817100da89483ba44294ef1ffb`. Aktuální vzdálený HEAD `bdea0f0abda1395f5b84c397225c599a705128e8`: recovery [#47570675526](https://github.com/VTCREATIVEstudio/SPARTA-Sosnov-/actions/runs/47570675526) PASS; exact-head CI [#47570675551](https://github.com/VTCREATIVEstudio/SPARTA-Sosnov-/actions/runs/47570675551) FAILED v běžném veřejném E2E (52/53) kvůli klávesnicovému testu menu na `/klub` před hydratací. Lokální `networkidle` oprava cíleně 3/3; nový exact-head běh čeká. Starší PASS/FAIL SHA jsou historické.
- Předchozí automatický Vercel deployment `dpl_5NkuRF7dPsKa9gm2QtKQDnQLFWRK` na `db8cf8b` je `CANCELED` kvůli Ignored Build Step. Projekt má SSO `enabled=true`, scope `all`; vlastník nastavil Preview-only `SUPABASE_SECRET_KEY` pro branch `codex/admin-final`, bez čtení hodnoty. Přesný chráněný populated Preview ještě není vytvořen.
- Izolovaný Supabase `hnfzqzcqydrdgcsobbxd` je ACTIVE_HEALTHY, PostgreSQL 17.12; ledger 17/17 a public RLS 34/34. CLI dump/backup 403 požadavky se neopakují. Dřívější helper připojení skončilo autentizační chybou před SQL; příčina zůstává UNKNOWN a žádný dump/staging/manifest nevznikl. EDB PostgreSQL 17.12 podpis, archivní SHA-256 a plný tool tree na P: jsou ověřeny; všech 24 595 položek má omezený chráněný DACL bez reparse points. Helper tento stav fail-closed kontroluje před hashováním a spuštěním klientů; `-VerifyOnly` i nezávislé statické review PASS bez DB spojení. Hostname je owner-reported; port 5432 a `postgres.<project-ref>` potvrzuje dokumentace. Systémový firewall nebyl měněn, host proces nemá OS egress allowlist. Migration #18 zůstává neaplikovaná; checkpoint a hosted DB write nevznikly.
- Owner/ACL a Storage-bajty recovery z MASTER 04 zůstává samostatnou OPEN PRE-RELEASE GATE před MASTER 05. Po upřesnění vlastníka neblokuje merge ADMIN FINAL po splnění jeho vlastních bran. GitHub private/free limit ochrany větví je ACCEPTED LIMITATION, ne PASS.

## Izolace

Lokální Supabase runtime se nespouští; ověření hostované instance probíhá jen proti výslovně určenému projektu `hnfzqzcqydrdgcsobbxd`. CLI 2.118.0 bylo použito pouze pro read-only `db dump --dry-run` a `backups list`; oba endpoints vrátily 403, bez změny DB. Aktivní syntetické runtime brány běží v GitHub Actions jobu s lokální DB/Auth/Storage, example.invalid e-mailem a mail catcherem; syntetické přihlášení se neloguje. Produkce, existující zálohy a původní checkout jsou mimo rozsah.

## Kontrolní pořadí

1. Ověřit, že PR base je main na požadovaném MASTER 04 SHA a head je větev `codex/admin-final`. Zachovat větev. Na kandidátovi je toto ověřeno.
2. Spustit exact-head CI pro aktuální HEAD. Na db8cf8b byl dříve úplný CI PASS. Novější HEAD bdea0f0abda1395f5b84c397225c599a705128e8 má syntetickou recovery run 47570675526 PASS; CI run 47570675551 FAILED v běžném veřejném E2E (52/53), protože keyboard test na /klub poslal Enter před hydratací. Lokálně přidané networkidle čekání prošlo cílený test 3/3; nový exact-head CI musí potvrdit fix. Supabase Preview check SKIPPED není hosted PASS. Veřejné E2E, responsive review a T024–T029 proběhly před mutující ADMIN FINAL suite; po ní již neběžely browser testy veřejné homepage, kterou homepage flow záměrně publikuje synteticky.
3. V CI ověřit 12 testů ADMIN FINAL: 10 doménových datových flow, samostatný klávesnicový tok shellu na 320 px a nový seznamový tok, který vytváří vlastní syntetická data, před screenshotem ověřuje přetečení zavřeného seznamu, pomocí Space editor otevře i zavře, pomocí Enter jej otevře, znovu kontroluje šířku a ukládá screenshoty pro 320/390/768/1024/1440 px. Na `3cec5a0` prvních 11 testů prošlo a selhalo pouze nové seznamové E2E.
4. Prohlédnout artefakt responsive CI na šířkách 320/390/768/1024/1440 px. Běh bdea0f0 má responsive/accessibility krok PASS a artefakt [15953573596](https://github.com/VTCREATIVEstudio/SPARTA-Sosnov-/actions/runs/47570675551/artifacts/15953573596) s 91 soubory; následné veřejné E2E selhalo, takže celý run není PASS. Nové seznamové screeny z ADMIN FINAL E2E v tomto běhu nevznikly. Po novém CI vizuálně zkontrolovat všechny nové seznamové screenshoty, login/dialog a porovnat 15 referencí.
5. Před hosted migration #18 dokončit obnovitelný checkpoint na P:. Baseline 17/17 a RLS 34/34 je read-only potvrzena. Native EDB klienti mají ověřený podpis/SHA-256; celý tool tree (24 595 položek) byl ověřen bez reparse points a převeden na chráněné DACL. Helper nyní před použitím fail-closed kontroluje DACL celého stromu; nový `-VerifyOnly` a nezávislé statické review PASS bez DB spojení. Nyní je nutný skrytý lokální vstup hesla vlastníkem. Používá pevně určený Session Pooler host, TLS verify-full a dočasný PGPASSFILE s chráněným DACL; Docker slouží pouze pro offline restore smoke s `--network none`. Systémový firewall se neměnil; proces nemá OS egress allowlist. Po vytvoření ověřit cestu, SHA-256 a `RESTORE_SMOKE`. Dump vynechává role passwords a neověřuje owner/ACL parity, která zůstává samostatnou OPEN PRE-RELEASE GATE. Teprve po checkpointu lze aplikovat pouze migration #18 a ověřit ledger 18/18, schema, RLS/grants, advisors a testy.
6. HOTOVO — vlastník nastavil v oficiálním Vercel UI `SUPABASE_SECRET_KEY` pouze do Preview scope a branch `codex/admin-final`; hodnotu jsme nečetli. SSO zůstává zapnuté.
7. Vytvořit chráněný populated Preview na přesném kandidátním SHA. Vercel API/MCP nebo CLI může vynutit nový Preview build bez změny Git/SSO/Production nastavení; ověřit `readyState=READY`, `target=null`, source SHA a branch. Vercel check SUCCESS ani CANCELED deployment není PASS.
8. Na Preview ověřit login, role-deny, pozvánku na bezpečný mailovací cíl, CRUD→DB→web, audit a rollback, media private/public/cache, homepage draft/publish/archive/restore a mobilní toky. Prohlédnout všechny 15 referencí proti odpovídajícím skutečným obrazovkám; zkontrolovat seznam/formulářové pořadí a počty proti řádkům. Neprovádět produkční zápisy.
9. Provést ruční diff/security review a exact-head CI. Squash merge je povolen po PASS všech vlastních ADMIN FINAL branách a ručním review. Owner/ACL + Storage-bajtová recovery z MASTER 04 je samostatná OPEN PRE-RELEASE GATE před MASTER 05, ale dle vlastníka neblokuje merge. Zachovat větev; po merge ověřit post-merge CI a finální chráněné Preview na main SHA.
10. Aktualizovat CURRENT_STATE.md, TICKETS.md a tento runbook o skutečné SHA, artefakty, hosted testy, přijaté výjimky a otevřené předrelease brány. MASTER 05 nezahajovat.

## Výsledky známé k 5. 12. 2026

| Kontrola | Výsledek |
|---|---|
| Format | PASS — lokálně a exact-head CI #47548711436 |
| Lint / TypeScript | PASS — exact-head CI #47548711436 |
| Unit/component | PASS — 449 passed, 6 skipped v environmentální integration suite |
| Produkční závislosti / secrets | PASS — dependency audit a secret scan v exact-head CI |
| Build | PASS — no-env smoke i produkční build v isolated CI |
| DB/migrace/RLS | PASS v ephemeral CI — replay 12→14→18, DB lint/advisors a všechny DB/RLS testy; hosted project migration #18 OPEN |
| Storage/Auth | PASS v rozsahu syntetického isolated CI; žádný hosted Preview |
| E2E | db8cf8b: dřívější PASS — smoke 53; T024–T029; ADMIN FINAL 11/11; PostgREST anon embed. bdea0f0: 52/53 v běžné sadě, selhal jediný keyboard test veřejné navigace při chybějícím čekání na hydrataci; local networkidle fix cíleně 3/3, nový exact-head běh čeká |
| Screenshots / accessibility | db8cf8b: 145 výsledků, issues=[], pageErrors=[], všech 11 admin tras HTTP 200. bdea0f0: responsive krok PASS, artefakt 15953573596 obsahuje 91 souborů; plná CI následně FAILED v jiném E2E. Nové seznamové E2E screeny, 15 referencí, login/dialog a hosted visual comparison zůstávají OPEN |
| Vercel protected Preview | OPEN — dřívější automatický deployment CANCELED; Preview-only branch secret potvrzen; přesný chráněný populated Preview dosud nevznikl |
| Supabase hosted migration #18 | OPEN — baseline 17/17, RLS 34/34. Native checkpoint helper `-VerifyOnly` PASS bez DB spojení; plný tool tree na P: (24 595 položek) má omezené DACL a helper jej před použitím znovu ověřuje. Dřívější autentizační odmítnutí bylo před SQL; příčina UNKNOWN. Host je owner-reported; TLS verify-full; host process egress není OS-allowlistován a firewall zůstal beze změny. Skrytý password prompt, dump, restore smoke a SHA pending. Role hesla jsou vynechána, owner/ACL parity není PASS. Migration #18 a všechny hosted DB mutace zůstávají OPEN |
| Owner/ACL/Storage bytes recovery | OPEN PRE-RELEASE GATE before MASTER 05 — separate from ADMIN FINAL merge after own gates pass |
| Ruční owner review / merge / post-merge CI / final Preview | NOT DONE — vlastní ADMIN FINAL hosted Preview/migration brány otevřené; owner/ACL+Storage recovery je samostatná pre-release brána a po upřesnění neblokuje merge |
| GitHub branch protection | ACCEPTED LIMITATION, ne PASS |

Příloha obrázků neobsahovala nový schválený hero, fotografii hráče ani logo partnera. Realistická klubová data se do E2E ani do produktu nekopírují; používají se pouze deterministické syntetické PNG a example.invalid účet.
