# SPARTA SOSNOVÁ — REGISTR TICKETŮ

## G-02 / G-09 — hosted Preview, 15. 12. 2026

**Historický předmigrační důkaz.** Přímé anonymní Storage API před #21 vracelo 200 a CLI původně skončilo 403. Následná aplikace #19–#21 a výsledky po migraci jsou doložené níže.

**P1 / VERIFIED / OWNER ACCEPTED pro hosted Preview.** Chráněný Preview na source `f7ca88a298abd60cf04a5655ba7f198a257f8a64` má ledger 21/21, privátní `club-public`, 0 Storage policies a 0/18 admin RPC s EXECUTE pro `service_role`. Skutečné syntetické relace ověřily přihlášení, refresh, logout, zamítnutí přímého Storage s platným JWT a autorizační hranice. Stejné URL loga vrátilo 200 a po deaktivaci partnera, tieru či odmítnutí práv 404 s no-store. Oba schválené testovací objekty byly odstraněny, archivovaná metadata zůstávají. Vlastník potvrdil HttpOnly=true, Secure=true a SameSite=Lax v Edge DevTools. Ruční CDN purge zůstává BLOCKED / PLAN LIMITATION. Bezpečnostní rizika a release omezení uvádí [hosted validace](G02_G09_HOSTED_VALIDATION.md). Produkce zůstává PRE-PRODUCTION / RELEASE BLOCKED.

**Historický ADMIN FINAL closeout před merge (10. 12. 2026):** vlastní hosted akceptační brány PASS; V tomto snapshotu bylo PR #96 OPEN/DRAFT; následně bylo sloučeno do main na SHA a0a0025288ad73aa93ba3a2a462699724df8ff38. Hosted rollback fail-injection přes admin UI skončil chybou a read-only porovnání potvrdilo nezměněný cílový řádek, audit, ledger 18/18 i fingerprint; dočasný trigger/funkce jsou odstraněné. Runtime log neobsahuje text DB výjimky, další mutační pokus není plánován. Aplikační revize `bd1ac60a70720a372be12d2209894825b1b2c2c0` odpovídá kódu kandidáta `3e4b47d2553e91ceb4d70b3f393eb2d6b6214fd2`; exact-head CI [48473619579](https://github.com/VTCREATIVEstudio/SPARTA-Sosnov-/actions/runs/48473619579) a T031 synthetic recovery [48473619598](https://github.com/VTCREATIVEstudio/SPARTA-Sosnov-/actions/runs/48473619598) SUCCESS. Následné exact-head CI a squash merge proběhly; aktuální stav PR #96 je merged na uvedeném SHA. Tyto předmerge kroky jsou historické a nejsou otevřeným backlogem. Owner/ACL a úplná obnova Storage bajtů zůstávají samostatnou OPEN PRE-RELEASE GATE před MASTER 05; GitHub tarifní omezení zůstává ACCEPTED LIMITATION.

## Aktuální konsolidovaný registr a FD-01 rozhodnutí — 13. 12. 2026

Tato část je živá aktualizace registru. MASTER_ISSUE_REGISTER.md a MASTER_FINAL_ROADMAP.md zůstávají neměnnými položkami auditního ZIP; nevytváří se jejich druhá kopie. Aktuální registr zůstává docs/TICKETS.md, aktuální pořadí realizace je v IMPLEMENTATION_PLAN.md §24. Původní FD-01 klasifikace kandidátů zůstává zachována; sloupec Continuity níže používá požadovanou klasifikaci DONE / PARTIAL / DUPLICATE / SUPERSEDED / REVALIDATION REQUIRED / NEW / BLOCKED a uvádí jen rozdíl proti doloženému stavu.

### FD-01 — integrovaný main a dokumentační closeout (13. 12. 2026)

**APPLICATION INTEGRATED / POST-MERGE CI PASS — DOCUMENTATION CLOSEOUT AWAITING APPROVAL.** Produkce zůstává PRE-PRODUCTION / RELEASE BLOCKED.

- PR #98 MERGED jako `ad6ea2916709349403e52e1e364d651f542b5154` ze schváleného source `c230431e852b8961e5b54287b2214099a082ea1f`, base `a0a0025288ad73aa93ba3a2a462699724df8ff38`. Je to aktuální integrovaný vývojový základ. Source, PR test merge `7ae2839…` a nový main mají shodný tree `f6103e4f885084fac6a293a36738aac2d7674e40`.
- Post-merge CI [#502](https://github.com/VTCREATIVEstudio/SPARTA-Sosnov-/actions/runs/49062780191) **PASS** přímo na main `ad6ea2916709349403e52e1e364d651f542b5154`; source SHA = tested SHA. Předmerge CI [#501](https://github.com/VTCREATIVEstudio/SPARTA-Sosnov-/actions/runs/49052585416) PASS testovalo PR merge `7ae2839…` při source `c230431…`. Jeho PR-only T035 výkonové důkazy se zachovávají; push tyto podmíněné kroky přeskočil. Syntetická recovery [#174](https://github.com/VTCREATIVEstudio/SPARTA-Sosnov-/actions/runs/49052585470) je nadále PASS na `c230431…`, neopakována díky shodě obsahu. Jde o izolované syntetické prostředí, nikoli hosted ani produkční PASS.
- CI log #502: scan 190 315 znaků, 0 raw privileged secrets, 0 JWT, 0 DB URL s heslem a 0 raw označených credentials; 1 secret redaction marker, 26 GitHub maskovaných credential hodnot. Starší #500 log nebyl odstraněn ani měněn. Failure-output sanitizer má platné cílené unit testy 4/4; skutečný failure start nebyl nově vyvolán.
- PR #51/#52/#59/#63/#97 byly po CI PASS uzavřeny bez merge s odůvodněním. Jejich větve a důkazy zůstaly zachované na původních SHA. Jedinečné historické podklady #52 se neztrácejí a jejich PARTIAL/DEFER požadavky nejsou uzavřením PR označené DONE. V okamžiku closeout kontroly nejsou otevřené žádné PR.
- GitHub rozpočty Actions/Packages $0 / Usage blocked byly ověřeny read-only; snapshot artefaktů je 67 / 415 656 023 B, souhrnná storage účtu zůstává UNKNOWN. Vercel main/integration deployment-disabled a žádný deployment pro nový SHA. Supabase Deploy to production vypnutý **OWNER CONFIRMED**; přístup prod/Preview po reconnectu je rovněž owner-confirmed, současný connector gateway vrací Unknown tool. Žádné provider nastavení, hosted migrace, produkční data, zálohy ani soubory v původních worktrees se touto integrací neměnily.
- Původní lokální checkpoint `d6f372a0a44e8bab152138269597734b278d3251` zůstává beze změny. Jeho dokumentační obsah je zapracován do lokálního closeout kandidáta z nového main na `codex/fd01-merge-closeout-20261213`; jedinou konfigurací navíc je explicitní Vercel deployment-disable této větve. Kandidát čeká na samostatné schválení přesného SHA pro push a následný squash merge. Žádný nový dokumentační PR ještě nevznikl.
- G-02/G-09 hosted security/media jsou VERIFIED / OWNER ACCEPTED v rozsahu Preview. FD-04, doména/DNS/TLS, obsah/práva, finální T029 a provozní/rollback brány zůstávají otevřené. FD-03 UNKNOWN / DEFERRED, FD-07 poslední a F5 po MVP.

### Základna a uzavírací archiv

Při předchozím branch-audit snapshotu byla základnou origin/main `a0a0025288ad73aa93ba3a2a462699724df8ff38`, shodná s checkpointem branch auditu z 11. 12. Inventář při source-consolidation review dne 12. 12. zaznamenal 104 branch refs, 64 worktrees (59 připojených k větvi a 5 detached), 9 dirty worktrees s 80 položkami statusu a 55 čistých worktrees. Jde o časový snímek; původní větve, worktrees a změny zůstávají zachovány. PR #96 je merged do této SHA; exact-main verify #48483871122 PASS, Supabase Preview SKIPPED. Níže uvedená rozhodnutí FD-01 vycházejí ze stavu PR a porovnání obsahu/cest; samotná commit ancestry není důkazem integrace.

Auditní základ: SPARTA_MASTER_RECONCILIATION_FINAL.zip, 64 729 B, SHA-256 FF0BEAEDAC7F8E26EE979F2FA7EB5B5327849ED78BDF9AB4ECBCCE270A7C863D. ZIP obsahuje devět položek a interní kontrola záznamů prošla. Stejný hash mají dvě ověřené kopie: jedna v chráněném restore tree a druhá v Downloads. Přístupová práva kopie v restore tree jsou owner/SYSTEM/Administrators; Downloads kopie navíc přiznává CodexSandboxUsers ReadAndExecute a C: je nešifrované. Nic nebylo přesouváno, mazáno ani ACL upraveno.

LC-01 inventory z D: uvádí zdroj v snapshotu 407519f108d6b1c9cb5e12507ed157b1e4649bbd4ade20065f14e5d26445544f a úspěšnou R02 Drive obnovu se shodou SHA. Příslušné Restic kořenové adresáře nyní existují; jejich read-data kontrola se neopakovala. Aktuální Drive metadata potvrzují owner-only objekt R02 supplemental ZIP (owner-only Drive reference withheld) a transfer manifest (owner-only Drive reference withheld); manifest výslovně nese SourceZIP_SHA256 FF0BEAEDAC7F8E26EE979F2FA7EB5B5327849ED78BDF9AB4ECBCCE270A7C863D. Supplemental ZIP má jiný hash, protože obsahuje Restic přírůstek, nikoli přímo plaintextový master ZIP.

Commit `69acb8525c829b00c7141431bfa60f6364c44dbd` je sourozenecký dokumentační commit přímo nad main `a0a0025`, nikoli předek této větve. Převzat je pouze jeho dosud chybějící přesný [návrh úklidu LC-02](LC02_CLEANUP_PROPOSAL.md) a tato korekce D/E evidence: hlavní reporty, inventory, manifest, sanitizovaná diagnostika a restore test log se shodují; `LC02_PROGRESS.log` se liší (D: 3 497 B, E: 3 401 B; obě hashované kopie jsou v manifestu). Nelze tvrdit, že se shodují všechny diagnostické logy. Sibling commit se nepřevzal celý, protože jeho tehdejší tvrzení FD-01/FD-03 `UNKNOWN` a nezměněném stavu webu byla následně nahrazena owner-accepted FD-01 výsledkem a kontinuitní aktualizací. Nic nebylo mazáno.

Evidence má dvě zastaralé lokální položky: FD04_FD07_HANDOVER.md nejprve uvádí, že ZIP chybí, ale pozdější dodatek již správně potvrzuje jeho zařazení a R02 obnovu. BACKUP_INVENTORY.csv zároveň tvrdí, že tři plaintext výstupy pod zaznamenaným restore tree zůstaly po blokovaném úklidu přítomné; při tomto read-only ověření jejich přesné zapsané cesty neexistovaly. Jiné dvě obsahově shodné kopie ZIPu zůstávají dostupné. Znovuobnova ani cleanup se neprovedly. Oprava těchto historických záznamů patří do samostatné řízené evidence aktualizace.

### Rozhodovací matice kandidátů FD-01

| Kandidát | FD-01 rozhodnutí | Continuity | Doložený stav a přesně zbývající práce |
|---|---|---|---|
| PR #96 ADMIN FINAL / GOAL 01 | ALREADY INTEGRATED | DONE | PR #96 je podle GitHub stavu MERGED a jeho obsah je od merge `a0a0025288ad73aa93ba3a2a462699724df8ff38` součástí nynějšího main `ad6ea2916709349403e52e1e364d651f542b5154`; exact-main verify #48483871122 PASS. Squash merge znamená, že ancestry původní větve není podmínkou. ADMIN FINAL je DONE v přijatém rozsahu; T029, recovery a release zůstávají samostatné brány. |
| ADMIN_FINAL_PLAN_AND_ACCEPTANCE — předmerge status | — | SUPERSEDED | Dokument obsahuje datovaný historický stav PR #96 OPEN/DRAFT a předmerge checklist. Aktuální oprava je v [`ADMIN_FINAL_CLOSEOUT_2026-12-10.md`](ADMIN_FINAL_CLOSEOUT_2026-12-10.md) a [`CURRENT_STATE.md`](../CURRENT_STATE.md). Historické kroky neotevírat jako backlog. |
| PR #97 security/admin / RED TEAM follow-up | ACCEPT WITH CHANGES | DONE — aplikační rozdíl v main; hosted brány oddělené | Vlastník schválil aplikační rozdíl. Source head `a7cc2d88063ae1c5a055c6954ec4a2d60f4d2b89` a jeho CI #48599017412 / synthetic recovery #48599017510 jsou historické důkazy pouze pro původní SHA. PR #98 na source `c230431e852b8961e5b54287b2214099a082ea1f` zachovává přijaté migrace #19/#20 a doplňuje migration #21: privátní `club-public`, žádné přímé Storage SELECT policies, public RLS filtr aktivních/schválených práv a endpoint vybírající jen anon-grantované sloupce. SSR cookies zůstávají beze změny: server `HttpOnly`, `SameSite=Lax`, production `Secure`; browser helper explicitně `HttpOnly=false` bez aplikační call site. CI #501 **PASS** na merge ref `7ae2839bfdf4f9da9a6e6ebdb255baba444a72b9`; T031 #174 **PASS** na source `c230431e…`. GitHub CI pokrylo replay 12→14→21, DB/RLS, Storage, Auth/session a E2E; jde o syntetický runner, nikoli hosted Preview. Hosted migration #21, CDN purge a dříve známé URL smoke zůstávají NOT TESTED. Lokální Supabase CLI se znovu nespouštělo. Veřejný log #500 odhalil jednou lokální `sb_secret_*` z `supabase start`; CI #501 log scan (217 512 znaků): 0 raw privileged klíčů, 0 JWT, 0 DB URL s heslem a 0 raw credential values; jeden secret redaction marker. Klientský `sb_publishable_*` key se objevil 29×; je záměrně public a není privileged. GitHub maskoval 29 hodnot `SUPABASE_SECRET_KEY`; lokální unit testy redakce 4/4 PASS. Review našlo a opravilo projekci `rights_status`, kterou anon grant nepovoluje; cílený media-route test i historická lokální typecheck/lint/format kontroly PASS. PR #97 CLOSED bez merge jako nahrazený po PR #98 squash `ad6ea291…` a CI #502 PASS; zdrojová větev zachována. |
| RED TEAM 01 — původních 12 nálezů | — | PARTIAL | Report `SPARTA_RED_TEAM_01_REPORT.md`, baseline `4f01b3d9f0e89ce07c396a6b9a4826351873775c`, pokrývá statické review, nikoli produkční/runtime důkaz. ADMIN FINAL/#96 uzavřel svůj přijatý rozsah RT01–RT12; follow-up rozdíly jsou vedeny u G-02/G-09/G-10/G-11. Celý RED TEAM scan neopakovat. |
| PR #51 / T031 local restore sandbox | SUPERSEDED | SUPERSEDED | Head `5cb146bc1a5871798f9072c158f941f6f886c540`, base `94b0359efa71cee0a4bd68d5969a4fffbf64b448`, 3 commity / 3 soubory, 37 za tehdejším main při source auditu; historické CI PASS, Preview SKIPPED. Cesta `docs/T031_LOCAL_RESTORE_SANDBOX.md` už existuje na main; starší retry plán překonaly pozdější RB10/T035/LC důkazy. Zachovat jako historii, nepřenášet ani neopakovat restore. CLOSED bez merge po PR #98 / CI #502; [uzavírací důvod](https://github.com/VTCREATIVEstudio/SPARTA-Sosnov-/pull/51#issuecomment-7665438420), zdrojová větev a důkazy zachovány. |
| PR #52 / T031 NET-02/NET-03 harness | DEFER | PARTIAL | Head `2a2f2f124fcebaf70318673330fee3fa87737e1f`, base `94b0359efa71cee0a4bd68d5969a4fffbf64b448`, 3 commity / 5 souborů, 37 za tehdejším main při source auditu; historické CI PASS, Preview SKIPPED. Dvě dokumentační a dvě Compose cesty nejsou v main, ale popisují starší syntetický harness. NET-02 je PARTIAL; NET-03 prokazuje jen scoped synthetic DB/Auth chování, nikoli současnou úplnou recovery. Nepřenášet ani znovu nepoužívat starý harness bez změněného a schváleného cíle. Dirty soubory v root worktree jsou mimo PR head a zůstávají nedotčeny. CLOSED bez merge po PR #98 / CI #502; [uzavírací důvod](https://github.com/VTCREATIVEstudio/SPARTA-Sosnov-/pull/52#issuecomment-7665439040), zdrojová větev a důkazy zachovány. |
| PR #59 / T034 carousel | DEFER | SUPERSEDED | Head `712c50d1ca38405b3668cc84848f9943a0b15d54`, base `ad11772e84afbdc6dd31c9445feb669757e0c313`; zavádí třífotkový carousel proti současnému `HomepageHero` datovému kontraktu. Vlastník 12. 12. výslovně schválil statický hero bez carouselu; PR #59 nepřenášet. Zbývá dodat přesný originální asset, práva a crop, nikoli rozhodovat o carouselu. CI z 31. 10. je historické. CLOSED bez merge po PR #98 / CI #502; [uzavírací důvod](https://github.com/VTCREATIVEstudio/SPARTA-Sosnov-/pull/59#issuecomment-7665439521), zdrojová větev a důkazy zachovány. |
| PR #63 / T031-RB-03 | SUPERSEDED | SUPERSEDED | Head `41662d645f12b10b11e9166472c7afd0d8a461de`, starý dokumentační preflight. Pozdější RB10 M3–M6, T035 a LC-01/LC-02 pokrývají své zdokumentované dílčí rozsahy, ale samy neuzavírají FD-04. Zachovat jako historický důkaz; nepřenášet ani neopakovat preflight. CLOSED bez merge po PR #98 / CI #502; [uzavírací důvod](https://github.com/VTCREATIVEstudio/SPARTA-Sosnov-/pull/63#issuecomment-7665439959), zdrojová větev a důkazy zachovány. |
| Primární checkout T031-03 / G-06 | DEFER | PARTIAL | Offline validace v [`T031_CONTROLLED_CONTENT_IMPORT_PLAN.md`](T031_CONTROLLED_CONTENT_IMPORT_PLAN.md) je `PARTIAL / NOT IMPORT READY`, `can_apply=false`; 26 řádků nemá úplné oficiální ID/source URL a FK/standings mapování. Pro MVP B ověřit pouze skutečně publikovaný obsah. Zbývá doložit zdroj, stabilní identitu, vazby a práva pro vybrané zápasy; import zůstává samostatně schvalovaný a neprovedený. |
| Worktree T031-RB10 | DEFER | PARTIAL | Run `T031-RB10-M3-20261130T200215-39ecb1df`: archiv DB `D7B0DC3D26E1FAAB45B7CF80AD167272E55365EAC3246BB676FC44DF4D309612`; M5 izolovaná PG 17.6.1.166 obnovila 73 user tables, 1 Auth user, 1 Auth session, 2 buckety / 0 objektů a 57 RLS tabulek; restore použil `--no-owner --no-acl`, takže role/ACL parity není doložena. M6 hash-ověřená sekundární kopie report SHA `75DE2FAF9B535E40FDEA6760F06CF918E2D1D09EB30155223223C1C7D3409E18`. Jde o historický DB scope, nikoli aktuální FD-04. Zbývá přesně vymezený nový checkpoint až po samostatném schválení; nepřidávat neaktivní automation/credential/retention kroky. |
| T034 statický prototyp, contact sheets a untracked media | DEFER | PARTIAL | Creative Lab [SPARTA AI CREATIVE LAB — MASTER 01](https://chatgpt.com/space/page_b9e88420c05481918ecc5dbd354d82ee), aktualizovaná 12. 12. 11:37 UTC, doporučuje Photo 8 jako statický split hero a Photo 9 jako zálohu; vlastník akceptoval statický směr bez carouselu. AI studie nejsou publishable fotografie. Zbývá výběr/dodání přesného originálu, potvrzení práv, crop/kontrast a finální soubor. Nový carousel ani nové koncepty se nyní nedělají. |
| T035 dirty docs / již ověřené T035 kontroly | ALREADY INTEGRATED | DUPLICATE | PR #72 merged jako `83fcf48f32674a1d1666bf84c328164cd132515e`, implementační HEAD `ba629c454dc5c90489dd44eae61f0fa6661a472a`; exact-head CI #46671449321, syntetické běhy #46679417219/#46671449044 (v každém jednom job SKIPPED dle eventu), data-backed lokální smoke a G-03 owner acceptance s limity. Nejde o plný production restore/PASS; beze změny scope kontroly neopakovat. Historické statusové texty jsou označeny v `T035_FINAL_INTEGRATION_RUNBOOK.md`. |
| T029 local QA worktree | DEFER | PARTIAL | Jediná odlišná scroll aserce pro existující `data-scroll-behavior="smooth"` byla přenesena do `tests/e2e/foundation.spec.ts` jako levná regrese. Playwright nebyl spuštěn; aserce sama T029 neodblokuje. Spustit na přesném schváleném RC, až bude dostupný izolovaný cíl. |
| site-admin-foundation | SUPERSEDED | SUPERSEDED | Prototypový admin skeleton obsahově překrývá ADMIN FINAL z PR #96. Kód nepřenášet; zachovat původní worktree a oddělené lokální testy. |
| PR #70 / stash@1 / T020 | ALREADY INTEGRATED | DONE | Relevantní změny PR #70 jsou v main přes T035 PR #72 podle porovnání cest/blobů; PR #70 je CLOSED bez samostatného merge. Nic nepřenášet ani neopakovat. |
| Historické kandidáty PR #24 / #62 / #69 / #71 a stash@0 / T021 | SUPERSEDED | SUPERSEDED | Jejich tehdejší recovery/ACL/dependency návrhy jsou pokryty novějšími merge či recovery důkazy v uvedeném scope. Původní refs/worktrees/stash zachovat. PR #71 je CLOSED bez samostatného merge; souhrnný PR stav ani ancestry nenahrazují obsahové porovnání relevantního rozdílu. |
| 85 PR hlášených jako merged v GitHub snapshotu | ALREADY INTEGRATED | DONE — status-based | GitHub merge state dokládá, že PR byly sloučeny; samotná commit ancestry jejich obsah nedokládá, protože projekt používá squash merge. Relevantní kandidáti #51/#52/#59/#63/#96/#97 jsou proto posouzeni samostatně podle PR stavu a porovnání obsahu/cest. Nepoužívat souhrnný počet ani ancestry jako náhradu obsahového review. |
### Zbývající issue register

Jména jednotlivých vlastníků a přesné pracnosti nejsou ve zdrojích doložené; proto jsou UNKNOWN / TBD. Níže uvedené owner actions jsou role a potřebná rozhodnutí, ne přiřazení konkrétní osobě. Odhady pracnosti se záměrně nedoplňují bez přístupu ke konkrétním externím vstupům.

| ID / práce | Priorita / stav | Kontinuita | Zdroj/checkpoint, platnost důkazu a přesný zbývající rozdíl |
|---|---|---|---|
| F4 public implementace T017–T028 | P1 / DONE | DONE | Implementace je v main `a0a0025288ad73aa93ba3a2a462699724df8ff38`; záznamy merged ticketů jsou níže v tomto souboru. Nezakládat znovu routy/komponenty. Otevřený T029 je akceptace release kandidáta, nikoli chybějící implementace F4. |
| F5 rozšíření CMS po MVP B | P2 / POST-MVP | SUPERSEDED jako prelaunch blocker | [`T029_TO_F5_DEPENDENCIES.md`](T029_TO_F5_DEPENDENCIES.md) a schválený variant-B scope řadí širší F5 navazující práci po skutečném public launchi a novém schválení. ADMIN FINAL/#96 je pro svůj schválený scope DONE; zbývá až po launchi znovu určit požadavky F5, nebudovat nyní paralelní CMS.
| MASTER 04 / T035 recovery práce | P1 / IN PROGRESS | PARTIAL | T035 PR #72 merge `83fcf48f32674a1d1666bf84c328164cd132515e`, implementační HEAD `ba629c454dc5c90489dd44eae61f0fa6661a472a`; RB10 běh 30. 11. (níže). Důkazy pokrývají konkrétní historické/syntetické nebo izolované DB scope. FD-04 logická obnova checkpointu 15. 12. je OWNER ACCEPTED; nezávislá obnova externí konfigurace zůstává NOT VERIFIED. Zbývají samostatné T029 release brány. Platná obnova se neopakuje. |
| T029 F4 Final Quality Gate / MASTER 04–05 přechod | P1 / BLOCKED | BLOCKED | Vlastník schválil MVP B v [`T029_SCOPE_REVIEW_VARIANT_B.md`](T029_SCOPE_REVIEW_VARIANT_B.md); main po PR #101 má post-merge CI #49485449975 PASS. Historické Supabase Preview SKIPPED zůstává SKIPPED, G-02/G-09 mají samostatné přijaté hosted důkazy. Zbývá uzavřít pouze nevyřešené G-01/02/04–11 dle skutečného scope, aktuální Preview QA, monitoring/rollback, explicitní owner GO. MASTER 05 se nezahajuje před vlastními branami. |
| G-01 / FD-04 / PL-04 / T031-RB / MASTER recovery | P1 / REVIEW | LOGICAL RESTORE OWNER ACCEPTED / FULL SERVICE NOT VERIFIED | [Report FD-04](FD04_G01_RECOVERY_20261215.md) dokládá logickou obnovu a přijatou funkční ekvivalenci. [PR #101](https://github.com/VTCREATIVEstudio/SPARTA-Sosnov-/pull/101) je MERGED na `57fc91df12491913f6a5644462746f9973bca0c6`; [post-merge CI](https://github.com/VTCREATIVEstudio/SPARTA-Sosnov-/actions/runs/49485449975) SUCCESS. Dřívější lint FAIL zůstává historickou evidencí. Integrace FD-04 je dokončena. Správce tajemství Václav Tima, nezávislá úschova a praktická obnova konfigurace NOT VERIFIED. Ledger 12/21 zůstává samostatnou release bránou. Historické důkazy a jejich hranice jsou v reportu. RB10 run `T031-RB10-M3-20261130T200215-39ecb1df` a DB SHA `D7B0DC3D26E1FAAB45B7CF80AD167272E55365EAC3246BB676FC44DF4D309612`; M5 archivní DB restore prošel v síťově izolovaném PG 17.6.1.166, ale `--no-owner --no-acl`, bez Storage bytes; M6 druhá kopie ověřena. T035 `ba629c4` dodal 73/73 fingerprintů, aplikované owner/ACL pro 31 tabulek a pgTAP 22/22 v tehdejším rozsahu. Read-only V3 produkční katalogový inventář z 10. 12. doložil dva buckety, 0 `storage.objects` rows, 0 metadata bajtů a 0 `media_assets` rows/variant paths; skutečná produkční byte restore je N/A jen pro tento snapshot. T035 exact-head synthetic recovery #46679417219 na SHA `ba629c454dc5c90489dd44eae61f0fa6661a472a` ověřila samostatný neprázdný Storage fixture byte/metadata/owner/anon-deny round-trip. Neprokazuje produkční data ani veřejnou `club-public` URL/cache sémantiku. Pro checkpoint 15. 12. jsou jednorázová RPO/RTO a stáří zálohy doloženy v reportu FD-04. Dlouhodobá schopnost zůstává UNKNOWN. Vlastník schválil 90denní interval praktické obnovy, doporučená záloha po 12 hodinách není automatizována. FD-04 ≠ PL-04. |
| G-02 / PR #97 permission delta | P1 / VERIFIED | VERIFIED / OWNER ACCEPTED — hosted Preview | Implementace v main `ad6ea291…` přes PR #98, CI #501/#502 PASS. Preview `f7ca88a298abd60cf04a5655ba7f198a257f8a64`: ledger 21/21, admin EXECUTE anon 0/18, service_role 0/18, authenticated 17/18. Skutečné přihlášení, refresh 200, logout 204, refresh po logoutu 400 a zamítnutí Storage s JWT 400 ověřeny. Vlastník potvrdil runtime HttpOnly=true, Secure=true, SameSite=Lax v Edge DevTools. Chybějící globální CSP a vypnutá ochrana proti uniklým heslům zůstávají riziky. Produkční PASS se netvrdí. |
| G-03 / T035 public matches | P2 / DONE s vlastníkem přijatými limity | DONE | T035 runbook §§1–3, PR #72 `ba629c4` → merge `83fcf48`; CI #46671449321 a komplementární synthetic běhy #46679417219/#46671449044 (v každém jeden podmíněný job SKIPPED), data-backed lokální smoke. Vlastník přijal P2 riziko přímého RPC při timeoutu 2 s, page size 1–100 a offsetu do 1 000 000 a off-hours tvorbu indexů; nejde o produkční deployment. Akceptaci T035 neopakovat. Změna kontraktu nebo release-specific chování by byla samostatná nová kontrola. |
| G-04 / issue #58 — domain/DNS/TLS | P1 / BLOCKED | BLOCKED | Zdroj [`MASTER_04_RELEASE_READINESS.md`](MASTER_04_RELEASE_READINESS.md), integrovaný repo základ main `ad6ea291…`; žádný doložený vlastník domény/finální alias→deployment→SHA/TLS svazek pro release. Zbývá potvrdit doménu, DNS/TLS a rollback mapování; žádná doménová změna se neprovádí. |
| G-05 — production public smoke | P1 / BLOCKED | BLOCKED | Integrovaný repo základ main `ad6ea291…`; G-04 a aktuální produkční origin chybí, starší Preview HTTP 200 nejsou produkční PASS. Zbývá anonymní bounded smoke veřejných rout/obsahu po schválení cíle a oddělená Preview SSO/noindex kontrola. |
| G-06 / T031-03 — publikované zápasy | P1 pro publikované položky; P2 pro archiv | PARTIAL | Offline validace `can_apply=false`, 26 řádků bez úplných official ID/source URL a mapování. Pro MVP B není celý FAČR archiv nutnou podmínkou. Zbývá jen pro každou skutečně vybranou publikovanou položku doložit oficiální zdroj, stabilní identitu, FK/dedup a owner approval; žádný import nyní. |
| G-07 — plný standings/FAČR archiv | P2 | SUPERSEDED pro MVP B | Owner rozhodnutí v [`T029_SCOPE_REVIEW_VARIANT_B.md`](T029_SCOPE_REVIEW_VARIANT_B.md) ruší celý 26-ID archiv jako předpoklad nesouvisejících sekcí. Do první vlny jej neimplementovat. Pokud vlastník později zahrne standings, zůstává jen zdrojové/mapovací ověření dle schváleného rozsahu; žádné záznamy se nyní nemění. |
| G-08 — news/gallery assets | P1 / BLOCKED | BLOCKED | [`T029_SCOPE_REVIEW_VARIANT_B.md`](T029_SCOPE_REVIEW_VARIANT_B.md), integrovaný repo základ main `ad6ea291…`; schválené assety/rights nebo owner-approved pravdivý empty state na přesném Preview nejsou doloženy pro finální release. Zbývá zvolit jednu variantu pro každou zahrnutou sekci a doložit source/hash/rights; nic neimportovat ani nepublikovat. |
| G-09 — partner identity/media / PR #97 | P1 / PARTIAL pro release | VERIFIED / OWNER ACCEPTED pro hosted Preview | Preview `f7ca88a298abd60cf04a5655ba7f198a257f8a64` ověřil syntetický upload a stejné URL 200 → 404 při deaktivaci partnera, tieru i odmítnutí práv s no-store. Testovací objekty a partner/tier byly odstraněny, metadata archivována. Přímý Storage přístup s JWT vrátil 400. Ruční CDN purge je BLOCKED / PLAN LIMITATION; dříve stažené kopie a klientské cache nelze odvolat. Pro release zbývají skutečná jména/URL/loga/práva pro tři MVP partnery a produkční schválení. |
| G-10 / G-16 — T029 release QA | P1 / NOT READY | REVALIDATION REQUIRED | Historické desktop/mobile/axe/SEO artefakty jsou jen pro své uvedené SHA, např. T035 `ba629c4`; CI #501/#502 doložilo izolované responzivní/a11y/E2E kroky pro integrovaný obsah; hosted Preview zůstává NOT TESTED (předmerge check SKIPPED). Pro konkrétní schválený RC zbývá provést jen chybějící 320/390/768/1024/1440, keyboard/focus, contrast, reduced-motion, metadata/canonical/robots/sitemap/404/perf a security/data acceptance. Nový test běh nyní není odůvodněn, dokud není RC. Hero volba/asset se eviduje odděleně v T034. |
| G-11 — monitoring/response | P1 / NOT VERIFIED | NEW | V [`MASTER_04_RELEASE_READINESS.md`](MASTER_04_RELEASE_READINESS.md) ani na integrovaném základu main `ad6ea291…` není doložen jmenovaný responder, eskalace a rollback rehearsal pro budoucí release. Zbývá vlastnické určení provozní role/kanálu a plán; nejde o opravu kódu ani současný monitoring claim. |
| G-18 — provider/production snapshot | P1 / NOT VERIFIED CURRENT | REVALIDATION REQUIRED | Historický repo main `ad6ea291…`, post-merge CI #502 PASS a read-only Vercel kontrola bez deploymentu tehdejšího SHA jsou doložené 13. 12. Aktuální repo main po PR #101 je 57fc91d. Produkční snapshot v PACKAGE A nebyl znovu načten. Supabase Deploy to production je vypnutý OWNER CONFIRMED; tehdejší connector gateway vracel Unknown tool. Tento historický údaj neprokazuje aktuální stav Supabase. Před finálním release obnovit pouze potřebná read-only fakta pro přesný projekt, alias, deployment SHA a DB; integrační ani syntetický PASS není produkční PASS. |
| LC-01 / LC-02 closeout | — | DONE v omezeném rozsahu | LC-01 D: inventory source snapshot `407519f108d6b1c9cb5e12507ed157b1e4649bbd4ade20065f14e5d26445544f`, R02 Drive restore a master ZIP SHA `FF0BEAEDAC7F8E26EE979F2FA7EB5B5327849ED78BDF9AB4ECBCCE270A7C863D`; LC-02 `.git/HEAD` 34 B SHA `CA8A6460EF34EF1EAD9A391EE22C15E763CA9C28846299E5F14B15602E5534B4`, VERIFIED / OWNER ACCEPTED s výjimkou timestampu. Neopakovat Restic `check --read-data` ani cloud restore. Tyto důkazy nejsou Supabase DB/Auth/Storage recovery. Plaintext ponechat dle výše uvedeného owner omezení. |
| G-13 / evidence tracking | — | DONE | Položky T033/T034 a kandidátní rozhodnutí jsou v tomto jediném registru. Žádný nový registr. |
| G-14 / branch audit | — | DONE, scope-limited | Branch audit 11. 12. `VERIFIED WITH FINDINGS`, přijat vlastníkem jako FD-01 podklad; původní audit baseline byl `a0a0025`; schválená FD-01 integrace je nyní main `ad6ea291…` a její obsah/CI jsou doloženy výše. Neopakovat plošný refs/worktree inventář. |
| G-15 / T032 advisories | — | DONE | Původní T032 remediation je uzavřena v main; opakovat audit jen při změně lockfile/dependency nebo novém alertu. |
| G-17 / post-MVP work | — | SUPERSEDED pro první vlnu | Post-MVP položka není podmínkou MVP B. Reopen jen po změně schváleného scope. |
| FD-03 | — / UNKNOWN / DEFERRED | BLOCKED | FD-01 recovery baseline main `a0a0025` + reconciliation ZIP `FF0BEAEDAC7F8E26EE979F2FA7EB5B5327849ED78BDF9AB4ECBCCE270A7C863D`: autoritativní původní specifikace/akceptace nebyla v přijatém zdrojovém balíku doložena. Projektový stav zůstává přesně UNKNOWN / DEFERRED; žádný význam ani alias se nevymýšlí. Zbývá pouze dohledat ownerem přijatý původní zdroj, pokud bude úkol znovu otevřen. |
| FD-07 | — / poslední fáze | NEW | Nezahajovat před ukončením integrace/release závislostí. Poté vytvořit pouze nový přesný refs/worktrees/cleanup seznam; žádné mazání bez samostatného souhlasu vlastníka. |

Tato matice je autoritativní současná kontinuitní klasifikace; historické ticket/closeout snapshoty níže zachovávají tehdejší stav. Rozdílná historická tvrzení nejsou aktuální backlog, pokud je tato matice nebo novější owner decision výslovně neotevře. T029 zůstává BLOCKED, FD-03 zůstává UNKNOWN / DEFERRED a FD-07 zůstává závěrečnou fází.

### FD-04 — akceptace a oddělené časové ukazatele

**15. 12. 2026 — LOGICAL RESTORE OWNER ACCEPTED / FULL SERVICE NOT VERIFIED.** Vlastník přijal doloženou logickou obnovu a funkční bezpečnostní ekvivalenci včetně nového přihlášení při zachování účtů a práv. Správce externích tajemství je Václav Tima. Jejich nezávislá úschova a praktická obnova konfigurace zůstávají NOT VERIFIED. [PR #101](https://github.com/VTCREATIVEstudio/SPARTA-Sosnov-/pull/101) je MERGED na `57fc91df12491913f6a5644462746f9973bca0c6`, [post-merge CI](https://github.com/VTCREATIVEstudio/SPARTA-Sosnov-/actions/runs/49485449975) SUCCESS. Dřívější lint FAIL je historický a opravený v merged source. Integrace FD-04 je dokončena. Ledger 12/21 je samostatná release brána. Podrobnosti jsou v [reportu FD-04](FD04_G01_RECOVERY_20261215.md).

Následující postup vznikl jako návrh acceptance odvozený z G-01, PL-04 a platných T035 důkazů; netvrdí, že jde o obnovený původní text FD-04. PL-04 není FD-04 alias.

Čtyři ukazatele se vykazují odděleně:

- **RPO — cíl PL-04: 24 h.** Rozdíl mezi incidentem/požadovaným bodem obnovy a časem posledního použitelného zachycení dat; jeho měření není stáří testu obnovy.
- **RTO — cíl PL-04: 8 h.** Doba od deklarace obnovy do dokončeného restore a přijatého smoke testu služby/dat. Historické RB10/T035 výsledky ji v uvedeném rozsahu neměřily.
- **Čerstvost zálohy.** Stáří nejnovější dostupné použitelné kopie při konkrétním checkpointu. U běhu 15. 12. bylo při simulovaném incidentu stáří zdrojového bodu 69,69 s. Dlouhodobá čerstvost zůstává UNKNOWN.
- **Stáří testu obnovy.** Poslední praktický smoke skončil 15. 12. 2026 v 04:20:39 UTC v rozsahu [FD-04 reportu](FD04_G01_RECOVERY_20261215.md). Vlastník schválil interval praktické obnovy 90 dní a doporučení záloh po 12 hodinách bez automatizace. Historické RB10 a T035 platí ve svém rozsahu.

1. Připnout přesný release checkpoint, časové razítko, identitu zdrojového production projektu a samostatné úplné inventáře DB, Auth a všech Storage bucketů/variant. Zaznamenat migrace, vlastníky, relevantní role/granty/RLS/policies/triggers/default ACL, Auth konfiguraci a Storage paths/originals/variants/metadata/DB relations. Tajné hodnoty do manifestu ani logu nepatří.
2. Pro každou zálohu uvést capture time, nástroj/verzi, rozsah, velikost, šifrování/retenci, manifest/hash, dostupnost a závislost incremental/base kopie. Tím doložit čerstvost zálohy k tomuto checkpointu; nic nepřepisovat.
3. Před obnovou prokázat přesnou identitu cíle, izolaci od production a hranici no-egress/no-production-write. Pokud některou z nich nelze ověřit, zastavit před restore a výsledek označit NOT TESTED.
4. Obnovit právě tento checkpoint do izolovaného cíle. Porovnat schválený aplikační rozsah DB/migrací, schema, owners, grants, RLS/policies/triggers/sequences/default ACL a Auth vazby. Platform-managed roles/memberships/default ACL, které T035 nepokrýval, vykázat jako omezení; netvrdit úplnou paritu.
5. Ověřit pozitivní i negativní Auth tok se syntetickou identitou. Storage byte restore pro skutečné produkční objekty je N/A jen tehdy, když úplný checkpoint inventory doloží nula objektů napříč buckety/variantami. Při neprázdném inventory porovnat hash každého obnoveného objektu/varianty, metadata, vazby a povolený/zakázaný přístup. Syntetickou neprázdnou Storage byte/metadata/owner/anon-deny obnovu už dokládá T035 run #46679417219 na SHA `ba629c454dc5c90489dd44eae61f0fa6661a472a`; zopakovat ji pouze při změně recovery pipeline, image nebo Storage kontraktu.
6. Vyhodnotit RPO vůči cíli 24 h ze zdrojového capture time a bodu incidentu; samostatně změřit RTO od deklarace obnovy k přijatému smoke. Oba časy uvést s naměřenými začátky/konci, ne odvozovat je ze stáří zálohy nebo testu.
7. Samostatně zapsat datum/rozsah posledního restore testu a ownerem schválenou maximální test cadence. Dokud cadence není potvrzená, uvést stáří testu jako fakt a jeho přijatelnost jako UNKNOWN.
8. Vyžadovat nula nevysvětlených rozdílů v ownerem schváleném rozsahu, evidence bundle a nezávislé review; každé omezení musí mít dopad a ownerem potvrzené zacházení. Výsledek platí pouze pro uvedený checkpoint/restore target. Produkce zůstává bez zápisů, migrací a deploymentu.

#### Historická žádost o schválení provedeného restore

Následující historická žádost vymezuje běh již provedený 15. 12. 2026. Aktuální výsledek je v reportu FD-04.

- **Rozsah:** jeden vlastníkem určený aktuální DB/Auth/Storage checkpoint a odpovídající archiv; jedna obnova do nového prázdného izolovaného cíle na předem schváleném šifrovaném úložišti; cílené porovnání DB/schema/migrations/owners/grants/RLS, syntetický Auth pozitivní/negativní tok a Storage metadata/bajty podle úplného inventáře. Nulový production Storage inventory znamená pouze N/A pro obnovu reálných objektových bajtů v tomto checkpointu. Už platný neprázdný syntetický Storage restore z T035 se znovu neprovádí, pokud se nezmění recovery pipeline/image/kontrakt.
- **Předpoklady:** vlastník určí operátora, časové okno, přesný zdroj/checkpoint, schválený cílový disk/VM, recovery identity a nezávislého reviewera. Operátor zadá přihlašovací údaje lokálně; žádná tajná hodnota se nepředává do chatu ani logu.
- **Izolace / stop:** před čtením archivu prokázat target identity, no-egress, žádné produkční credentials, žádné porty a read-only zdrojovou kopii. Není-li každý bod doložen, běh skončí před restore jako NOT TESTED. Nepoužít neurčitě identifikovaný existující Supabase volume.
- **Časová evidence:** zaznamenat capture/incident timestamps pro RPO, deklaraci/accepted-smoke timestamps pro RTO, čas poslední použitelné kopie pro freshness a datum/rozsah posledního praktického restore testu samostatně.
- **Vyloučeno:** produkční zápis/migrace, změna retention/naplánovaných úloh, cleanup, další restore běh, deployment, hosted Preview zápis a nové nákupy.
- **Přijetí výsledku:** exact evidence bundle + hash, nula nevysvětlených rozdílů ve schváleném scope, vyhodnocení každé výjimky a nezávislé review; případné limity přijímá vlastník zvlášť.

K provedení je třeba samostatná písemná odpověď vlastníka potvrzující tento rozsah a určený checkpoint/operátora/cíl. Dosavadní souhlas s LC-01/LC-02 ani T035 není toto schválení.

T035 M6 je užitečný scoped důkaz: 73/73 table fingerprints, application owner/ACL pro 31 tabulek, část default ACL a pgTAP 22/22 se syntetickým Auth; run #46679417219 na SHA `ba629c454dc5c90489dd44eae61f0fa6661a472a` samostatně ověřil neprázdný syntetický Storage byte/metadata/owner/anon-deny restore. Nejde o production checkpoint ani production Storage objects; historické nulové production/archive inventory činí reálný byte compare N/A jen pro dané snapshoty. T035 nedokládá budoucí checkpoint freshness, naměřené RPO/RTO, aktuální cadence ani veřejnou `club-public` URL/cache sémantiku. Neopakovat jeho testy bez změny scope. LC-01 Git/Restic a LC-02 reprezentativní .git/HEAD recovery nejsou production DB/Auth/Storage evidence.

### LC-02 plaintext vzorek

Zachovaný 34 B plaintext soubor `.git/HEAD` v izolovaném restore targetu má doložený SHA-256 `CA8A6460EF34EF1EAD9A391EE22C15E763CA9C28846299E5F14B15602E5534B4` shodný se zdrojem; ACL kontrola osmi cílových položek dovoluje owner/SYSTEM/local Administrators a bez reparse points. C: je nešifrované. Soubor ponechat pod tímto ACL, nešířit jeho plaintext kopie a nemazat jej. Přesně omezený postup po budoucím souhlasu vlastníka je v [LC02_CLEANUP_PROPOSAL.md](LC02_CLEANUP_PROPOSAL.md); současné zadání mazání nepovoluje a žádné čištění se neprovedlo.

### Kontinuita implementace — zapracováno do AGENTS.md

Před novým úkolem ověř existující implementaci, relevantní technické důkazy a předchozí rozhodnutí vlastníka. Splněný požadavek neopakuj; u částečně splněného proveď jen chybějící rozdíl. Opakování kontroly vyžaduje konkrétní technický důvod, například změnu SHA/checkpointu, prostředí nebo cíle, změnu požadavku či neplatnost důkazu. Vždy uveď rozsah a omezení použitého důkazu; `UNKNOWN`, `SKIPPED` ani historický/syntetický výsledek nevydávej za současný produkční `PASS`.

Úplné pravidlo je v [AGENTS.md](../AGENTS.md) §5. Jediný živý registr zůstává tento soubor; živý pořadník je `IMPLEMENTATION_PLAN.md` §24.

### Vstupy vlastníka k dokončení MVP a release

Rozhodnutí o provozní variantě zůstává otevřené. Architektura uvádí Vercel Pro a Supabase Pro jako požadované produkční služby. Pro nulové nové výdaje je třeba doložit soulad stávajících tarifů s účelem provozu, podmínkami poskytovatelů a požadovanou obnovitelností. Případnou odchylku od architektury musí vlastník výslovně schválit. Při nedoložené slučitelnosti zůstává NO-GO. Žádný nákup není schválen.

| Oblast | Přesný potřebný vstup | Brána / co je tím odblokováno |
|---|---|---|
| Provozní varianta | Potvrdit soulad účelu webu s podmínkami poskytovatelů, dostupnost záloh a přijetí případné odchylky od požadavku Pro. | Rozhodnutí před produkčními operacemi. |
| Grafika / T034 | Vybrat přesný originální asset pro již schválené statické hero (Photo 8 preferovaně, Photo 9 jako záloha); dodat potvrzení práv/licence, desktop/mobile crop a alt text. | Případná malá úprava hero v souladu se schváleným homepage data contractem; PR #59 carousel se nepřenáší. |
| Obsah / G-06, G-08, G-09 | Pro každou sekci zahrnutou v MVP B zvolit publikovaný obsah nebo pravdivý odložený/prázdný stav. Pro zápasy: oficiální zdroj, stabilní ID a schválené položky. Pro zprávy/galerii: finální copy, zdrojový asset a práva. Pro 3 partnery: potvrzený název, URL, logo/source a práva. | Omezený content intake a přesná content QA; bez schválení se nic neimportuje ani nepublikuje. |
| Doména / G-04, G-05 | Potvrdit canonical hostname, kdo vlastní DNS/TLS přístup, požadované host/redirect mapování na exact deployment SHA a schválené produkční smoke okno. | Příprava read-only doménové validace a následného smoke; žádné DNS/TLS/alias změny bez samostatného souhlasu. |
| Provoz / G-11, FD-04 | Určit provozní/responder roli, eskalační kanál a dobu pokrytí, rollback rozhodovací roli a ownerem schválenou restore-test cadence. Pro FD-04 navíc operátora, checkpoint, izolovaný cíl a nezávislého reviewera dle samostatné žádosti výše. | Provozní runbook, měření readiness a samostatné schválení jednoho recovery běhu; bez těchto vstupů není RTO ani test cadence akceptována. |
| PR #97 Auth/media rozhodnutí | Owner decision 12. 12. přijímá stávající Supabase SSR, `HttpOnly=false` jen pro nezbytnou správu relace klientským browser helperem a blokaci dalšího poskytování partner médií po deaktivaci/odvolání práv, včetně známých URL. | Rozhodnutí je integrováno do main `ad6ea291…` přes PR #98; nevydává hosted migraci/Preview oprávnění. Přetrvávají CSP defense-in-depth riziko, klientské již stažené kopie a jednorázová CDN purge/hosted kontrola jako release gates. |
| PR #97 hosted media cutover | Hosted migration #21, purge Storage CDN a smoke dříve známých public Storage URL. | Samostatná pozdější autorizace; před migrací potvrdit oprávnění/tarif purgingu. Do té doby se produkční stav nemění a přímé staré URL se nevydávají za odvolané. |

Owner actions jsou rozhodnutí ke schválení, nikoli tvrzení, že konkrétní jmenovaná osoba už byla určena.


## Stavy

- BACKLOG
- READY
- PLANNING
- IN PROGRESS
- TESTING
- REVIEW
- DONE
- BLOCKED

## Pravidla

Každý ticket musí mít unikátní ID, fázi, název, cíl, rozsah, acceptance criteria, požadované kontroly a stav.

## Registr

### ADMIN-FINAL — historický pracovní záznam před closeoutem 10. 12. 2026

- **Cíl:** dokončit pouze vlastníkem výslovně schválený rozsah ADMIN FINAL na základě MASTER 04 SHA `4afe573bbbcac0817100da89483ba44294ef1ffb`.
- **Rozsah:** admin UI 01–15 dle `SPARTA_ADMIN_FINAL_DESIGN_v1.0` a §8; hledání/filtry/paginace stávajících CRUD; homepage/media workflow; D02/D03; relevantní Auth/RLS/Storage/RED TEAM opravy. Aktuality/galerie, další týmová struktura, FAČR, AI/editor/carousel a restore UI zůstávají mimo rozsah.
- **Akceptace:** matice a brány v [ADMIN FINAL plánu](ADMIN_FINAL_PLAN_AND_ACCEPTANCE.md); izolované syntetické ověření, chráněný přesný Preview, checkpoint + migration #18, exact-head CI, ruční review, podmíněný squash merge, post-merge CI a Preview výsledného SHA. `SKIPPED` není PASS.
- **Bezpečnostní rozhodnutí:** D02 (běžné role archivují; hard delete pouze Super Admin s capability `hard-delete.execute`, kontrolou vazeb a potvrzením), D03 (povinný atomický append-only audit) a správa účtů jen Super Adminem jsou schváleny tímto Goalem.
- **Omezení:** žádné produkční zápisy/deploy, změny existujících záloh ani původního checkoutu. Owner/ACL/Storage-bajty recovery z MASTER 04 zůstává samostatnou OPEN PRE-RELEASE GATE před MASTER 05 a neblokuje merge ADMIN FINAL po PASS vlastních bran. GitHub private/free limit ochrany větví je ACCEPTED LIMITATION.
- **Exact-head kontroly:** HEAD `bafe1cea53980f800e667838b74d8f71b5aac84e`: CI [47742240984](https://github.com/VTCREATIVEstudio/SPARTA-Sosnov-/actions/runs/47742240984) a syntetická recovery [47742241013](https://github.com/VTCREATIVEstudio/SPARTA-Sosnov-/actions/runs/47742241013) SUCCESS. Supabase Preview SKIPPED není PASS. Každý pozdější commit musí mít vlastní exact-head CI PASS přes [PR checks](https://github.com/VTCREATIVEstudio/SPARTA-Sosnov-/pull/96/checks). Diagnostické uploady SKIPPED bez chyby se nepočítají jako PASS.
- **Nezávislé review:** dva interní read-only source reviews na bafe1ce PASS bez statického blokujícího nálezu v rozsahu ADMIN FINAL; GitHub reviews API je prázdné, tedy externí PR approval neexistuje. Vizuální, seznamové a security QA artefakty jsou exact-head. Checkpoint specialisté potvrdili syntetický native Docker restore, skutečné mount modes a v2 offline orchestration gate. Reálné Supabase připojení/restore není ověřeno.
- **Supabase checkpoint:** historická read-only baseline 17/17 migrací a RLS 34/34; skutečný checkpoint zatím chybí. Kompletní syntetický native capture/restore report na VeraCrypt P: má SHA-256 92fa076a9ba33c04f49fd7a720ccd5f45bff4a960bb6da8aab04ab9233bb6d89; dump 35b48a1636441613396937fc0706785f8e81739558b34489da766e7c8fd15b15; skutečné Docker inspect potvrzuje RO/RW módy, síť none, 0 portů a cleanup. Fresh v2 offline report SHA-256 fcc28bfbffa9a1743a9816c7e02610d386d495e2d4f4703887fe26fd4be86718, 5/3/3 scénáře PASS, síť/DB/Docker volání 0. Reálný database-checkpoint-*, manifest/hash a RESTORE_SMOKE=PASS stále nejsou; dvě staging složky zůstávají. Příčina staršího owner bind-mode selhání je UNKNOWN, bez zachovaného inspect. Host capture egress není OS-allowlistovaný; firewall se neměnil. Migration #18 se bez reálného obnovitelného checkpointu neaplikuje.
- **Protected Preview:** exact Git-source deployment [dpl_6eDhPJGPwTjUjQLps26NoEGeU8Ga](https://sparta-sosnova-46h5i148r-vaclav2.vercel.app) je READY na SHA `bafe1cea53980f800e667838b74d8f71b5aac84e`, branch `codex/admin-final`. Ověřeno `live=false`, SSO `enabled=true/all`; metadatový Preview-only `SUPABASE_SECRET_KEY` zůstává nepřečten. Read-only smoke: `/` 200, `/hraci` 200, `/admin/login` 200, anonymní `/admin/matches` 307 → login. App login ani hosted CRUD nebyly provedeny.
- **Vizuální review:** všech 15 refs porovnáno s UI. Exact-head screenshot artifact `16026828688` a responsive/a11y artifact `16027110875` patří bafe1ce; šířky 320/390/768/1024/1440 px. Plné syntetické CRUD/mobile toky pokrývají hlavní moduly souhrnně na 320/390 px; všechny seznamy/editory jsou navíc testovány na 5 šířkách. Ne každý modul opakuje celý tok v obou mobilních šířkách. Recovery UI se nepřidává bez postupu schváleného §8.
- **Otevřené vlastní brány:** jeden owner-only capture-only checkpoint; samostatná offline restore fáze; potom migration #18 + 18/18 ledger/schema/RLS/grants/advisors; hosted Auth/role-deny; CRUD→DB→web, audit rollback, Storage/media, homepage a správa účtů. Exact-head CI a interní source review jsou PASS; hosted runtime acceptance je OPEN. Poté podmíněný squash merge, post-merge CI a finální Preview. Read-only Supabase MCP historicky našel 0 aktivních Super Admin účtů, proto hosted role flows nemají ověřenou test identity.
- **Oddělená předrelease brána:** owner/ACL + Storage-bajtová recovery z MASTER 04 je OPEN PRE-RELEASE GATE před MASTER 05. Dle vlastníka sama neblokuje merge ADMIN FINAL po PASS jeho vlastních bran. Tarifní GitHub omezení branch protection je ACCEPTED LIMITATION, nikoli PASS.
- **Jeden bezpečný další krok pro Preview:** po checkpointu, migraci #18 a bezpečné přípravě test identity ověřit login/role-deny a teprve poté mutující hosted toky. Bez checkpointu/migrace neprovádět hosted CRUD, Auth changes, uploady ani publikaci homepage.
- **Stav:** BLOCKED do obnovitelného checkpointu, migration #18 a ostatních vlastních acceptance bran. MASTER 05 se nezahajuje.
### MASTER 04 — IN PROGRESS

- **Cíl:** dokončit černozlatý veřejný design, opravy responzivity a předprodukční release/rollback podklady.
- **Rozsah:** veřejné stránky, responzivní/accessibility/performance důkazy, izolované Preview, migrační ledger/recovery a bezpečný PR/CI/merge proces.
- **Akceptace:** QA 320/390/768/1440, klávesnice/reduced motion/noindex/data states, screenshot evidence, checks, populated SSO-protected Preview na přesném finálním SHA, exact-head CI, review, squash merge a post-merge CI. Produkce ani MASTER 05 se nemění.
- **Kontroly:** předchozí kódové a vizuální QA, CI a release/rollback runbook zachovány; aktuální Preview/E2E a recovery omezení jsou v [release readiness](MASTER_04_RELEASE_READINESS.md).
- **Ověřený main/CI checkpoint:** PR #94 je squash-merged na SHA `552984ce452cdb0e6ee0d524380bdd9b119b1d22`; exact-head CI #47476523442 a post-merge CI #47477698020 skončily SUCCESS.
- **Preview/E2E:** chráněné Preview `dpl_GfotPCEM6i7YQXbYANb8SRjAJTwN` je READY na checkpoint SHA `552984ce452cdb0e6ee0d524380bdd9b119b1d22`, `target=null`, bez aliasu a se SSO enabled/all. Veřejná cesta `/hraci/master04-qa-20261204-e2e` vrací HTTP 200 a `MASTER04 QA`; Supabase SELECT ověřil jeden řádek v izolovaném projektu. Administrativní vytvoření a membership 97→96→97 proběhly přes UI na code-equivalentním SHA `00374aac547f1603d050f8a7847e408475c9406d`; SQL INSERT nebyl použit. Save vrátil `saved-audit-warning`; auditní událost není PASS, protože Preview nemá vlastní `SUPABASE_SECRET_KEY`.
- **Migration ledger:** po read-only ověření identity/izolace, oprávnění, přesného mapování, shody SHA-256 těl migrací a recovery preimage proběhl pouze v Preview jednorázový transakční MCP rekey sloupce `version` pro 17 řádků. Názvy, SQL bodies a provenance zůstaly zachované; post-write MCP list a SELECT potvrdily 17/17 lokálních verzí. Žádná migrace nebyla aplikována a aplikační schéma/data se neměnily. Jde o omezenou výjimku; standardní cestou zůstává podporovaný CLI `migration repair`.
- **Recovery:** `PASS_WITH_SCOPE_LIMITS`. Izolovaný DB restore/replay, syntetický Auth, RLS a Storage API smoke prošly. Supabase event trigger blokoval úplný owner/ACL replay; zdrojová záloha obsahuje 0 Storage objektů, jejich bajtová obnova je tedy NOT VERIFIED.
- **Přijaté omezení:** GitHub private/free tarif nevynucuje branch protection/required checks (403). Vlastník přijal **ACCEPTED LIMITATION**, nikoli PASS; repo zůstává soukromé, tarif se nemění, exact-head CI, ruční review a merge gate zůstávají.
- **Zbývající brány:** auditní událost vyžaduje samostatný Preview-only server secret vytvořený/nastavený vlastníkem v oficiálním rozhraní; dostupný MCP neumí klíč bezpečně vytvořit ani načíst. Úplná Storage byte recovery nelze prokázat ze zdrojové zálohy s 0 objekty; owner/ACL replay zastavil chráněný event trigger. Produkce ani MASTER 05 se nemění.

- **Historický checkpoint po PR #85:** main `22f3203eff73111720c625838e808dd38fd03471`; exact-head CI #47332820572 i post-merge CI #47334564558 SUCCESS. Chráněný Preview `dpl_6QgRj2Px4Gwdpdj7gmxo61eG65cb` READY na tomto SHA, `target=null`, SSO `enabled=true/all`, branch alias `/hraci?page=2` HTTP 200, jeden canonical, 12 profilových odkazů. Preview používá schválenou izolovanou DB `hnfzqzcqydrdgcsobbxd`; Auth settings 200, 34/34 veřejných tabulek s RLS, public/private Storage buckety bez objektů. Migration ledger a full recovery/Auth/Storage ověření zůstávají NOT VERIFIED; GitHub protection stále blokována tarifem. Detail: [MASTER 04 release readiness](MASTER_04_RELEASE_READINESS.md).

- **Historický checkpoint po PR #86:** main `78fdac9bb432150b856fd8ac12d317630fbacbaf`; exact-head CI #47340465465 i post-merge CI #47342494047 SUCCESS. Chráněný Preview `dpl_DuTe4FWL9X7SmaxLvAeVsH1YA9UD` READY na tomto SHA. Supabase Preview má 34/34 veřejných tabulek s RLS, ale 17/17 hosted migration version hodnot se liší; CLI 3.5.0 vrací 403, full recovery/Auth/Storage není ověřeno. GitHub branch protection API vrací 403 kvůli plánu. Detail: [MASTER 04 release readiness](MASTER_04_RELEASE_READINESS.md).

- **Historický checkpoint po PR #87:** main `dd9df259fb01b2ac916b909650a5363b3e70297f`; PR #87 exact-head CI #47349338266 a post-merge CI #47351466971 SUCCESS na odpovídajících SHA. Chráněný Preview `dpl_D8Y8DQwAwGfYcUz68aua9vgpHWH3` READY na přesném main SHA, `target=null`, SSO `enabled=true/all`; `/`, `/zapasy`, `/partneri` a `/hraci?page=2` HTTP 200, stránka 2 má jeden canonical a 12 profilových odkazů. Supabase Preview zůstává oddělený a ACTIVE_HEALTHY, ale migration ledger/CLI 403 a úplná recovery/Auth/Storage ověření nejsou vyřešeny. GitHub protection/rulesets jsou blokované free/private tarifem; ruční kontroly nejsou enforcement. PR #87 formálně neměl `reviewDecision`; před merge proběhl ruční diff review a platilo výslovné oprávnění vlastníka. MASTER 04 zůstává IN PROGRESS; produkce ani MASTER 05 se nemění. Detail: [MASTER 04 release readiness](MASTER_04_RELEASE_READINESS.md).

- **Historický checkpoint po PR #88:** main d70b3c7eb47c6ea65cfa1687987a9efdac9aa9e1; PR #88 exact-head CI [#47357803339](https://github.com/VTCREATIVEstudio/SPARTA-Sosnov-/actions/runs/47357803339) a post-merge CI [#47359489560](https://github.com/VTCREATIVEstudio/SPARTA-Sosnov-/actions/runs/47359489560) SUCCESS na přesných SHA. Chráněný naplněný Vercel Preview dpl_C47vc9rT7vP9Vgak1WevVfYqGJPg READY na main SHA, target=null, live=false, SSO enabled=true/all; /, /zapasy, /partneri, /hraci?page=2 HTTP 200 a stránka 2 má jeden canonical a 12 profilových odkazů. App kód zůstává bf6c8dc; PR #84–#88 byla dokumentační. Supabase Preview je ACTIVE_HEALTHY za $0, 34/34 veřejných tabulek má RLS, ale 17/17 hosted migration version hodnot se liší a CLI vrací 403; plná recovery/Auth/Storage není ověřena. GitHub branch protection/rulesets vrací 403 pro private/free; ruční proces není enforcement. MASTER 04 zůstává IN PROGRESS; produkce ani MASTER 05 se nemění. Detail: [MASTER 04 release readiness](MASTER_04_RELEASE_READINESS.md).

- **Historický checkpoint po PR #89:** main `501a21ca5f77ff90e623dcb1ed94447aac2ad551`; exact-head CI [#47368255249](https://github.com/VTCREATIVEstudio/SPARTA-Sosnov-/actions/runs/47368255249) SUCCESS na kandidátním SHA `08c1c9ec04113a95918977756df40ee9710a528a`, syntetické recovery joby [#47368255103](https://github.com/VTCREATIVEstudio/SPARTA-Sosnov-/actions/runs/47368255103) PASS a post-merge CI [#47370930043](https://github.com/VTCREATIVEstudio/SPARTA-Sosnov-/actions/runs/47370930043) SUCCESS na přesném main SHA. Protected Preview dpl_69MRAu1YRxAAm3qC3ZLTmwijpZwP je READY s `target=null` a přesným PR HEAD, ale vytvoření přes CLI neposkytlo naplněná data: `/hraci?page=2` zobrazilo dočasnou nedostupnost a 0 profilů. Git-source deployment byl CANCELED kvůli Ignored Build Step. Naplněný Preview dpl_C47vc9rT7vP9Vgak1WevVfYqGJPg je pouze na starším SHA d70b3c7. Lokální format, lint, typecheck, 436 unit testů, npm audit, dependency audit a secret scan PASS. Lockfile opravuje pouze development cross-spawn/ws. Supabase migration ledger/full recovery a GitHub enforcement zůstávají NOT VERIFIED/BLOCKED. MASTER 04 zůstává IN PROGRESS; produkce ani MASTER 05 se nemění. Detail: [MASTER 04 release readiness](MASTER_04_RELEASE_READINESS.md).

- **Historický checkpoint po PR #90:** dokumentační PR [#90](https://github.com/VTCREATIVEstudio/SPARTA-Sosnov-/pull/90) bylo squash-merged jako main SHA `fd29ab205fe2310967c4d0cfe293fb820420e3f9`. Exact-head CI [#47374583870](https://github.com/VTCREATIVEstudio/SPARTA-Sosnov-/actions/runs/47374583870) i post-merge CI [#47376386680](https://github.com/VTCREATIVEstudio/SPARTA-Sosnov-/actions/runs/47376386680) SUCCESS na odpovídajících SHA; post-merge běh má 54 PASS / 6 SKIPPED, veřejné E2E, Preview-origin a syntetický PostgREST kontrakt PASS. Přesný kandidát stále nemá populated protected Vercel Preview. Supabase migration ledger/recovery a GitHub protection zůstávají NOT VERIFIED/BLOCKED; MASTER 04 je IN PROGRESS. Produkce ani MASTER 05 se nemění. Detail: [MASTER 04 release readiness](MASTER_04_RELEASE_READINESS.md).


- **Aktuální checkpoint po PR #92:** main SHA 31a879651981f47b8764c93c9c0e77a745923d1e; PR https://github.com/VTCREATIVEstudio/SPARTA-Sosnov-/pull/92 exact-head CI https://github.com/VTCREATIVEstudio/SPARTA-Sosnov-/actions/runs/47408192769 i post-merge CI https://github.com/VTCREATIVEstudio/SPARTA-Sosnov-/actions/runs/47413014724 SUCCESS. Chráněné populated Vercel Preview dpl_GyV9LZS3eETiaMA8tSvqPavjNXvj je READY na finálním SHA; /hraci?page=2 má 12 hráčů, /admin přesměrovává na /admin/login. Projekt zůstává live=false, SSO all, main Git deployment vypnutý a Ignored Build Step exit 0; deployment nemá produkční URL ani alias. Supabase read-only SQL ověřilo 17/17 migrací podle názvu i SQL obsahu, ale schema diff a ledger repair čekají na owner-side přímé DB připojení. Recovery je PASS_WITH_SCOPE_LIMITS. GitHub private/free branch protection je vlastníkem přijata jako ACCEPTED LIMITATION, nikoli PASS. MASTER 04 zůstává IN PROGRESS do login/admin CRUD a schema diff/ledger closeoutu; produkce ani MASTER 05 se nemění.

- **Bezpečnostní follow-up:** Tento closeout aktualizuje pouze lockfile:
  development-only cross-spawn 7.0.6 na 7.1.2 a ws 8.21.3 na 8.23.1.
  package.json a produkční runtime zůstávají beze změny. Po čistém npm ci je
  plný npm audit 0. Lokálně format, lint, typecheck, 436 unit testů, produkční
  audit i secret scan PASS; exact-head CI ověří build/E2E/DB.

### MASTER 02 — DONE

- **Cíl:** importovat schválený historický balíček a bezpečně propojit administraci, DB a veřejný web.
- **Rozsah:** dávky a provenience, historické snapshoty tabulky/crosswalk, validovaný idempotentní import, capability chráněné CRUD pro partnery/hráče/zápasy/tabulky, lokální integrační ověření.
- **Akceptace:** zachované zdrojové hashe a neznámé údaje; opakovatelný import bez duplicit; ověřené RLS a oprávnění; administrace → DB → veřejný web; lokální testy/build/E2E PASS; exact-head CI a chráněné Preview PASS před merge.
- **Kontroly:** `npm run format:check`, `npm run lint`, `npm run typecheck`, `npm test`, `npm run build`, `npm run test:e2e`, izolované pgTAP/DB lint/advisors, GitHub CI a chráněné Preview.
- **Stav:** PR #73 squash-merged do `main` SHA `4885836d9cde400e37f8674a8c58b9882ba32437`; post-merge CI bylo při zahájení MASTER 03 ověřeno jako SUCCESS.
- **STOP:** žádné produkční DB/deployment ani cloud změny v MASTER 02.

### MASTER 03 — DONE

- **Cíl:** dokončit veřejný web a obsahové editory při zachování zdrojové provenience.
- **Rozsah:** veřejné trasy/design, kontakty/vedení CRUD, auditní reference k úpravám, schválené
  snapshoty, izolované DB/UI/visual QA a jeden integrační PR s CI, protected Preview, squash merge a
  post-merge CI.
- **Akceptace:** uživatelský rozsah implementován a zdokumentován; exact-head CI a chráněné Preview;
  squash merge ověřeného HEAD; post-merge CI SUCCESS; projektová evidence aktualizována.
  Prázdné/no-env a naplněné toky mají doložené výsledky.
- **Integrace:** [PR #74](https://github.com/VTCREATIVEstudio/SPARTA-Sosnov-/pull/74) — HEAD
  14a0af72e9a62c488cc4fd9a3c461419390a8a88, CI
  [47001516874](https://github.com/VTCREATIVEstudio/SPARTA-Sosnov-/actions/runs/47001516874) a
  [47001516645](https://github.com/VTCREATIVEstudio/SPARTA-Sosnov-/actions/runs/47001516645)
  SUCCESS, Preview READY, squash merge 53f17338152561ca977338dda1cb1ce18e764a1. Původní post-merge
  CI [47004870462](https://github.com/VTCREATIVEstudio/SPARTA-Sosnov-/actions/runs/47004870462)
  odhalilo Axe timing race; opraveno samostatným [PR
  #75](https://github.com/VTCREATIVEstudio/SPARTA-Sosnov-/pull/75), HEAD
  c3e2193e9c0286f289ebe5b8ff1f2c11b8ba9d2a, CI
  [47013633027](https://github.com/VTCREATIVEstudio/SPARTA-Sosnov-/actions/runs/47013633027)
  SUCCESS, Preview dpl_C15iPSNfBPNr4bj8R4WWWDEiq2L7 ([sparta-sosnova-dt3rv712u-vaclav2.vercel.app](https://sparta-sosnova-dt3rv712u-vaclav2.vercel.app)) READY, merge do 17f07b777837f0e58650c6deefc7b78a7f140811; post-merge CI
  [47015837364](https://github.com/VTCREATIVEstudio/SPARTA-Sosnov-/actions/runs/47015837364) SUCCESS
  na přesném merge SHA.
- **Kontroly:** lokální format/lint/typecheck/unit/build/E2E, izolované pgTAP/RLS, import/CRUD a
  recovery, 87 responzivních route vzorků, 27 screenshotů a lokální performance evidence — PASS dle
  reportu. PR CI přidalo exact-head kontroly. Supabase Preview check SKIPPED kvůli absenci branch
  DB; nepovažuje se za PASS.
- **Provozní hranice:** produkční DB/konfigurace/zálohy nedotčeny. Vercel automatický Production
  pokus pro merge SHA byl CANCELED kvůli Ignored Build Step, bez přidělených aliasů; stabilní aliasy
  zůstaly na předchozích READY deploymentech. main branch protection nebylo aktivní; PR formální
  review decision chybí, merge byl výslovně autorizován vlastníkem. Ověřená implementační i opravná
  větev zůstaly zachované.
- **Evidence:** [MASTER 03 report](MASTER_03_PUBLIC_WEB.md) obsahuje provenienci, pravidla
  publikace, QA, Preview/CI/merge stav a známé limity.
- **STOP:** žádná změna produkce, ostatních worktrees ani pokračování do další MASTER etapy.

| ID | Fáze | Název | Stav |
|---|---|---|---|
| T001 | Workflow | Zavedení Codex Workflow 1.0 | DONE |
| T002 | Git | Ověřený GitHub baseline | DONE |
| T003 | F1 | Vyřešit F1-OQ-01 kompatibilitu TypeScriptu | DONE |
| T004 | F1 | Vyřešit problémy formátování F1 | DONE |
| T005 | F1 | Ověřit konfiguraci aliasů testů | DONE |
| T006 | F1 | Spustit a ověřit E2E smoke test | DONE |
| T007 | F1 | Ověřit produkční build | DONE |
| T008 | F1 | Dokončit F1 Quality Gate | DONE |
| T009 | F2 | Základ Supabase, schéma, migrace, seed a RLS | DONE |
| T010 | F1 | Opravit bezpečnostní nálezy code review | DONE |
| T011 | F2 | Připojit a auditovat cílový Supabase projekt | DONE |
| T012 | F2 | Doplnit potvrzená data SPARTY Sosnová | DONE |
| T013 | F2 | Dokončit F2 Quality Gate a merge | DONE |
| T014 | Krok 4 | Datová a aplikační vrstva | DONE |
| T015 | F3-A | Brand asset baseline a autoritativní design tokeny | DONE |
| T016 | F3-B | Veřejný MVP design foundation a public shell | DONE |
| T017 | F4-A | Veřejná MVP homepage — launch-critical řez | DONE |
| T018 | F4-B | Post-merge hardening veřejné homepage | DONE |
| T019 | Git / CI | GitHub & CI hardening | DONE |
| T020 | F4-C | Klubové a kontaktní stránky | DONE |
| T021 | F4-D | Veřejné týmové stránky | DONE |
| T022 | Security | Next.js 16.3.3 a sharp 0.35.4 — bezpečnostní patch | DONE |
| T023 | F4-E | Veřejné hráčské stránky | DONE |
| T024 | F4-F | Veřejné zápasové stránky | DONE |
| T025 | F4-G | Veřejná tabulka a statistiky | DONE |
| T026 | F4-H | Veřejné novinky | DONE |
| T027 | F4-I | Veřejné galerie | DONE |
| T028 | F4-J | Veřejní partneři | DONE |
| T029 | F4-QG | Final Quality Gate veřejného MVP | BLOCKED |
| T029-SCOPE-REVIEW | F4 / produkt + release | Schválená varianta B a úprava release kritérií | REVIEW |
| T029-B-02 | F4 / veřejné UI | [Kandidát MVP B a acceptance](T029_B_02_PUBLIC_UI.md) | REVIEW |
| T029-ENV-05 | F4 / konfigurace | Oprava Vercel aliasu a oddělení Preview originu/indexace | DONE |
| T029-QA-02 | F4 / QA | Next.js 16 scroll kompatibilita a aktualizace provozní evidence | DONE |
| T030 | F4 / obsah | Offline validace a plán kontrolovaného importu včetně REWORK | DONE |
| T031-01 | F4 / obsah | Offline exportní kontrakty | DONE |
| T031-02 | F4 / obsah | Read-only exporter v2 | DONE |
| T031-DOC-01 | T031 / dokumentace | Synchronizace stavu a evidence vlastníka pro sezonu 2026/2027 | DONE |
| T031-03 | T031 / příjem dat | Offline ověření sezony 2026/2027 a verzovaný kontrakt soutěžní tabulky | REVIEW / data BLOCKED |
| T031-SEC-04 | T031 / bezpečnost DB | Konsolidované least-privilege ACL a defaulty PostgreSQL | REVIEW |
| T031-RB-01 | T031 / záloha | Příprava vzdálené zálohy Supabase Free | BLOCKED |
| T031-RV-01 | T031 / obnova | Ověření integrity lokální obnovy a P2 z PR #46 | BLOCKED |
| T031-RB/RV-02 | T031 / záloha a obnova | Bezpečný read-only preflight vzdálené obnovy | BLOCKED |
| T032 | Security | Oprava vývojových závislostí a bezpečnostní audit | DONE |
| T033-ENV-01 | Security / konfigurace | Public/elevated key guard a bezpečné originy před bundlováním | DONE |
| T033-UI-01 | F4 / a11y | Aktivní sekce navigace na detailech novinek a galerií | DONE |
| T034 | F4 / homepage | Statické hero a úvod homepage | PARTIAL — statický směr bez carouselu přijat; čeká na přesný originální asset, práva, crop a alt text |
| MASTER 02 | Integrace | Historická data, import, administrace a veřejný průtok | DONE — PR #73 merged |
| MASTER 03 | Veřejný web | Zdrojová governance, veřejné trasy, editory a ověřené promítnutí obsahu | DONE — PR #74/#75 merged; post-merge CI SUCCESS |
| FD-01 | FD / candidate intake | Příjem, review a příprava finální integrace | Aplikační integrace DONE: PR #98 MERGED do main `ad6ea291…`, post-merge CI #502 PASS; recovery #174 zachována na obsahově shodném source `c230431…`. PR #51/#52/#59/#63/#97 CLOSED bez merge. Dokumentační closeout PR #99 je MERGED a hosted evidence PR #100 je MERGED do main 3c3b811. Historický checkpoint d6f372a zůstává zachován. Produkční brány jsou nadále otevřené. |
| FD-03 | FD | Původní význam není doložen | UNKNOWN / DEFERRED — bez spekulace, nevykazovat jako hotové |
| FD-04 | FD / production recovery | Samostatná full DB/Auth/Storage recovery brána | LOGICAL RESTORE OWNER ACCEPTED / FULL SERVICE NOT VERIFIED — [aktuální checkpoint](FD04_G01_RECOVERY_20261215.md); G-01 a PL-04 jsou podklady, ne aliasy |
| FD-07 | FD / cleanup | Závěrečné posouzení úklidu | DEFERRED — poslední fáze; předpokládá čerstvé ref/dependency review a samostatné owner approval |

**T029-SCOPE-REVIEW — REVIEW (10. 11. 2026).** Vlastník výslovně schválil variantu B: postupný klubový web s potvrzenými kontakty, soupiskou, partnery, kontrolovaným dílčím zápasovým obsahem a pravdivými prázdnými/odloženými sportovními sekcemi. Přesný scope, acceptance a STOP jsou v [rozhodnutí varianty B](T029_SCOPE_REVIEW_VARIANT_B.md). Akceptace dokumentačního ticketu: návaznost na merge #66, konzistentní release readiness/roadmapa/intake, výslovně zachované bezpečnostní a recovery brány, relevantní dokumentační kontroly a CI na přesném PR SHA. Žádné schválení importu, deploye ani veřejného otevření. Na čtecí audit T029-B-01 navazuje samostatný [T029-B-02](T029_B_02_PUBLIC_UI.md). Release rehearsal zůstává samostatný T029-B-03.

**T031-SEC-04 — REVIEW.** Konsolidovaný kandidát z aktuálního `origin/main` zachovává 22 veřejných tabulkových čtení a F4 sloupcové allowlisty, přesnou DML matici `authenticated`, efektivní práva `service_role` a jeho přímé default ACL, sekvenční a funkční allowlist včetně `get_public_matches` pro `anon` i `service_role`. Rozsah tvoří 31 aplikačních tabulek, jejich vlastněné sekvence a devět funkcí; RLS policies, Auth a Storage definice se nemění. Acceptance: exact-owner/grantor/membership guardy, globální a schema default ACL, atomický rollback, pgTAP i PostgREST/Auth/Storage regresní kontroly a aktuální 12→13 migrační snapshot. Izolované syntetické DB ověření (99 pgTAP), repo kontroly a exact-head CI běhy [46153157292](https://github.com/VTCREATIVEstudio/SPARTA-Sosnov-/actions/runs/46153157292) a [46154192356](https://github.com/VTCREATIVEstudio/SPARTA-Sosnov-/actions/runs/46154192356) prošly; druhý běh na SHA `ad3d467e8f38990f82cd31726ef1037d6c977d30` zahrnul produkční build, DB kontroly a 49 E2E testů. Aktuální stav přesného PR HEAD je veden v [kontrolách PR #70](https://github.com/VTCREATIVEstudio/SPARTA-Sosnov-/pull/70). Lokální build/E2E zastavila Codex security guard kvůli moderate Next.js advisory; GitHub CI build a E2E prošly. Produkční DB, merge a deployment zůstávají mimo rozsah. Detail: [T031-SEC-04](T031_SEC_04_CONSOLIDATED_DATABASE_SECURITY.md).

**Ověřeno 10. 11. 2026:** [PR #65](https://github.com/VTCREATIVEstudio/SPARTA-Sosnov-/pull/65)
je **MERGED** na `4cab8eb9bb7f60f195e37962e77f7efd0eda5aa0`. Post-merge
[CI / verify 42814969586](https://github.com/VTCREATIVEstudio/SPARTA-Sosnov-/actions/runs/42814969586)
je **PASS**. Podle evidence T031-DOC-01 byl Vercel Production READY na
`c6e691e` a deployment `e1886d4` byl **CANCELED**. T029 je **BLOCKED**. `T031-GATE-01` je pouze pracovní auditní
checkpoint mimo registr formálních ticketů. [Aktuální stav](../CURRENT_STATE.md).

**Historický auditní přehled 8. 11. 2026:** tehdejší `main` byl `ad11772e84afbdc6dd31c9445feb669757e0c313`;
CI `40125401186` je SUCCESS na přesném SHA. T029 zůstává BLOCKED. PR #56/#57
uzavřely T033 změny; T034 není v main a čeká jako draft PR #59 na samostatné
vizuální přijetí. Issue #58 je otevřená. T031-03 až T031-10 nejsou evidovány
jako uzavřené implementační tickety. Podrobnosti jsou v
[`docs/audit-2026/MASTER_AUDIT_2026.md`](audit-2026/MASTER_AUDIT_2026.md).

**T033-UI-01 — DONE (PR #57 merged 24. 10. 2026).** Cíl: odstranit T033-016, kdy detail
novinky nebo galerie neoznačil nadřazenou sekci hlavní navigace. Rozsah:
jednotná sada detailních sekcí, komponentové regresní testy a kontrola
`aria-current` ve stávajících news/gallery E2E. Acceptance: právě jeden
aktivní odkaz, rozlišení podobného prefixu, zachovaná mobilní navigace,
focus, SEO a existující detailní sekce. Lokálně 357 unit PASS / 6 SKIP,
T026 4/4, T027 4/4 a foundation 8/8 E2E PASS. Bez změny DB, secrets,
obsahu, závislostí nebo designu. Detail: `docs/T033_DETAIL_NAVIGATION.md`.

**T033-ENV-01 — DONE (PR #56 merged 24. 10. 2026).** Cíl: zabránit záměně elevated
nebo session tokenu za veřejný API klíč již před vytvořením klientského
bundlu. Rozsah: sdílená klasifikace public/server klíčů, API originy,
Next build guard, lokální checker a kompatibilní syntetické fixture klíče.
Acceptance: publishable a legacy anon fungují; elevated/user-session
public konfigurace fail-closed bez vypsání hodnot; místní HTTP jen loopback,
Production HTTPS. Lokálně 351 unit PASS / 6 SKIP, produkční build,
Preview E2E 2/2 a T024 fixture E2E 10/10 PASS; negativní build canary PASS.
Žádná nová závislost, změna hosted klíčů nebo DB/Storage. Úplné CI a live
Preview musí odpovídat přesnému PR SHA. Detail: `docs/T033_ENV_KEY_GUARD.md`.
PR #56 je MERGED jako `4c2bb58c4f55172056bbcf83dce7ed98ce3b050c`;
PR CI `40123030355` na `0358dad50e7076a9cdd9f8334d532da50169418e` je SUCCESS.
Post-merge CI `40124231646` SUCCESS na merge SHA; novější main CI
`40125401186` zahrnuje i následné změny PR #57.

**T029-QA-02 — DONE (24. 10. 2026).** Cíl: dokončit dříve lokálně
ověřenou opravu Next.js 16 scroll chování a odstranit zastaralé provozní
závěry. Rozsah: `data-scroll-behavior` na root HTML a aktuální, od historických
snapshotů oddělená evidence. Existující CSS a reduced-motion zůstávají
zachované. Acceptance: funkční klávesnice/mobilní navigace, 320–1440 px,
reduced-motion, průchozí CI a přesné deployment/CI SHA. Původní QA worktree
se čtyřmi necommitovanými soubory zůstává nedotčený. Bez DB/Storage zápisů
a bez nového obsahu. Relevantní kontroly: existující foundation E2E,
lint, TypeScript, formát a kompletní CI.
Lokálně foundation E2E 8/8 PASS včetně reduced motion, mobilní navigace,
skip linku a 320/390/768/1440 px; TypeScript, cílený ESLint a Prettier PASS.
PR #55 je MERGED jako `ad724a3ba008716825271026d18fc89cb60a0a15`;
PR CI `40121537983` a post-merge CI `40122337925` jsou SUCCESS.

**T029-ENV-05 — DONE (24. 10. 2026).** Cíl: odstranit potvrzený 404 alias
a produkční canonical v Preview bez zásahu do secrets nebo DB. Rozsah:
existující alias na READY deployment, Preview origin z automatických Vercel
hostname proměnných, noindex HTTP hlavička, robots a prázdná sitemap.
Acceptance: platný alias, vlastní Preview origin, žádná indexace Preview,
zachované produkční SEO a lokální práce. Kontroly: unit kontrakty,
lint/typecheck/build, runtime HTTP smoke, přesné PR CI a post-merge ověření.
Nové projekty, DB zápisy a publikace nového obsahu nejsou součástí změny.
Evidence a zbývající release gates: `docs/T029_ENV_CONFIGURATION.md`.
PR #54, head `7b387bd5d008f74b80c83dd2b6c843a4fb8702d7`, PR CI
`40119780096` PASS; merge `c708c0cef97e528a47b76fc65a96bacbc4664694`,
post-merge CI `40120514900` PASS. Skutečné Preview a produkční HTTP PASS.

**T032 — Security Dependencies Remediation: DONE (23. 10. 2026).**
Cíl: odstranit identifikované bezpečnostní nálezy ve vývojovém dependency tree
bez regrese veřejného MVP. Rozsah: audit všech závislostí, cílené kompatibilní
patch/minor aktualizace v `package-lock.json`, evidence GHSA a CI;
bez aplikačních, produkčních nebo databázových změn. Acceptance: oba npm audity
s 0 nálezy, průchozí lint/typecheck/testy/build, kontrola finálního SHA a
post-merge CI. PR #45 na HEAD `854621ad8d52b944367c723abf8d5f8eb934be14`
bylo squash-mergeováno jako `bf3695e3548b91521ddc0b1c08d46ed4dc8dedb8`.
Finální PR CI `39973729179` a post-merge CI `39976556027` jsou **SUCCESS**
na příslušných přesných SHA. Podrobnosti:
`docs/DEPENDENCY_SECURITY_AUDIT_2026-10-23.md`.
**T029 zůstává BLOCKED**; security closeout neopravňuje produkční nasazení.

T031-RB-01 připravuje runbook pro ruční logický export bez placených funkcí.
Lokální testovací DB export CLI 2.118.0 prošel; vzdálený export, úplný Auth a
Storage backup i restore nejsou ověřeny. Rozhodnutí před prvním vzdáleným
read-only během zůstává **BLOCKED**. Detail a checklist:
`docs/T031_REMOTE_BACKUP_RUNBOOK.md`. T029 zůstává **BLOCKED**.
Revize PR #47 z 24. 10. 2026 opravuje rozsah Auth/Storage datového dumpu,
zacházení s credentials a vazbu na dílčí evidence #46. Historické CI
`40022697797` selhalo na Zod HIGH; oprava již je v `main` přes #49.
PR #46 bylo sloučeno jako `41c90514ff6e8dc832c642eadfe8f122b9ff3c22`;
teprve poté se #47 aktualizovalo vůči `main`. Registr zachovává celou
novější dokumentaci #46 i security closeout T032 z #48. Kompletní CI na
výsledném headu a explicitní schválení vlastníka jsou nadále nutné.

T031-02 je sloučeno přes PR #41 do `main` jako
`f55da7cea2471a72b16a2eca755003c1cd4da0b4`; CI `38153911268` na přesném SHA
skončilo **SUCCESS** 11. 10. 2026. Tento historický CI výsledek není nové
ověření provozu. Implementace je read-only exporter snapshotu v2, nikoli
importer ani úplná záloha; živý export, upload, import a produkční zápis se
neprovedly. T031-02 je **DONE**.

**T031 — lokální sandbox / dílčí restore evidence (23. 10. 2026):**
PR #46 dokumentuje izolovanou lokální databázovou instanci a read-only
porovnání 70 tabulek: stejné počty řádků a sloupcové podpisy, 68 shodných
obsahových hashů; rozdíly v interních migračních evidencích.
**T031-RV-01 (24. 10. 2026) — BLOCKED:** porovnání izolované DB na portech
54322/55422 prokázalo oddělené projekty, sítě a volumes. Catalog diff:
147/142 policies (chybí 5 Storage policies), 35/34 triggers (chybí trigger
`auth.users.on_auth_user_created`), 282/280 indexes a 376/374 constraints
(rozdíl dvou migračních tabulek). Čtyři sekvence, tři views a pět extensions
mají shodné počty; šest kontrolovaných rolí má shodné atributy. Restore však
uděluje `anon` čtyři DML granty na všech 31 tabulkách `public`; zdroj nemá
žádné. Liší se také granty na `audit_log_id_seq` a execute funkce
`set_match_name_snapshots`/`get_public_matches`. Sandbox-only `audit_log` RLS
probe byl odmítnut/skryt a rollback ověřen; netransakční sequence side effect
z neplatného probe byl vrácen na původní pozorovanou hodnotu. Lokální restore
je proto **BLOCKED / NOT VERIFIED**;
PR #46 P2 je doloženě potvrzen a diagnostikován, ne technicky opraven.
Vzdálená záloha/restore i Storage soubory zůstávají **BLOCKED / NOT VERIFIED**.
Evidence: `docs/T031_LOCAL_RESTORE_SANDBOX.md`. T029 **BLOCKED**.

**T031-RB/RV-02 (8. 11. 2026) — BLOCKED:** PR #60 je na `main` a jeho CI
prošlo na přesném merge SHA. Read-only Supabase katalogová kontrola ověřila
12 identifikátorů migrací, zákaz anon tabulkového DML/TRUNCATE na 31/31
tabulkách a současný stav RPC `get_public_matches` (`SECURITY DEFINER`, prázdný
search path, EXECUTE pouze pro `anon`). Zároveň potvrdila efektivní
`authenticated TRUNCATE` na 31/31 public tabulkách a široké výchozí ACL pro
`anon`/`authenticated` pod `postgres` i `supabase_admin`. Žádný dump, export,
migrace, import, restore ani produkční změna nebyly provedeny. Úplná obnova,
Auth/Storage data a soubory zůstávají **NOT VERIFIED**; G-01/G-02 jsou
**BLOCKED**, G-03 čeká na nezávislé review a přijetí vlastníkem. Přesné důkazy,
omezení a bezpečné uzavírací brány: `docs/T031_RB_RV_02_PREFLIGHT.md`.

> **Aktualizace T035 (2. 12. 2026):** nezávislé G-03 review a exact-head
> kontroly PR #72 jsou vztažené k HEAD `ba629c454dc5c90489dd44eae61f0fa6661a472a`.
> SHA-256 row fingerprinty obnoveného archivu a M6 se shodují ve všech 73
> trvalých tabulkách; `get_public_matches()` jako `anon` v read-only transakci
> vrátilo `total=0/items=0` (snapshot nemá zápasy). Potvrzený únik dat ani ACL
> regresní problém nebyl nalezen. Lokální anon smoke proti izolované M6 kopii
> ověřil šest veřejných seznamových rout HTTP 200; hráčské/týmové detailní routy
> také vrátily HTTP 200 bez fallbacku a chyby datové vrstvy. Data-backed
> Preview/GoTrue ověřeny nejsou. Zbývá vlastníkovo rozhodnutí o globálním
> default-ACL efektu role `postgres` před produkční migrací. Podmíněné P2/P3 a
> integrační brány jsou v aktuálním
> [`T035 runbooku`](T035_FINAL_INTEGRATION_RUNBOOK.md).

**T031 syntetická recovery zkouška — M4 VERIFIED PASS.** Plný
[syntetický DB/Auth/Storage restore 42705680867](https://github.com/VTCREATIVEstudio/SPARTA-Sosnov-/actions/runs/42705680867)
prošel na `d783bf7b0e98a504b0b18d81b07f460864c4654d`. PR #64 je **MERGED**
jako `e1886d4`. Rozsah a historické diagnostické běhy uvádí
[evidence syntetické obnovy](T031_RECOVERY_GITHUB_ACTIONS.md).
Produkční obnova zůstává **BLOCKED / NOT VERIFIED**.

**T031-DOC-01 — DONE.** PR #65 je sloučený na SHA `4cab8eb`, post-merge CI / verify prošlo. Cílem je sjednotit projektový stav a evidenci vlastníka
pro T031-03. Rozsah tvoří výhradně dokumentace. Akceptace vyžaduje přesný stav
PR/CI/Production, oddělený syntetický rozsah M4, kontrolu SHA-256 dostupných
podkladů a otevřené mezery v evidenci. Kontroly zahrnují dokumentační diff,
odkazy, kontrolu secrets a CI / verify. STOP po Draft PR pro owner review.
[Evidenční záznam sezony 2026/2027](T031_OWNER_DECISIONS_2026-2027.md).

**T031-03 — REVIEW / data BLOCKED.** Vstupy jsou ověřeny offline, registr
uchovává 26 zápasů, 14 tabulkových řádků a mapování tří partnerů. Acceptance,
negativní testy, schvalovací brány a STOP jsou v
[ticketu T031-03](T031_03_SEASON_CONTRACT.md).

T030 dodává první technický krok kontrolovaného příjmu obsahu před CMS:
validaci dávky, vazeb a evidence a porovnání se snímkem neprodukčního cíle.
`npm run content:plan` vytváří soukromý report bez vzdáleného čtení nebo zápisu.
Výsledek `OFFLINE_PLAN` není schválení importu ani READY pro T029. Zápisový
executor, zpracování souborů a preview jsou navazující práce před prvním vydáním.
Rozsah, akceptace, formát a zbývající kroky: `docs/T030_CONTENT_INTAKE_PLANNER.md`.

T030 bylo po výslovném schválení vlastníka přes PR #34 squash-mergeováno jako
`678c5c825f544ff4ecde43d458c9128e9e94c6cc`. PR CI `38020984470` na finálním
HEAD `b1b020bf123f5f417dd17df0a64f8b3d4eb6b331` a post-merge CI
`38026892031` na přesném merge SHA jsou **SUCCESS**. Dodatečné review
PR #34 z 05:21:36 UTC přineslo dvě P1 a čtyři P2 a historický stav REWORK.
Oprava a rozšíření regresních testů byly dokončeny přes PR #36, merge
`ae263d958aef36aa7878253adb9b9d833fff65ff`; post-merge CI `38048737262`
je **SUCCESS** nad přesným SHA. T030-REWORK je **DONE**.

T031-01 je **DONE** přes PR #39, merge
`f8bcd3d0c761ff28772f67a37c1959785f5c972c`; post-merge CI `38115531619`
je **SUCCESS** nad přesným SHA. Evidence: `docs/T031_01_EXPORT_CONTRACTS.md`.
Historická poznámka k 11. 10. 2026: T031-02 bylo v té době **NOT STARTED**.
Tento stav je překonaný sloučením PR #41 popsaným výše. F5 Admin/CMS zůstává
odloženo; T031-02 neimportovalo produkční obsah a T029 zůstává **BLOCKED**.

T026 bylo přes PR #29 squash-mergeováno jako
`e42f3ea9167a2e486b670c1cead2a399eb09fdae`; post-merge CI `37964481541`
skončilo **SUCCESS** na tomto přesném merge SHA. T026 je **DONE**.
Detail a acceptance evidence: `docs/T026_PUBLIC_NEWS.md`.

T027 Public Gallery bylo přes PR #30 sloučeno jako
`45a478974bf7a40a973a4a5a489ab2bde20e870c`. Post-merge CI `37978406545`
nad přesným merge SHA skončilo **SUCCESS**; T027 je **DONE**. Detail:
`docs/T027_PUBLIC_GALLERY.md`.

T028 Public Partners bylo přes PR #31 squash-mergeováno jako
`3cfe94b9d99d3509cf93ea7b510ce2948c715e3c`; post-merge CI / verify
`37981876443` na přesném merge SHA skončilo **SUCCESS**. T028 je **DONE**.
Kontrakt a acceptance evidence: `docs/T028_PUBLIC_PARTNERS.md`.

T029 má cíl provést závěrečný audit všech veřejných tras a vydat doložené
READY/BLOCKED rozhodnutí pro předprodukční přípravu. Rozsah zahrnuje data,
bezpečnost, funkčnost, SEO, přístupnost, responzivitu, regresní kontroly a
read-only kontrolu produkčních předpokladů; mimo rozsah jsou nové funkce,
produkční migrace, deployment a merge bez schválení vlastníka. Acceptance:
`docs/F4_FINAL_QUALITY_GATE.md` s klasifikací nálezů, přesným CI HEAD a
nezávislým review. Stav **BLOCKED** vyjadřuje nálezy a chybějící vzdálenou
evidenci; nejde o schválení launch ani merge.

**Historický stav po merge PR #43 (23. 10. 2026):** Tehdejší GitHub `main` byl
na merge SHA `4910c1496e69525dccaef73555cd3c09de13f88c`. Post-merge CI / verify
běh `39886445240` na přesném SHA skončil **SUCCESS**, včetně produkčního
dependency auditu (`npm audit --omit=dev --audit-level=high`, 0 zranitelností),
DB kontrol a veřejných E2E. Instalace CI současně uvedla 8 HIGH a 2 MODERATE
nálezy v celé dependency tree včetně vývojových nástrojů; produkční audit je
oddělený a tyto výsledky nezakrývá. PR #43 aktualizovalo `next` a
`eslint-config-next` z `16.3.8` na `16.4.2`. To neprokazuje deployment.

**Historický Security Dependencies Audit před sloučením PR #45:** Čistý worktree vychází
z aktuálního `main` `09cff92f6ba8ad8fb16de5d5fc562f2a4433af05`; čtyři existující
QA změny v `t029-local-qa` nebyly upraveny. Výchozí plný audit našel 5
vývojových balíčků (3 HIGH, 2 MODERATE; 12 advisory záznamů), zatímco produkční
audit měl 0. `vite` `8.2.2` → `8.3.5`, `vitest` / `@vitest/mocker` `4.1.11` →
`4.1.12`, `brace-expansion` `1.1.18` → `1.1.21` a `5.0.9` → `5.0.12`,
`js-yaml` `4.3.1` → `4.3.2` byly aktualizovány v rámci kompatibilních major
řad. Po změně plný i produkční audit hlásí 0. Čistá npm ci, CRLF format,
lint, typecheck, 312 unit testů, secret scan, produkční buildy, Supabase
db lint/advisors/pgTAP 207/207 a E2E 73/73 prošly. Podrobnosti, jednotlivá
GHSA a přesný rozsah kontrol jsou v `docs/DEPENDENCY_SECURITY_AUDIT_2026-10-23.md`;
GitHub CI run `39972540496` na head
`c0b7a2b9045a02ab690c637c7d81c744f118d129` skončil SUCCESS. T029 zůstává BLOCKED.

**Historické selhání před opravou:** CI PR #42 běhy `39883481617`,
`39883687373` a `39883927265` (poslední na HEAD
`63ab5b68781ab7ada5fb3b9ea534c13e26a808a8`) selhaly na dependency auditu pro
kritické Next.js advisory `16.0.0–16.4.0`; ostatní kroky byly přeskočeny po
selhání gate. Toto není současný výsledek. Stav ochrany `main` z read-only
kontroly zůstává **UNKNOWN**: branch metadata současně vrací `protected=false`
a `protection.enabled=true` s prázdnými required checks; přímý endpoint
protection vrátil 403 `Resource not accessible by integration`, rulesets
endpoint 403 kvůli omezení plánu pro privátní repozitář. Pravidla nebyla změněna.

Supabase `Web_SPARTA_Sosnova` (`gugowshjjaooxfpagmje`) je **ACTIVE_HEALTHY**;
read-only historie má 12/12 migrací včetně F4-01. Efektivní `anon SELECT` je
`false` na všech 12 interních sloupcích F4-01 a anonymní tabulkové zápisy
nebyly nalezeny. Aktuální počty jsou zápasy 0, články 0, galerie 0, položky
galerií 0, partneři 3, nastavení 1, týmy 1 a hráči 36. `club-public` i
`club-originals` mají 0 Storage objektů. F4-01 se neopakuje; její dřívější P1
status popisuje historický stav.

Dávka v4 nebyla nalezena v repozitáři ani prohledané klubové záloze. V
připojeném Vercel účtu nebyl nalezen projekt SPARTA (pouze nesouvisející
`de-asistent`), což nevylučuje hosting jinde. Hosting/preview, produkční env,
doména/DNS/TLS, zálohování a ověřený restore zůstávají **UNKNOWN/BLOCKED**.
Exporter T031-02 nepokrývá Auth ani Storage a není plnou zálohou. Supabase
Security Advisor aktuálně hlásí veřejně volatelnou `SECURITY DEFINER` RPC
`get_public_matches` a vypnutou ochranu proti uniklým heslům; obě položky
vyžadují zaznamenané bezpečnostní posouzení v mezích MVP.

**Aktuální CI diagnostika ověřená 23. 10. 2026:** `main` je na
`c8c6661e50415c5bc43115d8d73f58c6de958429`. Běh `39890007172` attempt 1
selhal v T024 při bindu `127.0.0.1:54330` (`EADDRINUSE`); attempt 2 na tomtéž
SHA skončil **SUCCESS** včetně T024 a T025–T028. Přesného vlastníka již
obsazeného portu CI log neidentifikuje, proto je příčina klasifikována jako
neopakovaná kolize s neznámým procesem. Oba běhy současně ukázaly `/hraci`
hydration warning způsobený testem, který před dokončením hydratace přepisoval
SSR text Reactem spravovaného `<h3>`. Oprava je omezena na E2E test; detail a
nové CI evidence: `docs/T029_CI_01_DIAGNOSTICS.md`.

T029 zůstává **BLOCKED**. Chybí schválená dávka v4 a fotografie/práva,
hostingové a preview důkazy, záloha s úspěšnou obnovou, finální bezpečnostní
akceptace a release QA nad skutečným nasazeným obsahem. Post-merge CI
`39886445240` je aktuální software gate pro přesný merge SHA PR #43, nikoli
provozní, deployment ani release důkaz.

**Historický T029 postflight — 10. 10. 2026 od 02:52 UTC:** produkční historie
obsahuje všech 12/12 verzí a názvů včetně F4-01. Anon nemůže číst žádný ze
12 interních sloupců; všech 31 veřejných sloupců je povolených. Živý
PostgREST prošel 12 negativními a 7 pozitivními kontrolami. RLS 31/31,
zákaz anon tabulkových zápisů a pět validních FK jsou ověřené. Log Supabase
doložil automatické nasazení z `main` v 01:18:08 UTC po merge PR #32, před
dokončením post-merge CI a bez doloženého samostatného produkčního approval.
**F4-07 / P1 při nálezu / MITIGATED / OWNER-CONFIRMED:** vlastník 10. 10. 2026
potvrdil vypnutí `Deploy to production`. Codex přepínač přímo nepřečetl;
při tehdejší kontrole Dashboard vyžadoval login. Aktuální nastavení nebylo
nezávisle ověřeno ani v dokumentačním REWORK 11. 10. 2026. Před dalším migračním merge ověřit
vypnutý automatický deploy v preflightu. Samostatný souhlas s produkčním
nasazením zůstává povinný, linked CLI 403 zůstává stop podmínkou pro použití
této migrační cesty. Migraci F4-01 ani její evidenci neopakovat. Runbook
`docs/T029_F4_01_DEPLOYMENT_RUNBOOK.md` obsahuje rozsah a meze důkazů.
T029 zůstává **BLOCKED**: schválený veřejný obsah a média, doplnění obsahu
a Storage objektů, hosting/produkční konfigurace, doména/DNS/TLS a zbývající
release, akceptační a bezpečnostní evidence. Nulové počty veřejných zápasů,
článků, galerií a Storage objektů jsou stav při historickém postflightu;
tento REWORK neprovedl nové živé ověření produkce.

Následující T029-F1/F2/F4-02 záznamy popisují starší průběh před tímto
postflightem; jejich údaje 11/11 a čitelnost 12 sloupců už nejsou aktuální.

T029-F1 v PR #32 (výchozí HEAD `fe108935e71ed575be855e0dd4bfbcdea7267e15`)
připravil úzkou migraci anon sloupcových grantů pro F4-01, negativní pgTAP
a PostgREST regresní testy. CI `37993410256` na HEAD
`009fd457f3b5719d29f4b7020a88a8185b513c2e` prošlo proti čerstvé lokální DB.
F4-01 však zůstává P1 do bezpečného zavedení migrace na vzdáleném projektu.

T029-F2: read-only produkční audit potvrdil přesnou shodu 11/11 verzí a názvů
migrací (**PASS v tomto rozsahu**), RLS na kontrolovaných tabulkách, anon počty
a Storage konfiguraci s nulou objektů. Potvrdil také existenci všech 12
chráněných sloupců a pět validních FK; v `public` nejsou žádné views.
`has_column_privilege` je true pro všech 12 interních sloupců z F4-01 migrace;
údaj 10 byl neúplný audit. F4-01 zůstává P1 a migrace není nasazena. Schéma/
drift, úplné granty, obsahová připravenost, veřejné objekty, produkční env,
doména a hosting nejsou PASS/ověřené. F4-02 má dílčí PASS, zůstává P1/BLOCKED;
detail a další krok jsou v `docs/F4_FINAL_QUALITY_GATE.md`. T029 zůstává BLOCKED.
Runbook pro bezpečné budoucí nasazení F4-01, read-only SQL a recovery je
`docs/T029_F4_01_DEPLOYMENT_RUNBOOK.md`; jeho příprava nemění BLOCKED stav ani
neznamená produkční schválení.

T029-F4-02: audit `public.get_public_matches` zjistil veřejné `SECURITY
DEFINER` volání jako `anon` s `items: []`, `total: 0`. Repo migrace T024
odpovídá popsaným bezpečnostním vlastnostem: prázdný `search_path`, explicitní
výběr, pevný `m.is_public`, limit 1–100 a `EXECUTE` pouze pro `anon`. Parametry
repo funkce neumožňují změnit filtr ani vybírat sloupce. Přímá RPC odpověď ale obsahuje i
UUID a `club_side`; audit neprokázal přístup k neveřejným řádkům. Přesnou úplnou
sadu JSON klíčů nově ověřuje pgTAP regresní test v PR #32; DB
výsledek tohoto HEAD zatím čeká na CI. F4-06/P2 tak zůstává otevřené do CI a
schváleného rozhodnutí o rozsahu veřejného RPC API.
Přesné produkční SQL tělo nebylo přiloženo a prázdná produkční odpověď
neověřuje neprázdný payload. F4-01, F4-02 a T029 zůstávají BLOCKED. Podrobnosti
a další krok jsou v `docs/F4_FINAL_QUALITY_GATE.md`.

T029-F4-02 schema-drift postup je v `docs/T029_F4_02_SCHEMA_DRIFT_AUDIT.md`.
Předaná nová evidence uvádí `public` 31 tabulek, 288 sloupců, 213 constraints,
142 policies a 6 funkcí; RLS i zákaz anon tabulkových zápisů na 31/31 tabulkách;
čitelnost `articles` 16/16, `media_assets` 14/14 a `site_settings` 13/13; a
efektivní anon SELECT 12/12 chráněných sloupců F4-01. Jde o owner evidence.
Produkční a lokální katalogové snapshoty nebyly porovnány, takže skutečný drift
zůstává UNKNOWN a F4-02/T029 BLOCKED. F4-01 stále není nasazena.

Pozdější read-only porovnání v `docs/T029_F4_02_SCHEMA_DRIFT_AUDIT.md` už
potvrdilo shodu produkčního katalogu s čistou 11-migrační baseline v jeho
uvedeném rozsahu; výše uvedené UNKNOWN popisuje dřívější stav. F4-02/T029
zůstávají BLOCKED kvůli F4-01, chybějícímu schválenému obsahu, médiím a
hostingu. Následný CI běh `38007068228` na HEAD
`6028fcff7628e51c24532e27411d7c82bc8658e7` selhal při spuštění
obecných E2E na `next/font/google`/Turbopack. Oprava v PR #32 přepíná
schválený Inter na lokálně hostovaný soubor. CI / verify `38010940076` na
HEAD `4df74457ce0814ec208314a16a1eeb4405e384cf` skončilo **SUCCESS**,
včetně všech veřejných E2E sad. Pro první veřejné vydání vlastník zvolil kontrolovaný
import zápasů ze zdroje `fotbal.cz` a klubem dodaných článků/fotografií;
CMS vznikne až ve druhé etapě. Postup je v `docs/T029_PUBLIC_CONTENT_INTAKE.md`.
PR #32 bylo po schválení vlastníka squash-mergeováno jako
`cecb5a9ce7e76dc99fc5d1b66a29398c115111f6`; post-merge CI / verify
`38012602877` na přesném merge SHA skončilo **SUCCESS**. Historický vzdálený
stav uvádí T029 postflight výše; připravenost obsahu a hostingu není doložená.

T025 bylo přes PR #27 squash-mergeováno 29. 9. 2026 jako
`46b804dc2338323de23a638e92456b312b1bb417`. CI pro finální PR HEAD
`a059d69d9e732f4057f4ec0b8e2fca5a0c46d85a` (run `36515125994`) i post-merge
CI / verify `36516121006` na přesném merge SHA skončily **SUCCESS**. Targeted
T025 Playwright v post-merge CI: **5 passed**. Před merge bylo všech 13 tehdy
otevřených review vláken vyřešeno; následné review otevřelo P2 pro výběr sitemap
edice při více než 1 000 řádcích a P3 pro zarovnání row-header buňky. Cílené
opravy včetně P2 regresního testu jsou v PR #28 na větvi
`codex/t025-closeout-docs`; PR #28 byl sloučen jako
`3bbf7e6c1f39a29d2c1812eee5d28984ceef9f1e`. Druhý post-merge CI pokus
`37946177808` nad tímto SHA skončil **SUCCESS**; T025 je **DONE**. PR #28 dále aktualizoval existující produkční závislosti
kvůli novým auditním nálezům CI; záznam je v `docs/DEPENDENCY_DECISIONS.md`.
Detail a řešení čtyř původních P2 jsou v
`docs/T025_PUBLIC_STANDINGS_STATISTICS.md`. T026 probíhá v samostatné feature větvi.

T020 bylo přes PR #16 po explicitním schválení vlastníka squash-mergeováno jako
`289a66a`; finální PR CI `35399090253` a post-merge CI `35399629897` na přesném
merge SHA jsou **PASS**. Scope, kontrakty a acceptance evidence:
`docs/T020_CLUB_CONTACT.md`.

T022 byl přes PR #17 squash-mergeován jako `436c580`; PR CI `34285615311` a
post-merge CI `35397772960` jsou **PASS**. Detail: `docs/T022_NEXT_SECURITY.md`.

T021 bylo přes PR #19 squash-mergeováno jako `d3e907d`; finální PR CI
`35463281598` a post-merge CI `35467354037` na přesném merge SHA jsou **PASS**.
Detail: `docs/T021_PUBLIC_TEAMS.md`.

T023 bylo přes PR #21 squash-mergeováno jako
`55789e93c0813075e35d491aebca4105a707d433`; finální PR head byl
`a278dca75f312200e10517a9ebbd3c4c81ca60bf`. Post-merge CI #74 (run ID
`36301572765`) skončilo **SUCCESS / PASS** na přesném merge SHA a všech šest
review vláken je vyřešených. Veřejné hráčské stránky jsou součástí `main`;
hráči jsou seskupeni podle týmu a multi-team hráč se zobrazí ve všech
příslušných týmech. Číslo a pozice pocházejí z platného membership. Ověřeny byly
touch targety, zalamování dlouhých jmen, SEO, sitemap, 404, responzivita a
accessibility. Databáze, RLS, seed ani dependencies se nezměnily. Detail a
acceptance evidence jsou v `docs/T023_PUBLIC_PLAYERS.md`.

T024 zpřístupní `/zapasy`, `/zapasy/[match-slug]` a stránkovaný
`/zapasy/archiv` nad autoritativním `matches` modelem. Pro bezpečný historický
veřejný read model a rezervaci statického slugu obsahuje databázovou migraci,
která musí být nasazena před aplikačním rolloutem. Migrace zachovává případný
starší zápas se slugem `archiv` pod deterministickým novým slugem; změnu URL
popisuje `docs/T024_PUBLIC_MATCHES.md`. T024-F2 přidává další navazující
migraci: historické snapshoty názvů týmu, soupeře, sezony a soutěžní edice na
`matches`. Veřejná dostupnost po deaktivaci a neměnnost názvů po přejmenování
jsou samostatné vlastnosti. Tabulkové RLS politiky ani seed se nemění; venue
snapshot je odložený známý risk. Backfill zachycuje aktuální dostupné názvy a
nedokáže rekonstruovat dřívější přepsané hodnoty. Obě T024 migrace musí být
nasazeny před aplikací. Podrobnosti jsou v `docs/T024_PUBLIC_MATCHES.md`.

T024-F2 strict RPC snapshot kontrakt musí odpovídat klíčům
`publicMatchPageSchema`; backfill i trigger odmítají prázdný/whitespace-only
override ve prospěch názvu týmu. Terminální zápasy uzamykají své tři vztahové FK
a `club_side`, aby snapshoty zůstaly svázané se správným kontextem a skóre si
zachovalo home/away orientaci. T024 bylo po vyřešení review vláken, zeleném CI
a výslovném souhlasu vlastníka dokončeno přes PR #23.

## T024 acceptance evidence

- Pull Request #23 byl po explicitním schválení vlastníka squash-mergeován jako
  `6d547d8f2032ffa9bc3eb2e4fbbb644b85ffa316`.
- Post-merge CI `36466056473` na přesném merge SHA skončilo **SUCCESS**.
- Fresh Codex review aktuálního HEAD neoznámilo nové major issues.
- Všechna review vlákna jsou vyřešená; unresolved review threads: **0**.
- T024 je **DONE**; databáze, RLS, seed ani dependencies se v dokumentačním
  closeoutu neměnily.

## Stav po T024 a další pořadí

- Pokračujeme dokončením F4 **Public MVP** v pořadí T026 Public News →
  T027 Gallery → T028 Partners → F4 Public MVP Final Quality Gate → launch.
  CMS/admin, upload UI, kontaktní formulář a analytika zůstávají odloženy až po
  Public MVP launchi. T026 bylo zahájeno po dokončení PR #28 včetně post-merge CI.
- Implementace T025 je součástí `main` od PR #27, merge SHA
  `46b804dc2338323de23a638e92456b312b1bb417`; post-merge CI / verify run
  `36516121006` nad tímto přesným SHA je **SUCCESS**. T025 je DONE po merge
  PR #28 jako `3bbf7e6` a úspěšném druhém post-merge CI `37946177808`.
  Zadání a acceptance evidence jsou v
  `docs/T025_PUBLIC_STANDINGS_STATISTICS.md`.
  `standing_entries.position` je autoritativní pořadí, `points` jsou oficiální
  uložené body a `goal_difference` generuje DB jako
  `goals_for - goals_against`. Tabulka se nesmí rekonstruovat z `matches`.
- Statistiky se zobrazí pouze z ověřeného autoritativního zdroje; pokud není k
  dispozici, `/statistiky` zobrazí pravdivý empty state. Nový statistický model
  vyžaduje samostatné schválení.
- T026 Public News je DONE; PR #29 byl squash-mergeován jako
  `e42f3ea9167a2e486b670c1cead2a399eb09fdae` a post-merge CI `37964481541`
  na přesném SHA skončilo **SUCCESS**. Bezpečný renderer, publikační kontrakt
  a detaily jsou v `docs/T026_PUBLIC_NEWS.md`.
- T027 Public Gallery implementuje pouze veřejný seznam a detail nad existujícími
  `galleries`, `gallery_media` a `media_assets`; bez DB/RLS změn, CMS, upload UI,
  vazby článek–galerie a lightboxu. Schválený rozsah a průběžné acceptance
  evidence jsou v `docs/T027_PUBLIC_GALLERY.md`.
- Vazba článek–galerie není součástí MVP. `gallery_id` ani jiná nová vazba se
  nepřidává; T027 používá pouze galerijní tabulky a existující členství médií.
  Galerie–článek je odložena jako budoucí rozšíření.

## F2 acceptance evidence

- PR #4 obsahuje šest databázových migrací a kompletní F2 implementaci.
- Cílový Supabase projekt je připojený a migrace jsou nasazené.
- Všech 31 aplikačních tabulek má aktivní RLS.
- Security Advisor nemá žádný aktivní nález.
- CI běh `33411382785` ověřil 8 aplikačních testů, 89 pgTAP testů, build, lint, TypeScript, dependency audit, secret scan a E2E smoke test.
- Produkční data byla schválena vlastníkem projektu a neobsahují žádný tajný klíč.

## Závislosti

- T014 bylo dokončeno a sloučeno přes Pull Request #5 v merge commitu `2ae12fc`.
- T015 bylo dokončeno a sloučeno přes Pull Request #6 v merge commitu `b9be7fd`.
- T016 vyžadovalo dokončené T015; rozsah i public-only F3 gate vlastník schválil
  5. 9. 2026.
- T016 dokončilo schválený public-only F3 gate, ale neuzavírá plný F3; admin shell
  a formulářové primitives zůstávají odložené.
- T017 rozsah i zahájení implementace vlastník schválil 5. 9. 2026; ticket používá
  public-only F3 gate a existující F2/T014 veřejné kontrakty bez změny
  databázového schématu.
- T018 rozsah, opravu Storage kontraktu, merge i vzdálené nasazení vlastník
  schválil. Migrace je vzdáleně nasazena jako `20260906194204` a ověřena bez
  bezpečnostních nálezů. Finální PR HEAD `a6f9ce0` prošel CI `34055777256`, Pull
  Request #12 byl sloučen jako `e461414` a post-merge CI `34071139190` je **PASS**.
  T018 je `DONE`.
- Administrace/CMS, upload médií, kontaktní formulář a analytika jsou rozhodnutím
  vlastníka odloženy po zrychleném veřejném MVP launchi.

## T019 acceptance evidence

- Pull Request #14 byl po explicitním schválení vlastníka squash-mergeován jako
  `02343e2b3a5c147ce8c08fa0080e0338b8b8d236`;
- finální PR CI `34110620850` je **PASS**;
- post-merge CI `34111617820` na `main` a přesném merge SHA je **PASS**;
- `Require actions to be pinned to a full-length commit SHA` je zapnuté;
- ruleset `SPARTA SOSNOVÁ` je aktivní a targetuje defaultní větev `main`;
- GitHub na současném private repository bez GitHub Team uvádí skutečný
  enforcement rulesetu jako **Not enforced**;
- T019 nezměnilo aplikační kód, databázi, dependencies, secrets ani produkční
  Supabase.

## T020 acceptance evidence

- `/klub`, `/kontakt`, 308 redirect z `/klub/kontakt`, navigace a route-specific
  SEO jsou v `main`;
- lokálně prošly formát, lint, typecheck, 68 testů, oba buildy, 24 E2E scénářů,
  dependency audit, secret scan a desktop/mobile screenshot review;
- finální PR head `5d8fc07a5d2b63a0d20fb90a79c406801daf1e85` ověřilo CI
  `35399090253`: **PASS**;
- Pull Request #16 byl po explicitním schválení vlastníka squash-mergeován jako
  `289a66aec02f93f0c83fa3e79f4b90252ac5e7a7`;
- post-merge CI `35399629897` na přesném merge SHA je **PASS**, včetně obou
  buildů, bezpečnostních kontrol, čistého Supabase, Storage smoke,
  databázového lint/advisors, pgTAP/RLS a E2E;
- T020 nepřidalo závislosti a nezměnilo databázi, RLS, Storage, seed, CMS ani
  kontaktní formulář.

## T021 acceptance evidence

- veřejný seznam `/tymy` a detail `/tymy/[team-slug]` jsou v `main`;
- veřejná data respektují aktivní sezonu, publication filtry, časovou platnost
  membership, cookie-free public klient a existující RLS;
- route-specific metadata, canonical, sitemap, 404/error/empty stavy, týmové
  obrázky, responzivita a keyboard flow jsou ověřené;
- finální PR head `188e9005c5163f5d062cc05fb79d8e6a6910d395` ověřilo CI
  `35463281598`: **PASS**;
- Pull Request #19 byl squash-mergeován jako
  `d3e907d8edb36c47687145ae2922e0ee2b43dc21`;
- post-merge CI `35467354037` na přesném merge SHA je **PASS**, včetně obou
  buildů, bezpečnostních kontrol, čistého Supabase, Storage smoke,
  databázového lint/advisors, pgTAP/RLS a E2E;
- všechna review vlákna jsou vyřešená;
- T021 nezměnilo databázi, RLS, Storage, seed ani dependencies.

## T015 acceptance evidence

- všech 22 schválených assetů, brand kontrakt, Inter a základní tokeny jsou v `main`;
- Pull Request #6 byl sloučen merge commitem `b9be7fd`;
- finální PR CI `33926790251` je **PASS**;
- post-merge CI `33927300999` je **PASS**;
- T015 nezasáhlo do databáze, T014 aplikační vrstvy ani odložených funkcí.

Detailní rozsah a acceptance criteria T014 jsou v
`docs/T014_DATA_APPLICATION_LAYER.md`.

Detailní rozsah a acceptance criteria T015 jsou v
`docs/T015_BRAND_ASSET_BASELINE.md`.

Detailní rozsah a completion evidence T016 jsou v
`docs/T016_MVP_PUBLIC_DESIGN_FOUNDATION.md`.

Detailní rozsah a completion evidence T017 jsou v
`docs/T017_MVP_HOMEPAGE.md`.

Rozsah a lokální acceptance evidence T018 jsou v
`docs/T018_MVP_HOMEPAGE_HARDENING.md`.

Rozsah, governance pravidla a acceptance evidence T019 jsou v
`docs/T019_GITHUB_CI_HARDENING.md`.

## T016 acceptance evidence

- veřejné tokeny, primitives, public shell a interní noindex showcase jsou v
  `main`;
- lokální formátování, lint, typecheck, 31 testů, build, 8 E2E testů, dependency
  audit a staged secret scan prošly;
- Pull Request #8 byl sloučen merge commitem `5dc3faf`;
- finální PR CI `33930806806` je **PASS**;
- post-merge CI `33931236568` je **PASS**;
- viewporty 320, 390, 768 a 1440 px, keyboard, reduced motion, kontrast a
  screenshot review prošly;
- homepage, F4 obsahové routy, databáze a odložené funkce nebyly změněny;
- schválený public-only F3 gate je uzavřený; plný F3 zůstává `IN PROGRESS`.

## T017 acceptance evidence

- veřejná homepage, public shell navigace, pravdivé obsahové stavy, partnerský
  adapter a route-specific SEO jsou v `main`;
- server-only orchestrace používá anonymní public Supabase klient, paralelní
  omezené dotazy, 300s cache a nemění auditní klient, databázi, RLS ani seed;
- lokálně prošly cílený formát a celorepozitářový formát s Windows EOL postupem,
  lint, typecheck, 46 testů, build, 16 browserových E2E scénářů, dependency audit,
  staged secret scan, public bundle scan a screenshot review čtyř viewportů;
- build s anonymním public kontraktem potvrdil `/` jako statickou route s
  revalidací 5 minut; pozdější review zjistilo, že původní runtime-only fallback
  pro chybějící build-time `NEXT_PUBLIC_*` nebyl platný a opravu převzalo T018;
- lokální skutečný Supabase/RLS běh není kvůli chybějícímu Docker/Podman runtime
  ověřený;
- Pull Request #10 byl sloučen merge commitem
  `9e593064dfc254cd900e5ae049a21a4fe3a44c86`;
- finální PR head `583f485` ověřilo CI `33934821941`: **PASS**, včetně čistého
  Supabase, anonymních public dotazů, buildu, pgTAP/RLS a E2E;
- post-merge CI `33935192984`: **PASS** pro přesný merge commit;
- T017 je `DONE`; merge, finální PR CI a post-merge CI jsou doložené.
- Post-merge review kontrola eviduje nepoužitý cover článku, souběžný preload
  header loga a hero obrázku a neplatný předpoklad runtime obnovy build-time
  `NEXT_PUBLIC_*` hodnot; všechny tři follow-upy následně opravil T018.
