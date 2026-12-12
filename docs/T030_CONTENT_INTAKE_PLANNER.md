# T030 — offline validace a plán kontrolovaného importu

**Fáze:** F4, příprava skutečného obsahu před veřejným MVP.

**Stav:** DONE včetně T030-REWORK přes PR #36; merge a post-merge CI jsou doloženy níže.

**Návaznost:** schválený postup `T029_PUBLIC_CONTENT_INTAKE.md`.

## Cíl a rozsah

Předat technickému správci opakovatelnou kontrolu podkladů a změn ještě před
zápisem. Nástroj je čistě offline: čte dva JSON soubory a vytvoří nový report.
Nepotřebuje přihlašovací údaje. Nemá Supabase klienta, síťové volání, SQL,
upload ani režim `apply`. Nemění veřejný web, DB, granty, RLS ani Storage.
Nevznikla nová závislost.

Pokryté projekce existujícího modelu: `matches`, `articles`, `media_assets`,
`galleries`, `gallery_media`. Obsah se nevkládá do komponent. Články používají
existující `parseClubBody`, nikoli další formát editoru. Databáze nadále
spravuje historické snapshoty jmen a interní časové sloupce.

Tohle je první část importního postupu. Samotný import, příprava fotografií,
živý export snímku, rendering preview, produkční schválení a postflight
**nejsou tímto ticketem dokončeny**. T029 zůstává BLOCKED.

## Spuštění

Použít Node 24 jako v CI; podporované verze jsou Node 22.18+ v řadě 22 nebo 24+
(nativní spouštění TypeScriptu). `allowImportingTsExtensions` je zapnuté pro
existující konfiguraci `noEmit`, aby CLI mohlo používat stejné TS kontrakty.
Nastavení runtime aplikace se nemění.

Správce připraví vstupy v neveřejné složce **mimo repozitář**. Cesty nesmí
ukazovat do repozitáře ani přes symlink/junction. Každý vstup má limit 10 MiB.

```powershell
npm run content:plan -- --batch "[local path withheld: batch.json]" --snapshot "[local path withheld: snapshot.json]" --report "[local path withheld: review-01.json]"
```

Adresář reportu musí existovat, soubor ještě nesmí existovat. Příkaz starý
report ani vstupní soubor nepřepíše. `--help` vypíše použití. Neznámé volby,
včetně `--apply` a přístupových tokenů, jsou odmítnuty.

| Exit | Význam |
|---|---|
| 0 | Vznikl `OFFLINE_PLAN` bez validačních chyb; všechny další brány zůstávají otevřené. |
| 1 | Vznikl report `BLOCKED` s chybami vstupu, vazeb nebo pravidel. |
| 2 | Chyba argumentů, čtení, JSON, velikosti, umístění nebo vytvoření reportu. |

Konzole vypisuje jen stav a počty. Report obsahuje ID, názvy změněných polí,
hash předchozího a nového řádku, chyby a požadavky na review. Neobsahuje texty
článků, názvy původních fotografií, zdrojové URL ani dokumenty schválení.
I report patří do soukromé složky; nesmí být přiložen k veřejnému CI artefaktu.
Na Windows správce ověří přístupová práva adresáře; Unix `0600` nenahrazuje ACL.

## Vstupní kontrakt

Přesné typy a povolená pole definuje `scripts/content-intake/schema.ts`.
Všechna pole jsou explicitní, chybějící volitelná hodnota se zapisuje jako
`null`; neznámá pole jsou odmítnuta. Neimportují se systémová časová razítka,
historické názvy zápasů, role ani přihlašovací údaje. Limit dávky je 1–500
řádků dohromady, včetně položek galerií.

### Dávka

| Pole | Obsah |
|---|---|
| `schema_version` | `1` |
| `batch_id` | Stabilní slug dávky. |
| `target` | Slug identifikující konkrétní neprodukční prostředí; musí souhlasit se snímkem. |
| `prepared_at` | ISO čas s časovým pásmem, po ověření a schválení zdrojů. |
| `records` | Pět povinných polí: `matches`, `articles`, `media_assets`, `galleries`, `gallery_media`; nepoužitá jsou `[]`. |
| `evidence` | Pole `matches`, `articles`, `galleries`, `media_assets` se schváleními pro každý odpovídající řádek dávky. |

Řádky používají existující názvy DB polí a FK UUID. Správce nejprve namapuje
podklady na cílovou sezónu, týmovou sezónu, edici, soupeře, místo, kategorii a
profily. Nové obsahové UUID vytvoří jednou a zachová je při opakování dávky.
Nelze přenést FK z jiného prostředí bez nového mapování a reportu. Nástroj
nevytváří soupeře nebo sportovní entity z odhadnutých názvů.

Pro každý řádek kromě `gallery_media` evidence obsahuje `id`, `approval_ref`
(slug odkazu do neveřejné evidence schválení) a `approved_at`. Nezadávají se
zde jména osob nebo celé právní dokumenty. Změny položek galerie vyžadují
zahrnout i příslušnou galerii a její schválení.

- Zápas navíc: `source_url` na HTTPS `fotbal.cz` nebo `www.fotbal.cz` pod
  `/souteze/`, `verified_at`; samotný řádek musí mít oficiální `external_id`.
  Platná URL nedokazuje správnost výsledku. Konkrétní utkání i publikační
  oprávnění nadále kontroluje člověk; žádné stránky se nestahují.
- Médium navíc: `sha256` souboru, `rights_ref`, `restrictions_reviewed: true`,
  `original_media_id` a `metadata_stripped`. Privátní originál má
  `original_media_id: null`. Veřejná varianta odkazuje na aktivní privátní
  originál a sdílí s ním první adresářový segment cesty. Veřejný obrázek má
  nenulové rozměry a neprázdný alt. SVG je v tomto fotografickém příjmu
  odmítnuto; existující SVG v baseline tím není překódováno.
- Fotografie používají cestu jako `<asset-prefix>/public.webp` nebo
  `<asset-prefix>/original.jpg`. Podporovány jsou bezpečné ASCII segmenty,
  JPEG/PNG/WebP/AVIF a limit stávajícího modelu 25 MiB na objekt. Skutečný
  MIME, dekódování, rozměry, velikost, SHA, metadata a oprávnění k použití
  teprve musí ověřit následná práce se soubory.

### Snímek

| Pole | Obsah |
|---|---|
| `schema_version`, `target` | Verze `2` a stejný cíl jako dávka. Dávka nadále používá verzi `1`; starý snímek verze `1` je odmítnut. |
| `environment` | Pouze `local` nebo `preview`; `production` je odmítnuto. |
| `captured_at` | Čas získání, nejvýše 24 hodin před kontrolou; provozní limit tohoto nástroje. |
| `export_ref` | Identifikátor soukromé evidence exportu. |
| `scope` | `complete-admin-export`. Toto pole je prohlášení správce, nástroj jej nemůže ověřit. |
| `records` | Úplné stejné projekce pěti tabulek, včetně draftů a neveřejných řádků, bez evidence z dávky. |
| `catalogue` | `profiles`, `teams`, `seasons`, `team_seasons`, `competition_editions`, `competition_team_entries`, `opponents`, `venues`, `article_categories`. |

`competition_team_entries` obsahuje `id`, `competition_edition_id` a
`team_season_id`. Vyžaduje platné reference, společnou sezónu týmu a edice a
unikátní dvojici edice–týmová sezóna. Každý zápas musí mít tuto přesnou účast;
samotná shoda sezóny nestačí. Katalog se doplní novým úplným exportem.

Snímek musí zahrnout všechny řádky kvůli unikátním omezením a vazbám. Nesmí
se připravit z veřejného DTO, anon dotazu, první stránky API ani jen z dávky.
Profil obsahuje pouze ID; další katalogové projekce jsou v kontraktu. Před
použitím správce doloží zdroj, oprávnění, stránkování a počty exportu. Offline
nástroj nemůže zjistit chybějící řádek, který mu nikdo nepředal. Automatický
exporter do tohoto formátu je navazující úkol, nikoli dodaná funkce.

## Pravidla porovnání a akceptace T030

- UUID se normalizují na malá písmena, časové instanty na UTC. Tělo článku je
  v každém publikačním stavu objekt nebo pole; publikované tělo navíc ověřuje
  veřejný kontrakt. Texty i klíče a hodnoty JSON těla odmítají NUL znaky.
  Sémanticky stejný řádek se plánuje jako `unchanged`.
- Detekují se duplicity UUID, slugu, edice + externího ID zápasu, zápasového
  reportu, bucketu + objektové cesty, média a pořadí v galerii. Žádné tiché
  rozhodnutí, který konfliktní záznam vyhraje.
- Kontrolují se FK, účast týmu v edici, společná sezóna týmu a edice, termín
  v sezóně v pásmu Europe/Prague (ISO datum sestavené z částí bez závislosti
  na pořadí formátování locale), skóre podle stavu a úplný pár poločasových výsledků.
- Terminální zápas nemění historické vazby včetně sportoviště ani domácí/hostující stranu a
  nevrací se do plánovaného stavu. Oprava termínu nebo výsledku je uvedena v
  `reviews` a vyžaduje kontrolu oficiálního zdroje.
- Změna veřejného slugu nebo existující oficiální identity je zablokovaná pro
  samostatný postup včetně přesměrování. Existující médium nemění cestu,
  bucket, původní název ani parametry souboru; náhrada má mít nové ID a cestu.
- Publikovaný článek potřebuje čitelné tělo, datum a aktivní kategorii;
  publikovaná galerie alespoň fotografii. Cover galerie patří mezi její
  položky. Veřejné reference nepoužívají `club-originals`.
- Report plánuje pouze `create`, `update`, `unchanged`; odstranění řádku z
  dávky nemaže existující obsah. Hromadné výměny pořadí budou vyžadovat
  transakční provedení v navazujícím executor kroku.
- `batch_sha256` a `snapshot_sha256` vážou celý **kanonický JSON obsah** obou
  vstupů, včetně evidence; nejde o hash formátování souboru. Hash řádku váže
  normalizovanou projekci. Změna podkladů vyžaduje nový report a nové review.

`OFFLINE_PLAN` znamená pouze průchod těmito offline kontrolami. `can_apply`
je vždy `false`. Report není auditní záznam produkčního zápisu ani doklad
správnosti práv, souborů, zdroje, snapshotu nebo aktuálních oprávnění.

## Kontroly a další práce

Historické lokální kontroly původního T030 před merge PR #34 (10. 10. 2026): TypeScript, lint, secret scan a produkční build PASS;
cílené Vitest testy PASS (55), úplná sada 260 PASS / 6 SKIPPED (DB integrační
testy bez lokálního prostředí). Formátování všech změněných zdrojů PASS.
Celorepozitářový `format:check` FAIL na 139 nezměněných souborech včetně
lokálního `supabase/.temp` souboru; existující checkout používá CRLF, index LF.
Tento ticket neprovádí plošné přeformátování. CI na Linuxu je samostatná brána.
CLI scénáře zahrnují oba návratové stavy, ochranu reportu/vstupů, chybné JSON,
limit souboru, cesty v repozitáři včetně junction, odmítnuté `apply`/tokeny a
nevypsání privátního obsahu.

### Merge a CI evidence — 10. 10. 2026

- Finální PR HEAD: `b1b020bf123f5f417dd17df0a64f8b3d4eb6b331`.
- [PR CI 38020984470](https://github.com/VTCREATIVEstudio/SPARTA-Sosnov-/actions/runs/38020984470):
  **SUCCESS** na tomto HEAD.
- [PR #34](https://github.com/VTCREATIVEstudio/SPARTA-Sosnov-/pull/34):
  squash merge po výslovném schválení vlastníka v 05:15:27 UTC.
- Merge SHA: `678c5c825f544ff4ecde43d458c9128e9e94c6cc`.
- [Post-merge CI 38026892031](https://github.com/VTCREATIVEstudio/SPARTA-Sosnov-/actions/runs/38026892031):
  **SUCCESS** na přesném merge SHA, dokončeno v 05:24:03 UTC.

Oba CI běhy zahrnují formát, lint, typecheck, unit/component testy,
dependency/secret kontroly, oba produkční buildy, DB/RLS, Storage/PostgREST
a všechny veřejné E2E sady. Produkční import ani UI akceptace se skutečným
obsahem tím nebyly provedené.

### Historické dodatečné review PR #34 a dokončený REWORK

V 05:21:36 UTC dorazilo do PR #34 šest připomínek (dvě P1 a čtyři P2):
chybějící kontrola účasti týmu v soutěži, změna sportoviště historického zápasu,
nesoulad deklarovaného Node runtime, skalární tělo nepublikovaného článku,
NUL v databázovém textu a závislost porovnání data na pořadí `en-CA` výstupu.
Tehdy potvrzené připomínky vedly ke stavu REWORK; zelené CI původního merge
tyto scénáře nepokrývalo. Opravy a rozšířené regresní testy následně vstoupily
do `main` přes [PR #36](https://github.com/VTCREATIVEstudio/SPARTA-Sosnov-/pull/36):

- Merge SHA: `ae263d958aef36aa7878253adb9b9d833fff65ff`.
- [Post-merge CI 38048737262](https://github.com/VTCREATIVEstudio/SPARTA-Sosnov-/actions/runs/38048737262):
  **SUCCESS** na přesném merge SHA.
- Aktuální stav T030-REWORK je **DONE**, bez produkčního importu.

T031-01 offline exportní kontrakty jsou také **DONE** přes PR #39, merge
`f8bcd3d0c761ff28772f67a37c1959785f5c972c`, post-merge CI `38115531619`
**SUCCESS**. Rozsah je v `T031_01_EXPORT_CONTRACTS.md`. Živý exporter T031-02
je **NOT STARTED** a vyžaduje samostatné zadání; F5 Admin/CMS zůstává odloženo.

### Navazující práce

Navazující kroky před skutečným veřejným vydáním:

1. Vyřešit zbývající produkční provozní brány T029. Vlastník potvrdil vypnutí
   automatického nasazování migrací; stav se znovu ověří před příštím migračním
   merge. CLI při postflightu 10. 10. 2026 vracelo 403; aktuální přístup
   nebyl znovu ověřen. Rozsah důkazů a samostatné
   schvalovací brány popisuje `T029_F4_01_DEPLOYMENT_RUNBOOK.md`.
2. Dodat klubem schválené neprázdné podklady a evidenci zdrojů/práv. Připravit
   autorizovaný úplný snímek neprodukčního prostředí a mapování FK.
3. Implementovat ověření skutečných fotografických souborů, odstranění
   metadat a oddělený bezpečný upload originálů a veřejných variant.
4. Implementovat executor s kontrolou aktuálního cíle, historie migrací,
   oprávnění, očekávané předchozí verze dat, transakčními zápisy, auditním
   záznamem a bezpečnou obnovou při chybě. RLS se kvůli importu neoslabuje.
5. Provést import v izolovaném preview a zkontrolovat reálné veřejné stránky,
   metadata, přístupnost, mobil a média. Klub schválí konkrétní dávku i preview.
6. Teprve po samostatném produkčním approval provést nový preflight, zálohu,
   kontrolovaný import, cílené obnovení veřejných dat a postflight. Změna
   obsahu oproti reportu znamená zastavení. Poté znovu audit T029 a release.

CMS, vazba článek–galerie, lightbox a zbytek F3/F5–F9 pokračují ve schválené
druhé etapě. Dokončení tohoto ticketu nemění akceptaci kompletního webu.
