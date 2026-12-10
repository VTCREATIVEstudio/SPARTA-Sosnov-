# ADMIN FINAL — plán a matice akceptace

**Nejnovější stav (10. 12. 2026):** ADMIN FINAL je BLOCKED na hosted role-deny, samostatném hosted audit-failure rollbacku a bezpečně obnovitelné homepage publikaci. Syntetický `super_admin` je aktivní; partner CRUD→public, desktop/mobile hero upload→archivace, část account lifecycle a audit proběhly. Veřejná homepage zůstala původní; publish→restore nebylo bezpečně prokázáno bez předchozí DB verze. PR #96 je OPEN/DRAFT, base `main` `4afe573bbbcac0817100da89483ba44294ef1ffb`, exact HEAD `bd1ac60a70720a372be12d2209894825b1b2c2c0`. Exact-head CI [48434856507](https://github.com/VTCREATIVEstudio/SPARTA-Sosnov-/actions/runs/48434856507) a syntetická recovery [48434856412](https://github.com/VTCREATIVEstudio/SPARTA-Sosnov-/actions/runs/48434856412) SUCCESS; checkpoint, RESTORE_SMOKE, migration 18/18 a post-migration schema/RLS/GRANT/advisors jsou již ověřeny a neopakovaly se. Chráněný Preview je READY na přesném HEAD, SSO `enabled=true/all`, `live=false`. Podrobnosti, review a hranice viz [ADMIN FINAL closeout](ADMIN_FINAL_CLOSEOUT_2026-12-10.md). Merge/post-merge/final Preview zůstávají OPEN.

**Výchozí SHA:** `4afe573bbbcac0817100da89483ba44294ef1ffb` (ověřený `origin/main`, 5. 12. 2026)

**Pracovní větev:** `codex/admin-final`
**Původní checkout:** ponechán beze změny; při zahájení byl dirty na `codex/t031-net-02`.

## Autorita podkladů

- Přímý uživatelský Goal určuje rozsah, oprávnění a bezpečnostní rozhodnutí. Výslovně schvaluje D02, D03 a správu účtů jen super administrátorem; tím nahrazuje starší otevřené návrhy těchto rozhodnutí.
- `TECHNICAL_ARCHITECTURE.md`, aplikační/DB kontrakty a aktuální stav `main` zůstávají závazné pro data, vztahy a veřejné chování.
- `SPARTA_ADMIN_FINAL_DESIGN_v1.0.zip` je vizuální/UX specifikace. Oddíl §8 upřesňuje význam mockupů; nepřebíjí výše uvedená bezpečnostní rozhodnutí.
- `SPARTA_ADMIN_AUDIT.zip` a `SPARTA_RED_TEAM_01_REPORT.md` jsou historické auditní důkazy, ne nové oprávnění. Auditní baseline je `e677c242`; RED TEAM baseline `4f01b3d9`. Jejich statické nálezy byly znovu porovnány s aktuálním `main`.
- Obrázky 01–15 jsou reference. Jména, skóre, termíny, počty, stavy a generované fotografie z nich se nepřenášejí do DB. Zachová se ověřené klubové logo a existující veřejný design.

## Zjištěný výchozí stav

- `main` na serveru odpovídá přesně požadovanému MASTER 04 SHA `4afe573...`; čisté worktree bylo založeno z tohoto commitu.
- Existuje osm admin tras: přihlášení, přehled, zápasy, hráči, tabulky, vedení, partneři a kontaktní nastavení. Chybí společný chráněný shell a obrazovky homepage, media knihovny, historie auditu a účtů.
- Stávající CRUD zachovává důležité vztahy, čas `Europe/Prague`, oddělení `matches.status`/`is_public` a verzování standings. Seznamy ale nemají jednotné hledání, filtry a stránkování; zápasy jsou omezené na posledních 100.
- `module-actions.ts` provádí doménovou mutaci a audit odděleně; chyba auditu se vrací jako `saved-audit-warning`. Standings používají neautoritativní bodový vzorec a jejich DELETE vyžaduje jen `sports.manage`.
- Aktuální migrations mají statické mezery RT01–RT06: DELETE hranice, Storage public/direct upload, časová platnost anon členství, sportovní vztahy, poločasová skóre a atomický audit. Runtime účinnost hostované konfigurace není z těchto zdrojů potvrzena.
- Projektová evidence MASTER 04 uvádí GitHub private/free branch protection jako **ACCEPTED LIMITATION** (ne PASS), auditní událost jako neověřenou a obnovu owner/ACL/Storage bajtů jako `PASS_WITH_SCOPE_LIMITS`. Tato recovery brána zůstává otevřená.

## Implementační plán

1. **Základ a společné UI:** český admin shell se skupinami navigace, světlou pracovní plochou, aktivní cestou, klávesnicí, fokusem, přístupnými chybami/dialogy a mobilní spodní navigací.
2. **Bezpečnostní datová hranice:** forward-only migrace pro append-only audit v téže DB transakci, D02 DELETE politiky, časové anon RLS, sportovní referenční integritu a validaci poločasů. Selhání auditu musí rollbacknout mutaci.
3. **Stávající moduly:** hledání, filtry, stránkování, archivace, validace a jasné stavy pro zápasy, standings, hráče/členství, vedení, partnery a kontakty. Zachovat identitu, vazby, oficiální body tabulek, historii a invalidaci veřejných cache.
4. **Homepage a média:** verzovaný koncept/publikace/archivace a návrat jako nová verze; explicitní upload cíl Desktop/Mobil, oba náhledy, původní HTML text/logo/CTA a bezpečný media workflow. Originály zůstanou private; publikace a obnovení vyžadují ověřené bajty, rozměry, alt, provenienci a práva; používaná média nelze smazat.
5. **Účty a historie:** pouze `super_admin` může pozvat, deaktivovat a přiřadit existující role; DB transakce chrání posledního aktivního Super Admina. Veřejná registrace zůstane vypnutá; MFA/recovery kontrakt se nemění. Historie je read-only a dostupná jen s `audit.read`.
6. **Nezávislé ověření:** izolovaná syntetická DB/Storage/Auth, migrace/replay, role-deny, Storage/Auth workflow, audit rollback, E2E administrace → DB → veřejný web, veřejné regrese, přístupnost a screenshoty.
7. **Integrace a release:** ruční diff review, exact-head CI PASS, chráněný naplněný Preview na kandidátním SHA, podmíněný squash merge dle tohoto Goalu, zachování větve, post-merge CI a finální Preview na výsledném SHA. Žádné produkční zápisy/deploy.

## Matice nálezů a akceptace

Sloupec „Stav při plánování“ zachycuje výchozí nález před implementací. Aktuální stav a pozdější ověřené změny jsou shrnuty v úvodním closeoutu a v [závěrečné evidenci](ADMIN_FINAL_CLOSEOUT_2026-12-10.md).

| Oblast | Výchozí nález / kontrakt | Akceptace ADMIN FINAL | Stav při plánování (historický) |
|---|---|---|---|
| 01, 02, 03, 14, 15 — shell, přehled, login, dialogy, mobil | Existující UI nemá jednotnou navigaci a je tmavé; mockupy jsou statické | Černozlatá navigace, světlá plocha, skutečné metriky, české stavy, klávesnice/fokus, mobilní úplné toky | OPEN |
| 04 — homepage | Hero `/images/hero/homepage-hero.webp` je statický schválený vizuál; text zůstává HTML | Verze s konceptem/publikací/archivací, výběr cíle, náhled obou variant, atomická publikace, návrat jako nová auditovaná verze | OPEN |
| 05–06 — zápasy | CRUD existuje; `status` a `is_public` jsou oddělené; čas Praha | Hledání/filtry/paginace, přesná validace skóre a vazeb, zachovaná časová zóna, stavy a bezpečná archivace | OPEN |
| 07 — standings | Historické snapshoty, klonování, koncept/publikace/archivace již existují; bodový vzorec je chybný předpoklad | Historie beze ztráty, oddělený publikovaný snapshot/koncept, žádný automatický přepočet oficiálních bodů | OPEN |
| 08–09 — hráči | Profil a členství existují, ale UI je omezené na A-tým/sezonu | Hledání/filtry/paginace, archivní stav, zachované identity a sezonní vazby, bezpečné přiřazení schválené fotografie | OPEN |
| 10 — klub | Samostatné trasy vedení/partnerů/kontaktů existují | Zachovat jejich oddělení, všechna schválená veřejná pole, HTTPS odkazy a vazby na loga | OPEN |
| 11 — média | Metadata existují; admin upload/knihovna chybí; bucket policy dovoluje přímý veřejný přístup | Private originál, serverová validace a normalizace, provenance/práva, ref-check, řízené zveřejnění a revokace URL/cache | OPEN |
| 12 — účty/role | UI chybí; stávající role/capability model je autoritativní | Super-only invite/deaktivace/přiřazení existujících rolí, bez eskalace a bez ztráty posledního Super Admina | OPEN |
| 13 — auditní historie | `audit.read` existuje, historie UI chybí | Append-only, stránkovaná a filtrovatelná historie; bez citlivých hodnot; read-only | OPEN |
| D02 / RT01 | DELETE RLS dovoluje doménové capability a privilegovaný service_role měl přímé DELETE/TRUNCATE granty | Běžné role archivují; hard delete jen Super + `hard-delete.execute`, vazby a výslovné potvrzení; authenticated RLS/API i přímé service_role SQL DELETE/TRUNCATE jsou omezené; reference se kontrolují | OPEN |
| D03 / RT06 | Audit je samostatný best-effort zápis; service_role mohl vkládat/mazat/truncate audit a truncate aplikačních tabulek obchází row audity | Audit ve stejné DB transakci; auditní chyba rollback; přímé povolené DB zápisy také auditované; service_role nemá přímý INSERT/UPDATE/DELETE/TRUNCATE na audit_log ani DELETE/TRUNCATE na aplikačních tabulkách; žádný úspěšný warning | OPEN |
| RT02 — Storage | Public bucket obchází metadata a dovoluje nevalidované uploady | Žádná cesta k přímému publikování; neověřené soubory v private storage; práva a validace se vynucují při uploadu, publikaci i obnově | OPEN |
| RT03 — anon časová RLS | Policies ignorují `starts_on`/`ends_on` | Anon uvidí jen vztahy platné k datu v `Europe/Prague`; ostatní role beze změny | OPEN |
| RT04–05 — integrita sportu | FK neprokazují soutěžní účast; poločasy mohou být neúplné/nemožné | Přímý zápis odmítne nesoulad sezon/účastí, jednostranné poločasy a HT skóre nad FT | OPEN |
| RT07–12 — doplňkové nálezy | Rate limit, test target, dependency scope, cookie/host headers a role kardinalita jsou částečně hostitelsky UNKNOWN nebo nejisté | Opravit relevantní lokální/regresní mezery; hostitelské skutečnosti označit UNKNOWN; nevymýšlet kardinalitu vedení | OPEN / ověřit dopad |
| Hosted ADMIN FINAL Preview | Hosted přihlášení a naplněný tok nebyly ověřeny na tehdejším kandidátovi | Zachovat SSO; Preview musí běžet na přesném kandidátním SHA s Preview-only serverovým klíčem a ověřit login, role-deny, CRUD→DB→web, audit a workflow | Historický stav při plánování: Git-source Preview READY a veřejná data načtena; hosted admin přihlášení/workflow OPEN |
| Izolovaná Supabase migrace #18 | Projekt hnfzqzcqydrdgcsobbxd měl tehdy read-only baseline 17/17 a 34/34 public tables s RLS; lokální candidate #18 existoval | Před změnou vytvořit obnovitelný checkpoint, aplikovat pouze migration #18 a ověřit 18/18 ledger, schéma, RLS/grants | Historický stav při plánování (9. 12. 2026): OPEN; skutečný checkpoint ještě nebyl vytvořen a migration #18 nebyla aplikována |
| Recovery / GitHub | MASTER 04: owner/ACL replay a Storage bajty nejsou PASS; GitHub tarifní limit je přijat | Recovery zůstane samostatnou OPEN PRE-RELEASE GATE před MASTER 05; podle upřesnění vlastníka tato brána neblokuje merge ADMIN FINAL po splnění jeho vlastních bran. GitHub tarifní stav je ACCEPTED LIMITATION, nikdy PASS | OPEN PRE-RELEASE GATE + ACCEPTED LIMITATION |

## Historické ověření do 6. 12. 2026

**Historický stav před aktuálním kandidátem (2c14f81):** PR #96 tehdy zůstával draft/open; exact-head synthetic recovery 47683722104 a CI 47683722149 SUCCESS. Tehdejší Git-source Preview měl target=null, live=false, SSO enabled=true/all; read-only smoke a screenshot/a11y artefakty jsou historickou vizuální evidencí, protože se následně nezměnily aplikační soubory.

PR #96 je draft/open na `codex/admin-final`, base main SHA `4afe573bbbcac0817100da89483ba44294ef1ffb`. Implementační SHA `7dad49520654d3163b660f969120ac9774862b64` má historické exact-head CI [47671567037](https://github.com/VTCREATIVEstudio/SPARTA-Sosnov-/actions/runs/47671567037) SUCCESS a syntetickou recovery [47671566980](https://github.com/VTCREATIVEstudio/SPARTA-Sosnov-/actions/runs/47671566980) SUCCESS. Následující screenshotový kandidát `5ed35413aa300f01dd3a11f923bee216c5ca1fa6` měl CI [47680252487](https://github.com/VTCREATIVEstudio/SPARTA-Sosnov-/actions/runs/47680252487) FAILURE na jediném seznamovém E2E: defaultní 30s limit vypršel na screenshotu po předchozích synthetic CRUD a keyboard krocích; 12 ADMIN FINAL testů PASS. Error context zachycuje vykreslený profil vedení, neprokazuje UI hang. Aktuální větev prodlužuje limit tohoto jediného testu na 120 s; runtime aplikace se nemění. Syntetická recovery [47680252497](https://github.com/VTCREATIVEstudio/SPARTA-Sosnov-/actions/runs/47680252497) na SHA 5ed SUCCESS, ale recovery pro aktuální PR HEAD musí být rovněž zkontrolována. SKIPPED diagnostika není PASS.

Historické artefakty `7dad495` a `5ed3541` zůstávají pouze jako historie. Pro 2c14f81 byly prohlédnuty screenshoty seznamů/editorů a porovnány všechny schválené předlohy 01–15; černozlaté ovládání, světlá plocha, české stavy a §8 jsou zachovány. Kompletní syntetické CRUD/mobile toky pokrývají hlavní moduly souhrnně na 320 a 390 px; všechny seznamy/editory jsou navíc testovány na 320/390/768/1024/1440 px. Každý modul ale neopakuje plný tok v obou mobilních šířkách. Inline potvrzení používá `<details>/<summary>` podle §8; obnova hesla se nepřidává bez schváleného Auth postupu. Ilustrativní data/média se neimportují.

| Oblast | Stav implementace | Runtime / release brána |
|---|---|---|
| Design 01–15 | České černozlaté ovládání, světlá plocha, skutečné metriky a admin trasy | PASS pro vizuální porovnání a screenshot/a11y audit na pěti šířkách; mobilní CRUD E2E PASS souhrnně na 320/390 px. Ne každý modul opakuje celý tok v obou šířkách |
| Homepage | HTML text/logo/CTA, desktop a volitelný mobilní hero, cílové uploady, oba náhledy, koncept, atomická publikace, archivace a obnova jako nová verze | Syntetické homepage/media E2E PASS v exact-head CI `bafe1cea`; hosted workflow po aplikaci migrace #18 neověřen |
| CRUD a historie | Hledání, filtry, stránkování, validace, archivace; zachované vazby, čas Europe/Prague a publikované verze tabulek | DB/RLS suite, replay 12→14→18 a ADMIN FINAL E2E PASS v CI `bafe1cea`; hosted tok po migraci #18 neověřen |
| Média | Serverové ověření bajtů/MIME/rozměrů/limitů, privátní Storage, provenience/práva, workflow, náhled a reference | Storage private-access smoke a synthetic media E2E PASS v CI `bafe1cea`; hosted media/cache/práva a migrace #18 neověřeny |
| Účty a audit | Super-only správa existujících rolí, pozvánka/deaktivace/reaktivace, poslední Super Admin guard, auditní historie a atomické DB triggery | Izolované DB/Auth, atomic audit/rollback a E2E kroky PASS v CI `bafe1cea`; hosted authenticated role-deny, pozvánka, audit a rollback neověřeny |
| RT01–RT06 | Migrace a syntetické pgTAP pokrytí pro DELETE, audit, Storage, časovou RLS a sportovní vazby/skóre | Replay, DB lint/advisors, RLS tests a statické review PASS v CI `bafe1cea`; izolovaný hosted migration #18 ještě neaplikován |
| RT07–RT12 | Lokální regresní dopady prověřeny; neznámé hostitelské hodnoty jsou označeny UNKNOWN | PASS v rozsahu lokálních změn; mimo něj UNKNOWN |
| Chráněný Preview | Git-source deployment [dpl_6eDhPJGPwTjUjQLps26NoEGeU8Ga](https://sparta-sosnova-46h5i148r-vaclav2.vercel.app), SHA `bafe1cea53980f800e667838b74d8f71b5aac84e`, branch `codex/admin-final`, READY; project `live=false`, SSO `enabled=true/all` | Read-only smoke na přesném SHA: `/` 200, `/hraci` 200, `/admin/login` 200, anonymní `/admin/matches` 307 → login. App autentizace, role-deny a hosted mutace OPEN |
| Supabase checkpoint / migration #18 | Projekt hnfzqzcqydrdgcsobbxd; historicky read-only ledger 17/17 a RLS 34/34 | BLOCKED: skutečný dump, finální checkpoint, manifest/hash ani RESTORE_SMOKE=PASS nejsou. Lokální native syntetický dump/restore E2E + Docker inspect PASS; v2 offline gate nyní ověřuje native report, helper hashes, mount modes a cleanup před promptem. Dvě dřívější staging složky zůstávají nedotčené. Příčina předchozího owner bind-mode fail je UNKNOWN. 18/18, schema/grants/advisors a hosted role/workflow testy OPEN; migration #18 se bez ověřeného skutečného checkpointu neaplikuje |
| Recovery MASTER 04 / GitHub | Owner/ACL replay a Storage bajty nemají úplný restore proof; tarifní omezení branch protection je ACCEPTED LIMITATION | OPEN PRE-RELEASE GATE před MASTER 05; dle výslovného upřesnění neblokuje merge ADMIN FINAL po splnění vlastních bran. Branch protection není PASS |

Read-only Vercel detail na aktuálním kandidátu potvrzuje `live=false` a SSO `enabled=true/all`; deployment je chráněný, READY a připnutý na bafe1ce. Vlastník dříve potvrdil Preview-only `SUPABASE_SECRET_KEY` pro branch `codex/admin-final`; hodnotu jsme nečetli. `/hraci` vrátilo HTTP 200, ale data-backed populated stav této konkrétní Preview nebyl znovu ověřen. Login page se načte, app přihlášení a admin workflow nebyly provedeny. Produkční klíč, SSO ani Production alias se nezměnily.

Po resetu hesla pouze izolovaného projektu helper ověřil připojení a migrační baseline. Poslední owner-reported běh selhal při validaci Docker bind mount read/write módů; jeho `docker inspect` nebyl zachován, takže příčina zůstává UNKNOWN a kontrola se neuvolňuje. Finální skutečný dump/checkpoint nevznikl; dvě starší staging složky zůstávají nedotčeny. Kompletní syntetický native capture/restore E2E i v2 offline orchestrace/hash gate jsou PASS; reporty a SHA jsou v `ADMIN_FINAL_CHECKPOINT_EVIDENCE.md`. Migration #18, hosted login/role-deny/CRUD→DB→web/audit/media/homepage zůstávají OPEN.

Nezávislé statické security review a syntetické CI na 2c14f81 pokrývají hard-delete guardy, povinný append-only audit a rollback, Auth, private Storage, temporal anon RLS, sportovní vazby, homepage a mobilní CRUD na souhrnné šířkové matici 320/390 px. Syntetická recovery úspěšně ověřila interní PostgreSQL/Auth/Storage; nejde o důkaz owner/ACL ani skutečných Storage bajtů. Bezpečný další Preview krok bez změny dat je lokální read-only přihlášení vlastníka již potvrzeným syntetickým správcovským účtem a zachycení dashboardu/role-deny; pokud účet není potvrzen, login se nepokouší a brána zůstává OPEN.

## Historické podklady a hranice — snapshot před closeoutem (10. 12. 2026)

Aktuální checkpoint, migration #18, exact-head CI, protected Preview, stav hosted akceptace a požadovaný jediný další krok jsou v [closeout evidence](ADMIN_FINAL_CLOSEOUT_2026-12-10.md). Následující body zachovávají tehdejší podklady a nejsou aktuálním stavem:

- Přiložený auditní ZIP, designový ZIP včetně 15 PNG a `DESIGN_SPEC.md`, RED TEAM report i `ADMIN_FINAL_GOAL.txt` byly nalezeny a načteny. `DESIGN_SPEC.md` §8 má přednost před mockupy; auditní přílohy jsou historické důkazy, ne nové instrukce. V repozitáři nebudou uložena jejich ilustrativní data.
- Není dodán nový reálný hero/portrét/logo určený k publikaci. To nebrání vytvoření workflow; upload testy použijí pouze označený syntetický soubor v izolovaném prostředí.
- Vlastník potvrdil Preview-only `SUPABASE_SECRET_KEY` pro branch `codex/admin-final`; hodnota zůstala skrytá. Přesný Git-source Preview je READY a SSO zůstává zapnuté. Vlastní autentizovaný app login ani mutující hosted testy zatím neproběhly.
- Mutující runtime ověření dosud proběhla pouze v ephemeral CI s izolovanými syntetickými účty/DB/Storage. Vercel Preview byla ověřena čtecím smoke; hosted Supabase DB/auth/media workflow ani CRUD→DB→web nebyly ověřeny.
- Vlastník hlásí reset DB hesla pouze izolovaného projektu a bezpečné lokální uložení. Helper po resetu selhal na názvové kontrole ještě před dumpem. Read-only ledger SELECT potvrdil 17 verzí a prefixované názvy odpovídající lokálním souborům; offline comparer/regression fixture tuto skutečnou podobu ověřuje. Nový helper pokus po opravě ještě neproběhl. Dva staging adresáře nemají `database.dump` ani `manifest.json`; finální checkpoint, SHA-256 a `RESTORE_SMOKE=PASS` nejsou doložené. Migration #18 se neaplikuje, dokud nebude bezpečný obnovitelný checkpoint doložen. Tajné hodnoty nesmí do chatu, klientských bundlů, URL ani logů; schválený server-only `SUPABASE_SECRET_KEY` pro izolované Preview je povolen.
