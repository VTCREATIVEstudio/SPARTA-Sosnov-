# MASTER 02 — integrace schválených dat a administrace

**Implementace a lokální průtoky: VERIFIED.** Draft PR #73 zůstává jediným
integračním PR a je stále Draft. Release readiness ověřuj vždy přes živé
checks aktuálního headu PR #73; READY FOR OWNER MERGE REVIEW vyžaduje PASS
CI verify a chráněné Preview pro tentýž SHA. Vercel Git deployment končí
CANCELED kvůli existujícímu Ignored Build Step, proto se chráněné Preview
vytváří jednorázově z čistého source snapshotu bez změny nastavení.
Práce navazuje na vlastníkem určený commit
`c0257979e28abce761ec697f110430e868ca0cfe` ve větvi
`codex/master-02-data-integration`. MASTER 03 nebyl zahájen.

## Rozhodnutí a provenience

Podklady a rozhodnutí vlastníka jsou zaznamenány v
[`deliverables/MASTER_02_OWNER_DECISION.md`](../deliverables/MASTER_02_OWNER_DECISION.md).
Importer striktně kontroluje obsah a SHA-256 dostupných rozpisových,
tabulkových, roster a partner CSV i asset souborů. Schválený původní ZIP je
uložen v `deliverables/sources/` včetně SHA-256 archivu a kontrolních součtů
všech položek; CSV a XLSX uvnitř se bajtově shodují s importovanými zdroji.
Zdrojové FAČR snímky chybí a nebyly znovu dohledávány, jak vlastník výslovně
schválil.

Schválené počty: 26 zápasů, 13 výsledků, 14 týmů; Sparta má 13 zápasů,
5 výher, 0 remíz, 8 proher, skóre 30:37 a 15 bodů. CSV a XLSX se dle vlastníka
v těchto statistikách plně shodují. Jde o schválený historický podklad, nikoli
nezávislé ověření ani živou synchronizaci FAČR.

Tabulka zaznamenává `source_captured_at_local = 2026-11-09 07:18` a
`source_timezone = NULL`. Tento čas je okamžik zachycení historického stavu,
nikoli čas importu ani expirace. DB samostatně zaznamenává `imported_at`.
Importní dávka navíc ukládá název souboru, SHA-256, popis provenience,
`review_status = owner_approved`, `independently_verified = false` a
`live_synchronized = false`. Rekonstrukce řádku, kterou popisuje XLSX, zůstává
součástí provenience a není označena za nezávisle ověřenou.

Historická soupiska obsahuje 36 schválených hráčů a používá jednotné siluety.
Tři dodaná partnerská loga jsou připnutá na kontrolní součty. Import nevytváří
chybějící webové adresy, partnerství ani externí ID. Dříve schválené kontakty
a implementované vedení zůstávají zachované. Nejednoznačné týmové názvy se
neslučují odhadem.

## Datový kontrakt a mapování

- Aditivní migrace `20261202123000_master02_historical_standing_snapshots.sql`
  zavádí `data_import_batches`, verzované `standing_snapshots` a
  `standing_participant_crosswalk`. `standing_entries` patří ke konkrétnímu
  snapshotu; publikace nového snapshotu archivuje předchozí publikovanou verzi
  atomicky.
- Import mapuje dostupné názvy přes přesnou normalizovanou shodu a jen
  explicitně doložené aliasy. Stabilní interní UUID/slugs slouží identitě bez
  dodaného externího ID. Když shoda není jednoznačná, záznam zůstává oddělený.
- CSV i XLSX se validují proti přesnému SHA-256 a striktnímu schématu. Kontrolují
  se počty, unikátní účastníci a pořadí, statistické rovnice a týmový crosswalk.
  Import běží v transakci a opakované spuštění se stejnými zdroji je
  idempotentní. `npm run master02:import` vyžaduje `--target local` a odmítá
  databázové hosty mimo loopback a povolené lokální Supabase porty.
- Dřívější T031-03 offline kontrakt `can_apply: false` zůstává nezměněný.
  Výslovné rozhodnutí vlastníka z 2. 12. 2026 povoluje tuto oddělenou MASTER 02
  importní cestu; nejde o změnu původního T031 kontraktu.

## Administrace a bezpečnost

Lokální `site-admin-foundation` bylo prohlédnuto pouze read-only; původní dirty
worktree zůstalo nedotčené. Jeho použitelné auth základy byly selektivně
převzaty. Administrace v aktuální větvi chrání vstup serverovou autentizací,
capability kontrolou a RLS. Každá změna validuje vstupy přes Zod a zapisuje
auditní událost.

CRUD je dostupné pro partnery, hráče, zápasy a tabulku. Tabulka se mění ve
verzovaném draftu; publikace je explicitní. Hráči, partneři a zápasy se mohou
archivovat/skrýt bez mazání historické identity. Veřejná partner sekce používá
schválené SVG a bezpečný jednotný placeholder. Admin uživatel a CRUD změny pro
E2E byly vytvořeny pouze v izolované scratch DB.

## Ověření

Všechny databázové zásahy a UI průtoky byly omezené na samostatný lokální
Supabase projekt `master02-supabase-isolated`; produkční DB, deployment,
cloudové nastavení, původní pracovní kopie, další worktree a zálohy nebyly
měněny.

| Kontrola | Výsledek |
| --- | --- |
| Import po resetu, následné opakované spuštění | PASS — obě spuštění: 14 standings, 26 matches / 13 výsledků, 36 hráčů, 3 partneři, shodné hashe a provenience |
| Veřejná E2E základní sada | PASS — 49/49 na čistém lokálním seed stavu, včetně 320/390/768/1440 px, keyboard/mobile navigation, reduced motion, robots/canonical a prázdných stavů |
| MASTER 02 administrační E2E | PASS — 4/4: partner create/edit/archive, roster create/edit/archive, match/result/publication, verze tabulky a veřejné zobrazení |
| Databázové pgTAP | PASS — 10 souborů / 280 testů nad importovaným snapshotem; zahrnuje RLS, oprávnění, crosswalk a historické snapshoty |
| DB lint a advisors | PASS — bez nálezů na izolovaném projektu |
| Repo kontroly | PASS — `npm run format:check`, `npm run lint`, `npm run typecheck`, `npm test` (434 PASS / 6 SKIP), `npm run build`, `npm run security:secrets` |
| GitHub exact-head CI a chráněné Vercel Preview | LIVE GATE — sleduj aktuální SHA a checks v [Draft PR #73](https://github.com/VTCREATIVEstudio/SPARTA-Sosnov-/pull/73); automatický Git deployment se ruší kvůli Ignored Build Step, proto se používá chráněná one-off Preview |

Read-only Vercel env kontrola potvrzuje, že Preview má pouze `SITE_URL`; nemá
Supabase proměnné ani override pro tuto větev. GitHub check Supabase Preview je
SKIPPED. Chráněné Preview proto ověří veřejný shell, noindex a bezpečné
fallbacky; datově napojené CRUD, import a RLS zůstávají doložené izolovanými
lokálními testy. Produkční klíče se pro Preview nepoužívají a projektové
nastavení se nemění.

Při testu databáze s importovanými 26 zápasy byl nalezen pevný počet v
existujícím `040_public_matches.test.sql`. Test nyní odvozuje očekávaný počet
z veřejných fixture řádků a samostatně ověřuje vyloučení neveřejného zápasu.
Takto zůstává regresní kontrola platná pro prázdnou i importovanou lokální DB.

## CI kompatibilita a Preview

Následné exact-head CI odhalilo a stejná větev opravila zastaralé předpoklady:
T029 snapshot workflow očekával 12/14 migrací místo 14/16 po přidání dvou
MASTER 02 migrací; T028 mock vracel neautoritativní placeholder URL místo
dříve schválených URL Avej a Obce; T029 Preview test očekával 404 pro admin
route, zatímco bezpečný stav při nemožnosti ověřit Auth je 200 s hlášením
nedostupnosti a bez CRUD odkazů. Následující CI na SHA `cd7553e` odhalilo
nejednoznačný Playwright selektor `role=alert`, protože ho používá také prázdný
Next.js route announcer; selektor nyní cílí upozornění s očekávaným textem.
Testy ověřují schválená data a autentizační fallback. CI na SHA `a844913` pak
odhalilo zastaralý T035 synthetic seed bez povinného `snapshot_id`; fixture
nyní vytváří výslovně syntetickou importní dávku a snapshot a publikuje ho až po
vložení řádku tabulky. PR check rollup je živý a při každém pushi vyžaduje
kontrolu aktuálního headu.

Read-only Vercel kontrola potvrzuje, že Preview má pouze `SITE_URL` a Supabase
Preview check zůstává `SKIPPED`. Chráněná Vercel Preview proto dokládá veřejný
shell, route statusy, noindex a fallbacky; databázové CRUD/import/RLS zůstávají
doloženy izolovaným lokálním Supabase průtokem. Před merge musí vlastník
zkontrolovat PASS exact-head CI i chráněné Preview. PR zůstává Draft a merge
vyžaduje výslovné schválení vlastníka.

## Závěrečné odstranění blokátorů — 2. 12. 2026

Stav této evidence je **PARTIAL / čeká na exact-head CI a chráněné Preview**.
PR #73 zůstává Draft. Výsledky release kontrol se vždy vztahují pouze k přesnému
SHA aktuálního headu; aktuální stav je v [Draft PR #73](https://github.com/VTCREATIVEstudio/SPARTA-Sosnov-/pull/73).

### Soukromý README a historie

Neschválený neveřejný `deliverables/sources/prior_club_data_package_readme.md`
byl odstraněn z kandidáta. Originál je bezpečně uložen mimo Git; SHA-256 a
výsledek kontroly jsou v rozhodnutí vlastníka výše. Současný ani historický
blob neobsahoval secret, přihlašovací údaj, osobní kontakt ani mediální soubor.
Jména v interním historickém textu již existují v `main` před PR #73. Soubor
byl přidán jen v commitu `20f8a8d9fc7547e7494c922e2f2437f6b43144ca`; repo je
private. Blob zůstává v historii, ale současné zjištění neodůvodňuje její
přepis. Žádné force-push ani čištění Git objektů neproběhlo.

### Produkční baseline, replay a návrat

Read-only výpis migrací živého Supabase projektu `Web_SPARTA_Sosnova`
(`2026-12-02`) potvrdil 12 položek: první
`20260831160000_foundation_and_identity`, poslední
`20261009210000_f4_restrict_anon_public_columns`. Baseline `origin/main`
(`83fcf48f32674a1d1666bf84c328164cd132515e`) obsahuje přesně 14 migrací až po
`20261201042152_t035_public_matches_resource_bounds`; kandidát obsahuje přesně
16, doplněné o `20261202041307_master02_confirmed_leadership` a
`20261202123000_master02_historical_standing_snapshots`.

Read-only souhrn živé DB souhlasí s obnoveným archivním baseline: 68 tabulek,
57 s RLS, 147 policy, 1 Auth user / 1 session, 2 Storage buckets / 0 objektů,
3 partneři, 36 členství soupisky, 0 zápasů a 25 členství DB rolí. Replay vyšel
ze zdrojově ověřeného archivu `database-full.dump`
(`D7B0DC3D26E1FAAB45B7CF80AD167272E55365EAC3246BB676FC44DF4D309612`) a
existujícího ověřeného 12-migračního restore; tento turn jeho izolovanou kopii
neměnil. Po bezpečném doplnění recovery ACL a rolí bez hesel proběhly všechny
čtyři migrační identity 13–16 na samostatném scratchi bez sítě a host portů.
Výsledkem bylo 71 tabulek, 60 s RLS, 155 policy; Auth/Storage i počty
partnerů, soupisek a zápasů zůstaly zachované. Per-table řádkové fingerprinty
zachycují jen schválené změny vedení, nové nullable vazby a prázdné nové
archivní tabulky. Jde o migraci izolované kopie skutečného produkčního archivu,
ne o zápis do živé DB ani o čerstvý restore přímo v tomto turnu.
SHA-256 manifestu řádkových fingerprintů: baseline 12 `72C0C45CC6AC139CA3320850755E176642FA52D845E7CBDEC8E605353D4B58F6`, po migraci 16 `2088BA52B110BEF9946BB4D92C19383F903041769B5FBCA4C7B63A56F8C12027`.
Catalog snapshot hashes: baseline 12 `433D450BFEADAA51623B80110C29675E3E3D3D976551680059E1F2202055060F`, kandidát 16 `68D74D264EF4D3B8DBF19C47A1E3C442ECD7CF2007A7A6EBCC5F1CB4DBF9A2AB`.

Záměrně vyvolaná chyba na konci migrace 16 v oddělené kopii po migraci 15
skončila neúspěchem transakce bez částečných objektů či zápisů: zůstalo 15
migračních záznamů, Auth/Storage i tabulkový fingerprint se nezměnily. To
ověřuje transakční návrat migrace. API login ani Storage byte round-trip nad
archivem s nulou objektů nejsou doloženy; tyto části náleží syntetickému CI.
Oprava migrační helper funkci ponechává v `public` s prázdným `search_path`,
bez `SECURITY DEFINER` a bez klientských `EXECUTE` grantů, aby seděla na
obnovenou roli/ACL baseline.

### Trvalé CI triggery

Recovery workflow nyní automaticky spouští izolovaný syntetický Auth/Storage a
PostgreSQL/Auth/Storage recovery při otevření, synchronizaci nebo znovuotevření
interního PR se změnou migrací, DB testů, seedu nebo recovery kódu. Opakování
není omezeno čísly PR ani `run_attempt`. Volitelný plný běh zůstává omezen na
vlastníkem přidaný label s popisem přesně odpovídajícím SHA headu. Workflow má
jen `contents: read`, checkout bez persistence credentials a běží jen pro
stejný repozitář a interní PR do `main`.
První exact-head běh na SHA `3436a60c990629234cca4820ae9b818e7aa65a38`
odhalil, že helper `assertFullRecoveryApproval` ještě obsahoval starý allowlist
PR #64/#72 a kontrolu prvního pokusu
([běh 46860840544](https://github.com/VTCREATIVEstudio/SPARTA-Sosnov-/actions/runs/46860840544)).
Tento zbylý guard byl odstraněn: automatické interní akce nyní ověřují repozitář,
base `main` a shodu checked-out SHA; ruční label zůstává owner-only a musí
odpovídat témuž SHA. Unit regresní sada recovery po opravě prošla 37/37.

T035 performance kontrola už není vázána na PR #72. Detekuje konkrétní
migrační zdroje, benchmark fixture, T035 skripty, match kontrakt testy,
Supabase config/seed, klienta a veřejné routy. Změna samotného CI workflow
kontrolu také spustí. CI workflow v scratch DB opakuje 12→14→16, ukládá tři
catalog snapshoty s migračními počty a obnoví dočasně přesunuté soubory i při
selhání.

Repo kontroly na worktree po opravě: `format:check`, lint, typecheck, unit
suite (434 PASS / 6 SKIP), secret scan a build s CI hodnotou `SITE_URL` jsou
PASS. Nový pgTAP kontrakt migračního replaye dal 38/38 PASS; dočasný harness
grant potřebný pro pgTAP byl uvnitř test transakce vrácen `ROLLBACK`. První
lokální build bez `SITE_URL` selhal na požadované validaci prostředí; opakovaný
build se stejnou veřejnou URL jako CI prošel. T035 benchmark v síťově
odříznutém dočasném kontejneru dal PASS a shodnou odpověď pro 10k/100k/300k
syntetických řádků; při 300k řádcích klesl souběžný hluboký požadavek ze
8.98 s na 0.77 s a spill do temporary files z přibližně 98.5 MB na 9.2 MB.
Přímý PostgREST smoke se lokálně nespustil, aby nepoužil jiný aktivní projekt;
je součástí přesného GitHub CI běhu po pushi. Změny UI nebyly provedeny.

Předprodukční požadavek: GitHub branch rule a ruleset pro `main` jsou dle
stávajících read-only UI/API důkazů **Not enforced** a required checks nejsou
efektivně vynucené. Nastavení nebylo změněno. Před nasazením musí vlastník
rozhodnout o vynucení branch protection/required `CI / verify`; do té doby
zůstává organizační ruční gate přes zelené exact-head CI a výslovné schválení.

### Recovery oprava pro MASTER 02 — 2. 12. 2026

První exact-head recovery běh na opravné větvi odhalil, že syntetický harness
stále považoval migrace T031/T035 (13–14) za kandidáta, přestože jsou součástí
aktuálního `main`. Nyní obnovuje baseline `main` se 14 migracemi a na obnoveném
izolovaném stacku aplikuje pouze migrace MASTER 02 (15–16). Samostatný CI replay
nad čistou DB zůstává 12→14→16; dřívější replay izolované kopie ověřeného
produkčního archivu zůstává doložen výše a nebyl opakován ani změněn.

Recovery fixture `supabase/fixtures/t031_master02_recovery_pre_migration.sql`
obsahuje pouze syntetický starší model tabulky; migrace pak ověřuje jeho
zachování, automaticky přiřazený snapshot a `legacy_unknown` provenienci bez
checksumu, času zachycení či časové zóny. Samostatně se kontroluje schválené
vedení. Fingerprint porovnává stabilní původní sloupce a ignoruje jen nové
provenienční vazby, migračně změněný `updated_at` a výslovně vložené řádky
vedení. Po migraci prošlo zachování dat, role, RLS, Auth/Storage login a byte
round-trip; izolovaný návrat obnovil původní schéma, granty, data a RLS.
Výsledek plného lokálního recovery scénáře: **PASS**, cleanup ověřil odstranění
všech jeho kontejnerů, sítí a pracovního adresáře. Jde o syntetickou reprodukci,
ne o nový recovery pokus ze skutečné zálohy.

Reprodukce zároveň zachytila, že `pg_restore` může na cíli přidat zděděné
`service_role` granty, které ve zdrojovém snapshotu chybí. Izolovaný postup nyní
před vytvořením objektů potlačí zděděná default ACL pro aplikační role a
`PUBLIC`, po obnově vrátí zachycené hodnoty a ověří jejich sémantickou shodu.
Regresní test recovery helperu: **37/37 PASS**.

Po těchto opravách: `npm test` **434 PASS / 6 SKIP**, lint, typecheck,
`format:check`, secret scan a build s CI `SITE_URL` **PASS**. `next-env.d.ts`
generovaný lokálním buildem byl vrácen do původního stavu. Změněné soubory
zahrnují pouze recovery CI trigger, recovery/ACL helper, jeho regresní test a
syntetický pre-migration fixture; databázové migrace ani aplikace se tímto
follow-upem neměnily. Přesné GitHub CI a chráněné Preview se musí znovu potvrdit
na novém finálním SHA PR #73; do té doby zůstává stav **PARTIAL** a PR **Draft**.

### T035 image pull CI blocker — 2. 12. 2026

Exact-head CI run
[`46873907960`](https://github.com/VTCREATIVEstudio/SPARTA-Sosnov-/actions/runs/46873907960)
na `1333a18f847e97a109461d416712466076d99052` skončil chybou ještě před
měřením: veřejný ECR vrátil `toomanyrequests` při stažení
`supabase/postgres:17.6.1.166`. Následující kroky jobu včetně DB/RLS, buildů a
E2E byly přeskočeny kvůli selhání předchozího kroku; tento běh proto nepovažuji
za úplné ověření.

Benchmark nyní používá neměnný GHCR manifest
`ghcr.io/supabase/postgres@sha256:b3bfedb107413abb3b8cb0d0874b0414a1dceb3d55bc0c778de6ad22d1f7dc86`.
Read-only porovnání manifestů potvrdilo shodný digest s ECR tagem
`public.ecr.aws/supabase/postgres:17.6.1.166`; verze image ani její obsah se
nemění. Není přidán token ani oprávnění. Lokální úplný T035 benchmark poté prošel
na 10k/100k/300k syntetických řádcích, ověřil shodu odpovědí a změřil čtyřnásobný
souběžný hluboký požadavek; izolovaný Postgres zůstává bez sítě a publikovaných
portů, omezený na 2 CPU / 2 GiB tmpfs.

Pokus o lokální pgTAP proti dříve existujícímu izolovanému stacku
`master02-isolated` nepovažuji za fresh replay: katalog uvádí 16 migrací, ale
trigger v běžícím DB odkazuje na `private.guard_published_standing_entry_mutation`,
zatímco aktuální migrace kandidáta vytváří `public.guard_published_standing_entry_mutation`.
Prvních devět pgTAP souborů prošlo; desátý skončil na této katalogové odchylce.
Stack nebyl resetován ani jinak měněn. Čisté DB/RLS ověření proto musí dodat
nový CI běh na headu této opravy.

Oprava `1333a18` ještě čeká na nový exact-head GitHub CI běh a odpovídající
chráněné Preview. PR zůstává Draft; starý neúspěšný CI SHA se nepovažuje za
finální release důkaz.
