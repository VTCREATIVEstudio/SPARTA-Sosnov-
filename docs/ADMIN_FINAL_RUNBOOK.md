# ADMIN FINAL — validační a release runbook

## Stav kandidáta

- Zdroj: origin/main na SHA `4afe573bbbcac0817100da89483ba44294ef1ffb`.
- Větev: `codex/admin-final`, PR [#96](https://github.com/VTCREATIVEstudio/SPARTA-Sosnov-/pull/96) draft/open; základ `4afe573bbbcac0817100da89483ba44294ef1ffb`. Aktuální kandidát `1234ff5e887353d6611e64675adb0ba56f534744`: exact-head CI [#47579773235](https://github.com/VTCREATIVEstudio/SPARTA-Sosnov-/actions/runs/47579773235) a syntetická recovery [#47579773240](https://github.com/VTCREATIVEstudio/SPARTA-Sosnov-/actions/runs/47579773240) SUCCESS. Předchozí test hydratace `/klub` je opraven a nový §8 match slug fix je součástí tohoto ověřeného SHA.
- Předchozí automatický Vercel deployment `dpl_5NkuRF7dPsKa9gm2QtKQDnQLFWRK` na `db8cf8b` je `CANCELED` kvůli Ignored Build Step. Projekt má SSO `enabled=true`, scope `all`; vlastník nastavil Preview-only `SUPABASE_SECRET_KEY` pro branch `codex/admin-final`, bez čtení hodnoty. Přesný chráněný populated Preview ještě není vytvořen.
- Izolovaný Supabase `hnfzqzcqydrdgcsobbxd` je ACTIVE_HEALTHY, PostgreSQL 17.12; ledger 17/17 a public RLS 34/34. CLI dump/backup 403 požadavky se neopakují. Dva vlastníkem spuštěné helper pokusy skončily autentizační chybou před SQL; žádný dump/staging/manifest nevznikl a další pokusy jsou zakázány. EDB PostgreSQL 17.12 podpis, archivní SHA-256 a plný tool tree na P: jsou ověřeny; všech 24 595 položek má omezený chráněný DACL bez reparse points. `-VerifyOnly` i nezávislé statické review PASS bez DB spojení. Helper používá owner-reported host, port 5432, `postgres.<project-ref>`, TLS verify-full a PGPASSFILE. Příčina odmítnutí zůstává UNKNOWN. Systémový firewall nebyl měněn; host proces nemá OS egress allowlist. Reset DB hesla dosud není schválen. Migration #18 zůstává neaplikovaná; checkpoint a hosted DB write nevznikly.
- Owner/ACL a Storage-bajty recovery z MASTER 04 zůstává samostatnou OPEN PRE-RELEASE GATE před MASTER 05. Po upřesnění vlastníka neblokuje merge ADMIN FINAL po splnění jeho vlastních bran. GitHub private/free limit ochrany větví je ACCEPTED LIMITATION, ne PASS.

## Izolace

Lokální Supabase runtime se nespouští; ověření hostované instance probíhá jen proti výslovně určenému projektu `hnfzqzcqydrdgcsobbxd`. CLI 2.118.0 bylo použito pouze pro read-only `db dump --dry-run` a `backups list`; oba endpoints vrátily 403, bez změny DB. Aktivní syntetické runtime brány běží v GitHub Actions jobu s lokální DB/Auth/Storage, example.invalid e-mailem a mail catcherem; syntetické přihlášení se neloguje. Produkce, existující zálohy a původní checkout jsou mimo rozsah.

## Kontrolní pořadí

1. Ověřit, že PR base je main na požadovaném MASTER 04 SHA a head je větev `codex/admin-final`. Zachovat větev. Na kandidátovi je toto ověřeno.
2. Exact-head CI na aktuálním kandidátu `1234ff5` [47579773235](https://github.com/VTCREATIVEstudio/SPARTA-Sosnov-/actions/runs/47579773235) a synthetic recovery [47579773240](https://github.com/VTCREATIVEstudio/SPARTA-Sosnov-/actions/runs/47579773240) jsou PASS. Diagnostic uploads a Supabase hosted Preview check jsou SKIPPED a nepočítají se jako hosted PASS. Veřejné E2E, responsive review a T024–T029 proběhly před mutující ADMIN FINAL suite; po ní již neběžely browser testy veřejné homepage, kterou homepage flow záměrně publikuje synteticky.
3. V CI ověřit 12 testů ADMIN FINAL: 10 doménových datových flow, samostatný klávesnicový tok shellu na 320 px a nový seznamový tok, který vytváří vlastní syntetická data, před screenshotem ověřuje přetečení zavřeného seznamu, pomocí Space editor otevře i zavře, pomocí Enter jej otevře, znovu kontroluje šířku a ukládá screenshoty pro 320/390/768/1024/1440 px. Na `3cec5a0` prvních 11 testů prošlo a selhalo pouze nové seznamové E2E.
4. Prohlédnout artefakty responsive CI na 320/390/768/1024/1440 px. Kandidát `1234ff5` má responsive/a11y artefakt [15958411595](https://github.com/VTCREATIVEstudio/SPARTA-Sosnov-/actions/runs/47579773235/artifacts/15958411595) (91 souborů) a seznamový artefakt [15958033247](https://github.com/VTCREATIVEstudio/SPARTA-Sosnov-/actions/runs/47579773235/artifacts/15958033247) (20 PNG). Dosavadní částečné porovnání zahrnuje reference 02, 04, 05, 06, 07, 08, 11, 13 a 15; plné 01–15, login/dialog a hosted mobilní toky zůstávají OPEN.
5. Před hosted migration #18 je nutný obnovitelný checkpoint na P:. Baseline 17/17 a RLS 34/34 je read-only potvrzena. Native EDB klienti mají ověřený podpis/SHA-256; celý tool tree (24 595 položek) má omezený DACL a helper jej fail-closed kontroluje. Dva vlastníkem spuštěné pokusy skončily authentication failure před SQL; P: obsahuje pouze helper a CA. Vlastník další pokusy zakázal. Reset DB hesla izolovaného projektu je samostatný externí credential change a zatím není schválen; [Supabase docs](https://supabase.com/docs/guides/database/connecting-to-postgres) uvádějí, že reset přeruší spojení používající staré heslo; [Supavisor KB](https://supabase.com/kb/troubleshooting/supavisor-error-password-authentication-failed-after-password-rotation) popisuje krátké zpoždění při propagaci. Žádné dešifrované heslo ani Vercel secret nebyly čteny. Po výslovném rozhodnutí vlastníka o resetu nebo po dodání jiné podporované autentizace je možné vytvořit/ověřit checkpoint (SHA-256 + `RESTORE_SMOKE`) a až poté aplikovat migration #18 a ověřit ledger 18/18, schema, RLS/grants, advisors a testy. Firewall nebyl měněn.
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
| E2E | `1234ff5`: exact-head CI #47579773235 SUCCESS a synthetic recovery #47579773240 SUCCESS; §8 match slug oprava je zahrnuta |
| Screenshots / accessibility | `1234ff5`: responsive/a11y artifact 15958411595 (91 files), list screenshots 15958033247 (20 PNG); partial compare refs 02,04,05,06,07,08,11,13,15. Full 01–15, login/dialog, populated hosted compare, and full mobile flows OPEN |
| Vercel protected Preview | OPEN — dřívější automatický deployment CANCELED; Preview-only branch secret potvrzen; přesný chráněný populated Preview dosud nevznikl |
| Supabase hosted migration #18 | OPEN — baseline 17/17, RLS 34/34. Tool tree DACL review PASS. `-VerifyOnly` a syntetické PGPASSFILE self-check PASS bez DB spojení. Dva vlastníkem spuštěné pokusy skončily authentication failure před SQL; P: obsahuje jen helper a CA. Vlastník zakázal další pokusy a reset DB hesla dosud neschválil; příčina UNKNOWN. Host je owner-reported; TLS verify-full; host process egress není OS-allowlistován, firewall beze změny. Checkpoint, restore smoke/SHA, migration #18 a hosted DB mutace OPEN |
| Owner/ACL/Storage bytes recovery | OPEN PRE-RELEASE GATE before MASTER 05 — separate from ADMIN FINAL merge after own gates pass |
| Ruční owner review / merge / post-merge CI / final Preview | NOT DONE — hosted checkpoint/migration and populated protected Preview gates remain open; owner/ACL+Storage recovery is separate and does not block merge after own gates pass |
| GitHub branch protection | ACCEPTED LIMITATION, ne PASS |

Příloha obrázků neobsahovala nový schválený hero, fotografii hráče ani logo partnera. Realistická klubová data se do E2E ani do produktu nekopírují; používají se pouze deterministické syntetické PNG a example.invalid účet.
