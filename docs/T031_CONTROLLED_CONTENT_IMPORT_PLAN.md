# T031 — plán kontrolovaného importu klubového obsahu

**Stav plánu:** návrh kontrolovaného importu. [T031-01](T031_01_EXPORT_CONTRACTS.md)
a [T031-02](T031_02_READ_ONLY_EXPORTER.md) jsou dokončené v rozsahu offline
kontraktů a read-only exportéru. Zápisový executor a upload zůstávají plánovanými
kroky. Původní baseline návrhu byla `ae263d9` (T030-REWORK, PR #36, 10. 10. 2026).

Pro T031-03 platí [evidence rozhodnutí a zdrojů sezony 2026/2027](T031_OWNER_DECISIONS_2026-2027.md).
Obsahuje již sdělená rozhodnutí vlastníka a otevřené technické důkazy pro
přijetí konkrétní dávky.
Offline rozsah kroku 1C, samostatný kontrakt tabulky v1 a jeho blokace vede
[ticket T031-03](T031_03_SEASON_CONTRACT.md). Kandidátní zdrojové řádky
zůstávají v soukromém registru mimo repozitář.

**Účel:** jednorázové naplnění veřejného MVP schválenými podklady před spuštěním.
T029 zůstává **BLOCKED**. Schválení tohoto dokumentu ani zelené CI neopravňuje
k připojení do DB, uploadu, produkčnímu importu, deploymentu nebo merge.

## 1. Rozsah a autoritativní kontrakty

Zdroje: [AGENTS.md](../AGENTS.md), [architektura](../TECHNICAL_ARCHITECTURE.md),
[příjem T029](T029_PUBLIC_CONTENT_INTAKE.md),
[planner T030](T030_CONTENT_INTAKE_PLANNER.md),
[schema.ts](../scripts/content-intake/schema.ts),
[plan.ts](../scripts/content-intake/plan.ts) a
[CLI](../scripts/content-intake.mjs). Relevantní DB kontrakty jsou migrace
`20260831160000`, `20260831161000`, `20260831162000`, `20260831163000`,
`20260906190035` a následné migrace veřejných DTO, zápasů a grantů.
Při realizaci se ověří jejich přesné aktuální verze; tento dokument nedokládá
aktuální stav vzdálené DB. Provozní brány T029 se převezmou z aktuální evidence,
nikoli ze starého textu `CURRENT_STATE.md` nebo z dřívější paměti.

T030 zachovat jako čistou offline funkci, bez přihlašování a bez `apply`:

| Kontrakt | Závazná hranice |
| --- | --- |
| Dávka v1 | `matches`, `articles`, `media_assets`, `galleries`, `gallery_media`; 1–500 řádků celkem, stabilní UUID a explicitní null |
| Snapshot v2 | `local` nebo `preview`, `complete-admin-export`, všechny řádky pěti projekcí a devět katalogů; stáří nejvýše 24 hodin |
| Katalogy | `profiles` pouze ID; `teams`, `seasons`, `team_seasons`, `competition_editions`, `competition_team_entries`, `opponents`, `venues`, `article_categories` podle přesné allowlist projekce |
| Report v1 | `OFFLINE_PLAN`, vždy `can_apply: false`; `create`, `update`, `unchanged`, hash vstupů a řádků, `reviews`, otevřené gates |
| Soukromé soubory | mimo repo, reálné cesty bez průniku přes junction/symlink, limit každého JSON vstupu 10 MiB; žádné veřejné CI artefakty |

`scope` je dnes pouze tvrzení správce. T031 má dodat prokazatelnou úplnost,
nikoli změnit hodnotu na další neověřené tvrzení. Pole katalogů mají limit
10 000 řádků; překročení limitu je BLOCKED, nikdy ořezání exportu.

**Výslovně nepokryto dávkou v1:** vytváření katalogových entit, klubové stránky
`club_pages`, kontakty a `site_settings`, týmy/soupisky, `standing_entries`,
partneři a statistiky. Jejich podklady lze převzít a zkontrolovat, ale nelze je
propašovat do v1 nebo zapisovat ad hoc SQL. Chybějící data jsou blocker dotčené
sekce. Vlastník musí schválit samostatný malý ticket na jejich importní kontrakt
nebo konkrétní pravdivý empty state. Tabulka není odvozena ze zápasů; oficiální
pořadí a body patří do `standing_entries`, `goal_difference` generuje DB.

Architektura zmiňuje budoucí `articles.gallery_id`; schválený MVP postup T029
a aktuální DB tuto vazbu nemají. T031 ji nezavádí. Vazby galerie/článku na tým
a zápas používají pouze existující FK. Nový nevyřešený rozpor zdrojů znamená STOP
dotčeného úkolu a rozhodnutí vlastníka.

Mimo rozsah: F5/CMS návrh a roadmapa, admin UI, upload UI, scraping, sportovní
API, nový datový model, PR #33, automatické migrace, release/deployment.
Tento ticket mění pouze tento dokument; navazující implementace vyžadují zadání.

## 2. Technická architektura a artefakty

Postup běží jako operátorský nástroj na důvěryhodném stroji. Nevzniká veřejný
endpoint, nový backend ani nový CMS. Existující TypeScript/Zod a planner se
znovu použijí; případný SQL driver či obrazový procesor se nejprve porovná
s dostupnými závislostmi a samostatně zdůvodní. Žádná závislost není tímto
návrhem přidaná ani schválená.

```text
Ruční klubový příjem → soukromá evidence a stabilní mapování cílových ID
Read-only export → snapshot v2 + oddělený protokol úplnosti
Offline ověření fotografií → neměnné originály + vyčištěné varianty + manifest
Dávka v1 + snapshot v2 → nezměněný T030 OFFLINE_PLAN
Review zdrojů/práv + online dry-run → schválení přesných hashů a cíle
Neprodukční upload + transakční DB executor → audit + postflight
Preview QA + nácvik recovery → owner GO/NO-GO
Samostatně schválený produkční postup → mimo neprodukční executor T031
```

Soukromý balíček obsahuje dávku, snapshot, exportní protokol, T030 report,
manifest souborů, vyřešení všech `reviews`, doklad schválení, plán operací,
provozní journal a výsledky QA. Dokumenty práv jsou oddělené a odkazované slugy
`approval_ref`/`rights_ref`; jejich obsah se nevkládá do reportu ani DB auditu.

Nový protokol exportu a obálka provedení jsou **samostatné verzované artefakty**,
nikoli další pole přidaná do strict snapshotu nebo dávky. Obálka navržené v1
váže `run_id`, `batch_id`, cílový projekt, schválený Git SHA, verzi nástroje,
kanonické SHA-256 dávky/snapshotu/reportu/manifestu, migrační fingerprint,
schválení a očekávané počty. Hash není podpis ani důkaz souhlasu: schválení
musí být dohledatelné od oprávněné osoby, chráněné před editací a časově platné.
Změna obsahu, mapování, souborů nebo cíle ruší schválení.

## 3. A — bezpečný úplný export snapshotu v2

### Identita cíle, oprávnění a konzistentní čtení

1. Z neveřejného registru cílů vybrat explicitně povolený `local`/`preview`
   projekt. Slug `target` nestačí: porovnat očekávaný projekt ref, DB host,
   databázi a Storage URL; zakázat produkční ref i host. Žádné fallback env.
   Local host/port musí patřit schválenému izolovanému stacku.
2. TLS a ověření certifikátu pro vzdálené připojení; DSN z operátorského
   secret store/procesního prostředí, nikdy argument příkazu, report nebo log.
   Ověřit aktuální DB identitu/roli, migrační historii a allowlist schématu.
3. Exportovat přímým SQL v jediné `REPEATABLE READ READ ONLY` transakci přes
   dedikované připojení. Úplnost přes RLS vyžaduje schválenou roli schopnou
   číst i drafty a originály. Preferovat omezený read-only účet; nesmí se
   automaticky přepnout na běžný superuser při chybě oprávnění.
4. Preflight doloží, že použitá role není filtrována RLS na žádné z 14 tabulek.
   Pouhé `SELECT` oprávnění nestačí. Při kontrolním `row_security=off` nesmí
   vzniknout chyba indikující filtrování; toto nastavení není vypnutí RLS
   tabulek. Nejasná úplnost nebo nemožnost role číst všechny řádky znamená STOP.
   Transakce i účet mají zákaz DML/DDL, timeout a omezené připojení.
5. Všechny počty a projekce získat ve stejné transakci, včetně celých katalogů,
   nejen referencí z dávky. Pořadí deterministické podle UUID, pro
   `gallery_media` podle dvojice `gallery_id`/`media_id`. Pokud driver stránkuje,
   používat keyset ve stejné transakci až do konce, nikoli první stránku API.
   Samostatné REST dotazy nezaručují společný snapshot a nejsou tímto návrhem
   schváleným způsobem exportu.

### Důkaz úplnosti a ochrana údajů

- Exportní protokol: `export_ref`, cíl, capture UTC, Git/schema fingerprint,
  identita role bez credentials, izolace, počty `COUNT(*)`/exportovaných řádků
  všech 14 tabulek, unikátních klíčů a hash každé projekce i snapshotu.
  Capture je čas transakčního snímku; nesmí se přepsat po dokončení exportu.
- Shoda počtů se kontroluje před uzavřením transakce. Žádný implicitní limit
  API, vynechání draftů, aktivního filtru nebo neúplného katalogu.
  `competition_team_entries`: všechny účasti, unikát edice–týmová sezóna,
  existence FK a společná sezóna; každý zápas má přesnou účast.
- Explicitní SELECT projekce ze `schema.ts`, nikdy `SELECT *`. Neexportovat
  `auth.users`, e-maily, role, JWT, cookies nebo systémová časová razítka.
  Profil má jen UUID. Snapshot stále obsahuje neveřejný redakční obsah,
  názvy originálů a interní reference: celý soubor je citlivý.
- Schema validace a T030 kontrola relací; špatný baseline není opraven odhadem.
  Neznámá pole, nadlimitní velikost/počet, chybějící relace nebo nereprezentovatelný
  baseline zastaví export. Žádné automatické rozdělení úplného snapshotu.
- Zápis do nového souboru mimo repo s ověřenými Windows ACL, dočasný soubor
  chránit stejně; publikovat artefakt až po dokončení a validaci. Při chybě
  nezanechat zdánlivě platný snapshot. Log jen kódy, počty a neosobní ID.
  Dobu uchování a osoby s přístupem potvrdí vlastník.

## 4. B — převod OFFLINE_PLAN na kontrolované operace

### Oddělené režimy a autorita

T030 report zůstane `can_apply: false`. Budoucí samostatný executor přijímá
celý schválený balíček, nikoli samotný seznam `changes` (ten neobsahuje hodnoty).
Znovu validuje vstupy a přepočítá planner i všechny hashe. Každé `reviews`
vyžaduje konkrétní rozhodnutí správce/klubu; prázdné `issues` není souhlas.
Původní schválený report se ověří jeho hashem a nepřepisuje. Nový výpočet
porovná vstupní hashe, operace, row hashe, issues a reviews; nové `checked_at`
není obsahový konflikt, ale nově vzniklá chyba stáří snapshotu konflikt je.
SQL tvoří pouze parametrizovaný allowlist tabulek/polí; žádné SQL z JSON,
arbitrární tabulky, systémové sloupce, role nebo explicitní historické snapshoty
názvů. DB triggery zůstávají autoritou historických názvů a timestamps.

Výchozí režim je offline validace. Online dry-run používá výhradně read-only
transakci, ověří živé předpoklady a konflikty, nevkládá ani audit či objekty.
Rollback zápisové transakce není bezpečný dry-run: sekvence a externí účinky
nemusí rollback respektovat. Skutečné constraints a triggery se ověřují až
syntetickým integračním testem v izolovaném local prostředí.

První executor povolí zápis jen do allowlist `local`/`preview`, produkci odmítne
i s parametrem `apply` nebo kopírovaným approval. Produkční režim bude samostatný
ticket, s vlastním cílovým balíčkem a explicitním souhlasem vlastníka.
V1/v2 kontrakty se pro produkci nepřeznačí: snapshot v2 odmítá `production`.
Budoucí produkční adaptér/nová verze kontraktu musí být předem schválena,
včetně nového mapování UUID; neprodukční snapshot se nevydává za produkční.

### Přístup k DB a audit

Pro jednu transakci nepoužívat sérii nezávislých Supabase REST mutací.
Návrh používá přímé SQL přes operátorské připojení. Existující `service_role`
má DML práva i práva na auditní sekvenci; běžný `authenticated` nemá INSERT
policy na `audit_log`. Pouhé přihlášení správce tedy dnešní kontrakt transakčního
auditu nevyřeší.

**Rozhodnutí před implementací zápisů:** vlastník schválí jednorázový privilegovaný
operátorský režim s explicitně nastavenou rolí a allowlistem, nebo samostatný
ticket pro omezený DB účet/auditní boundary. Preferovaný minimální rozsah tohoto
plánu je stávající operátorský režim bez nové veřejné RPC a bez změny grantů.
Nesmí předstírat, že jej omezuje RLS: privilegovaný režim RLS obchází, a proto
vyžaduje ověření identity operátora, schválení rozsahu, důvěryhodný stroj,
oddělené credentials, parametry a zákaz obecného SQL. Nedostatečná oprávnění
znamenají STOP, nikoli automatický grant nebo vypnutí triggerů/RLS.
Veřejnou bezpečnost se po importu ověřuje zvlášť pod `anon`/uživatelskými rolemi.

Každá skutečná DB změna má ve stejné transakci záznam `audit_log`: platný
`actor_profile_id` ověřeného operátora, resource UUID (u `gallery_media` galerie
a ID média v metadata), existující povolenou `action` (`create`/`update`, případně
`publish`), `run_id`, `batch_id`, projekt, hashe, změněná pole a Git SHA.
Nevymýšlet nové enum akce `import`/`rollback`. Audit je append-only;
`unchanged` nevytváří duplicitní mutační audit. Externí soukromý journal
zaznamená start, uploady, selhání a no-op; jeho zápis může selhat, a proto není
autoritou DB commitu. Autoritou jsou auditní záznamy a postflight DB čtení.

### Konflikty, idempotence a transakce

1. Před uploadem i před DB commit znovu ověřit projekt, historii migrací,
   credentials, schválení a aktuální data. Nový export/plán při změně baseline
   vyžaduje nové review; starý snapshot 24h není povolení ignorovat novější změnu.
2. `create` očekává absenci ID i všech přirozených unikátů; `update` očekává
   `before_sha256` normalizované projekce. `unchanged` musí odpovídat
   `after_sha256`. Zohlednit i nedotčené řádky, FK a unikátní klíče.
   Konflikt nikdy neřešit obecným upsert nebo posledním vítězným zápisem.
3. Po ověřených uploadech jedna DB transakce pro celou dávku, nikoli commit
   po řádcích. Pevné pořadí locků/tabulek, `SERIALIZABLE`, omezené timeouty;
   vhodné table/row locky zabrání změně závislých katalogů a kolizním insertům
   do commitu. Integrační test musí prokázat chování při souběžném externím
   writeru; advisory lock samotný takového writera neblokuje.
4. Pod locky znovu spočítat konflikty a očekávané hashe. Zápisy pořadím
   `media_assets` → `matches` → `articles`/`galleries` → `gallery_media`.
   Cover a publikaci nastavit v téže transakci po položkách; mezistavy nejsou
   pro čtenáře viditelné. Originál/varianta jsou propojené manifestem, nikoli
   vymyšleným novým DB sloupcem.
5. `unique(gallery_id, display_order)` není deferred. Pro výměnu pořadí uzamknout
   všechny položky dotčené galerie, přesunout měněné položky na volné dočasné
   nezáporné hodnoty nad maximem celé galerie, pak na finální pořadí. Ověřit
   rozsah int32; pokud není dost volných hodnot, BLOCKED. Nemazat nezahrnuté
   položky a neměnit constraint kvůli importu.
6. Ověřit finální projekce, FK, počty a audit před commit. Chyba kteréhokoli
   zápisu/auditu vrátí celou DB dávku. Serialization failure znamená nový
   preflight, ne slepý retry starého schválení; změna dat znamená nové review.

Idempotence: klíč běhu `(projekt, batch_id)` je svázán s hashem dávky v auditu
a journalu. Stejné ID s jiným hashem se odmítne. Opakování úspěšného běhu
ověří všechny `after_sha256`, soubory a audit, skončí NO-OP bez zápisů;
existující řádek se správnými hodnotami bez důkazu předchozího běhu není
automaticky vlastní import. Po neznámém výsledku commitu nejprve reconcile
audit/řádky/objekty. Duplicity současných běhů zastaví lock a kontrola auditu.
Audit záznamů, oprávnění k jeho čtení a zamykání musí být ověřeny před realizací.

### Recovery a provozní stavy

Stavy journalu: `VALIDATED` → `DRY_RUN_OK` → `APPROVED` → `UPLOADING` →
`FILES_VERIFIED` → `DB_COMMITTED` → `POSTFLIGHT_OK`; `BLOCKED`, `FAILED`,
`COMMIT_UNKNOWN`, `RECOVERY_REQUIRED` jsou konečné stop stavy do vyhodnocení.
Report uvádí kód chyby a fázi bez textů, DSN a tokenů.

| Selhání | Reakce |
| --- | --- |
| Neplatné vstupy/cíl/práva/stale baseline | Nula zápisů, nový podklad či approval; žádné přepnutí prostředí |
| Timeout uploadu | Nejprve zjistit existenci a ověřit bytes; nespoléhat na HTTP timeout jako důkaz absence |
| Upload dokončen, DB rollback | Evidovat orphan pouze z tohoto run; žádné veřejné reference; řízený cleanup po kontrole všech vazeb |
| Přerušení při DB commit | `COMMIT_UNKNOWN`; přečíst audit i after-hashe, nerozběhnout znovu zápisy naslepo |
| Commit PASS, postflight FAIL | Zastavit další dávky/publikaci, vyhodnotit opravu nebo schválenou kompenzaci |

Před apply soukromá záloha dotčených plných DB řádků, všech položek dotčených
galerií a Storage manifestu; nejde o snapshot v2, který nemá všechna systémová
pole. Ověřit obnovitelnost v local. Po commitu rollback není DB `ROLLBACK`:
kompenzační dávka má vlastní approval a kontrolu aktuálního after-hashe,
nesmí přepsat následné lidské změny ani smazat sdílené assety. Její rozsah
a případné mazání nejsou `create/update/unchanged` T030 a vyžadují samostatný
recovery postup. Audit se nemaže. Při incidentu práv se řeší i CDN cache;
stažení DB reference neodvolá již staženou fotografii.

## 5. C — příjem skutečného klubového obsahu

- **Zápasy:** člověk ověří konkrétní utkání na HTTPS `fotbal.cz` pod `/souteze/`,
  číslo utkání, soutěžní edici/ročník, týmovou účast, soupeře, obě strany,
  sportoviště, termín a stav/skóre. Zaznamená `source_url`, `external_id`,
  `verified_at`, rozhodnutí a `approved_at`; ověření nesmí následovat schválení.
  Europe/Prague a DST převést na konkrétní UTC instant. Sporný čas, místo
  nebo výsledek se nezadává odhadem, povinný neznámý údaj blokuje řádek/dávku.
  Před apply znovu ověřit termíny. Bez fetch scraperu, automatického přepisu
  výsledků nebo odvozené tabulky/statistik.
- **Články:** původní klubový text, schválení autora/redaktora, existující
  aktivní kategorie, ověřené volitelné FK, datum publikace, titulek, excerpt,
  SEO a tělo kompatibilní s `parseClubBody`. Žádné HTML z externí stránky ani
  generovaný náhradní příběh. Budoucí/draft obsah musí zůstat neveřejný.
- **Klubové informace:** převzít ověřenou historii, kontakty a názvy v neveřejné
  evidenci. Dávka v1 je neimportuje; před použitím schválit chybějící kontrakt
  dle §1. Veřejné osobní kontakty vyžadují konkrétní souhlas k použití.
- **Fotografie:** autor/zdroj, rozsah oprávnění, osoby a případná omezení,
  použití na webu a zveřejnění samotné varianty, alt/popisek; kontroluje člověk.
  `rights_ref` a `restrictions_reviewed: true` nejsou právní důkaz. Mládež,
  nejasná práva či embargo = STOP, bez domýšlení nebo AI náhrady.
- **Galerie:** schválený název/popisek, konkrétní pořadí, cover mezi položkami,
  případný tým/zápas podle existujících FK. Každá změna `gallery_media`
  zahrnuje i schválenou galerii; zveřejněná galerie má platné veřejné médium.

Mapovací registr mimo repo zachová zdrojový identifikátor → cílové UUID a slug.
UUID se vytvoří jednou; neprod/produkce mají oddělené mapování. Chybějící soupeř,
sezóna, účast nebo autor se nezakládají automaticky. Správce připraví minimální
pilotní dávku (ověřený zápas, článek a galerie s fotografií); zbytek se rozloží
do samostatně schválených dávek s úplným novým snapshotem po každém importu.

## 6. D — fotografie a Storage

### Offline validace a transformace

Originál zachovat beze změny v chráněném pracovním adresáři a následně
`club-originals`; veřejnou variantu nově dekódovat/enkódovat. MIME určit z bytes,
ověřit signaturu i úplné dekódování, soulad přípony, velikost, pixelové rozměry,
SHA-256 a shodu evidence. Fotopříjem povolí JPEG/PNG/WebP/AVIF, odmítne SVG,
polygloty, poškozené/truncated soubory a neočekávanou animaci/více snímků.
Samotná MIME hlavička není validace. Omezit paměť/CPU, dekódované pixely a timeout
kvůli decompression bomb; nepouštět soubory jako kód ani používat původní název
jako cílovou cestu. Prověřit reálné cesty a TOCTOU: uploadovat přesně bytes,
jejichž hash byl schválen, nikoli nově otevřenou neověřenou náhradu.

Navržený profil k owner review: nejvýše 25 MiB každý originál i varianta
(stávající tvrdý limit 26 214 400 bytes), nejvýše 40 MP dekódovaného obrázku,
veřejný WebP s delší stranou nejvýše 1920 px a cílem nejvýše 1 MiB.
Překročení cíle se řeší novým schváleným encode profilem, ne tichým zhoršením
nebo skrytým uploadem většího souboru. Profil je návrh, nikoli dnešní DB pravidlo.
Použít orientaci EXIF před odstraněním, převod do sRGB; odstranit GPS, EXIF,
IPTC, komentáře a ostatní nepotřebná metadata varianty. Zkontrolovat metadata
i po enkódování. Veřejný alt musí odpovídat konkrétní fotografii.

Manifest váže originál/variantu, jejich media UUID, SHA-256, MIME, bytes,
rozměry, encoder/verzi/profil, výsledek metadata kontroly a `rights_ref`.
`original_media_id` je evidence dávky, ne sloupec `media_assets`; oba soubory
mají společný první segment bezpečné cesty, např. `<asset-uuid>/original.jpg`
a `<asset-uuid>/public.webp`. Veřejný `original_filename`, pokud je uveden,
volit neutrálně bez osobních údajů. Skutečný původní název zůstává privátní.

### Upload a nespojitá transakce DB/Storage

`club-public` je podle migrace `20260906190035` public bucket. URL souboru je
čitelná po uploadu bez ohledu na draft článku nebo `media_assets.status`;
publikační RLS není ochranou samotných bytes. Vlastník musí schválit zveřejnění
každé veřejné varianty **před uploadem**, také v preview. Citlivé nebo embargo
fotografie se do něj nikdy nestagují. Ochrana preview webu nechrání public bucket.
Viz [Supabase bucket access model](https://supabase.com/docs/guides/storage/buckets/fundamentals)
a [Storage oprávnění](https://supabase.com/docs/guides/storage/security/access-control).

1. Před uploadem ověřit správný Storage projekt, privátní `club-originals`,
   public `club-public`, skutečné limity/policies a upload oprávnění.
2. Originály uploadovat první; veřejné varianty až po jejich ověření a approval.
   Používat nové stabilní cesty, bez upsert/overwrite. Existující objekt:
   identické bytes + původ v tomto run = bezpečné resume; rozdíl = konflikt.
3. Storage API, nikdy přímý INSERT do `storage.objects`. Po uploadu ověřit
   velikost/MIME a znovu SHA-256 stažených bytes přes autorizovaný kanál.
   ETag ani předané metadata nejsou univerzálním důkazem SHA-256 obsahu.
4. Teprve po ověření všech objektů DB transakce dle §4. Upload a DB commit
   nejsou atomické; krátké zveřejnění samotné varianty před DB commit je
   vědomě schválené. Selhání DB může zanechat veřejný orphan.
5. Journal u každého objektu vede vlastníka běhu, existoval/neexistoval,
   upload/verify stav a hash. Cleanup jen vlastních nových objektů po kontrole
   všech FK napříč modelem (včetně coverů, týmů, partnerů a settings), nikoli
   mazání celého prefixu/bucketu. Sdílený, nejasný nebo změněný objekt = STOP.
   Mazání a obnova vyžadují příslušná práva a schválený recovery postup.

Nedokončený upload nevede k aktivnímu veřejnému DB odkazu. Neúspěšný cleanup
je `RECOVERY_REQUIRED`, se soupisem objektů; neoznačit běh jako úspěšný.
Originál se nevrací do veřejného HTML, JSON, metadat, sitemap ani logů.

## 7. E — neprodukční preview a brány

Preview musí používat izolovaný Supabase projekt, vlastní secrets, Storage
a schválený build. Žádný fallback na produkční URL/klíče. Je-li hosting zatím
nedodaný, skutečná preview QA je BLOCKED; local ověření ji nenahrazuje.
Preview má ochranu přístupu a noindex, sitemap/canonical nesmí omylem propagovat
preview jako produkční web. Tato ochrana nenahrazuje RLS ani práva fotografií.

Po importu provést nové veřejné čtení přes skutečný `anon` kontrakt, nikoli
operátorské credentials. Ověřit i oprávněného uživatele a nepověřený účet;
draft/budoucí/archivované záznamy, profily a interní sloupce musí zůstat skryté,
anon zápisy zakázané. Ověřit přímý DB/API/Storage přístup, privátní originál
nesmí být dostupný anon. Audit není veřejný. Granty/RLS se při importu neoslabují.

| Oblast | Akceptace nad schválenými skutečnými daty |
| --- | --- |
| Zápasy | list, archiv, detail; home/away a skóre přesně jako zdroj; správná Prague data/čas; historical snapshots nepoškozené |
| Novinky | list/detail, čitelné tělo, aktivní kategorie, datum a cover; draft/future detail 404 a bez položky v sitemap |
| Galerie | list/detail, schválené pořadí a cover, alt, skutečně načtené varianty; žádná public reference originálu |
| Týmy | správná sezóna, účast a související obsah; nedodaná soupiska/obrázek má pravdivý stav, nikoli vymyšlená data |
| Tabulka/statistiky | oficiální `standing_entries` či schválený empty state; žádný výpočet tabulky ze zápasů ani fiktivní statistiky |
| Klub/kontakt/homepage | ověřené texty a návazné odkazy; chybějící importní kontrakt explicitně BLOCKED nebo owner-approved empty state |
| SEO | canonical, title/description, OG jen veřejná média, sitemap jen viditelný obsah, 404/noindex, správné preview robots; produkční origin posuzovat samostatně |
| Mobil/a11y | 320/390/768/1440 px, bez horizontálního přetékání, klávesnice, focus, nadpisy, kontrast, významový alt, funkční odkazy |
| Výkon/cache | rozměry a načtení fotografií, bez originálů, bez rozbitých URL; čerstvé listy/detail/homepage/sitemap po importu |

Existující stránky mají revalidation 300 s; po importu použít prokazatelně
čerstvý preview build nebo ověřit obnovu všech dotčených cache po TTL.
Pouhá změna DB a refresh prohlížeče není důkaz aktuálního HTML. Nenavrhovat
nechráněný revalidation endpoint; případný zásah do cache kontraktu je
samostatně schválený rozsah. QA uloží soukromě URL, build SHA, hash dávky,
čas, počty, snímky a výsledky; veřejný PR obsahuje jen bezpečné shrnutí.

### GO/NO-GO

**GO pro neprodukční pilot** pouze při splnění: schválený plán a přístupový režim,
izolovaný projekt ověřený vůči allowlistu, aktuální úplný snapshot, platné
FK/mapování, neprázdné schválené podklady, vyřešené `reviews`, ověřené bytes/práva,
read-only dry-run bez konfliktů, obnovitelná záloha, úspěšné local transakční
a recovery testy a explicitní approval konkrétní dávky i uploadu variant.

**GO k přípravě produkčního ticketu** pouze po pilotním postflight, NO-OP rerunu,
recovery nácviku, úspěšné QA nad reálnými daty, doložených RLS/grantech, schválených
empty states a owner přijetí přesného preview/balíčku. Toto GO není produkční apply.

**GO pro případný produkční import** bude mít oddělené schválení: nový produkční
kontrakt/snapshot a mapování, správný projekt a aktuální migrace/granty,
konflikt-free preflight, přesný cílový balíček a hashe, určený operátor, okno,
backup a restore evidence, schválené veřejné varianty, hosting/env/doména/TLS,
cache/postflight a incident plán. Změna jakéhokoli předpokladu = STOP.
Po produkčním postflight znovu T029 quality gate a samostatné release rozhodnutí.

**NO-GO vždy:** nejasný projekt/práva, neúplný snapshot, změna baseline nebo
schválených hashů, chybějící approval, neověřená práva/zápas, chybějící povinné FK,
chybný/embargovaný obraz, veřejný originál/interní údaje, neobnovitelná záloha,
neznámý výsledek commitu, chybějící audit, nezpracovaný orphan nebo nesplněná QA.
Nevykonané kontroly jsou NOT RUN/BLOCKED, nikdy PASS.

## 8. Pořadí malých samostatných úkolů

Označení podmínek: **S** = synteticky bez skutečných dat; **K** = klubové podklady;
**N** = schválené neprodukční prostředí; **O** = explicitní rozhodnutí/souhlas
vlastníka nad konkrétním výstupem. Každý implementační PR z aktuálního main,
CI / verify PASS před merge, merge vždy až po explicitním souhlasu vlastníka.

| Úkol / podmínky | Rozsah a závislosti | Konkrétní výstup | Bezpečnost a akceptační testy | STOP / potřebné schválení |
| --- | --- | --- | --- | --- |
| T031-01 / S, O | Specifikace exportního protokolu, obálky, cílů a operátorského přístupu; navazuje na schválení tohoto plánu | Strict kontrakty a syntetické fixtures, tabulka oprávnění a rozhodnutí o rolích; T030 v1/v2 beze změny | Test verzí/hashů, odmítnutí prod/unknown target, žádné secrets, odmítnutí změněného approval; omezený přístup výslovně odlišen od bypass režimu | Review kontraktů; owner zvolí role, správce, retenci, chybějící obsahové kontrakty a mediální profil; žádné živé připojení |
| T031-02 / S; živý export N, O | Read-only exporter v2; závisí na 01 | Exporter, protokol úplnosti, soukromé ukládání; syntetický integrační test | >1 000 řádků a více stránek, draft/originál, všech 14 počtů, souběžná změna mezi čteními, přesné účasti, omezená role, limity 10 MiB/10 000, neznámý projekt, symlink a redakce chyb | Owner schválí exportní účet/projekt; zvláštní povolení před prvním živým exportem |
| T031-03 / K, O; mapování N | Ruční příjem pilotních podkladů dle §5; lze připravovat paralelně k 02 | Soukromá evidence zdrojů/práv a mapování; samostatný offline kontrakt `standing-entries` v1 a kandidáti; přijatý batch čeká na důkazy | Každé ID/datum/score ručně potvrzeno, parseClubBody validní; sporné údaje a chybějící účast BLOCKED; bez scrapingu a souborů v repo | Klub/owner přijme konkrétní texty, fakta, práva a empty states; žádné uploady |
| T031-04 / S → K, O | Offline verifier/encoder fotografií a manifest; 01 a pro reálné soubory 03 | Ověřené varianty mimo repo, hashe a technický report | Synteticky spoof MIME, SVG, truncated image, pixel bomb, EXIF/GPS, orientace, změna bytes a limit; pak lidské review skutečných variant a alt | Owner schválí profil, konkrétní varianty a zveřejnění samotných bytes; výběr případné závislosti zvlášť |
| T031-05 / S → N, O | Online read-only dry-run a schvalovací balíček; 02–04 | Recomputed OFFLINE_PLAN + seznam konfliktů a operací + navázané approval | Žádné DB/Storage mutace ani audit v dry-run; hash tampering, stale snapshot, kolize slug/FK/účasti, nevyřešené reviews a production target BLOCKED | Technický review balíčku; vlastník schválí konkrétní neprodukční pilot, nikoli prod |
| T031-06 / S → N, K, O | Samostatný upload/resume/cleanup adapter; 04–05 | Soukromý object journal, Storage verify a orphan recovery runbook | Bez upsert, odlišný existující objekt odmítnut, timeout reconcile, originál anon-denied; public varianta dostupná dle schválení, fail DB simulace nezanechá neznámý orphan | STOP před prvním skutečným uploadem; approval cíle, práv, variant a cleanup postupu |
| T031-07 / S → N, K, O | Jednotransakční neprodukční executor; 01, 05–06 | Parametrizovaný executor, atomický audit, idempotence a privátní backup | Local: FK/unique/audit failure rollback celé dávky, swap pořadí včetně overflow, souběžný writer, serialization failure, druhý běh NO-OP, batch_id s jiným hashem a commit timeout; prod odmítnuto | Code/DB security review a owner povolení neprodukčních zápisů; žádné změny grantů bez nového rozhodnutí |
| T031-08 / N, K, O | Jediný pilot + postflight a recovery nácvik; 02–07 | Důkaz počtů/after-hashů/auditu, přístupové testy, NO-OP a ověřená obnova | Neúspěšný upload/commit/postflight zastaví další dávky; cleanup a kompenzace nepřepíše jiné změny, audit zůstane; reálný restore ověřen v izolaci | Owner přijme technický pilot/recovery; před rozšířením dávky nový snapshot a approval |
| T031-09 / N, K, O | Preview QA dle §7 a klubové přijetí; 08 a schválený hosting | Soukromý QA protokol, seznam PASS/FAIL/BLOCKED, GO/NO-GO | Reálné veřejné stránky, SEO, 4 viewporty, klávesnice, přímé RLS/grant/Storage testy, čerstvé cache; nedodané sekce transparentně označené | Owner schválí přesný preview build a obsah; GO pouze k plánování produkčního ticketu |
| T031-10 / O; budoucí prod | Samostatný produkční runbook/kontrakt; závisí na 09 a aktuálních provozních branách T029 | Cílově vázaný produkční plán, mapping, approval, backup/recovery a postflight checklist | Preview balíček nelze použít jako prod snapshot; odlišný projekt/hash/schema nebo neúplný hosting = NO-GO; žádné prod testy z tohoto dokumentu | Nové výslovné povolení vlastníka před jakýmkoli produkčním zápisem; release rozhodnutí ještě zvlášť |

Pořadí provádění: 01 → 02; souběžně může klub připravit 03 → 04;
pak 05 → 06 → 07 → 08 → 09. 10 je samostatná schvalovací hranice,
nikoli automatické pokračování. Souběh zde označuje nezávislé práce, ne povolení
zapisovat do prostředí bez zadání.

Bez reálných dat lze implementovat 01, syntetické části 02/04/05/06/07
a fault-injection testy v autorizovaném izolovaném local prostředí.
Klubové podklady vyžadují 03 a skutečné části 04–09. Neprodukční projekt vyžaduje
živý export/mapování/dry-run/upload/import/preview. Owner souhlas je nutný pro
přístupový režim, práva/obsah, prostředí, první zápisy/uploady, preview přijetí,
produkční kontrakt i následné konkrétní produkční apply; nic z toho tento plán neuděluje.

## 9. Rizika a otevřená rozhodnutí

| Riziko | Opatření / odpovědnost |
| --- | --- |
| Neúplný export vydaný za kompletní | Jediný konzistentní SQL snapshot, role bez filtrování, počty a limit failure; technický správce |
| Privilegované připojení obejde RLS | Explicitní role decision, uzavřený operátorský nástroj, audit a samostatné negative tests; owner + technický reviewer |
| Chybějící klubové/týmové/tabulkové kontrakty | Žádné tiché rozšíření v1; owner schválí malé následné tickety nebo konkrétní empty states |
| Public varianta unikne před DB publikací | Schválení zveřejnění bytes před uploadem, žádné embargo v public bucketu; klub/owner |
| DB a Storage nejsou atomické | Upload verify před DB, vlastnictví orphanů, reconcile, schválený cleanup a obnovovací nácvik; operátor |
| Souběh a neznámý výsledek commitu | Locky, izolace, očekávané hashe, audit jako autorita, žádný slepý retry; technický správce |
| Práva, mládež, chybné sportovní údaje | Lidská kontrola konkrétních zdrojů, práv a variant, sporné podklady blokují; klub |
| Chybějící hosting/bezpečnostní gate T029 | Live evidence před GO, žádné automatické migrace nebo zásah do PR #33; owner/provozní správce |

Vlastník musí rozhodnout: konkrétní izolovaný projekt a operátor; zvolený DB
přístup včetně auditu; retence/přístupy k soukromým podkladům; mediální profil
a okamžik zveřejnění bytes; rozsah první dávky; chybějící katalogy/klubové texty/
tabulka a přípustné empty states; preview hosting. Produkční souhlas nelze
vyžádat ani udělit bez hotového cílového balíčku a nového preflight.

## 10. Akceptace tohoto plánovacího ticketu a STOP

T031 plánovací část obsahuje pouze tento nový dokument. Nezměněné jsou aplikační
kód, T030 kontrakty, F5 dokumenty, PR #33, DB, Storage a produkce.
Kontrola této části: věcná návaznost na schema/planner a migrace, cílené
formátování Markdown, `git diff --check` a diff s jediným novým souborem.
Build, E2E, DB a vizuální QA se kvůli dokumentační změně nespouštějí a jejich
neprovedení se nesmí vykázat jako PASS. Implementační tickety později spustí
testy odpovídající svým změnám, včetně integračních bezpečnostních a recovery
scénářů; CI je samostatná merge brána.

**STOP po draft PR.** Doporučený první další krok: owner review a samostatné
zadání T031-01 se syntetickými kontrakty, bez skutečných podkladů a připojení.
T029 nadále BLOCKED; tento dokument není release readiness ani povolení merge.
