# T029 → veřejné MVP → F5: závislosti a schvalovací brány

## MASTER 02 — navazující realizační plán (1. 12. 2026)

Tento oddíl doplňuje historický plán níže. Je plánem nad aktuálním kandidátem
MASTER 01, nikoli schválením nových funkcí, veřejného spuštění nebo produkčních
zápisů. Podrobné existující kontrakty a rozhodnutí zůstávají ve F5 roadmapě,
technické architektuře a specifikaci CMS; rozpory musí rozhodnout vlastník.

**Aktualizace 1. 12. 2026:** opakovatelný bezplatný DB staging je čistý
Supabase v GitHub Actions se syntetickým seedem. M6 na P: doplnil scoped
rehearsal skutečného DB archivu: kandidátní ACL migrace prošla, 22/22 pgTAP
kontrol prošlo a snapshot-derived rollback vrátil normalizované aplikační
ACL/default ACL na produkční baseline. To neověřuje GoTrue přihlášení ani
Storage bajty; produkce má 0 Storage objektů. Cloudový Supabase účet má jen
produkční větev `main`; Vercel Preview nemá Supabase/Postgres proměnné a
zobrazuje fallbacky. Skutečný Auth/Storage recovery a owner/infra brány zůstávají
otevřené. T035 ani zelené CI samotné neotvírají F5 implementaci; přesný rozsah
je v [T035 runbooku](T035_FINAL_INTEGRATION_RUNBOOK.md).

1. **Základ a data:** po schválené integraci ověřit integrovaný SHA, recovery,
   práva a Preview. Zachovat jeden PostgreSQL model a existující public DTO,
   RLS, Storage kontrakty a offline intake. Akceptace: opakovatelný syntetický
   tok a žádné neautorizované čtení či zápis.
2. **Veřejný web a klubová data:** přijmout stávající routy `/`, `/klub`,
   `/kontakt`, `/tymy` a `/tymy/[slug]`, `/hraci` a `/hraci/[slug]`, `/zapasy`
   a `/zapasy/archiv`, `/tabulka`, `/statistiky`, `/novinky` a
   `/novinky/[slug]`, `/galerie` a `/galerie/[slug]`, `/partneri`. Doplnit pouze
   klubem schválený obsah nad autoritativními zdroji. Nedoložené výsledky a
   statistiky zůstanou v pravdivém prázdném stavu. Akceptace: správné zdroje,
   metadata/SEO, klávesnicová navigace, empty/error stavy a 320/390/768/1440 px.
3. **Auth a CMS:** po schválení F5 navázat serverovými session, capability
   kontrolou a auditovatelnými mutacemi; postupně dokončit doménové editory,
   workflow koncept/publikace a administration. Akceptace: negativní role/RLS,
   refresh/logout/revokace, konflikty editace a auditní stopa.
4. **Média a formuláře:** ověřit oddělení originálů a veřejných variant,
   skutečný typ a velikost souboru, práva, alt text, upload a obnovu. Kontaktní
   formulář řešit samostatným rozhodnutím o doručování, osobních údajích,
   ochraně proti zneužití a nákladech. Akceptace: neprodukční end-to-end tok,
   zamítnuté nebezpečné soubory a nepřístupné privátní originály.
5. **UX a prémiový vzhled:** vycházet ze schválené identity a reálných médií;
   navrhnout veřejné i administrační stavy bez falešných dat. Akceptace:
   desktop/mobil, klávesnice, focus, kontrast, reduced motion a kontrola
   vlastníkem na přesném chráněném Preview.

Klub dodá a schválí aktuální identity, kontakty, soupisku, sportovní zdroje,
partnery a loga, texty a fotografie včetně oprávnění a pravidel pro mládež;
zároveň určí schvalovatele obsahu a provozní odpovědnost. Automatizace záloh,
monitoring, retence, off-site kopie a bezpečné credentials zůstávají samostatné
provozní brány před finálním spuštěním. Chybějící údaje nesmějí být domýšleny.
První technický vstup pro realizaci zůstává dokončení PR #72 a owner review
zjištění MASTER 01: skutečná obnova/rollback, GitHub enforcement, auto-deploy
switches, G-03 a zbytkové Auth riziko. Jejich stav je průběžně zaznamenán v
[`CURRENT_STATE.md`](../CURRENT_STATE.md); přesné testovací/release hranice jsou
v [T035 runbooku](T035_FINAL_INTEGRATION_RUNBOOK.md).

**Stav:** PLANNING ONLY, aktualizováno 1. 12. 2026. **T029: BLOCKED. F5:
DEFERRED po veřejném MVP.** Tento plán nepovoluje import, cloudové staging
prostředí, produkční změnu ani implementaci F5.

Tento dokument rozlišuje hotový offline příjem od dosud neexistujícího importu a plánu administrace. Žádná zde popsaná operace není tímto dokumentem autorizována. Neprovedl se produkční přístup, import, upload, migrace ani deployment. Neopakuje se audit všech veřejných rout.

Zdroje: [AGENTS](../AGENTS.md), [architektura](../TECHNICAL_ARCHITECTURE.md), [CMS specifikace](../ADMIN_CMS_SPECIFICATION.md), [implementační plán](../IMPLEMENTATION_PLAN.md), [aktuální stav](../CURRENT_STATE.md), [tickety](TICKETS.md), [workflow](CODEX_DEVELOPMENT_WORKFLOW.md), [T029 příjem obsahu](T029_PUBLIC_CONTENT_INTAKE.md), [T030 nástroj](T030_CONTENT_INTAKE_PLANNER.md) a [F5 roadmapa](F5_ADMIN_CMS_ROADMAP.md). Veřejné kontrakty T019–T028 a jednoho autoritativního modelu se zachovávají.

## 1. Co je hotové a která evidence není živé ověření

| Položka               | Stav a zdroj                                                                                                                          | Důsledek                                                                                                                                       |
| --------------------- | ------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------- |
| T019–T028             | DONE dle zadání a repo evidence                                                                                                       | Neznovuimplementovat public moduly                                                                                                             |
| T030-REWORK           | GitHub PR #36 MERGED, merge `ae263d9`; aktuální main na tomto SHA                                                                     | Offline planner má opravy snapshot v2/competition entries, half-time páru, Prague data a JSON kontrol; žádný executor                          |
| T030 plánovací výstup | `OFFLINE_PLAN`, `can_apply: false`, JSON inputs/report mimo repo; source/snapshot/evidence hashes                                     | PASS offline validace není import approval, byte validation ani public-MVP readiness                                                           |
| T029/PR #32           | PR #32 MERGED jako `cecb5a9ce7e76dc99fc5d1b66a29398c115111f6`; font lokální, auditní migrace/testy v main                             | Starý Turbopack Google-font startup problém není bez nového selhání aktuální blocker; green CI není produkční akceptace                        |
| PR #33                | OPEN, čtený head `38bbe3714406fd4ffdc7c221da6ca22916634a7b`; šest dokumentů pouze pro samostatný closeout                             | Žádná změna těchto šesti dokumentů ani tohoto PR v rámci plánování; zde pouze odkaz na jeho evidenci                                           |
| F4-01 postflight      | PR #33 uvádí ověření 10. 10. od 02:52 UTC: historie 12/12, všech 12 interních anon čtení zakázáno, veřejný allowlist/dotazy zachované | Doložená novější náprava v uvedeném rozsahu, nikoli nové produkční ověření tímto úkolem. Migraci/historii neopakovat podle starých vět na main |
| F4-07 proces          | Vlastník 10. 10. potvrdil vypnutí `Deploy to production`; současný Supabase přepínač ani Vercel auto-deploy nebyly tímto potvrzením nově přečteny | Historical OWNER-CONFIRMED; aktuální stav **UNKNOWN**, před další migrací fresh kontrola v dashboardu a potvrzení release operátorem |
| Obsah/Storage/hosting | PR #33 eviduje při postflightu prázdné matches/articles/galleries a oba buckety, nepřipravený hosting/doménu a linked CLI 403         | Zůstávající obsahové/provozní blockers; skutečný současný stav se v této práci neověřoval                                                      |
| F3/F5                 | F3 public-only hotovo, admin shell/forms odloženy; F5 pouze specifikace a backend foundation                                          | Public MVP nesmí čekat na implementaci CMS; po launchi nejprve security/Auth/F3, ne rovnou editory                                             |

[PR #33](https://github.com/VTCREATIVEstudio/SPARTA-Sosnov-/pull/33) je zdroj konkrétní předané postflight evidence, není merged zdroj pravdy ani živý production snapshot. `CURRENT_STATE.md`, `docs/TICKETS.md` a `docs/T030_CONTENT_INTAKE_PLANNER.md` na baseline dosud obsahují starší stavy. Tento úkol jejich rozpor zaznamenává, neřeší jejich closeout a nevyvozuje nový P1 z již doloženě opraveného F4-01. Při budoucím technickém úkolu použít fresh schválený stav; pokud se rozchází evidence, **REQUIRES OWNER DECISION** a žádný produkční zápis.

## 2. Co blokuje veřejné MVP

| Brána                      | Co chybí                                                                                              | Nutný důkaz, nikoli pouhý plán                                                                                                                    |
| -------------------------- | ----------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------- |
| Schválený obsah            | Neprázdné ověřené zápasy, články a galerie se skutečnými schválenými fotografiemi                     | Konkrétní klubem schválená dávka, oficiální zdroje/časy, práva/omezení fotografií a významové alt texty                                           |
| Technická cesta importu    | Autorizovaný úplný snapshot exporter, file verification/variants/upload, executor, preview/postflight | Repeatable nonprod export → offline report → neprodukční apply → veřejné rendering QA a recovery test                                             |
| Provozní oprávnění         | Oprávněný operátor, ověřený cílový projekt a postup migrací; linked CLI 403 dle PR #33                | Přístup pro konkrétní povolený postup, historie/granty/RLS preflight, doložené vypnutí auto deploye; 403 se neobchází vymyšleným zápisem historie |
| Hosting a doména           | Vlastnictví služeb, production/preview env, DNS/TLS, schválený HTTPS SITE_URL a canonical origin      | Skutečné prostředí s odpovědnou osobou, build env a deploy evidence; žádné tokeny v reportu                                                       |
| Obsahová/veřejná akceptace | Reálné object URL, stránky/metadata, přístupnost/responsive, nav a empty/error stavy                  | Preview se schváleným obsahem na 320/390/768/1440 px; role/anon/Storage negativní a pozitivní postflight, bounded route smoke                     |
| Release approval           | Exact release head/CI, záloha/rollback, provozní kontakty a vlastníkovo přijetí                       | Neprodukční acceptance, samostatný production approval, skutečný deployment a následný smoke; samotný merge není launch                           |

F4-02 je celkově BLOCKED podle novějšího closeoutu; F4-01 dílčí technická náprava jej ani T029 neuzavírá. Statistiky bez ověřeného zdroje zachovají schválený empty state; nepotřebujeme před MVP nový statistikový model. Contact form, analytics a externí sync nejsou nové release podmínky.

## 3. Dodávky a schválení vlastníka klubu

| Dodávka / rozhodnutí   | Přesný obsah                                                                                                                  | Kdy je nutné                                                                                                        |
| ---------------------- | ----------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------- |
| Zápasy                 | Oficiální `fotbal.cz` URL a external ID, edice/sezona/účast, obě strany, místo, termín/timezone, stav a výsledek, verified_at | Před schválením každého importního reportu; znovu ověřit změny termínu/výsledku před apply                          |
| Články                 | Text od admina/zpravodaje, author/schvalovatel, category, excerpt, datum/stav a validní vztahy                                | Před reportem; jen stávající body v1, žádný nově zvolený rich format                                                |
| Fotografie/galerie     | Originály, zdroj, oprávnění, osoby/omezení, soukromá rights evidence, názvy/popisy/cover/order/alt                            | Před variant/upload; zvlášť potvrdit osoby a mládežní publikační proces. Souhlas se neodvozuje z checkboxu planneru |
| Mapování katalogu      | Stávající UUID podle prostředí; nová katal. entita jen podle skutečného zdroje a zvláštního rozsahu                           | Před fresh snapshotem/reportem; nepřevzít FK z jiného prostředí                                                     |
| Operátor a služby      | Kdo smí export/apply, účet/projekt, hosting owner, DNS, recovery/rollback kontakt                                             | Před neprodukčním exportem a později před produkčním approval                                                       |
| Review konkrétní dávky | Canonical input/snapshot/report hashes, nové/změněné/odmítnuté řádky a všechny review položky, media manifest                 | Před každým povoleným apply; změna vstupů zneplatní staré approval                                                  |
| Preview acceptance     | Reálný article/match/gallery a skutečný veřejný objekt, metadata, mobil/a11y, obsahová správnost                              | Po neprodukčním apply, před jakoukoli produkční autorizací                                                          |
| Produkční schválení    | Cíl, release commit, přesná dávka remapovaná na production, backup, čas/operátor a postflight/rollback                        | Samostatně před importem/deployem; T030 report neakceptuje production target                                        |
| Zahájení F5            | Přijetí public MVP a schválení navržené roadmapy/decision registry                                                            | Až po skutečném veřejném launchi; žádná automatická implementace po draft PR                                        |

Veškeré privátní podklady/JSON/photos/reports zůstávají mimo repo, GitHub PR i veřejné CI artefakty. V repozitáři jsou pouze syntetické fixtures, kontrakty a bezpečný souhrn. Zpravodaj a technický operátor jsou odpovědnosti osob, nepřidávají se nové Auth role.

## 4. Souhrnná mapa intake → autoritativní plán T031

Jedinou autoritativní detailní realizační roadmapou před-MVP importu je `docs/T031_CONTROLLED_CONTENT_IMPORT_PLAN.md` z [PR #37](https://github.com/VTCREATIVEstudio/SPARTA-Sosnov-/pull/37), zde ověřená na head `9417140ad53e63ccebdd8d91c1304b53c675535d`: [detailní úkoly T031-01 až T031-10 (§8)](https://github.com/VTCREATIVEstudio/SPARTA-Sosnov-/blob/9417140ad53e63ccebdd8d91c1304b53c675535d/docs/T031_CONTROLLED_CONTENT_IMPORT_PLAN.md#8-pořadí-malých-samostatných-úkolů). `INTAKE-P01`–`INTAKE-P05` jsou pouze souhrnné orientační skupiny tohoto plánu, nikoli samostatné tickety, PR nebo druhý backlog. Rozsah, závislosti, testy, otevřená rozhodnutí a owner approval gates se přebírají z T031; tento přehled nepřiděluje žádné oprávnění k implementaci, připojení ani zápisu.

| Souhrnná skupina                                                      | Detailní úkoly T031                                                                                                                                                                                  | Význam a bezpečnostní STOP                                                                                                                                                                                                                                                                                                                                                                                                                                                                                           |
| --------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| INTAKE-P01 — exportní kontrakt, úplný neprodukční snapshot a mapování | T031-01 + T031-02; podklady/mapování T031-03                                                                                                                                                         | Nejprve review kontraktů a owner rozhodnutí o cíli, operátorovi a přístupovém režimu; žádné živé připojení v 01. Zvláštní approval exportního účtu/projektu před prvním živým exportem v 02. Doložit úplnost a konzistentní snapshot, limity a ochranu soukromých souborů; neúplnost = STOP.                                                                                                                                                                                                                         |
| Souběžný klubový příjem pro všechny skupiny                           | [T031-03 (§5)](https://github.com/VTCREATIVEstudio/SPARTA-Sosnov-/blob/9417140ad53e63ccebdd8d91c1304b53c675535d/docs/T031_CONTROLLED_CONTENT_IMPORT_PLAN.md#5-c--příjem-skutečného-klubového-obsahu) | Klub připravuje podklady souběžně s 02: ručně potvrzené zdroje/fakta, texty, práva a omezení fotografií, stabilní mapování a schválené empty states. Sporné údaje/chybějící účast = BLOCKED; žádný scraping ani upload. T031-03 nesplývá s technickým exporterem.                                                                                                                                                                                                                                                    |
| INTAKE-P02 — skutečné soubory, varianty a upload                      | T031-04 + T031-06                                                                                                                                                                                    | V 04 owner schválí mediální profil, případnou závislost, skutečné varianty/alt a zveřejnění samotných bytes. Upload 06 až po dry-run 05: zvláštní approval cíle, práv, variant a cleanup postupu před prvním uploadem. Originály privátní, bez upsert, ověření bytes/hashů; orphan/nejistý výsledek = recovery STOP.                                                                                                                                                                                                 |
| INTAKE-P03 — read-only dry-run a neprodukční executor                 | T031-05 + T031-07                                                                                                                                                                                    | V 05 žádné DB/Storage mutace ani audit; přepočet reportu/hashů a všechny reviews vyřešeny před owner approval přesného neprodukčního pilotu. Executor 07 až po upload adaptéru 06, code/DB security review a zvláštním povolení neprodukčních zápisů: celá dávka a audit v jedné transakci, konflikty fail-closed, NO-OP rerun. Přístupový režim podle T031 §4; privilegovaný režim nelze vydávat za RLS-enforced. Produkce odmítnuta, nedostatečná práva = STOP bez automatických grantů nebo vypnutí RLS/triggerů. |
| INTAKE-P04 — pilot, postflight/recovery a obsahové preview            | T031-08 + T031-09                                                                                                                                                                                    | Owner přijme technický pilot, postflight, NO-OP a skutečný recovery/restore nácvik v 08; rozšíření dávky vyžaduje nový snapshot/approval. QA 09 až nad přesným preview buildem a skutečným obsahem se schváleným hostingem: anon/role/Storage, soukromí, čerstvé cache, SEO a 4 viewporty. Neúspěšný upload/commit/postflight/QA zastaví pokračování; owner GO je pouze k přípravě produkčního ticketu.                                                                                                              |
| INTAKE-P05 — samostatný produkční kontrakt/runbook                    | T031-10                                                                                                                                                                                              | Po přijaté 09 a aktuálních provozních branách T029 vznikne cílově vázaný production balíček, nový snapshot/mapování, backup/recovery a postflight plán. Preview balíček nelze přeznačit na production; změna cíle/hashů/schema či neúplný hosting = NO-GO. Nové explicitní povolení před jakýmkoli produkčním zápisem; release rozhodnutí ještě zvlášť.                                                                                                                                                              |

Pořadí provádění z T031 §8: **01 → 02; souběžně klubové 03 → 04; potom 05 → 06 → 07 → 08 → 09; 10 je samostatná schvalovací hranice.** Souhrnné P02/P03 tedy nejsou lineární pořadí PR; jejich detailní kroky se střídají podle těchto závislostí. Syntetické části bez reálných podkladů, živý neprodukční export a skutečné uploady/zápisy mají různé podmínky S/K/N/O z T031, žádná skupinová autorizace je neslučuje.

Platí všechny [GO/NO-GO a STOP brány T031 (§7)](https://github.com/VTCREATIVEstudio/SPARTA-Sosnov-/blob/9417140ad53e63ccebdd8d91c1304b53c675535d/docs/T031_CONTROLLED_CONTENT_IMPORT_PLAN.md#7-e--neprodukční-preview-a-brány) a recovery pravidla §4/§6: nejasný projekt/práva, neúplný nebo starý snapshot, změněná baseline/schválené hashe, chybějící approval, neověřený zdroj/práva/bytes/FK, embargovaná public varianta, veřejný originál/interní údaje, neobnovitelná záloha, `COMMIT_UNKNOWN`, chybějící audit, `RECOVERY_REQUIRED` nebo nesplněná QA znamenají STOP. Neznámý commit se nereprodukuje slepým retry; cleanup/kompenzace nesmí přepsat cizí novější změny a audit zůstává append-only. T030 zůstává offline s `can_apply: false`; production odmítání jeho v1/v2 kontraktů se nemění. NOT RUN/BLOCKED není PASS. T029 zůstává BLOCKED a F5 až po skutečném veřejném launchi a novém schválení.

## 5. Posloupnost a význam stavů

| Pořadí | Aktivita                                                   | Povolený výsledek                                                | Co tím nevzniká                                   |
| ------ | ---------------------------------------------------------- | ---------------------------------------------------------------- | ------------------------------------------------- |
| 1      | Toto plánování a draft PR                                  | Dva PROPOSED dokumenty a rozhodnutí k review                     | Implementace, import ani nový READY               |
| 2      | Samostatně schválené kroky T031-01–07 dle §8 T031          | Testovaný exporter/file pipeline/executor v neprodukci           | Produkční použití, launch ani F5 UI               |
| 3      | Podklady + fresh neprodukční snapshot + T030 report        | Konkrétní OFFLINE_PLAN a soukromý review                         | Důkaz souborových práv/bytes nebo oprávnění apply |
| 4      | Povolený pilot/postflight T031-08 a preview QA T031-09     | Receipt, QA a obsahová akceptace                                 | Produkční schválení                               |
| 5      | T031-10 runbook, hosting/env/doména a release gate         | Reviewovatelný release kandidát a plán provedení                 | Skutečný deployment                               |
| 6      | Samostatný owner production approval + fresh preflight     | Povolení konkrétního importu/deploymentu                         | Automatický start operace ani PASS postflight     |
| 7      | Pověřený production import, cílená invalidace a postflight | Skutečný doložený stav dat/Storage                               | Automatické přijetí T029                          |
| 8      | Schválený web deployment, live smoke a owner přijetí MVP   | Skutečný launch a uzavření příslušných T029 gates podle evidence | F5 hotovo nebo automaticky zahájeno               |
| 9      | Nové schválení prvního F5 ticketu                          | F5-P01 security foundation; dále P02 Auth a P03 F3               | Změna schváleného pořadí bez rozhodnutí           |

`PLANNING`, `IMPLEMENTED`, `NONPROD VERIFIED`, `OWNER APPROVED FOR PRODUCTION`, `DEPLOYED` a `POSTFLIGHT VERIFIED` vést odděleně. Každý stav má konkrétní commit/target/time/evidence. CI PASS na přesném head je povinnost před merge, nikoli owner approval nebo důkaz produkčního nasazení. Ani T029 READY nesmí nahradit explicitní launch approval.

## 6. Co lze připravit před launch a co zůstává odloženo

**Nyní autorizováno:** jen oba plánovací dokumenty, jejich commit/push a draft PR. Nic z následujícího není autorizováno automaticky.

**Bezpečně připravitelné před public MVP po samostatném zadání:** klubové podklady/práva, soukromé mapování a manifesty; syntetické fixtures; povolené kroky T031-01–09 podle podmínek S/K/N/O; T031-10 review runbook; rozhodnutí o hosting/domain/access/backup; review F5 capability/security/product otázek. To není výjimka povolující implementovat admin shell/Auth/upload UI před MVP. Společné file utilities se předem připravují pro intake, ne jako skrytý CMS.

**Až po public MVP a novém schválení:** F5 admin/Auth UI a session integration, bootstrap správcovského účtu, nedokončený F3 admin shell/form primitives, veškerý doménový CMS, users/audit UI, běžný upload UI a CMS cache mutations. Pro F5 není potřeba čekat na falešné naplnění statistik; D06 musí přiznat omezený scope.

**Mimo první F5 verzi bez dalšího rozhodnutí:** detailní hráčské/zápasové statistiky a nový model, article-gallery vazba, lightbox, scheduled publishing, externí sync/scraping, analytics/contact form, hromadné složité operace, page builder, nové role. F6–F9 zůstávají schválené navazující fáze pro plnou platformu; dvouetapové veřejné MVP jejich kompletaci nepředstírá.

## 7. Rozhodnutí, rizika a první krok

| Položka                                            | Stav                                                                        | Nutné rozhodnutí / mitigace                                                                                                                     |
| -------------------------------------------------- | --------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------- |
| Historické main vs. PR #33 closeout                | Evidovaný rozdíl, nikoli nová produkční chyba                               | Closeout zůstává samostatný; fresh evidence při příštím autorizovaném úkolu, neopakovat F4-01 migraci                                           |
| Způsob production apply nad rámec offline planneru | **REQUIRES OWNER DECISION**                                                 | Konkrétní postup/executor, target binding, operátor, approval receipt a rollback; žádná změna odmítání production v T030 bez nového zadání      |
| Souborové transformace, limity a public promotion  | **REQUIRES OWNER DECISION**                                                 | Pro intake T031-01/04/06 a §6/§9: mediální profil, práva a zveřejnění bytes; F5 D07/D08 zůstávají samostatné CMS otázky                         |
| Obsah a provozní odpovědnost                       | **REQUIRES OWNER DECISION**, pokud ještě není potvrzena pro konkrétní dávku | Kdo schvaluje/publikuje a reálná média/mládežní podklady; OQ-08/OQ-11 a kontakt pro rollback                                                    |
| F5 security/product hranice                        | **REQUIRES OWNER DECISION**                                                 | D01–D12 v roadmapě; zejména cookies, hard delete, audit atomicita, author lookup, statistics/editor subset, settings consumers/delegation       |
| Migrační integrace a linked CLI 403                | Provozní riziko dle PR #33, v této práci neověřeno                          | Před skutečným krokem oprávněný přístup a ověřený auto-deploy stav; owner potvrzení není důkaz nového přímého přečtení                          |
| Scope creep                                        | Public MVP by se změnilo na CMS release                                     | Intake omezen na existující pět obsahových projekcí/katalog; chybějící katalogová data řešit zvláštním schváleným scope, ne vymyšlením identity |

**Doporučený nejbližší technický ticket před launch:** T031-01 — syntetické exportní kontrakty a rozhodnutí o operátorském přístupu, bez skutečných podkladů a živého připojení, po samostatném owner review/zadání podle PR #37. Následuje T031-02; klub může souběžně připravovat T031-03. INTAKE-P01 je pouze jejich souhrnná mapa; bez konkrétních práv a schválení se nepokračuje k upload/apply.

**První implementační krok administrace po launch:** F5-P01, poté Auth P02 a dokončení F3 P03. Tento návrh nic z toho nespouští. **STOP po vytvoření plánovacího draft PR.**
