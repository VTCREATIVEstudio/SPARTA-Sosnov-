# MASTER 01 / T035 — staging, recovery a integrační runbook

> **Pozdější stavová korekce — 12. 12. 2026:** PR #72 je MERGED jako `83fcf48f32674a1d1666bf84c328164cd132515e`; PR #70 a #71 jsou CLOSED bez samostatného merge. Jejich relevantní obsah byl porovnán s PR #72 a byl v něm zachován nebo nahrazen novějšími změnami podle cest/blobů. Následující pasáže, které k 1.–2. 12. popisují PR #72 jako OPEN/DRAFT nebo čekající na merge, jsou historické snapshoty, nikoli aktuální stav či otevřený krok. Produkční migrace a deployment zůstávají oddělené a neschválené.

**Aktualizováno:** 2. 12. 2026 — PR #72 owner-approved squash-merged jako `83fcf48f32674a1d1666bf84c328164cd132515e`. Exact-head a post-merge CI, syntetická recovery, obnova skutečného DB archivu, lokální data-backed smoke a testovací GoTrue login po migraci/rollbacku PASS. Vlastník přijal G-03 P2 při současných limitech a creator-wide default ACL rozsah; běžné indexy se mají vytvořit mimo dobu editace. MASTER 01 je dokončen; produkční migrace a deployment zůstávají oddělené a neschválené.
**Repo:** `VTCREATIVEstudio/SPARTA-Sosnov-`
**PR:** [#72](https://github.com/VTCREATIVEstudio/SPARTA-Sosnov-/pull/72), merged
**Zdrojová větev:** `codex/t035-technical-integration` (vzdálená větev odstraněna po výslovném souhlasu vlastníka)
**Výchozí main:** `46948211e3798db187108168afe75ca4256703b3`

## Finální integrační ověření — 2. 12. 2026

Tato sekce zachycuje ověřený snapshot z 2. 12. 2026; následující očíslované části zachovávají historickou diagnostiku a plán.
Při pořízení měl PR #72 HEAD `ba629c454dc5c90489dd44eae61f0fa6661a472a`, base `46948211e3798db187108168afe75ca4256703b3` a stav OPEN/DRAFT; později téhož dne byl sloučen podle stavové korekce na začátku dokumentu.

| Kontrola | Přesný důkaz | Výsledek a omezení |
| --- | --- | --- |
| Exact-head CI | [Run `46671449321`](https://github.com/VTCREATIVEstudio/SPARTA-Sosnov-/actions/runs/46671449321), SHA `ba629...` | PASS; včetně existujících unit, DB/RLS, přímých PostgREST timeout/performance a E2E kontrol. |
| Full synthetic recovery | [Run `46679417219`](https://github.com/VTCREATIVEstudio/SPARTA-Sosnov-/actions/runs/46679417219) a [run `46671449044`](https://github.com/VTCREATIVEstudio/SPARTA-Sosnov-/actions/runs/46671449044), obě SHA `ba629...` | V `46679417219` je `Synthetic PostgreSQL, Auth, and Storage restore` PASS; v `46671449044` je `Synthetic internal Kong Auth and Storage after service restart` PASS. Opačný job je v každém běhu SKIPPED záměrnou podmínkou eventu `labeled` vs. běžná PR událost (`.github/workflows/t031-recovery-synthetic.yml:30-38,79-91`). Jde pouze o syntetický archiv a identity. |
| Izolovaný Auth tok po migraci/rollbacku | Testovací identita v izolované kopii M6 na VeraCrypt P:, pouze interní Docker síť | Admin create, password login a `/user` vrátily HTTP 200; identity/session/profile byly přítomny, authenticated role viděla pouze vlastní profil a testovací identita byla odstraněna. Bez produkčního zapisovacího přístupu; nejde o test identity klubu. |
| Docker host bindings | `sparta-sosnova`: `docker port` + `Get-NetTCPConnection`; 54321, 54322, 54323, 54324, 54327, 9890. Samostatný restore projekt `sparta-sosnova-restore`: 55422. | Všechny mappings jsou jen na `127.0.0.1` a `::1`; nic není na `0.0.0.0` ani `::`. REST/Auth/Storage nemají host port. Restore projekt běží na named volume s neověřenou proveniencí, proto nebyl považován za čistý syntetický cíl ani dotazován. Zdrojové M5/M6 a archivní restore jsou `Exited`, `NetworkMode=none`, bez host portů; jejich `/backup` a PGDATA bindy zůstaly nedotčené. |
| Vercel Preview pro current HEAD | [Git-triggered deployment `dpl_4fub2BYcNT8XqKxx6R2E6QqARF34`](https://vercel.com/vaclav2/sparta-sosnova/4fub2BYcNT8XqKxx6R2E6QqARF34) je CANCELED; vlastníkem schválený [CLI Preview `dpl_4k3Yqggyz7EvrYZXQNhNLTbBJZ3F`](https://vercel.com/vaclav2/sparta-sosnova/4k3Yqggyz7EvrYZXQNhNLTbBJZ3F) | Read-only Vercel API potvrzuje `READY`, branch ref `codex/t035-technical-integration` a `githubCommitSha=ba629...`; API `target=null`, zatímco list filtrování Preview deployment vrací. Projektová SSO ochrana platí pro všechny deploymenty. Chráněné GET `/`, `/zapasy`, `/zapasy/archiv` vrací 200; zápasy zůstávají fallback, protože deployment nemá Supabase proměnné/backend. Nejde o data-backed QA. Projektové nastavení nebylo změněno. |
| Lokální data-backed smoke veřejných stránek | Přesný zdrojový snapshot HEAD `ba629...` v P: scratchi; Next.js 16.4.6, anon test JWT pouze pro lokální PostgREST; API `127.0.0.1:19092`, prefix adapter `127.0.0.1:19093`, DB bez host portu na izolované interní Docker síti. | Šest seznamových GET `/hraci`, `/partneri`, `/zapasy`, `/zapasy/archiv`, `/tymy`, `/tabulka` vrátilo 200 bez error markeru; vykresleno 36 odkazů soupisky, 3 partner odkazy a 1 odkaz týmu. Detail hráče i týmu také vrátil 200 bez fallback markeru; server zaznamenal 0 `data_access.query_failed`. Odpovídá read-only M6 snapshotu; žádné záznamy se do výstupu ani souborů nezapisovaly. Všechny testovací procesy a kontejnery jsou nyní zastavené a testovací login odstraněn; nejde o data-backed Vercel Preview ani GoTrue ověření. |
| Node runtime | Project setting a CI cílí na Node `24`; Preview build i Function běží na `26.x`, protože `package.json` povoluje `>=24` a Vercel volí nejnovější matching runtime. | Preview routy fungují; Node 24/26 parita není testována. Není doložen runtime bug; jde o omezení reprodukovatelnosti. |
| Vercel Git settings | Přihlášené `Project Settings → Git` | Repo `VTCREATIVEstudio/SPARTA-Sosnov-` je připojené; projekt výslovně uvádí, že nemá deploy hooks. Commit Status je zapnutý. GitHub required-check enforcement tím není potvrzen. |
| Supabase Preview a produkční deploy přepínač | Read-only branch list a přihlášená `Project Settings → Integrations` UI projektu `gugowshjjaooxfpagmje` | Existuje pouze branch `main`; PR check `Supabase Preview` je SKIPPED. `Deploy to production` má zobrazenou hodnotu switch `0` (OFF); přepínač ani integrace nebyly změněny. Preview backend nebyl vytvořen. |
| GitHub enforcement | Přihlášené read-only UI `Settings → Branches` a `Settings → Rulesets` | Rule pro `main` i ruleset `SPARTA SOSNOVÁ` (6 branch rules, 1 target branch) jsou `Not enforced`; UI výslovně uvádí, že private repo vyžaduje GitHub Team/Enterprise. Read API zároveň vrací 403. Placený upgrade nebyl proveden; vlastník schválil zachovat ruční gate: exact-head `CI / verify` PASS, lidská kontrola diffu a explicitní owner approval. |
| Překryv PR | GitHub tree/blob porovnání headů #70 `ea37737…`, #71 `9584913…` a #72 `ba629c4…`, zachycené 2. 12. 2026 | Všech 16 cest změněných v #70/#71 je v #72; 9 blobů je byte-identických a 7 má integrační změny. U #71 je `package-lock.json` po kanonickém JSON porovnání shodný, dependency/devDependency verze v `package.json` jsou shodné (`next`/`eslint-config-next` 16.4.6) a T035 pouze přidává skripty; dependency dokument má shodný textový obsah. SEC-04 test v #72 přidává T035 global-default-ACL probe; změny `ci.yml` a `CURRENT_STATE.md` zahrnují novější integraci. Při tomto snapshotu byly #70/#71/#72 OPEN/DRAFT; později #72 MERGED a #70/#71 CLOSED bez samostatného merge. Obsahová náhrada je doložená cestami/blobů, nikoli odvozena z ancestry. |

### Co skutečný DB recovery potvrzuje

Skutečný archiv databáze byl znovu obnoven do čisté PostgreSQL 17 scratch DB na
P: a read-only porovnán s izolovanou M6 kopií. Řádkové počty i deterministické
SHA-256 fingerprinty se shodují ve všech 73 trvalých tabulkách; shodují se také
stavy 3 aplikačních sekvencí a počet large objects (0). Tím je doložena
obnovitelnost a obsahová integrita tohoto archivního snapshotu proti M6; žádné
aplikační řádky nebyly vypsány. V čerstvém archivním restore byl navíc uvnitř
read-only transakce spuštěn `get_public_matches()` jako role `anon`; v limitu
2 s vrátil `total=0`, `items=0`. Tím se ověřilo EXECUTE a aktuální prázdná
odpověď nad obnoveným snapshotem, nikoli samo o sobě data-backed UI (snapshot
M6 obsahuje 0 zápasů) ani GoTrue login. Dodatečný lokální smoke nad dynamickou
izolovanou kopií M6 ověřil šest veřejných seznamových rout proti anon PostgREST:
všechny vrátily HTTP 200 bez chybového markeru; soupiska vykreslila 36 odkazů,
partneři 3 externí odkazy a týmy 1 odkaz. Detail hráče i týmu byl následně
ověřen při aktivním backendu: oba HTTP 200 bez fallback markeru a bez
`data_access.query_failed`. M6 dříve ověřil 31 aplikačních tabulek a scoped
ACL migraci/rollback; normalizovaná ACL baseline se po rollbacku shodovala pro
tabulky, sekvenci, dotčené funkce a šest `postgres` default ACL řádků. Stále
není ověřen skutečný GoTrue login po T035 migraci a rollbacku ani data-backed
funkčnost Vercel Preview. Produkční `storage.objects` i archiv obsahují nula
objektů, proto Storage bytes recovery je N/A. Plný run #76 ověřil odpovídající
aplikační toky pouze se syntetickými daty.
Jeho restore helper `buildDefaultAclRestoreSql` záměrně přehrává jen default ACL
role `postgres` v global/public scope pro `anon`/`authenticated`; jednotkový test
výslovně ověřuje vynechání jiných creatorů a `private` scope. PASS #76 proto není
důkazem úplné Supabase platformní role/default-ACL parity. M6 snapshotový rollback
samostatně doložil shodu výše uvedeného aplikačního scope.

Po dokončení porovnání jsou M5/M6 i čerstvý archivní restore zastavené,
`NetworkMode=none` a bez host portů; zdrojový archiv ani existující zálohy [local path withheld: E]:
nebyly změněny. Vlastníkem dodaný screenshot VeraCrypt zobrazuje připojené P: a
Q: jako 32 GiB kontejnery s AES; jde o owner-provided důkaz z aplikace
VeraCrypt, nikoli nezávislé ověření fyzického média.

### Zbytková G-03 rizika

- **P2 — podmíněné riziko objemu:** RPC zůstává přímé veřejné API s přesným
  `count(*)`. Jedno volání má `statement_timeout = 2s`, page size 1–100 a offset
  nejvýše 1 000 000; indexovaný plán a 300k synthetic benchmark prošly.
  Ověřený per-IP limiter pro přímé Supabase RPC nebyl nalezen. Jde o riziko
  opakované zátěže, ne potvrzený leak. Vlastník toto riziko přijal při současných
  limitech; další rate limiting řešit až podle doložené potřeby.
- **P3 — zápisový lock při indexaci:** oba indexy vznikají běžným transakčním
  `CREATE INDEX`, který během stavby blokuje zápisy do `matches`. Produkční
  kardinalita a write traffic jsou UNKNOWN. Vlastník schválil naplánovat migraci
  mimo dobu editace obsahu; `CONCURRENTLY` ponechat pro doložený vyšší dopad.
- **P3 — úzký rozsah syntetického default-ACL restore:**
  `scripts/t031-recovery-restore.mjs:361-366` ignoruje ACL snapshot řádky mimo
  `postgres`, global/public a známé tabulkové/sekvenční/funkční typy; test
  `tests/unit/t031-recovery-restore.test.mjs:376-432` tuto hranici výslovně
  potvrzuje. Není prokázána chyba actual M6 rollbacku. Vlastník nepožaduje úplnou
  Supabase platformní paritu, ale požaduje ověřit potřebná aplikační oprávnění.
- **P2 — přijatý rozsah globálních default ACL:** SEC-04 mění future defaults role
  `postgres` napříč schématy. Aktuální únik ani porucha doloženy nejsou; nové
  helper objekty mohou vyžadovat explicitní grant. Vlastník tento rozsah
  podmíněně přijal po ověření potřebných funkcí aplikace/Supabase v recovery,
  Auth testu a exact-head CI. Úplná Supabase platformní parita není požadována.
- Review nenašlo potvrzené ACL selhání ani únik neveřejných dat. Veřejná UUID a
  `club_side` jsou nadbytečná metadata přímého RPC, nikoli autentizační tajemství.
  Vlastník podmíněně přijal P2 a off-hours P3 index build; veřejný kontrakt se
  nemění.

## Výsledek merge a produkční hranice

**Výsledek:** PR #72 byl na přesném zdrojovém SHA
`ba629c454dc5c90489dd44eae61f0fa6661a472a` po schválení vlastníka ručně
squash-merged do `main`; merge commit je
`83fcf48f32674a1d1666bf84c328164cd132515e`.
Exact-head `CI / verify`, oba komplementární recovery běhy a lokální data-backed
smoke skutečných obnovených klubových dat prošly; v potvrzených G-03 kontrolách
není ACL chyba ani únik neveřejných dat. Chráněný Vercel Preview je READY, ale
nemá Supabase backend a jeho fallback není vydáván za data-backed ověření.

Před merge byl PR `CLEAN`, bez approvals/reviewů, a branch-protection pravidla
nebyla vynucena; vlastník provedl explicitní ruční schválení. Exact-head
`CI / verify` byl PASS na zdrojovém SHA. GitHub povoloval pouze squash merge,
který vytvořil merge commit `83fcf48f32674a1d1666bf84c328164cd132515e`.
Vzdálená zdrojová větev byla po samostatném souhlasu vlastníka automaticky
odstraněna. Post-merge CI run
[`46798269237`](https://github.com/VTCREATIVEstudio/SPARTA-Sosnov-/actions/runs/46798269237)
na merge SHA skončil PASS; kroky určené pouze pro PR byly na `push` očekávaně
SKIPPED. PR #70/#71 zůstávají otevřené do samostatného schválení jejich uzavření.

### Ověřený efekt sloučení

- `.github/workflows/ci.yml` a `.github/workflows/t031-recovery-synthetic.yml`
  obsahují test/build a syntetické kontroly; neobsahují produkční migrační
  příkaz ani `supabase db push`.
- Supabase `Project Settings → Integrations → Deploy to production` je v
  read-only kontrole OFF. Migration list po merge stále končí verzí
  `20261009210000`; produkční DB migrace se nespustila.
- Vercel je připojen k produkční větvi `main`, ale nynější Ignore Build Step
  `Don’t build anything` / `exit 0` build přeskočí. Vercel
  [dokumentuje](https://vercel.com/docs/project-configuration/git-settings#ignored-build-step), že exit code 0 build ignoruje. Merge commit vytvořil production-target
  deployment záznam `dpl_CSeywMxpdBatyuJEWzw6uWbSMCbZ`, který skončil
  `CANCELED`; nevznikl publikovaný build ani nový live production deployment.
  Stávající produkční deployment zůstal samostatný.

### Co zůstává odděleně schválené

Merge tohoto PR není souhlas s produkční migrací ani deploymentem. Při pozdějším
samostatném rozhodnutí o migraci je již přijatým provozním omezením naplánovat
standardní `CREATE INDEX` mimo dobu editace obsahu; G-03 P2 se ponechává při
stávajícím 2s timeoutu, page size 1–100 a offsetu do 1 000 000, další rate
limiting až podle doložené potřeby. Produkční migrace a deployment zůstávají
neprovedené a vyžadují vlastní explicitní schválení. MASTER 02 se nezahájil.

## Stav a bezpečnostní hranice

Tento dokument zachycuje ověřený neprodukční postup a otevřené release brány.
V tehdejším snapshotu PR #72 zůstával návrhem. Pozdější merge neautorizuje produkční migraci ani deployment,
produkční zápis, vytvoření cloudového projektu, placený tarif ani odstranění
záloh či scratch dat. Produkční SQL kontrola používá pouze `SELECT`; hodnoty
proměnných, klíče, hesla, sessions a aplikační řádky se neexportují.

## T035 — lokální ACL restore a ověřené Docker loopback bindings (1. 12. 2026)

Připnutý Supabase CLI `2.116.0` a Docker Engine `29.9.2` spustily na Windows
plný syntetický source/restore scénář. V runu `1796131340921-1` byly z Docker
inspect přímo načteny skutečné bindings obou stacků: DB `5432/tcp` pouze na
`127.0.0.1:56767` a `[::1]:56767`, Kong `8000/tcp` pouze na
`127.0.0.1:56766` a `[::1]:56766`; Storage/REST/Auth neměly host port. Runner
navíc odmítá cokoli mimo `127.0.0.1`/`::1`. Oba testovací stacky používaly
oddělené sítě/volumes. K úpravě globálního nastavení Docker Desktop nedošlo a
existující `t035-rb11-m6-20261201` zůstal mimo rozsah.

### Potvrzená ACL příčina a oprava

Původní target `pg_restore` vytvářel objekty podle zdrojových default
privileges, ale pozitivní ACL příkazy z archivu neodstranily všechna práva
zděděná při vytvoření. V izolovaném restore se prokázaly tyto navíc udělené
identity:

- `anon` na `public.audit_log_id_seq`;
- `authenticated` na `public.get_public_matches(...)`;
- `anon` a `authenticated` na `public.set_match_name_snapshots()`.

První funkce je veřejný RPC s úmyslným anon allowlistem; druhá je
`SECURITY DEFINER` trigger funkce, jejíž anon/auth execute migrace výslovně
odebírá. Obnovený katalog proto před opravou nedodržoval zdrojový privilege
kontrakt. Ve všech třech případech šlo o skutečný ACL drift; praktická
zneužitelnost zvýšeného oprávnění trigger funkce nebyla izolovaným testem
prokázána.

Při archivním restore nyní runner dočasně odebere default ACL `anon` a
`authenticated` vytvořené rolí `postgres` globálně i v `public` pro TABLES,
SEQUENCES a FUNCTIONS. Po `pg_restore` výchozí oprávnění přesně sestaví ze
source katalogového snapshotu; test ověřuje i grantory a grant options. Tento
krok je omezen na jednorázovou syntetickou target databázi, včetně čerstvého
snapshotového rollbacku. `MAINTAIN` je zahrnuto pro PostgreSQL 17.

DDL fingerprint je oddělený od katalogové ACL parity: `pg_dump` zde používá
`--no-privileges`, zatímco tabulkové/sloupcové/sekvenční/funkční/default ACL
entries se porovnávají strukturálně. Diagnostika před opravou našla 35
rozdílů samotného `raw_acl` serializovaného textu a 0 rozdílů dekódovaných
grant identities; pořadí textového ACL proto již nevytváří falešný DDL drift.

### Výsledek syntetického cyklu

Plný lokální recovery run `1796133255857-1` skončil **PASS** včetně PostgreSQL
parity, migrací T031-SEC-04 a T035, přesného Auth loginu/sign-outu, owner i
non-owner RLS, privátního Storage bytes/metadata/owner/anonymous denial,
snapshotového rollbacku a stejné Auth/RLS/Storage kontroly po rollbacku.
Manifest se ověřil; cleanup odstranil testovací kontejnery, sítě, volumes a
pracovní adresář. Produkce ani existující zálohy nebyly použity.

G-03 benchmark PostgreSQL `17.6.1.166` ověřil 10k/100k/300k syntetických
řádků a 11 kombinací filtrů/řazení/stránek s přesnou response parity. Při
300k řádcích a offsetu 200k klesl hluboký plán z `1187.04 ms` a
`98,500,608 B` temp I/O na `215.92 ms` a `9,224,192 B`; čtyři souběžné
požadavky klesly z `8936.63 ms` na `742.60 ms`. Podmínky: 2 CPU, 2 GiB,
`work_mem=4MB`, `network=none`, žádné host porty a data pouze v tmpfs.
Jde výlučně o syntetický strojový výsledek, nikoli produkční SLA.

Lokální kontroly kandidáta: `npm test` **426 PASS / 6 SKIPPED**,
recovery unit **37/37 PASS**, lint/typecheck/syntax/Prettier/secret scan
**PASS**. Kandidátní commit `cc178373d82b8ba321d48455fdec58fdbd7dfd18`
prošel exact-head CI runem
[`46667611056`](https://github.com/VTCREATIVEstudio/SPARTA-Sosnov-/actions/runs/46667611056)
a Auth/Storage post-restart smokem
[`46667611109`](https://github.com/VTCREATIVEstudio/SPARTA-Sosnov-/actions/runs/46667611109).
Full PostgreSQL/Auth/Storage restore zůstal **SKIPPED** podle owner-only
label gate. `t031-full-recovery` label ani jeho description nebyly změněny;
další owner-only běh může povolit jen vlastník pro přesný PR head.

### Nezávislé G-03 review

Review posoudilo PR #72 head `806aa2299daf7057d722a89fbaebe6537166f940`.
Commit `cc178...` mění pouze recovery skripty/testy a stavové dokumenty; SQL
G-03 část je beze změny. Výsledek proto platí i pro aktuální head `cc178...`:
review je **PARTIAL**, bez potvrzené ACL chyby nebo úniku neveřejných dat.
Zůstává podmíněné P2 riziko opakované anonymní náročné zátěže, protože
produkční rate limit nebyl ověřen, a P3 provozní riziko blokace zápisů během
transakčního buildu indexů; cílová velikost tabulky a provozní dopad jsou
**UNKNOWN**. Syntetická výkonová matice na 300k řádcích i exact-head CI prošly.

Produkční zápis, migrace, deployment, merge ani změna cloudové konfigurace
nebyly provedeny. Kandidát zůstává pod nezávislým review a oddělenými
owner/provozními branami.

## Historická diagnostika grant parity (1. 12. 2026)

Přesné `CI / verify` pro HEAD `85fb4cc8179cda1ad6e96ee8034a93746ea9c640`
prošlo v runu [46604524517](https://github.com/VTCREATIVEstudio/SPARTA-Sosnov-/actions/runs/46604524517).
Owner-gated full recovery
[46610083877](https://github.com/VTCREATIVEstudio/SPARTA-Sosnov-/actions/runs/46610083877)
checkoutoval tento SHA a selhal ve fázi `verify restored PostgreSQL parity`.
Runner ohlásil 2 777 cest rozdílu pod `$snapshot.grants.*`. Zdrojová i cílová
topologie, shodné image ID, oddělené sítě/volumes, manifest a cleanup prošly;
následná Auth/Storage post-restart kontrola byla přeskočena po neúspěšné
recovery. Log neobsahuje skutečné rozdílné granty, proto jejich přesná příčina
zůstává **UNKNOWN**.

Kódový commit
`7887b4b148dfca191e2db51f1aa6df442d849433` doplňuje porovnání grantů jako
množiny s přesnými počty výskytů úplných řádků. Rozdíl pouze v pořadí je
normalizován; žádné granty, sloupce ani duplicity se z kontroly rovnosti
nevynechávají. Při nesouladu se vypíší počty zdroj/cíl, rozdíly a nejvýše
8 bezpečných identit ze všech sloupců `information_schema.role_table_grants`;
žádné jiné vlastnosti snapshotových řádků se do diagnostiky nekopírují.
Unit test ověřuje nezávislost na pořadí, zachování duplicit, rozdíl grantora a
nezobrazení vložené syntetické hodnoty mimo allowlist. Kódový commit prošel
`npm test` (424 PASS, 6 SKIPPED), recovery unit testem 35/35, lintem,
typecheckem, syntax kontrolou a Prettier kontrolou změněných souborů.

Verze obsahující tento kód na tehdejším PR HEAD
`06fddb956166a8dceeef6af2d8d02f12d1504ce3` prošla přesným
[`CI / verify` runem 46626053668](https://github.com/VTCREATIVEstudio/SPARTA-Sosnov-/actions/runs/46626053668)
a Auth/Storage post-restart smokem
[46626053636](https://github.com/VTCREATIVEstudio/SPARTA-Sosnov-/actions/runs/46626053636).
Full recovery job byl **SKIPPED**, protože owner-only label description mířil
na starší SHA `85fb4cc8179cda1ad6e96ee8034a93746ea9c640`. Label nebyl změněn;
tyto PASS výsledky neřeší PostgreSQL parity.

Následující dokumentační HEAD
`a28197589f5c113f5421574804ac21cf49a358bd` prošel přesným
[`CI / verify` runem 46628497016](https://github.com/VTCREATIVEstudio/SPARTA-Sosnov-/actions/runs/46628497016)
za 12m49s a Auth/Storage post-restart smokem
[46628497031](https://github.com/VTCREATIVEstudio/SPARTA-Sosnov-/actions/runs/46628497031).
Full recovery job byl **SKIPPED** se stejnou zastaralou label description;
žádný owner-only gate se neupravoval.

Lokální syntetický pokus s CLI `2.118.0` byl bezpečně ukončen před vložením
testovacích dat: kontrola našla host port Kongu `8000/tcp` publikovaný na
`0.0.0.0` a `::`. Cleanup prošel a jiné Docker prostředky zůstaly nedotčené.
Workflow používá Supabase CLI `2.116.0`; jeho Ubuntu runner ověřil pět
loopback bindingů. [Supabase issue #51027](https://github.com/supabase/supabase/issues/51027)
popisuje omezení loopback bindu v Docker Desktop a nastavení „Localhost by
default“, které je nutné ověřit na daném hostu. Globální nastavení Desktopu se
neměnilo a opakovaný lokální start se neprovádí, dokud host binding bezpečně
neprojde preflightem.

Další recovery může určit konkrétní odchylku pouze novým během na finálním
kandidátním SHA. Před spuštěním musí mít label `t031-full-recovery` na PR #72
description přesně odpovídající plnému aktuálnímu HEAD SHA a vlastník jej musí
nově přidat. Brána se neobchází. Merge, produkční zápis, migrace ani
deployment tím nejsou schváleny.

## 1. Opakovatelné neprodukční prostředí

| Varianta | Ověřený stav | Rozhodnutí |
| --- | --- | --- |
| GitHub Actions + Supabase CLI | CI používá nový Ubuntu runner, připnutý CLI `2.116.0`, `npm run db:start`, verziované migrace, seed a syntetické PostgREST/RLS/Auth/Storage kontroly. Bez produkčních DB údajů. | **Používat jako kanonický izolovaný databázový staging.** Každý běh vzniká čistě a nevyžaduje placený cloud. |
| Lokální Supabase | `supabase/config.toml` má porty 54321/54322/54323. Na hostiteli jsou již jiné Supabase/restore kontejnery včetně DB portu 55422; existující stav se nesmí resetovat ani převzít jako čistý staging. | Zatím nezakládat další hostitelský stack. Pro deterministickou kontrolu použít CI runner; lokální start až po samostatné kontrole portů a vlastnictví kontejnerů. |
| Supabase cloud | Dostupný projekt `gugowshjjaooxfpagmje` je produkční; API nyní vrací pouze jeho větev `main`. Žádný samostatný testovací projekt/větev nebyl nalezen. | Cloudový testovací cíl není k dispozici. Jeho vytvoření/konfigurace vyžaduje souhlas vlastníka a nejprve potvrzení bezplatné dostupnosti. |
| Vercel Preview | SSO ochrana `all` je zapnutá. Preview metadata obsahují `SITE_URL`, ale žádné Preview `NEXT_PUBLIC_SUPABASE_*`, `SUPABASE_*` ani `POSTGRES_*` proměnné. Produkční proměnné nebyly dešifrovány ani zobrazeny. | Preview zůstává odpojené od produkční DB a renderuje bezpečné fallbacky. Chceme-li v budoucnu data-backed Preview, musí dostat oddělený testovací Supabase zdroj a syntetická nebo výslovně schválená veřejná data. |

### Opakování CI a Preview smoke

1. Push do neprodukční větve spustí `CI / verify`; jeho Supabase se vytvoří v
   čistém CI runneru z aktuálního repozitáře, migračního řetězce a seedu.
2. Spustí se lint, TypeScript, unit/integration a databázové testy, anonymní
   PostgREST kontrakty, Storage smoke, security kontroly, build a E2E.
3. `npm run test:e2e:preview` samostatně sestaví produkční build bez Supabase
   proměnných a ověří fallbackový Preview kontrakt.
4. CI ukládá screenshoty homepage a `/zapasy` pro 320, 390, 768 a 1440 px;
   při chybě ukládá i Playwright diagnostiku. Artefakt má retenci jeden den.
   Screenshoty nepředstavují pixel-perfect baseline ani QA skutečných dat.
5. Vercel SSO a Deployment Protection se během testu neobcházejí. Po každé
   dokumentační aktualizaci ověřit, že Preview odpovídá přesnému PR head SHA.

Aktuální suite prochází 16 veřejných tras včetně dynamických fallbacků ve
čtyřech šířkách. Kontroluje HTTP 200, hlavní nadpis, banner/main/footer,
konkrétní nedostupný stav, technické/secret-like řetězce, horizontální overflow,
navigační odkazy, mobilní menu a dostupnost administrace. `/admin` zůstává 404
a `noindex`; Preview `robots.txt` blokuje indexaci. Sedm testů pokrývá všechny
tyto scénáře. Ruční kontrola screenshotů 320/390/768/1440 px neukázala
horizontální přetékání ani chybné ořezy. Není to úplný WCAG audit, datová QA,
autentizační test ani živá kontrola nové chráněné Vercel URL.

Předchozí dokumentační revizi `1e5a4afb9fe4034570ca4cfb129565943ffe6324`
ověřil exact-head CI run `46540830259`: **PASS** pro celý workflow, včetně
databázových/RLS testů, Storage a PostgREST smoke, buildů a E2E. Schema snapshoty
a osm vizuálních screenshotů byly staženy mimo repo do
`[local path withheld: ci-run-46540830259]`.
Preview pro tento SHA dosáhlo READY přes jednorázový per-deployment build override;
nepřihlášený HEAD se přesměroval HTTP 302 na `vercel.com/sso-api`. SSO bypass ani
trvalá změna nastavení nebyly použity. Každý novější PR head musí mít svůj
exact-head CI a Preview průchod.

Implementační revizi `5928479f911fabcfa095ff38e8b27cc61bc7df8d` ověřil
[exact-head CI `46569333847`](https://github.com/VTCREATIVEstudio/SPARTA-Sosnov-/actions/runs/46569333847):
**PASS** pro všechny kroky `CI / verify`, včetně format/lint/typecheck,
unit/component, dependency/secret kontroly, buildů, DB/RLS, Storage, všech E2E
a všech šesti syntetických veřejných kontraktů. Oddělená
[Auth/Storage readiness `46569333702`](https://github.com/VTCREATIVEstudio/SPARTA-Sosnov-/actions/runs/46569333702)
také **PASS**. Plná syntetická PostgreSQL/Auth/Storage restore job byla
**SKIPPED**; label gate vyžaduje zásah vlastníka.

Šest přeskočených testů z výpisu `420 passed, 6 skipped` tvoří všech šest testů
v `tests/integration/supabase-public-contracts.test.ts`; celá sada je pod
`describe.skipIf(!hasRemoteEnvironment)`. V CI běží unit/component krok před
startem lokálního Supabase, takže je tento guard očekávaný. Jednotlivé kontrakty:

| Test | Ověřuje | Význam / pokrytí |
| --- | --- | --- |
| Hráči | Konkrétní publikovaný hráč, členství, sanitizaci interních polí a odmítnutí neplatného slugu. | Vyžaduje skutečný publikovaný obsah; synthetic DB testy neověřují klubovou identitu. |
| Tým | Veřejný tým/sezonu, limity soupisky a staffu, kapitána a vynechání interního pole. | Vyžaduje odpovídající datové vazby. |
| Sportovní výpisy | Neprázdné soutěže, veřejné zápasy, stránkování a tabulku. | Částečně nahrazuje CI databázový/PostgREST a E2E smoke s fixture daty; skutečná produkční sada se netestovala. |
| Veřejný obsah | Limity článků/galerií/událostí, existující partner a oficiální název klubu. | Data-dependent; E2E ověřuje fallbacky, nikoli produkční řádky. |
| Detail a sitemap | Neexistující články/galerie vracejí NOT_FOUND a sitemap paging vrací pole. | Částečně pokryto routovým E2E, skutečný PostgREST obsah chybí. |
| Skrytá pole | Přímé PostgREST čtení tří interních sloupců selže SQLSTATE `42501`. | CI má oddělené syntetické grant/RLS kontrakty 6/6; nejde o stejný dotaz proti produkčním datům. |

Šest přeskočení v unit/component výpisu zůstává očekávaným guardem bez vzdáleného
datasetu. Oddělený závěrečný CI krok však tuto sadu na exact-head skutečně spustil:
**6/6 PASS**. Syntetický seed
[`supabase/fixtures/t035_public_contracts_seed.sql`](../supabase/fixtures/t035_public_contracts_seed.sql)
obsahuje fiktivní hráče, tým, soutěž, zápas, tabulku, 13 článků, 13 galerií,
událost, partnera a nastavení. Načítá se až po všech Playwright E2E, aby
`TRUNCATE` fixture nenahradilo základní `supabase/seed.sql`, které používá běžný
webový smoke. Vícepříkazový SQL soubor se aplikuje fail-fast přes `psql` přímo
v jediném označeném lokálním DB kontejneru; nic se neposílá do cloudu.
Syntetická data ověřují integrační kontrakty, nikoli produkční obsah nebo
identitu klubu.

### Dynamické porty a lokální izolace

CI run `46543258457`, attempt 1, skončil v T026 chybou
`EADDRINUSE 127.0.0.1:54332`. Fixture T026 měla port napevno; záznam běhu
neobsahuje PID ani vlastníka kolidujícího listeneru, takže konkrétní proces je
**UNKNOWN**. T024–T028 nyní spouštějí lokální fixture na portu přiděleném OS a
Next.js URL nastaví až po potvrzení připraveného loopback listeneru. T024–T028
se v tomto worktree ověřily: **24/24 PASS**.

Lokální syntetický Auth/Storage recovery pokus použil Supabase CLI `2.118.0`,
náhodný neobsazený portový blok, unikátní project IDs a dočasné adresáře.
Pokus se zastavil před vytvořením dat ve fázi `source network and loopback
verification`: Kong byl publikován na `0.0.0.0` a `::`, nikoli pouze na
loopback. Stejná bezpečnostní kontrola se neopravovala ani neobcházela. Úklid
ověřil, že po každém pokusu nezůstaly kontejnery, Docker sítě, volumes ani
pracovní adresář. Další lokální pokus je blokovaný, dokud Supabase CLI/Docker
neposkytne podporované loopback-only publikování portů.

## 2. Skutečná produkční obnova a snapshot

Skutečný databázový archiv byl obnoven v M5 scratch databázi na P:
(šifrování svazku nebylo ověřeno) pod PostgreSQL rolí sandboxu, s archivem
připojeným read-only jako `/backup`,
bez síťového rozhraní a bez publikovaných portů. Obnova použila
`--no-owner --no-acl`. M5 kontejner `t031-rb10-m5-20261130` zůstal zastavený;
jeho původní PGDATA a archiv nebyly měněny.

Nový dotaz
[`supabase/audit/t035_sec_04_rollback_snapshot.sql`](../supabase/audit/t035_sec_04_rollback_snapshot.sql)
vrací pouze katalogový JSON: role bez heslových polí, členství včetně grantora
a PostgreSQL 16+ options, vlastníky, raw ACL i jednotlivé grantory/privileges
pro přesných 31 aplikačních tabulek, jejich sloupcové ACL, vlastněnou sekvenci,
devět dotčených funkcí a všechny default ACL. Nečte uživatelské řádky, soubory,
hesla ani Auth sessions. Byl čerstvě spuštěn read-only proti produkci i M6.

Po zjištění příčiny vznikl samostatný M6 clone na `[local path withheld: T035-RB11-M6-20261201]`
z M5 PGDATA (1 777 souborů, 71 759 287 bajtů). Kontejner
`t035-rb11-m6-20261201` používá stejnou image Supabase PostgreSQL 17.6.1.166,
`network=none`, žádné publikované porty a read-only mount archivu. Databáze
`rb10_restore` byl přepnut na vlastníka `postgres`; vlastník i raw ACL schémat
`public` a `private` se po obnově přesně shodují s produkcí. Aplikační ACL
baseline byla odvozena z čerstvého snapshotu.
Chybějící platformní role/memberships ani default ACL vlastníků
`supabase_admin`/`supabase_auth_admin` se nepřehrávaly.

| Katalogová oblast | Produkce | M5 původní restore | M6 po scoped obnově | Výsledek |
| --- | ---: | ---: | ---: | --- |
| Role mimo `pg_*` | 16 | 14 | 14 | Chybí platformní `cli_login_postgres` a `supabase_realtime_admin`; role nebyly vytvářeny. |
| Role memberships | 25 | 21 | 21 | Platformní metadata zůstala nedotčena; candidate membership guard prošel. |
| Aplikační tabulky/owner | 31, `postgres` | 31, `supabase_admin` | 31, `postgres` | Přesný owner kandidátní migrace v M6. |
| Přímé tabulkové ACL položky | 766 | 0 | 766 | Normalizované granty, grantory a options odpovídají snapshotu. |
| Sloupcové ACL položky | 31 | 0 | 31 | Normalizované položky odpovídají snapshotu. |
| Vlastněná aplikační sekvence | 1, 9 ACL položek | 1, 0 | 1, 9 | Owner `postgres`, normalizované ACL odpovídají snapshotu. |
| Dotčené funkce | 9, 29 ACL položek | 9, 0 | 9, 29 | Owners, ACL, SECURITY DEFINER a funkční settings odpovídají snapshotu. |
| Default ACL | 24 objektů, 300 ACL položek | 0 | 6 `postgres` řádků, 96 ACL položek | Obnoveny `postgres` defaulty pro `public` a `storage`; ostatní platformní defaulty se nepřehrály. |
| Efektivní matice aplikace | 744 položek | 248 rozdílů na každou API roli | Migrační postcondition + pgTAP prošly | M6 baseline před migrací odpovídala normalizovanému produkčnímu snapshotu. |

M6 nejprve prošel aplikačním katalogovým porovnáním. Kandidátní migrace
`20261128085859_t031_sec_04_consolidated_database_security.sql` se aplikovala
lokálně jako `postgres`; její vlastní fail-closed katalogové a efektivní
ACL/RLS kontroly prošly. Přímý databázový test
`080_t031_sec_04_consolidated_database_security.test.sql` pak skončil **22/22
pgTAP PASS**. První pokus odhalil rozdíl v ownerovi databáze/schématu po
`--no-owner --no-acl`; po zarovnání `rb10_restore` a `private` proběhl test znovu
v transakci. Všechna probe data i dočasné pgTAP rozšíření se rollbackem
odstranila.

Po úspěšné migraci se aplikoval samostatný rollback odvozený z raw snapshotu,
uložený na P: jako
`[local path withheld: rollback_from_source_snapshot.sql]`. Také baseline
skript zůstává na témže P: v `restore_baseline.sql`. SHA-256 baseline je
`2E1FEB4B38D21ED09ABFBF8D7BC373E5CD7910F4F81F3761357FBB6FCC1255A4` a rollbacku
`285C3776F9FBDA88698535D6B96E5C138275DFAD39A1146A8C84488B0B85F1D6`.
Po rollbacku
se normalizované grantor/grantee/privilege/grant-option položky a owner shodují
pro 31 tabulek, 31 sloupcových ACL, sekvenci, 9 funkcí a všech 6 `postgres`
default ACL řádků. Shodují se také SECURITY DEFINER a funkční settings. Pořadí
raw ACL textu se může mezi instancemi lišit; srovnání porovnává normalizované
ACL položky. Role/membership metadata a neaplikované platformní default ACL
zůstávají scope-limited a v tabulce výše jsou výslovně odlišeny.

Po dokončení byl kontejner `t035-rb11-m6-20261201` korektně zastaven (`exited`),
bez sítě a s PGDATA zachovanou na P:. Finální adresář PGDATA má 1 779 souborů a
73 068 361 bajtů; počáteční velikost M6 výše označuje přesnou klonovanou
baseline před migrací. M5 i vstupní archiv zůstaly nedotčené.

Produkční role `supabase_admin` má proti sandboxu také odlišné role settings.
Žádné platformní atributy rolí ani chybějící memberships nebyly přehrány.
V M6 je ověřena přítomnost RLS/policies a ACL kontraktu; GoTrue/Auth service ani
syntetické přihlášení proti skutečnému archivu se netestovaly. Produkční
`storage.objects` i backup inventory obsahují 0 objektů; Storage byte
round-trip má stav **N/A**. Předchozí syntetický CI restore
42705680867 pokrýval pouze vlastní syntetická data.

ACL M6 stagingu na P: byla následně opravena jen v přesném scratch adresáři
`[local path withheld: T035-RB11-M6-20261201]`: zděděné `Everyone: Full Control` bylo odstraněno.
Přístup mají aktuální účet Windows, `SYSTEM` a `BUILTIN\Administrators`;
ACL kontrola prošla na všech 1 809 objektech (1 781 souborů a 28 adresářů),
bez `Everyone` a bez chyb čtení ACL. P: root, M5, archiv a zálohy na [local path withheld: E]: se
neměnily. `manage-bde -status P:` vyžadoval elevaci, která nebyla provedena;
šifrování P: tedy zůstává **UNKNOWN**.

Historický izolovaný syntetický restore v GitHub Actions
[run `42705680867`](https://github.com/VTCREATIVEstudio/SPARTA-Sosnov-/actions/runs/42705680867),
commit `d783bf7b0e98a504b0b18d81b07f460864c4654d`, skončil **SUCCESS**. Skript
provedl password login syntetické identity po DB/Auth restore, owner/non-owner
RLS probe a Storage private-object byte/metadata parity včetně SHA-256, owner
downloadu a anonymního zamítnutí. Je to syntetický test, nikoli produkční
recovery; neprovádí přihlášení po kandidátní ACL migraci a jejím snapshotovém
rollbacku ve stejném stacku.

Stávající `T031 synthetic recovery` workflow nyní povoluje T035 větev
`codex/t035-technical-integration`. Běžný PR event může spustit syntetickou
Auth readiness; plný Auth/Storage restore zůstává chráněn owner-only labelem
`t031-full-recovery`, jehož popis musí přesně odpovídat aktuálnímu PR #72 HEAD.
Na implementačním HEAD `5928479f911fabcfa095ff38e8b27cc61bc7df8d` proběhla
automatická readiness
[`46569333702`](https://github.com/VTCREATIVEstudio/SPARTA-Sosnov-/actions/runs/46569333702)
s výsledkem **PASS**: po restartu izolovaných služeb prošel admin lookup,
password login i sign-out syntetické identity. Soukromý Storage objekt prošel
uploadem a owner downloadem se stejnou SHA-256
`6b53dee431d1788cf69b2a19ed0e37e7a40dc8dfc541c09bee9649204229f68a`; anonymní
download byl zamítnut (HTTP 400, kód 404) a úklid containerů, sítě, volumes i
pracovního adresáře prošel.

Plný PostgreSQL/Auth/Storage restore job v tomto běhu zůstal **SKIPPED**. Je
chráněn owner-only labelem `t031-full-recovery`, jehož popis musí přesně
odpovídat aktuálnímu PR #72 HEAD. Oddělené DB/RLS testy CI a M6 aplikační
migrace/rollback prošly, ale syntetické přihlášení a autorizace po obnovení
archivu a po každé z ACL migrace/rollbacku ve stejném stacku zůstávají
**NOT VERIFIED**.

T035 remediation rozšířila stávající gated restore job (nevzniká nový workflow
ani PR): v témže obnoveném syntetickém cíli použije `supabase migration up
--local` pro SEC-04 a T035 RPC migrace; zkontroluje migration history,
effective anon/authenticated/service-role RPC práva, 2s timeout, dvě přesně
očekávané nové indexace, grantory, login, owner/non-owner RLS a Authenticated
Storage download oproti anon deny. Digest a počty všech 26 aplikačních fixture
tabulek potvrzují integritu syntetických řádků. Před rollbackem ověří hash
manifestu a smaže pouze výslovný syntetický Storage bucket přes service-role
API. Pak odstraní candidate migrace pouze z dočasného projektu, vrátí databázi
na čerstvou předmigrační baseline resetem a znovu obnoví právě zachycený
syntetický archive; role, schema, normalized ACL/grantory, migration history,
RLS, integrita dat, Auth login a Storage bytes/owner/deny se ověří znovu.
Rollback používá výhradně čerstvou syntetickou snapshot baseline tohoto běhu,
nikoli starý M6 rollback SQL. Změny v recovery kódu jsou zatím **CODE ONLY**:
plný gated job ještě neběžel a žádná kombinovaná PASS se nepředstírá.

Windows local rehearsal zůstává bezpečně blokována dříve, než skript vytvoří
syntetická data: kontrola Kong bindů zaznamenala `0.0.0.0` a `::`, takže běh
skončil bez obcházení guardu. Bezpečné znovuspuštění předpokládá loopback
Docker síť podle [Supabase local development](https://supabase.com/docs/guides/local-development);
CI full restore dál zůstává owner-only. Existující lokální Supabase stack se
kvůli tomuto testu neresetoval.

PAT `SPARTA-T031-DB-TEST` je v Supabase účtu nepřítomný; odvolání je potvrzené.
Jeho typ/scope i historické použití zůstávají **UNKNOWN**: dostupné projektové
unified logs tento rozsah nedokládají a Supabase Free neposkytuje Platform
Audit Logs. PAT autentizuje Management API; konkrétní použité endpointy se z
dostupných důkazů zjistit nepodařilo. Není prokázána vazba na GitHub/Vercel
credentials ani důvod pro blanket rotaci. Další incidentní šetření je přesto
opodstatněné; rotovat jen přístupové údaje, které byly podle dostupných logů
nebo doložené oprávněnosti skutečně dosažitelné či použité.

Na Free je Supabase Auth MFA TOTP dostupné, ale organizace nemůže vyžadovat MFA
pro všechny své členy; org-wide enforcement je Pro/Team/Enterprise. Kontrola
uniklých hesel je také Pro+. Kompenzace: individuální TOTP pro privilegované
účty, unikátní náhodná hesla alespoň 16 znaků v password manageru a serverové
vynucení `aal2` pro budoucí privilegované aplikační identity. Změny tarifu ani
cloudových nastavení se neprovedly.

Aktuální PAT `SPARTA-T031-DB-TEST` je v Supabase účtu nepřítomný; jeho
historické odvolání bylo potvrzeno. Použití/zneužití před odvoláním zůstává
**UNKNOWN**: dostupné projektové unified logs tento rozsah nedokládají a
Supabase Free neposkytuje Platform Audit Logs. Ostatní, nesouvisející tokeny
zůstaly beze změny.

### Bezpečný další recovery průchod

1. Zachovat M5 a archiv jako read-only referenci; M6 PGDATA i dva snapshotové
   SQL soubory ponechat na P: pro případnou kontrolu. Nic automaticky nemazat.
2. Před další recovery operací obnovit read-only produkční snapshot, zkontrolovat
   identitu zdrojové kopie a v novém scratchi opakovat isolated M6 postup.
3. Auth/Storage post-restart readiness na kódovém SHA
   `8d0116e7ef74b04b5e5e75d3c6658a1785d26eb4` v běhu `46586336973` **PASS**.
   Plný syntetický DB/Auth/Storage restore zůstal **SKIPPED** bez owner-only
   label. Spustí jej pouze vlastník labelem `t031-full-recovery`, jehož popis
   přesně odpovídá aktuálnímu PR #72 HEAD. Ověřit Auth login, RLS a Storage
   byte/permissions report po restore, migraci i rollbacku; nikdy nepředávat
   produkční credentials.
4. Kandidátní ACL migrace a snapshot rollback zůstávají samostatným M6 DB-only
   důkazem; kombinovaný syntetický recovery běh Auth login/RLS po obnově,
   migraci i rollbacku dosud neprokázal. Neprohlašovat jej za PASS bez nového
   owner-gated izolovaného důkazu.
5. Produkční migraci, merge a deployment držet odděleně; každá operace čeká na
   vlastní výslovný souhlas a splnění owner/infra bran.

## 3. G-03 — `public.get_public_matches`

> Následující detailní review a benchmark zachycují původní stav na SHA
> `85e99739...` a mezikandidáta `8d0116e...`. Jde o historické důkazy; jejich
> tehdejší P1/P2 klasifikace a otevřené owner brány byly následně znovu
> vyhodnoceny na přesném aktuálním HEAD `ba629c454dc5c90489dd44eae61f0fa6661a472a`.
> Současné nálezy a přijatá rizika jsou v úvodní sekci tohoto runbooku.

- Nezávislé G-03 review posuzovalo `85e99739d2ff46aa005fabb2dfaf10cb5df9b9ca`.
  Ve srovnání s výchozím PR #72 HEAD `6bd43092f31769b84666e09f20d58ef6b42cf11b`
  nebyla v SQL RPC změna; výkonnostní P1/P2 tedy byly stále aktuální.
- Funkce zachovává veřejné zápasy s historickými vazbami, které anonymní
  invoker kvůli RLS nemusí přímo přečíst. Zůstává `SECURITY DEFINER`, vlastník
  `postgres`, prázdný `search_path`, plně kvalifikované tabulky a filtr
  `m.is_public`. Výběr zůstává explicitní, včetně historických snapshotů jmen.
  Typované filtry a statické větve řazení nevytvářejí dynamické SQL.
- Konzumenti zdroje jsou pouze `getPublicMatches()` a `getPublicMatchBySlug()`
  v `data-access/matches.ts`; testy pokrývají obě cesty. Serverový mapper
  potřebuje `club_side` k výpočtu home/away. Veřejný presentation DTO raw UUID a
  `club_side` odstraňuje a UI používá slugy. Přímé anon RPC stále vydává vybraná
  UUID a `club_side`; UUID nejsou tajemství ani autorizační schopnost, ale pro
  nynější UI jsou nadbytečnou informací. Odstranění z přímého RPC by změnilo
  veřejný payload a čeká na rozhodnutí vlastníka.
- Kandidátní RPC zachovává `items`, přesný `total`, řazení i filtry. Stránka
  nejprve vybírá nejvýše 100 ID z úzké matching množiny a až pak provede
  prezentační JOINy. Matching CTE se nematerializuje širokým řádkem. Přidává
  částečné indexy `matches_public_kickoff_asc_id_idx(kickoff_at ASC,id ASC)` a
  `matches_public_kickoff_desc_id_idx(kickoff_at DESC,id ASC)` pod `is_public`.
  Hranice zůstávají page size 1–100 a offset 0–1 000 000. Přesný total stále
  prochází celým filtrem; změna na přibližný total nebo jiný veřejný kontrakt
  nebyla provedena.
- Funkce nastavuje `statement_timeout=2s`; produkční read-only role `anon` má
  obecné 3s timeout nastavení. Exact-head `CI / verify` `46586337253` na
  kódovém SHA `8d0116e7ef74b04b5e5e75d3c6658a1785d26eb4` **PASS**. Přímý smoke
  volal anonymous PostgREST RPC přes POST i GET a ověřil vypršení testovací
  funkce se SQLSTATE `57014`. Timeout omezuje práci jednoho volání, nikoli počet opakovaných
  přímých anonymních volání. Limiter Next.js se na přímé RPC nevztahuje; nebyl
  nalezen ověřený per-IP limiter pro GET/HEAD. Veřejný objem stále vyžaduje
  owner review/přijetí tohoto zbytkového rizika nebo schválenou architekturu,
  která vynutí limiter. Supabase dokumentuje function-level timeout v
  [Postgres timeouts](https://supabase.com/docs/guides/database/postgres/timeouts)
  a odděluje API-side IP limity pro write verbs v
  [Securing your API](https://supabase.com/docs/guides/api/securing-your-api).
- Benchmark proti původní RPC použil přesně stejný pinned PostgreSQL
  `17.6.1.166`, 2 CPU, 2 GiB limit, `work_mem=4MB`, Docker `network=none`, žádné
  publikované porty a tmpfs-only data. Ověřil 10k/100k/300k syntetických řádků
  (90 % veřejných), přesnou paritu v 11 případech: oba směry řazení, shodné
  časy, status/date, tým, soutěž, slug, page size 100, offset 200k i neplatné
  řazení. Každý plán se pětkrát opakoval s `EXPLAIN (ANALYZE, BUFFERS)`.

| 300k řádků, 270k veřejných | Původní RPC | Kandidát | Rozdíl |
| --- | ---: | ---: | ---: |
| offset 200k: execution | 1,117.95 ms | 183.32 ms | −83.6 % |
| offset 200k: diskové temp I/O | 98,500,608 B | 9,224,192 B | −90.6 % |
| 4 souběžné deep-page volání: wall time | 8,401.88 ms | 720.67 ms | −91.4 % |
| 4 souběžné klientské latence | 8,163–8,390 ms | 631–711 ms | nižší v každém vzorku |

  Výsledek platí pro tuto syntetickou kardinalitu a izolované podmínky, ne pro
  produkční objem/latenci. Pět opakování není statistický P95. Benchmark skript
  `npm run test:t035:matches` lze opakovat; přesný PostgREST/RLS/SQL timeout
  smoke patří do CI, aby se neměnila existující lokální Supabase data.
- RLS/ACL regresní test zůstává 40 pgTAP assertions v
  `supabase/tests/database/040_public_matches.test.sql`; doplňuje assertion
  přesného function-level timeoutu. Direct anonymous smoke zachovává existence
  `items`, číselný přesný `total` a maximum 100 položek pro POST/GET.
- Historický výsledek tehdejšího review (SHA `85e99739...`): práce na jeden call
  byla měřitelně podstatně omezena a měla 2s DB timeout,
  ale neexistuje systémový důkaz omezení opakovaného přímého request volume.
  Požadavek na per-IP zaštítění, revokaci anon RPC nebo změnu přesného totalu
  měnil veřejný kontrakt/architekturu. Aktuální zbytkové hodnocení je podmíněné
  P2 s vlastníkem přijatými současnými limity; viz úvodní sekce.

### Předání pro cílené nezávislé G-03 review

- Review baseline: `85e99739d2ff46aa005fabb2dfaf10cb5df9b9ca`; tento review
  posuzoval předchozí SQL RPC a jeho P1/P2 nálezy zůstaly aktuální na počátečním
  kódovém HEAD. Cílené opakované review musí posoudit aktuální full HEAD PR #72,
  včetně případných následných dokumentačních commitů.
- Remediated SQL candidate: kódový SHA
  `8d0116e7ef74b04b5e5e75d3c6658a1785d26eb4`. Review scope: efektivní práva a
  hranice `SECURITY DEFINER`; zachování `is_public`, přesného totalu, filtrů,
  řazení, stránkování a veřejného payloadu; plán indexů/úzké stránky; přiložené
  before/after `EXPLAIN ANALYZE`, temp I/O a souběh; 2s timeout a omezení
  opakovaných přímých anon požadavků.
- P2 regression matrix a přesný PostgREST GET/POST+timeout smoke jsou PASS v
  exact-head CI `46586337253`. Syntetické výsledky nejsou produkční latence ani
  limit objemu. Zbytkový risk přímého opakovaného volání a veřejné nadbytečné
  UUID/`club_side` musí nezávislý reviewer výslovně vyhodnotit; jejich odstranění
  by změnilo RPC payload nebo architekturu a zatím nebylo provedeno.
- Review také musí zvážit creator-wide globální default ACL SEC-04; scratch-schema
  effective-privilege test je PASS, ale budoucí helper objects vytvořené rolí
  `postgres` vyžadují explicitní opt-in grant. CI PASS sám o sobě není review
  approval, owner risk acceptance ani povolení k merge/produkční změně.

### Globální default ACL a budoucí objekty

- Čerstvý produkční read-only katalog ukázal vytvářející roli `postgres` pro
  aplikační objekty; Supabase Auth a Storage používají vlastní
  `supabase_auth_admin` a `supabase_storage_admin`. Candidate SEC-04 mění pouze
  defaults `postgres`; platform-owned role defaults nejsou replayovány.
- Omezení musí zahrnout global default ACL, protože schema-level `REVOKE` není
  schopno zrušit práva zděděná z globálních defaults. To záměrně mění budoucí
  objekty `postgres` napříč schématy; pomocné schéma by bez explicitního grantu
  zůstalo zavřené pro API role. Nový test vytváří budoucí table, sequence a
  function mimo aplikační schémata, ověřuje efektivní deny pro
  `anon`/`authenticated`/`PUBLIC` a zkouší explicitní opt-in grant.
- Toto je creator-wide dopad, nikoli jen 31 aplikačních tabulek. Vlastník musí
  potvrdit, že budoucí `postgres`-created helper objects dostanou potřebné
  oprávnění explicitně. Test i exact-head CI `46586337253` jsou PASS; toto
  creator-wide rozhodnutí zůstává owner review bodem.

## 4. Release status a pořadí

### Konsolidace PR #70 / #71 / #72

- PR #70 (`ea37737bc2937d006ba2e3446670de0079d18487`) mění 12 cest; všech
  12 je přítomno v ověřeném PR #72 kódovém SHA
  `8d0116e7ef74b04b5e5e75d3c6658a1785d26eb4`.
  Deset blobů je totožných. `.github/workflows/ci.yml` a `CURRENT_STATE.md`
  obsahují novější integraci T035; žádná změněná cesta z #70 nechybí.
- PR #71 (`95849136db7559f712b37723f84a6e1608cb791f`) mění čtyři cesty
  (`package.json`, `package-lock.json` a dvě dependency dokumentace); všechny
  čtyři blob obsahem přesně odpovídají ověřenému PR #72 kódovému SHA výše.
- PR #72 doplňuje samostatné T035 integrační/recovery práce. Grafy commitů PRů
  jsou rozvětvené, takže jde o prokázanou náhradu obsahu/cest, nikoli o
  ancestry-based supersede. K 1. 12. byly #70, #71 i #72 OPEN/DRAFT; později byl #72 MERGED a #70/#71 CLOSED bez samostatného merge.
  Obsah byl posouzen cestami/blobů, nikoli odvozen z ancestry.
- Oprava Next.js z #71 zůstává v #72: `next` i `eslint-config-next` jsou
  `16.4.6` v `package.json`/lockfile; přesný CI dependency audit prošel.
  Next.js vendor označil [`16.4.5` jako první opravené vydání listopadových
  advisories](https://nextjs.org/blog/november-2026-security-release);
  `16.4.6` je vyšší patch ve stejné řadě. V PR #72 nebyl zjištěn
  návrat na původní zasaženou `16.4.2`.

| Položka | Stav 1. 12. 2026 | Kdo/kde ověří |
| --- | --- | --- |
| Vzdálený `main` | `46948211e3798db187108168afe75ca4256703b3`; před tvorbou finálního kandidáta vždy obnovit. | Operátor před merge |
| GitHub | Repo je private. UI potvrzuje rule `main` a ruleset `SPARTA SOSNOVÁ` (6 pravidel, 1 target branch), oba `Not enforced`, dokud organizace nepřejde na Team/Enterprise. Read API vrací 403. | Placený upgrade nebyl proveden. Vlastník výslovně zachovává ruční gate: exact-head `CI / verify` PASS, lidská kontrola diffu a explicitní approval. |
| Vercel Preview protection | `SSO` enabled pro všechna nasazení; žádný bypass použit. | [Deployment Protection](https://vercel.com/vaclav2/sparta-sosnova/settings/deployment-protection) |
| Vercel | Tým `vaclav2` má Hobby plan; projekt `sparta-sosnova` je Git-linked na tento repo, production deployment je z `main`, SSO `all` je zapnuté, Ignore Build Step je `Don’t build anything` / `exit 0`, deploy hooks nejsou vytvořené a Deployment Checks nejsou nastavené. Git-triggered HEAD deployment je CANCELED; vlastníkem schválený CLI Preview `dpl_4k3Yqggyz7EvrYZXQNhNLTbBJZ3F` je READY a chráněný. Read-only API potvrzuje `githubCommitRef` a přesný `githubCommitSha`; pole `target` je null, ale deployment se vrací v Preview listu. GET `/`, `/zapasy`, `/zapasy/archiv` vrací 200; zápasy jsou fallback bez Supabase env. Native `gitSource` chybí. | Preview byl vytvořen z archivu přesného HEAD bez změny nastavení; zdroj lokálně porovnán s HEAD po normalizaci CRLF. Jde o chráněný smoke bez online databáze; data-backed funkčnost byla ověřena odděleně lokálně proti izolované M6 kopii. Není to Vercel native Git provenance. |
| Node runtime | CI a project setting cílí na Node `24`; Preview build i Function běží na `26.x`, protože `package.json` dovoluje `>=24` a Vercel vybírá nejnovější matching runtime. | Preview routy fungují, ale CI/runtime verze nejsou shodné. Není doložen runtime bug; pokud je Node 24 záměrný limit, je třeba engine range omezit nebo CI ověřovat i na Node 26. |
| Supabase GitHub integration | Projekt `gugowshjjaooxfpagmje` je `ACTIVE_HEALTHY`; existuje pouze `main`. Dashboard Integrations UI zobrazuje `Deploy to production` = OFF. Produkční historie končí `20261009210000`; T031 kandidát se nenasadil. | Hodnota OFF byla ověřena read-only a nebyla měněna. Supabase Preview branch nebyl vytvořen; PR check je SKIPPED. |
| GitHub Actions | V repozitáři jsou jen `.github/workflows/ci.yml` a `.github/workflows/t031-recovery-synthetic.yml`. Oba mají `contents: read`; nebyl nalezen Vercel deploy, `supabase db push`, remote migration up ani cloud production environment. CI používá lokální Supabase a syntetická data. | Žádná akce nyní nedostává oprávnění pro produkční zápis ani deployment. |
| Kandidátní ACL migrace | Do produkce nenasazena. M6 isolated migration + snapshot-derived rollback prošly pro scoped aplikační baseline. Úplná platformní role/default-ACL parita není požadována; migrace však mění budoucí defaulty role `postgres` pro funkce globálně a omezuje future grants i v dalších schématech. | Před produkční migrací vlastník musí přijmout konkrétní creator-wide/default-ACL dopad; fresh rollback baseline a samostatné schválení zůstávají nutné. |

### Release runbook — pouze po vyřešení všech předchozích bran

1. Fresh-read `origin/main`, PR head, open reviews, exact CI jobs a status
   zálohy; žádný zastaralý snapshot nepřebírat.
2. Před ACL migrací zachytit a zkontrolovat `t035_sec_04_rollback_snapshot.sql`
   na produkci a izolované obnově; porovnat role/options/grantors/owners/raw
   ACL/default ACL/effective matrix. Ověřit migraci **a** snapshot-derived
   rollback na přesně shodné baseline.
3. Vlastník přijme ruční GitHub owner gate: stávající branch rule i ruleset
   jsou na private repo výslovně `Not enforced`, proto před integrací ověřit
   exact-head `CI / verify`, diff a explicitní approval. Vercel production
   branch `main`, Ignore Build Step, SSO `all` a absence deploy hooks byly
   read-only ověřeny; Supabase `Deploy to production` je OFF. Tato nastavení
   bez zvláštního schválení neměnit.
4. Vlastník zvlášť schválí merge PR #72. Merge provede přes GitHub PR; žádný
   přímý zápis do `main`.
5. Pokud migrace zůstane součástí merge, vyžadovat explicitní samostatné
   schválení její produkční aplikace. Před ní potvrdit fresh backup, migration
   runner/role a stejný přesný rollback snapshot. Nejprve provést migraci a
   ACL/RLS postflight podle schváleného pořadí, potom deploy aplikace; neznámý
   výsledek znamená STOP, ne retry.
6. Po každé schválené operaci ověřit migraci history, nové ACL a efektivní
   práva, public/admin smoke, ochranu dat, Vercel commit/alias a CI. Při
   neshodě použít jen předem otestovaný rollback z aktuálního snapshotu.

## 5. Jeden konsolidovaný seznam kroků vlastníka

Bez tajných údajů a screenshotů s credentials:

1. **Vercel Preview přesný HEAD — hotovo:** vlastníkem schválený chráněný
   deployment `dpl_4k3Yqggyz7EvrYZXQNhNLTbBJZ3F` je READY; read-only API
   potvrzuje branch `codex/t035-technical-integration` a přesný PR SHA
   `ba629c454dc5c90489dd44eae61f0fa6661a472a`. Chráněné GET `/`, `/zapasy` a
   `/zapasy/archiv` vrací 200. Vercel Preview nemá Supabase backend a zápasové
   routy zobrazují fallback; samostatný lokální anon smoke proti izolované M6
   kopii ověřil veřejné seznamy i hráčský/týmový detail. Preview není nutné
   znovu nasazovat. Nepřipojovat produkční credentials ani data; případný online
   data-backed Preview by vyžadoval samostatné schválení neprodukčního backendu.
   Project-wide Ignore Build Step a SSO `all` zůstaly beze změny.
2. **Provozní přepínače:** GitHub UI již ověřilo branch rule `main` i ruleset
   `SPARTA SOSNOVÁ`; oboje je `Not enforced` na private repo bez Team/Enterprise.
   Placený tarif se automaticky nedoporučuje ani nemění. Pokud vlastník zachová
   Free/private, musí použít ruční gate: aktuální přesný `CI / verify` PASS,
   lidská kontrola změn a výslovný owner approval před každou integrací do
   `main`.
   Ve Vercel **Project → Settings → Environments → Production → Branch Tracking**
   `main`, **Settings → Build and Deployment → Ignored Build Step**
   `Don’t build anything` / `exit 0`, **Settings → Git → Deploy Hooks** a
   ponechat SSO `all`; tyto Vercel hodnoty i absence hooks byly nyní ověřeny.
   Ignore Build Step neblokuje ruční Redeploy s odškrtnutým skipem ani externí
   CLI. Supabase `Deploy to production` byl přímo přečten jako OFF; nic nezapínat.
 3. **Owner uzavření:** čerstvý archivní restore proti izolované M6 kopii
    prokázal shodu řádkových počtů a SHA-256 fingerprintů všech 73 trvalých
    tabulek, 3 sekvencí a 0 large objects. Read-only kontrola nevypisovala
    aplikační řádky. Lokální anon smoke potvrdil šest veřejných seznamových rout
    i hráčský a týmový detail. Skutečný GoTrue login po migraci/rollbacku a
    data-backed Vercel Preview ověřeny nejsou. P2 G-03 je vlastníkem podmíněně přijat při stávajících limitech;
    rate limiting až podle doložené potřeby. P3 index buildy plánovat mimo dobu
    editace. Zbývá výslovné rozhodnutí ke globálním default ACL roli `postgres`.
    vlastník screenshotem doložil VeraCrypt AES pro P: a Q:; BitLocker se na ně
    nevztahuje. Původní zálohy [local path withheld: E]: nebyly měněny.
    PR #70/#71 zůstávají otevřené do integrace #72 a samostatného schválení
    jejich uzavření. Merge PR #72, produkční migrace a deployment vyžadují
    samostatná výslovná rozhodnutí vlastníka. MASTER 02 zůstává pozastaven.

**Předchozí integrační běh:** exact-head CI `46569333847` na
`5928479f911fabcfa095ff38e8b27cc61bc7df8d` byl **PASS** pro tehdejší workflow;
syntetické public contracts byly **6/6 PASS** a Auth/Storage readiness
`46569333702` prošla. Full recovery job byl **SKIPPED** owner-only label gate.
Tento historický PASS není důkaz pro následující commit.

**Předchozí remediation kandidát (1. 12. 2026):** kódový SHA
`8d0116e7ef74b04b5e5e75d3c6658a1785d26eb4` má exact-head `CI / verify`
`46586337253` **PASS**, včetně direct anonymous PostgREST timeout smoke, P2
regresní/performance matice, DB/RLS, Storage a E2E. Přímý Auth/Storage
post-restart smoke `46586336973` je **PASS**. Vercel pro tento přesný SHA
`dpl_AVV3tU8YdMdMY3NqmzPvp6g32Xfr` je `CANCELED` kvůli Ignored Build Step;
není to Preview důkaz. Supabase Preview je SKIPPED. Full recovery job je
**SKIPPED** bez owner-only label; kód je připraven, jeho restore/migration/rollback
Auth+RLS+Storage výsledek je **NOT VERIFIED**. Skutečná obnova DB/Auth/Storage
archivu zůstává odlišným, neprokázaným rozsahem.

EADDRINUSE původně vyvolal napevno nastavený port T026; T024–T028 nyní používají
OS-assigned porty. Identita konkrétního kolizního listeneru zůstává UNKNOWN.
Lokální Kong bind kontrola dříve bezpečně zastavila recovery před daty. M6 ACL
migrace/rollback je scope-limited PASS; úplná platformní parita není požadována,
ale creator-wide future default-ACL efekt vyžaduje owner rozhodnutí před
produkční migrací. P: encryption zůstává UNKNOWN.

## Aktuální uzavírací stav — 2. 12. 2026

Na přesném HEAD `ba629c454dc5c90489dd44eae61f0fa6661a472a` jsou exact-head
`CI / verify` a oba komplementární syntetické recovery joby PASS (`46671449321`,
`46671449044`, `46679417219`). Vercel CLI Preview
`dpl_4k3Yqggyz7EvrYZXQNhNLTbBJZ3F` je READY a chráněný; metadata potvrzují
branch i SHA, ale API pole `target` je `null` (list Preview deployment vrací).
Tři chráněné GET routy vrací 200; zápasové stránky zobrazují fallback bez
Supabase proměnných. Oddělený lokální smoke použil anon klienta proti izolované
M6 kopii: šest veřejných seznamových rout včetně soupisky, partnerů a týmů
vrátilo 200 a vykreslilo odpovídající počty odkazů; hráčský i týmový detail
vrátil 200 bez fallbacku a bez chyby datové vrstvy. Data-backed Vercel Preview
a GoTrue login po migraci/rollbacku nejsou ověřené.

Row counts a SHA-256 fingerprinty archivní obnovy se shodují s M6 ve všech 73
trvalých tabulkách. Read-only `get_public_matches()` jako `anon` nad čerstvým
archivním restore vrátilo `total=0/items=0`, což odpovídá snapshotu bez zápasů.
Vlastníkem dodaný VeraCrypt screenshot zobrazuje [local path withheld: Q]: jako 32 GiB AES
kontejnery; existující zálohy [local path withheld: E]: nebyly měněny. MASTER 01 zůstává
**PARTIAL / OWNER DECISION REQUIRED** kvůli neověřenému data-backed Vercel
Preview, GoTrue loginu po migraci/rollbacku a rozhodnutí o globálních default
ACL pro roli `postgres`.

Vlastník přijal současné P2 G-03 limity, off-hours plánování indexů P3 a ruční
GitHub gate (historický snapshot k 1. 12.). Tehdy PR #72 zůstával OPEN/DRAFT a #70/#71 čekaly na vyhodnocení. Pozdější stavová korekce výše potvrzuje merge #72 a uzavření #70/#71 bez samostatného merge. Produkční změny ani MASTER 02 tím nejsou schváleny.

## T035 — remediation recovery parity failure #67 (1. 12. 2026)

### Důkaz z běhu

Kompletní Actions log [runu #67 / 46597162422](https://github.com/VTCREATIVEstudio/SPARTA-Sosnov-/actions/runs/46597162422)
má 494 řádků. Job `Synthetic PostgreSQL, Auth, and Storage restore` checkoutoval
přesný SHA `b235edbac68289d9615c4da68eef14a6ea5ba43f`. Loopback topology source
i restore stacku prošla; služby měly shodné image digests, sítě a volumes byly
disjunktní, PostgreSQL archive manifest ověřen a po restartu bylo znovu
spočítáno pět loopback port bindingů. Selhání nastalo až ve fázi
`verify restored PostgreSQL parity`. Cleanup ověřil nepřítomnost kontejnerů,
sítí, volumes i pracovního adresáře.

Výstup #67 uvádí pouze souhrnnou chybu zahrnující role, table/default grants,
RLS, event triggers, Auth/app migration history a probe rows. Snapshoty se po
selhání smažou; původní běh nemá artefakt s konkrétním rozdílem a jeho pole tedy
nelze zpětně určit. Jde o omezení dostupných důkazů, ne o prokázanou odchylku
žádné z uvedených kategorií.

### Cílená oprava a diagnostika

Snapshot `information_schema.role_table_grants` dříve řadil agregaci jen podle
schématu, tabulky, příjemce a typu oprávnění. Granty, které se v těchto čtyřech
sloupcích shodují a liší se grantorem či atributem, tak neměly úplný
deterministický klíč řazení. Kandidát řadí celý `jsonb` záznam s `COLLATE "C"`;
žádné granty ani pole parity se nevynechávají a equality gate zůstává přísný.
Před touto gate navíc vypíše nejvýše 12 přesných JSON cest k rozdílu, případný
počet dalších cest a žádné hodnoty snapshotu. Pokud gate znovu selže, log určí
konkrétní část/field bez zveřejnění dat.

Tato příčina odpovídá nedostatečnému řazení v kódu, ale run #67 neposkytuje
dostupný důkaz, že právě takový grant-order rozdíl způsobil jeho selhání.
Potvrzení nebo vyvrácení vyžaduje nové owner-gated recovery na finálním SHA.
Lokální plný Supabase stack se zde znovu nespouštěl: dřívější lokální pokus
bezpečně zastavil wildcard Kong bind a existující projektové kontejnery zůstaly
nedotčeny. Run #67 samotný byl izolovaný syntetický recovery běh.

### Kandidát a další brána

Unit test `tests/unit/t031-recovery-restore.test.mjs` prošel **34/34**; Prettier,
ESLint a `node --check` změněných skriptů také prošly. Code commit
`e171d482be764d11ce54497c216b245f38c2bc5d` prošel přesným
[`CI / verify` runem 46601985747](https://github.com/VTCREATIVEstudio/SPARTA-Sosnov-/actions/runs/46601985747)
a syntetickým Auth/Storage post-restart smokem
[46601986075](https://github.com/VTCREATIVEstudio/SPARTA-Sosnov-/actions/runs/46601986075).
Full recovery job **zůstal SKIPPED**: PR workflow událost nebyla novým owner
`labeled` povolením pro aktuální SHA. CI PASS a post-restart PASS nenahrazují
DB/Auth/Storage restore + migration + rollback PASS.

Vercel Preview pro code SHA `e171d482be764d11ce54497c216b245f38c2bc5d` je
`READY` jako `dpl_GjSbq11VndomDzmT4uFwgVWP3tFU`. Git-triggered Preview byl
Ignore Build Stepem zrušen; následný deployment použil jednorázový
`commandForIgnoringBuildStep=exit 1`, `target` zůstal nevyplněn (Preview) a
projektové nastavení se neměnilo. Log potvrzuje SHA a branch. Build warningy
jsou: široký Node engine range dovolující budoucí major upgrade, npm `cache-dir`
env config, deprecated ESLint 9.39.5 a npm `allowScripts` upozornění pro
`unrs-resolver` postinstall. Build přesto skončil `READY`; nejde o recovery
důkaz ani důvod k nesouvisejícímu dependency upgrade.

Aktuální PR label `t031-full-recovery` má stále description
`b235edbac68289d9615c4da68eef14a6ea5ba43f`, které už neodpovídá headu. Po
závěrečném dokumentačním commitu musí vlastník nastavit jeho description na
přesný aktuální 40znakový PR head SHA a přidat label. Toto povolí pouze jeden
owner-gated běh na přesném checkoutu. Merge, produkční zápis, migrace ani
deployment tím nejsou schváleny. T035 zůstává **PARTIAL / BLOCKED**, dokud tento
full recovery a ostatní povinné nezávislé/provozní brány neskončí PASS.
