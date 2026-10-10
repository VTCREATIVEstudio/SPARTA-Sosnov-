# T029 → veřejné MVP → F5: závislosti a schvalovací brány

**Stav:** PLANNING ONLY, 10. 10. 2026. **T029: BLOCKED. F5: DEFERRED po veřejném MVP.**
**Repo baseline:** `ae263d958aef36aa7878253adb9b9d833fff65ff`, merge T030-REWORK PR #36.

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
| F4-07 proces          | PR #33 uvádí automatický deploy po merge PR #32 a vypnutí `Deploy to production` potvrzené vlastníkem                                 | MITIGATED / OWNER-CONFIRMED podle closeout evidence; neprohlašovat za přímo přečtené nastavení. Před další migrací samostatný fresh preflight  |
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

## 4. Navazující technické úkoly pro kontrolovaný intake

Níže jsou **PROPOSED** pracovní IDs `INTAKE-P01`–`INTAKE-P05`; nezakládají nové schválené tickety. Není to F5 CMS a není to nový backend. Každý krok má vlastní PR, testy a owner STOP; implementace až po samostatném zadání.

### INTAKE-P01 — úplný neprodukční exporter a mapování

- **Rozsah/závislosti:** číst autorizovaně kompletní admin projekce pěti T030 tabulek a celý katalog včetně `competition_team_entries`; snapshot v2, `local`/`preview`, target/captured_at/export_ref. Navazuje na merged T030-REWORK.
- **Bezpečnost:** ne anon DTO/jen první stránka; autorizovaný read-only operátor, secrets mimo repo, profil pouze ID. Pagination až do úplnosti a stabilní konzistentní snímek, ne rozdílné stránky během souběžného zápisu. Žádný automatický production export v prvním rozsahu.
- **Akceptace/testy:** >1 000 řádků, draft/inactive relace, přesné počty/limity a checksum manifest, chybějící page/permission fail-closed, ≤24h snapshot pro planner. Syntetické local DB + export→plan integration.
- **Riziko/STOP:** `scope: complete-admin-export` je v T030 jen tvrzení; exporter musí úplnost doložit. Owner schválí cílové neprodukční prostředí a přístup před skutečným exportem.

### INTAKE-P02 — skutečné soubory, varianty a řízený upload

- **Rozsah/závislosti:** dávka+rights evidence a reálné soubory → decode/type/size/dimensions/hash kontrola → optimalizace/strip metadata → manifest → privátní originál a schválená public varianta. Reuse pro F5-P05 až po přijetí.
- **Bezpečnost:** server/operátor určuje cesty; žádný neověřený soubor do public bucketu, žádný upsert existujícího veřejného objektu; originální osobní podklady mimo git. D07/D08 z F5 roadmapy platí i zde v odpovídajícím rozsahu.
- **Akceptace/testy:** skutečný MIME nesouhlas, pixel/size limit, SHA mismatch, chybějící práva, EXIF/GPS, public→original vazba evidence, upload fail/retry/orphan cleanup; nonprod Storage read public/deny originals.
- **Riziko/STOP:** transakce DB/Storage neexistuje; výsledek manifestu svázat s reportem, upload approval musí zahrnout vydání bytes. Vlastník schválí varianty/nástroj/práva před uploadem.

### INTAKE-P03 — executor výhradně v izolované neprodukci

- **Rozsah/závislosti:** P01/P02, validní fresh T030 report a konkrétní owner review; přijmout jen `create/update/unchanged`, allowlist pěti projekcí, pořadí FK a atomické změny v DB, audit/count/result receipt.
- **Bezpečnost:** explicitní local/preview target, ověřit project identity/migration history/permissions a canonical batch/snapshot/report/media hashes; očekávaný předchozí row hash/version znovu ověřit těsně před transakcí. Žádné role/secrets/sys timestamps/snapshots v inputu, žádné oslabení RLS ani univerzální privilegované RPC.
- **Akceptace/testy:** dva apply stejné dávky bez duplicity, mezitím změněná data = stop, perm failure/constraint/audit failure = rollback DB, gallery reorder bez unique violation, media failure recovery, žádný produkční target. DB integration/pgTAP + receipt porovnání.
- **Riziko/STOP:** T030 offline validation není atomic executor; nepřidávat `--apply` do planneru ani měnit jeho `can_apply: false`. Owner schválí executor a backup/rollback důkaz; produkční režim zůstává zakázaný.

### INTAKE-P04 — obsahové preview a neprodukční postflight

- **Rozsah/závislosti:** P03 receipt, stejný public Next/Supabase read kontrakt, skutečná média. Preview použije izolované prostředí, nikoli otevřený draft access do produkce.
- **Bezpečnost:** neveřejné preview/noindex, žádné private media URL v public HTML/OG, anon negative a positive DB/Storage checks; oddělené prostředí bez produkčních secretů. Chráněná cílená cache refresh cesta pokud už nutná, ne otevřený endpoint.
- **Akceptace/testy:** counts/IDs vůči reportu, neprázdné match/article/gallery, skutečný object bytes/MIME/alt, nav/404/empty/error, canonical/metadata/sitemap, keyboard a viewport QA. Content reviewer přijme konkrétní preview a manifest.
- **Riziko/STOP:** fixture testy nenahrazují obsahovou akceptaci; rozdíl receipt/report/preview = STOP. Žádné přechody T029 do READY automaticky.

### INTAKE-P05 — návrh produkčního provedení a release runbook

- **Rozsah/závislosti:** přijaté P01–P04, provozní přístup a hosting; připravit odlišný production preflight/approval/backup/apply/postflight/rollback kontrakt. Nejprve pouze reviewovatelný runbook a test v neprodukci.
- **Bezpečnost:** T030 environment `production` výslovně odmítá; jeho local/preview report se nesmí přejmenovat a použít pro production. Případný production executor/report kontrakt vyžaduje samostatné owner rozhodnutí, target binding a nové mapování všech UUID, novou úplnou baseline a konkrétní approval. RLS se kvůli importu nevypíná.
- **Akceptace/testy:** rehearsal zálohy/restore metadata a objektů, rollback změn bez zničení jiné novější práce; neprodukční simulace stale input/403/partial upload/audit failure. Identifikovat aktuální release head/CI a pověřeného operátora.
- **Riziko/STOP:** merge/runbook není oprávnění provést production. **REQUIRES OWNER DECISION:** schválit konkrétní produkční způsob importu a role operátora. Skutečné provedení až na další explicitní žádost, s novým preflightem.

## 5. Posloupnost a význam stavů

| Pořadí | Aktivita                                                   | Povolený výsledek                                                | Co tím nevzniká                                   |
| ------ | ---------------------------------------------------------- | ---------------------------------------------------------------- | ------------------------------------------------- |
| 1      | Toto plánování a draft PR                                  | Dva PROPOSED dokumenty a rozhodnutí k review                     | Implementace, import ani nový READY               |
| 2      | Samostatně schválené intake PR P01–P03                     | Testovaný exporter/file pipeline/executor v neprodukci           | Produkční použití, launch ani F5 UI               |
| 3      | Podklady + fresh neprodukční snapshot + T030 report        | Konkrétní OFFLINE_PLAN a soukromý review                         | Důkaz souborových práv/bytes nebo oprávnění apply |
| 4      | Explicitně povolený neprodukční apply a P04 preview        | Receipt, QA a obsahová akceptace                                 | Produkční schválení                               |
| 5      | P05 runbook, hosting/env/doména a release gate             | Reviewovatelný release kandidát a plán provedení                 | Skutečný deployment                               |
| 6      | Samostatný owner production approval + fresh preflight     | Povolení konkrétního importu/deploymentu                         | Automatický start operace ani PASS postflight     |
| 7      | Pověřený production import, cílená invalidace a postflight | Skutečný doložený stav dat/Storage                               | Automatické přijetí T029                          |
| 8      | Schválený web deployment, live smoke a owner přijetí MVP   | Skutečný launch a uzavření příslušných T029 gates podle evidence | F5 hotovo nebo automaticky zahájeno               |
| 9      | Nové schválení prvního F5 ticketu                          | F5-P01 security foundation; dále P02 Auth a P03 F3               | Změna schváleného pořadí bez rozhodnutí           |

`PLANNING`, `IMPLEMENTED`, `NONPROD VERIFIED`, `OWNER APPROVED FOR PRODUCTION`, `DEPLOYED` a `POSTFLIGHT VERIFIED` vést odděleně. Každý stav má konkrétní commit/target/time/evidence. CI PASS na přesném head je povinnost před merge, nikoli owner approval nebo důkaz produkčního nasazení. Ani T029 READY nesmí nahradit explicitní launch approval.

## 6. Co lze připravit před launch a co zůstává odloženo

**Nyní autorizováno:** jen oba plánovací dokumenty, jejich commit/push a draft PR. Nic z následujícího není autorizováno automaticky.

**Bezpečně připravitelné před public MVP po samostatném zadání:** klubové podklady/práva, soukromé mapování a manifesty; syntetické fixtures; intake P01–P04 v izolované neprodukci; P05 review runbook; rozhodnutí o hosting/domain/access/backup; review F5 capability/security/product otázek. To není výjimka povolující implementovat admin shell/Auth/upload UI před MVP. Společné file utilities se předem připravují pro intake, ne jako skrytý CMS.

**Až po public MVP a novém schválení:** F5 admin/Auth UI a session integration, bootstrap správcovského účtu, nedokončený F3 admin shell/form primitives, veškerý doménový CMS, users/audit UI, běžný upload UI a CMS cache mutations. Pro F5 není potřeba čekat na falešné naplnění statistik; D06 musí přiznat omezený scope.

**Mimo první F5 verzi bez dalšího rozhodnutí:** detailní hráčské/zápasové statistiky a nový model, article-gallery vazba, lightbox, scheduled publishing, externí sync/scraping, analytics/contact form, hromadné složité operace, page builder, nové role. F6–F9 zůstávají schválené navazující fáze pro plnou platformu; dvouetapové veřejné MVP jejich kompletaci nepředstírá.

## 7. Rozhodnutí, rizika a první krok

| Položka                                            | Stav                                                                        | Nutné rozhodnutí / mitigace                                                                                                                     |
| -------------------------------------------------- | --------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------- |
| Historické main vs. PR #33 closeout                | Evidovaný rozdíl, nikoli nová produkční chyba                               | Closeout zůstává samostatný; fresh evidence při příštím autorizovaném úkolu, neopakovat F4-01 migraci                                           |
| Způsob production apply nad rámec offline planneru | **REQUIRES OWNER DECISION**                                                 | Konkrétní postup/executor, target binding, operátor, approval receipt a rollback; žádná změna odmítání production v T030 bez nového zadání      |
| Souborové transformace, limity a public promotion  | **REQUIRES OWNER DECISION**                                                 | D07/D08 v roadmapě: nástroj/varianty/rights evidence a přímá Storage API ochrana                                                                |
| Obsah a provozní odpovědnost                       | **REQUIRES OWNER DECISION**, pokud ještě není potvrzena pro konkrétní dávku | Kdo schvaluje/publikuje a reálná média/mládežní podklady; OQ-08/OQ-11 a kontakt pro rollback                                                    |
| F5 security/product hranice                        | **REQUIRES OWNER DECISION**                                                 | D01–D12 v roadmapě; zejména cookies, hard delete, audit atomicita, author lookup, statistics/editor subset, settings consumers/delegation       |
| Migrační integrace a linked CLI 403                | Provozní riziko dle PR #33, v této práci neověřeno                          | Před skutečným krokem oprávněný přístup a ověřený auto-deploy stav; owner potvrzení není důkaz nového přímého přečtení                          |
| Scope creep                                        | Public MVP by se změnilo na CMS release                                     | Intake omezen na existující pět obsahových projekcí/katalog; chybějící katalogová data řešit zvláštním schváleným scope, ne vymyšlením identity |

**Doporučený nejbližší technický ticket před launch:** INTAKE-P01 — read-only úplný neprodukční exporter pro snapshot v2, až vlastník schválí jeho prostředí a oprávněného operátora. Souběžně může klub dodat obsah; bez konkrétních práv a schválení se nepokračuje k upload/apply.

**První implementační krok administrace po launch:** F5-P01, poté Auth P02 a dokončení F3 P03. Tento návrh nic z toho nespouští. **STOP po vytvoření plánovacího draft PR.**
