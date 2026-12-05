# MASTER 04 — vizuální QA a předprodukční připravenost

**Stav: IN PROGRESS / OWNER LEDGER + PREVIEW AUDIT-KEY CLOSEOUT PENDING**

**Výchozí main při zahájení:** e677c242f1d169051bfcced1d0d3c12e0c8d46c4
**Ověřený kódový main SHA po opravném PR #83:** bf6c8dc280b5da456739de4c5ee77482a0300370
**Historický dokumentační main checkpoint po PR #84:** f03ebfc264fecf2b3e76059f2d0e23f639f0d492
**Aktuální main SHA po PR #92:** 31a879651981f47b8764c93c9c0e77a745923d1e
**Produktový kandidát:** PR #77, SHA 0b8aca8385d868809122ab27c4e122768d229e1e

**Aktualizační větev:** codex/master04-final-evidence-31a879
**Produkční spuštění:** mimo tento úkol; patří do MASTER 05.

Tento report navazuje na MASTER 03 a používá přiložený
SPARTA_MASTER_03_VISUAL_REVIEW.zip jako QA baseline. Pokyny v ZIPu a grafický
mockup jsou podklady, nikoli zdroj klubových faktů. Výchozí vizuál používá
schválené klubové logo, existující hero a anonymní siluety. Fakta a veřejný
obsah pocházejí z aplikace a izolované databáze.

## Aktuální closeout checkpoint před merge PR #93 (5. 12. 2026)

Main zůstává `31a879651981f47b8764c93c9c0e77a745923d1e`. PR [#93](https://github.com/VTCREATIVEstudio/SPARTA-Sosnov-/pull/93)
je otevřený na větvi `codex/master04-final-evidence-31a879`. Closeout checkpoint
HEAD `d0ed341b8d76e2be22a4d6fa77a195fd5c6b3b2f` prošel exact-head CI
[#47449869346](https://github.com/VTCREATIVEstudio/SPARTA-Sosnov-/actions/runs/47449869346):
54 PASS, 6 podmíněných SKIPPED, 45 kroků a žádné selhání. Exact-head `verify`
PASS je nutný pro každou revizi PR před merge. PR čeká na manuální review/merge.
Vercel Preview komentářový check PASS neznamená nasazené Preview: aktuální
deployment PR HEAD je CANCELED.

Chráněné naplněné Preview
[dpl_GyV9LZS3eETiaMA8tSvqPavjNXvj](https://sparta-sosnova-1wokxinwq-vaclav2.vercel.app)
je READY na SHA `31a879651981f47b8764c93c9c0e77a745923d1e`, `target=null`, bez
aliasu a se SSO pro všechny deploymenty. Projekt je `live=false`, main Git
deployment je vypnutý a Ignored Build Step zůstává exit 0. Produkční aliasy,
proměnné a deploymenty se nezměnily. Po merge je nutné vytvořit nové chráněné
naplněné Preview na finálním main SHA.

V existující přihlášené relaci `sports_admin` administrace `/admin/players`
zobrazuje syntetického hráče `master04-qa-20261204-e2e`; veřejný profil
zobrazuje `MASTER04 QA`, SPARTA Sosnová A, sezonu 2026/27, pozici brankáře a
číslo 97. Záznam byl vytvořen přes administrační formulář, nikoli SQL INSERT.
Read-only Supabase SELECT potvrdil následné uložení a obnovu členství 97 → 96 →
97, které zobrazila i veřejná stránka. Přesný slug již existoval, proto nebyl
vytvořen duplicitní hráč. Průtok administrace → izolovaná DB → veřejný web je
ověřen.

Uložení skončila s `saved-audit-warning`: Preview nemá vlastní
`SUPABASE_SECRET_KEY`, který potřebuje auditní zapisovač. DB zápis se potvrdil,
auditní událost nikoli. Produkční klíč nesmí být kopírován do Preview; audit
zůstává NOT PASS do nastavení samostatného Preview klíče a opakovaného ověření.

Exact-head CI artifact [#47446128116](https://github.com/VTCREATIVEstudio/SPARTA-Sosnov-/actions/runs/47446128116)
obsahuje read-only snapshot lokálního replayu 17 migrací a vzdáleného Preview.
Soubor `candidate-17-master04.json` a vzdálený výsledek mají každý 232840 B;
SHA-256 lokálního artifactu je `3028f759020baac01a594b8c47e33dfbb7ba7e6ec9888c685ba6a93da3583738`,
vzdáleného snapshotu `4f4d67458cca4ca8393c3acf986ec80225ee9c75a938c0a3888b84507af44420`.
Rozdíl hashů je omezen na kategorii ACL uvedenou níže.
Shodují se tabulky, sloupce, constraints, indexy, policies, triggers, functions,
views, types, schema/column/default ACL a konfigurace Storage bucketů. Jediný
rozdíl je `relation_acl` pro `storage.buckets` a `storage.objects`: Preview má
pro `anon`/`authenticated` přísnější práva než lokální replay a
`supabase_storage_admin` grantable ACL. Zbývajících 36/38 ACL záznamů se shoduje;
aplikační schéma nevykazuje drift. Vzdálený ledger ale stále obsahuje 17
přegenerovaných `version` ID místo verzí lokálních souborů. Žádné neprovedené
migrace nebyly označeny jako aplikované; `migration repair`, `db push` ani SQL
zápis do ledgeru se neprovedly.

`supabase projects list` v aktuální CLI identitě projekt
`hnfzqzcqydrdgcsobbxd` neukazuje. Explicitní read-only
`supabase migration list --project-ref hnfzqzcqydrdgcsobbxd` vrátil
`DbConfigLoginRoleStatusError` 403: aktuální účet nemá potřebná oprávnění k
endpointu pro DB login roli. Příčina nedostatečného přístupu CLI je potvrzena;
ledger repair vyžaduje OAuth přihlášení vlastníka/člena s oprávněním k tomuto
izolovanému projektu. Agentní CLI automatický login není v neinteraktivním
prostředí dostupný. Databáze ani ledger se nezměnily.

Recovery zůstává `PASS_WITH_SCOPE_LIMITS`, SHA-256
`0C7A91574F6DF00E792823F17BF5F51CCA8657FB0C7C07EF596E7ADC670EF49A`. Izolovaný
restore, syntetický Auth, RLS a Storage API smoke prošly; owner/ACL replay
zablokoval Supabase event trigger a zdrojová záloha neobsahuje Storage objekty,
takže jejich bajtová obnova není ověřena.

Vlastník přijal nedostupnost branch protection/required checks pro soukromý
repozitář na současném tarifu jako **ACCEPTED LIMITATION**, nikoli PASS. Repo
zůstává soukromé, tarif se nemění; exact-head CI, ruční review a merge gate
zůstávají povinné. MASTER 04 je stále IN PROGRESS do opravy ledgeru,
Preview-only auditního klíče, přesného post-merge Preview a zbývající recovery
scope. Produkce ani MASTER 05 se nemění.

## Historický checkpoint po PR #92

PR [#92](https://github.com/VTCREATIVEstudio/SPARTA-Sosnov-/pull/92) opravilo
klasifikaci chybějící Supabase Auth session. PR HEAD
cdc37a573f8548b29d3e6ede8714863951d8c277 měl exact-head CI
[#47408192769](https://github.com/VTCREATIVEstudio/SPARTA-Sosnov-/actions/runs/47408192769)
SUCCESS. Squash merge vytvořil main SHA
31a879651981f47b8764c93c9c0e77a745923d1e; post-merge CI
[#47413014724](https://github.com/VTCREATIVEstudio/SPARTA-Sosnov-/actions/runs/47413014724)
je SUCCESS na přesném SHA.

Finální chráněné Vercel Preview
[dpl_GyV9LZS3eETiaMA8tSvqPavjNXvj](https://sparta-sosnova-1wokxinwq-vaclav2.vercel.app)
je READY na SHA 31a879651981f47b8764c93c9c0e77a745923d1e, `target=null`, zdroj
CLI a bez aliasu. Chráněná aplikace používá izolovaný Supabase Preview
`hnfzqzcqydrdgcsobbxd`; deployment protection zůstává zapnutá pro všechny
deploye. Projekt je `live=false`, main Git deployment je vypnutý a Ignored
Build Step zůstává na exit 0. Preview nevyvolal automatické produkční nasazení;
produkční aliasy a deploymenty nebyly změněny.

V existující Edge relaci se syntetický účet `sports_admin` přihlásil do
`/admin/players`. V izolované DB již existoval jediný publikovaný hráč
`MASTER04 QA` se slugem `master04-qa-20261204-e2e`, vytvořený dříve přes
administrační formulář (2026-12-04 21:14:39.524534 UTC), nikoli SQL INSERT.
Protože přesný slug již byl obsazen, žádný druhý hráč se stejným slugem
nevznikl.

Na právě ověřeném chráněném Preview SHA `31a879651981f47b8764c93c9c0e77a745923d1e`
administrace uložila změnu členství testovacího hráče `97 → 96`. Read-only
SELECT v Supabase potvrdil číslo 96 a veřejný profil zobrazil číslo 96.
Následné obnovení `96 → 97` proběhlo opět přes administraci; Supabase SELECT
potvrdil jednu aktivní membership s číslem 97 a veřejný profil zobrazil číslo
97. Tím je doložen datový průtok administrace → izolovaná DB → veřejný web pro
update existujícího syntetického záznamu. Přímý SQL INSERT použit nebyl.

Obě uložení skončila na `/admin/players?notice=saved-audit-warning`; UI výslovně
hlásilo, že změna byla uložena, ale auditní záznam se nepodařilo potvrdit.
Read-only kontrola zjistila, že mezi Supabase proměnnými pro Preview jsou jen
`NEXT_PUBLIC_SUPABASE_URL` a `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`, zatímco
`SUPABASE_SECRET_KEY` je nastaven jen pro Production. Kód `finishMutation()`
chytá výjimku z `writeAuditEntry()` a vrátí tento warning; auditní zapisovač
vytváří admin klienta, který vyžaduje `SUPABASE_SECRET_KEY`. To vysvětluje
warning, nikoli chybu Auth session, RPC či RLS. Preview-only klíč izolovaného
Supabase projektu chybí. Produkční secret se do Preview nesmí kopírovat.
Auditing tak zatím není PASS a pro nový auditovaný zápis je nutný samostatný
Preview secret a opakované ověření.

Vzdálený Supabase ledger má 17 názvů migrací odpovídajících lokálním souborům;
read-only kontrola dříve ověřila shodu uložených SQL těl po normalizaci
koncového whitespace. Všech 17 hosted `version` ID se liší od lokálních
timestampů. `supabase projects list` v přihlášeném lokálním CLI ukazuje jen dva
jiné neaktivní projekty v jiné organizaci a neobsahuje `hnfzqzcqydrdgcsobbxd`.
Nedostatečné CLI oprávnění/identita je odvozená pravděpodobná příčina 403;
providerem nebyla potvrzena přesnější příčina. Nejde o potvrzenou aplikační
RLS chybu. Remote schema diff a srovnání ledgeru proto nejsou doloženy.
Nespouštěl se `migration repair`, `db push` ani přímý zápis do ledgeru.

Recovery artefakt
`P:\MASTER04-RECOVERY-20261204-9134a00bc9\recovery-verification.json` má stav
PASS_WITH_SCOPE_LIMITS, restore exit 0 a SHA-256
`0C7A91574F6DF00E792823F17BF5F51CCA8657FB0C7C07EF596E7ADC670EF49A`.
Potvrzuje `pg_restore --exit-on-error --no-owner` s návratovým kódem 0,
izolovaný DB replay (73 tabulek, 57 s RLS, 26 s FORCE RLS, 0 nevalidních
indexů), syntetický Auth signup/sign-in a RLS sondy. Storage API upload,
download/hash a cleanup syntetického objektu proběhly v oddělené disposable
clone; původní záloha obsahuje 0 Storage objektů. Úplná replay parity vlastníků
a ACL nebyla dosažena: Supabase chráněný event trigger odmítl přehrání role.
Při Storage smoke se po spuštění služby změnily tři předchozí hashe
`storage.migrations` (ID 2, 62, 65) pouze v disposable clone; žádná ruční
oprava ani nové řádky se neprovedly a clone bylo odstraněno. Artefakt proto
zůstává `PASS_WITH_SCOPE_LIMITS`, nikoli úplná recovery PASS.

Vlastník výslovně přijal nedostupnost branch protection/required checks pro
soukromý repozitář na současném tarifu jako **ACCEPTED LIMITATION**, nikoli
PASS. Repo zůstává soukromé, tarif se nemění a exact-head CI, ruční review a
merge gate zůstávají povinné. MASTER 04 zůstává IN PROGRESS do read-only schema
diffu a bezpečného reconciliation ledgeru s oprávněným CLI přístupem a
dokončení zbývajícího recovery scope. Produkce ani MASTER 05 se nemění.

## Historický checkpoint po PR #90

Dokumentační PR [#90](https://github.com/VTCREATIVEstudio/SPARTA-Sosnov-/pull/90)
bylo squash-merged 4. 12. 2026 do `main` jako
`fd29ab205fe2310967c4d0cfe293fb820420e3f9`. PR HEAD byl
`7847eaa9c63c2de1dc3d479e67300c07121053e5`; exact-head CI
[#47374583870](https://github.com/VTCREATIVEstudio/SPARTA-Sosnov-/actions/runs/47374583870)
i post-merge CI
[#47376386680](https://github.com/VTCREATIVEstudio/SPARTA-Sosnov-/actions/runs/47376386680)
skončily SUCCESS na přesných SHA. Post-merge běh dokončil 54 testů PASS a
6 SKIPPED, včetně veřejných E2E, Preview-origin/indexing smoke a syntetického
PostgREST kontraktu. Podmíněné T035 anon/performance kontroly zůstaly SKIPPED.
PR #90 měnilo pouze `CURRENT_STATE.md`, tento report a `docs/TICKETS.md`;
větev zůstala zachována.

Obsahové a vizuální QA důkazy jsou ve screenshotové sadě a v
[strojovém vizuálním auditu](../artifacts/master04/visual-audit.json): 76
vzorků pro 19 tras a viewporty 320/390/768/1440, 0 issues a 0 page errors.
Ručně kontrolované [tabletové zápasy](../artifacts/master04/screenshots/public-matches-tablet-768.jpg),
[mobilní soupiska](../artifacts/master04/screenshots/public-players-page-2-mobile-320.jpg)
a [desktop homepage](../artifacts/master04/screenshots/public-home-desktop-1440.jpg)
potvrzují layout baseline. Tyto screenshoty zachycují nezměněný aplikační
baseline `bf6c8dc`; nejsou důkazem populated Preview pro kandidátní SHA.

Pro přesný kandidát nebyl získán naplněný chráněný Vercel Preview: deployment
z CLI byl chráněný a READY, ale `/hraci?page=2` zobrazilo fallback s 0 profily;
Git-source/API/redeploy skončily CANCELED kvůli Ignored Build Step. Izolovaný
Supabase Preview je ACTIVE_HEALTHY za $0, ale 17 hosted migration version
hodnot se liší a migration endpoint vrací 403. Úplná Auth/Storage/RLS recovery
zůstává NOT VERIFIED. GitHub branch protection/rulesets není možné na private
repo v aktuálním free plánu vynutit (API 403); ruční kontroly nejsou enforcement.
MASTER 04 proto zůstává IN PROGRESS. Produkce ani MASTER 05 se nemění.

## Historický souhrn při PR #84

- Veřejné rozhraní sjednocuje černou, bílou a zlatou identitu; zachovává
  skutečný klubový znak, schválený hero, partnerská loga a siluety bez
  neschválených fotografií.
- Homepage nezobrazuje odloženou sekci novinek. Veřejná soupiska je stránkovaná
  po 12 profilech a používá kompaktní mobilní řádky. Zápasové karty na tabletu
  oddělují strany a skóre a dovolují zalomit dlouhý název soupeře.
- Kontakty, partnerství a osoby vedení zůstávají řízené stávajícím datovým
  modelem. Otomar je aktuální potvrzená osoba; historický Otakar zůstává
  archivován. Dva aktivní profily Zdeňka Sameše jsou zachovány jako dvě identity.
- E2E a produkční build vizuální audit proběhly. Nové screenshoty a strojové
  výsledky jsou v artifacts/master04/.
- Samostatný Supabase Preview projekt za $0 byl vytvořen v organizaci
  VT CREATIVE studio Official. Obsahuje schválený veřejný obsah a dva jasně
  označené syntetické zápasy; nebyla kopírována produkční data.
- Preview migrační schéma obsahuje všech 17 souborů kandidáta ve správném pořadí,
  ale vzdálené `schema_migrations.version` hodnoty byly automaticky vygenerovány
  podle času, nikoli podle verzí souborů. Před jakýmkoli budoucím `db push` musí
  být historie srovnána podporovaným příkazem Supabase CLI `migration repair`.
  Supabase CLI 2.118.0 (`migration list --project-ref`) i CLI 3.5.0
  (`migration list --remote=hnfzqzcqydrdgcsobbxd`) skončily 403
  (`DbConfigLoginRoleStatusError`: účet nemá potřebná oprávnění k endpointu).
  Migrační historie se neupravovala; žádné přímé SQL nebylo použito.
- GitHub branch protection / required checks nelze pro soukromý repozitář
  vynutit bez placeného tarifu. GitHub API vrátilo 403 s požadavkem na upgrade
  na Pro nebo zveřejnění repozitáře. Tarif se neměnil a repozitář zůstává
  soukromý. Manuální kontrola není vydávána za vynucenou ochranu.
- `vercel.json` vypíná Git deployment z main. Po dokumentačním PR #84 zůstal
  projekt `live=false` a SSO chrání všechny deploye. Read-only Vercel query pro
  přesný main SHA `f03ebfc264fecf2b3e76059f2d0e23f639f0d492` našel automatický
  Git záznam ve stavu CANCELED s `target=null` a samostatný ručně vytvořený
  chráněný Preview `dpl_5JhpRvqJEoCinRfdAAQMS8ujSPyD`, READY na přesném SHA,
  také bez Production targetu. Alias a smoke jsou doloženy níže. Zrušený
  automatický check se nevykazuje jako PASS. Historické Vercel dotazy pro
  předchozí merge SHAs jsou v části merge evidence.
  Vercel popisuje per-branch `git.deploymentEnabled` v
  https://vercel.com/docs/project-configuration/git-configuration.

## Merge a post-merge evidence

- PR [#77](https://github.com/VTCREATIVEstudio/SPARTA-Sosnov-/pull/77) měl
  base e677c242f1d169051bfcced1d0d3c12e0c8d46c4 a kandidátní HEAD
  0b8aca8385d868809122ab27c4e122768d229e1e. Exact-head
  [CI run 47286219624](https://github.com/VTCREATIVEstudio/SPARTA-Sosnov-/actions/runs/47286219624)
  skončil SUCCESS; required verify a Vercel check byly PASS. Supabase Preview
  GitHub check byl SKIPPING; datově naplněný Supabase projekt se ověřoval
  samostatně.
- Chráněná Vercel Preview
  [dpl_A4TyyH55AFMpmBEpgzZ6xYCJiWD7](https://sparta-sosnova-aoe5ncify-vaclav2.vercel.app)
  je READY pro větev codex/master-04-release-readiness a přesný HEAD 0b8aca8.
  Alias je
  https://sparta-sosnova-git-codex-master-04-release-readiness-vaclav2.vercel.app;
  deployment nemá Production target. SSO ochrana projektu platí pro všechny
  deploye. Vercel authorized fetch vrátil HTTP 200 na homepage. Build pokračoval přes jednorázové
  commandForIgnoringBuildStep="exit 1" nastavení konkrétního deploymentu;
  projektové Ignore Build Step nebylo změněno.
- Ruční diff review neodhalil blokující nález. GitHub reviewDecision byl
  prázdný (žádný formální review záznam); merge krylo výslovné oprávnění
  vlastníka v této konverzaci. Repository delete_branch_on_merge=false;
  vzdálená větev zůstala zachována na 0b8aca8.
- PR #77 byl squash-merged do main SHA
  c749c135e057f12f407903e157ebb9f91c49edcc. Post-merge
  [CI run 47287792685](https://github.com/VTCREATIVEstudio/SPARTA-Sosnov-/actions/runs/47287792685)
  skončil SUCCESS na přesném SHA c749c135e057f12f407903e157ebb9f91c49edcc.
  Formát, lint, typecheck, unit/component, dependency/secret kontroly, build,
  migrační replay, DB lint/advisors, RLS, Storage smoke a 54 E2E scénářů PASS.
  Šest admin E2E SKIPPED bez testovacích přihlašovacích údajů; dvě podmíněné
  T035 kontroly byly SKIPPED podle workflow guardu. Tyto položky se nepočítají
  jako PASS.
- Read-only Vercel query pro větev main a SHA c749c13 vrátilo nula
  deploymentů. Projekt je live=false, SSO enabled=true/deploymentType=all.
  Poslední Production záznam zůstává CANCELED na původním SHA e677c24.
  Produkční aliasy zůstaly na dřívějších READY deploymentech:
  dpl_96RXVcZCXUgZjfnCmK9nRXbWY8bS a dpl_79bpDR6hBVSfT6FUeP6Z3iNFaHsM.
- V PR checks byl Vercel Preview Comments PASS; šest administrátorských
  Playwright scénářů bylo SKIP bez testovacích přihlašovacích údajů. V PR CI
  byly dvě podmíněné T035 kontroly SKIPPED, protože detekce nenašla relevantní
  změny T035. V post-merge push CI byly tyto PR-only kontroly SKIPPED podle
  trigger guardu. Žádné z přeskočení není vykazováno jako PASS.
- Následný status/test PR [#78](https://github.com/VTCREATIVEstudio/SPARTA-Sosnov-/pull/78)
  na HEAD cf01a3e zachytil jeden E2E timeout při odkazu na profil po prokliku
  stránkování. Test nečekal na změnu URL po odkazu Další a mohl během navigace
  pracovat se starým DOM. Oprava přidává explicitní čekání na cílovou stránku po
  každém kroku. Cílený Playwright test po opravě prošel 1/1 při read-only
  připojení k izolovanému Supabase Preview. Exact-head CI
  [47291601777](https://github.com/VTCREATIVEstudio/SPARTA-Sosnov-/actions/runs/47291601777)
  na opraveném commitu be8d0bf skončilo SUCCESS: 54 E2E PASS / 6 admin SKIP.
  Vercel check PR #78 skončil „Canceled by Ignored Build Step“ a Supabase
  Preview check byl SKIPPED; tyto stavy nejsou PASS. Vercel Preview Comments
  check byl PASS. Původní neúspěšný běh
  [47289230871](https://github.com/VTCREATIVEstudio/SPARTA-Sosnov-/actions/runs/47289230871)
  zůstává v historii a není označen jako PASS.
- PR #78 byl následně squash-merged do main SHA
  `915b0584d43bd0964917c5e111f32e28b45875c2`. Jeho finální exact-head CI
  [47293378560](https://github.com/VTCREATIVEstudio/SPARTA-Sosnov-/actions/runs/47293378560)
  prošlo na SHA `d546d631838fb546c7e612aa6c332a3b9af9c441`; post-merge CI
  [47294718115](https://github.com/VTCREATIVEstudio/SPARTA-Sosnov-/actions/runs/47294718115)
  prošlo na přesném merge SHA `915b0584d43bd0964917c5e111f32e28b45875c2`.
  Obě CI vykazují 54 E2E PASS a 6 administrátorských SKIP. Vercel PR check
  zůstal CANCELED a Supabase check SKIPPED; Vercel Preview Comments byl PASS.

- PR [#79](https://github.com/VTCREATIVEstudio/SPARTA-Sosnov-/pull/79) změnil
  pouze dokumentaci a byl squash-merged do main jako
  `c6e3b6b97183fe856e879cc0a57b6dbad042927a`. Exact-head CI
  [47299986584](https://github.com/VTCREATIVEstudio/SPARTA-Sosnov-/actions/runs/47299986584)
  prošlo na HEAD `e79e90982c80340393442fb93df87b2b8dfece97`; post-merge CI
  [47301553896](https://github.com/VTCREATIVEstudio/SPARTA-Sosnov-/actions/runs/47301553896)
  prošlo na přesném main SHA. Oba běhy měly 54 E2E PASS / 6 admin SKIP.
  Podmíněné T035 kontroly byly SKIPPED; Vercel check byl CANCELED kvůli
  Ignored Build Step a Supabase Preview check SKIPPED. Vercel Preview Comments
  byl PASS. Žádné SKIP/CANCELED se nepočítá jako PASS.

- PR [#80](https://github.com/VTCREATIVEstudio/SPARTA-Sosnov-/pull/80) změnil
  pouze dokumentaci a byl squash-merged do main jako
  `df910b883a05ce233590adb41e843ba6d02c663f`. Exact-head CI
  [47305367586](https://github.com/VTCREATIVEstudio/SPARTA-Sosnov-/actions/runs/47305367586)
  prošlo na HEAD `3bebfced962cf44a854f45c0920b07c33069de50`; post-merge CI
  [47307328285](https://github.com/VTCREATIVEstudio/SPARTA-Sosnov-/actions/runs/47307328285)
  prošlo na přesném merge SHA. Oba běhy měly 54 E2E PASS / 6 admin SKIP;
  T035 kontroly byly SKIPPED. Vercel check deployment byl CANCELED kvůli
  Ignored Build Step, Supabase Preview check SKIPPED a Vercel Preview Comments
  PASS. Tyto stavy nejsou zaměněny za PASS celé Preview build kontroly.

- PR [#81](https://github.com/VTCREATIVEstudio/SPARTA-Sosnov-/pull/81) změnil
  pouze dokumentaci a byl squash-merged do main jako
  `439ee8975cde03a6c006e1850ed5c151616a44e8`. Exact-head CI
  [47310486455](https://github.com/VTCREATIVEstudio/SPARTA-Sosnov-/actions/runs/47310486455)
  prošlo na HEAD `6c83f3e9f4054db82186996e69aa2d6b37116a29`; post-merge CI
  [47311885956](https://github.com/VTCREATIVEstudio/SPARTA-Sosnov-/actions/runs/47311885956)
  prošlo na přesném merge SHA. Oba běhy měly 54 E2E PASS / 6 admin SKIP;
  T035 kontroly byly SKIPPED. Vercel check deployment byl CANCELED kvůli
  Ignored Build Step a Supabase Preview check SKIPPED. Vercel query pro merge
  SHA vrátilo nula deploymentů.

- PR [#82](https://github.com/VTCREATIVEstudio/SPARTA-Sosnov-/pull/82) byl
  dokumentační a byl squash-merged jako `0570c895f22e133be3ba36f1c0a8a8e58d18eb1d`.
  Jeho post-merge CI
  [47315686141](https://github.com/VTCREATIVEstudio/SPARTA-Sosnov-/actions/runs/47315686141)
  selhalo: po SPA stránkování dočasně současně existovaly starý a nový streamed
  canonical, takže strict Playwright locator v `tests/e2e/players.spec.ts`
  našel dva prvky.
- Opravné PR [#83](https://github.com/VTCREATIVEstudio/SPARTA-Sosnov-/pull/83)
  po klientské navigaci znovu načte cílovou `/hraci?page=2` a ověří serverový
  canonical i indexable robots metadata. Opakování cíleného stránkovacího testu
  prošlo 5/5 a celý `players.spec.ts` 11/11. Exact-head CI
  [47318761258](https://github.com/VTCREATIVEstudio/SPARTA-Sosnov-/actions/runs/47318761258)
  skončilo SUCCESS na HEAD `78d4fc3df141eaecbb378230344000c927f8d4e4`:
  54 E2E PASS / 6 admin SKIP; Vercel a Preview Comments PASS, Supabase Preview
  GitHub check SKIPPED. PR #83 byl autorizovaně squash-merged jako přesný
  kódový main SHA `bf6c8dc280b5da456739de4c5ee77482a0300370`.
- Post-merge CI
  [47322560535](https://github.com/VTCREATIVEstudio/SPARTA-Sosnov-/actions/runs/47322560535)
  skončilo SUCCESS na přesném SHA `bf6c8dc280b5da456739de4c5ee77482a0300370`.
  Format, lint, typecheck, 436 unit/component tests, dependency audit, secret
  scan, builds, DB lint/advisors, DB/RLS tests, Storage smoke a 54 E2E PASS;
  6 unit/component a 6 administrátorských E2E testů bylo SKIPPED. Supabase
  Preview GitHub check zůstává SKIPPED; jeho stav není zaměněn za PASS.
- Finální chráněná Vercel Preview
  [dpl_B7Xsc82VH9RbmRzfKtKuVhP2hF6N](https://sparta-sosnova-rmba730m5-vaclav2.vercel.app)
  je READY na stejném main SHA přes větev `codex/master-04-final-preview`,
  s aliasem
  `https://sparta-sosnova-git-codex-master-04-final-preview-vaclav2.vercel.app`.
  Deployment má `target=null`, žádný Production target, projekt `live=false`
  a SSO ochranu `enabled=true/deploymentType=all`. Autorizovaný chráněný fetch
  `/hraci?page=2` vrátil HTTP 200, jediný canonical s očekávaným page-2 URL a
  12 profilových odkazů. Remote větve PR #83 a Preview zůstaly zachovány.

## Dokumentační closeout PR #84

PR [#84](https://github.com/VTCREATIVEstudio/SPARTA-Sosnov-/pull/84) byl
dokumentační a squash-merged do main jako `f03ebfc264fecf2b3e76059f2d0e23f639f0d492`.
Jeho exact-head CI
[#47325701963](https://github.com/VTCREATIVEstudio/SPARTA-Sosnov-/actions/runs/47325701963)
skončilo SUCCESS na `e457a690abb8b66e1a7d1343b504c54ac05aa35a`; post-merge CI
[#47327028831](https://github.com/VTCREATIVEstudio/SPARTA-Sosnov-/actions/runs/47327028831)
skončilo SUCCESS na přesném main SHA `f03ebfc264fecf2b3e76059f2d0e23f639f0d492`.
E2E mělo 54 PASS / 6 administrátorských SKIP. GitHub Vercel check byl
Canceled by Ignored Build Step a Supabase Preview check SKIPPED; ani jedno
není vydáváno za PASS.

Chráněný ručně vytvořený Preview
[`dpl_5JhpRvqJEoCinRfdAAQMS8ujSPyD`](https://sparta-sosnova-es0c87g3a-vaclav2.vercel.app)
je READY na stejném SHA přes větev `codex/master-04-final-preview`; jeho alias je
[`sparta-sosnova-git-codex-master-04-final-preview-vaclav2.vercel.app`](https://sparta-sosnova-git-codex-master-04-final-preview-vaclav2.vercel.app).
Deployment má `target=null`; projekt má `live=false` a SSO
`enabled=true/deploymentType=all`. Chráněný `vercel curl` na `/hraci?page=2`
vrátil HTTP 200, přesně jeden canonical a 12 odkazů na hráče. Automatický
main Git deployment záznam byl CANCELED a nevytvořil Production target;
produkční aliasy zůstaly beze změny.

## Dokumentační closeout PR #85 a Preview na main SHA 22f3203

Dokumentační PR [#85](https://github.com/VTCREATIVEstudio/SPARTA-Sosnov-/pull/85)
byl squash-merged do main jako `22f3203eff73111720c625838e808dd38fd03471`.
Exact-head CI
[#47332820572](https://github.com/VTCREATIVEstudio/SPARTA-Sosnov-/actions/runs/47332820572)
skončilo SUCCESS na kandidátním SHA; post-merge CI
[#47334564558](https://github.com/VTCREATIVEstudio/SPARTA-Sosnov-/actions/runs/47334564558)
skončilo SUCCESS na přesném main SHA `22f3203eff73111720c625838e808dd38fd03471`.

Protected Preview
[`dpl_6QgRj2Px4Gwdpdj7gmxo61eG65cb`](https://sparta-sosnova-3vz0ezbhd-vaclav2.vercel.app)
je READY pro `codex/master-04-final-preview` a přesný SHA `22f3203`. Branch alias
je
[`sparta-sosnova-git-codex-master-04-final-preview-vaclav2.vercel.app`](https://sparta-sosnova-git-codex-master-04-final-preview-vaclav2.vercel.app).
Deployment má `target=null`, projekt `live=false` a SSO
`enabled=true/deploymentType=all`. Chráněný `vercel curl` přes branch alias na
`/hraci?page=2` vrátil HTTP 200, přesně jeden canonical a 12 profilových odkazů.
Vercel GitHub check zůstal CANCELED kvůli Ignored Build Step a Supabase Preview
check SKIPPED; ruční Vercel API Git build s jednorázovým
`commandForIgnoringBuildStep="false"` změnil pouze nastavení tohoto deploymentu.
Projektové Ignore Build Step se neměnilo. Produkční domény a aliasy zůstaly beze
změny.

Preview branch-scoped Supabase URL odpovídá izolovanému projektu
`hnfzqzcqydrdgcsobbxd` v organizaci VT CREATIVE studio Official; jeho stav je
`ACTIVE_HEALTHY` a cena je $0. Read-only `get_issues` nevrátil kritická issue;
Auth settings endpoint vrátil HTTP 200. Všech 34 tabulek v `public` má RLS
zapnuté. Buckety `club-public` (public) a `club-originals` (private) existují,
ale oba mají 0 Storage objektů. To nedokládá plný Auth login ani obnovu bajtů.
Všech 17 názvů aplikovaných migrací odpovídá zdrojovým souborům, avšak remote
`version` ledger používá jiné časové hodnoty. Supabase CLI `migration list`
stále končí 403, proto podporovaná `migration repair` nebyla bezpečně spuštěna.
Ledger nebyl změněn a přímé SQL metadata zápisy nebyly použity. Full
recovery/Auth/Storage/RLS acceptance zůstává NOT
VERIFIED. GitHub branch protection pro soukromý repozitář zůstává nedostupné bez
placeného tarifu. MASTER 04 proto zůstává IN PROGRESS.

## Dokumentační closeout PR #86 a Preview na main SHA 78fdac9

Dokumentační PR [#86](https://github.com/VTCREATIVEstudio/SPARTA-Sosnov-/pull/86)
byl squash-merged do main jako 78fdac9bb432150b856fd8ac12d317630fbacbaf.
Exact-head CI
[#47340465465](https://github.com/VTCREATIVEstudio/SPARTA-Sosnov-/actions/runs/47340465465)
skončilo SUCCESS na kandidátním SHA; post-merge CI
[#47342494047](https://github.com/VTCREATIVEstudio/SPARTA-Sosnov-/actions/runs/47342494047)
skončilo SUCCESS na přesném main SHA.

Protected Vercel Preview
[dpl_DuTe4FWL9X7SmaxLvAeVsH1YA9UD](https://sparta-sosnova-6emj7mlff-vaclav2.vercel.app)
je READY na stejném SHA přes větev codex/master-04-final-preview. Branch alias
je
[sparta-sosnova-git-codex-master-04-final-preview-vaclav2.vercel.app](https://sparta-sosnova-git-codex-master-04-final-preview-vaclav2.vercel.app).
Deployment má target=null, projekt live=false a SSO enabled=true/all. Chráněný
fetch /hraci?page=2 vrátil HTTP 200, jeden canonical a 12 odkazů na hráče.
Build vznikl Git-source API s jednorázovým commandForIgnoringBuildStep=false;
projektové nastavení Ignore Build Step ani produkční aliasy se neměnily.
Automatický Vercel Git check zůstal CANCELED a Supabase Preview check SKIPPED;
tyto stavy nejsou PASS.

Supabase Preview hnfzqzcqydrdgcsobbxd je ACTIVE_HEALTHY. Read-only issue check
nevrátil critical findings; z 34 veřejných tabulek má RLS všech 34. Storage
buckety club-public/public a club-originals/private mají oba 0 objektů. Supabase
MCP aktuálně uvádí 17/17 shodných migračních názvů, ale všech 17 hosted version
hodnot se liší od verzí lokálních souborů. CLI 3.5.0 s explicitním
--remote=hnfzqzcqydrdgcsobbxd vrací DbConfigLoginRoleStatusError 403.
Migration repair ani db push nebyly spuštěny; úplná Auth/Storage/recovery
verifikace zůstává NOT VERIFIED.

GitHub branch-protection API vrací 403 s požadavkem na GitHub Pro nebo veřejnou
viditelnost. Repo zůstává soukromé; tarif ani viditelnost se neměnily. MASTER 04
zůstává IN PROGRESS; produkce a MASTER 05 se nemění.

## Historický checkpoint po PR #87 a Preview na main SHA dd9df259

Dokumentační PR [#87](https://github.com/VTCREATIVEstudio/SPARTA-Sosnov-/pull/87)
byl squash-merged do main jako
`dd9df259fb01b2ac916b909650a5363b3e70297f`. PR změnilo pouze tento report,
`CURRENT_STATE.md` a `docs/TICKETS.md`; aplikační kód se nezměnil. Exact-head CI
[#47349338266](https://github.com/VTCREATIVEstudio/SPARTA-Sosnov-/actions/runs/47349338266)
skončilo SUCCESS na `533f3a0c9ba788f5d0413967580a4f00add6b252`; post-merge CI
[#47351466971](https://github.com/VTCREATIVEstudio/SPARTA-Sosnov-/actions/runs/47351466971)
skončilo SUCCESS na přesném main SHA `dd9df259fb01b2ac916b909650a5363b3e70297f`.
Formální GitHub `reviewDecision` bylo prázdné. Ruční diff review proběhl a
merge krylo výslovné oprávnění vlastníka; vzdálená větev zůstala zachována.

Post-merge CI PASS zahrnuje format, lint, typecheck, unit/component testy,
dependency audit, secret scan, buildy bez a s veřejnou Supabase konfigurací,
migrační replay, DB lint/advisors, DB/RLS testy, Storage smoke a veřejné E2E.
Podmíněné T035 anon/PostgREST a performance kroky byly SKIPPED kvůli tomu, že
se v PR neměnily příslušné oblasti; šest admin E2E bylo SKIPPED bez testovacích
přihlašovacích údajů. Tato přeskočení nejsou vydávána za PASS.

Chráněný Preview
[`dpl_D8Y8DQwAwGfYcUz68aua9vgpHWH3`](https://sparta-sosnova-2zpnmo1s3-vaclav2.vercel.app)
je READY na přesném main SHA `dd9df259…` přes větev
`codex/master-04-final-preview`; alias je
[`sparta-sosnova-git-codex-master-04-final-preview-vaclav2.vercel.app`](https://sparta-sosnova-git-codex-master-04-final-preview-vaclav2.vercel.app).
Deployment má `target=null`, projekt `live=false` a SSO
`enabled=true/deploymentType=all`. Chráněné fetch `/`, `/zapasy`, `/partneri`
a `/hraci?page=2` vrátily HTTP 200; `/hraci?page=2` má jediný správný canonical
a 12 profilových odkazů. Automatické Git nasazení z `main` zůstává vypnuté v
`vercel.json`; produkční deployment/aliasy nebyly změněny. Dřívější stable
aliasy zůstaly přiřazené deploymentům `dpl_96RXVcZCXUgZjfnCmK9nRXbWY8bS` a
`dpl_79bpDR6hBVSfT6FUeP6Z3iNFaHsM`.

Branch `codex/master-04-final-preview` byla fast-forwardnuta a pushnuta z
`78fdac9` na `dd9df259`, bez dalších lokálních změn. Vercel env metadata jsou
omezená na `preview` a tuto větev, bez hlášených security issue. Supabase
Preview zůstává `ACTIVE_HEALTHY`, organizace má free plan a ověřená cena je
$0/měsíc. Projekt obsahuje schválený klubový obsah a dva syntetické QA zápasy;
produkční data se nekopírovala. Databáze má 34/34 veřejných tabulek s RLS a oba
Storage buckety mají 0 objektů. Migrační názvy odpovídají 17 lokálním souborům,
ale všech 17 vzdálených `version` hodnot se liší. CLI 3.5.0 vrací na remote
migration endpointu `DbConfigLoginRoleStatusError` 403; `migration repair` ani
`db push` nebyly spuštěny. Úplná Auth/Storage/recovery verifikace zůstává NOT
VERIFIED.

Read-only dotazy k branch protection i repository rulesets vracejí 403:
GitHub požaduje Pro nebo veřejnou viditelnost. Repo zůstává private a tarif se
nemění. PR + přesná CI + explicitní owner approval je bezpečná ruční
kompenzace, nikoli vynucený check. MASTER 04 proto zůstává IN PROGRESS.

## Aktuální checkpoint po PR #88 — main SHA d70b3c7

Dokumentační PR [#88](https://github.com/VTCREATIVEstudio/SPARTA-Sosnov-/pull/88)
byl squash-merged do main na SHA
d70b3c7eb47c6ea65cfa1687987a9efdac9aa9e1. Přesný PR HEAD byl
eaeada156b0cdd97cc9d40dbc28ca2f4a1366e56; exact-head CI
[#47357803339](https://github.com/VTCREATIVEstudio/SPARTA-Sosnov-/actions/runs/47357803339)
a post-merge CI
[#47359489560](https://github.com/VTCREATIVEstudio/SPARTA-Sosnov-/actions/runs/47359489560)
skončily SUCCESS na přesných kandidátních a merge SHA. PR změnilo pouze tento
report, CURRENT_STATE.md a docs/TICKETS.md. Formální reviewDecision bylo
prázdné; diff byl ručně zkontrolován, merge krylo výslovné oprávnění vlastníka
a vzdálená větev zůstala zachována. PR #84–#88 byla dokumentační; produktový
kódový baseline zůstává bf6c8dc280b5da456739de4c5ee77482a0300370.

Chráněný Vercel Preview
[dpl_C47vc9rT7vP9Vgak1WevVfYqGJPg](https://sparta-sosnova-5jgezd6p1-vaclav2.vercel.app)
je READY na přesném main SHA d70b3c7, přes větev
codex/master-04-final-preview. Alias je
[sparta-sosnova-git-codex-master-04-final-preview-vaclav2.vercel.app](https://sparta-sosnova-git-codex-master-04-final-preview-vaclav2.vercel.app).
Deployment metadata potvrzují target=null, projekt live=false, SSO
enabled=true/deploymentType=all. Autorizované fetch /, /zapasy, /partneri
a /hraci?page=2 vrátily HTTP 200; stránka 2 má jediný canonical a 12
profilových odkazů. Homepage vykreslila hero a obsah bez unavailable fallbacku.
Preview obsahuje syntetické QA zápasy a neobsahuje kopii produkční databáze.
Produkční deploymenty ani aliasy se nezměnily; vercel.json nadále vypíná
automatické Git nasazení z main.

Post-merge CI PASS zahrnuje format, lint, typecheck, unit/component testy,
dependency audit, secret scan, buildy, migrační replay, DB lint/advisors,
DB/RLS testy, Storage smoke a veřejné E2E. Podmíněné T035 anon/PostgREST a
performance kroky byly SKIPPED kvůli absenci relevantních změn; šest admin E2E
bylo SKIPPED bez testovacích přihlašovacích údajů. Tyto stavy nejsou PASS.

CI artefakt t029-preview-visual z kontrolovaného PR běhu pochází z
Preview-origin/no-env E2E. Jeho Playwright test očekává záměrný fallback
„Data webu jsou dočasně nedostupná“ a snímá statické testovací prostředí; tento
artefakt není důkazem naplněného designu. Vizuální QA je doloženo samostatnými
28 screenshoty a 76 route/viewport vzorky v artifacts/master04/. Vykreslený app
kód se od jejich baseline bf6c8dc nezměnil. Finální d70 Preview má samostatný
chráněný HTTP smoke popsaný výše.

Read-only stav izolovaného Supabase Preview
hnfzqzcqydrdgcsobbxd: projekt ACTIVE_HEALTHY, organizace
VT CREATIVE studio Official, free plán a cena $0/měsíc; 34/34 veřejných
tabulek má RLS a oba Storage buckety mají 0 objektů. Databáze obsahuje schválený
klubový obsah a dva syntetické QA zápasy, nikoli produkční kopii. Názvy všech
17 hosted migrací odpovídají lokálním souborům, ale všech 17 hosted version
hodnot se liší. Supabase CLI 3.5.0 vrací z migration endpointu
DbConfigLoginRoleStatusError 403. Nebyl spuštěn migration repair, db push
ani přímý SQL zápis. Úplná recovery, Auth login/obnova a Storage byte restore
zůstávají NOT VERIFIED.

Read-only dotazy pro GitHub branch protection a rulesets vrací 403:
v soukromém repozitáři vyžaduje GitHub Pro nebo veřejnou viditelnost. Nebyl
změněn tarif, viditelnost repozitáře ani pravidla. Ruční review, exact-head CI
a owner approval zůstávají procesní kompenzací, nikoli enforcement. Při
zachování soukromí a limitu bez placených služeb není dostupná bezpečná změna,
která by toto omezení vynutila; jiné varianty vyžadují samostatné rozhodnutí
vlastníka.

## Změny implementace

| Oblast | Změna a dopad |
|---|---|
| Homepage | Odstraněn render i datové načítání novinek, které zůstávají odložené. Hero, zápasy, partneři a klubová identita zůstávají napojené na existující zdroje. Upravené překryvy a zlaté akcenty drží hierarchii bez nových assetů. |
| Zápasy | Zhuštěna prezentace; soupeř a skóre mají na tabletovém rozměru oddělené sloupce a dlouhý název se zalamuje. Dvou-sloupcové seznamy se používají až na širokém desktopu. |
| Hráči | Serverové stránkování po 12, stabilní odkazy na profil, validace stránkovacího parametru a noindex pro neplatnou či neexistující stránku. Mobil používá kompaktní horizontální kartu a siluetu. |
| Shell | Veřejná navigace a patička používají klidnější tmavý povrch a jemný zlatý okraj. |
| Vercel | Git deployment z main je vypnut v repozitářovém vercel.json. Preview větev zůstává povolena. |
| Vývojové závislosti | Lockfile aktualizuje tranzitivní cross-spawn na 7.1.2 a ws na 8.23.1 podle opravených upstream verzí; bez změny package.json, nové dependency nebo runtime. Úplný audit po čistém npm ci má 0 zranitelností. |
| QA | Testy pokrývají odstranění novinek z homepage, stránkování, duplicitní zobrazovaná jména, dlouhé názvy, odkazy z klávesnice, rozměry dotykových cílů a naplněný syntetický stav zápasů. |

Nebyla přidána produkční závislost, databázová migrace, nová funkce ani změna
CRUD/RLS. supabase/fixtures/master04_visual_review_synthetic.sql je pouze
výslovný QA fixture, nikoli migrační soubor nebo produkční seed.

## Vizuální a funkční evidence

Přiložená MASTER 03 baseline měla 87 status záznamů, 29 tras ve třech šířkách,
nula chyb prohlížeče a nula WCAG 2.2 A/AA nálezů. MASTER 04 ověřil 19 tras při
320, 390, 768 a 1440 px, celkem 76 vzorků. Očekávaný neexistující zápasový
slug vrací 404; ostatní zkoumané trasy vracejí 200. Audit nahlásil nula
vizuálních problémů a nula chyb stránky. Playwright čeká na hydratovaný obsah
a dokončení fontů před snímkem.

Bylo pořízeno 28 screenshotů: homepage, zápasy, syntetický detail zápasu,
partneři, soupiska, druhá stránka soupisky a A-tým; každá obrazovka je zachycena
ve všech čtyřech šířkách. Před předáním byly odstraněny čtyři staré screenshoty
kontaktů; do repozitáře se nepřidávají hodnoty kontaktů.

Příklady:

- [Homepage desktop](../artifacts/master04/screenshots/public-home-desktop-1440.jpg)
- [Homepage mobil 320 px](../artifacts/master04/screenshots/public-home-mobile-320.jpg)
- [Zápasy tablet](../artifacts/master04/screenshots/public-matches-tablet-768.jpg)
- [Soupiska mobil 320 px](../artifacts/master04/screenshots/public-players-mobile-320.jpg)
- [Druhá strana soupisky](../artifacts/master04/screenshots/public-players-page-2-mobile-390.jpg)
- [Audit tras](../artifacts/master04/visual-audit.json)
- [Lokální výkon](../artifacts/master04/performance-audit.json)

Produkční build na lokálním loopbacku naměřil CLS 0 ve všech čtyřech šířkách.
FCP/LCP bylo 120/152 ms při 320 px, 48/48 ms při 390 px, 72/72 ms při 768 px
a 56/56 ms při 1440 px. Jde o lokální Chromium měření bez produkční síťové
latence; nejde o produkční Core Web Vitals. Vzorky homepage měly 23 až 25
same-origin zdrojů a přibližně 0,55 až 0,91 MB zakódovaných dat.

Funkční E2E sada má 54 PASS a 6 SKIP. Přeskočeno bylo šest administrátorských
průtoků, protože nebyly dodány testovací přihlašovací údaje. Veřejné testy
ověřily mobilní menu a skip link, reduced motion, overflow 320/390/768/1440,
stránkování, klávesnici, touch targety, kontakt bez výpisu jeho hodnot,
syntetický naplněný stav zápasů a detailů.

Domovský vizuální screenshot obsahuje dva fiktivní, výrazně označené MASTER 04
zápasy pouze v izolovaném Preview: jejich text výslovně říká „Syntetická
testovací soutěž MASTER 04“. Jsou používány pro měření délky názvů a skóre; nejde
o klubové výsledky ani rozpis. Novinky, galerie a tabulka/statistiky zůstávají
mimo hlavní navigaci a sitemap s noindex/empty/unavailable chováním dle MASTER
03. Jejich nový obsah nebyl publikován.

CI artefakt t029-preview-visual z PR běhu pochází z Preview-origin/no-env E2E.
Jeho test výslovně očekává fallback „Data webu jsou dočasně nedostupná“ a
snímá statické testovací prostředí. Tento artefakt není důkazem naplněného
designu. Naplněné vizuální QA je oddělené: 28 výše uvedených screenshotů a
76 route/viewport vzorků ze samostatného harnessu. Chráněný naplněný Preview
se kontroluje zvláštním SSO HTTP smoke. App kód se mezi vizuálním baseline
bf6c8dc a d70 nezměnil.

## Datová a bezpečnostní baseline

Při izolovaném Preview ověřený veřejný obsah tvořilo 36 potvrzených hráčských
identit, tři aktivní partneři, jedno aktuální publikované vedení s Otomarem a
čtyři veřejná kontaktní pole. Hodnoty kontaktů nejsou součástí tohoto reportu.
Historický Otakar zůstává archivován/neaktivní. Aktivní stejnojmenné profily
Zdeňka Sameše mají různé interní identity a nebyly sloučeny.

Nepodařilo se doložit aktuální zápasová data z nezávislého zdroje. Proto žádný
syntetický výsledek není považován za skutečný. Schválený historický import
MASTER 02 a jeho idempotence bez duplicit zůstávají doloženy v
[MASTER 02 reportu](MASTER_02_INTEGRATION.md); MASTER 04 importér ani datový model neměnil.

Anonymní get_public_matches() v izolovaném projektu vrátil oba syntetické
zápasy; schválené kontakty nebyly vypsány. Existující Supabase advisory
upozornění se týkají dříve přítomných SECURITY DEFINER RPC a informačních
poznámek k indexům. Nejde o nové pravidlo či změnu DB v této větvi. RLS a Auth
testy MASTER 03/T035 jsou zdokumentované v odkazovaných reportech; plná izolovaná
obnova produkční zálohy nebyla v MASTER 04 opakována.

### Migrační historie Preview

Read-only migrace produkčního projektu byly právě ověřeny: přesně 12 položek,
od 20260831160000_foundation_and_identity po
20261009210000_f4_restrict_anon_public_columns. Kódový kandidát obsahuje 17
migračních souborů; pět dalších v pořadí je:

1. 20261128085859_t031_sec_04_consolidated_database_security
2. 20261201042152_t035_public_matches_resource_bounds
3. 20261202041307_master02_confirmed_leadership
4. 20261202123000_master02_historical_standing_snapshots
5. 20261202170000_master03_correct_confirmed_leadership

Izolovaný Preview má odpovídající názvy všech 17 aplikovaných migrací, ale
serverové version hodnoty byly automaticky vygenerovány a neodpovídají časovým
verzím souborů v Git:

| Version v Preview | Odpovídající verze souboru v Git |
|---|---|
| 20261204054938 | 20260831160000 |
| 20261204054939 | 20260831161000 |
| 20261204054940 | 20260831162000 |
| 20261204054941 | 20260831163000 |
| 20261204054942 | 20260831164000 |
| 20261204054943 | 20260831165000 |
| 20261204054944 | 20260906190035 |
| 20261204054945 | 20260928125841 |
| 20261204054946 | 20260928153205 |
| 20261204054947 | 20261009120000 |
| 20261204054949 | 20261009140000 |
| 20261204054950 | 20261009210000 |
| 20261204055019 | 20261128085859 |
| 20261204055021 | 20261201042152 |
| 20261204055024 | 20261202041307 |
| 20261204055026 | 20261202123000 |
| 20261204055028 | 20261202170000 |
Read-only Supabase MCP SQL ověřilo všech 17 migračních názvů a uložená SQL těla
proti souborům v Git: po oříznutí pouze koncového whitespace se pro všech 17
shodují délky a MD5. Hosted version hodnoty jsou jiné automaticky generované
identifikátory. To prokazuje obsah evidovaných migrací, ale nenahrazuje diff
skutečného schématu. Příčina CLI 403 zůstává UNKNOWN; přímé MCP SQL čtení ledgeru
funguje. Supabase migration repair je podporovaný způsob opravy historie a
nemění SQL schéma; viz
[oficiální průvodce](https://supabase.com/docs/guides/deployment/database-migrations).
Příkaz db diff vytváří shadow databázi z lokálních migrací a porovnává ji s
cílem podle [CLI dokumentace](https://supabase.com/docs/reference/cli/supabase-db-diff).

Před jakýmkoli budoucím db push musí oprávněný operátor nejprve porovnat skutečné
schéma Preview s izolovaným shadow replayem všech 17 lokálních migrací. Použít
přímé DB URI z Dashboardu pouze lokálně:

    supabase db diff --db-url $DatabaseUrl --use-pg-delta

Nepřidávat -f. Pokud výsledek není „No schema changes found“, zastavit před
repair a zkontrolovat rozdíly. Pouze při prázdném diffu označit generované
remote version hodnoty z levého sloupce jako reverted a odpovídající verze
lokálních souborů z pravého sloupce jako applied pomocí migration repair.
Potom ověřit všech 17 verzí přes migration list --db-url. Nepoužívat
UPDATE/DELETE přímo na supabase_migrations.schema_migrations. Do chatu nepatří
DB URI, heslo ani token. Produkční migrace ani oprava produkční historie nebyla
provedena.

Owner-operated pořadí po prázdném diffu:

    supabase migration repair --db-url $DatabaseUrl --status reverted 20261204054938 20261204054939 20261204054940 20261204054941 20261204054942 20261204054943 20261204054944 20261204054945 20261204054946 20261204054947 20261204054949 20261204054950 20261204055019 20261204055021 20261204055024 20261204055026 20261204055028
    supabase migration repair --db-url $DatabaseUrl --status applied 20260831160000 20260831161000 20260831162000 20260831163000 20260831164000 20260831165000 20260906190035 20260928125841 20260928153205 20261009120000 20261009140000 20261009210000 20261128085859 20261201042152 20261202041307 20261202123000 20261202170000
    supabase migration list --db-url $DatabaseUrl

Repair se nesmí spustit, dokud skutečný schema diff nepotvrdí shodu.

## Release a rollback runbook pro MASTER 05

Tento postup připravuje kontrolní body; neautorizuje produkční spuštění.

### 1. Baseline a předpoklady

1. Zachytit aktuální přesný main SHA, GitHub CI, Vercel Production/alias mapu
   a supabase_migrations.schema_migrations; odmítnout neznámou nebo změněnou
   baseline. MASTER 04 zahájil z e677c242f1d169051bfcced1d0d3c12e0c8d46c4.
2. Produkční DB read-only výpis má nyní 12 migrací a končí
   20261009210000_f4_restrict_anon_public_columns. Nepřepisovat tuto historii.
3. Vercel projekt sparta-sosnova je live=false, SSO je zapnuto pro všechny
   deploye. Nejnovější Production záznam pro e677c24 je CANCELED. Produkční
   aliasy nyní zůstávají na dřívějších deploymentech dpl_96RXVcZCXUgZjfnCmK9nRXbWY8bS
   a dpl_79bpDR6hBVSfT6FUeP6Z3iNFaHsM; před MASTER 05 jejich mapu znovu načíst.
4. Než se začne s DB změnou, vyřešit nesoulad migrační historie izolovaného
   Preview přes Supabase CLI a ověřit jej příkazem migration list. Změnu
   přístupu/autorizace nepřenášet na produkci.

### 2. Obsah, migrace a duplicity

1. Uchovat read-only export produkčního výchozího stavu, verzi schématu, RLS,
   počty klíčových řádků a kontrolní součty; bez kontaktů, session tokenů a
   hesel v logu.
2. Pro kandidáta znovu zkontrolovat změněné migrační soubory. MASTER 04 žádnou
   produkční migraci nepřidává; CI sekvenčně ověřuje baseline 12 → 14 → 17 a
   schema snapshoty.
3. Pokud se v MASTER 05 bude importovat obsah, použít pouze vlastníkem
   schválený vstup, dry-run, počty, SHA-256 a idempotentní klíče/crosswalk.
   Opakovat import jen v izolované DB; před zápisem požadovat stejné počty a
   žádné nové duplicity. Názvy samotné nesloučí hráče.
4. Produkční zápis ani import neprovádět v rámci tohoto MASTER 04. Historický
   MASTER 02 import není potvrzením nových aktuálních výsledků.

### 3. Záloha, izolovaný restore a replay

**Stav aktuální recovery evidence: PASS_WITH_SCOPE_LIMITS.** Artefakt
P:\MASTER04-RECOVERY-20261204-9134a00bc9\recovery-verification.json má SHA-256
0C7A91574F6DF00E792823F17BF5F51CCA8657FB0C7C07EF596E7ADC670EF49A. Ověřená
záloha o velikosti 638894 B odpovídá M3 manifestu; restore do nového izolovaného
cíle skončil exit 0. Obnovený DB obsahuje 73 tabulek, 57 s RLS a 26 s FORCE RLS,
bez neplatných indexů. RLS sondy ověřily přístup k vlastnímu profilu, veřejnou
soupisku pro anon a zákaz čtení Auth uživatelů. Izolovaný Auth health, signup a
sign-in syntetického účtu vrátily HTTP 200. Storage API ověřilo syntetický
upload/download se shodným hashem a následný úklid.

Scope limits: archiv obsahuje 0 Storage objektů, jejich zálohované bajty tudíž
nelze obnovit ani porovnat. Restore použil --no-owner --no-acl; obnova vlastníků
a ACL byla v Supabase Postgresu zastavena chráněným event triggerem (16 rolí se
přehrálo). Recovery JSON zaznamenává jeden publikovaný port, jeho host binding
nebyl v tomto průchodu ověřen. Testovaný disposable klon byl odstraněn. Tento
důkaz potvrzuje omezenou izolovanou obnovu a syntetické Auth/Storage/RLS testy,
ne úplnou produkční obnovitelnost. Před MASTER 05 zachovat níže uvedené stop
body a podle aktuálního používání Storage doplnit chybějící ověření.

1. Před jakoukoli produkční změnou pořídit novou ověřitelnou zálohu a role/ACL
   výpis. Starší T031-RB-10 důkaz PASS_WITH_SCOPE_LIMITS se nesmí vydávat za
   čerstvou zálohu.
2. Obnovit zálohu do nové izolované instance bez veřejných portů a bez přístupu
   k produkční síti. Zachovat existující volumes a zálohy.
3. Porovnat očekávaný katalog, tabulky, sekvence, constrainty, počty a
   deterministické fingerprinty; přehrát pouze schválené migrace z baseline 12
   až do kandidáta 17. Ověřit i snapshotový návrat přesně na produkční
   baseline.
4. Spustit DB lint, pgTAP/RLS, reprezentativní anon/authenticated/service-role
   přístupy a smoke existujících RPC. Testovací Auth identity musí být
   syntetická. Archivní produkční snapshot historicky neobsahoval objekty
   Storage; jejich bajtová obnova z tohoto důvodu není prokázána a musí být
   ověřena novou zálohou, pokud se mezitím Storage používá.
5. Sečíst a porovnat Storage metadata/objekty, Auth identity a policy. Rozdíl
   ACL/Auth/Storage je STOP, nikoli důvod k ruční opravě v produkci.

Historické T031/T035 izolované obnovy a jejich limity jsou uvedeny v
[T031 backup runbooku](T031_REMOTE_BACKUP_RUNBOOK.md),
[T031 recovery evidence](T031_RECOVERY_GITHUB_ACTIONS.md),
[T035 integračním runbooku](T035_FINAL_INTEGRATION_RUNBOOK.md) a
[MASTER 03 reportu](MASTER_03_PUBLIC_WEB.md). Jsou to syntetické/archivní
důkazy; žádný z nich sám o sobě nedokládá současný stav produkce.

### 4. CI, Preview, nasazení a smoke

1. Kandidát musí být jediný přesný SHA na PR; před merge ověřit base, head,
  všechna required CI / verify check jména a PASS, ruční diff review a
  výslovné schválení vlastníka. SKIP/CANCELED se nepovažuje za PASS.
2. Protected Vercel Preview musí být READY na stejném SHA, chráněná SSO a
  připojena jen k izolovanému Supabase Preview. Potvrdit veřejné stránky,
  syntetický/approved obsah, chyby prohlížeče, klávesnici, overflow,
  accessibility a noindex odložených sekcí.
3. Před merge znovu ověřit, že Git deployment z main je vypnutý a změna
  pouze zakazuje main. Po merge načíst nový Production deployment a aliases;
  jakýkoli nový READY Production build nebo změněný alias je incident/STOP.
4. Po autorizovaném nasazení MASTER 05 provést read-only smoke navigace,
  veřejných kontaktů bez logování hodnot, partnerů, soupisky, zápasů a 404;
  ověřit error/log monitoring a veřejnou dostupnost bez zveřejnění administračních
  tras.
5. Při chybě zastavit další DB/write kroky, zaznamenat přesný SHA, čas, chybovou
  trasu a provider deployment ID, bez osobních údajů či secrets.

GitHub enforcement je vlastníkem výslovně přijatá ACCEPTED LIMITATION: aktuální
private/free tarif nevynucuje branch protection ani required checks (API 403).
Repozitář zůstává soukromý a tarif se nemění. Exact-head CI, ruční diff review,
explicitní owner approval a kontrola před merge zůstávají povinným procesním
gate; nejsou vykazovány jako technicky vynucená ochrana. Placený upgrade ani
zveřejnění repozitáře se neprovádí.

### 5. Kritéria rollbacku

- Kód: při chybě funkčnosti nebo přístupnosti použít Vercel rollback na přesný
  předchozí READY deployment; ověřit aktuální aliasy a po rollbacku provést
  smoke. MASTER 04 ani tento runbook nepřiřazuje produkční alias.
- Databáze: preferovat novou opravnou migraci, pokud zachová kompatibilitu.
  Návrat zálohou připustit pouze při poškození nebo ztrátě dat a po odděleném
  schválení vlastníka. Obnovu provést do izolovaného targetu a ověřit ještě
  před jakýmkoli přepnutím provozu.
- STOP/rollback vyvolává nečekané chování Auth, RLS, Storage, duplicitní import,
  chybějící či nadbytečný obsah, selhání kritické veřejné trasy, 5xx trend,
  únik soukromých dat, nesoulad migrací nebo nečekaný alias/Production deploy.
- Zachovat logy, CI běhy, migrační seznamy a auditní odkazy. Nikdy neprovádět
  force push, hard reset produkce ani ruční editaci migrační historie.

## Upravené soubory

- Homepage: components/homepage/homepage-content.tsx,
  components/homepage/homepage-content.module.css,
  features/homepage/homepage-data.ts.
- Veřejné rozhraní: components/layout/public-shell.module.css,
  components/matches/matches-content.module.css,
  components/players/players-content.tsx,
  components/players/players-content.module.css,
  app/(public)/hraci/(index)/page.tsx, features/players/players-seo.ts.
- Testy: tests/components/homepage-content.test.tsx,
  tests/components/players-content.test.tsx, tests/unit/homepage-data.test.ts,
  tests/unit/homepage-page.test.tsx, tests/unit/players-seo.test.ts,
  tests/e2e/club-contact.spec.ts, tests/e2e/homepage.spec.ts,
  tests/e2e/players.spec.ts; tests/e2e/master03-visual-review.spec.ts byla
  přejmenována na tests/e2e/master04-visual-review.spec.ts.
- Security follow-up: package-lock.json a docs/DEPENDENCY_DECISIONS.md; pouze tranzitivní development dependencies, bez změny package.json.
- Release a evidence: vercel.json, CURRENT_STATE.md, docs/TICKETS.md,
  docs/MASTER_04_RELEASE_READINESS.md,
  supabase/fixtures/master04_visual_review_synthetic.sql,
  artifacts/master04/visual-audit.json,
  artifacts/master04/performance-audit.json a 28 souborů
  artifacts/master04/screenshots/.
- Žádná Supabase migrace nebyla přidána. Nebyl změněn původní checkout,
  produkční DB, produkční Vercel deployment, produkční alias ani env secret.

## Přehled kontrol

Změněné produktové/testovací soubory a artefakty jsou uvedeny v PR. Nové soubory
jsou tento report, screenshoty a audity v artifacts/master04/ a syntetický SQL
fixture v supabase/fixtures/. Žádný nový soubor pod supabase/migrations/.

### Kód, build a security

- format:check PASS; JSON audit artefakty byly před kontrolou formátovány.
- lint PASS.
- typecheck PASS.
- Vitest: 59 souborů PASS / 1 SKIP; 436 testů PASS / 6 SKIP.
- build PASS na Next.js 16.4.6 s CI hodnotou SITE_URL a prázdnou veřejnou
  Supabase konfigurací. Build bez SITE_URL nejprve správně selhal validací
  povinné konfigurace; opakovaný CI ekvivalent prošel.
- Playwright E2E: 54 PASS / 6 SKIP; SKIP jsou admin scénáře bez testovacího
  přihlášení.
- Aktuální lockfile security check po čistém npm ci: úplný npm audit 0; npm run security:dependencies 0 produkčních zranitelností. Exact-head Linux CI build a E2E ještě ověří platformní instalaci.
- security:secrets PASS.
- git diff --check PASS.

### Vizuální, DB a release kontroly

- Produkční vizuální Playwright: 1/1 PASS; 76 status vzorků / 19 tras /
  čtyři viewporty / 0 vizuálních nálezů / 0 chyb stránky; výkonová evidence je
  lokální a není produkční telemetry.
- Izolovaný DB Preview má 17 migračních názvů, správný aplikační postup a
  populovaný veřejný obsah; anonymní RPC vrátilo dva výslovně syntetické zápasy.
  Jeho migration version ledger neodpovídá verzím souborů a vyžaduje CLI repair.
- Produkční baseline byla pouze čtena: 12 migračních verzí do
  20261009210000; Vercel latest main Production record je CANCELED na e677c24,
  live=false, SSO all; stabilní aliasy zůstaly na dřívějších deploymentech.
- GitHub branch-protection zápis skončil 403 kvůli plánu. Žádné ochrany,
  tarif, viditelnost repozitáře ani pravidla nebyly změněny.

Produktové změny PR #77, opravy testů PR #78 a #83 a dokumentační PR #79–#84
jsou sloučené. Poslední kódový baseline zůstává `bf6c8dc`; PR #84 přidal
finální dokumentační checkpoint `f03ebfc264fecf2b3e76059f2d0e23f639f0d492`.
Jeho exact-head CI #47325701963 a post-merge CI #47327028831 jsou SUCCESS; protected Preview
dpl_5JhpRvqJEoCinRfdAAQMS8ujSPyD je READY a ověřen na stejném SHA. Nezávislé
otevřené limity jsou GitHub enforcement, oprávněný Supabase CLI přístup,
migration ledger repair a úplná izolovaná recovery/Auth/Storage/RLS verifikace.

## Historický další krok po PR #84

Na dokumentačním checkpointu po PR #84 je main SHA `f03ebfc264fecf2b3e76059f2d0e23f639f0d492`;
post-merge CI #47327028831 je SUCCESS. Chráněný Preview
`dpl_5JhpRvqJEoCinRfdAAQMS8ujSPyD` je READY na tomto SHA, `target=null`, SSO
je zapnuto pro všechny deploye a `/hraci?page=2` vrátil HTTP 200, jeden
canonical a 12 profilových odkazů. Automatický Git deployment byl CANCELED;
tento stav není PASS a Production target nevznikl.

Před jakýmkoli dalším `db push` na izolovaném Preview musí oprávněný operátor
obnovit Supabase CLI přístup, srovnat 17 verzí podporovaným `migration repair`
a ověřit je přes `migration list`; následně samostatně dokončit úplný izolovaný
restore/replay a Auth/Storage/RLS kontroly. GitHub branch protection zůstává
nevynucená: bezplatná bezpečná varianta je ponechat repozitář soukromý a
zachovat PR, přesné CI a explicitní owner approval jako ruční kompenzaci,
nikoli enforce. MASTER 04 zůstává IN PROGRESS a MASTER 05 není zahájen.

## Historický další krok po PR #87

PR #87 a post-merge CI jsou SUCCESS na main SHA
`dd9df259fb01b2ac916b909650a5363b3e70297f`. Preview
`dpl_D8Y8DQwAwGfYcUz68aua9vgpHWH3` je READY na stejném SHA a chráněné veřejné
trasy včetně `/hraci?page=2` vracejí HTTP 200. Výsledek neautorizuje produkční
nasazení.

Před jakýmkoli dalším db push musí oprávněný Supabase operátor obnovit přístup
CLI účtu, ověřit migration list --remote=hnfzqzcqydrdgcsobbxd, zkontrolovat
skutečný stav schématu a teprve poté provést podporovaný migration repair.
Následuje úplný izolovaný restore/replay a samostatná Auth/Storage/RLS kontrola.
GitHub enforcement zůstává nevynucený; zachovat soukromý repozitář, PR, přesné
CI a explicitní owner approval jako dokumentovanou ruční kompenzaci, nikoli
enforcement. MASTER 04 zůstává IN PROGRESS a MASTER 05 není zahájen.

## Historický další krok po PR #88

Dokumentační PR #88 a post-merge CI jsou SUCCESS na main SHA
d70b3c7eb47c6ea65cfa1687987a9efdac9aa9e1; chráněný naplněný Preview
dpl_C47vc9rT7vP9Vgak1WevVfYqGJPg je READY na témže SHA. Produkční DB,
deployment, aliasy, secrets a zálohy nebyly měněny. MASTER 05 nebyl zahájen.

MASTER 04 zůstává IN PROGRESS, protože release/recovery gate je NOT VERIFIED:
Supabase Preview migration endpoint vrací 403, 17/17 hosted version hodnot se
liší od souborových verzí a úplná izolovaná Auth/Storage/RLS obnova není
doložena. Před jakýmkoli Preview db push je nutné získat oprávněný CLI
přístup, read-only ověřit skutečné schéma a ledger a teprve poté použít
podporovaný migration repair; žádné přímé SQL ani produkční migrace. Dále
provést izolovaný restore/replay z ověřené zálohy s Auth/Storage/RLS kontrolami.
Historický T031-RB-10 PASS_WITH_SCOPE_LIMITS není plná ani čerstvá recovery.

Branch protection zůstává nevynucená kvůli 403 tarifu. Soukromý repozitář a
bezplatný plán se nemění; ruční kontrola není enforcement. Toto omezení a
varianty jsou zdokumentované v části release runbooku. Podmínky produkčního
release, samotný deploy a MASTER 05 zůstávají mimo tento goal.

## Historický checkpoint po PR #89 — main SHA 501a21c

PR [#89](https://github.com/VTCREATIVEstudio/SPARTA-Sosnov-/pull/89) bylo
squash-merged 4. 12. 2026 do main jako
`501a21ca5f77ff90e623dcb1ed94447aac2ad551`; přesný kandidátní HEAD byl
`08c1c9ec04113a95918977756df40ee9710a528a`. Exact-head CI
[#47368255249](https://github.com/VTCREATIVEstudio/SPARTA-Sosnov-/actions/runs/47368255249)
skončilo SUCCESS. Oba syntetické DB/Auth/Storage recovery joby v běhu
[#47368255103](https://github.com/VTCREATIVEstudio/SPARTA-Sosnov-/actions/runs/47368255103)
skončily PASS. Post-merge CI
[#47370930043](https://github.com/VTCREATIVEstudio/SPARTA-Sosnov-/actions/runs/47370930043)
skončilo SUCCESS na přesném main SHA 501a21c. PR změnilo pouze CURRENT_STATE.md,
docs/DEPENDENCY_DECISIONS.md, tento report, docs/TICKETS.md a package-lock.json.
Formální `reviewDecision` bylo prázdné; diff byl ručně zkontrolován, merge
krylo výslovné oprávnění vlastníka a větev zůstala zachována.

Lockfile opravuje development-only cross-spawn 7.0.6 na 7.1.2 a ws 8.21.3
na 8.23.1 podle upstream advisory. `package.json`, přímé dependencies a
produkční runtime se nemění. Čisté `npm ci`, úplný `npm audit`, produkční audit,
format:check, lint, typecheck, 436 unit testů a secret scan prošly lokálně.
Exact-head CI ověřilo kandidát; runbook ani databázové migrace se touto PR
neměnily.

### Preview na přesném PR HEAD 08c1c9e

Chráněný Vercel Preview
[dpl_69MRAu1YRxAAm3qC3ZLTmwijpZwP](https://sparta-sosnova-jwij9pahx-vaclav2.vercel.app)
byl vytvořen z čistého kandidátního worktree přes CLI. Je `READY`, `target=null`,
Vercel Authentication je zapnutá a deployment metadata uvádějí přesný SHA
`08c1c9ec04113a95918977756df40ee9710a528a`. Autorizované chráněné fetch `/`,
`/zapasy`, `/partneri` a `/hraci?page=2` vrátily HTTP 200. Stránka hráčů však
zobrazila „Hráči jsou dočasně nedostupní“ a neměla žádné profilové odkazy.
Příčina tohoto fallbacku z CLI deploymentu není potvrzena; deployment proto
není PASS pro populated Preview.

Pokus o Git-source Preview z větve `codex/master-04-final-preview` a následný
Vercel API pokus oba skončily `CANCELED` kvůli Ignored Build Step. Tyto stavy
nepovažuji za build ani Preview PASS. Naplněný chráněný Preview
[dpl_C47vc9rT7vP9Vgak1WevVfYqGJPg](https://sparta-sosnova-5jgezd6p1-vaclav2.vercel.app)
zůstává READY na starším main SHA d70b3c7 a na stránce 2 vykreslil 12 profilů.
A redeploy tohoto Git-connected deploymentu s `withLatestCommit=true` vybral
přesný kandidátní SHA 08c1c9e, ale také skončil `CANCELED` kvůli stejnému
Ignored Build Step; šlo o deployment
[dpl_4Hu7p1nBVz9vKgRx9iHxSJR92VyS](https://vercel.com/vaclav2/sparta-sosnova/4Hu7p1nBVz9vKgRx9iHxSJR92VyS)
s `target=null`. Projektová pravidla ani Production se neměnily.
Aplikační kód obou checkpointů je stejný jako visual QA baseline bf6c8dc;
28 screenshotů a 76 route/viewport vzorků proto dokumentují tento kódový
baseline, ale nejsou populated Preview důkazem pro přesný PR #89 SHA. `main`
automatický Vercel Git deployment zůstává vypnutý a Production target, aliasy
ani deploymenty nebyly měněny.

Strojový [vizuální audit](../artifacts/master04/visual-audit.json) obsahuje
76 vzorků na 19 trasách a čtyřech viewportech 320/390/768/1440; má 0 issues
a 0 page errors. Uložených je 28 screenshotů. Ručně jsem zkontroloval
[tabletové zápasy](../artifacts/master04/screenshots/public-matches-tablet-768.jpg)
bez překrytí skóre, [mobilní soupisku strany 2](../artifacts/master04/screenshots/public-players-page-2-mobile-320.jpg)
s kompaktními kartami a stránkováním a [černozlatou homepage](../artifacts/master04/screenshots/public-home-desktop-1440.jpg).
[Performance audit](../artifacts/master04/performance-audit.json) obsahuje
čtyři lokální Chromium vzorky s CLS 0; nejde o produkční RUM/Core Web Vitals.

### Post-merge a neuzavřené release gate

Post-merge CI run #47370930043 skončilo SUCCESS na main SHA `501a21c`.
Vercel Git check v PR byl uveden jako
PASS, ale Vercel deployment byl CANCELED; Supabase Preview check byl SKIPPED.
Ani jeden stav není PASS pro naplněný Preview či recovery.

Izolovaný Supabase Preview `hnfzqzcqydrdgcsobbxd` je ACTIVE_HEALTHY v
organizaci VT CREATIVE studio Official na free plánu za $0/měsíc. Projekt
obsahuje schválený klubový obsah a dva syntetické QA zápasy; Production data
nebyla kopírována. Všech 34 veřejných tabulek má RLS, Storage buckety mají
0 objektů. Názvy 17 hosted migrací odpovídají lokálním souborům, ale všech
17 hosted `version` hodnot se liší. Supabase CLI 3.5.0 vrací na migration
endpointu `DbConfigLoginRoleStatusError` 403; nebyly spuštěny `migration repair`,
`db push` ani SQL zápis. Úplná aktuální Auth/Storage/RLS obnova a replay z
ověřené zálohy zůstávají NOT VERIFIED. Před dalším Preview `db push` je nutné
získat oprávněný CLI přístup, read-only ověřit skutečné schéma i ledger a
teprve potom provést podporovaný `migration repair` a izolovaný restore/replay.

GitHub branch protection i rulesets vracejí 403 pro private/free. Repo zůstává
soukromé a bezplatné; plán ani viditelnost se neměnily. Ruční review, exact-head
CI a výslovné owner approval jsou dokumentovaná kompenzace, nikoli enforcement.
MASTER 04 proto zůstává IN PROGRESS. Produkční baseline, release/rollback
runbook a owner-gated recovery zůstávají přípravou; žádný Production deploy se
neprovedl a MASTER 05 není zahájen.
