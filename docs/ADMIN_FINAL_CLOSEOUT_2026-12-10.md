# ADMIN FINAL — závěrečné důkazy (10. 12. 2026)

## Stav

**BLOCKED — přihlášené administrátorské akceptační toky v Preview.** PR #96 je OPEN/DRAFT; merge neproběhl. Aplikační kandidát je `86894de1b6e6900a0edec378b19c659e4b9c6390`, větev `codex/admin-final`, základ `main` `4afe573bbbcac0817100da89483ba44294ef1ffb`.

## Dokončené brány a důkazy

| Brána | Ověřený výsledek |
|---|---|
| Exact-head CI | [Run 48424929437](https://github.com/VTCREATIVEstudio/SPARTA-Sosnov-/actions/runs/48424929437) SUCCESS pro výše uvedený SHA. Format, lint, typecheck, unit/component, dependency audit, secret scan, build, DB lint/advisors, DB/RLS, izolované ADMIN FINAL E2E a veřejné E2E jsou PASS. Tři diagnostické uploady jsou SKIPPED, nikoli PASS. |
| Syntetická recovery | [Run 48424929394](https://github.com/VTCREATIVEstudio/SPARTA-Sosnov-/actions/runs/48424929394) SUCCESS; obě recovery úlohy jsou PASS. |
| Skutečný DB checkpoint | Zachovaný checkpoint `P:\ADMIN-FINAL-DB-CHECKPOINT-20261205-204417-3a131484\database-checkpoint-2ede76deff13465193aa01cb084286b9` pro izolovaný Supabase `hnfzqzcqydrdgcsobbxd`. SHA-256 `database.dump`: `6064e3d761a9dc63de4e4e5f6eeb4c3656caaded1e648c8b9299cf1b4df01a38`; `manifest.json`: `2ee0688fef29868316694e49606869ddd27fa75aee103143e2a82e91036f5960`; sidecar vedle checkpointu v `P:\ADMIN-FINAL-DB-CHECKPOINT-20261205-204417-3a131484\restore-result-database-checkpoint-2ede76deff13465193aa01cb084286b9-23501187da5f4461a4e9f4a69ec058d7.json`, SHA-256 `f4af65b6fc4c6d310a686220690ec30ce47ce665f4d10b6ec7345139b2979a05`. Vlastník potvrdil `CHECKPOINT_CAPTURE=PASS`, `RESTORE_SMOKE=PASS`, `KEY_MAPPING=PASS`, `CHECKPOINT=RETAINED`; zachované soubory existují a jejich aktuální hashe souhlasí. Capture ani restore se neopakuje. |
| Rozsah obnovy | Sidecar má `status=PASS`, správný project ref, síť `none`, checkpoint bind pouze pro čtení, dočasné PGDATA/config bindy pro zápis, žádné publikované porty a cleanup PASS. Obnovené počty schema/RLS/policies odpovídají zdroji; checkpoint obsahuje ledger 17/17, protože vznikl před migrací #18. Jde o důkaz obnovy databáze, nikoli úplné obnovy Auth/owner-ACL nebo bajtů objektů Storage. |
| Izolovaná Supabase migrace #18 | Projekt je `ACTIVE_HEALTHY`. Read-only ledger query i MCP seznam vrací 18 položek; lokální verze migrace `20261209210442` je přítomna. Uložené `name` poslední položky je `20261205065322_admin_final_atomic_audit_and_hard_delete` (starší časový prefix, stejný logický suffix). Verze odpovídá aktuálnímu lokálnímu souboru; rozdíl metadat je zaznamenán a ledger nebyl ručně upravován. Nezávislá read-only kontrola potvrdila, že to není blokace 18/18 version-ledger brány. Post-migration schema, RLS, GRANT a advisors již byly ověřeny; během tohoto closeoutu se do DB nezapisovalo. |
| Chráněný Vercel Preview | [Deployment `dpl_A85e5wxWiLodmy6UESPqvz6PMQfW`](https://sparta-sosnova-g5zxxlc0c-vaclav2.vercel.app) je READY na přesném SHA `86894de1b6e6900a0edec378b19c659e4b9c6390`, branch `codex/admin-final`, `live=false`; SSO zůstává `enabled=true/all`. `SUPABASE_SECRET_KEY` nastavil vlastník pouze pro Preview a jeho hodnota nebyla načtena. Chráněný read-only smoke vrátil `/`, `/hraci` (12 profilů) a `/admin/login` = 200, anonymní `/admin/matches` = 307 → login. Neprokazuje přihlášený admin workflow. |
| Vizuál a přístupnost | Schválené reference 01–15 byly porovnány. Exact-head responsive/a11y artifact [16345173018](https://github.com/VTCREATIVEstudio/SPARTA-Sosnov-/actions/runs/48424929437/artifacts/16345173018) a screenshoty seznamů [16345044368](https://github.com/VTCREATIVEstudio/SPARTA-Sosnov-/actions/runs/48424929437/artifacts/16345044368). CI pokrývá 320/390/768/1024/1440 px. Report uvádí 145 kontrol rout/šířek, `issues=0`, `pageErrors=0`; zobrazených pět 404 odpovídá jedné chybějící veřejné trase ve všech pěti šířkách. Prohlédnuté desktopové a mobilní obrazovky neměly relevantní vizuální vadu. |
| Nezávislé review | Interní nezávislé kontroly zdrojů nenašly potvrzený P0/P1 v rozsahu. GitHub reviews API je prázdné; nevydáváme to za externí GitHub approval. |

## Zbývající vlastní ADMIN FINAL brána

Není k dispozici ověřená přihlašovací identita syntetického `super_admin`. Proto nebyly spuštěny přihlášené toky v chráněném Preview: role-deny, CRUD→DB→web, hosted atomický audit/rollback, média/Storage, homepage publikace a správa účtů. Anonymní redirect ani syntetické CI E2E je nenahrazují. Neobcházet capability workflow přímým přiřazením role přes service-role nebo SQL.

**Jediný potřebný krok vlastníka:** v izolovaném projektu potvrdit nebo přes schválený bootstrap postup zřídit jednu jednorázovou syntetickou identitu `super_admin`; její přihlašovací údaje předat pouze skrytým lokálním promptem nebo přihlášením do chráněného Preview. Heslo neposílat do chatu. Nižší roli vytvoříme přes schválené UI. Poté hlavní agent dokončí hosted testy a naváže podmíněným merge postupem.

## Oddělené brány a limity

- Obnova owner/ACL a úplných Storage bajtů z MASTER 04 zůstává **OPEN PRE-RELEASE GATE** před MASTER 05. Není PASS ani akceptované produkční riziko a po splnění vlastních bran ADMIN FINAL neblokuje jeho merge.
- Tarifní limit GitHub branch protection zůstává **ACCEPTED LIMITATION**, nikoli PASS.
- Neproběhl zápis/deploy do produkce, změna firewallu či hesla, zásah do existující zálohy nebo původního checkoutu, použití placené služby ani práce na MASTER 05.
- PR #96 a jeho větev zachovat. Po splnění hosted identity brány: závěrečné ruční review, exact-head CI na finálním branch SHA, schválený squash merge, post-merge CI a finální chráněný Preview na výsledném main SHA. SSO a izolovaná Preview-only konfigurace zůstávají zachované.
