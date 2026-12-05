# ADMIN FINAL — validační a release runbook

## Stav kandidáta

- Zdroj: origin/main na SHA 4afe573bbbcac0817100da89483ba44294ef1ffb.
- Větev: codex/admin-final.
- Kandidát ještě není sloučený. Produkce, zálohy i původní checkout zůstávají mimo rozsah.
- Lokální implementační kontroly prošly; exact-head CI a chráněný naplněný Preview jsou PENDING.
- Recovery owner/ACL a bajtů Storage z MASTER 04 zůstává samostatnou otevřenou předrelease branou. GitHub private/free limit ochrany větví je ACCEPTED LIMITATION, ne PASS.

## Izolace

Supabase CLI se na pracovním hostiteli nespouští. Izolaci jeho běžících kontejnerů a zákaz egress nelze prokázat. Aktivní runtime brány běží jen v GitHub Actions jobu, který vytváří lokální syntetickou DB, Auth a Storage při běhu CI. E-mail testů používá example.invalid a lokální Supabase mail catcher. Skript pro E2E účet čte pouze URL a service key z tohoto ephemeral lokálního Supabase a uloží syntetické přihlášení do GitHub Actions environment; nic z toho se neloguje.

## Kontrolní pořadí

1. Ověřit, že PR base je main na požadovaném MASTER 04 SHA a head je větev codex/admin-final. Zachovat větev.
2. Spustit exact-head CI. Vyžadovat PASS formátu, lint, typecheck, unit/security/build, replay všech migrací, DB lint/advisors/pgTAP, Storage/Auth smoke a E2E. Každý SKIPPED je nevyřešená brána, ne PASS. Veřejné E2E, responsive review a T024–T029 proběhnou před mutující ADMIN FINAL suite; po ní již neběží browser testy veřejné homepage, kterou homepage flow záměrně publikuje synteticky.
3. V CI ověřit všech 11 interaktivních mobilních ADMIN FINAL E2E toků: 10 datových flow (homepage desktop/mobil koncept → náhled → publikace → veřejný web → archivace/obnova; neověřené médium → privátní Storage a deny přímé URL → archivace; Super Admin pozvánka → role → deaktivace/Auth ban → reaktivace/audit; auditní historie read-only bez hodnot; partner + schválené logo → veřejný proxy render → archivace/404; hráč/členství + schválená fotografie → veřejný profil/proxy → archivace/404; zápas se samostatným stavem/viditelností → veřejný výsledek/skóre → archivace/404; klon, editace, publikace a archivace standings včetně `/tabulka`; vedení/role; chybová validace a obnova kontaktních nastavení na syntetický baseline) plus samostatný klávesnicový tok shellu na 390 px.
4. Prohlédnout artefakt admin-final-responsive-visual z přesného SHA: snímky admin tras při 320/390/768/1024/1440 px, visual-audit.json a WCAG 2.2 AA výsledek. Zkontrolovat horizontální overflow a klávesnicový fokus.
5. Vytvořit nebo ověřit chráněný populated Preview na přesném kandidátním SHA. Před použitím ověřit izolovaný Preview Supabase projekt, public URL/key a Preview-only SUPABASE_SECRET_KEY. Produkční secret se nepoužije.
6. Na Preview ověřit login a role-deny, pozvánku přes lokální/bezpečný mailovací cíl, homepage draft/publish/archive/restore, média a veřejný render. Prověřit DB audit a chybové stavy. Neprovádět produkční zápisy ani deployment.
7. Provést ruční review PR diffu a všech exact-head kontrol. Squash merge je povolen jen po PASS a dokončeném review. Po merge zachovat větev a ověřit post-merge CI i protected Preview na výsledném SHA.
8. Přenést ověřené SHA, běhy CI, artefakty, Preview stav, otevřené UNKNOWN a recovery rozsah do CURRENT_STATE.md, TICKETS.md a tohoto runbooku. MASTER 05 nezahajovat.

## Výsledky známé k 5. 12. 2026

| Kontrola | Výsledek |
|---|---|
| Format | PASS — npm run format:check |
| Lint | PASS — npm run lint |
| TypeScript | PASS — npm run typecheck |
| Unit/component | PASS — 436 passed, 6 skipped |
| Produkční závislosti | PASS — 0 zranitelností na security:dependencies |
| Secrets | PASS — security:secrets |
| Build | PASS — syntetický SITE_URL; bez DB runtime |
| E2E discovery | PASS — 65 testů nalezeno |
| E2E execution, migrace, DB lint/advisors, pgTAP | PENDING — čeká na exact-head CI |
| Screenshots, axe, protected populated Preview | PENDING |
| Owner/ACL/Storage bytes recovery | OPEN PRE-RELEASE GATE |
| GitHub branch protection | ACCEPTED LIMITATION, ne PASS |

Příloha obrázků neobsahovala nový schválený hero, fotografii hráče ani logo partnera. Realistická klubová data se do E2E ani do produktu nekopírují; používají se pouze deterministické syntetické PNG a example.invalid účet.
