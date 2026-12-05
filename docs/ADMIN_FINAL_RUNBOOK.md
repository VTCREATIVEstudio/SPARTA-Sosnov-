# ADMIN FINAL — validační a release runbook

## Stav kandidáta

- Zdroj: origin/main na SHA `4afe573bbbcac0817100da89483ba44294ef1ffb`.
- Větev: `codex/admin-final`, PR [#96](https://github.com/VTCREATIVEstudio/SPARTA-Sosnov-/pull/96) draft/open; základ `4afe573bbbcac0817100da89483ba44294ef1ffb`. Aplikační SHA `947bc47878658f2e1193954828dcdb61047d50c0` a dokumentační SHA `d908634b2f3a538d1e444ac2fa8f7507b80ad73f` prošly exact-head CI; syntetická recovery `d908634` PASS. Lokální mobilní label follow-up čeká na CI.
- Vercel deployment `dpl_A4Pmutp9RV4ApXYP59mfbnNQ7V4M` na `d908634` je `CANCELED` kvůli Ignored Build Step; SSO je aktivní pro všechny deploymenty. Candidate Preview branch nemá `SUPABASE_SECRET_KEY`; hosted populated Preview není ověřen.
- Izolovaný Supabase `hnfzqzcqydrdgcsobbxd` je ACTIVE_HEALTHY, PostgreSQL 17.12; ledger 17/17 a public RLS 34/34. CLI `db dump --dry-run` i `backups list` skončily 403; checkpoint chybí, migrace #18 není aplikována, žádný DB write neproběhl.
- Owner/ACL a Storage-bajty recovery z MASTER 04 zůstává samostatnou OPEN PRE-RELEASE GATE před MASTER 05. Po upřesnění vlastníka neblokuje merge ADMIN FINAL po splnění jeho vlastních bran. GitHub private/free limit ochrany větví je ACCEPTED LIMITATION, ne PASS.

## Izolace

Lokální Supabase runtime se nespouští; ověření hostované instance probíhá jen proti výslovně určenému projektu `hnfzqzcqydrdgcsobbxd`. CLI 2.118.0 bylo použito pouze pro read-only `db dump --dry-run` a `backups list`; oba endpoints vrátily 403, bez změny DB. Aktivní syntetické runtime brány běží v GitHub Actions jobu s lokální DB/Auth/Storage, example.invalid e-mailem a mail catcherem; syntetické přihlášení se neloguje. Produkce, existující zálohy a původní checkout jsou mimo rozsah.

## Kontrolní pořadí

1. Ověřit, že PR base je main na požadovaném MASTER 04 SHA a head je větev `codex/admin-final`. Zachovat větev. Na kandidátovi je toto ověřeno.
2. Spustit exact-head CI. Kandidát HEAD `947bc47878658f2e1193954828dcdb61047d50c0` má PASS v běhu #47548711436: format/lint/typecheck, 449 unit/component testů + 6 environmentálních skipů, security/build, replay všech migrací, DB lint/advisors/RLS, Storage/Auth, T035, responzivita/a11y, veřejné E2E a ADMIN FINAL. Samostatný PostgREST anon kontrakt PASS. Každý SKIPPED je nevyřešená brána, ne PASS. Veřejné E2E, responsive review a T024–T029 proběhly před mutující ADMIN FINAL suite; po ní již neběžely browser testy veřejné homepage, kterou homepage flow záměrně publikuje synteticky.
3. V CI ověřit všech 11 interaktivních mobilních ADMIN FINAL E2E toků: 10 datových flow (homepage desktop/mobil koncept → náhled → publikace → veřejný web → archivace/obnova; neověřené médium → privátní Storage a deny přímé URL → archivace; Super Admin pozvánka → role → deaktivace/Auth ban → reaktivace/audit; auditní historie read-only bez hodnot; partner + schválené logo → veřejný proxy render → archivace/404; hráč/členství + schválená fotografie → veřejný profil/proxy → archivace/404; zápas se samostatným stavem/viditelností → veřejný výsledek/skóre → archivace/404; klon, editace, publikace a archivace standings včetně `/tabulka`; vedení/role; chybová validace a obnova kontaktních nastavení na syntetický baseline) plus samostatný klávesnicový tok shellu na 320 px.
4. Prohlédnout artefakt `admin-final-responsive-visual-5ad9f8433f49d850e7993c692a21d8a42de9e195-1` z dokumentačního exact-head CI: 145 route/viewport výsledků pro 320/390/768/1024/1440 px, 0 auditních problémů a 0 chyb stránky; pět očekávaných 404 je neexistující match detail. Prohlédnuty mobilní admin snímky i veřejný desktop ze stejného kódového SHA `947bc47`; CI responsive/a11y review PASS.
5. Před hosted migration #18 vytvořit obnovitelný checkpoint cílového Supabase. Baseline 17/17 a RLS 34/34 je read-only potvrzena. Pokračovat až poté, co je dump/backup uložen do unikátního chráněného umístění a je znám jeho kontrolní součet; `db dump --dry-run` i `backups list` nyní vrací 403. Pak aplikovat pouze migration #18 a ověřit ledger 18/18, schema, RLS/grants, advisors a testy.
6. Vlastník nastaví v oficiálním Vercel UI `SUPABASE_SECRET_KEY` pouze do Preview scope a branch `codex/admin-final`, hodnotou ze Supabase projektu `hnfzqzcqydrdgcsobbxd`. Nepoužít produkční ani jiný branch secret. SSO zůstává zapnuté.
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
| E2E | PASS — smoke 53; T024–T029; ADMIN FINAL 11/11; PostgREST anon embed |
| Screenshots / accessibility | CI axe PASS — 145 výsledků, 0 auditních problémů/chyb; nezávislé porovnání 15 PNG je PARTIAL: mobile label opraven lokálně, populated list/form order a login/editors/dialogs/01 vizuály stále chybí |
| Vercel protected Preview | OPEN — exact SHA deployment CANCELED; SSO enabled all; Preview-only branch secret missing |
| Supabase hosted migration #18 | OPEN — verified 17/17 baseline, 34/34 RLS; checkpoint blocked by CLI 403; no DB writes |
| Owner/ACL/Storage bytes recovery | OPEN PRE-RELEASE GATE before MASTER 05 — separate from ADMIN FINAL merge after own gates pass |
| Ruční owner review / merge / post-merge CI / final Preview | NOT DONE — vlastní ADMIN FINAL hosted Preview/migration brány otevřené; owner/ACL+Storage recovery je samostatná pre-release brána a po upřesnění neblokuje merge |
| GitHub branch protection | ACCEPTED LIMITATION, ne PASS |

Příloha obrázků neobsahovala nový schválený hero, fotografii hráče ani logo partnera. Realistická klubová data se do E2E ani do produktu nekopírují; používají se pouze deterministické syntetické PNG a example.invalid účet.
