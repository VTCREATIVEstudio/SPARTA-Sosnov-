# ADMIN FINAL — validační a release runbook

## Stav kandidáta

- Zdroj: origin/main na SHA `4afe573bbbcac0817100da89483ba44294ef1ffb`.
- Větev: `codex/admin-final`, PR [#96](https://github.com/VTCREATIVEstudio/SPARTA-Sosnov-/pull/96) draft/open; základ `4afe573bbbcac0817100da89483ba44294ef1ffb`. PASS SHA `db8cf8b903903c9377773a49c511892abed757fc` má exact-head CI [#47555711590](https://github.com/VTCREATIVEstudio/SPARTA-Sosnov-/actions/runs/47555711590) a syntetickou recovery [#47555711597](https://github.com/VTCREATIVEstudio/SPARTA-Sosnov-/actions/runs/47555711597) PASS. Na `3cec5a02045d6e23fab34191b80747c360878837` recovery [#47559731405](https://github.com/VTCREATIVEstudio/SPARTA-Sosnov-/actions/runs/47559731405) PASS, CI [#47559731481](https://github.com/VTCREATIVEstudio/SPARTA-Sosnov-/actions/runs/47559731481) FAILED pouze na novém responsive-list testu, který očekával tlačítko místo disclosure `<summary>`. Oprava E2E locatoru a UI seznamů je lokální, čeká na nový exact-head CI.
- Předchozí automatický Vercel deployment `dpl_5NkuRF7dPsKa9gm2QtKQDnQLFWRK` na `db8cf8b` je `CANCELED` kvůli Ignored Build Step. Projekt má SSO `enabled=true`, scope `all`; vlastník nastavil Preview-only `SUPABASE_SECRET_KEY` pro branch `codex/admin-final`, bez čtení hodnoty. Přesný chráněný populated Preview ještě není vytvořen.
- Izolovaný Supabase `hnfzqzcqydrdgcsobbxd` je ACTIVE_HEALTHY, PostgreSQL 17.12; ledger 17/17 a public RLS 34/34. CLI dump/backup 403 požadavky se neopakují. Helper na šifrovaném P: prošel parserem, path mappingem, `-VerifyOnly` a nezávislou statickou kontrolou path guardu. Vlastník jej jednou spustil a zadal heslo pouze do skrytého PowerShell promptu; připojení selhalo před SQL s `password authentication failed`. Diagnóza našla CRLF terminátor z Windows `WriteLine()`; oprava na explicitní LF prošla syntaktickou a syntetickou no-network kontrolou speciálních znaků. Nebyl vytvořen dump/staging/manifest; adresář obsahuje jen helper a CA. Vlastník potvrdil Connect hostname `aws-1-eu-west-1.pooler.supabase.com`; oficiální dokumentace uvádí Session Pooler na portu 5432 a roli `postgres.<project-ref>`, ale přímá vizuální kontrola dialogu se nepodařila. `--network bridge` nemá egress allowlist; připnutý image nemá `iptables` ani `nft`, proto se skutečný dump nyní neopakuje. Migrace #18 zůstává neaplikovaná a hosted DB beze změny.
- Owner/ACL a Storage-bajty recovery z MASTER 04 zůstává samostatnou OPEN PRE-RELEASE GATE před MASTER 05. Po upřesnění vlastníka neblokuje merge ADMIN FINAL po splnění jeho vlastních bran. GitHub private/free limit ochrany větví je ACCEPTED LIMITATION, ne PASS.

## Izolace

Lokální Supabase runtime se nespouští; ověření hostované instance probíhá jen proti výslovně určenému projektu `hnfzqzcqydrdgcsobbxd`. CLI 2.118.0 bylo použito pouze pro read-only `db dump --dry-run` a `backups list`; oba endpoints vrátily 403, bez změny DB. Aktivní syntetické runtime brány běží v GitHub Actions jobu s lokální DB/Auth/Storage, example.invalid e-mailem a mail catcherem; syntetické přihlášení se neloguje. Produkce, existující zálohy a původní checkout jsou mimo rozsah.

## Kontrolní pořadí

1. Ověřit, že PR base je main na požadovaném MASTER 04 SHA a head je větev `codex/admin-final`. Zachovat větev. Na kandidátovi je toto ověřeno.
2. Spustit exact-head CI pro aktuální HEAD. PASS na `db8cf8b` potvrzuje format/lint/typecheck, unit/component, security/build, replay migrací, DB lint/advisors/RLS, Storage/Auth, T035, responzivitu/a11y, veřejné E2E a ADMIN FINAL 11/11. Na `3cec5a0` CI selhalo pouze na responsive-list E2E, protože test hledal editovací disclosure jako tlačítko; lokální oprava locatoru nyní používá `<summary>`. Nový exact-head CI musí na opraveném kandidátu projít. Supabase Preview check `SKIPPED` není hosted PASS. Veřejné E2E, responsive review a T024–T029 proběhly před mutující ADMIN FINAL suite; po ní již neběžely browser testy veřejné homepage, kterou homepage flow záměrně publikuje synteticky.
3. V CI ověřit 12 testů ADMIN FINAL: 10 doménových datových flow, samostatný klávesnicový tok shellu na 320 px a nový seznamový tok, který vytváří vlastní syntetická data, před screenshotem ověřuje přetečení zavřeného seznamu, pomocí Space editor otevře i zavře, pomocí Enter jej otevře, znovu kontroluje šířku a ukládá screenshoty pro 320/390/768/1024/1440 px. Na `3cec5a0` prvních 11 testů prošlo a selhalo pouze nové seznamové E2E.
4. Prohlédnout nejnovější artefakt responsive CI z PASS HEAD na 320/390/768/1024/1440 px. Dosavadní `db8cf8b` artefakt obsahoval 145 výsledků, `issues=[]`, `pageErrors=[]` a všech 11 admin tras HTTP 200. Nové `<details>/<summary>` seznamy mají ponechat shrnutí viditelné a formulář zavřený do výběru; obnovené E2E musí uložit screeny u hráčů, partnerů a vedení na každé šířce. Oddělené login/dialog snímky a ruční porovnání 15 předloh se doplní v hosted Preview/review.
5. Před hosted migration #18 vytvořit obnovitelný checkpoint cílového Supabase. Baseline 17/17 a RLS 34/34 je read-only potvrzena. Pokračovat až poté, co je dump/backup uložen do unikátního chráněného umístění a je znám jeho kontrolní součet; `db dump --dry-run` i `backups list` nyní vrací 403. Pak aplikovat pouze migration #18 a ověřit ledger 18/18, schema, RLS/grants, advisors a testy.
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
| E2E | `db8cf8b`: PASS — smoke 53; T024–T029; ADMIN FINAL 11/11; PostgREST anon embed. `3cec5a0`: 11/12; nový seznamový test selhal na chybném role locatoru, lokálně opraveno; nový exact-head běh čeká |
| Screenshots / accessibility | `db8cf8b`: 145 výsledků, `issues=[]`, `pageErrors=[]`, všech 11 admin tras HTTP 200; mobile label opraven. Nové seznamové screeny na 5 viewportech čekají na opravené E2E/CI. Hosted comparison 15 PNG a samostatné login/dialog snímky zůstávají OPEN |
| Vercel protected Preview | OPEN — dřívější automatický deployment CANCELED; Preview-only branch secret potvrzen; přesný chráněný populated Preview dosud nevznikl |
| Supabase hosted migration #18 | OPEN — baseline 17/17, RLS 34/34; jeden skrytě zadaný lokální pokus skončil autentizační chybou před SQL kvůli opravenému CRLF/LF transportu. Syntetický no-network transport PASS, checkpoint/partial files nevznikly. Pooler host není potvrzen z Dashboard Connect a egress allowlist chybí; migration #18 i hosted DB změny zůstávají OPEN |
| Owner/ACL/Storage bytes recovery | OPEN PRE-RELEASE GATE before MASTER 05 — separate from ADMIN FINAL merge after own gates pass |
| Ruční owner review / merge / post-merge CI / final Preview | NOT DONE — vlastní ADMIN FINAL hosted Preview/migration brány otevřené; owner/ACL+Storage recovery je samostatná pre-release brána a po upřesnění neblokuje merge |
| GitHub branch protection | ACCEPTED LIMITATION, ne PASS |

Příloha obrázků neobsahovala nový schválený hero, fotografii hráče ani logo partnera. Realistická klubová data se do E2E ani do produktu nekopírují; používají se pouze deterministické syntetické PNG a example.invalid účet.
