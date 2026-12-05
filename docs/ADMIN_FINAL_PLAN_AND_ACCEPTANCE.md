# ADMIN FINAL — plán a matice akceptace

**Stav:** IMPLEMENTACE KANDIDÁTA / CI a Preview brány PENDING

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

| Oblast | Stav implementace | Runtime / release brána |
|---|---|---|
| Design 01–15 | České černozlaté ovládání, světlá pracovní plocha, skutečné metriky a odpovídající administrační trasy | Plná WCAG 2.2 AA, klávesnice, responzivní snímky a ruční vizuální review čekají na CI/Preview |
| Homepage | HTML text/logo/CTA, upload desktopu a mobilu, dva náhledy, koncept, atomická publikace, archivace i obnova jako nová verze | Syntetický upload → DB → veřejný web, rollback a obnova čekají na isolated CI |
| CRUD a historie | Hledání, filtry, stránkování, validace, archivace; zachované vazby, čas Europe/Prague a publikované verze tabulek | DB replay, role-deny a úplný E2E tok čekají na CI |
| Média | Serverové ověření bajtů/MIME/rozměrů/limitů, privátní Storage, provenience/práva, workflow, náhled a reference | Storage/Auth runtime, neověřený upload, přímá URL a cache testy čekají na CI |
| Účty a audit | Super-only správa existujících rolí, pozvánka/deaktivace/reaktivace, poslední Super Admin guard, auditní historie a atomické DB triggery | Auth workflow, D02 role-deny, D03 rollback, pgTAP a audit bez hodnot čekají na CI |
| RT01–RT06 | Migrace a nové syntetické pgTAP pokrytí pro DELETE, audit, Storage, časovou RLS a sportovní vazby/skóre | Replay, Supabase lint/advisors a DB tests čekají na exact-head CI |
| RT07–RT12 | Lokální regresní dopady prověřeny; hostitelská konfigurace, tarifní a neověřené údaje nejsou vydávány za fakta | Zbývající hostitelské hodnoty zůstávají UNKNOWN |
| Recovery a GitHub | MASTER 04 recovery zůstává otevřená; tarifní omezení branch protection je ACCEPTED LIMITATION | Recovery není PASS; exact-head CI, ruční review, Preview, merge, post-merge CI a finální Preview jsou PENDING |

Lokálně proběhly: format:check, lint, typecheck, unit testy (436 passed, 6 skipped), security:dependencies (0 zranitelností), security:secrets, build se syntetickým SITE_URL, git diff --check a Playwright discovery (65 testů). Build a discovery neprokazují běh databáze. E2E ani Supabase CLI nebyly spuštěny na tomto hostiteli, protože izolaci jeho již běžících kontejnerů a no-egress nelze prokázat. Všechny runtime brány kandidáta zatím zůstávají PENDING.

Nezávislá statická security kontrola a nezávislé QA nezjistily v rozsahu kandidáta P0/P1. Zapracovány jsou P2 opravy pro korelaci nejistého Auth pozvání bez opakovaného odeslání, povinný alt/provenienci/držitele práv, odebrání přímého SQL DELETE/TRUNCATE service_role a zákaz přímých audit insert/update/delete/truncate. Poslední dva body čekají na nezávislý statický readback a runtime pgTAP. Statické review nenahrazuje runtime ověření.

## Podklady a hranice

- Přiložený auditní ZIP, designový ZIP včetně 15 PNG a `DESIGN_SPEC.md`, RED TEAM report i `ADMIN_FINAL_GOAL.txt` byly nalezeny a načteny. V repozitáři nebudou uložena jejich ilustrativní data.
- Není dodán nový reálný hero/portrét/logo určený k publikaci. To nebrání vytvoření workflow; upload testy použijí pouze označený syntetický soubor v izolovaném prostředí.
- MASTER 04 dokumentuje chybějící Preview-only `SUPABASE_SECRET_KEY`; současný stav Preview při závěrečné bráně znovu ověřit. Produkční secret se nepoužije.
- No-egress izolaci lokálního Supabase runtime je nutné před spuštěním služeb doložit; současný audit ji neměl ověřenou.
- Zatím nebyla spuštěna runtime kontrola nové větve a žádná kontrola se neoznačuje jako PASS na základě historického CI.
