# ADMIN FINAL — plán a matice akceptace

**Stav (6. 12. 2026):** IMPLEMENTACE SHA `7dad495` / exact-head CI #47671567037 PASS + synthetic recovery #47671566980 PASS / chráněný populated Git-source Preview READY a public data smoke PASS / checkpoint + migration #18 + authenticated hosted acceptance OPEN / podmíněná squash merge autorizace udělena, kandidát zatím není způsobilý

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

Sloupec „Stav při plánování“ zachycuje výchozí nález před implementací; aktuální stav a pozdější ověřené změny jsou uvedeny v části „Aktuální kandidát a brány“ níže.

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
| Hosted ADMIN FINAL Preview | Hosted přihlášení a naplněný tok nebyly ověřeny na přesném kandidátovi | Zachovat SSO; Preview musí běžet na přesném kandidátním SHA s Preview-only serverovým klíčem a ověřit login, role-deny, CRUD→DB→web, audit a workflow | Historicky OPEN — předchozí automatický deployment CANCELED; aktuální status je níže: Git-source Preview READY a veřejná data načtena; admin přihlášení/workflow zůstávají OPEN |
| Izolovaná Supabase migrace #18 | Projekt hnfzqzcqydrdgcsobbxd má read-only baseline 17/17 a 34/34 public tables s RLS; lokální candidate #18 existuje | Před změnou vytvořit obnovitelný checkpoint, aplikovat pouze migration #18 a ověřit 18/18 ledger, schéma, RLS/grants | Historicky OPEN — helper se statickými kontrolami prošel VerifyOnly, ale předchozí DB pokusy selhaly autentizací před SQL. Aktuální status je níže: reset hlášen hotový, checkpoint stále BLOCKED, bez dumpu/manifestu/SHA/RESTORE_SMOKE; migration #18 neaplikována |
| Recovery / GitHub | MASTER 04: owner/ACL replay a Storage bajty nejsou PASS; GitHub tarifní limit je přijat | Recovery zůstane samostatnou OPEN PRE-RELEASE GATE před MASTER 05; podle upřesnění vlastníka tato brána neblokuje merge ADMIN FINAL po splnění jeho vlastních bran. GitHub tarifní stav je ACCEPTED LIMITATION, nikdy PASS | OPEN PRE-RELEASE GATE + ACCEPTED LIMITATION |

## Aktuální kandidát a brány (6. 12. 2026)

PR #96 zůstává draft/open na `codex/admin-final`, base main SHA `4afe573bbbcac0817100da89483ba44294ef1ffb`. Implementační SHA `7dad49520654d3163b660f969120ac9774862b64` má exact-head CI [47671567037](https://github.com/VTCREATIVEstudio/SPARTA-Sosnov-/actions/runs/47671567037) SUCCESS a syntetickou recovery [47671566980](https://github.com/VTCREATIVEstudio/SPARTA-Sosnov-/actions/runs/47671566980) SUCCESS. Diagnostické uploady SKIPPED bez chyby nejsou důkaz release bran. Aktuální kandidát doplňuje pouze dokumentaci a screenshot/fokus checkpointy do existujících izolovaných E2E; exact-head CI a recovery musí PASS na výsledném HEAD před merge, průběžné výsledky jsou na [PR checks](https://github.com/VTCREATIVEstudio/SPARTA-Sosnov-/pull/96/checks). §8 slugu oprava je součástí implementačního SHA 7dad495.

Artefakty z tohoto exact-head CI: [responsive/a11y `15997875497`](https://github.com/VTCREATIVEstudio/SPARTA-Sosnov-/actions/runs/47671567037/artifacts/15997875497) (91 souborů) a [seznamové screenshoty `15997781624`](https://github.com/VTCREATIVEstudio/SPARTA-Sosnov-/actions/runs/47671567037/artifacts/15997781624) (20 PNG). Nezávislý QA porovnal všech 15 referencí s dostupnými skutečnými snímky a stavem obrazovek; úplná vizuální akceptace však zůstává OPEN. V artefaktech na SHA 7dad495 chyběl screenshot loginu, editoru existujícího hráče a potvrzovacího stavu. Současný E2E diff doplňuje login 390/1440 px, otevřený editor hráče 320/1440 px a inline potvrzení deaktivace účtu 320/1440 px; přidává také Enter otevřít/zavřít a fokus zpět na spouštěcí prvek. Aplikace používá nativní `<details>/<summary>` inline potvrzení, nikoli modální overlay; screenshot a keyboard check ověřují skutečný stav. Obnova hesla se nefotí ani nezavádí bez schváleného Auth postupu dle §8. Reference 01/02/04/05/06/07/08/11/12/13/15 jsou jen částečné či mají rozdílnou strukturu/empty state; reference 10 odpovídá rozdělení vedení, partnerů a kontaktů. Mobilní screenshot 320 px nenahrazuje celé mobilní CRUD toky. Data a média z maket se neimportují.

| Oblast | Stav implementace | Runtime / release brána |
|---|---|---|
| Design 01–15 | České černozlaté ovládání, světlá plocha, skutečné metriky a admin trasy | PARTIAL: artefakty výše; všech 15 referencí prošlo QA porovnáním, ale chybějící/částečné snímky a plné mobilní toky drží vizuální bránu OPEN |
| Homepage | HTML text/logo/CTA, desktop a volitelný mobilní hero, cílové uploady, oba náhledy, koncept, atomická publikace, archivace a obnova jako nová verze | PASS v syntetickém ADMIN FINAL E2E a hero publish/archive/restore; hosted homepage workflow neověřen |
| CRUD a historie | Hledání, filtry, stránkování, validace, archivace; zachované vazby, čas Europe/Prague a publikované verze tabulek | PASS v syntetickém DB/RLS suite a E2E, migration replay 12→14→18; hosted tok po migraci #18 neověřen |
| Média | Serverové ověření bajtů/MIME/rozměrů/limitů, privátní Storage, provenience/práva, workflow, náhled a reference | PASS pouze v izolovaném CI; hosted media/cache/práva a migrace #18 neověřeny |
| Účty a audit | Super-only správa existujících rolí, pozvánka/deaktivace/reaktivace, poslední Super Admin guard, auditní historie a atomické DB triggery | PASS v izolovaném DB/Auth a E2E; hosted authenticated role-deny, pozvánka, audit a rollback neověřeny |
| RT01–RT06 | Migrace a syntetické pgTAP pokrytí pro DELETE, audit, Storage, časovou RLS a sportovní vazby/skóre | PASS v CI replay, DB lint/advisors a statickém review bez otevřeného P0/P1; izolovaný hosted migration #18 ještě neaplikován |
| RT07–RT12 | Lokální regresní dopady prověřeny; neznámé hostitelské hodnoty jsou označeny UNKNOWN | PASS v rozsahu lokálních změn; mimo něj UNKNOWN |
| Chráněný Preview | Git-source deployment [dpl_GMdJ6iZ943aZApbF4NJirA9cVuDj](https://sparta-sosnova-4hlwwqxii-vaclav2.vercel.app), přesný SHA 7dad495…, branch `codex/admin-final`, `READY`, `target=null`; projekt `live=false`, SSO `enabled=true/all` | Populated public data PASS: `/hraci` 200 s 12 profily načtenými přes Supabase public data-access; `/` 200. `/admin/login` 200 bez chybového ověření, `/admin/matches` 307 → login. App autentizace, role-deny a hosted mutace OPEN |
| Supabase checkpoint / migration #18 | Projekt `hnfzqzcqydrdgcsobbxd`, dříve ověřen baseline 17/17 a RLS 34/34 | BLOCKED podle uživatelem poskytnutého checkpoint statusu: dva staging adresáře bez `database.dump`/`manifest.json`; žádný finální checkpoint, SHA ani `RESTORE_SMOKE=PASS`. Vlastník hlásí reset hesla hotový; po resetu zde nebyl další pokus. 18/18, schema/grants po migraci a hosted zápis OPEN; migration #18 se nepoužije bez checkpointu |
| Recovery MASTER 04 / GitHub | Owner/ACL replay a Storage bajty nemají úplný restore proof; tarifní omezení branch protection je ACCEPTED LIMITATION | OPEN PRE-RELEASE GATE před MASTER 05; dle výslovného upřesnění neblokuje merge ADMIN FINAL po splnění vlastních bran. Branch protection není PASS |

Přes Vercel CLI byla zachována ochrana deploymentu; project read-only detail potvrzuje `live=false`, SSO `enabled=true`, scope `all`; deployment má `target=null` a pouze větevní Preview alias. Vlastník dříve potvrdil Preview-only nastavení serverového `SUPABASE_SECRET_KEY` pro branch `codex/admin-final`; secret jsme nečetli. `/hraci` vrátilo 12 profilových odkazů. Zdrojová cesta tohoto přesného SHA používá serverový Supabase data-access a při absenci public Supabase prostředí vrací error state, proto je veřejná datová část Preview populated. Login page se načte, ale app přihlášení nebylo provedeno. Nepoužili jsme produkční klíč, nezměnili SSO ani nepřidali žádný deployment alias do Production.

Vlastník hlásí, že databázové heslo resetoval pouze pro izolovaný projekt a bezpečně je uložil. Do helperu nebylo po resetu znovu zadáno a žádný další pokus neproběhl. Dle posledního hlášení jsou na P: dva `checkpoint-staging-*` bez dumpu a manifestu; finální `database-checkpoint-*`, SHA-256 a `RESTORE_SMOKE=PASS` nejsou doložené. Migrace #18 se neaplikuje. Žádný hosted DB write nenastal. Hostované login/role-deny/CRUD→DB→web/audit/media/homepage testy proto zůstávají OPEN.

Nezávislé statické security review a syntetické CI pokrývají hard-delete guardy, povinný append-only audit a rollback, Auth, private Storage, temporal anon RLS a sportovní vazby. Syntetická recovery úspěšně ověřila interní PostgreSQL/Auth/Storage po restartu a syntetický restore; nejde o důkaz owner/ACL ani skutečných Storage bajtů. Bezpečný další Preview krok bez změny dat je lokální read-only přihlášení vlastníka existujícím syntetickým správcovským účtem a zachycení aktuálního dashboardu; pokud takový účet není potvrzen, login se nepokouší a zůstává OPEN.

## Podklady a hranice

- Přiložený auditní ZIP, designový ZIP včetně 15 PNG a `DESIGN_SPEC.md`, RED TEAM report i `ADMIN_FINAL_GOAL.txt` byly nalezeny a načteny. `DESIGN_SPEC.md` §8 má přednost před mockupy; auditní přílohy jsou historické důkazy, ne nové instrukce. V repozitáři nebudou uložena jejich ilustrativní data.
- Není dodán nový reálný hero/portrét/logo určený k publikaci. To nebrání vytvoření workflow; upload testy použijí pouze označený syntetický soubor v izolovaném prostředí.
- Vlastník potvrdil Preview-only `SUPABASE_SECRET_KEY` pro branch `codex/admin-final`; hodnota zůstala skrytá. Přesný Git-source Preview je READY a SSO zůstává zapnuté. Vlastní autentizovaný app login ani mutující hosted testy zatím neproběhly.
- Mutující runtime ověření dosud proběhla pouze v ephemeral CI s izolovanými syntetickými účty/DB/Storage. Vercel Preview byla ověřena čtecím smoke; hosted Supabase DB/auth/media workflow ani CRUD→DB→web nebyly ověřeny.
- Vlastník hlásí reset DB hesla pouze izolovaného projektu a bezpečné lokální uložení. Následný checkpoint helper nebyl znovu spuštěn. Aktuální checkpoint status dodaný uživatelem uvádí dva staging adresáře bez `database.dump` a `manifest.json`; finální checkpoint, SHA-256 a `RESTORE_SMOKE=PASS` nejsou doložené. Migrace #18 se neaplikuje, dokud nebude bezpečný obnovitelný checkpoint doložen. Tajné hodnoty nesmí do chatu, klientských bundlů, URL ani logů; schválený server-only `SUPABASE_SECRET_KEY` pro izolované Preview je povolen.
