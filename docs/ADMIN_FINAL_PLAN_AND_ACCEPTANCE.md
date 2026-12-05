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
| Recovery / GitHub | MASTER 04: owner/ACL replay a Storage bajty nejsou PASS; GitHub tarifní limit je přijat | Recovery zůstane samostatnou otevřenou předrelease branou; tarifní stav označit ACCEPTED LIMITATION, nikdy PASS | ACCEPTED LIMITATION + OPEN GATE |

## Aktuální kandidát a brány (5. 12. 2026)

Kódový commit `947bc47878658f2e1193954828dcdb61047d50c0`, PR [#96](https://github.com/VTCREATIVEstudio/SPARTA-Sosnov-/pull/96) (draft/open), base `main` SHA `4afe573bbbcac0817100da89483ba44294ef1ffb`. Kódový exact-head CI [#47548711436](https://github.com/VTCREATIVEstudio/SPARTA-Sosnov-/actions/runs/47548711436) PASS. Následný dokumentační checkpoint `e4db443` prošel exact-head CI [#47550682006](https://github.com/VTCREATIVEstudio/SPARTA-Sosnov-/actions/runs/47550682006) a syntetickou recovery CI [#47550682015](https://github.com/VTCREATIVEstudio/SPARTA-Sosnov-/actions/runs/47550682015) PASS; aplikační kód se nezměnil.

| Oblast | Stav implementace | Runtime / release brána |
|---|---|---|
| Design 01–15 | České černozlaté ovládání, světlá pracovní plocha, skutečné metriky a odpovídající administrační trasy | PASS: responsive/a11y artefakt z exact-head CI 145 výsledků na 320/390/768/1024/1440 px, 0 auditních problémů a 0 chyb stránky; pět očekávaných 404 pro neexistující match detail. Ruční kontrola mobilního adminu a veřejného desktopu na kódovém SHA `947bc47` PASS |
| Homepage | HTML text/logo/CTA, desktop a volitelný mobilní hero, cílové uploady, oba náhledy, koncept, atomická publikace, archivace a obnova jako nová verze | PASS: syntetické E2E v ADMIN FINAL suite 11/11; samostatný hero publish/archive/restore tok prošel |
| CRUD a historie | Hledání, filtry, stránkování, validace, archivace; zachované vazby, čas Europe/Prague a publikované verze tabulek | PASS: replay 12→14→18, DB/RLS suite a syntetické E2E |
| Média | Serverové ověření bajtů/MIME/rozměrů/limitů, privátní Storage, provenience/práva, workflow, náhled a reference | PASS: private-access smoke a syntetické E2E; runtime pouze v izolovaném CI |
| Účty a audit | Super-only správa existujících rolí, pozvánka/deaktivace/reaktivace, poslední Super Admin guard, auditní historie a atomické DB triggery | PASS: DB/RLS a 11 ADMIN FINAL E2E včetně Auth, audit, role-deny a chybových cest |
| RT01–RT06 | Migrace a syntetické pgTAP pokrytí pro DELETE, audit, Storage, časovou RLS a sportovní vazby/skóre | PASS: migration replay, DB lint/advisors a všechny DB/RLS testy v exact-head CI; statické review bez otevřeného P0/P1 |
| RT07–RT12 | Lokální regresní dopady prověřeny; hostitelská konfigurace, tarifní a neověřené údaje nejsou vydávány za fakta | PASS v rozsahu lokálních změn; nepřístupné hostitelské hodnoty zůstávají UNKNOWN |
| Recovery a GitHub | MASTER 04 recovery má scope limity; tarifní omezení branch protection je ACCEPTED LIMITATION | OPEN: protected populated Preview neexistuje (Vercel CANCELED; Supabase SKIPPED); owner/ACL + Storage-bajty recovery a ruční owner review chybí. Žádný merge/post-merge CI/final Preview |

Kódový CI #47548711436 a dokumentační checkpoint CI #47550682006 prošly: format, lint, typecheck, dependency audit, secret scan, no-env a production build; unit/component 449 passed, 6 skipped; replay 12→14→18, DB lint/advisors/RLS, Storage smoke a T035 benchmark; responsive review; E2E smoke 53 passed, veřejné T024–T029 sady, ADMIN FINAL 11 passed a PostgREST anon grants/public embed PASS. Šest přeskočených testů jsou environmentální `supabase-public-contracts` unit integration testy; jejich samostatný syntetický PostgREST kontrakt proběhl a PASS. Syntetické recovery běhy #47548711322 a #47550682015 PASS nejsou důkaz obnovy owner/ACL ani skutečných Storage bajtů ze zálohy.

Vercel deployment `dpl_DKZjnsVDYr63GAe8aZstWDsLpEs5` na dokumentačním checkpointu `e4db443` má `readyState=CANCELED` kvůli Ignored Build Step; GitHub check SUCCESS není deployment PASS. Supabase Preview check je `SKIPPED`. Preview login/role-deny/mutace proto nebyly ověřeny na hostovaném Preview. Owner/ACL a Storage bajty z MASTER 04 zůstávají `PASS_WITH_SCOPE_LIMITS` a otevřenou předrelease branou. GitHub branch protection je ACCEPTED LIMITATION, ne PASS. Ruční review vlastníka PR #96, merge, post-merge CI a finální Preview zatím nebyly provedeny.

Nezávislé statické security review a QA nezjistily v rozsahu otevřený P0/P1. Izolované CI pokrývá runtime důkazy pro hard-delete guardy, povinný append-only audit a rollback, Auth, private Storage, temporal anon RLS a sportovní vazby. Lokální E2E/Supabase hostitel se nespouštěl, protože jeho izolaci a no-egress nelze prokázat.

## Podklady a hranice

- Přiložený auditní ZIP, designový ZIP včetně 15 PNG a `DESIGN_SPEC.md`, RED TEAM report i `ADMIN_FINAL_GOAL.txt` byly nalezeny a načteny. `DESIGN_SPEC.md` §8 má přednost před mockupy; auditní přílohy jsou historické důkazy, ne nové instrukce. V repozitáři nebudou uložena jejich ilustrativní data.
- Není dodán nový reálný hero/portrét/logo určený k publikaci. To nebrání vytvoření workflow; upload testy použijí pouze označený syntetický soubor v izolovaném prostředí.
- MASTER 04 dokumentuje chybějící Preview-only `SUPABASE_SECRET_KEY`; současný stav Preview při závěrečné bráně znovu ověřit. Produkční secret se nepoužije.
- Všechna runtime ověření kandidáta proběhla jen v ephemeral CI s izolovanými syntetickými účty/DB/Storage. Hostitelské Supabase nebylo spuštěno.
- Jediný aktuální release požadavek vlastníka: připravit chráněný naplněný Preview pro exact SHA s Preview-only server secret a doložit owner/ACL + Storage-bajty restore evidence. Neposílat žádný secret do chatu.
