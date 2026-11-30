# SPARTA SOSNOVÁ — AKTUÁLNÍ STAV

## MASTER 01 — závěrečná integrační brána, 30. 11. 2026

- PR #72 pokračuje nad `main` `46948211e3798db187108168afe75ca4256703b3`;
  tento stav nepovoluje merge, produkční migraci ani deployment.
- Vercel má projektový Ignored Build Step `exit 0`, který ruší automatické
  buildy. Jednorázový Preview deployment `dpl_DDX1fM1742uNBi43fTMkTENfTq5c`
  pro commit `77c025b9635c2c72360c54a820defeacb04b1ec2` je READY; zachovává
  Vercel Authentication. Projektový příkaz se nezměnil. Preview prostředí
  podle metadat nemá žádné `NEXT_PUBLIC_SUPABASE_*` ani `POSTGRES_*` proměnné;
  desktop ukázal očekávaný stav nedostupných dat a fungující navigaci do klubu.
  Kompletní datový, mobilní a finální exact-HEAD smoke zůstává neověřen.
- V unit fázi bylo šest PostgREST testů přeskočeno bez konfigurace; samostatný
  krok téhož CI `46510092719` je po startu syntetického Supabase spustil: 6/6
  PASS. Tento výsledek neprokazuje obnovu produkční autentizace.
- Role v dumpu versus obnovený sandbox: 16/14 `CREATE ROLE` a 32/28 `ALTER ROLE`
  řádků; 5 zdrojových `ALTER ROLE` řádků se přesně neshoduje. Z 23 zdrojových
  řádků členství `GRANT` se 5 neshoduje. Schema dump obsahuje 480 `GRANT`, 67
  `REVOKE` a 76 `ALTER DEFAULT PRIVILEGES` příkazů, z nichž 468, 67 a 76 nemá
  přesnou textovou shodu v dumpu obnoveného cíle. Jde o porovnání textů, nikoli
  úplnou matici efektivních práv; `--no-owner --no-acl` rozdíly očekává.
  Žádná privilegovaná role ani ACL se nepřehrály. Sandbox zůstal bez sítě a
  byl zastaven.
- Dříve provedený [syntetický restore 42705680867](https://github.com/VTCREATIVEstudio/SPARTA-Sosnov-/actions/runs/42705680867)
  na `d783bf7b0e98a504b0b18d81b07f460864c4654d` prošel Auth přihlášením,
  odmítnutím anonymního přístupu a obnovou Storage objektu. Je to syntetický
  důkaz, nikoli Auth/Storage obnova produkčního archivu ani test finálního HEAD.
- G-03: SECURITY DEFINER je použit kvůli historickým veřejným zápasům, které
  odkazují na již archivované entity nepřístupné anonymnímu invokeru. Funkce má
  prázdný search path, statický SQL, `m.is_public`, explicitní návratová pole
  a omezenou velikost stránky. Výstupní `total` a materializovaný výběr mohou
  i při limitu stránky zpracovat mnoho řádků; ochrana proti zátěži vyžaduje
  provozní posouzení. Negativní pgTAP případy jsou rozšířeny; nezávislé
  bezpečnostní a produktové přijetí kontraktu zůstává otevřené.
- Supabase Free nemá vestavěnou kontrolu uniklých hesel. Před ostrým Auth je
  nutné schválit a ověřit konfiguraci registrace a resetu, silná unikátní hesla
  ve správci, MFA pro správce, limity přihlášení a monitoring. Tyto vrstvy
  nesimulují kontrolu uniklého hesla a vyžadují provozní přijetí zbytkového
  rizika. Žádné produkční nastavení nebylo změněno.
- GitHub Actions je zapnuté; REST čtení účinné branch protection/rulesets pro
  soukromý repozitář vrátilo 403 s požadavkem na tarif. Vynucení a povinné
  kontroly proto nelze prohlásit za ověřené. Vercel auto build blokuje `exit 0`;
  stav Supabase přepínače Deploy to production před merge zůstává UNKNOWN.
- Pořadí integrace: ověřit přesný HEAD/main a aktuální zálohu; read-only
  snapshot grantů, grantorů, ownerů, default/effective ACL; vytvořit a v izolaci
  ověřit přesný rollback ze snapshotu; ověřit přepínače a funkční Preview;
  poté teprve požádat o samostatná schválení merge, migrace a deploymentu.
  Po schválených krocích ověřit CI, alias/SHA, veřejné i admin smoke, RLS a
  oprávnění; selhání znamená zastavení a provedení předem ověřeného rollbacku.
  Automatizace záloh, monitoring, retence, off-site a credential store zůstávají
  připravené provozní brány, bez aktivace.

## MASTER 01 / T035 — integrační kandidát, 30. 11. 2026

- Základ `main` je `46948211e3798db187108168afe75ca4256703b3`. Izolovaná větev
  `codex/t035-technical-integration` zahrnuje kandidáty PR #71 (Next.js a
  závislosti) a #70 (jedna ACL migrace). Jde o kandidáta; v `main` tyto opravy
  zatím nejsou. Merge ani produkční migrace nejsou schváleny.
- T031-RB-10: databázový archiv byl obnoven izolovaně s `--no-owner --no-acl`;
  úplná ekvivalence rolí/ACL ani přihlašování obnoveného Auth nejsou ověřeny.
  Dne 30. 11. byly znovu porovnány SHA-256 osmi společných souborů obou
  připojených šifrovaných kopií: shoda. Storage v okamžiku zálohy obsahoval
  nula objektů; obnova souborových dat Storage tím není prokázána.
- Recovery scratch zůstává na šifrovaném svazku v zastaveném kontejneru bez
  sítě. Automatizace a retence nejsou aktivní, off-site kopie chybí. Podrobné
  původní záznamy jsou zatím v rozpracovaném worktree T031-RB-10.
- Dodatečná agregovaná kontrola izolované obnovy: archiv uvádí 147 položek
  `POLICY`, obnovený katalog obsahuje 147 policies. Archiv uvádí 39 běžných a
  7 event triggerů; obnovený katalog obsahuje 39 neinterních a 7 event triggerů.
  Identita všech 193 objektů se shoduje s TOC archivu. Výpisy `CREATE POLICY`,
  `CREATE TRIGGER` a `CREATE EVENT TRIGGER` z archivu a obnoveného schématu se
  po normalizaci bílých znaků shodují v počtu i textu; funkční chování a ACL
  tato kontrola nedokazuje.
  Archiv obsahuje 236 položek ACL, které při obnově nebyly aplikovány. Kontejner
  byl po kontrole opět zastaven a zůstal bez sítě.
- Předběžná kontrola rolového dumpu: 16 příkazů `CREATE ROLE`, z nichž 14 jmen
  již v sandboxovém clusteru existuje a dvě chybí; dump obsahuje i privilegované
  atributy a neobsahuje hesla. Slepý replay proto není kompatibilitou ověřen a
  nebyl proveden. Je nutné samostatně porovnat atributy, členství, grantory,
  oprávnění a způsob bezpečného nastavení nových autentizačních údajů v cíli.
- Ruční úklid po samostatném souhlasu vlastníka: ověřit, že P: je správný
  VeraCrypt svazek a Docker kontejner `t031-rb10-m5-20261130` je zastavený,
  má síť `none`, read-only mount `/backup` a datový mount pouze na
  `P:\T031-RB10-M3-20261130T200215-39ecb1df\M5-isolated-restore\pgdata`.
  Poté může vlastník odstranit výhradně uvedený zastavený kontejner a tuto
  složku `pgdata`; nesmí mazat nadřazený run adresář, žádné soubory zálohy,
  kopii na Q: ani jiné kontejnery či volumes. Zkontrolovat také obsah koše na
  šifrovaném svazku podle vlastní politiky. Úklid dosud proveden nebyl.
- Vercel metadata zaznamenávají aktualizaci čtyř produkčních PostgreSQL
  proměnných po resetu; účinnost u existujících deploymentů a externích
  konzumentů tím není prokázána. Náhledy PR #70 a #71 byly zrušeny.
- Supabase je `ACTIVE_HEALTHY`, produkční historie obsahuje 12 migrací a
  kandidátní ACL migrace zatím není nasazena. Security Advisor 30. 11. hlásí
  veřejné `SECURITY DEFINER` RPC `get_public_matches` a vypnutou ochranu proti
  uniklým heslům. RPC záměrně čte veřejné zápasy, omezuje výstup a má prázdný
  `search_path`, ale nezávislé bezpečnostní přijetí kontraktu G-03 zůstává
  otevřené. Ochrana uniklých hesel je podle
  [Supabase](https://supabase.com/docs/guides/auth/password-security) dostupná
  od Pro; změna produkční konfigurace ani placený tarif nejsou schváleny.
- Před produkční ACL migrací zůstává nutný aktuální snapshot práv, ověřená
  obnova odpovídajícího rozsahu, konkrétní rollback a samostatný souhlas
  vlastníka. Před merge ověřit přesný HEAD, CI, Preview a dopad na deployment.
  Historicky se migrace po merge do `main` automaticky nasadila; vypnutí této
  volby vlastník potvrdil 10. 10. 2026, její současný stav není nezávisle
  ověřen. Poslední pokusy Vercel o production buildy `main` byly zrušeny;
  chování případného příštího merge z toho nelze bezpečně odvodit.

### Podklad pro MASTER 02

Veřejné routy zahrnují klub, kontakt, týmy, hráče, zápasy, tabulku, statistiky,
novinky, galerii a partnery. Zobrazení skutečných dat závisí na schváleném
obsahu a dostupném datovém zdroji. CMS, administrace, upload, formulář a
analytika zůstávají nedokončené či odložené. Prioritou jsou bezpečná integrace,
ověřené recovery a Preview, následně schválený obsah a zdroje, administrace
a teprve poté rozsáhlý redesign. Fotografie a loga vyžadují doložená práva;
neověřené sportovní výsledky ani tabulky se nesmějí vydávat za skutečnost.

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
