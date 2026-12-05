# ADMIN FINAL — plán a matice akceptace

**Stav:** IMPLEMENTACE KANDIDÁTA A EXACT-HEAD CI PASS / PŘEDRELEASE BRÁNY BLOCKED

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

| Oblast | Výchozí nález / kontrakt | Akceptace ADMIN FINAL | Stav při plánování |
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
| Hosted ADMIN FINAL Preview | Hosted přihlášení a naplněný tok nebyly ověřeny na přesném kandidátovi | Zachovat SSO; Preview musí běžet na přesném kandidátním SHA s Preview-only serverovým klíčem a ověřit login, role-deny, CRUD→DB→web, audit a workflow | OPEN — deployment CANCELED, branch secret chybí |
| Izolovaná Supabase migrace #18 | Projekt Preview obsahuje 17/17 baseline migrací; 34/34 public tables mají RLS; lokální migration #18 zahrnuje backfill a změny vazeb | Před změnou vytvořit obnovitelný checkpoint, aplikovat migration #18 a ověřit 18/18 ledger, schéma, RLS a grants | OPEN — CLI dump/backup endpoint vrací 403; žádný zápis proveden |
| Recovery / GitHub | MASTER 04: owner/ACL replay a Storage bajty nejsou PASS; GitHub tarifní limit je přijat | Recovery zůstane samostatnou OPEN PRE-RELEASE GATE před MASTER 05; podle upřesnění vlastníka tato brána neblokuje merge ADMIN FINAL po splnění jeho vlastních bran. GitHub tarifní stav je ACCEPTED LIMITATION, nikdy PASS | OPEN PRE-RELEASE GATE + ACCEPTED LIMITATION |

## Aktuální kandidát a brány (5. 12. 2026)

PR [#96](https://github.com/VTCREATIVEstudio/SPARTA-Sosnov-/pull/96) zůstává draft/open na větvi `codex/admin-final`, base `main` SHA `4afe573bbbcac0817100da89483ba44294ef1ffb`. Aplikační SHA `947bc47878658f2e1193954828dcdb61047d50c0` i následný dokumentační HEAD `d908634b2f3a538d1e444ac2fa8f7507b80ad73f` prošly exact-head CI; syntetická recovery na `d908634` také PASS. Lokální oprava mobilního štítku vyžaduje nové exact-head CI.

| Oblast | Stav implementace | Runtime / release brána |
|---|---|---|
| Design 01–15 | České černozlaté ovládání, světlá plocha, skutečné metriky a admin trasy | PARTIAL: CI axe artefakt měl 145 výsledků, 0 auditních problémů a 0 chyb stránky; nezávislé porovnání našlo zalomený mobilní label hráčů, opravený lokálně a čekající na CI. Hosted populated-data porovnání a screenshoty loginu/editorů/dialogů/01 zatím chybí |
| Homepage | HTML text/logo/CTA, desktop a volitelný mobilní hero, cílové uploady, oba náhledy, koncept, atomická publikace, archivace a obnova jako nová verze | PASS: syntetické E2E v ADMIN FINAL suite 11/11; samostatný hero publish/archive/restore tok prošel |
| CRUD a historie | Hledání, filtry, stránkování, validace, archivace; zachované vazby, čas Europe/Prague a publikované verze tabulek | PASS: replay 12→14→18, DB/RLS suite a syntetické E2E |
| Média | Serverové ověření bajtů/MIME/rozměrů/limitů, privátní Storage, provenience/práva, workflow, náhled a reference | PASS: private-access smoke a syntetické E2E; runtime pouze v izolovaném CI |
| Účty a audit | Super-only správa existujících rolí, pozvánka/deaktivace/reaktivace, poslední Super Admin guard, auditní historie a atomické DB triggery | PASS: DB/RLS a 11 ADMIN FINAL E2E včetně Auth, audit, role-deny a chybových cest |
| RT01–RT06 | Migrace a syntetické pgTAP pokrytí pro DELETE, audit, Storage, časovou RLS a sportovní vazby/skóre | PASS: migration replay, DB lint/advisors a všechny DB/RLS testy v exact-head CI; statické review bez otevřeného P0/P1 |
| RT07–RT12 | Lokální regresní dopady prověřeny; hostitelská konfigurace, tarifní a neověřené údaje nejsou vydávány za fakta | PASS v rozsahu lokálních změn; nepřístupné hostitelské hodnoty zůstávají UNKNOWN |
| Hosted Preview a izolovaná migrace | Supabase `hnfzqzcqydrdgcsobbxd` je ACTIVE_HEALTHY, ledger 17/17 a RLS 34/34; Vercel SSO zůstává zapnuté pro all deployments | OPEN pro vlastní ADMIN FINAL: přesný Preview neexistuje, branch secret chybí; CLI `db dump --dry-run` a `backups list` vrací 403, proto není checkpoint ani aplikovaná migrace #18 |
| Recovery MASTER 04 / GitHub | Owner/ACL replay a Storage bajty nemají úplný restore proof; tarifní omezení branch protection je ACCEPTED LIMITATION | OPEN PRE-RELEASE GATE před MASTER 05; dle výslovného upřesnění neblokuje merge ADMIN FINAL po splnění jeho vlastních bran. Branch protection není PASS |

Kódový CI #47548711436 a dokumentační checkpoint CI #47550682006 prošly: format, lint, typecheck, dependency audit, secret scan, no-env a production build; unit/component 449 passed, 6 skipped; replay 12→14→18, DB lint/advisors/RLS, Storage smoke a T035 benchmark; responsive review; E2E smoke 53 passed, veřejné T024–T029 sady, ADMIN FINAL 11 passed a PostgREST anon grants/public embed PASS. Šest přeskočených testů jsou environmentální `supabase-public-contracts` unit integration testy; jejich samostatný syntetický PostgREST kontrakt proběhl a PASS. Syntetické recovery běhy #47548711322 a #47550682015 PASS nejsou důkaz obnovy owner/ACL ani skutečných Storage bajtů ze zálohy.

Vercel deployment `dpl_A4Pmutp9RV4ApXYP59mfbnNQ7V4M` na přesném SHA `d908634` má `readyState=CANCELED` kvůli Ignored Build Step; Vercel check SUCCESS není deployment PASS. Supabase Preview check je `SKIPPED`. SSO zůstává zapnuté na všech deploymentech. Candidate branch nemá vlastní Preview `SUPABASE_SECRET_KEY`. Hosted login/role-deny/mutace proto zatím nejsou ověřeny. Read-only preflight izolovaného Supabase potvrdil 17/17 migrations a 34/34 RLS-enabled public tables. CLI `db dump --dry-run` i `backups list` skončily 403; není obnovitelný checkpoint a migration #18 nebyla aplikována. Žádná hosted DB změna neproběhla. Ruční review a merge jsou odloženy do dokončení vlastních ADMIN FINAL bran. Recovery owner/ACL + Storage bajtů zůstává zvlášť OPEN PRE-RELEASE GATE před MASTER 05 a neblokuje merge ADMIN FINAL po splnění jeho vlastních bran.

Nezávislé statické security review a syntetické CI pokrývají hard-delete guardy, povinný append-only audit a rollback, Auth, private Storage, temporal anon RLS a sportovní vazby. Hosted Supabase preflight byl pouze read-only: identity/status, migration ledger 17/17, tabulky/RLS 34/34 a grants. Supabase CLI 2.118.0 vrátil 403 pro `db dump --dry-run` i `backups list`; nebyl vytvořen checkpoint ani proveden hosted DB write, proto security runtime po aplikaci migration #18 ještě nebyl ověřen. `get_issues` hlásí baseline warnings pro SECURITY DEFINER RPC a vypnutou ochranu před uniklými hesly; jejich dopad je nutné znovu prověřit po migraci, bez změny Auth nastavení před ověřením stávajícího MFA/recovery kontraktu.

## Podklady a hranice

- Přiložený auditní ZIP, designový ZIP včetně 15 PNG a `DESIGN_SPEC.md`, RED TEAM report i `ADMIN_FINAL_GOAL.txt` byly nalezeny a načteny. `DESIGN_SPEC.md` §8 má přednost před mockupy; auditní přílohy jsou historické důkazy, ne nové instrukce. V repozitáři nebudou uložena jejich ilustrativní data.
- Není dodán nový reálný hero/portrét/logo určený k publikaci. To nebrání vytvoření workflow; upload testy použijí pouze označený syntetický soubor v izolovaném prostředí.
- MASTER 04 dokumentuje chybějící Preview-only `SUPABASE_SECRET_KEY`; současný stav Preview při závěrečné bráně znovu ověřit. Produkční secret se nepoužije.
- Mutující runtime ověření kandidáta proběhla jen v ephemeral CI s izolovanými syntetickými účty/DB/Storage. Hostované Supabase bylo použito pouze pro read-only preflight; přihlášení ani mutace zatím neproběhly.
- Owner UI krok pro Preview: nastavit `SUPABASE_SECRET_KEY` z izolovaného projektu pouze pro Vercel Preview branch `codex/admin-final`; nikdy Production ani secret z jiného projektu. Hodnotu neposílat do chatu.
- Před změnou hostované DB je nutný obnovitelný checkpoint. CLI identita na tomto pracovním hostiteli má 403 pro dump/backup endpoint; oprávnění ani přístupové údaje nebyly změněny. Po získání bezpečného lokálního přístupu ověřit checkpoint, potom aplikovat #18 a provést schema/RLS/grants check.
