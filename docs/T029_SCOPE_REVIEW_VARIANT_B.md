# T029-SCOPE-REVIEW — schválený rozsah veřejného MVP, varianta B

**Produktové rozhodnutí:** APPROVED BY OWNER, 10. 11. 2026, v projektové konverzaci.  
**Stav technického promítnutí:** REVIEW v samostatném dokumentačním PR.  
**Baseline:** `main` `dfb1fde1ee56443d614127712ff05544c24285de` (PR #66).  
**Release T029:** nadále **BLOCKED / NO-GO**. Toto rozhodnutí nepovoluje merge, import, migraci, produkční nasazení ani anonymní zpřístupnění.

## 1. Rozhodnutí a důvod

Vlastník výslovně schválil **variantu B — postupné veřejné spuštění** a úpravu release kritérií. Prioritou je bezpečný, profesionální a pravdivý klubový web, nikoli dokončení historického archivu FAČR před první publikací. Tím se mění **rozsah prvního veřejného vydání**, nikoli bezpečnostní, provozní nebo právní standardy. Původní specifikace a T029/T031 zůstávají historickými zdroji, při rozporu o rozsahu prvního vydání má přednost toto novější výslovné rozhodnutí.

## 2. Obsah veřejného vydání B

| Sekce | Rozsah první vlny | Přijetí |
| --- | --- | --- |
| Homepage | Oficiální identita klubu, schválený černo-zlatý design, skutečné informace, žádný vymyšlený zápas ani tabulka. | Finální vizuální a obsahová kontrola vlastníkem v chráněném Preview. |
| Klub / kontakt | Potvrzené údaje a základní prezentace, funkční odkazy a správné osoby/funkce. | Shoda s evidovanými rozhodnutími vlastníka a skutečným UI. |
| Týmy / A-tým / soupiska / hráči | Jen aktuální schválený obsah, při absenci fotografií zástupné siluety. | Kontrola aktuálního seznamu, oprávnění a zobrazení. |
| Partneři | Tři potvrzení partneři s konkrétně povolenými verzemi log; nevyžadovat zbytečně `logo_media_id`, pokud bezpečně fungují schválené statické assety. | Přesné názvy, odkazy, soubory a jejich práva; funkčnost v UI. |
| Zápasy a výsledky | **Jen jednotlivé záznamy s dostatečnými doloženými, schválenými údaji**. Neověřený/sporný termín, účastníci, sportoviště či skóre se nepublikují jako jistota. | Záznamově dohledatelné zdroje, potvrzení klubu, jednoznačná identita a bezpečné zamezení duplicit. |
| Tabulka | Je-li aktuální oficiální tabulka bez sporů doložena a schválena, lze ji uvést. **Není povinná pro první vydání B**. | Dokud není doložena, zobrazit pouze pravdivý a vlastníkem schválený empty/unavailable stav, nebo sekci vyřadit z navigace podle schváleného UI ticketu. Nikdy nepublikovat sporný historický snapshot. |
| Statistiky | Jen z ověřených vstupů; jinak odložit nebo pravdivý empty state. | Žádná statistika odvozená z neúplných či sporných dat. |
| Novinky / galerie | Mohou mít schválený pravdivý prázdný stav; publikované fotografie a články pouze se souhlasy a právy. | Review textu, prázdných stavů, linků, SEO a přístupnosti. |
| CMS, rozsáhlá historie, automatické FAČR API | Odloženo do dalšího vydání. | Samostatné budoucí zadání, neblokuje B. |

Prázdný stav nesmí naznačovat, že data neexistují, pokud pouze nejsou ověřena či publikována. Nevytvářet falešný obsah ani „ukázkové“ výsledky pro veřejný web.

## 3. Rozhodnutí o sportovních důkazech

- Všech **26 detailních FAČR ID/URL** není podmínkou spuštění **nesouvisejících** sekcí ani kompletního MVP B. Stávající T030/T031 validační kontrakty se tím automaticky **nemění**: bez požadovaných ID může konkrétní dávka zůstat `BLOCKED`. Pokud má být zápas publikován bez FAČR ID, je nutný zvláštní bezpečně navržený a testovaný kontrakt identity, deduplikace a zdrojového schválení; žádné obcházení přes ruční SQL.
- Sporné výsledky **Dubice–Horní Libchava** a **Dubá–Kunratice** se nesmí publikovat jako potvrzené. Neshoda může ovlivnit tabulku; žádná odvozená náhradní tabulka.
- Historická tabulka přesně k **9. 11. 2026 07:18**, její původní screenshoty a kompletní účastnická FAČR ID jsou **odložitelná**, pokud tato tabulka není ve vydání B publikována.
- Chybějící soupeři/katalogové vazby se řeší pouze pro skutečně vybrané zápasy. Pro úplný sportovní import je nutno doplnit celý příslušný katalog a projít jeho původním gate.
- `T031-03` plná dávka zůstává **data BLOCKED, `can_apply: false`**. Přesun na B nesmí být vydáván za její schválení ani za potvrzení všech 26 utkání.

## 4. Upravené release acceptance criteria — T029-B

**Povinné pro GO:**

1. **Scope a obsah:** písemně přijatý přesný seznam veřejných tras/sekcí, textů, obrázků, partnerů, případných jednotlivých zápasů, verzí a zdrojů. Vynechané sportovní sekce či prázdné stavy musí být pravdivé a viditelně ověřené vlastníkem.
2. **Bezpečnost:** čerstvá kontrola DB oprávnění, RLS, funkcí/RPC, autentizace, klíčů, bezpečnosti médií a veřejných endpointů; nálezy P0/P1 potřebné pro skutečně používané služby vyřešit. Bez schválené změny se žádná produkční migrace ani přímý zápis nekoná.
3. **Záloha/obnova:** před jakýmkoliv produkčním datovým zápisem chráněná záloha a izolovaný ověřený obnovovací postup odpovídající skutečně používaným DB/Auth/Storage datům. Stávající gate úplné vzdálené obnovy zůstává BLOCKED; případné odlišné minimum pro read-only/static-only vydání by vyžadovalo **samostatné výslovné bezpečnostní rozhodnutí**, které zde není uděleno.
4. **Preview/QA:** chráněné Preview odpovídající přesnému kandidátnímu commitu a schválenému obsahu; test tras, menu a empty states na šířkách 320/390/768/1440, klávesnice, focus, kontrast, reduced motion, výkon, SEO, canonical, robots, sitemap, 404. Žádné neověřené sportovní údaje v homepage widgetech či metadatech.
5. **Hosting:** správný Vercel projekt/prostředí, konzistentní doména → alias → deployment → SHA, DNS/TLS, kontrolované otevření anonymního přístupu, monitoring, odpovědná osoba a rollback drill (včetně Issue #58).
6. **GO:** samostatný explicitní souhlas vlastníka s přesným SHA, artifactem, publikovanými trasami a obsahem, postupem nasazení a případnými zápisy. Toto schválení varianty B **není** release GO.

**Nesmí blokovat GO jen kvůli své absenci, pokud není součástí schválené první vlny:** všech 26 FAČR ID, kompletní historie zápasů, historická tabulka 9. 11., všechny soupeřské katalogové vazby, obsah galerií/novinek, pokročilé statistiky, plný CMS.

## 5. Následující realizační kroky a STOP

1. **T029-SCOPE-REVIEW (tento dokument):** sladit release kritéria/roadmapu, dokumentační PR, CI, owner review; **STOP před merge**.
2. **T029-B-01 — obsah a skutečný rozsah:** audit existujících veřejných tras a DB, soupiska, kontakty, partneři, přesný výběr zápasů nebo odložené stavy; seznam schválených assetů. Bez produkčního zápisu.
3. **T029-B-02 — UI scope a stavy:** samostatný PR pro navigaci/empty states a případné vypnutí nedoložených zápasových widgetů; protected Preview a QA; nevytvářet statické falešné sportovní informace.
4. **T031-RB/RV + bezpečnost (paralelně):** ověřit obnovitelnost a oprávnění skutečných používaných dat, před produkčními operacemi; samostatné gates.
5. **T029-B-03 — release rehearsal:** schválené Preview, doména, noindex, monitoring/rollback, přesný kandidát a explicitní GO/NO-GO; teprve pak řízené spuštění.

Nevytvářet další implementační nebo databázové práce automaticky. Všechny větve/PR vycházejí z ověřeného `main`, mají samostatné acceptance a owner STOP. Zachovat soukromé důkazy mimo repo.
