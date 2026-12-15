# SPARTA SOSNOVÁ — AKTUÁLNÍ STAV

**FD-04 / G-01, 15. 12. 2026: LOGICAL RESTORE OWNER ACCEPTED / FULL ACCEPTANCE PENDING.** Jeden aktuální read-only produkční checkpoint byl obnoven z ověřeného Restic snapshotu do izolovaného cíle. Data 73/73 tabulek včetně původních Auth vazeb odpovídají, cílený aplikační a Auth smoke prošel. Storage má dva buckety a nula objektů, bajtová obnova je N/A pro tento checkpoint. Jednorázové RPO okno 69,69 s a RTO 794,97 s splnily cíle 24 h a 8 h. Platformní rozdíly, konfigurace Auth mimo DB a produkční ledger 12/21 zůstávají omezeními. Gemini posoudilo sanitizovaný souhrn. Vlastník přijal logickou obnovu v doloženém rozsahu. Dopady ACL, GraphQL a Vault jsou vyhodnoceny v reportu, úplná akceptace a integrace čekají na rozhodnutí. Podrobnosti jsou v [reportu FD-04](docs/FD04_G01_RECOVERY_20261215.md). Produkce zůstává PRE-PRODUCTION / RELEASE BLOCKED.

**G-02 / G-09, 15. 12. 2026: VERIFIED / OWNER ACCEPTED pro hosted Preview.** Chráněný Preview na source `f7ca88a298abd60cf04a5655ba7f198a257f8a64` má ledger 21/21, privátní `club-public`, 0 Storage policies a 0/18 admin RPC s EXECUTE pro `service_role`. Skutečné syntetické relace ověřily přihlášení, refresh, logout, zamítnutí přímého Storage s platným JWT a autorizační hranice. Stejné URL loga vrátilo 200 a po deaktivaci partnera, tieru či odmítnutí práv 404 s no-store. Oba schválené testovací objekty byly odstraněny, archivovaná metadata zůstávají. Vlastník potvrdil runtime atributy Auth cookie HttpOnly=true, Secure=true a SameSite=Lax v Edge DevTools. Ruční CDN purge zůstává BLOCKED / PLAN LIMITATION. Bezpečnostní rizika a samostatné release podmínky jsou v [hosted validaci](docs/G02_G09_HOSTED_VALIDATION.md). Produkce zůstává PRE-PRODUCTION / RELEASE BLOCKED.

Schválený source `f7ca88a298abd60cf04a5655ba7f198a257f8a64` na `codex/hosted-security-media` běží v [chráněném Preview](https://sparta-sosnova-ohts1mxy4-vaclav2.vercel.app), deployment `dpl_AuBtZpp3M2thtpZrpEW4YvSWLqBL`, SSO all / target=null / live=false. Hodnota serverového klíče nebyla načtena. FD-01 zůstává VERIFIED / OWNER ACCEPTED.

## Předchozí stav FD-01 — historický záznam

**Stav projektu k 13. 12. 2026: PRE-PRODUCTION / RELEASE BLOCKED.**
**Poslední aktualizace:** FD-01 — squash integrace, post-merge CI a konsolidace PR, 13. 12. 2026. Autoritativní projektový stav je v tomto dokumentu, zbývající práce a rozhodnutí v [docs/TICKETS.md](docs/TICKETS.md) a pořadí realizace v §24 [IMPLEMENTATION_PLAN.md](IMPLEMENTATION_PLAN.md).

## Aktuální pokračování FD-01 — integrovaný main (13. 12. 2026)

- PR #98 je **MERGED** squash metodou: schválený source `c230431e852b8961e5b54287b2214099a082ea1f`, předmerge base `a0a0025288ad73aa93ba3a2a462699724df8ff38`, nový vývojový základ `main` `ad6ea2916709349403e52e1e364d651f542b5154`. Source, testovaný předmerge ref `7ae2839bfdf4f9da9a6e6ebdb255baba444a72b9` a squash main mají shodný Git tree `f6103e4f885084fac6a293a36738aac2d7674e40`.
- Automatické push CI [#502](https://github.com/VTCREATIVEstudio/SPARTA-Sosnov-/actions/runs/49062780191) je **PASS**; source i skutečně checkoutovaný/testovaný SHA je `ad6ea2916709349403e52e1e364d651f542b5154`. Prošlo lint/typecheck/unit, secret scan, oba buildy, replay 12→14→21, DB/RLS, Storage, Auth/session, responzivní/accessibility a E2E ověření v izolovaném GitHub runneru. PR-only T035 výkonové kroky byly na push SKIPPED; jejich PASS zůstává v CI [#501](https://github.com/VTCREATIVEstudio/SPARTA-Sosnov-/actions/runs/49052585416) pro totožný tree.
- Syntetická recovery [#174](https://github.com/VTCREATIVEstudio/SPARTA-Sosnov-/actions/runs/49052585470) zůstává **PASS na source c230431…** a díky shodě stromů se znovu nespouštěla. Není vykazována jako nový recovery běh na squash SHA. Předmerge Supabase Preview byl SKIPPED; hosted Preview, migrace #19–#21, CDN purge, známé produkční Storage URL a aktuální produkční recovery se touto integrací neověřily.
- Cílená kontrola nového CI #502 logu (190 315 znaků) našla 0 raw privileged klíčů, 0 legacy JWT, 0 DB URL s heslem a 0 raw označených credential hodnot. Jeden secret-key redaction marker a 26 GitHub maskovaných credential hodnot potvrzují účinnost logové ochrany při úspěšném startu. Starší incident v CI #500 zůstává historickou evidencí; log nebyl měněn ani odstraněn. Čtyři dřívější cílené unit testy redakce zůstávají platné; skutečný neúspěšný startup nebyl záměrně vyvolán.
- PR #51, #52, #59, #63 a #97 jsou **CLOSED bez merge** s konkrétními důvody a odkazy na PR #98 / CI #502. Všech šest zdrojových vzdálených větví zůstalo na původních SHA. PR #52 má nadále částečný/odložený scope; uzavření PR samo neuzavírá recovery požadavky. Historické již uzavřené PR se neotevíraly.
- GitHub Actions/Packages mají read-only ověřený účetní limit $0 a Usage blocked. Použit byl standardní ubuntu-24.04 runner; aktuální repo snapshot je 67 artefaktů / 415 656 023 B, agregovaná účetní storage není doložená. Vercel má main i integrační větev deployment-disabled; po CI nebyl nalezen žádný deployment pro nový main SHA. Vlastník potvrdil vypnutý Supabase Deploy to production a znovu ověřený přístup k prod/Preview; aktuální connector gateway vrací Unknown tool, proto je toto nastavení **OWNER CONFIRMED**, ne nově nezávisle ověřené. Agent nezahájil hosted migraci, deployment, obnovu ani mazání.
- GitHub squash commit používá veřejnou profilovou autorskou identitu účtu; e-mail odpovídá veřejnému profilu a do evidence se nekopíruje. GitHub committer používá noreply a podpis je ověřený. Sanitizovaná zdrojová historie ani historie main se dále nepřepisovaly.
- Checkpoint `d6f372a0a44e8bab152138269597734b278d3251` i původní integrační worktree zůstávají zachovány. Tento dokumentační closeout vzniká v nové izolované `codex/fd01-merge-closeout-20261213` větvi přímo z integrovaného main; převzal pouze dokumentační rozdíl d6f372a a skutečné výsledky integrace. Obsahuje navíc explicitní vypnutí Vercel deploymentu této dokumentační větve. Je zatím **LOCAL / AWAITING EXACT-SHA PUSH AND MERGE APPROVAL**, nikoli publikovaný dokumentační PR.
- Aplikační integrace FD-01 a post-merge CI jsou hotové; dokumentační uzavření čeká na samostatné schválení kandidáta. Další implementační větve se zakládají z aktuálního origin/main. Produkce zůstává **PRE-PRODUCTION / RELEASE BLOCKED**; FD-03 UNKNOWN / DEFERRED, FD-07 závěrečná fáze a F5 po MVP.

## FD-01 final source consolidation — historický před-PR snapshot (13. 12. 2026)

- Lokální candidate base byl při zahájení přepisu 13. 12. ověřen na origin/main SHA a0a0025288ad73aa93ba3a2a462699724df8ff38; před veřejným pushem se live main znovu ověří. Dne 12. 12. proběhl kompletní read-only lokální inventář 104 branch refs, 64 worktrees (59 připojených k větvi a 5 detached), 9 dirty worktrees / 80 status položek a 55 čistých worktrees. Jde o časový snímek; zachování všech původních refs/worktrees a změn pokračuje. Obsahové rozhodnutí se neopírá pouze o commit ancestry, protože PR se squash-mergeují.
- PR #96 je sloučen do main na SHA a0a0025288ad73aa93ba3a2a462699724df8ff38. Živý GitHub API stav je CLOSED / MERGED. Exact-main run verify #48483871122 je PASS; Supabase Preview je SKIPPED a není PASS. Merge sám neznamená produkční release.
- MASTER 02 a MASTER 03 jsou DONE; MASTER 04 zůstává IN PROGRESS. F4 veřejné implementace T017–T028 jsou v main; T029 Final Quality Gate zůstává BLOCKED do uzavření zbývajících release bran.
- PR #97: last-known source head `a7cc2d88063ae1c5a055c6954ec4a2d60f4d2b89`; exact-head verify #48599017412 a syntetická PostgreSQL/Auth/Storage recovery #48599017510 jsou historické PASS pro tento SHA, nikoli pro nynějšího kandidáta. Vlastník schválil aplikační rozdíl a kontrakt SSR cookies i odvolání partnerských médií. Kód PR #97 je integrován do lokální větve `codex/final-source-consolidation-20261212`; zastaralé PR dokumenty převzaty nejsou.
- Aplikační kandidát zachovává dokumentační checkpoint `c5bedb87654f148c10ed24cb11419eb2c716c8ed`, přidává PR #97 migrace #19/#20 a lokální migraci #21 pro privátní bucket/proxy-only Storage. Veřejný media endpoint čte jen sloupce povolené anon grantem; RLS filtruje aktuální aktivní a schválená média před serverovým stažením. Cílené review odhalilo a opravilo projekci `rights_status`, kterou anon grant nepovoluje; práva dál vynucuje RLS. Odpovědi používají `no-store` a image komponenty obcházejí Next image optimizer. Migrace, CDN purge, Preview ani hosted smoke nebyly provedeny. SQL replay je NOT TESTED: samostatný cíl v `%TEMP%` s novým project ID, porty 59120–59129, vypnutým seedem a interní Docker sítí se nepodařilo spustit. CLI v2.118.0 při chybném pořadí `--workdir` nejprve rozpoznalo původní projekt; ověření Docker uptime potvrdilo, že žádná běžící původní služba nebyla zastavena. Při následném správně cíleném pokusu selhalo spuštění DB a CLI automaticky odstranilo pouze nově vytvořený unikátní dočasný volume `supabase_db_sparta-sosnova-fd01-verify-20261212`; jde o zaznamenanou provozní odchylku od pravidla bez mazání. Žádný původní volume nebyl zasažen. Další Supabase CLI pokus se neprovádí. Playwright runtime zůstává NOT TESTED.
- Auth zachovává Supabase SSR, server action přihlášení/odhlášení a proxy refresh. Serverové cookie nastavení předepisuje HttpOnly, SameSite=Lax a Secure v produkci; `HttpOnly=false` je pouze explicitní volba browser helperu bez aktuálního aplikačního call site. Runtime cookie/logout aserce je v E2E, které zde nebylo spuštěno. React escapuje běžný obsah a JSON-LD serializer escapuje `<`; plošná CSP není zavedena a zůstává defense-in-depth rizikem.
- Lokální ověření kandidáta: po změně test-target guardu `npm run typecheck`, `npm run lint`, `npm run format:check`, `npm test` a `npm run security:secrets` PASS (66 test files passed, 1 skipped; 474 tests passed, 6 skipped); nový cílený test guardu prošel 12/12. `git diff --check` PASS. `npm run build` PASS na aplikačním checkpointu `1be860cd1e5d0c46a53860cb0e7a16ee2b850073` po použití syntetické localhost konfigurace; při statickém prerenderu byly očekávané data-access chyby, protože izolovaný Supabase cíl nebyl k dispozici. `npm run security:dependencies` našel 0 zranitelností v předchozí validaci stejného aplikačního checkpointu; závislosti se nezměnily. Playwright, SQL replay a hosted exact-SHA CI/Preview NOT TESTED. Hosted migrace vyžadují pozdější schválenou bránu.
- PR #59 carousel se nepřenáší; homepage zůstává u jediného statického hero. Rozhodovací matice, lokální důkazy a zbývající release brány jsou v jediném živém registru docs/TICKETS.md. Žádný merge/push/deployment/hosted zápis nebyl proveden.
- FD-01: candidate intake/review je dokončen v doloženém rozsahu. FD-03 zůstává UNKNOWN / DEFERRED. FD-04 je samostatná produkční recovery brána. T031-RB10 M3–M6 z 30. 11. prokazuje archiv DB, omezenou izolovanou obnovu a druhou šifrovanou kopii; `--no-owner --no-acl` a nulové Storage objekty omezují jeho platnost. T035 `ba629c4` a G-01/PL-04 jsou scoped podklady, nikoli aktuální plná recovery ani alias FD-04. FD-07 zůstává poslední fází. FD a F4 jsou oddělené řady.
- Continuity Guard: PR #96/ADMIN FINAL a Goal 01 jsou DONE v jejich přijatém rozsahu. Aplikační část PR #97 je přijata a lokálně integrována; nový kandidát má vlastní unit/static/build důkazy, ale nemá nový hosted exact-SHA CI, Preview ani DB replay. G-02/G-09 a produkční/release brány zůstávají částečné do hosted validace a schváleného rollout.
- F4/T029: pro MVP B není potřeba znovu implementovat veřejné routy ani celý FAČR archiv. Vlastník potvrdil statický hero bez carouselu; přesný originální asset, práva, crop a alt text stále čekají na obsahový vstup. Unikátní scroll aserce přenesena do kandidáta, Playwright běh čeká na přesný RC.
- Korekce T035: PR #72 je MERGED jako `83fcf48f32674a1d1666bf84c328164cd132515e`; #70/#71 jsou CLOSED bez samostatného merge. Datované historické pasáže mohou zachovat tehdejší stav OPEN/DRAFT, ale nejde o aktuální backlog. Překryv obsahu se klasifikuje porovnáním cest/blobů, nikoli samotnou Git ancestry.
- LC-01/LC-02: uzavřené pouze v rozsahu backup/Drive evidence a reprezentativního `.git/HEAD` restore; neprovádět znovu platný Restic check nebo cloud restore. LC-02 zůstává VERIFIED / OWNER ACCEPTED. Přijatá výjimka se týká odmítnutého nastavení timestampu archivovaného adresáře s uživatelskými profily; obsah 34 B `.git/HEAD` se SHA `CA8A6460EF34EF1EAD9A391EE22C15E763CA9C28846299E5F14B15602E5534B4` odpovídá zdroji, úplný restore tím prokázán není. Hlavní LC-01/02 reporty, inventory, manifest, sanitizovaná diagnostika a kopie restore test logu se shodují; `LC02_PROGRESS.log` je výjimka (D: 3 497 B, E: 3 401 B, samostatné hashe v manifestu). Známý plaintext vzorek na nešifrovaném C: zůstává zachován pod omezeným ACL; pouze návrh následného postupu je v [docs/LC02_CLEANUP_PROPOSAL.md](docs/LC02_CLEANUP_PROPOSAL.md), bez souhlasu se nic nemaže.
- SPARTA_MASTER_RECONCILIATION_FINAL.zip je zachován v původním stavu; jeho SHA-256 FF0BEAEDAC7F8E26EE979F2FA7EB5B5327849ED78BDF9AB4ECBCCE270A7C863D a ZIP struktura jsou ověřené. D/E Restic a Drive evidence je vymezena v registru; tento projektový dokument ani ZIP nepředstavují produkční DB/Auth/Storage recovery.
- MASTER_ISSUE_REGISTER.md a MASTER_FINAL_ROADMAP.md jsou členové neměnného auditního ZIP, nikoli další živé repo dokumenty. Aby nevznikly paralelní registry, aktuální registr je docs/TICKETS.md a živý plán je IMPLEMENTATION_PLAN.md §24. ZIP zůstává auditním zdrojem.
- **FD-01 — sanitizovaný integrační kandidát:** na existující větvi byly lokálně přepsány čtyři původní nepublikované commity a poté přidány čtyři navazující commity; poslední zaznamenává výsledky závěrečné publikační kontroly. Noreply identita autora a committera odpovídá ověřenému účtu GitHub. Ze čtyř původních historických stromů bylo odstraněno 45 absolutních místních cest ve 12 dokumentech a dva owner-only odkazy na Drive; post-commit publikační scan všech nových commitů a změněných blobů potvrdil 0 skutečných absolutních místních cest, 0 Drive URL/ID, 0 secret-pattern shod, 0 binárních/log artefaktů, 0 neshod identity a pouze syntetické e-mailové placeholdery; jediná historická regex shoda byla ručně triážována jako nepathová zkratka disků a následná dokumentace ji opravila. Proti původnímu rollback checkpointu se kód změnil pouze v endpointu veřejných médií a jeho regresním kontraktu: endpoint již nevyžaduje sloupec, který anon role nemá povolený; schválení práv dále vynucuje RLS. Cílený test veřejného média, typecheck, lint, formát a diff-check jsou PASS. Rollback ref i snapshot pracovního diffu zůstávají lokální a nejsou součástí push refspecu. Kandidát čeká na schválení vlastníkem pro přesný nový SHA; nebyl pushnut ani vytvořen Draft PR a exact-SHA CI/recovery dosud neběželo.
- Publikační příprava: GitHub repo je PUBLIC. Bezpečnostní scan publikovatelného rozsahu od `origin/main` a aktuální pracovní kopie nenašel prověřované klíče/tokeny; `npm run security:secrets` prošel. Při předchozím lokálním `supabase status` byly neúmyslně zobrazeny hodnoty lokálního vývojového stacku s loopback API/DB adresami; incident je klasifikován jako lokální vývojové credentials zobrazené v tool outputu, nikoli jako hosted credential. V candidate souborech a CI workflow nebyla zjištěna jejich kopie ani použití mimo lokální stack. Rotace hosted credentials není indikována; pokud by vlastník zjistil nezávislé zkopírování těchto hodnot do jiného prostředí, rotovat pouze tam.
- V `vercel.json` je pro stávající integrační branch explicitně vypnut automatický deployment. Vercel projekt má SSO ochranu všech deploymentů; tato ochrana nebrání nákladům za build, proto se candidate Preview nevytváří. Supabase GitHub integration setting není dostupný v read-only konektoru; aktuální organizace je Free a nemá preview branches. GitHub Actions používá syntetické fixture a hosted runner; recovery kontejnery jsou oddělené projekty/sítě a porty omezené na loopback, avšak runner/Docker egress není úplně zakázán. Žádné produkční credentials nejsou nakonfigurovány v testovacích workflow. Exact-SHA CI/recovery a hosted Preview čekají na push/PR a následné ověření; produkce zůstává PRE-PRODUCTION / RELEASE BLOCKED.

## Historický ADMIN FINAL closeout — snapshot před merge PR #96 (10. 12. 2026)

**Vlastní hosted akceptační brány PASS; release closeout pokračuje.** Aplikační revize `bd1ac60a70720a372be12d2209894825b1b2c2c0` odpovídá kódu na ověřeném kandidátu `3e4b47d2553e91ceb4d70b3f393eb2d6b6214fd2`; jeho rozdíly oproti aplikaci jsou dokumentační. CI [48473619579](https://github.com/VTCREATIVEstudio/SPARTA-Sosnov-/actions/runs/48473619579) a syntetická recovery [48473619598](https://github.com/VTCREATIVEstudio/SPARTA-Sosnov-/actions/runs/48473619598) jsou SUCCESS přesně pro `3e4b47d`. PR #96 je OPEN/DRAFT na `codex/admin-final`, base `main` `4afe573bbbcac0817100da89483ba44294ef1ffb`; před tímto sjednocením dokumentů ověřený branch SHA je `3e4b47d`. Následující dokumentační SHA vyžaduje vlastní exact-head CI a Preview.

Izolovaný checkpoint, RESTORE_SMOKE a migrace 18/18 zůstávají doložené;
nebyly opakovány. Chráněný Preview
[`dpl_5kP7LG6qXion3dat6Ft43CgqDCSZ`](https://sparta-sosnova-15c08hr2o-vaclav2.vercel.app)
je READY na přesném kandidátu `3e4b47d2553e91ceb4d70b3f393eb2d6b6214fd2`,
`target=null`, `live=false`, SSO `enabled=true/all`. Nový docs-only closeout
SHA vyžaduje vlastní protected Preview.
Syntetický účet `admin-final-bootstrap@example.invalid` má jedinou roli
`super_admin`, profil je aktivní, účet bez banu, má 14 capabilities; databáze
potvrzuje právě jednoho aktivního Super Admina.

Hosted role-deny je PASS: přihlášený syntetický `sports_admin` dostal při
přímém přístupu na `/admin/users` a `/admin/homepage` `forbidden`; bez zápisu.
Dříve doložený partner CRUD→DB→public web, část správy účtů a desktop/mobile
média zůstávají platné. Nové homepage E2E přes UI zveřejnilo syntetickou verzi,
ověřilo ji na veřejném webu, obnovilo schválený obsah jako novou verzi a znovu
jej zveřejnilo. Veřejný testovací marker zmizel; DB má jednu publikovanou
schválenou verzi a dvě archivované předchozí verze. Read-only SQL ověřilo
navazující auditní události pod skutečným Super Admin aktérem.

Hosted atomický rollback je PASS. V izolovaném projektu `hnfzqzcqydrdgcsobbxd`
dočasný trigger na `public.audit_log` (volající funkci ve schématu `private`)
při jediném UI pokusu o změnu `public_note` na syntetickém zápase vynucoval
chybu při odpovídajícím auditním INSERTu.
Aplikace ohlásila neúspěšné uložení; read-only následné porovnání potvrdilo
beze změny původní zápas i jeho auditní řádky, ledger 18/18 a fingerprint.
Dočasný trigger/funkce byly odstraněny; auditní a zápasový trigger zůstaly
povolené, aktivních Super Adminů zůstal jeden. Vercel runtime logy neobsahují
záznam testu, takže přesný text serverové výjimky není samostatně doložen;
další mutační pokus se neprováděl. Podrobnosti jsou v
[closeout důkazech](docs/ADMIN_FINAL_CLOSEOUT_2026-12-10.md).

Zbývá ověřit nový dokumentační SHA v exact-head CI a chráněném Preview,
označit PR #96 Ready, provést schválený squash merge, post-merge CI a finální
chráněné Preview. MASTER 05 se nezahajuje.

Nezávislá read-only aplikační/RPC review nenašla P0/P1 v rozsahu ADMIN FINAL;
P2 jsou uvedené v closeoutu. Owner/ACL a úplná obnova Storage bajtů MASTER 04
zůstávají **OPEN PRE-RELEASE GATE** před MASTER 05; GitHub tarifní limit
ochrany větví je **ACCEPTED LIMITATION**, nikoli PASS. Produkce, firewall,
hesla, existující zálohy, původní checkout a MASTER 05 zůstaly nedotčené.

## Historický stav do 9. 12. 2026 (nahrazen aktuálním closeoutem výše)

PR #96 (`codex/admin-final`) je OPEN/DRAFT nad `main`
`4afe573bbbcac0817100da89483ba44294ef1ffb`. Ověřený kandidát je
`bafe1cea53980f800e667838b74d8f71b5aac84e`; exact-head CI
[#47742240984](https://github.com/VTCREATIVEstudio/SPARTA-Sosnov-/actions/runs/47742240984)
a syntetická PostgreSQL/Auth/Storage recovery
[#47742241013](https://github.com/VTCREATIVEstudio/SPARTA-Sosnov-/actions/runs/47742241013)
jsou SUCCESS právě pro tento SHA. Supabase Preview check je SKIPPED, nikoli
PASS. Stav aktuální hlavy je v [PR checks](https://github.com/VTCREATIVEstudio/SPARTA-Sosnov-/pull/96/checks).

Chráněný Git-source Vercel Preview
[`dpl_6eDhPJGPwTjUjQLps26NoEGeU8Ga`](https://sparta-sosnova-46h5i148r-vaclav2.vercel.app)
je READY na přesném SHA `bafe1cea53980f800e667838b74d8f71b5aac84e`, branch
`codex/admin-final`; Vercel projekt zůstává `live=false` a SSO je zapnuto pro
všechny deploymenty. Preview-only `SUPABASE_SECRET_KEY` je nastaven bez čtení
hodnoty. Read-only chráněný smoke: `/`, `/hraci` a `/admin/login` 200;
anonymní `/admin/matches` 307 na login. Hosted přihlášení ani napojené CRUD
workflow tím ověřeny nejsou. Screenshot/a11y artefakty na přesné hlavě jsou
[#16026828688](https://github.com/VTCREATIVEstudio/SPARTA-Sosnov-/actions/runs/47742240984/artifacts/16026828688)
a [#16027110875](https://github.com/VTCREATIVEstudio/SPARTA-Sosnov-/actions/runs/47742240984/artifacts/16027110875).

Dva nezávislé interní read-only zdrojové review na přesné hlavě PASS; nenašly
statický blokující nález v rozsahu ADMIN FINAL. GitHub reviews API však vrací
prázdný seznam, takže nejde o externí PR approval ani o runtime ověření.

Kompletní lokální syntetický native capture→restore E2E na VeraCrypt P:
prošel 7. 12. (SYNTHETIC_CAPTURE_E2E_PASS). Report
[local path withheld: synthetic-native-capture-report.json]
SHA-256 92fa076a9ba33c04f49fd7a720ccd5f45bff4a960bb6da8aab04ab9233bb6d89;
manifest 8affa54067abb596ab8d17e91ab44287ee4d076b8408c414f0cb9345bf9f3516,
dump 35b48a1636441613396937fc0706785f8e81739558b34489da766e7c8fd15b15,
restore sidecar 67ca3fa3c4740b83808f83f492663c50acd4257350b5321543f45233a7d0ab90.
Použil pouze lokální PostgreSQL 17.12 se syntetickými řádky, loopback/TLS
verify-full, nativní pg_dump custom a role-only pg_dumpall. Obnova ověřila
ledger 17/17, RLS/policy fixture, dump integrity, skutečné Docker mount režimy
(/checkpoint RO, PGDATA/config RW), Binds=[], dva tmpfs, network none,
žádné porty a read-only rootfs. Zdroj, restore scratch, testovací klíč i
kontejner byly uklizeny. Host OS egress nebyl omezen ani takto deklarován;
produkční root-key/Vault decrypt nebyl testován.

V2 checkpoint wrapper byl po auditu opraven: aktuální capture hash guard,
povinná kontrola pinned native reportu/sidecaru/dumpu/manifestu a hashů
capture/restore/harness/ledger/mount modulu před credential promptem, přísná
kontrola mount boolean typů, image/context pin a allowlist prostředí restore
potomka. Čerstvá offline orchestrace
[local path withheld: synthetic-wrapper-v2-report.json]
je SYNTHETIC_WRAPPER_V2_PASS, SHA-256
fcc28bfbffa9a1743a9816c7e02610d386d495e2d4f4703887fe26fd4be86718;
capture/API/restore simulace 5/3/3, tajemství/redakce, retry, cleanup i
stale-report odmítnutí PASS; síť/DB/Docker volání 0. Aktuální v2 wrapper SHA
0d747e7d92d32c93d76e49ed41d04f3776648bce69fc0b6cc2242409d856baca;
offline test 607934293eb9290b9052c76a02a82143f4546691f00518c71607dd55e0953886.

Skutečný checkpoint izolovaného projektu hnfzqzcqydrdgcsobbxd stále
neexistuje: žádný finální database-checkpoint-*, skutečný dump, manifest,
hash ani RESTORE_SMOKE=PASS. Dvě starší staging složky zůstávají nedotčeny.
Příčina vlastníkova předchozího bind-mode selhání zůstává UNKNOWN, protože
jeho docker inspect nebyl zachován; úspěšný syntetický sidecar ale nyní
dokládá správné režimy. Migration #18 nebyla aplikována. Reset hesla ani
firewall se nemění; Vercel SSO zůstává zapnuté.
Read-only Supabase MCP kontrola dříve zjistila 0 aktivních Super Admin účtů a
1 aktivní syntetický účet bez této role. Bez bezpečné Auth přípravy nelze
provést hosted přihlášení/role-deny. Hosted CRUD→DB→web, audit rollback,
Storage/media, homepage a správa účtů zůstávají OPEN; bez checkpointu se
neprovádějí hosted mutace. Exact-head CI a interní zdrojové review jsou PASS;
hosted akceptace, merge, post-merge CI a finální Preview na výsledném SHA
zůstávají OPEN. GitHub review nebylo odesláno.

Owner/ACL a Storage-bajtová obnova MASTER 04 zůstává samostatná
**OPEN PRE-RELEASE GATE** před MASTER 05 a neblokuje merge ADMIN FINAL po PASS
vlastních bran. GitHub tarifní omezení branch protection je
**ACCEPTED LIMITATION**, nikoli PASS. Produkce, původní checkout a existující
zálohy nebyly změněny; MASTER 05 se nezahajuje.

### Historická evidence do 6. 12. 2026

**Nejnovější ověřený implementační kandidát (6. 12. 2026, 18:46 UTC):** PR #96 HEAD `2c14f81443c983be61dd72f57a00f7467fa780af`, draft/open; exact-head CI [47683722149](https://github.com/VTCREATIVEstudio/SPARTA-Sosnov-/actions/runs/47683722149) a synthetic recovery [47683722104](https://github.com/VTCREATIVEstudio/SPARTA-Sosnov-/actions/runs/47683722104) SUCCESS. Chráněný Git-source Preview [dpl_6cXLYCBHXsUiU9iNrxpWECaZKiLw](https://sparta-sosnova-beeotrvlv-vaclav2.vercel.app) je READY na stejném SHA, `target=null`, branch `codex/admin-final`; projekt `live=false`, SSO `enabled=true/all`. Read-only smoke: `/` 200, `/hraci` 200 se 12 profily, `/admin/login` 200, anonymní `/admin/matches` 307 → `/admin/login`. Přesný screenshotový artefakt [16002861492](https://github.com/VTCREATIVEstudio/SPARTA-Sosnov-/actions/runs/47683722149/artifacts/16002861492) obsahuje 31 PNG; responsive/a11y artefakt [16001954315](https://github.com/VTCREATIVEstudio/SPARTA-Sosnov-/actions/runs/47683722149/artifacts/16001954315) hlásí 0 issue a 0 page errors na šířkách 320/390/768/1024/1440 px. Vercel Git requests bez override byly zrušeny kvůli Ignored Build Step; exact Git deployment použil pouze per-deployment `commandForIgnoringBuildStep=exit 1`, projektové nastavení ani SSO se nezměnilo. Vedlejší CLI Preview bez Git SHA metadata se do exact-SHA akceptace nepočítá. Následující poznámky o 7dad495 a 5ed3541 jsou historické.

PR #96 vychází z main SHA `4afe573bbbcac0817100da89483ba44294ef1ffb`. Předchozí řádky o implementačním SHA `7dad495` a timeoutu screenshotu na `5ed3541` jsou historické; timeout je opraven zvýšením limitu seznamového testu na 120 s. Jeho nový exact-head CI a synthetic recovery na kandidátu 2c14f81 jsou PASS. GitHub private/free branch protection zůstává ACCEPTED LIMITATION, ne PASS.

Historický chráněný Preview na SHA `5ed3541` je nahrazen ověřeným exact-HEAD Preview `dpl_6cXLYCBHXsUiU9iNrxpWECaZKiLw` pro SHA `2c14f81443c983be61dd72f57a00f7467fa780af`. Projekt zůstává `live=false`, SSO `enabled=true/all`; vlastník potvrdil Preview-only `SUPABASE_SECRET_KEY` pro `codex/admin-final`, hodnotu jsme nenačetli. Read-only smoke na aktuálním Preview: `/` 200, `/hraci` 200 s 12 profily načtenými přes izolovaný Supabase projekt, `/admin/login` 200 a anonymní `/admin/matches` 307 na login.

Vizuální QA porovnalo 15 schválených předloh s UI kandidáta; v CI 2c14f81 je responsive/a11y audit bez issues/pageErrors na 320/390/768/1024/1440 px a nový seznamový artefakt obsahuje 31 PNG pro seznamy, editory a mobilní/desktopové stavy. Prohlédnuté snímky odpovídají černozlaté navigaci, světlé ploše, českému UI a označeným syntetickým stavům. Kompletní syntetické CRUD/mobile toky jsou rozdělené mezi šířky 320 a 390 px; testy navíc kontrolují seznamy/editory na 5 šířkách. Ne každý jednotlivý modul opakuje celý tok v obou mobilních šířkách. Žádný relevantní vizuální nedostatek nebyl identifikován; reference data se neimportují.

Checkpoint izolovaného projektu `hnfzqzcqydrdgcsobbxd` zůstává **BLOCKED**: v `[local path withheld: ADMIN-FINAL-DB-CHECKPOINT-20261205-204417-3a131484]` jsou dva `checkpoint-staging-*` bez `database.dump` a `manifest.json`; finální `database-checkpoint-*`, SHA-256 ani `RESTORE_SMOKE=PASS` nejsou doložené. Po resetu hesla vlastníkem se autorizovaný helper připojil a zastavil na porovnání názvů migrací; žádný dump nebyl publikován. Read-only SQL SELECT potvrdil 17 řádků, kde `name` má přesný tvar `<version>_<suffix>` a shoduje se s lokálním názvem souboru bez `.sql`. Opravený offline comparer má regression PASS pro tento zachycený ledger, LF/CRLF a odmítání chybných řádků. Po opravě nový helper pokus ještě neproběhl; heslo jsme neobdrželi. Baseline 17/17 a RLS 34/34 jsou historicky doloženy; migration #18, ledger 18/18, schema/grants po ní ani hosted mutace nejsou ověřeny. Migration #18 nebyla aplikována.

Po kandidátu 2c14f81 zůstávají OPEN vlastní brány pro checkpoint → migration #18 → schema/RLS/grants/advisors; hosted Preview login/role-deny a workflowy napojené na skutečnou DB; a ruční diff/security review. Exact-head CI a synthetic recovery jsou na 2c PASS; mobilní CRUD E2E pokrývá všechny hlavní moduly souhrnně na 320/390 px, bez opakování každého modulu na obou šířkách. Přesný populated Preview dosud ověřil pouze read-only routy; autentizovaný hosted průtok administrace → DB → web/audit/media/homepage nebyl proveden. Jediný bezpečný další krok pro Preview bez DB mutace: vlastník zadá údaje již potvrzeného syntetického účtu lokálně do chráněného Preview a provede read-only dashboard/role-deny kontrolu se screenshotem; při nepotvrzené identitě se login nepokouší. Úplná owner/ACL a Storage-bajtová obnova MASTER 04 zůstává samostatná **OPEN PRE-RELEASE GATE** před MASTER 05 a neblokuje merge ADMIN FINAL po PASS jeho vlastních bran. Produkce, původní checkout a existující zálohy nebyly změněny; MASTER 05 se nezahajuje.
## MASTER 04 — vizuální QA a předprodukční připravenost (5. 12. 2026)

### Ověřený closeout checkpoint po PR #94 (5. 12. 2026)

PR #94 je squash-merged; jeho main SHA je
`552984ce452cdb0e6ee0d524380bdd9b119b1d22` a změnil pouze dokumentaci.
Exact-head CI #47476523442 a post-merge CI #47477698020 skončily SUCCESS na
odpovídajících SHA. Nedostupnost branch protection/required checks na soukromém
free tarifu je vlastníkem přijata jako **ACCEPTED LIMITATION**, nikoli PASS;
exact-head CI, ruční review a merge gate zůstávají povinné.

Pro tento SHA bylo vytvořeno nové chráněné populated Preview
[`dpl_GfotPCEM6i7YQXbYANb8SRjAJTwN`](https://sparta-sosnova-fu3kzb7jm-vaclav2.vercel.app).
Deployment je READY, `target=null`, bez aliasu a s Vercel Authentication. Vercel
projekt zůstává `live=false`, SSO je zapnuto pro všechny deploymenty, main Git
deployment je vypnutý a Ignored Build Step je exit 0. Preview používá izolovaný
Supabase projekt `hnfzqzcqydrdgcsobbxd`. Veřejná stránka
`/hraci/master04-qa-20261204-e2e` vrací HTTP 200 s titulkem `MASTER04 QA`;
read-only SELECT potvrzuje jeden řádek se slugem. Nasazení použilo pouze
deployment-scoped `NEXT_PUBLIC_SUPABASE_URL` a
`NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` z ověřeného Preview branch scope.
Projektové proměnné, aliasy ani produkční deploymenty se nezměnily; produkční a
service-role klíč nebyl použit.

Syntetický účet `sports_admin` vytvořil hráče `master04-qa-20261204-e2e` přes
administrační formulář na code-equivalentním SHA
`00374aac547f1603d050f8a7847e408475c9406d`; PR #94 obsahoval pouze dokumentační
změny. SQL INSERT nebyl použit. Read-only DB kontrola a veřejná stránka ověřily
tok administrace → Supabase → veřejný web. Změna/obnova členství 97 → 96 → 97
prošla přes UI, DB a web.

Admin save vrátil `saved-audit-warning`: Preview nemá svůj `SUPABASE_SECRET_KEY`,
proto auditní událost není doložena a auditní brána není PASS. Supabase MCP
nenabízí vytvoření ani načtení serverového secret key. Produkční klíč se nesmí
přenést do Preview; případná konfigurace musí použít nový Preview-only secret
nastavený vlastníkem v oficiálním Supabase/Vercel rozhraní.

Migration-owned schéma Preview odpovídá lokálnímu replayu 17 migrací podle
artifactu CI #47446128116; jediný rozdíl v ACL se týká Supabase-managed
`storage.buckets` a `storage.objects`. Před zásahem byly ověřeny izolace projektu,
oprávnění role, PK/RLS/triggery/FK ledgeru, kolize verzí, přesná bijekce názvů a
SHA-256 těla všech 17 záznamů. Ověřená záloha původní ledger evidence zůstala
beze změny na šifrovaném P:; preimage
`[local path withheld: ledger-rekey-preimage-20261205T034159895Z.json]`
má SHA-256 `FDCF1D8B574822DF522C14AF2DB00C883AF536791D73F6590167362891C0B5D4`.

Kvůli nedostupnému CLI endpointu 403 a po uvedených kontrolách proběhl jednorázový
transakční rekey pouze sloupce `version` v ledgeru projektu Preview přes Supabase
MCP `execute_sql`. Všech 17 řádků bylo atomicky přemapováno na verze lokálních
souborů; SQL statements, názvy a provenance zůstaly zachované. Následný MCP
`list_migrations` i read-only obsahové kontroly potvrdily 17/17 správných verzí a
0 změněných SQL bodies. Nebyla aplikována nová migrace ani změněno aplikační
schéma nebo data. Jde o výslovně omezenou jednorázovou výjimku pro izolovaný
Preview; budoucí opravy mají používat podporovaný `supabase migration repair`.

Recovery zůstává `PASS_WITH_SCOPE_LIMITS`; manifest
`[local path withheld: recovery-verification.json]` má SHA-256
`0C7A91574F6DF00E792823F17BF5F51CCA8657FB0C7C07EF596E7ADC670EF49A`. Izolovaný
DB restore/replay, syntetický Auth, RLS a Storage API smoke prošly. Chráněný
Supabase event trigger nedovolil úplný owner/ACL replay a záloha obsahuje 0
Storage objektů; jejich bajtovou obnovu proto nelze z této zálohy prokázat.
Produkce ani MASTER 05 nebyly změněny.

### Historický checkpoint po PR #90

Dokumentační PR [#90](https://github.com/VTCREATIVEstudio/SPARTA-Sosnov-/pull/90)
bylo squash-merged do `main` 4. 12. 2026 jako SHA
`fd29ab205fe2310967c4d0cfe293fb820420e3f9`. Exact-head CI
[#47374583870](https://github.com/VTCREATIVEstudio/SPARTA-Sosnov-/actions/runs/47374583870)
prošlo na HEAD `7847eaa9c63c2de1dc3d479e67300c07121053e5`; post-merge CI
[#47376386680](https://github.com/VTCREATIVEstudio/SPARTA-Sosnov-/actions/runs/47376386680)
skončilo SUCCESS na přesném main SHA. CI dokončilo format, lint, typecheck,
unit/component, dependency a secret kontroly, buildy, migrační replay, DB
lint/advisors, RLS/Storage smoke, veřejné E2E, Preview-origin/indexing smoke a
syntetický PostgREST kontrakt: 54 testů PASS a 6 SKIPPED. Podmíněné T035
performance/anon kroky nebyly relevantní a zůstaly SKIPPED. PR měnilo pouze
CURRENT_STATE.md, docs/MASTER_04_RELEASE_READINESS.md a docs/TICKETS.md;
větev `codex/master-04-final-closeout` zůstala zachována.

Nepodařilo se doložit naplněný chráněný Vercel Preview na přesném kandidátním
SHA: jednorázový chráněný deployment byl READY, ale hráči zobrazili fallback
a 0 profilů; Git-source/API/redeploy pokusy skončily CANCELED kvůli Ignored
Build Step. Naplněný Preview zůstává na starším SHA. Izolovaný Supabase Preview
je ACTIVE_HEALTHY za $0, ale hosted migration versions se liší a CLI endpoint
vrací 403; úplná Auth/Storage/recovery ověření nejsou PASS. GitHub branch
protection/rulesets vrací 403 pro private/free, takže ruční proces není
vynucená ochrana. MASTER 04 zůstává IN PROGRESS; Production ani MASTER 05 se
nemění.

### Historický checkpoint po PR #89

PR [#89](https://github.com/VTCREATIVEstudio/SPARTA-Sosnov-/pull/89) bylo
squash-merged 4. 12. 2026 jako main SHA
`501a21ca5f77ff90e623dcb1ed94447aac2ad551`. Přesný PR HEAD
`08c1c9ec04113a95918977756df40ee9710a528a` má exact-head CI
[#47368255249](https://github.com/VTCREATIVEstudio/SPARTA-Sosnov-/actions/runs/47368255249)
SUCCESS; oba syntetické recovery joby v běhu
[#47368255103](https://github.com/VTCREATIVEstudio/SPARTA-Sosnov-/actions/runs/47368255103)
také PASS. Post-merge CI
[#47370930043](https://github.com/VTCREATIVEstudio/SPARTA-Sosnov-/actions/runs/47370930043)
skončilo SUCCESS na přesném main SHA 501a21c. Diff byl ručně zkontrolován,
`reviewDecision` zůstalo prázdné a squash merge krylo výslovné oprávnění
vlastníka. Větev zůstala zachována.

PR měnilo pouze CURRENT_STATE.md, docs/DEPENDENCY_DECISIONS.md,
docs/MASTER_04_RELEASE_READINESS.md, docs/TICKETS.md a package-lock.json.
Lockfile opravil vývojové cross-spawn na 7.1.2 a ws na 8.23.1 bez změny
package.json nebo produkčních dependencies. Lokálně po čistém npm ci prošly
format:check, lint, typecheck, 436 unit testů, úplný npm audit,
security:dependencies a security:secrets.

Před sloučením PR byl kandidát 08c1c9e ověřen chráněným Vercel Preview
[dpl_69MRAu1YRxAAm3qC3ZLTmwijpZwP](https://sparta-sosnova-jwij9pahx-vaclav2.vercel.app)
vytvořeným přes CLI: stav READY, `target=null`, Vercel Authentication
aktivní, metadata commit SHA odpovídají kandidátu. Chráněné `/`, `/zapasy`,
`/partneri` a `/hraci?page=2` vrátily HTTP 200, ale stránka hráčů zobrazila
„Hráči jsou dočasně nedostupní“ a neměla profily. Tento deployment není důkaz
naplněného Preview. Git-source nasazení z větve, pokus přes Vercel API a
redeploy předchozího Git-connected Preview byly CANCELED kvůli Ignored Build
Step; tyto stavy nejsou PASS. Dřívější naplněný
Preview dpl_C47vc9rT7vP9Vgak1WevVfYqGJPg zůstává na starším SHA d70b3c7
a jeho stránka 2 má 12 profilů. Aplikační kód se od bf6c8dc nezměnil, ale
požadovaný populated Preview na kandidátním SHA zůstává NOT VERIFIED.

Po merge se změnil pouze main commit SHA; Production deployment, aliasy,
databáze, prostředí a zálohy nebyly měněny. Automatické Vercel Git nasazení
z main zůstává vypnuté v `vercel.json`.

MASTER 04 zůstává IN PROGRESS. Izolovaný Supabase Preview
`hnfzqzcqydrdgcsobbxd` je ACTIVE_HEALTHY v organizaci VT CREATIVE studio
Official za $0/měsíc, ale 17/17 hosted migration version hodnot se liší od
lokálních verzí a Supabase CLI vrací 403 na migration endpoint. Úplná
Auth/Storage/RLS recovery není ověřena. GitHub branch protection/rulesets
vrací 403 pro private/free; ruční review a CI nejsou enforcement.
Produkce se nemění a MASTER 05 není zahájen.

### Historický checkpoint po PR #88

Dokumentační PR [#88](https://github.com/VTCREATIVEstudio/SPARTA-Sosnov-/pull/88)
byl squash-merged do main jako d70b3c7eb47c6ea65cfa1687987a9efdac9aa9e1.
Exact-head CI
[#47357803339](https://github.com/VTCREATIVEstudio/SPARTA-Sosnov-/actions/runs/47357803339)
skončilo SUCCESS na eaeada156b0cdd97cc9d40dbc28ca2f4a1366e56; post-merge CI
[#47359489560](https://github.com/VTCREATIVEstudio/SPARTA-Sosnov-/actions/runs/47359489560)
skončilo SUCCESS na přesném main SHA d70b3c7eb47c6ea65cfa1687987a9efdac9aa9e1.
PR změnilo pouze CURRENT_STATE.md, docs/MASTER_04_RELEASE_READINESS.md
a docs/TICKETS.md. Formální reviewDecision bylo prázdné; před merge
proběhl ruční diff review a merge byl kryt výslovným oprávněním vlastníka.
Větev zůstala zachována.

Chráněný Vercel Preview
[dpl_C47vc9rT7vP9Vgak1WevVfYqGJPg](https://sparta-sosnova-5jgezd6p1-vaclav2.vercel.app)
je READY na přesném SHA d70b3c7 přes větev
codex/master-04-final-preview; alias je
[sparta-sosnova-git-codex-master-04-final-preview-vaclav2.vercel.app](https://sparta-sosnova-git-codex-master-04-final-preview-vaclav2.vercel.app).
Deployment má target=null, projekt live=false a SSO
enabled=true/deploymentType=all. Chráněné fetch /, /zapasy, /partneri
a /hraci?page=2 vrátily HTTP 200; stránka 2 má jediný canonical a 12 odkazů
na hráče. Homepage obsahuje schválený hero a syntetická QA data, nikoli fallback
stav. Automatické Git nasazení z main zůstává vypnuté v vercel.json;
produkční aliasy ani deploymenty nebyly změněny.

Post-merge CI prošlo format, lint, typecheck, unit/component testy, dependency
audit, secret scan, buildy, migrační replay, DB lint/advisors, DB/RLS testy,
Storage smoke a veřejné E2E. Podmíněné T035 anon/PostgREST a performance kroky
byly SKIPPED kvůli absenci relevantních změn; šest admin E2E zůstává SKIPPED
bez testovacích přihlašovacích údajů. SKIP se nevykazuje jako PASS.

Izolovaný Supabase Preview hnfzqzcqydrdgcsobbxd zůstává ACTIVE_HEALTHY v
organizaci VT CREATIVE studio Official s free plánem a cenou $0/měsíc.
Environment proměnné Preview jsou omezené na větev
codex/master-04-final-preview; databáze má schválený klubový obsah a dva
syntetické QA zápasy, bez kopie produkčních dat. Všech 34 veřejných tabulek
má RLS a oba Storage buckety mají 0 objektů. Všech 17 migračních názvů
odpovídá souborům, ale všech 17 hosted version hodnot se liší. Supabase CLI
3.5.0 vrací pro migration endpoint DbConfigLoginRoleStatusError 403;
migration repair ani db push nebyly spuštěny. Úplná Auth/Storage/recovery
verifikace zůstává NOT VERIFIED.

GitHub branch protection i rulesets vracejí 403 s požadavkem na GitHub Pro
nebo veřejnou viditelnost. Repo zůstává soukromé; tarif ani viditelnost se
neměnily. Ruční PR, exact-head CI a explicitní owner approval jsou pouze
dokumentovanou kompenzací, nikoli vynucenou ochranou. MASTER 04 zůstává
IN PROGRESS; produkce a MASTER 05 se nemění.

### Historický checkpoint po PR #86

Dokumentační PR [#86](https://github.com/VTCREATIVEstudio/SPARTA-Sosnov-/pull/86)
byl squash-merged do main jako 78fdac9bb432150b856fd8ac12d317630fbacbaf.
Exact-head CI
[#47340465465](https://github.com/VTCREATIVEstudio/SPARTA-Sosnov-/actions/runs/47340465465)
i post-merge CI
[#47342494047](https://github.com/VTCREATIVEstudio/SPARTA-Sosnov-/actions/runs/47342494047)
skončily SUCCESS na přesných SHA.

Protected Vercel Preview
[dpl_DuTe4FWL9X7SmaxLvAeVsH1YA9UD](https://sparta-sosnova-6emj7mlff-vaclav2.vercel.app)
je READY na stejném SHA přes větev codex/master-04-final-preview. Branch alias
je
[sparta-sosnova-git-codex-master-04-final-preview-vaclav2.vercel.app](https://sparta-sosnova-git-codex-master-04-final-preview-vaclav2.vercel.app).
Deployment má target=null, projekt live=false a SSO enabled=true/all. Chráněný
fetch /hraci?page=2 vrátil HTTP 200, jeden canonical a 12 odkazů na hráče.
Automatický Vercel Git check zůstal CANCELED kvůli Ignored Build Step; tento
stav není PASS. Projektové nastavení ani produkční aliasy se neměnily.

Izolovaný Supabase Preview hnfzqzcqydrdgcsobbxd je ACTIVE_HEALTHY. Read-only
dotaz potvrzuje 34/34 veřejných tabulek s RLS, critical issue check je čistý a
Storage buckety club-public/public a club-originals/private mají oba 0 objektů.
Supabase MCP vrací všech 17 lokálních názvů migrací, ale všech 17 hosted version
hodnot se liší od verzí zdrojových souborů. CLI 3.5.0 s explicitním
--remote=hnfzqzcqydrdgcsobbxd vrací DbConfigLoginRoleStatusError 403; migration
repair ani db push nebyly spuštěny. Úplná Auth/Storage/recovery verifikace
zůstává NOT VERIFIED.

GitHub branch-protection API aktuálně vrací 403 s požadavkem na GitHub Pro nebo
veřejnou viditelnost. Repo zůstává soukromé; tarif ani viditelnost se neměnily.
MASTER 04 zůstává IN PROGRESS; produkce a MASTER 05 se nemění.

### Historický checkpoint po PR #85

Dokumentační PR #85 posunulo main na `22f3203eff73111720c625838e808dd38fd03471`.
Exact-head CI #47332820572 a post-merge CI #47334564558 skončily SUCCESS na
příslušných přesných SHA. Chráněný Vercel Preview
[`dpl_6QgRj2Px4Gwdpdj7gmxo61eG65cb`](https://sparta-sosnova-3vz0ezbhd-vaclav2.vercel.app)
je READY na SHA `22f3203`; branch alias je
[`sparta-sosnova-git-codex-master-04-final-preview-vaclav2.vercel.app`](https://sparta-sosnova-git-codex-master-04-final-preview-vaclav2.vercel.app).
`target=null`, projekt `live=false`, SSO `enabled=true/all`. Chráněný aliasový
fetch `/hraci?page=2` vrátil HTTP 200, jeden canonical a 12 profilových odkazů.
Vercel Git check zůstal CANCELED kvůli Ignored Build Step; Supabase GitHub check
SKIPPED. Tyto stavy nejsou vydávány za PASS.

Preview branch-scoped Supabase URL odpovídá oddělenému projektu
`hnfzqzcqydrdgcsobbxd`, stav `ACTIVE_HEALTHY`, cena $0. Auth settings endpoint
vrátil HTTP 200; všech 34 veřejných tabulek má RLS a žádná ji nemá vypnutou.
Storage má public `club-public` a private `club-originals`, oba bez objektů;
úplná Auth login ani obnova Storage bajtů proto nejsou ověřeny. Všech 17 názvů
migrací odpovídá zdrojům, ale remote version ledger se liší. CLI `migration list`
stále vrací 403, takže podporovaná `migration repair` nebyla bezpečně spuštěna.
GitHub enforcement pro soukromý repozitář zůstává nedostupný bez
placeného tarifu. MASTER 04 je stále IN PROGRESS; produkce a MASTER 05 se nemění.

**Stav: IN PROGRESS / PO MERGE S OTEVŘENÝMI PROVOZNÍMI GATE.** Implementace
PR #77 byla squash-merged do main jako `c749c135e057f12f407903e157ebb9f91c49edcc`.
Následné PR #78 opravilo čekání E2E po stránkování
(`915b0584d43bd0964917c5e111f32e28b45875c2`). Dokumentační PR #79–#82 postupně
aktualizovaly evidenci; PR #82 posunulo main na
`0570c895f22e133be3ba36f1c0a8a8e58d18eb1d`. Jeho post-merge CI #47315686141
odhalilo přechodný překryv starého a nového canonical metadata při klientské
navigaci na stránce hráčů. Opravné PR #83 změnilo E2E kontrolu na reload cílové
stránky a ověření serverového canonical; squash-merge commit / kódový baseline
je `bf6c8dc280b5da456739de4c5ee77482a0300370`. Exact-head CI #47318761258 i
post-merge CI #47322560535 skončily SUCCESS na přesných SHA. Dokumentační
PR #84 byl squash-merged jako main checkpoint `f03ebfc264fecf2b3e76059f2d0e23f639f0d492`;
exact-head CI #47325701963 i post-merge CI #47327028831 skončily SUCCESS na
přesných SHA. Kódový baseline zůstává `bf6c8dc`.
Detail a limity jsou v [reportu MASTER 04](docs/MASTER_04_RELEASE_READINESS.md).

Vizuální audit pokrývá 19 tras × 320/390/768/1440 px, 76 vzorků, 28 screenshotů,
0 vizuálních nálezů a 0 chyb stránky. E2E má 54 PASS / 6 SKIP; přeskočené jsou
administrátorské průtoky bez testovacího přihlášení. Soupiska je stránkovaná po
12. Odložené novinky, galerie a tabulka/statistiky nebyly nově publikovány.

Izolovaný Supabase Preview je ACTIVE_HEALTHY v organizaci VT CREATIVE studio
Official s potvrzenou cenou $0. Obsahuje schválenou soupisku/partnery/vedení a
výslovně syntetické QA zápasy; žádná produkční data se nekopírovala. Všech 17
migračních názvů odpovídá zdrojům, ale Preview version ledger používá jiné
časové značky. CLI v2.118.0 příkazem `supabase migration list --project-ref
hnfzqzcqydrdgcsobbxd` i CLI v3.5.0 příkazem `migration list
--remote=hnfzqzcqydrdgcsobbxd` vrací 403 `DbConfigLoginRoleStatusError`:
účet nemá potřebná oprávnění k endpointu. Do získání Preview CLI přístupu a
opravy ledgeru podporovaným `supabase migration repair` nepoužívat `db push`;
přímé SQL metadata zápisy jsou zakázané.

Produkční Supabase byl čten pouze read-only: 12 přesných verzí končí
`20261009210000_f4_restrict_anon_public_columns`.

Po PR #84 je doložen dokumentační main checkpoint
`f03ebfc264fecf2b3e76059f2d0e23f639f0d492`. Read-only Vercel query pro tento
SHA našel automatický Git deployment ve stavu CANCELED s `target=null` a
samostatný ručně vytvořený chráněný Preview
`dpl_5JhpRvqJEoCinRfdAAQMS8ujSPyD`, READY na přesném SHA, také bez Production
targetu. Větev je `codex/master-04-final-preview`; deployment URL:
`https://sparta-sosnova-es0c87g3a-vaclav2.vercel.app`; branch alias:
`https://sparta-sosnova-git-codex-master-04-final-preview-vaclav2.vercel.app`.
Projekt je `live=false`, SSO `enabled=true/deploymentType=all`. Chráněný fetch
`/hraci?page=2` vrátil HTTP 200, jeden canonical a 12 profilových odkazů.
Automatický Vercel check byl CANCELED a Supabase Preview check SKIPPED;
žádný z nich není PASS. Produkční aliasy ani deployment nebyly změněny.

Původní PR #77 exact-head CI #47286219624 a post-merge CI #47287792685
skončily SUCCESS. PR #78 bylo sloučeno do main SHA `915b058` po exact-head CI
#47293378560 na HEAD `d546d63` se stavem SUCCESS; 54 E2E PASS / 6 admin SKIP.
Post-merge CI #47294718115 na přesném SHA `915b058` také skončilo SUCCESS.
PR #79 byl pouze dokumentační; jeho exact-head CI #47299986584 na
`e79e90982c80340393442fb93df87b2b8dfece97` a post-merge CI #47301553896 na
přesném main SHA `c6e3b6b97183fe856e879cc0a57b6dbad042927a` skončily SUCCESS
(54 E2E PASS / 6 admin SKIP). T035 kontroly byly SKIPPED, Vercel check byl
CANCELED kvůli Ignored Build Step a Supabase Preview check SKIPPED; tyto stavy
se nepočítají jako PASS. Vercel Preview Comments byl PASS. Původní neúspěšný
E2E běh #47289230871 zůstává evidován.

PR #80 byl také pouze dokumentační. Exact-head CI #47305367586 na HEAD
`3bebfced962cf44a854f45c0920b07c33069de50` a post-merge CI #47307328285 na
přesném main SHA `df910b883a05ce233590adb41e843ba6d02c663f` skončily SUCCESS
(54 E2E PASS / 6 admin SKIP). T035 kontroly byly SKIPPED. Vercel build check
byl CANCELED kvůli Ignored Build Step a Supabase Preview check SKIPPED;
Vercel Preview Comments byl PASS. Vercel query pro merge SHA vrátilo nula
deploymentů.

PR #81 byl pouze dokumentační. Exact-head CI #47310486455 na HEAD
`6c83f3e9f4054db82186996e69aa2d6b37116a29` i post-merge CI #47311885956 na
přesném main SHA `439ee8975cde03a6c006e1850ed5c151616a44e8` skončily SUCCESS
(54 E2E PASS / 6 admin SKIP); T035 kontroly byly SKIPPED. Vercel check
deployment byl CANCELED kvůli Ignored Build Step a Supabase Preview check
SKIPPED. Read-only Vercel query pro merge SHA vrátilo nula deploymentů.

PR #82 byl dokumentační a squash-merged jako
`0570c895f22e133be3ba36f1c0a8a8e58d18eb1d`. Jeho post-merge CI
[#47315686141](https://github.com/VTCREATIVEstudio/SPARTA-Sosnov-/actions/runs/47315686141)
selhalo v `tests/e2e/players.spec.ts`: po SPA navigaci se během streamování
Next.js krátce vyskytly dva canonical odkazy a strict locator je odmítl.
Opravné PR [#83](https://github.com/VTCREATIVEstudio/SPARTA-Sosnov-/pull/83)
provedlo po přechodu na stránku 2 reload a kontroluje jediný serverový canonical
a indexable robots metadata. Exact-head CI
[#47318761258](https://github.com/VTCREATIVEstudio/SPARTA-Sosnov-/actions/runs/47318761258)
skončilo SUCCESS na HEAD `78d4fc3df141eaecbb378230344000c927f8d4e4`; lokálně
prošlo opakování stránkovacího testu 5/5 i celý `players.spec.ts` 11/11.
PR #83 byl autorizovaně squash-merged jako přesný kódový main SHA
`bf6c8dc280b5da456739de4c5ee77482a0300370`; post-merge CI
[#47322560535](https://github.com/VTCREATIVEstudio/SPARTA-Sosnov-/actions/runs/47322560535)
skončilo SUCCESS na tomto SHA. Formát, lint, typecheck, 436 unit/component
testů, dependency/secret checks, build, DB lint/advisors, RLS a Storage smoke
prošly; E2E mělo 54 PASS / 6 admin SKIP. GitHub check Supabase Preview byl
SKIPPED, Vercel check a Preview Comments byly PASS.

Preview doložený po kódovém PR #83
[#dpl_B7Xsc82VH9RbmRzfKtKuVhP2hF6N](https://sparta-sosnova-rmba730m5-vaclav2.vercel.app)
je READY na přesném SHA `bf6c8dc280b5da456739de4c5ee77482a0300370`, na větvi
`codex/master-04-final-preview`, bez Production targetu; project SSO je
`enabled=true/deploymentType=all`, `live=false`. Přes chráněný fetch
`/hraci?page=2` vrátil HTTP 200, právě jeden canonical pro stránku 2 a 12
hráčských profilových odkazů. Read-only dotaz na Vercel pro SHA main vrátil
nula deploymentů. Vzdálené větve PR #83 i finální Preview zůstaly zachované.

Dokumentační PR [#84](https://github.com/VTCREATIVEstudio/SPARTA-Sosnov-/pull/84)
byl squash-merged jako main checkpoint `f03ebfc264fecf2b3e76059f2d0e23f639f0d492`.
Exact-head CI
[#47325701963](https://github.com/VTCREATIVEstudio/SPARTA-Sosnov-/actions/runs/47325701963)
i post-merge CI
[#47327028831](https://github.com/VTCREATIVEstudio/SPARTA-Sosnov-/actions/runs/47327028831)
skončily SUCCESS; E2E mělo 54 PASS / 6 administrátorských SKIP. GitHub Vercel
check byl Canceled by Ignored Build Step a Supabase Preview check SKIPPED;
ani jedno není PASS.

Finální chráněný ručně vytvořený Preview
[#dpl_5JhpRvqJEoCinRfdAAQMS8ujSPyD](https://sparta-sosnova-es0c87g3a-vaclav2.vercel.app)
je READY na přesném SHA přes větev `codex/master-04-final-preview` s aliasem
[`sparta-sosnova-git-codex-master-04-final-preview-vaclav2.vercel.app`](https://sparta-sosnova-git-codex-master-04-final-preview-vaclav2.vercel.app).
Deployment má `target=null`, SSO `enabled=true/deploymentType=all` a projekt
`live=false`. Chráněný fetch `/hraci?page=2` vrátil HTTP 200, jeden canonical
a 12 profilových odkazů. Automatický Git deployment byl CANCELED bez Production
targetu; produkční aliasy zůstaly beze změny.

GitHub API odmítlo nastavit branch protection / required checks pro soukromý
repozitář bez placeného tarifu (403: upgrade na Pro nebo zveřejnění). Tarif ani
viditelnost repozitáře se nezměnily. PR, přesné CI a explicitní owner approval
jsou ruční kompenzační proces, nikoli vynucená ochrana.

Další krok: oprávněný operátor musí přihlásit Supabase CLI identitou s právy k
Preview endpointu, bezpečně zadat DB heslo pouze do CLI promptu, srovnat 17
verzí přes `migration repair` a ověřit celý ledger příkazem `migration list`.
Do té doby žádný `db push`. GitHub enforcement zůstává nevynucený; bezpečná
bezplatná varianta je ponechat repozitář soukromý a přesně uvádět ruční
PR/CI/approval proces, nikoli jej vydávat za enforce. Produkce, placený
upgrade/zveřejnění a MASTER 05 jsou mimo rozsah.

## MASTER 03 — veřejný web a správa obsahu (3. 12. 2026)

**Stav: DOKONČENO · implementace, exact-head CI, protected Preview, squash merge a post-merge CI
PASS.** MASTER 03 navázal na PR #73 / výchozí main SHA 4885836d9cde400e37f8674a8c58b9882ba32437 v
izolované worktree větvi codex/master-03-public-web.

Závazný rozsah vycházel z owner zadání, IMPLEMENTATION_PLAN, TECHNICAL_ARCHITECTURE, Design_System a
BRAND_GUIDELINES. T029-B-02 zůstává limitem: odložené sekce tabulky, statistik, novinek a galerií
jsou mimo hlavní navigaci a sitemap s noindex. Schválení snapshotu nedokládá živé ověření FAČR.
Historická tabulka zůstává neveřejná kvůli rekonstruovanému řádku a chybějícím podkladům.

Integrační PR [#74](https://github.com/VTCREATIVEstudio/SPARTA-Sosnov-/pull/74) měl HEAD
14a0af72e9a62c488cc4fd9a3c461419390a8a88; exact-head CI běhy
[47001516874](https://github.com/VTCREATIVEstudio/SPARTA-Sosnov-/actions/runs/47001516874) a
[47001516645](https://github.com/VTCREATIVEstudio/SPARTA-Sosnov-/actions/runs/47001516645) uspěly.
Chráněná Vercel Preview dpl_4GAGLt4bGPqh9rtYcLXiv6NH3uyg ([sparta-sosnova-5md2sv2z3-vaclav2.vercel.app](https://sparta-sosnova-5md2sv2z3-vaclav2.vercel.app)) byla READY na stejném SHA. PR #74 byl squash-merged do main SHA
53f17338152561ca977338dda1cb1ce18e764a1a. První post-merge běh
[47004870462](https://github.com/VTCREATIVEstudio/SPARTA-Sosnov-/actions/runs/47004870462) odhalil
časování Axe před hydratací <main> na fallback shellu.

Oprava je v samostatném PR [#75](https://github.com/VTCREATIVEstudio/SPARTA-Sosnov-/pull/75), HEAD
c3e2193e9c0286f289ebe5b8ff1f2c11b8ba9d2a; exact-head CI
[47013633027](https://github.com/VTCREATIVEstudio/SPARTA-Sosnov-/actions/runs/47013633027) a
chráněná Preview dpl_C15iPSNfBPNr4bj8R4WWWDEiq2L7 ([sparta-sosnova-dt3rv712u-vaclav2.vercel.app](https://sparta-sosnova-dt3rv712u-vaclav2.vercel.app)) pro stejný SHA byla READY. Oprava přidala přístupný globální error fallback,
kontextový veřejný 404 a čekání visual auditu na hydratovaný obsah. PR #75 byl squash-merged; nový
main SHA je 17f07b777837f0e58650c6deefc7b78a7f140811. Jeho post-merge [CI / verify
47015837364](https://github.com/VTCREATIVEstudio/SPARTA-Sosnov-/actions/runs/47015837364) skončilo
**SUCCESS** na přesném SHA.

Část veřejných tras, obsahových zdrojů, CRUD, prázdných/chybových stavů, responzivity,
accessibility, screenshotů, výkonu a syntetické obnovy je doložena v [MASTER 03
reportu](docs/MASTER_03_PUBLIC_WEB.md). Nebyla měněna produkční DB, Vercel konfigurace ani zálohy.
Automatický Vercel Production pokus pro 17f07b7 byl CANCELED kvůli Ignored Build Step a nemá
přidělené aliasy; tři stabilní aliasy zůstaly na dřívějších READY SHA. Supabase Preview check je
SKIPPED (neexistuje samostatná branch DB); relevantní DB/RLS/recovery/populated-flow kontroly
proběhly proti izolované CI/scratch DB. GitHub main neměl aktivní branch protection; formální review
decision na PR nebylo zaznamenáno. Merge proběhl na základě explicitního oprávnění vlastníka a
přesného ověření HEAD/base/CI/Preview. Obě pracovní větve zůstaly zachované.

## MASTER 02 — datová integrace po merge

PR [#73](https://github.com/VTCREATIVEstudio/SPARTA-Sosnov-/pull/73) byl
squash-merged do výchozího `main` SHA
`4885836d9cde400e37f8674a8c58b9882ba32437`. Před navazující prací byl pro tento
SHA ověřen úspěšný CI běh. Detail pre-merge evidence a limity jsou archivovány
v [MASTER 02 integraci](docs/MASTER_02_INTEGRATION.md); aktuální stav MASTER 03
je výše.

## Historický záznam MASTER 02 — pre-merge handover (2. 12. 2026)

**Stav implementace: hotová v jediném Draft PR #73; release readiness se řídí
živými kontrolami jeho aktuálního headu.** READY FOR OWNER MERGE REVIEW platí
pouze pokud CI verify i chráněné Preview projdou pro tentýž SHA. Práce navazuje
na vlastníkem určený commit
`c0257979e28abce761ec697f110430e868ca0cfe` ve větvi
`codex/master-02-data-integration`. Dosavadní změny vedení a další dokončená
práce zůstávají zachované. Neprováděly se změny produkční DB, deploymentu,
cloudového nastavení, původní pracovní kopie, jiných worktree ani záloh.

- Vlastník schválil autoritativní výchozí podklady a rozsah importu. CSV, XLSX,
  roster/partner evidence i tři SVG mají SHA-256 uvedené v
  [rozhodnutí vlastníka](deliverables/MASTER_02_OWNER_DECISION.md). Dodaný ZIP je
  uložen a hashován v `deliverables/sources/`; CSV a XLSX v archivu se přesně
  shodují s importovanými soubory. FAČR snímky
  nejsou dostupné; import je schválen bez jejich dohledávání a zůstává označen
  jako nezávisle neověřený a nesynchronizovaný.
- Import do izolované Supabase DB: 26 zápasů, 13 výsledků, 14 řádků tabulky,
  36 hráčů, 3 partneři. Sparta má dle schválených souborů 13/5/0/8, skóre
  30:37 a 15 bodů. Opakované spuštění dalo stejné počty bez duplicit.
  Zachycení tabulky je `2026-11-09 07:18` místního času bez známého pásma;
  importní okamžik se samostatně zaznamenává v DB `imported_at`.
- Historické snapshoty, dávky původu a crosswalk jsou implementovány v aditivní
  DB migraci. Chybějící externí identifikátory nenahrazuje odhad: používají se
  interní UUID/slugs, jednoznačná shoda či výslovné aliasy; nejednoznačné názvy
  zůstávají samostatné. Import používá striktní schémata, SHA-256 kontroly,
  konzistenční validaci a transakční/idempotentní lokální cíl.
- Read-only prověření `site-admin-foundation` bylo dokončeno; původní dirty
  worktree nedotčeno. Bezpečné auth/capability základy byly selektivně
  integrovány. CRUD administrace partnerů, hráčů, zápasů a verzovaných tabulek
  prošla 4/4 izolovanými E2E průtoky včetně změny zobrazené na veřejném webu.
- Lokálně: `npm run format:check`, `npm run lint`, `npm run typecheck`,
  `npm test` (434 PASS / 6 SKIP), `npm run build` a secret scan prošly.
  Základní veřejné Playwright E2E: 49/49 PASS; MASTER 02 CRUD E2E: 4/4 PASS.
  Izolované DB: 10 pgTAP souborů / 280 testů PASS; DB lint a advisors bez
  nálezů. Podrobné rozsahy a důkazy: [MASTER 02 integrace](docs/MASTER_02_INTEGRATION.md).
- Integrační [Draft PR #73](https://github.com/VTCREATIVEstudio/SPARTA-Sosnov-/pull/73)
  je jediný integrační PR a zůstává Draft. CI při pokračování zachytilo také
  zastaralý pevný počet migrací (opraveno na baseline/candidate 14/16), T028
  fixture s neautoritativní testovací URL a T029 očekávání 404 pro admin route.
  Fixture nyní používá dříve schválené Avej/Obec URL; T029 ověřuje bezpečný
  200 unavailable stav bez CRUD odkazů, noindex a crawling blok. CI na SHA
  `cd7553e` našlo nejednoznačný selektor `role=alert` kvůli prázdnému Next.js
  route announceru; lokátor je zpřesněn na upozornění s očekávaným textem.
  CI na `a844913` pak odhalilo, že T035 synthetic fixture nevytvářel povinný
  standing snapshot; seed nyní eviduje explicitně syntetickou dávku a snapshot.
  Nový exact-head výsledek sleduj přes živé checks PR #73.
- Automatický Vercel Git deployment končí CANCELED kvůli existujícímu Ignored
  Build Step. Chráněná jednorázová Preview se proto vytváří z čistého lokálního
  snapshotu aktuálního SHA bez změny projektového nastavení. Preview má pouze
  SITE_URL, bez Supabase proměnných; ověřuje veřejný shell, noindex a
  fallbacky. Datově napojené CRUD, import a RLS jsou ověřené v izolované lokální
  DB. Supabase Preview check zůstává SKIPPED; produkční klíče se nepoužívají.
  MASTER 03 nebyl zahájen.
- Závěrečné blokátory se řeší v témže PR #73: neveřejný README byl vyřazen
  a jeho originál s SHA-256 zůstal mimo Git; historie byla prověřena bez nálezu
  secretu nebo nových osobních kontaktů. Read-only živý Supabase seznam potvrdil
  migrační baseline 12 a souhrnné počty odpovídající ověřené archivní obnově.
  Izolovaný replay kandidáta 12→14→16 i fault-injected rollback prošly. Opravený
  syntetický recovery nyní obnovuje baseline main 14, aplikuje migrační změny
  MASTER 02 na 16, kontroluje `service_role`/`PUBLIC` default ACL a úspěšně
  provede úplný snapshot rollback včetně RLS, Auth a Storage. Změny vedení i
  `legacy_unknown` provenience ověřuje odděleně; výchozí data této zkoušky jsou
  výslovně syntetická a nejde o další obnovu produkčního archivu. Recovery a T035
  CI již nepoužívají historická čísla PR; lokální kontrolní sada po opravě má
  434 PASS / 6 SKIP, build, lint, typecheck, formát a secret scan PASS. Exact-head
  `CI / verify` na `1333a18f847e97a109461d416712466076d99052` potom selhalo při
  stažení pinned Supabase Postgres image z ECR (`toomanyrequests`); závislé další
  kroky byly přeskočeny. T035 nyní používá totožný oficiální image manifest
  připnutý digestem na GHCR. ECR a GHCR manifesty byly porovnány a úplná lokální
  T035 regresní/výkonnostní sada následně prošla. Exact-head GitHub CI a chráněné
  Preview pro opravný commit ještě musí doběhnout. Detail je v
  [závěrečné evidenci MASTER 02](docs/MASTER_02_INTEGRATION.md).
- Branch rule/ruleset pro `main` zůstávají podle ověřené evidence Not enforced
  a required checks nejsou účinně vynucené; nastavení se neměnilo. Jde o
  předprodukční bezpečnostní požadavek. PR #73 zůstává Draft a MASTER 03 nebyl
  zahájen.

Další krok: vlastník zkontroluje živý exact-head CI a chráněné Preview v PR #73.
Merge zůstává vyhrazen výslovnému schválení vlastníka.

## MASTER 01 / T035 — stav po merge PR #72 (2. 12. 2026)

- PR [#72](https://github.com/VTCREATIVEstudio/SPARTA-Sosnov-/pull/72) se
  zdrojovým HEAD `ba629c454dc5c90489dd44eae61f0fa6661a472a` byl po výslovném
  schválení vlastníka squash-merged 2. 12. 2026 do `main`, výsledný commit
  `83fcf48f32674a1d1666bf84c328164cd132515e`. Výchozí `main` byl
  `46948211e3798db187108168afe75ca4256703b3`; vzdálená větev byla odstraněna
  automatickým GitHub nastavením po samostatném souhlasu vlastníka.
- Exact-head CI
  [`46671449321`](https://github.com/VTCREATIVEstudio/SPARTA-Sosnov-/actions/runs/46671449321)
  je PASS včetně všech kroků `verify`. Dva komplementární běhy
  `t031-recovery-synthetic.yml` na stejném SHA `ba629...` jsou úspěšné:
  [`46671449044`](https://github.com/VTCREATIVEstudio/SPARTA-Sosnov-/actions/runs/46671449044)
  má Auth/Storage post-restart job PASS a
  [`46679417219`](https://github.com/VTCREATIVEstudio/SPARTA-Sosnov-/actions/runs/46679417219)
  má PostgreSQL/Auth/Storage restore job PASS. Opačný job je v každém běhu
  SKIPPED podle podmínky triggeru (label vs. běžná PR událost), nikoli kvůli
  chybě. Oba běhy kontrolují přesně `ba629c454dc5c90489dd44eae61f0fa6661a472a`;
  data a identity jsou syntetická. Post-merge CI na merge commitu
  [`46798269237`](https://github.com/VTCREATIVEstudio/SPARTA-Sosnov-/actions/runs/46798269237)
  skončilo PASS; PR-only T035 direct-PostgREST kroky byly na `push` přeskočené,
  jejich exact-head PR běh zůstává PASS.
- Docker Desktop „Localhost by default“: aktuální `docker ps`/inspect potvrzuje,
  že všechny publikované porty aktivních projektů jsou pouze na `127.0.0.1` a
  `::1`; žádný není na `0.0.0.0` ani `::`. `sparta-sosnova-restore` zůstává
  odděleným projektem s neověřenou named-volume proveniencí a nebyl dotazován.
  M5/M6 zdrojové kontejnery jsou `Exited`, `NetworkMode=none`, bez portů.
  Čerstvý archivní restore i app smoke běžely pouze na samostatných P:
  kopiích; všechny testovací kontejnery jsou nyní zastavené. App smoke dočasně
  použil interní Docker síť bez přímého host portu DB; PostgREST a prefix proxy
  byly vystaveny pouze na `127.0.0.1:19092` a `127.0.0.1:19093`.
- Git-triggered Vercel deployment pro SHA `ba629...`
   [`dpl_4fub2BYcNT8XqKxx6R2E6QqARF34`](https://vercel.com/vaclav2/sparta-sosnova/4fub2BYcNT8XqKxx6R2E6QqARF34)
   zůstává `CANCELED` kvůli Ignored Build Step; zelený PR status proto není
   důkazem deploye. Vlastníkem schválený jednorázový CLI Preview
   [`dpl_4k3Yqggyz7EvrYZXQNhNLTbBJZ3F`](https://vercel.com/vaclav2/sparta-sosnova/4k3Yqggyz7EvrYZXQNhNLTbBJZ3F)
   je `READY`; aktuální Vercel API metadata obsahují branch ref
  `codex/t035-technical-integration` a přesný `githubCommitSha` kandidáta.
  API vrací `target=null`, ale list filtrování Preview tento deployment vrací;
  projektové nastavení čerstvě potvrzuje SSO ochranu všech deploymentů.
   Git-triggered deployment zůstává CANCELED kvůli Ignore Build Step. Merge
   vytvořil production-target záznam
   [`dpl_CSeywMxpdBatyuJEWzw6uWbSMCbZ`](https://vercel.com/vaclav2/sparta-sosnova/CSeywMxpdBatyuJEWzw6uWbSMCbZ)
   pro merge SHA `83fcf48...`; stav je `CANCELED`, ne publikovaný build.
  Vercel Preview používá Node `26.x` / runtime `nodejs26.x`, zatímco project
  setting i CI cílí na Node `24`; `package.json` povoluje `>=24`, což podle
  [Vercel docs](https://vercel.com/docs/functions/runtimes/node-js/node-js-versions)
  přebíjí project setting a vybírá nejnovější matching verzi. Routy fungují,
  ale Node 24/26 parita není testována; jde o kompatibilitní mezeru, ne potvrzenou chybu.
- Chráněné `vercel curl` GET na `/`, `/zapasy` a `/zapasy/archiv` vrací HTTP
   200, správné titulky a bez obecné Next.js runtime chyby. Zápasové routy
  zobrazují fallback „dočasně nedostupná“; Preview má `SITE_URL`, ale žádné
  Supabase proměnné. Oddělený lokální anon smoke nad izolovanou M6 kopií ověřil
  šest veřejných seznamových rout `/hraci`, `/partneri`, `/zapasy`,
  `/zapasy/archiv`, `/tymy` a `/tabulka`: všechny HTTP 200, bez error markeru,
  se 36 odkazy soupisky, 3 odkazy partnerů a 1 odkazem týmu. Hráčská i týmová
  detailní trasa také vrátila HTTP 200 bez fallback markeru; server nezaznamenal
  chybu `data_access.query_failed`. Supabase má pouze branch `main`; Preview
  backend/connection nebyl doložen.
  Projektové nastavení
  potvrzuje Behavior `Don’t build anything` / příkaz `exit 0`, SSO ochranu všech
  deploymentů a žádné nakonfigurované Vercel Deployment Checks. Aktuální
  produkční deployment je READY z větve `main`, commit
  `ad11772e84afbdc6dd31c9445feb669757e0c313`; tím není ověřen kandidát PR #72.
  Supabase Preview check je SKIPPED a živý seznam Supabase větví obsahuje pouze
  `main`.
- Skutečný archiv `database-full.dump` (638 894 B, SHA-256
  `D7B0DC3D26E1FAAB45B7CF80AD167272E55365EAC3246BB676FC44DF4D309612`) byl
  znovu obnoven do čerstvé databáze PostgreSQL 17 na samostatném P: scratchi;
  zdrojový archiv byl připojen read-only, kontejner měl `network=none` a žádné
  porty. Proti izolované M6 kopii se shodují řádkové počty i SHA-256 fingerprinty
  všech 73 trvalých tabulek, stav všech 3 aplikačních sekvencí a počet large
  objects (0). Žádné skutečné řádky nebyly vypsány. To potvrzuje obnovu obsahu
  archivu do M6 na této datové baseline. Dodatečný Auth test v izolované kopii
  po T035 migraci i snapshotovém rollbacku ověřil vytvoření testovací identity,
  heslový login a `/user`; authenticated role četla jen vlastní profil a testovací
  identita byla odstraněna. Jde o syntetickou identitu, nikoli produkční login.
  ACL SEC-04 migrace a snapshot-derived rollback prošly pro vymezený aplikační
  katalog. Storage bytes jsou
  N/A, protože archiv obsahuje 0 `storage.objects`.
  V čerstvé archivní obnově `get_public_matches()` spuštěné jako `anon` v
  read-only transakci vrátilo v limitu 2 s `total=0` a `items=0`; snapshot
  neobsahuje zápasy, takže to neprokazuje data-backed UI.
- Šifrování P: a Q: vlastník doložil screenshotem VeraCrypt s připojenými
  kontejnery 32 GiB, algoritmus AES; BitLocker se na tyto svazky nevztahuje.
  Scratch kopie byly na P: a existující archiv ani záložní kopie se neměnily.
  Úplná Supabase platformní role/default-ACL parita není požadována.
- Nezávislé G-03 review na aktuálním kandidátu nenašlo potvrzenou ACL chybu ani
  únik neveřejných dat. Starší referenční SHA `85e99739...` materializoval
  širokou shodu před stránkováním; současná migrace to řeší úzkým filtrem a
  výběrem nejvýše 100 ID před prezentačními JOINy. **P2, podmíněné a vlastníkem
  přijaté:** přesný `count(*)` stále prochází celou filtrovanou množinu a přímé
  opakované anonymní RPC nemá ověřený per-IP limiter; limity jsou 2 s,
  page-size 1–100 a offset 0–1 000 000. **P3, vlastníkem přijaté:** standardní
  build indexů blokuje zápisy do `matches` a je třeba jej naplánovat mimo dobu
  editace. Zbývají P3 návrhy G-03 rollback postupu a testů hranic stránkování.
  Přesné nálezy a důkazy uvádí
  [nezávislé G-03 review/runbook](docs/T035_FINAL_INTEGRATION_RUNBOOK.md).
- GitHub UI potvrzuje branch-protection rule pro `main` a ruleset
  `SPARTA SOSNOVÁ` se 6 pravidly zaměřenými na jednu větev; oba jsou výslovně
  `Not enforced`, protože private repo vyžaduje GitHub Team/Enterprise.
  Upgrade nebyl proveden; pro případnou integraci musí zůstat ruční owner gate
  (CI přesně zelené + explicitní schválení vlastníka). API 403 byl omezením
  čtení, nikoli neznámým výsledkem. Vercel produkční větev `main` a SSO protection všech deploymentů
  jsou čerstvě potvrzené v UI; Ignored Build Step blokuje běžné buildy a Vercel
  Deployment Checks nejsou nastavené. Přihlášená Git settings stránka potvrzuje,
  že projekt nemá deploy hooks. Supabase Integrations UI zobrazuje
  `Deploy to production` jako OFF (switch value 0); nastavení nebylo změněno.
  Read-only Supabase migration list po merge stále končí verzí
  `20261009210000`; kandidátní T031/T035 produkční migrace nejsou aplikované.
  V `ci.yml` ani `t031-recovery-synthetic.yml` není produkční migrační příkaz;
  `supabase db push` se v těchto workflows nevyskytuje. Merge do připojené
  produkční větve `main` může založit Vercel Git deployment záznam, ale aktuální
  Ignored Build Step `exit 0` build přeskočí a Git-triggered kandidát končí
  `CANCELED`; to není publikovaný produkční build. Supabase produkční migraci
  automaticky nespustí. Toto potvrzuje současné nastavení, nikoli budoucí změnu
  cloudové konfigurace.
- Při pořízení tohoto snapshotu dne 2. 12. byly PR #70 a #71 OPEN/DRAFT. Čerstvé porovnání GitHub tree potvrdilo,
  že všech 16 jejich změněných cest existuje v #72: 9 blobů je totožných a 7
  obsahuje integrační doplnění. Obsah závislostí #71 zůstal shodný. Doporučené je
  uzavřít je až po owner schválení a integraci #72. Žádný PR nebyl uzavřen, žádný
  merge, produkční zápis, migrace ani deployment nebyl proveden.

**Stav MASTER 01: COMPLETE — integrace PR #72 je owner-approved a sloučená;**
produkční migrace a deployment zůstávají samostatně neschválené. Exact-head CI,
post-merge CI, oba komplementární syntetické
recovery běhy, loopback bindings, ACL/Auth test a ověřená obnova skutečné
klubové databáze prošly. Data-backed routy byly ověřeny lokálně proti izolované
M6 kopii; chráněný Vercel Preview zůstává bez Supabase backendu a zobrazuje
fallback, proto se nepovažuje za data-backed QA.

Row fingerprinty skutečného archivu a M6 se shodují ve všech 73 trvalých
tabulkách. Lokální seznamové i hráčské/týmové detailní routy proti izolované M6
kopii prošly. Syntetická Auth identita prošla GoTrue loginem po T035 migraci a
snapshotovém rollbacku. Vlastník podmíněně přijal globální default-ACL rozsah
role `postgres` po ověření potřebných funkcí aplikace/Supabase; úplná platformní
parita není požadována. Data-backed Vercel Preview nebyl vytvořen.

Vlastník podmíněně přijal G-03 P2 při stávajícím timeoutu/limitech; rate
limiting se doplní až při doložené potřebě. P3 vytváření indexů je třeba
naplánovat mimo dobu editace. Ruční GitHub gate je zachována: exact-head CI,
lidská kontrola a explicitní owner approval; placený tarif se nezavádí.
PR #72 je MERGED přes squash commit `83fcf48...`; post-merge `CI` run
`46798269237` je PASS. Ověřený merge neaplikoval produkční migraci a nevytvořil
publikovaný produkční build: Supabase `Deploy to production` je OFF, workflow
neobsahuje produkční `db push` a nový Vercel production-target záznam skončil
`CANCELED` kvůli `exit 0`. V tehdejším snapshotu PR #70/#71 zůstávaly OPEN/DRAFT do potvrzené
integrace #72 a samostatného schválení uzavření. **MASTER 02 se nezahájil**.

> Následující T035 záznamy zachovávají historické důkazy a stav při uvedeném
> commitu; aktuální uzavírací stav je výše.

## T035 — diagnostický kandidát grant parity (1. 12. 2026)

- Na PR #72 HEAD `85fb4cc8179cda1ad6e96ee8034a93746ea9c640` prošlo přesné
  `CI / verify` run `46604524517`. Owner-gated full recovery run `46610083877`
  selhal při obnovené PostgreSQL parity: 2 777 cest rozdílu pod
  `$snapshot.grants.*`. Zdrojový a restore stack prošly topologií, shodou image
  ID, oddělením sítí/volumes, kontrolou manifestu i cleanupem. Následný
  Auth/Storage post-restart job byl přeskočen. Produkce ani zálohy nebyly
  dotčeny.
- Workflow použil připnutý Supabase CLI `2.116.0`. Lokální Windows pokus s CLI
  `2.118.0` skončil před testovacími daty: Kong vystavil port 8000 na
  `0.0.0.0` a `::`; cleanup prošel a jiné projektové kontejnery zůstaly
  nedotčeny. Supabase dokumentuje omezení loopback bindu v Docker Desktop a
  nastavení „Localhost by default“. Globální nastavení Docker Desktop se
  neměnilo.
- Kódový commit `7887b4b148dfca191e2db51f1aa6df442d849433` přidává porovnání
  grantů jako množiny s přesnými počty výskytů úplných řádků a při odchylce
  bezpečný souhrn: počty navíc/chybějících řádků a nejvýše 8 identit z úplného
  seznamu sloupců `role_table_grants`. Duplicitní granty zůstávají součástí přesné
  parity. Příčina obnovovacího rozdílu zatím není určena; čeká se na detailní
  diagnostiku v dalším owner-gated běhu.
- PR HEAD `06fddb956166a8dceeef6af2d8d02f12d1504ce3` prošel přesným
  [`CI / verify` runem 46626053668](https://github.com/VTCREATIVEstudio/SPARTA-Sosnov-/actions/runs/46626053668)
  a Auth/Storage post-restart smokem
  [46626053636](https://github.com/VTCREATIVEstudio/SPARTA-Sosnov-/actions/runs/46626053636).
  Full recovery job zůstal **SKIPPED**, protože label stále cílí na předchozí
  SHA `85fb4cc8179cda1ad6e96ee8034a93746ea9c640`.
- Dokumentační HEAD `a28197589f5c113f5421574804ac21cf49a358bd` prošel přesným
  [`CI / verify` runem 46628497016](https://github.com/VTCREATIVEstudio/SPARTA-Sosnov-/actions/runs/46628497016)
  za 12m49s a Auth/Storage smoke
  [46628497031](https://github.com/VTCREATIVEstudio/SPARTA-Sosnov-/actions/runs/46628497031)
  skončil PASS. Full recovery zůstal **SKIPPED**: `t031-full-recovery` label
  stále obsahoval SHA `85fb4cc8179cda1ad6e96ee8034a93746ea9c640`.
- Kontroly kódového commitu: `npm test` **424 PASS / 6 SKIPPED**; recovery unit
  **35/35 PASS**; lint, typecheck, syntax a Prettier pro tři změněné soubory
  **PASS**. `npx prettier --check . --end-of-line auto` prošel. Standardní
  lokální `npm run format:check` hlásí CRLF u checkoutovaných souborů kvůli
  `core.autocrlf=true`; nastavení ani soubory mimo scope se neupravovaly.
- Další brána: vlastník nastaví popis `t031-full-recovery` na celý finální PR
  HEAD SHA a přidá label pro jeden syntetický recovery běh. Do vyřešení všech
  navazujících recovery odchylek T035 zůstává **PARTIAL / BLOCKED**; potom
  následují Auth/RLS/Storage kontroly a zbývající release brány.

## T035 recovery failure remediation — 1. 12. 2026

- PR #72 pokračuje na `codex/t035-technical-integration`. Úplný log runu
  [46597162422](https://github.com/VTCREATIVEstudio/SPARTA-Sosnov-/actions/runs/46597162422)
  byl načten (494 řádků). Owner-gated běh na `b235edbac68289d9615c4da68eef14a6ea5ba43f`
  selhal po 6 min 18 s ve `Run isolated synthetic recovery`, při ověření
  obnovené PostgreSQL parity. Topologie, oddělení sítí/volumes a manifest prošly;
  cleanup skončil PASS. Log obsahuje jen souhrnnou parity chybu, ne její pole.
- Transientní syntetický stack a snapshots byly po chybě odstraněny. Přesný
  historický rozdíl proto z runu #67 nelze zpětně určit. Kód snapshotu řadil
  granty pouze podle části sloupců; kandidát řadí celý JSONB grant záznam
  deterministicky a při případném dalším nesouladu vypíše nejvýše 12 cest
  k rozdílu, bez hodnot. Porovnání všech polí parity zůstává beze změny.
- Recovery helper unit test: **34/34 PASS**; Prettier, ESLint a syntax check
  změněných skriptů prošly. Code commit `e171d482be764d11ce54497c216b245f38c2bc5d`
  má přesné `CI / verify` run [46601985747](https://github.com/VTCREATIVEstudio/SPARTA-Sosnov-/actions/runs/46601985747)
  **PASS** a Auth/Storage post-restart smoke
  [46601986075](https://github.com/VTCREATIVEstudio/SPARTA-Sosnov-/actions/runs/46601986075)
  **PASS**. Full recovery job v PR běhu byl **SKIPPED**, protože owner-only label
  stále nesl předchozí SHA `b235edbac68289d9615c4da68eef14a6ea5ba43f`.
- Jednorázový Vercel Preview pro code SHA `e171d482be764d11ce54497c216b245f38c2bc5d`
  je `READY` (`dpl_GjSbq11VndomDzmT4uFwgVWP3tFU`) s potvrzeným branch ref a SHA.
  Git trigger bez override byl Ignore Build Stepem zrušen; následný Preview
  použil pouze deployment-level `commandForIgnoringBuildStep=exit 1`, bez změny
  projektového nastavení a bez production targetu. Build warningy se týkají
  otevřeného Node engine range, npm `cache-dir`, deprecated ESLint 9.39.5 a
  nepovoleného `unrs-resolver` postinstallu. Build je READY; závislosti nebyly
  měněny.
- Dokumentační změna tohoto commitu nemění recovery kód, ale posouvá PR SHA;
  owner full recovery musí používat plný SHA aktuálního PR HEAD.
  T035 zůstává **PARTIAL / BLOCKED** do tohoto běhu, nezávislého G-03 review a
  zbývajících provozních bran. Merge, produkční zápis, migrace ani deployment
  nejsou schváleny.

## T035 G-03 review findings před full recovery #67 — 1. 12. 2026

- PR #72 pokračuje z worktree `codex/t035-technical-integration`; výchozí
  kontrolní HEAD tohoto průchodu byl `6bd43092f31769b84666e09f20d58ef6b42cf11b`.
  Kandidátní kódový SHA po opravě SQL smoke je
  `8d0116e7ef74b04b5e5e75d3c6658a1785d26eb4`.
  PR #70/#71 zůstávají OPEN/DRAFT a nic nebylo uzavřeno. Merge, produkční
  migrace/zápis i produkční deployment nejsou schváleny.
- Nezávislé G-03 review posuzovalo `85e99739d2ff46aa005fabb2dfaf10cb5df9b9ca`.
  Ve srovnání s výchozím HEAD nebyla v SQL RPC změna; P1/P2 nálezy zůstaly
  aktuální. Kandidát nyní používá úzkou `NOT MATERIALIZED` množinu shod, stránku
  ID před prezentačními JOINy, dva částečné indexy a 2s function-level timeout.
  Přesný total, anonymní kontrakt, filtr `is_public`, řazení a limity 1–100 /
  offset 0–1 000 000 zůstávají zachovány.
- Syntetický PostgreSQL 17.6 benchmark prošel ve stejných podmínkách (2 CPU,
  2 GiB, `work_mem=4MB`, bez sítě/portů, data pouze v tmpfs) pro 10k/100k/300k
  řádků a 11 kombinací filtrů/řazení/stránek. Výstupy měly přesnou paritu.
  Při offsetu 200k na 300k řádcích kleslo `EXPLAIN ANALYZE` z 1 117.95 ms a
  98 500 608 B temp I/O na 183.32 ms a 9 224 192 B. Čtyři souběžné hluboké
  požadavky klesly z 8 401.88 ms na 720.67 ms wall time. Produkční latence ani
  objem opakovaných anonymních požadavků tím změřený/omezený není; Next.js limit
  nepokrývá přímé PostgREST RPC. Změnu přesného totalu nebo veřejného kontraktu
  jsme neprovedli.
- Skuteční aplikační konzumenti jsou `getPublicMatches()` a
  `getPublicMatchBySlug()` v `data-access/matches.ts`. Serverový mapper potřebuje
  `club_side` pro výpočet home/away. Veřejný presentation DTO odstraňuje raw
  UUID a `club_side`; UI pracuje se slugy. Přímé anon RPC stále vydává vybrané
  UUID a `club_side`. UUID nejsou autentizační schopnosti ani tajné údaje, ale
  jsou nadbytečnou informací pro současné UI. Změna přímého RPC payloadu čeká na
  rozhodnutí vlastníka.
- Candidate SEC-04 mění `postgres` creator defaults globálně pro budoucí
  objekty ve všech schématech; produkční vytvářející role jsou `postgres`,
  `supabase_auth_admin` a `supabase_storage_admin`. Změna je potřebná, protože
  schémové REVOKE nedokáže zrušit globální default ACL. Nový test vytváří tabulku,
  sekvenci a funkci mimo aplikační schémata, ověřuje efektivní deny pro
  `anon`/`authenticated`/`PUBLIC` a výslovný grant. Rozsah všech budoucích
  objektů vytvořených rolí `postgres` zůstává bodem owner review.
- Syntetický recovery workflow nyní obsahuje fáze kandidátních migrací přes
  Supabase CLI, login + Storage deny/owner ověření a snapshotový návrat na
  čerstvou baseline s kontrolou rolí, katalogu, grantorů a digestů syntetických
  dat. Přesný `CI / verify` běh `46586337253` na kódovém SHA výše skončil PASS;
  Auth/Storage post-restart smoke `46586336973` také PASS. Full recovery job
  zůstal SKIPPED bez owner-only label, proto kombinovaný restore/migrace/rollback
  Auth+RLS+Storage stále není ověřen. Lokální Windows pokus zůstal bezpečně
  zastaven před testovacími daty, protože Kong bind kontrola našla `0.0.0.0`/`::`.
  M5/M6, produkční archiv ani záložní kopie se neměnily; M6 šifrování P: zůstává
  **UNKNOWN**.
- Produkční inventář Storage má historicky 0 objektů; syntetický Storage
  round-trip je oddělený důkaz, nikoli skutečná obnova archivu. PAT byl odvolán,
  ale jeho historické použití je **UNKNOWN**. Přesný `CI / verify` a Auth/Storage
  post-restart smoke jsou PASS na kódovém SHA výše. Vercel pro stejný SHA skončil
  `CANCELED by Ignored Build Step`; platný Preview neexistuje. Owner-only full
  recovery, nezávislé G-03 review, provozní nastavení a incidentní rozsah zůstávají
  otevřené. T035 je **PARTIAL / BLOCKED**; `READY FOR OWNER MERGE REVIEW` neplatí.

## Předchozí stav integrační brány (před G-03 remediation)

- PR #72 je otevřený draft nad `main` `46948211e3798db187108168afe75ca4256703b3`.
  Větev `codex/t035-technical-integration` integruje kandidáty PR #71 (Next.js a
  závislosti) a #70 (ACL migrace). PR #70 a #71 zůstávají otevřené drafty s
  překryvem souborů; rozhodnutí o jejich uzavření nebo označení za nahrazené
  náleží vlastníkovi. Implementační SHA ověřené v CI je
  `5928479f911fabcfa095ff38e8b27cc61bc7df8d`;
  PR #72 zůstává Draft/Open. Merge, produkční migrace ani deployment nejsou schváleny.
- Opakovatelný bezplatný Supabase staging je čistý lokální stack v GitHub
  Actions nad verzovanými migracemi a syntetickým seedem. Izolovaný M6 scratch
  na P: navíc ověřil ACL migraci a rollback nad kopií skutečného DB archivu;
  není to cloudový staging ani kompletní Auth/Storage recovery. Cloudový účet
  má pouze produkční větev `main`. Vercel Preview má `SITE_URL`, ale žádné
  `NEXT_PUBLIC_SUPABASE_*` ani `POSTGRES_*`, takže zůstává od DB odpojené.
- Vercel SSO ochrana platí pro všechna nasazení. Poslední přímé UI ověření
  30. 11. ukazovalo Ignore Build Step `exit 0` / „Don’t build anything“; běžné
  Git buildy přeskakuje.
  Projektové nastavení se nezměnilo. Pro předchozí dokumentační SHA
  `1e5a4afb9fe4034570ca4cfb129565943ffe6324` vzniklo přesné Preview
  jednorázovým per-deployment override a dosáhlo READY. Nepřihlášený HEAD
  skončil HTTP 302 na `vercel.com/sso-api`; bypass nebyl použit. Při dalším
  posunu PR head ověřit příslušné nové SHA.
- CI `46540830259` na předchozím dokumentačním SHA
  `1e5a4afb9fe4034570ca4cfb129565943ffe6324` skončilo **PASS**. Prošlo
  formátování, lint, typecheck, unit/component, dependency a secret kontroly,
  databázové/RLS testy, Storage/PostgREST smoke, buildy a všechna E2E včetně
  T029 Preview smoke. Screenshoty a schema snapshoty jsou uloženy mimo repo v
  `[local path withheld: ci-run-46540830259]`.
  Každý další posun PR head vyžaduje nové ověření přesného SHA.
- Na implementačním HEAD `5928479f911fabcfa095ff38e8b27cc61bc7df8d` skončilo
  [CI / verify `46569333847`](https://github.com/VTCREATIVEstudio/SPARTA-Sosnov-/actions/runs/46569333847)
  **PASS**: format, lint, typecheck, unit/component, dependency/secret kontroly,
  buildy, DB/RLS, Storage, všechna E2E a syntetické PostgREST kontrakty **6/6**.
  Aktuální [Auth/Storage readiness `46569333702`](https://github.com/VTCREATIVEstudio/SPARTA-Sosnov-/actions/runs/46569333702)
  také **PASS**. Plná syntetická PostgreSQL/Auth/Storage restore job zůstala
  **SKIPPED** bez owner-only labelu; přesné limity uvádí T035 runbook.
- Recovery výsledek je **SCOPE-LIMITED PASS**; úplný produkční recovery zůstává
  neověřený. M5 zůstává nedotčenou obnovou `--no-owner --no-acl`. Z její zastavené
  PGDATA kopie vznikl M6 na P: (`71 759 287` bajtů, 1 777 souborů), bez sítě a
  portů, s archivem pouze read-only. Po migraci a rollbacku je M6 kontejner
  zastaven; jeho zachovaná PGDATA má 1 779 souborů / 73 068 361 bajtů. M6
  obsahuje aplikační baseline pro
  31 tabulek, 31 sloupcových ACL, 1 sekvenci, 9 funkcí a šest `postgres`
  default ACL záznamů; databáze a `public`/`private` schema vlastníci i ACL se
  srovnaly se zdrojem. Kandidátní migrace prošla a 22/22 pgTAP kontrol prošlo. Snapshotový
  rollback vrátil normalizované vlastníky, grantory, práva a default ACL přesně
  na produkční baseline; textové pořadí raw ACL se může lišit. M6 ponechal
  platformní role/memberships/default ACL bez replaye: 14 rolí/21 členství
  proti produkčním 16/25. Detail: [T035 runbook](docs/T035_FINAL_INTEGRATION_RUNBOOK.md).
- Auth služba ani syntetické přihlášení proti obnovenému archivu se netestovaly.
  Aktuální CI readiness ověřila login/logout syntetické identity po restartu
  izolovaných služeb, upload/download private Storage bajtů s SHA-256 a
  anonymní zamítnutí; netestuje RLS/Auth nad obnoveným archivem ani po ACL
  migraci/rollbacku. Produkční Storage obsahuje 0 objektů; backup manifest také 0,
  proto je produkční byte round-trip **N/A**. Syntetický CI restore
  [42705680867](https://github.com/VTCREATIVEstudio/SPARTA-Sosnov-/actions/runs/42705680867)
  ověřil oddělená syntetická DB/Auth/Storage data, nikoli obnovu produkčních
  Auth/Storage dat.
- Ověřený účetní token `SPARTA-T031-DB-TEST` zůstává v aktuálním UI nepřítomný;
  historické odvolání je potvrzené. Rozsah použití před odvoláním je UNKNOWN:
  dostupné logy jej nedokládají a Supabase Free neposkytuje Platform Audit
  Logs. Nezávislý G-03 review, provozní přijetí zátěže a kontrola uniklých hesel
  zůstávají otevřené; Free tarif se neměnil.
- Šest testů veřejných Supabase kontraktů zůstává přeskočeno v obecném unit/
  component běhu bez vzdáleného datasetu, ale samostatný závěrečný CI krok je na
  syntetickém datasetu skutečně spustil: **6/6 PASS**. Tím je odstraněna mezera
  integračního pokrytí; skutečné produkční obsahové dotazy ani identita klubu se
  tím netestují.
- GitHub API vrací 403 pro privátní branch protection/rulesets, takže vynucení
  `CI / verify` zůstává UNKNOWN. Supabase má jen produkční projekt; aktuální
  obraz Integrations neukázal GitHub migration trigger a `Deploy to production`
  zůstává UNKNOWN. Produkční migrace končí `20261009210000`; T031 kandidát se
  nenasadil. Vlastník má ověřit tyto přepínače i Vercel build/production
  nastavení.
- Produkční pořadí zůstává: přesný `main`/PR SHA a CI; fresh backup; read-only
  baseline; schválené recovery; oddělené owner rozhodnutí o G-03, merge,
  migraci a deploymentu. T035 má scope-limited PASS pro aplikační ACL rehearsal,
  current-head CI a restartovou Auth/Storage readiness; úplný restore, login po
  ACL migraci/rollbacku, provozní nastavení a G-03 zůstávají otevřené. T035 je
  **PARTIAL / BLOCKED**; `READY FOR OWNER MERGE REVIEW` ani
  `READY FOR FEATURE DEVELOPMENT` neplatí.

## MASTER 01 / T035 — integrační kandidát, 1. 12. 2026

- T035 přidává veřejné routové/responzivní Preview smoke testy a ukládání
  vizuálních screenshotů jako artefaktů s jednodenní retencí. Opravil také
  chybějící H1 v chybových stavech článku a galerie.
- Produkční baseline je načtená pouze SELECTy; detailní ACL snapshot není
  součástí commitu. SQL dotaz lze znovu spustit pro audity; nepoužívat jej pro
  slepý replay platformních rolí. M6 scratch rehearsal nyní prošla migrací i
  snapshotovým rollbackem pro aplikační ACL; úplná DB/Auth/Storage parity
  zůstává neprokázaná. T035 runbook stanovuje přesný scope a limity.
- Dne 30. 11. byly znovu porovnány SHA-256 osmi společných souborů obou
  připojených šifrovaných kopií: shoda. Storage v okamžiku zálohy obsahoval
  nula objektů; obnova souborových dat Storage tím není prokázána.
- Ruční cleanup návod pro přesně vymezený M5 kontejner a scratch složku zůstává
  v T031-RB-10. Nesmí se mazat žádný backup soubor, kopie Q:, jiný kontejner,
  volume ani nadřazený běhový adresář.

### Podklad pro MASTER 02

Veřejné routy již pokrývají homepage, klub, kontakt, týmy, hráče, zápasy,
tabulku, statistiky, novinky, galerie a partnery. Následující práce má navázat
na jediný existující PostgreSQL model, stávající public DTO, RLS, Storage a
offline intake; nesmí stavět alternativní app ani domýšlet obsah. První kroky
po integraci: (1) uzavřít technické bezpečnostní a recovery brány, (2) získat
klubem schválené zdroje, texty, fotky a práva, (3) dokončit řízený public MVP
content intake a QA, (4) přijmout veřejné MVP a teprve po nové autorizaci začít
F5-P01, následně Auth P02 a admin/F3 P03 podle [závislostního plánu](docs/T029_TO_F5_DEPENDENCIES.md).
Skutečná data, upload, CMS, formulář ani redesign nejsou tímto kandidátem
implementovány. Fotografie a loga vyžadují doložená práva; nepodložené sportovní
výsledky/statistiky zůstanou v bezpečném prázdném stavu.

## Ověřený stav — T031-SEC-04, 28. 11. 2026

- [Draft PR #70](https://github.com/VTCREATIVEstudio/SPARTA-Sosnov-/pull/70)
  přidává jedinou konsolidovanou databázovou ACL migraci z aktuálního `main`
  (`46948211e3798db187108168afe75ca4256703b3`). Implementační commit
  `e636a66c8edbbdb5f6ec62f2adb5b66768c26da3` zachovává bezpečnostní kontrakty
  T031-SEC-04. PR zůstává **Draft / REVIEW**; merge není schválen.
- Exact-head CI běhy
  [46153157292](https://github.com/VTCREATIVEstudio/SPARTA-Sosnov-/actions/runs/46153157292)
  pro implementační SHA a
  [46154192356](https://github.com/VTCREATIVEstudio/SPARTA-Sosnov-/actions/runs/46154192356)
  po první dokumentační aktualizaci **PASS**, včetně produkčních buildů,
  databázových testů, 12→13 migračního snapshotu a Playwright E2E (49 testů).
  Přesný výsledek pro aktuální HEAD je veden v kontrolách [Draft PR #70](https://github.com/VTCREATIVEstudio/SPARTA-Sosnov-/pull/70).
- Izolované syntetické ověření: **99/99 pgTAP PASS**, fail-closed a rollback
  scénáře prošly; globální service-role přímé default ACL zůstalo byte-identické.
  Lokální lint, typecheck, unit testy, DB lint/advisors a secret scan prošly.
- Lokální build/E2E byly omezeny Codex bezpečnostní bránou kvůli hlášené
  moderate advisory v Next.js `16.4.2`; GitHub CI build a E2E na témže SHA
  prošly. Závislosti nebyly automaticky aktualizovány.
- Produkční Supabase migrace, merge a deployment se neprovedly a zůstávají
  mimo rozsah. Produkční obnova je nadále **BLOCKED / NOT VERIFIED**.
  Podrobné ACL dopady a acceptance evidence: [T031-SEC-04](docs/T031_SEC_04_CONSOLIDATED_DATABASE_SECURITY.md).

## Produktový scope B — rozhodnutí vlastníka 10. 11. 2026

Vlastník výslovně schválil **postupné veřejné MVP (varianta B)** a změnu release kritérií. [Rozhodnutí, obsah první vlny a povinné brány](docs/T029_SCOPE_REVIEW_VARIANT_B.md). Dokumentační promítnutí je v ticketu T029-SCOPE-REVIEW **REVIEW**, dosud není release GO. Úplný sportovní import T031-03 zůstává **data BLOCKED / can_apply: false**; T029 **BLOCKED** kvůli bezpečnosti, obnově, provozu, Preview a obsahu skutečně vybrané první vlny. Historická tabulka 9. 11. a všechny FAČR detaily nejsou samy o sobě blokací částí webu, které je nezobrazují.

**Výchozí main:** `dfb1fde1ee56443d614127712ff05544c24285de` ([PR #66](https://github.com/VTCREATIVEstudio/SPARTA-Sosnov-/pull/66) MERGED). Post-merge CI podle [běhu 42829514020](https://github.com/VTCREATIVEstudio/SPARTA-Sosnov-/actions/runs/42829514020) PASS. Vercel nové Production nasazení pro merge #66 eviduje jako CANCELED; dřívější READY na `c6e691e`. Níže uvedený snapshot zachovává historické datum.

## Ověřený stav — 10. 11. 2026

- **GitHub:** [PR #65](https://github.com/VTCREATIVEstudio/SPARTA-Sosnov-/pull/65)
  je **MERGED**. Squash SHA `4cab8eb9bb7f60f195e37962e77f7efd0eda5aa0`
  je výchozí `origin/main` pro T031-03. Post-merge
  [CI / verify 42814969586](https://github.com/VTCREATIVEstudio/SPARTA-Sosnov-/actions/runs/42814969586)
  na tomto SHA prošlo.
- **Vercel Production (evidence z T031-DOC-01):** poslední READY deployment je na `c6e691e` a
  ukazuje na něj alias větve `main`. Deployment `e1886d4` je **CANCELED**
  (Ignored Build Step). Projektový alias `sparta-sosnova.vercel.app` míří na
  starší `ad11772`. Nasazení a aliasy se ověřují odděleně.
  [Production READY](https://vercel.com/vaclav2/sparta-sosnova/79bpDR6hBVSfT6FUeP6Z3iNFaHsM),
  [CANCELED](https://vercel.com/vaclav2/sparta-sosnova/4yYJVhKgbwkW4nm8RCPPtBowBU3A),
  [deployment projektového aliasu](https://vercel.com/vaclav2/sparta-sosnova/96RXVcZCXUgZjfnCmK9nRXbWY8bS).
- **T031 M4 — VERIFIED PASS:** jediný schválený
  [syntetický restore 42705680867](https://github.com/VTCREATIVEstudio/SPARTA-Sosnov-/actions/runs/42705680867)
  prošel na `d783bf7b0e98a504b0b18d81b07f460864c4654d`. Oddělený syntetický
  zdroj a restore cíl měly porty publikované jen na loopbacku. Test ověřil
  PostgreSQL schéma, data, role, granty, RLS, policies, triggery a migrace.
  Ověřil také Auth lookup, přihlášení a odhlášení, privátní Storage bajty a
  metadata, odmítnutí anonymního stažení, SHA-256 manifest před i po obnově
  a úklid běhových prostředků. Pozdější omezené sondy a CI mají vlastní
  rozsah. [Průběh M0–M5 a důkazy](docs/T031_RECOVERY_GITHUB_ACTIONS.md).
- **Produkční obnova — BLOCKED / NOT VERIFIED.** M4 použil výhradně syntetická
  data v GitHub Actions. Úplná vzdálená záloha a obnova DB/Auth/Storage
  zůstávají otevřené. Externí offline kopie byla naposledy evidována jako
  PENDING. Lokální Docker ani stav trezoru se v T031-DOC-01 znovu neověřovaly.
- **T029 — BLOCKED.** Otevřené jsou brány úplné obnovy, bezpečnosti, zdrojů
  a schválení konkrétní dávky, Preview a vydání. `T031-GATE-01` označuje pouze
  pracovní auditní checkpoint. Formální stav práce vede
  [registr ticketů](docs/TICKETS.md) a [completion roadmap](docs/audit-2026/COMPLETION_ROADMAP.md).
- **T031-03 — REVIEW / data BLOCKED.** Samostatný kontrakt tabulky v1 a
  offline report pro 26 zápasů, 14 řádků a tři partnery čekají na review.
  Zůstávají otevřené primární důkazy FAČR, pásmo snapshotu, cílové vazby
  a schválení dávky. [Ticket a evidence](docs/T031_03_SEASON_CONTRACT.md).

### Historická diagnostika před syntetickým restore M4

Následující transportní běhy a stavové poznámky popisují předchozí diagnostiku
před dokončením M4. Jejich tehdejší blokace byla v tomto úkolu překonána
syntetickým během 42705680867; současný stav je uveden výše.

Samostatný PR-only syntetický PostgreSQL/Auth/Storage backup/restore workflow
vznikl ve větvi `codex/t031-recovery-github-actions`. Tehdy poslední plný recovery run
[`42669111871`](https://github.com/VTCREATIVEstudio/SPARTA-Sosnov-/actions/runs/42669111871)
na HEAD `df6e149a7a18e517759424bd14f91792592a7325` obnovil PostgreSQL,
snapshot a schema fingerprint, poté selhal na Auth admin lookupu
(`TypeError fetch failed`, `EPIPE`, `errno=-32`, `syscall=write`). Storage fáze
se nespustila.

Omezený Auth transportní A/B run
[`42677320031`](https://github.com/VTCREATIVEstudio/SPARTA-Sosnov-/actions/runs/42677320031)
na kódu `63b18ca96795fb9b0e6adc61e44e634d063c5066` prokázal, že po restartu
přímý Auth `/health` vrátil HTTP 200, zatímco host loopback timeoutoval
(`ETIMEDOUT`) a interní Kong odmítl spojení (`ECONNREFUSED`); další vzorek
vrátil HTTP 200 na všech třech cestách. Syntetický admin lookup i heslové
přihlášení následně vrátily HTTP 200, sign-out HTTP 204. Výsledek podporuje
hypotézu přechodné nepřipravenosti Kong/host cesty; nepotvrzuje však interní
příčinu původního `EPIPE`. Oprava používá čerstvá HTTP spojení, omezené
čtecí vzorkování a jednorázové Auth API ověření bez explicitního retry.
Cílené transportní/SDK regresní testy prošly 20/20.

Auth-only běh [`42679132716`](https://github.com/VTCREATIVEstudio/SPARTA-Sosnov-/actions/runs/42679132716)
po restartu ukázal, že interní Kong i přímý Auth vracely HTTP 200 a služby byly
healthy, zatímco host loopback v posledním vzorku stále timeoutoval
(`ETIMEDOUT`). Následná změna v PR #64 proto přidává do hlavního restore
časově omezenou HTTP readiness kontrolu host/Kong endpointu bezprostředně před
Auth lookupem a směruje skutečné Auth požadavky `supabase-js` přes fresh-socket
transport; Storage zůstává na nativním fetchi. Cílená lokální sada po této
změně prošla **23/23**. Kompletní restore po této změně neběžel; po pushi
automaticky proběhl Auth-only run
[`42684709252`](https://github.com/VTCREATIVEstudio/SPARTA-Sosnov-/actions/runs/42684709252).
CI regresní sada v něm prošla a plný restore job byl **SKIPPED**. Readiness sonda
po restartu v 2,351 s zaznamenala host `ECONNRESET`, Kong `ECONNREFUSED` a
přímý Auth HTTP 200; v 5,336 s host `ETIMEDOUT`, zatímco Kong/Auth vracely HTTP
200; v 9,514 s host stále `ETIMEDOUT`, Kong/Auth HTTP 200 a oba kontejnery byly
healthy. Host API nedosáhlo HTTP readiness v omezeném okně. Integrovaná gate
proto správně zůstává fail-closed před Auth lookupem. Příčina níže v síťové
vrstvě zatím není určena; kompletní restore ani DB/Auth/Storage parita se
netestovaly.

V této etapě byly Storage bajty a metadata po obnově **NOT TESTED** a
syntetická obnova **PARTIAL / BLOCKED**. PR #64 byl tehdy Draft a plný job
byl při A/B běhu **SKIPPED**. Produkční export, migrace a nasazení se
neprováděly. Původní Docker kontejnery, volumes a VeraCrypt trezor zůstaly
nedotčené. Externí offline kopie byla vedena jako **PENDING**.

## Historický auditní stav — 8. 11. 2026

`origin/main` byl ověřen na `ad11772e84afbdc6dd31c9445feb669757e0c313`.
CI [`40125401186`](https://github.com/VTCREATIVEstudio/SPARTA-Sosnov-/actions/runs/40125401186)
skončilo SUCCESS na tomto přesném SHA. GitHub recheck potvrdil otevřenou
Issue [#58](https://github.com/VTCREATIVEstudio/SPARTA-Sosnov-/issues/58), draft
PR [#51](https://github.com/VTCREATIVEstudio/SPARTA-Sosnov-/pull/51) a
[#52](https://github.com/VTCREATIVEstudio/SPARTA-Sosnov-/pull/52) se stavem
`DIRTY` a draft PR [#59](https://github.com/VTCREATIVEstudio/SPARTA-Sosnov-/pull/59)
se stavem `CLEAN`. PR #56/#57 přinesly T033 změny do main.

**T029 zůstává BLOCKED.** Provozní evidence Supabase/Vercel z 2. 11. 2026 není
nově ověřena tímto záznamem. Podmínky uzavření jsou v
[Master auditu](docs/audit-2026/MASTER_AUDIT_2026.md),
[Master checklistu](docs/audit-2026/MASTER_CHECKLIST.md),
[Gap registru](docs/audit-2026/GAP_REGISTER.md),
[Release readiness](docs/audit-2026/RELEASE_READINESS.md) a
[Completion roadmap](docs/audit-2026/COMPLETION_ROADMAP.md).

Tento audit a následující provozní snapshot zachycují stav k uvedeným datům.

**Stav při auditu:** T019–T028 implementačně DONE; T029 BLOCKED; T030-REWORK DONE; T031-01/02 DONE v omezeném rozsahu; T031-RB-01/RV-01 BLOCKED; T032 DONE; T033 DONE; T034 REVIEW / draft PR #59
**Datum auditu:** 8. 11. 2026. Podkladový provozní snapshot Supabase/Vercel je z 2. 11. 2026.

## Historický provozní snapshot — 24. 10. 2026

- **Aktuální `origin/main` ověřený 24. 10. 2026:**
  `4c2bb58c4f55172056bbcf83dce7ed98ce3b050c` (squash merge PR #56).
  PR CI `40123030355` na HEAD `0358dad50e7076a9cdd9f8334d532da50169418e`
  skončilo SUCCESS. Post-merge CI `40124231646` se ověřuje samostatně;
  předchozí post-merge `40122337925` na `ad724a3` skončilo SUCCESS.
  Tyto běhy ověřují kódový CI
  gate, nikoli věrnost lokálního restore, vzdálený backup nebo vydání MVP.
  PR #49 aktualizovalo produkční závislost Zod z `4.4.3` na `4.6.7`
  kvůli high advisory `GHSA-mrhx-c7xc-m3w5`; explicitní limity
  nedůvěryhodných kolekcí zůstávají samostatným validačním požadavkem.
  Dřívější PR #45 (squash `bf3695e3548b91521ddc0b1c08d46ed4dc8dedb8`)
  opravilo vývojové závislosti; jeho post-merge CI `39976556027` bylo **SUCCESS**.
  T032 je **DONE**. Toto není schválení produkčního vydání;
  T029 zůstává **BLOCKED**.
- **T029-ENV-04/05:** existující GitHub/Vercel/Supabase propojení bylo
  read-only ověřeno. Po následném schválení oprav byl obnoven alias
  `sparta-sosnova.vercel.app` na existující READY deployment z PR #53.
  Autentizované HTTP kontroly homepage, 11 veřejných tras, robots a sitemap
  prošly; ochrana všech deploymentů zůstala zapnutá. Nový kód Preview
  odděluje origin od Production a blokuje indexaci; skutečné Preview
  prošlo browserovým QA při 320/390/768/1440 px, bez chyb konzole.
  PR #54 je sloučené; nový produkční deployment na merge SHA je READY
  a autentizovaný HTTP smoke canonical/robots/sitemap je PASS.
  Post-merge CI je PASS, T029-ENV-05 **DONE**. T029-QA-02 nyní doplňuje
  Next.js 16 scroll deklaraci a aktuální provozní evidenci; lokální
  foundation E2E 8/8 PASS a PR CI PASS. PR #55 je MERGED, post-merge CI
  `40122337925` je SUCCESS; T029-QA-02 je DONE. Starý QA worktree se nemění.
  T033-ENV-01 přidává public/elevated key guard v runtime i před bundlováním,
  bezpečné API originy a negativní canary testy; lokálně 351 unit PASS,
  Preview 2/2 a T024 fixture 10/10 PASS. PR #56 je MERGED; produkční
  deployment `dpl_3H6rM8hzVtFJVFTnsX9iYhVtkZja` je READY na merge SHA.
  T033-UI-01 doplňuje aktivní sekci navigace na detailech novinky a galerie
  podle T033-016 bez změny designu. Lokálně 357 unit PASS / 6 SKIP,
  novinky 4/4, galerie 4/4 a foundation 8/8 E2E PASS; stav **REVIEW**.
  Detail: `docs/T033_DETAIL_NAVIGATION.md`.
  Serverový secret, skutečná média a úplná recovery evidence nejsou tímto
  výsledkem ověřeny. Detail: `docs/T029_ENV_CONFIGURATION.md`. Níže uvedené
  starší tvrzení o nenalezeném hostingu je historický snapshot.
- **Historická diagnostika před PR #45:** následující starší CI a provozní
  snapshoty zachycují tehdejší stav; nelze je považovat za aktuální HEAD.

- Tehdejší GitHub `main` ukazoval na `c8c6661e50415c5bc43115d8d73f58c6de958429`
  (merge dokumentačního PR #42). CI run `39890007172`, attempt 1, selhal v
  kroku T024 na `EADDRINUSE 127.0.0.1:54330` po předchozích obecných E2E
  `48/48 PASS`. Attempt 2 na stejném SHA skončil **SUCCESS**, včetně T024
  `10/10` a navazujících T025–T028. Portová kolize se tedy při opakování
  nereprodukovala; log ani neúspěšný upload diagnostiky neurčily PID/proces,
  který port před startem T024 držel. Detail: `docs/T029_CI_01_DIAGNOSTICS.md`.
- Oba CI attempty zároveň zalogovaly hydration mismatch na `/hraci` v
  `PlayersContent`. Rozdíl odpovídá existujícímu E2E testu, který hned po
  `page.goto()` přepisuje server-renderovaný `<h3>` dlouhým textem `M`; nejde
  o reprodukci chyby při běžném vykreslení stránky. T029-CI-01 tuto testovou
  mutaci nahrazuje kontrolou wrapping CSS kontraktu bez změny aplikační logiky.
- PR #43 (T029-S1) bylo sloučeno 23. 10. 2026 do tehdejšího `main` na
  `4910c1496e69525dccaef73555cd3c09de13f88c`; jeho post-merge CI / verify běh
  `39886445240` na přesném SHA skončil **SUCCESS**. Včetně kroku
  `npm audit --omit=dev --audit-level=high`, který uvedl `found 0 vulnerabilities`,
  a všech veřejných E2E scénářů. PR #43 aktualizovalo Next.js a
  `eslint-config-next` z `16.3.8` na `16.4.2`; nejde o důkaz deploymentu.
  Instalace CI zároveň nahlásila 8 HIGH a 2 MODERATE nálezy v celé dependency
  tree (včetně vývojových nástrojů); uvedený PASS se vztahuje pouze na produkční
  závislosti, nikoli na audit celé dependency tree.
- Před opravou PR #42 běhy `39883481617`, `39883687373` a `39883927265`
  (**poslední na HEAD `63ab5b68781ab7ada5fb3b9ea534c13e26a808a8`**) selhaly
  na dependency auditu kvůli kritickému advisoriu pro Next.js `16.0.0–16.4.0`.
  Jde o historický výsledek před PR #43. Běh `39886445240` je současný post-merge
  software/security důkaz; nepředstavuje produkční audit ani release approval.
- PR #41 sloučilo T031-02 jako read-only exporter snapshotu v2 do `main`.
  T031-02 je **DONE**; exportér není importer ani úplná záloha. Živý export,
  import, upload a deployment se v tomto auditu neprováděly.
- GitHub API pro `main` vrátilo `protected: false`, současně
  `protection.enabled: true` a prázdné povinné status checks. Přímé čtení branch
  protection vrátilo 403 „Resource not accessible by integration“; endpoint
  rulesets vrátil 403 s informací, že privátní repo na aktuálním plánu tuto
  funkci nemůže použít. Skutečné vynucování pravidel je **UNKNOWN**; nic nebylo
  změněno.
- Supabase `Web_SPARTA_Sosnova` (`gugowshjjaooxfpagmje`, `eu-west-1`) je
  **ACTIVE_HEALTHY**, PostgreSQL 17.6. Read-only historie obsahuje 12 migrací,
  včetně `20261009210000_f4_restrict_anon_public_columns`.
- Read-only `has_column_privilege` vrátilo `false` pro všech 12 interních F4-01
  sloupců. Aktuální anonymní tabulkové zápisy nebyly uděleny. F4-01 se
  neopakuje; její starší stav P1 je historický.
- Počty v Supabase: zápasy 0, články 0, galerie 0, položky galerií 0,
  partneři 3, nastavení 1, týmy 1, hráči 36. Buckety `club-public` (public) a
  `club-originals` (private) mají oba 0 objektů.
- Dávka obsahu v4 nebyla nalezena v repozitáři ani prohledané klubové záloze.
  Schválení obsahu a fotografických práv zůstává neověřené.
- V připojeném Vercel účtu není projekt SPARTA; nalezený `de-asistent` s webem
  nesouvisí. To nevylučuje hosting u jiného poskytovatele. Hosting, preview,
  produkční env, doména, DNS a TLS zůstávají **UNKNOWN/BLOCKED**.
- **T031 lokální sandbox — dílčí kontrola (nikoli kompletní restore PASS):**
  Lokální manifest uvádí export `sparta-sosnova` a import do izolovaného
  `sparta-sosnova-restore`. Read-only porovnání z 23. 10. 2026 doložilo
  oddělené PostgreSQL instance, shodné počty řádků 70 tabulek, stejné
  sloupcové podpisy a stejné obsahové hashe 68 tabulek (rozdíly ve dvou
  interních migračních evidencích). Obnova při ověření nebyla znovu spuštěna.
  T031-RV-01 dne 24. 10. doplnilo read-only katalogové porovnání: v restore
  chybí pět Storage policies, trigger `auth.users.on_auth_user_created` a
  migrační schema/tables. Restore má navíc anon DML granty na všech 31 public
  tabulkách (zdroj nemá žádné). Sandbox-only audit_log RLS probe potvrdil
  blokaci anon čtení/zápisu na syntetickém řádku; změny byly rollbacknuty a
  testovací sequence vrácena na původní hodnotu. Tyto rozdíly znamenají
  **BLOCKED / NOT VERIFIED** pro úplnou lokální obnovu. Detail:
  `docs/T031_LOCAL_RESTORE_SANDBOX.md`.
- Úplná vzdálená záloha a kompletní restore test (včetně Auth/Storage souborů)
  nejsou doloženy. Exportér T031-02 sám není náhradou plné zálohy.
- Supabase Security Advisor hlásí veřejně volatelnou `SECURITY DEFINER` RPC
  `get_public_matches` a vypnutou ochranu proti uniklým heslům. První nález
  vyžaduje finální review veřejného RPC kontraktu; druhý musí být vyřešen před
  zpřístupněním Auth/adminu, který je mimo MVP.
- T029 zůstává **BLOCKED** kvůli schválenému obsahu a médiím, dávce v4, hostingu,
  záloze a ověřené obnově, preview, finální bezpečnostní a release QA.
  Tento snapshot není release approval.
- **T032 / bezpečnostní závislosti — DONE:** PR #45 (`codex/security-dependencies-audit`)
  bylo squash-mergeováno do `main` 23. 10. 2026 jako
  `bf3695e3548b91521ddc0b1c08d46ed4dc8dedb8` z ověřeného PR HEAD
  `854621ad8d52b944367c723abf8d5f8eb934be14`. Finální PR CI
  `39973729179` i post-merge push CI `39976556027` skončily **SUCCESS**.
  Plný i produkční `npm audit` mají **0 nálezů** dle ověřeného PR reportu.
  Změny zasáhly pouze `package-lock.json` a 4 dokumentační soubory.
  Čtyři rozpracované QA úpravy zůstaly v samostatném worktree beze změny.
  Ověření vzdálené zálohy, restore, hostingu a preview není součástí T032;
  T029 proto zůstává **BLOCKED**.

## 1. Aktuální fáze

- F0: **COMPLETE**
- F1: **COMPLETE**
- F2: **COMPLETE** — databáze, migrace, RLS, seed, vzdálený audit a Quality Gate dokončeny.
- Krok 4 / T014: **DONE** — sloučeno přes Pull Request #5 v commitu `2ae12fc`;
  PR CI `33900383427` a post-merge CI `33902754326` jsou PASS.
- F3: **IN PROGRESS** — T015 brand baseline a T016 public-only část jsou dokončené.
  Schválený public-only F3 gate je **COMPLETE** a odemyká zrychlený F4 veřejný
  MVP; plný F3 zůstává otevřený kvůli odloženému admin shellu a formulářovým
  primitives.
- Administrace/CMS, upload médií, kontaktní formulář, analytika a pokročilé funkce
  jsou odloženy po zrychleném veřejném MVP launchi.
- F4: **IN PROGRESS** — T017 homepage, T018 post-merge hardening, T020 klubové
  a kontaktní stránky, T021 veřejné týmové stránky, T023 veřejné hráčské stránky
  a T024 veřejné zápasové stránky jsou dokončené a součástí `main`. T024 prošlo
  finálním PR CI i post-merge CI; schválené T018 a T024 databázové změny jsou
  vzdáleně nasazené a ověřené.
- Pokračujeme dokončením F4 **Public MVP**. Implementace T025 `/tabulka` a
  `/statistiky` je součástí `main`; PR #27 byl squash-mergeován jako
  `46b804dc2338323de23a638e92456b312b1bb417` a post-merge CI / verify run
  `36516121006` nad přesným SHA skončil **SUCCESS**. CMS/admin, upload UI,
  kontaktní formulář a analytika zůstávají odloženy až po public MVP launchi.
- T025 používá `standing_entries.position` jako autoritativní pořadí a
  `standing_entries.points` jako oficiální body. `goal_difference` generuje DB
  jako `goals_for - goals_against`; tabulka se nesmí rekonstruovat z `matches`.
  Statistiky se zobrazí pouze z ověřeného autoritativního zdroje, jinak stránka
  `/statistiky` použije pravdivý empty state. Nový statistický model vyžaduje
  samostatné schválení.
- Další pořadí F4 Public MVP je T026 Public News → T027 Gallery →
  T028 Partners → F4 Public MVP Final Quality Gate → launch. T026 bylo
  squash-mergeováno přes PR #29 jako
  `e42f3ea9167a2e486b670c1cead2a399eb09fdae`; post-merge CI `37964481541`
  na přesném SHA skončilo **SUCCESS**. T026 je **DONE**.
- T027 Public Gallery je **DONE**. PR #30 bylo sloučeno jako
  `45a478974bf7a40a973a4a5a489ab2bde20e870c`; post-merge CI `37978406545`
  nad přesným merge SHA skončilo **SUCCESS**. Kontrakt a evidence:
  `docs/T027_PUBLIC_GALLERY.md`. Bez DB/RLS změn, CMS, uploadu, vazby článek–galerie
  a lightboxu.
- T028 Public Partners je **DONE**. PR #31 bylo squash-mergeováno jako
  `3cfe94b9d99d3509cf93ea7b510ce2948c715e3c`; post-merge CI
  `37981876443` na přesném SHA skončilo **SUCCESS**. Evidence:
  `docs/T028_PUBLIC_PARTNERS.md`. V rámci T028 neproběhl produkční deployment.
- T029 F4 Final Quality Gate zůstává **BLOCKED**. PR #32 bylo sloučeno jako
  `cecb5a9ce7e76dc99fc5d1b66a29398c115111f6`; post-merge CI
  `38012602877` nad tímto SHA skončilo **SUCCESS**. Původní porovnání proti
  11-migrační baseline a kandidátní F4-01 grant delta jsou historická evidence.
  Read-only produkční postflight z 10. 10. 2026 od 02:52 UTC doložil F4-01
  v migrační historii 12/12, zákaz anon `SELECT` pro všech 12 interních sloupců
  a zachování 31 veřejných sloupců; 12 negativních a 7 veřejných PostgREST
  kontrol prošlo. Log Supabase doložil automatické produkční nasazení migrace
  10. 10. 2026 v 01:18:08 UTC po merge PR #32. F4-07: vypnutí automatického
  `Deploy to production` potvrdil vlastník 10. 10. 2026, stav je
  **MITIGATED / OWNER-CONFIRMED**; aktuální nastavení nebylo nezávisle znovu
  přečteno. Historickou evidenci převzatou z PR #33 uchovává
  `docs/T029_F4_01_DEPLOYMENT_RUNBOOK.md`; tento záznam shrnuje postflight
  z 10. 10. 2026. Novější read-only kontrolu z 23. 10. uvádí snapshot výše.
  Chybějící schválený obsah a média,
  prázdné Storage buckety při postflightu, hosting/env/doména a zbývající
  release kontroly nadále blokují T029. Linked CLI při uvedeném ověření vracelo
  403 při historické kontrole; před každým případným migračním krokem zůstává
  nutný nový preflight.
- T030-REWORK je **DONE** přes PR #36, sloučené jako
  `ae263d958aef36aa7878253adb9b9d833fff65ff`; post-merge CI
  `38048737262` nad přesným SHA skončilo **SUCCESS**. T030 zůstává offline
  plánovačem bez importu, uploadu a produkčního oprávnění. Historie review
  a dokončené opravy je v `docs/T030_CONTENT_INTAKE_PLANNER.md`.
- T031-01 offline exportní kontrakty jsou **DONE**. PR #39 byl squash-mergeován
  do `main` jako `f8bcd3d0c761ff28772f67a37c1959785f5c972c`; post-merge CI
  `38115531619` nad přesným SHA skončilo **SUCCESS**. T031-02 je **DONE** přes
  PR #41, merge SHA `f55da7cea2471a72b16a2eca755003c1cd4da0b4`; poslední CI
  `38153911268` nad přesným SHA skončilo **SUCCESS** 11. 10. 2026. Jde o
  historický běh. Exportér zůstává read-only; živý export, upload, import ani
  zápis neproběhly.
- CMS/admin, upload UI, kontaktní formulář a analytika zůstávají odloženy až po
  Public MVP launchi.
- Vazba článek–galerie není součástí MVP. `gallery_id` ani jiná nová vazba se
  nepřidává; T027 využívá pouze stávající galerie a jejich média.
- Git / CI / T019: **DONE** — Pull Request #14 byl schváleně squash-mergeován
  jako `02343e2b3a5c147ce8c08fa0080e0338b8b8d236`; post-merge CI
  `34111617820` na `main` je **PASS**. SHA pinning je zapnutý a ruleset
  `SPARTA SOSNOVÁ` targetuje defaultní větev `main`.

## 2. Source of truth

- Autoritativní větev: `main`
- Dokumentační synchronizace PR #33 ověřena 11. 10. 2026 proti
  `9e9e892defd080411870a5cf1be591b551f262d8` (PR #40); post-merge CI
  `38138097688` na přesném SHA je **SUCCESS**. Nejde o nový produkční audit.
- F2 bylo dodáno přes Pull Request #4 z větve `codex/f2-database-backend`.
- T014 bylo dodáno přes Pull Request #5 a je součástí `main` od commitu `2ae12fc`.
- T015 bylo dodáno přes Pull Request #6 a je součástí `main` od merge commitu
  `b9be7fd`.
- T016 bylo dodáno přes Pull Request #8 a je součástí `main` od merge commitu
  `5dc3faf`.
- T017 bylo dodáno přes Pull Request #10 a je součástí `main` od merge commitu
  `9e593064dfc254cd900e5ae049a21a4fe3a44c86`.
- T018 bylo dodáno přes Pull Request #12 a je součástí `main` od merge commitu
  `e461414f6fc278be76095f94cef9fb6d2ebd61cf`.
- T020 bylo dodáno přes Pull Request #16 a je součástí `main` od merge commitu
  `289a66aec02f93f0c83fa3e79f4b90252ac5e7a7`.
- T021 bylo dodáno přes Pull Request #19 a je součástí `main` od merge commitu
  `d3e907d8edb36c47687145ae2922e0ee2b43dc21`.
- T023 bylo dodáno přes Pull Request #21 a je součástí `main` od merge commitu
  `55789e93c0813075e35d491aebca4105a707d433`.
- T024 bylo dodáno přes Pull Request #23 a je součástí `main` od merge commitu
  `6d547d8f2032ffa9bc3eb2e4fbbb644b85ffa316`; post-merge CI
  `36466056473` na přesném merge SHA je **PASS**.
- Sites zůstává pouze referenčním vizuálním prototypem.
- Produkční implementace se vyvíjí výhradně v tomto GitHub repozitáři.

## 3. Implementovaný F2 základ

- Supabase projekt `Web_SPARTA_Sosnova` v regionu `eu-west-1`
- PostgreSQL 17
- Supabase Auth jako jediný zdroj identity
- profily, klubové role, capabilities a přiřazení rolí
- týmy, hráči, realizační tým a soupisky po sezonách
- soutěže, ročníky, soupeři, sportoviště a zápasy
- výsledky jako autoritativní součást zápasů
- ručně ověřovaná soutěžní tabulka
- články, klubové stránky, galerie, média, události a partneři
- globální nastavení, přesměrování a append-only audit log
- Supabase Storage buckety a policies
- explicitní Data API granty
- Row Level Security na všech 31 aplikačních tabulkách
- typované browser, server a admin Supabase klienty
- TypeScript typy generované z nasazeného schématu
- základní data-access vrstva zápasů

## 4. Implementovaný T014 základ

- společné Zod kontrakty pro slug, UUID, datum, stránkování a řazení
- jednotné bezpečné aplikační chyby bez úniku databázového detailu
- server-only veřejné repository/service funkce pro sportovní, obsahová a
  globální data
- explicitní výběr veřejných polí a camelCase DTO
- omezené a deterministicky řazené stránkování
- `MatchPresentation` jako jediný prezentační kontrakt zápasu
- append-only auditní služba s aktérem odvozeným z ověřených claims a s
  validovanými ne-citlivými metadaty
- unit a integrační testy včetně volitelného read-only ověření nasazeného
  Supabase projektu
- runtime kontrakt Node.js `>=22.0.0` podle instalované verze Supabase klienta

## 5. Potvrzená klubová data

- sezona 2026/27 a A-tým
- soutěž MACRON 8. liga — Českolipská
- 36 publikovaných hráčských záznamů
- Michal Podroužek jako jediný aktivní kapitán
- Jakub Poláček s číslem 13
- Pavel Bílý s číslem 47
- prezident Otomar Němeček
- hlavní trenér Daniel Kýček
- Avej VENDING s.r.o., Obec Sosnová a VT CREATIVE studio
- klubová adresa a potvrzený kontaktní e-mail

Zápasy a tabulka nebyly naplněny neověřenými časy nebo odhadovanými daty.

## 6. F2 Quality Gate

Pull-request CI běh `33411382785`:

- formátování: **PASS**
- ESLint: **PASS**
- TypeScript: **PASS**
- unit/component testy: **8/8 PASS**
- production build: **PASS**
- dependency audit: **0 zranitelností**
- secret scan: **PASS**
- čistý Supabase start a všechny migrace: **PASS**
- database lint: **PASS — bez schema errors**
- Database Advisors: **PASS — bez nálezů**
- pgTAP databáze, granty, constraints, seed a RLS: **89/89 PASS**
- Playwright E2E smoke: **PASS**

Vzdálený Supabase audit:

- Security Advisor: **0 nálezů**
- žádná aplikační tabulka bez RLS
- anonymní role nemá zápisová oprávnění
- anonymní role nemá přístup k profilům ani audit logu
- privilegované helpery nejsou veřejně spustitelné
- žádné duplicitní aktivní číslo dresu
- žádný veřejný Storage bucket

## 7. T014 Quality Gate

- cílený Prettier T014: **PASS**
- celý repozitář s `--end-of-line auto`: **PASS**
- standardní `npm run format:check`: **NEPROŠLO lokálně** — devět dříve
  existujících CRLF souborů ve Windows checkoutu; nejde o obsahovou chybu T014
- ESLint: **PASS**
- TypeScript: **PASS**
- Vitest: **23/23 PASS**, tři volitelné vzdálené testy se bez env přeskočí
- read-only Supabase integrační test s veřejným klíčem: **3/3 PASS**
- production build: **PASS**
- dependency audit: **0 zranitelností**
- secret scan: **PASS**
- Playwright smoke: **1/1 PASS**
- změny schématu, RLS, Storage nebo vzdálených dat: **žádné**

## 8. Známé neblokující položky

- Performance Advisor hlásí nepoužité indexy. U čerstvé databáze bez produkčního provozu jde o očekávanou informaci; indexy se budou vyhodnocovat až podle reálných query statistik.
- Přesné termíny a časy zápasů musí být před vložením ručně ověřeny proti oficiálnímu zdroji FAČR.
- První administrátorský účet vznikne až ve fázi administrace.
- Ruleset `SPARTA SOSNOVÁ` je aktivní a targetuje `main`, GitHub jej však na
  současném private repository bez GitHub Team označuje jako **Not enforced**.
- Cílová databáze zatím neobsahuje publikované články ani galerie. Jejich
  neprázdný detail proto nelze read-only ověřit bez vložení umělých dat; seznamové
  kontrakty a nasazené FK byly ověřeny.
- Docker i Supabase CLI jsou lokálně dostupné a byly použity pro T024 databázové
  testy. T014 samo databázi neměnilo a jeho tehdejší kontrola se opírala o F2 CI
  důkazy a read-only vzdálené dotazy.

## 9. Implementovaný T015 základ

- 22 auditovaných brand assetů je přeneseno přímo pod `public/` bez
  `public/Public/` nesting.
- Oficiální loga jsou oddělená od marketingových vizuálů a partnerských log.
- Repository kopie VT CREATIVE používá schválený název a doplněný `viewBox`.
- Inter 400/500/600/700 je zapojený přes `next/font` bez nové závislosti.
- Globální CSS definuje autoritativní Black `#080808`, Gold `#D4AF37` a White
  `#FFFFFF` tokeny.
- Brand confirmation, asset manifest s hashi a evidence práv jsou v `docs/brand/`.
- `Design_System.md` a `BRAND_GUIDELINES.md` respektují novější finální brand
  rozhodnutí.
- Homepage, nové public routy, UI primitives, admin/CMS, databáze a T014 aplikační
  vrstva nebyly v T015 změněny.

## 10. T015 Quality Gate a merge evidence

- asset/SVG audit a manifest: **PASS** — 22/22 assetů;
- SOURCE/repository porovnání: **PASS** — 21 shodných souborů a pouze schválená
  transformace VT;
- cílený Prettier a celý repozitář s `--end-of-line auto`: **PASS**;
- lint, typecheck, unit/integration testy, build a E2E: **PASS**;
- dependency audit a staged secret scan: **PASS**;
- vizuální kontrakt na desktopu a mobilu včetně overflow a základního kontrastu:
  **PASS**.
- Pull Request #6: **MERGED**;
- merge commit: `b9be7fd`;
- finální PR CI `33926790251`: **PASS**;
- post-merge CI `33927300999`: **PASS**.

Výchozí `npm run format:check` lokálně označil 30 nezměněných souborů kvůli Windows
koncům řádků. Kontrola s `--end-of-line auto` i výchozí cílená kontrola změněných
aplikačních souborů prošly; nesouvisející soubory nebyly přeformátovány.

## 11. Implementovaný T016 základ

- rozšířené veřejné CSS tokeny pro barvy, typografii, spacing, shape, elevation,
  motion, focus, touch targety a layout;
- malé public UI primitives pro akce, zprávy, loading/empty/error stavy,
  responzivní tabulku, stránkování a layout;
- public shell se skip linkem, oficiálním logem, responzivní navigací, řízením
  focusu, footerem a breadcrumbs contractem;
- interní noindex `/foundation` route pro ověření komponent bez zahájení homepage
  nebo F4 obsahových rout;
- kontrastní matice a opakovatelný public UI checklist v `docs/design-system/`;
- component a E2E testy klíčových přístupnostních a responzivních kontraktů.

## 12. T016 Quality Gate a merge evidence

- cílený Prettier: **PASS**;
- celý repozitář s `--end-of-line auto`: **PASS**;
- ESLint: **PASS**;
- TypeScript: **PASS**;
- Vitest: **31 PASS**, 3 volitelné vzdálené testy **SKIPPED**;
- production build: **PASS**;
- Playwright E2E: **8 PASS**;
- production dependency audit: **0 zranitelností**;
- staged secret scan: **PASS**;
- viewporty 320, 390, 768 a 1440 px: **PASS**, bez page-level overflow;
- keyboard, reduced-motion, kontrast a desktop/mobile screenshot review: **PASS**;
- nové závislosti, databázové změny, F4 routy nebo odložené funkce: **žádné**.

- Pull Request #8: **MERGED**;
- finální PR head: `d8286b4`;
- merge commit: `5dc3faf`;
- finální PR CI `33930806806`: **PASS**;
- post-merge CI `33931236568`: **PASS**, včetně databázových, RLS a E2E regresních
  kontrol.

GitHub Actions emitoval neblokující upozornění, že některé použité actions cílené
na Node.js 20 byly vynuceně spuštěny na Node.js 24. Výsledek CI tím nebyl ovlivněn;
aktualizace actions je samostatný provozní follow-up, nikoli součást T016 ani T017.

## 13. Implementovaný T017 základ

- indexovatelná server-rendered homepage `/` nad public shellem a schváleným
  hero vizuálem;
- nejbližší zápas, poslední výsledek, články, události, partneři a klubová
  identifikace s bezpečnými empty/error stavy;
- anonymní server-only Supabase klient s publishable key a 300s Next.js data
  cache bez zásahu do cookie/session nebo auditní cesty;
- route-specific metadata, canonical, Open Graph, favicony, robots, sitemap a
  omezený `SportsOrganization` JSON-LD;
- `/foundation` dál `noindex, nofollow`, bez odkazu v produkční navigaci a bez
  záznamu v sitemapě;
- žádné nové závislosti, databázové změny, CMS, formulář, analytika ani nové
  veřejné detailní routy.

## 14. T017 lokální review evidence

- ESLint a TypeScript: **PASS**;
- cílený formát a celý repozitář s `--end-of-line auto`: **PASS**; výchozí
  format check lokálně označuje 33 dříve existujících CRLF souborů;
- Vitest: **46 PASS**, 3 volitelné vzdálené testy **SKIPPED**;
- production build: **PASS**; s anonymním public kontraktem je `/` statická route
  s revalidací 5 minut. Pozdější T018 odstranilo neplatný předpoklad runtime
  obnovy chybějících build-time `NEXT_PUBLIC_*` hodnot;
- Playwright s lokálním read-only public kontraktem: **16/16 PASS**;
- dependency audit: **0 zranitelností**;
- staged secret scan: **PASS**;
- public bundle secret/admin scan: **PASS**;
- viewporty 320, 390, 768 a 1440 px, screenshot review, keyboard/focus,
  reduced-motion, SEO HTML a page-level overflow: **PASS**;
- skutečný lokální Supabase/RLS běh v rámci T017: **NOT VERIFIED**; Docker i
  Supabase CLI jsou nyní dostupné a byly použity pro T024 databázové testy.

## 15. T017 Quality Gate a merge evidence

- Pull Request #10: **MERGED**;
- implementační commit: `226a3c5`;
- finální PR head: `583f485`;
- merge commit: `9e593064dfc254cd900e5ae049a21a4fe3a44c86`;
- finální PR CI `33934821941`: **PASS**, včetně čistého Supabase startu,
  anonymních public dotazů, production buildu, database lint/Advisors, pgTAP/RLS
  a Playwright;
- post-merge CI `33935192984`: **PASS** pro přesný merge commit, včetně
  databázových, RLS a E2E regresních kontrol.

T017 je `DONE`; schválený merge, finální PR CI i post-merge CI jsou doložené.

Post-merge kontrola review komentářů evidovala tři P2 follow-upy, které původní CI
nepokrývalo: nepoužitý cover článku, souběžný preload loga a hero obrázku a
nesprávný předpoklad runtime obnovy build-time `NEXT_PUBLIC_*` hodnot. Samostatný
launch-critical T018 je následně opravil a doplnil cílené regresní kontroly.

## 16. Dokončený T018 hardening a evidence

- validovaný cover článku se vykreslí z `club-public` přes `next/image`, bezpečně
  sestavenou URL, lazy loading, responzivní `sizes` a stabilní rám 16:9;
- karta s `cover: null` zůstává bez smyšleného náhradního obrázku;
- header logo už nepreloaduje; E2E potvrdilo jediný image preload na hero WebP;
- build bez veřejné Supabase konfigurace vrací na `/` bezpečný statický stav a
  nevolá datovou/cache vrstvu; data-backed build vyžaduje obě `NEXT_PUBLIC_*`
  hodnoty už při buildu;
- správně nakonfigurovaná homepage dál používá anonymní publishable klient, RLS a
  300s cache; doménové schéma, RLS a seed se nezměnily;
- schválená aditivní migrace nastavuje `club-public` jako veřejný bucket pro
  publikovatelné webové varianty a zachovává privátní `club-originals`;
- lint a TypeScript: **PASS**; Vitest: **53 PASS**, 3 volitelné vzdálené testy
  **SKIPPED**; Playwright: **17/17 PASS**;
- cílený formát a celý repozitář s Windows EOL postupem: **PASS**; výchozí
  format check označuje 56 dříve existujících CRLF souborů mimo T018;
- data-backed production build: **PASS**, `/` má revalidaci 5 minut;
- missing-env production build a HTTP smoke: **PASS**, `/` vrací HTTP 200 bez
  kontrolovaného technického detailu;
- dependency audit: **0 zranitelností**;
- staged secret scan a public bundle secret/admin boundary: **PASS**;
- viewporty 320, 390, 768 a 1440 px, screenshot review, cover lazy loading,
  nulový posun rámu při načtení, keyboard/focus, reduced motion, kontrast a
  page-level overflow: **PASS**;
- lokální skutečný Supabase/RLS běh: **NOT VERIFIED — environment limitation**;
  ověření musí dodat PR CI s čistým lokálním Supabase;
- T018 implementační commit `ec65eca` a oprava `0853c55` jsou součástí Pull
  Requestu #12;
- opravu v commitu `0853c55` ověřilo PR CI `34053843251`: **PASS**, včetně
  čistého Supabase startu, migrací, pgTAP/RLS a public/private Storage HTTP smoke;
- migrace byla do cílového Supabase nasazena jako `20260906194204`; read-only
  kontrola potvrdila `club-public.public = true`, privátní `club-originals`, oba
  buckety bez objektů, nezměněné zápisové policies a Security Advisor bez nálezů;
- finální PR HEAD `a6f9ce0` ověřilo CI `34055777256`: **PASS**;
- Pull Request #12 byl po schválení sloučen jako
  `e461414f6fc278be76095f94cef9fb6d2ebd61cf`;
- post-merge CI `34071139190` nad přesným merge commitem: **PASS**, včetně formátu,
  lint, TypeScriptu, testů, obou buildů, bezpečnostních kontrol, čistého Supabase,
  Storage smoke, databázových kontrol a E2E;
- T018 je `DONE`; vzdálené nasazení, merge, finální PR CI i post-merge CI jsou
  doložené.

## 17. Dokončené T019 — GitHub & CI hardening

- `main` je v projektových instrukcích a workflow dokumentaci procesně read-only;
- každá změna musí vzniknout v samostatné `codex/*` větvi a vstoupit do `main`
  pouze přes Pull Request;
- `CI / verify = PASS` je nutná, ale nikoli dostačující podmínka merge;
- merge vyžaduje explicitní schválení vlastníka;
- CI používá pinned full-length SHA pro schválené Actions, nepersistuje checkout
  credentials, běží na `ubuntu-24.04` a má timeout 20 minut;
- workflow ruší zastaralý běh stejného Pull Requestu; každý push do `main` má
  unikátní concurrency group, takže se `main` běhy navzájem neruší;
- aplikační funkcionalita, databáze, závislosti ani secrets se nezměnily;
- Pull Request #14 byl squash-mergeován jako
  `02343e2b3a5c147ce8c08fa0080e0338b8b8d236`;
- finální PR CI `34110620850`: **PASS**;
- post-merge CI `34111617820` na přesném merge SHA: **PASS**, včetně formátu,
  lint, TypeScriptu, testů, obou buildů, bezpečnostních kontrol, čistého
  Supabase, databázových/RLS kontrol a E2E;
- `Require actions to be pinned to a full-length commit SHA` je zapnuté;
- aktivní ruleset `SPARTA SOSNOVÁ` targetuje jediný cíl `main`; skutečný
  enforcement je na současném private repository bez GitHub Team
  **Not enforced**.

T019 je `DONE`; merge, post-merge CI i manuální GitHub Settings follow-up jsou
doložené.

## 18. Dokončené T020 — klubové a kontaktní stránky

- `/klub`, `/kontakt`, 308 redirect z `/klub/kontakt`, navigace a route-specific
  SEO jsou součástí `main`;
- data používají existující anonymní server-only vrstvu, bezpečné obsahové stavy,
  300s cache a revalidaci bez změny databáze, RLS, Storage nebo seedu;
- po převzetí T022 z `origin/main` prošly lokálně Prettier, lint, TypeScript,
  68 testů, produkční audit, secret scan, oba buildy, missing-env smoke a
  24/24 E2E s lokální veřejnou HTTP fixture;
- finální PR head `5d8fc07a5d2b63a0d20fb90a79c406801daf1e85` ověřilo PR CI
  `35399090253`: **PASS**, včetně čistého Supabase, RLS, Storage a E2E;
- Pull Request #16 byl po explicitním schválení vlastníka squash-mergeován jako
  `289a66aec02f93f0c83fa3e79f4b90252ac5e7a7`;
- post-merge CI `35399629897` na přesném merge SHA je **PASS**, včetně formátu,
  lint, TypeScriptu, 68 testů, obou buildů, bezpečnostních kontrol, čistého
  Supabase, Storage smoke, databázového lint/advisors, pgTAP/RLS a E2E.

T020 je `DONE`. Podrobnosti jsou v `docs/T020_CLUB_CONTACT.md`. Další implementace
pokračuje podle schváleného plánu; plný F3, CMS, administrace, upload, kontaktní
formulář a analytika zůstávají odložené po zrychleném veřejném launchi.

## 19. Dokončené T022 — bezpečnostní oprava Next.js a sharp

Vlastník schválil merge PR #17 dne 18. 9. 2026. Bezpečnostní patch Next.js,
eslint-config-next `16.3.3` a tranzitivního `sharp@0.35.4` byl squash-mergeován
jako `436c580d487859137caff60599b58269dea5d616`.

Finální PR CI `34285615311` i post-merge CI `35397772960` na přesném merge SHA
jsou **PASS**, včetně dependency/secret auditů, obou buildů, čistého Supabase,
Storage smoke, databázového lint/advisors, pgTAP/RLS a E2E. T022 je `DONE`.
Rozšířený dev auditní follow-up pro `js-yaml` zůstává samostatný.

## 20. Dokončené T021 — veřejné týmové stránky

- `/tymy` zobrazuje aktivní týmy v kontextu aktuální aktivní sezony;
- `/tymy/[team-slug]` poskytuje veřejnou identitu týmu, soutěž, realizační tým a
  časově platnou soupisku s bezpečnými 404/error/empty stavy;
- sezónní obrázek má přednost před výchozím obrázkem týmu a veřejná média používají
  existující `club-public` kontrakt;
- public čtení používá cookie-free Supabase klienta, existující RLS a 300s cache;
- metadata, canonical, sitemap, responzivita a klávesnicový průchod jsou pokryté;
- finální PR head `188e9005c5163f5d062cc05fb79d8e6a6910d395` ověřilo PR CI
  `35463281598`: **PASS**;
- Pull Request #19 byl squash-mergeován jako
  `d3e907d8edb36c47687145ae2922e0ee2b43dc21`;
- post-merge CI `35467354037` na přesném merge SHA je **PASS**, včetně formátu,
  lint, TypeScriptu, 79 testů, obou buildů, dependency/secret kontrol, čistého
  Supabase, Storage smoke, databázového lint/advisors, pgTAP/RLS a E2E;
- všechna review vlákna jsou vyřešená; vlastník merge výslovně potvrdil
  21. 9. 2026;
- databáze, RLS, Storage, seed ani dependencies se nezměnily.

T021 je `DONE`. Podrobnosti jsou v `docs/T021_PUBLIC_TEAMS.md`.

## 21. Dokončené T023 — veřejné hráčské stránky

- `/hraci` a `/hraci/[player-slug]` jsou součástí `main`; hráči jsou seskupeni
  podle týmu a multi-team hráč se zobrazí ve všech příslušných týmových
  skupinách.
- Číslo dresu a pozice pocházejí z platného membership záznamu.
- Ověřeny byly touch targety, zalamování dlouhých jmen, SEO, sitemap, 404,
  responzivita i accessibility.
- Finální PR head `a278dca75f312200e10517a9ebbd3c4c81ca60bf`; všechny review
  připomínky jsou vyřešené.
- Pull Request #21 byl squash-mergeován jako
  `55789e93c0813075e35d491aebca4105a707d433`.
- Post-merge CI #74 (run ID `36301572765`) na přesném merge SHA skončilo
  **SUCCESS / PASS**.
- T023 nezměnilo databázi, RLS, seed ani dependencies.

T023 je `DONE`. Podrobnosti jsou v `docs/T023_PUBLIC_PLAYERS.md`.

## 22. T025 — veřejná tabulka a statistiky

- T025 bylo přes PR #27 squash-mergeováno 29. 9. 2026 jako
  `46b804dc2338323de23a638e92456b312b1bb417`.
- Post-merge CI / verify run `36516121006` na tomto SHA skončil **SUCCESS**.
- PR CI run `36515125994` na finálním PR HEAD
  `a059d69d9e732f4057f4ec0b8e2fca5a0c46d85a` skončil **SUCCESS**.
- Targeted T025 Playwright: **5/5 PASS**; full Vitest na merge HEAD:
  **176 passed, 4 skipped**; follow-up Vitest: **177 passed, 4 skipped**;
  lint, typecheck, Prettier relevantních změn a `git diff --check`: **PASS**.
- Před merge bylo všech 13 review vláken vyřešeno. Následné review otevřelo P2
  pro výběr sitemap edice při více než 1 000 řádcích a P3 pro levé zarovnání
  řádkové hlavičky. Obě opravy byly sloučeny přes PR #28 jako
  `3bbf7e6c1f39a29d2c1812eee5d28984ceef9f1e` po schválení vlastníka.
  Fresh Codex review finálního PR #27 nenašlo major issues.
- CI PR #28 zachytilo nové high/critical produkční dependency advisories. PR #28
  obsahuje patch aktualizace existujících závislostí; detail je v
  `docs/DEPENDENCY_DECISIONS.md`.
- T025 je **DONE**: druhý post-merge CI pokus `37946177808` nad přesným merge
  SHA `3bbf7e6c1f39a29d2c1812eee5d28984ceef9f1e` skončil **SUCCESS**.
  Detail a čtyři původní vyřešené P2 jsou v
  `docs/T025_PUBLIC_STANDINGS_STATISTICS.md`. T026 probíhá v samostatné větvi.
- Cíl tvoří `/tabulka` z veřejných `standing_entries` a `/statistiky` s
  pravdivým prázdným stavem bez schváleného autoritativního modelu.
