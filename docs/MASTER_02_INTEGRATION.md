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
