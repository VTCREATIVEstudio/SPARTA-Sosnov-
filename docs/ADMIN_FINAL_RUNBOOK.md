# ADMIN FINAL — validační a release runbook

## Stav kandidáta

- Zdroj: origin/main na SHA `4afe573bbbcac0817100da89483ba44294ef1ffb`.
- Větev: `codex/admin-final`, kódový SHA `947bc47878658f2e1193954828dcdb61047d50c0`; PR [#96](https://github.com/VTCREATIVEstudio/SPARTA-Sosnov-/pull/96) je draft/open a následné commity jsou pouze dokumentační.
- Kódový exact-head CI [#47548711436](https://github.com/VTCREATIVEstudio/SPARTA-Sosnov-/actions/runs/47548711436) a dokumentační checkpoint `e4db443` CI [#47550682006](https://github.com/VTCREATIVEstudio/SPARTA-Sosnov-/actions/runs/47550682006) i syntetická recovery [#47550682015](https://github.com/VTCREATIVEstudio/SPARTA-Sosnov-/actions/runs/47550682015) PASS. Kandidát není sloučený; produkce, zálohy i původní checkout zůstávají mimo rozsah.
- Vercel deployment `dpl_DKZjnsVDYr63GAe8aZstWDsLpEs5` na dokumentačním checkpointu `e4db443` je `CANCELED` kvůli Ignored Build Step; check Supabase Preview je `SKIPPED`. Protected populated Preview není ověřen.
- Owner/ACL a Storage-bajty recovery z MASTER 04 zůstává samostatnou otevřenou předrelease branou (`PASS_WITH_SCOPE_LIMITS`). GitHub private/free limit ochrany větví je ACCEPTED LIMITATION, ne PASS.

## Izolace

Supabase CLI se na pracovním hostiteli nespouští. Izolaci jeho běžících kontejnerů a zákaz egress nelze prokázat. Aktivní runtime brány běží jen v GitHub Actions jobu, který vytváří lokální syntetickou DB, Auth a Storage při běhu CI. E-mail testů používá example.invalid a lokální Supabase mail catcher. Skript pro E2E účet čte pouze URL a service key z tohoto ephemeral lokálního Supabase a uloží syntetické přihlášení do GitHub Actions environment; nic z toho se neloguje.

## Kontrolní pořadí

1. Ověřit, že PR base je main na požadovaném MASTER 04 SHA a head je větev `codex/admin-final`. Zachovat větev. Na kandidátovi je toto ověřeno.
2. Spustit exact-head CI. Kandidát HEAD `947bc47878658f2e1193954828dcdb61047d50c0` má PASS v běhu #47548711436: format/lint/typecheck, 449 unit/component testů + 6 environmentálních skipů, security/build, replay všech migrací, DB lint/advisors/RLS, Storage/Auth, T035, responzivita/a11y, veřejné E2E a ADMIN FINAL. Samostatný PostgREST anon kontrakt PASS. Každý SKIPPED je nevyřešená brána, ne PASS. Veřejné E2E, responsive review a T024–T029 proběhly před mutující ADMIN FINAL suite; po ní již neběžely browser testy veřejné homepage, kterou homepage flow záměrně publikuje synteticky.
3. V CI ověřit všech 11 interaktivních mobilních ADMIN FINAL E2E toků: 10 datových flow (homepage desktop/mobil koncept → náhled → publikace → veřejný web → archivace/obnova; neověřené médium → privátní Storage a deny přímé URL → archivace; Super Admin pozvánka → role → deaktivace/Auth ban → reaktivace/audit; auditní historie read-only bez hodnot; partner + schválené logo → veřejný proxy render → archivace/404; hráč/členství + schválená fotografie → veřejný profil/proxy → archivace/404; zápas se samostatným stavem/viditelností → veřejný výsledek/skóre → archivace/404; klon, editace, publikace a archivace standings včetně `/tabulka`; vedení/role; chybová validace a obnova kontaktních nastavení na syntetický baseline) plus samostatný klávesnicový tok shellu na 390 px.
4. Prohlédnout artefakt `admin-final-responsive-visual-5ad9f8433f49d850e7993c692a21d8a42de9e195-1` z dokumentačního exact-head CI: 145 route/viewport výsledků pro 320/390/768/1024/1440 px, 0 auditních problémů a 0 chyb stránky; pět očekávaných 404 je neexistující match detail. Prohlédnuty mobilní admin snímky i veřejný desktop ze stejného kódového SHA `947bc47`; CI responsive/a11y review PASS.
5. Vytvořit nebo ověřit chráněný populated Preview na přesném kandidátním SHA. Nyní je Vercel deployment CANCELED a Supabase Preview SKIPPED, takže tato brána zůstává OPEN. Před použitím ověřit izolovaný Preview Supabase projekt, public URL/key a Preview-only `SUPABASE_SECRET_KEY`. Produkční secret se nepoužije.
6. Na Preview ověřit login a role-deny, pozvánku přes lokální/bezpečný mailovací cíl, homepage draft/publish/archive/restore, média a veřejný render. Prověřit DB audit a chybové stavy. Neprovádět produkční zápisy ani deployment.
7. Provést ruční owner review PR diffu a exact-head kontrol. Squash merge je povolen jen po PASS, ručním review a splnění Preview/recovery bran. Po merge zachovat větev a ověřit post-merge CI i protected Preview na výsledném SHA.
8. Přenést ověřené SHA, běhy CI, artefakty, Preview stav, otevřené UNKNOWN a recovery rozsah do CURRENT_STATE.md, TICKETS.md a tohoto runbooku. MASTER 05 nezahajovat.

## Výsledky známé k 5. 12. 2026

| Kontrola | Výsledek |
|---|---|
| Format | PASS — lokálně a exact-head CI #47548711436 |
| Lint / TypeScript | PASS — exact-head CI #47548711436 |
| Unit/component | PASS — 449 passed, 6 skipped v environmentální integration suite |
| Produkční závislosti / secrets | PASS — dependency audit a secret scan v exact-head CI |
| Build | PASS — no-env smoke i produkční build v isolated CI |
| DB/migrace/RLS | PASS — replay 12→14→18, DB lint/advisors a všechny DB/RLS testy |
| Storage/Auth | PASS v rozsahu syntetického isolated CI; žádný hosted Preview |
| E2E | PASS — smoke 53; T024–T029; ADMIN FINAL 11/11; PostgREST anon embed |
| Screenshots / accessibility | PASS — artefakt z exact SHA, 145 výsledků, 0 auditních problémů / chyb stránky |
| Vercel deployment | CANCELED — Ignored Build Step na dokumentačním checkpointu; Vercel check SUCCESS není ready deployment |
| Supabase Preview | SKIPPED — protected populated Preview neexistuje |
| Owner/ACL/Storage bytes recovery | OPEN PRE-RELEASE GATE — T031 synthetic PASS se scope limity není skutečná recovery evidence |
| Ruční owner review / merge / post-merge CI / final Preview | NOT DONE — předrelease brány nejsou splněny |
| GitHub branch protection | ACCEPTED LIMITATION, ne PASS |

Příloha obrázků neobsahovala nový schválený hero, fotografii hráče ani logo partnera. Realistická klubová data se do E2E ani do produktu nekopírují; používají se pouze deterministické syntetické PNG a example.invalid účet.
