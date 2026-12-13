# SPARTA SOSNOVÁ — TECHNICAL ARCHITECTURE

**Verze:** 1.1 — schválená technická architektura  
**Fáze:** F0 — Audit a technická architektura  
**Stav:** APPROVED — implementace ještě nebyla zahájena  
**Datum analýzy:** 24. 8. 2026

---

> **Tento dokument je schválenou technickou source of truth pro implementaci projektu SPARTA Sosnová.**
>
> Schválení architektury neznamená zahájení implementace. Produkční kód, databázové migrace, komponenty, API ani `IMPLEMENTATION_PLAN.md` nejsou součástí F0.

## 1. Executive Summary

Pro SPARTA Sosnová je vhodná jednoduchá monolitická webová aplikace: **Next.js + React + TypeScript** pro veřejný web i administraci a jedna služba **Supabase** pro PostgreSQL databázi, přihlášení a ukládání médií. Tento směr odpovídá preferovanému stacku a nevyžaduje vlastní server, samostatné API, druhou databázi ani externí CMS.

Architektura má dvě zřetelně oddělené vrstvy, které používají stejná data:

```text
Návštěvník → veřejný Next.js web ─┐
                                 ├→ kontrolovaná datová vrstva → Supabase PostgreSQL + Storage
Administrátor → /admin v Next.js ─┘                              ↕
                                                          Supabase Auth + RLS
```

Klíčové rozhodnutí je oddělit **trvalý tým** (např. věková kategorie) od jeho **sezónní účasti**. Hráč se tedy při přestupu nebo nové sezóně nepřepisuje: dostane novou časově ukotvenou příslušnost k týmu. Zápasy, soutěže, tabulky a statistiky se vážou k sezóně. Tím se zachovají výsledky i historie bez zbytečně složitého modelu.

Orientační základní produkční náklad je přibližně **od 45 USD/měsíc bez DPH, domény a případných usage/seat nákladů** při jednom technickém uživateli a běžné návštěvnosti. Vychází z placeného plánu Vercel Pro a Supabase Pro. Free varianty jsou vhodné pro vývoj, ne pro spolehlivý klubový provoz: Vercel Hobby je určený pro osobní nekomerční použití a Supabase Free projekt se po týdnu neaktivity pozastaví a nemá automatické zálohy. Aktuálně zveřejněné základní ceny jsou 20 USD/měsíc za Vercel Pro a 25 USD/měsíc za Supabase Pro; před produkčním nákupem se musí znovu ověřit. Nejde o garantovanou konečnou měsíční cenu. [Vercel Pricing](https://vercel.com/pricing), [Supabase Pricing](https://supabase.com/pricing)

Tento dokument formalizuje schválenou architekturu, nikoli změnu schválených požadavků. Skutečně nerozhodnuté provozní položky jsou níže zřetelně označeny jako `OPEN QUESTION`; OQ-01 až OQ-07 mají stav `RESOLVED`.

---

## 2. Rozsah F0 a zdrojové dokumenty

### 2.1 Co F0 pokrývá

- audit šesti schválených dokumentů jako jednoho projektu;
- mapování požadavků na technické důsledky a implementační fáze;
- návrh aplikace, datového modelu, CMS, zabezpečení a provozu;
- identifikaci rizik a otevřených rozhodnutí;
- roadmapu od F1 po produkční nasazení.

### 2.2 Co F0 vědomě nedělá

- nevytváří produkční komponenty, databázové migrace ani API;
- nemění `Project_Specification.md`, `Website_Structure.md`, `Design_System.md`, `ADMIN_CMS_SPECIFICATION.md`, `BRAND_GUIDELINES.md` ani `MASTER_PROJECT_BRIEF.md`;
- nevymýšlí skutečná klubová data, kontakty, hráče, výsledky ani partnery;
- neschvaluje zde uvedené otevřené otázky za klub.

### 2.3 Dokumenty použité jako zdroj pravdy

| Dokument | Závazná oblast |
|---|---|
| `MASTER_PROJECT_BRIEF.md` | řízení F0, princip nejnižší rozumné složitosti, pořadí práce |
| `Project_Specification.md` | produktový scope, cíle, nefunkční požadavky, základ MVP |
| `Website_Structure.md` | veřejná navigace, URL, informační architektura a vazby obsahu |
| `ADMIN_CMS_SPECIFICATION.md` | CMS moduly, workflow, role, validace a historie |
| `Design_System.md` | digitální tokeny, komponentová pravidla, přístupnost a responzivita |
| `BRAND_GUIDELINES.md` | identita značky, logo, tón komunikace a práce s fotografií |

Při rozporu rozhoduje explicitní aktuální schválené rozhodnutí v příslušném dokumentu; Master Brief vyžaduje rozpor nezamlčet. `Project_Specification.md` uvádí odlišné obecné pořadí priority, proto se tento dokument nepokouší konflikt jednostranně vyřešit, ale uvádí jej v auditu.

---

## 3. Cross-document audit

### 3.1 Nalezené rozpory, nejasnosti a rizika požadavků

| ID | Zdroj | Konkrétní problém | Proč je to problém / dopad na architekturu | Doporučení |
|---|---|---|---|---|
| A-01 | `Project_Specification` §9, `Website_Structure` §4, §35, §40 | Specifikace uvádí samostatné „Results“, ale sitemap neobsahuje `/vysledky`; výsledky jsou součástí `/zapasy`. | Dvě URL pro stejný zdroj by zvyšovaly duplicitu, SEO kanibalizaci a údržbu. | **RESOLVED — OQ-01:** `/vysledky` se nevytváří. `/zapasy` obsahuje nadcházející zápasy, poslední výsledky a archiv; výsledky se odvozují výhradně z `matches.status = played`. |
| A-02 | `Website_Structure` §6.3, §35, §40 | `/klub/kontakt` je uveden jako možná stránka nebo přesměrování, ale v konečném sitemapu a MVP seznamu chybí. | Dvě editovatelné kontaktní stránky by porušily princip jediného zdroje dat. | **RESOLVED — OQ-02:** jediná obsahová stránka je `/kontakt`; pro kompatibilitu může `/klub/kontakt` vracet 308 redirect na `/kontakt`. |
| A-03 | `Project_Specification` §12, `ADMIN_CMS_SPECIFICATION` §22–24 | Pole týmu obsahují sezónu, ale oba dokumenty zároveň správně požadují rozlišení týmu/kategorie a sezónní účasti. | Jedna tabulka `teams` se sloupcem `season` by při nové sezóně přepisovala historii, soupisku i soutěž. | Rozdělit na trvalý `team` a `team_season` pro konkrétní sezónu. Jde o technické upřesnění, nikoli o rozšíření produktu. |
| A-04 | `Project_Specification` §14, `ADMIN_CMS_SPECIFICATION` §31 | Zápas má „home team“ a „away team“, přitom soupeř nemusí být klubový tým SPARTA Sosnová. | Dva povinné odkazy na interní týmy by nutili vytvářet falešné týmové záznamy soupeřů. | Zápas svázat s jedním interním `team_season`, samostatným `opponent` a příznakem `club_side` (home/away). Ukládat oba výsledky v pořadí domácí/hosté. |
| A-05 | `ADMIN_CMS_SPECIFICATION` §93–94, `Project_Specification` §8 a §37, `Website_Structure` §5, §12–13 | CMS Tier 1 neobsahuje sezóny, soutěže, tabulky, statistiky, realizační tým ani události, avšak veřejný MVP je vyžaduje nebo je využívá. | Bez sezóny a soutěže nelze korektně založit zápas ani tabulku; bez staff nelze naplnit doporučenou část týmu. Rozsah MVP nebyl pevně vymezený. | **RESOLVED — OQ-03:** MVP zahrnuje core moduly i seasons, competitions, staff, standings a events. Statistiky zůstávají pouze základní a ověřené; event engine, statistické API a sportovní integrace jsou post-MVP. |
| A-06 | `ADMIN_CMS_SPECIFICATION` §19 versus úvodní souhrn §3 | Plánované publikování je v přehledu implicitně očekávané, ale v detailu je výslovně až budoucí funkcí. | Bez rozhodnutí se může zbytečně rozšířit workflow, notifikace a časová logika. | MVP podporuje jen `draft`, `published`, `archived`; plánování publikace je post-MVP. |
| A-07 | `Website_Structure` §27 | Sezónní URL jsou ukázány jako query parametr, ale implementace není určena. | Více variant URL pro tutéž stránku bez canonical pravidel zhorší SEO a sdílení. | V MVP použít query parametry jen pro filtry (`?season=2026-2027`), normalizovat je na povolené slugy a vytvořit canonical URL bez výchozí aktuální sezóny. Historické detailní stránky zůstanou trvale dostupné přes vlastní slug. |
| A-08 | `Project_Specification` §41, `MASTER_PROJECT_BRIEF` §5 | Obecné pořadí priority v Project Specification a pravidlo „relevantního specializovaného dokumentu“ v Master Brief nejsou formulována zcela shodně. | Při budoucím konfliktu není jasné, zda technické omezení může změnit veřejnou strukturu nebo brand. | Master Brief je procesní autorita. Pro odbornou oblast platí specializovaný dokument; každý nový skutečný konflikt se explicitně zdokumentuje a předloží k rozhodnutí. |
| A-09 | `Design_System` §5.11, §57; `BRAND_GUIDELINES` §70 | Chybí konkrétní hodnoty semantických barev a ověřená kontrastní matice pro kombinace barev. `#777777` je jen podmíněně použitelná pro malý text. | Bez tokenů a testu hrozí nevyhovující stavové zprávy, focus nebo text na tmavém pozadí. | Před F3 schválit semantické tokeny a ověřit WCAG AA pro všechny textové a interaktivní kombinace. Muted text nepoužívat pro povinné informace. |
| A-10 | `BRAND_GUIDELINES` §21–25, §79 | Nejsou dodány schválené varianty loga ani definovaná ochranná zóna od master artworku. | Implementace by mohla použít neověřený soubor nebo nesprávný kontrast. | **RESOLVED — OQ-06:** architektura se nemění; před F3 musí klub dodat schválené SVG varianty, případnou ochrannou zónu, assety a licenční informace. Náhradní/fake logo se nevytváří. |
| A-11 | `Project_Specification` §28, `ADMIN_CMS_SPECIFICATION` §45–47 | Požaduje se optimalizace, náhledy a responsivní velikosti, ale není rozhodnuto, zda se soubory transformují při uploadu nebo za běhu. | Transformace za běhu může přidat placené požadavky a závislost na specifické službě; originály ve veřejném bucketu mají zbytečný náklad. | Originál držet v neveřejném `originals` bucketu; při uploadu vytvořit omezenou sadu variant a na web dávat jen varianty. Konkrétní workflow se ověří ve F2 podle dostupných možností a limitů. |
| A-12 | `Website_Structure` §18, `Project_Specification` §22 | Kontaktní formulář je volitelný; není definován příjemce, retenční doba, ochrana proti spamu ani právní informace. | Formulář by zavedl osobní údaje, spam a provozní závazek bez schváleného procesu. | V MVP zobrazit pouze schválené kontaktní kanály. Formulář přidat jen po rozhodnutí o mailboxu, právním základu, retenci a antispam opatření. |
| A-13 | `Project_Specification` §13, `ADMIN_CMS_SPECIFICATION` §26, §75 | U hráčů (zejména mládeže) se pracuje s jmény, fotografiemi a potenciálně dalšími osobními údaji. | Bez datové minimalizace a řízeného publikování hrozí zveřejnění nadbytečných údajů. | **RESOLVED — OQ-05:** MVP ukládá jen potřebné údaje veřejného sportovního profilu. Datum narození, kontakt, zdravotní a jiné citlivé údaje jsou mimo scope. Před produkčním naplněním mládeže klub zavede konkrétní publikační proces; systém podporuje archivaci, výměnu fotky, omezení veřejných údajů a audit významných změn. [ÚOOÚ](https://uoou.gov.cz/profesional/qa-otazky-a-odpovedi/cinnosti-spolku-sportovnich-klubu-a-obdobnych-zajmovych-sdruzeni) |
| A-14 | `ADMIN_CMS_SPECIFICATION` §57, §89 | Auditní stopa je doporučená, ale neobsahuje minimální rozsah, dobu uchování ani přístup. | Buď vznikne zbytečně složitá forenzní služba, nebo se nebude dohledávat změna výsledku či role. | MVP: append-only záznam pro změnu statusu článku, výsledku zápasu, přidělení hráče, média, nastavení a rolí; metadata bez citlivých hodnot. Retence 24 měsíců je návrh k potvrzení. |
| A-15 | `Project_Specification` §35–36, `ADMIN_CMS_SPECIFICATION` §84–85 | Sociální automatizace, analytika a externí sportovní API jsou budoucí možnosti, ne schválené integrace. | Předčasná integrace zvýší cenu, provozní riziko a závislosti. | V MVP jen odkazy a standardní Open Graph metadata. Žádné API, realtime, queue, newsletter ani automatické publikování. |

### 3.2 Duplicity, které nejsou problémem

Následující principy se opakují záměrně a mají se implementovat jednou:

- jeden autoritativní zdroj výsledku, hráče, článku a média;
- public/admin oddělení s jedním datovým modelem;
- mobile-first, přístupnost, SEO a výkon od začátku;
- archivace před mazáním pro historický sportovní obsah;
- žádný page builder, ERP, sociální síť ani komplexní analytický systém;
- autentizace oddělená od autorizace; skrytí tlačítka nikdy nenahrazuje oprávnění;
- autentická klubová média před generickými stock fotografiemi.

Tyto duplicity nemají vytvořit více implementací. Budou evidovány jako sdílená pravidla v architektuře a testovacích kritériích.

---

## 4. Requirement mapping

| Požadavek | Zdroj | Technický důsledek | Fáze |
|---|---|---|---|
| Veřejný web a CMS nad stejnými daty | Master §8, Admin §2, §86 | Jedna PostgreSQL databáze, společná doménová vrstva, bez duplikace obsahu | F2, F4, F5 |
| Více týmů a sezón s historií | Project §12–13, Website §27, Admin §24, §75 | `team` + `team_season`, časové přiřazení hráčů/staffu, sezónní soutěže | F2 |
| Zápasy, výsledky a report z jednoho zdroje | Project §14–15, Website §10–11, Admin §30–35 | Strukturovaný `match`, reference na článek a galerii, bez samostatné tabulky výsledků | F2, F4, F5 |
| Ruční tabulky, budoucí externí zdroj | Project §16, Admin §38–39 | `standing_entry` pro soutěžní ročník; import až po schválení zdroje | F2, F5; import post-MVP |
| Jen spolehlivé statistiky | Project §17, Website §13, Admin §28, §40 | Základ agregátů dle hráče/týmu/sezóny; detailní eventy až s reálným zdrojem | F2 foundation, F5/F6 podle dat |
| Články s konceptem, publikací a SEO | Project §18, Website §14–15, Admin §16–20 | Stavový model, slug, validovaný rich text, meta fallbacky, preview | F2, F5, F6 |
| Galerie a opakované použití médií | Project §19, Admin §41–47 | `media_asset`, `gallery_media`, bezpečné referenční mazání, optimalizované varianty | F2, F5, F6 |
| Partneři s kategorií a pořadím | Project §20, Website §17, Admin §48–50 | Konfigurovatelná tier/reference a `display_order`; ochrana proporcí loga | F2, F4, F5 |
| Události bez kopírování zápasů | Project §21, Admin §51 | `event` jen pro nezápasové události; zápas se nezrcadlí | F2, F4, F5 |
| Správa klubu, kontaktů a homepage | Project §11, §22, Admin §52–55 | Singleton settings + řízený `club_page`; omezené featured reference, ne page builder | F2, F4, F5 |
| Stabilní české URL | Website §25, §27, Admin §59 | Unikátní slugs, redirect registry po změně, canonical pravidla | F2, F4, F5 |
| Role Super/Content/Sports admin | Admin §8–9, Project §25 | Supabase Auth + `profiles`, `roles`, RLS capability checks | F2, F5 |
| Bezpečné uploady | Project §28, §33, Admin §79–81 | Privátní originály, serverem autorizovaný upload, whitelist MIME/velikost/rozměry | F2, F5 |
| SEO indexovatelných veřejných stránek | Project §29, Website §25, §32 | Server rendering, metadata, sitemap, robots, canonical, JSON-LD | F4, F6, F7 |
| Design tokens a tmavý brand | Design §5–17, §66; Brand §9–20 | Centralizované CSS tokeny, font, kontrastní testy, žádné lokální náhodné hodnoty | F3 |
| Mobilní a přístupné použití | Project §31–32, Website §30–31, Design §18–19, §56 | Semantické komponenty, focus, 44px cíle, responzivní tabulky, keyboard QA | F3, F4, F5, F7 |
| Nízké provozní náklady | Project §34, Master §25 | Jeden full-stack projekt, jedna DB/storage služba, bez externího CMS/API | F1–F9 |
| Zálohy, obnova a monitoring | Project §44, Admin §90–91, Master §34 | Produkční plán, externí export DB/medií, kontrola obnovy, health monitoring | F7, F9 |

---

## 5. Architecture Recommendation

### 5.1 Zvolená architektura

**Doporučení:** jeden Next.js projekt typu full-stack monolit a jeden Supabase projekt pro každé prostředí. Nejde o omezení růstu: pro lokální klub dává dostatečnou rozšiřitelnost, přitom zachovává přehlednost.

| Vrstva | Doporučení | Účel |
|---|---|---|
| Framework | Next.js App Router, React, TypeScript | veřejný web, `/admin`, server rendering, metadata, route handlers |
| Styling a UI | CSS variables/tokens + lokální komponenty | přesný převod schváleného Design Systemu bez závislosti na těžkém UI frameworku |
| Datová vrstva | Supabase PostgreSQL | relační doménová data, constraints, indexy, RLS |
| Identita | Supabase Auth | přihlášení adminů, reset hesla, bezpečné relace |
| Souborové úložiště | Supabase Storage | fotografie, loga a varianty obrázků |
| Hosting | Vercel | HTTPS, CDN, automatické deploye, preview prostředí |
| Zdrojový kód a CI | GitHub + GitHub Actions | verze, review, lint, typové a testovací kontroly |
| Monitoring | Vercel/Supabase dashboard; externí uptime kontrola dle rozhodnutí | dostupnost, chyby, spotřeba; bez nové služby v MVP |

### 5.2 Co vědomě nezavádět

- žádné mikroservisy, message queue, event bus, Kubernetes ani druhý backend;
- žádný Strapi, WordPress nebo SaaS CMS vedle vlastního `/admin` — vytvořily by druhý model a duplicitní oprávnění;
- žádný GraphQL server či samostatné REST API pro první verzi — data obslouží serverová datová vrstva a účelové route handlers;
- žádný Redis či cache server — veřejný obsah je vhodný pro vestavěnou cache/rendering Next.js;
- žádný realtime kanál, fulltextový vyhledávač, externí sportovní API ani generický page builder;
- žádná složitá „polymorfní“ tabulka vazeb médií, která by ztrácela databázové cizí klíče.

### 5.3 Proč zůstat u preferovaného stacku

| Možnost | Získáme | Ztratíme / riziko | Rozhodnutí |
|---|---|---|---|
| Next.js + Supabase | SSR/SSG, TypeScript, relační data, Auth, Storage a nízký počet služeb | částečná závislost na dvou poskytovatelích | **Doporučeno** |
| Statický web bez DB/CMS | nižší počáteční cena | neplní pravidelnou správu týmů, zápasů, článků a médií | Zamítnout |
| Externí headless CMS + vlastní DB | bohaté redakční funkce | druhý model, vyšší cena a učení administrátora | Zamítnout pro MVP |
| Vlastní Node backend mimo Next.js | teoreticky nezávislejší API | další deployment, auth boundary a údržba bez aktuální potřeby | Odložit |
| Firebase/NoSQL | rychlý start | horší přirozené vztahy sezóna–tým–hráč–zápas a historické dotazy | Zamítnout |

Migrace z doporučeného stacku není nulová, ale data jsou standardní PostgreSQL a média mají vlastní evidenci/cesty. Export databáze a Storage manifest proto musí být součástí záloh; vendor lock-in se tím omezuje na rozumnou míru.

### 5.4 Hranice odpovědností

```text
app/ (route a page kompozice)
        ↓
features/ (doménové použití: matches, articles, teams…)
        ↓
data-access/ (ověřené dotazy a příkazy, cache tagy, oprávnění)
        ↓
Supabase klient dle kontextu (anon pro veřejné čtení / uživatelská session pro admin)
        ↓
PostgreSQL constraints + RLS + Storage policies
```

Komponenta nesmí sestavovat kritický databázový dotaz, používat service-role klíč ani rozhodovat o oprávnění. Veřejné stránky používají pouze publikovaná/aktivní data. Admin příkaz projde serverovým ověřením vstupu, capability checkem a následně RLS.

---

## 6. Application structure, routing a rendering

### 6.1 Doporučená struktura aplikace

| Oblast | Obsah |
|---|---|
| `app/(public)` | veřejné routy, metadata, 404, sitemap, robots a sdílený public layout |
| `app/admin` | přihlášení, chráněný layout, dashboard, moduly CMS a serverové akce/route handlers |
| `features` | doménové moduly: articles, teams, players, matches, standings, galleries, partners, events, settings |
| `components/ui` | atomické přístupné prvky založené na tokenech (Button, Input, Dialog, Table…) |
| `components/club` | doménové zobrazovací komponenty (MatchCard, TeamCard, StandingsTable…) |
| `lib` | konfigurace, validace, české formátování data/času, slug, autorizace, SEO pomocné funkce |
| `data-access` | malé serverové query/command moduly, nikoliv obecný „repository framework“ |
| `supabase` | klienti podle běhového kontextu, migrace, RLS policy a seed pouze s testovacími daty |

Tato struktura je doporučená, nikoli nyní vytvářená. F1 ji musí přizpůsobit skutečně založenému Next.js projektu, aniž by vznikaly paralelní vzory.

### 6.2 Veřejné routy

| URL | Zdroj / účel | Rendering |
|---|---|---|
| `/` | homepage, pečlivě vybrané dynamické bloky | ISR / revalidace po publikaci |
| `/klub`, `/klub/historie`, `/klub/vedeni` | spravované klubové informace a staff | statické/ISR |
| `/kontakt` | centrální kontakty | statické/ISR |
| `/klub/kontakt` | pouze kompatibilní přesměrování | 308 → `/kontakt` |
| `/tymy`, `/tymy/[team-slug]` | aktivní tým / profil a sezónní kontext | ISR, parametr sezóny dle pravidel §6.4 |
| `/hraci`, `/hraci/[player-slug]` | hráči a profil | ISR |
| `/zapasy`, `/zapasy/[match-slug]`, `/zapasy/archiv` | nadcházející, odehrané, detail a archiv | ISR + filtrované serverové čtení |
| `/tabulka` | tabulka pro soutěžní ročník | ISR, revalidace po úpravě |
| `/statistiky` | jen ověřené agregace | ISR; prázdný stav, pokud nejsou data |
| `/novinky`, `/novinky/[article-slug]` | publikované články | ISR + revalidace po publikaci |
| `/novinky/kategorie/[category-slug]` | filtrovaný obsah | ISR |
| `/galerie`, `/galerie/[gallery-slug]` | publikované galerie | ISR; obrázky lazy load |
| `/partneri` | aktivní partneři | ISR |

`/statistiky/hraci` a `/statistiky/tymy` se přidají pouze, když bude ověřený obsah. Nezobrazovat prázdnou navigační stránku jen proto, že existuje ve stromu budoucí struktury.

### 6.3 Admin routy

`/admin/login` je veřejná pouze pro nepřihlášeného uživatele. Vše pod `/admin` vyžaduje platnou session; jednotlivé moduly navíc konkrétní capability. Rámcové routy:

```text
/admin
/admin/articles            /new, /[id]
/admin/teams               /new, /[id]
/admin/players             /new, /[id]
/admin/staff               /new, /[id]
/admin/matches             /new, /[id]
/admin/seasons             /new, /[id]
/admin/competitions        /new, /[id]
/admin/standings           /[competition-season-id]
/admin/statistics
/admin/galleries           /new, /[id]
/admin/media
/admin/partners            /new, /[id]
/admin/events              /new, /[id]
/admin/settings/club       /web, /seo, /social
/admin/users
```

V rutách se pro administraci používají interní identifikátory, protože nejsou veřejným URL ani SEO rozhraním. Veřejné URL používají stabilní slugs.

### 6.4 Pravidla sezónních filtrů a canonical URL

- aktuální sezóna je určena jediným záznamem `seasons.is_current = true`;
- filtrování pracuje se slugem sezóny, nikdy s databázovým ID;
- stránka bez filtru znamená aktuální sezónu a canonical URL nemá query parametr;
- explicitní historický filtr má canonical URL se stabilním parametrem;
- neplatná sezóna vrátí 404 nebo normalizuje URL podle rozhodnutí F4, nikdy neprovede tichý fallback na jinou sezónu;
- použité filtry se nevkládají automaticky do primary navigation.

### 6.5 Rendering, fetching a cache

| Typ obsahu | Strategie | Důvod |
|---|---|---|
| klubové stránky, partneři, články, týmy, hráči, galerie | server component + ISR | SEO, malé množství JavaScriptu, rychlý první render |
| homepage | ISR po publikaci/změně závislého obsahu | aktuální data bez renderu při každé návštěvě |
| zápasy a tabulky | ISR s cílenou invalidací po admin změně; krátký časový fallback | aktuální sportovní informace a nízký počet dotazů |
| veřejné filtry a archiv | server-side `searchParams`, validovaný allowlist | žádné načtení celého archivu do prohlížeče |
| editor, upload, drag pořadí galerie, dialogy | izolované client components | interakce jen tam, kde ji uživatel potřebuje |
| admin seznamy | dynamické serverové čtení s paginací | oprávnění, čerstvá data, nízký objem klientského JS |

Po každé úspěšné změně obsahu invaliduje server pouze dotčené cache tagy/cesty, například článek → jeho detail, seznam novinek a případně homepage. Globální „vymazat vše“ se nepoužije. Žádné cache rozhodnutí nesmí zobrazit draft nebo interní data veřejně.

---

## 7. Database Recommendation

### 7.1 Principy návrhu

1. **Normalizovat vztahy, ne informace.** Výsledek zápasu je jednou v `matches`, nikoliv na homepage, týmu a v článku.
2. **Historii nepřepisovat.** Sezóna, sezónní tým a členství hráče/staffu jsou samostatné časově ukotvené záznamy.
3. **Ne každý pojem je tabulka.** SEO metadata patří k publikovatelnému objektu; role nebo stav jsou kontrolované hodnoty; globální nastavení je singleton. Naopak M:N členství a pořadí galerie potřebují vlastní relační tabulku.
4. **Relační integrita před pohodlným JSON.** Neznámé hodnoty, neplatné skóre, chybějící tým nebo neexistující médium musí blokovat databázová pravidla, ne jen formulář.
5. **Archivace před mazáním.** Historické zápasy, sezóny, týmy, hráči, články a partneři mají stav/archiv, nikoli běžné hard delete.
6. **Veřejnost čte jen publikovaná data.** RLS a serverová datová vrstva nikdy nevydají draft, interní poznámku ani osobní údaje, které nemají být veřejné.

### 7.2 Přehled entit a vztahů

```text
season ──< team_season >── team
                    │  └──< player_team_membership >── player
                    │  └──< team_staff_membership >── staff_member
                    │  └──< match >── opponent
                    │              └── article / gallery
season ──< competition_edition >── competition
competition_edition ──< standing_entry

media_asset ──< gallery_media >── gallery
article / player / team / partner / gallery ── optional cover/photo/logo media_asset
article_category ──< article
partner_tier ──< partner

auth.users ──1 profile ──< user_role >── role
profile ──< audit_log
```

### 7.3 Hlavní doménové entity

| Entita | Účel a nejdůležitější atributy | Vztahy a historická pravidla | Rizika / poznámka |
|---|---|---|---|
| `seasons` | ročník: `name`, `slug`, `starts_on`, `ends_on`, `is_current`, `status` | 1:N k `team_season`, `competition_edition`, statistikám; ucelená historie | DB musí garantovat nanejvýš jednu aktuální sezónu. Sezónu s navázanými daty nelze odstranit. |
| `teams` | trvalá identita týmu/kategorie: `name`, `slug`, `category`, `description`, `status`, výchozí obrázek | 1:N k sezónním účastem; neobsahuje konkrétní soupisku ani aktuální soutěž | Změna názvu/slugu nesmí přepsat historický kontext; slug redirect po veřejné změně. |
| `team_seasons` | konkrétní tým v dané sezóně: `team_id`, `season_id`, `name_override`, `description`, `image_media_id`, `is_active`, `display_order` | spojení tým–sezóna; má hráče, staff, zápasy a soutěžní účasti | Unikát `team_id + season_id`. Pokud klub nasazuje stejnou kategorii vícekrát, přidat kontrolovaný `variant`; nyní neimplementovat bez reálné potřeby. |
| `players` | stabilní profil: `first_name`, `last_name`, `display_name`, `slug`, `photo_media_id`, `bio`, `publication_status` | 1:N k `player_team_memberships`, statistikám a případně match eventům | Neshromažďovat datum narození, adresu, telefon, zdravotní údaje ani jiné údaje bez schváleného účelu. Profil je možné archivovat. |
| `player_team_memberships` | příslušnost hráče ke konkrétnímu `team_season`: `player_id`, `team_season_id`, `jersey_number`, `position`, `display_order`, `starts_on`, `ends_on`, `status` | zachovává přestupy a historickou soupisku | Překryvy aktivních členství se musí validovat; stejné číslo dresu je nejvýše unikátní v aktivní soupisce jednoho `team_season`. |
| `staff_members` | profil trenéra/staffu: `name`, `slug` pokud je veřejný profil potřeba, fotka, bio, `status` | M:N přes `team_staff_memberships` | Veřejné kontakty pouze po výslovném schválení; role není volný text bez kontroly. |
| `team_staff_memberships` | role staffu v sezónním týmu: `staff_id`, `team_season_id`, `role`, `display_order`, časové meze | historie staffu stejně jako u hráče | Jeden člověk smí být u více týmů; neklonovat profil. |
| `competitions` | trvalá soutěž: `name`, `organizer`, `category`, `status` | 1:N ke `competition_editions` | Název soutěže se může mezi ročníky změnit; edice může mít vlastní label. |
| `competition_editions` | soutěž v konkrétní sezóně: `competition_id`, `season_id`, `display_name`, `external_id`, `status` | 1:N k tabulce; M:N k `team_season` přes účast | Unikát soutěž–sezóna. Externí ID se připraví jako volitelný atribut, bez API integrace. |
| `competition_team_entries` | účast klubového sezónního týmu v soutěžním ročníku | propojí team detail, zápasy a tabulku | Potřeba i pokud má tým za sezónu více soutěží. |
| `opponents` | soupeři: `name`, `normalized_name`, volitelný znak, `status` | 1:N k zápasům | Nezakládat soupeře jako interní tým. Duplicitám zabrání normalizované jméno a admin výběr existujícího soupeře. |
| `venues` | opakovaná místa: `name`, `address`, volitelně geo údaje | 1:N k zápasům a událostem | Geo souřadnice ani veřejná adresa nejsou nutné v MVP, pokud nejsou schválené. |
| `matches` | autoritativní zápas: `team_season_id`, `opponent_id`, `competition_edition_id`, `venue_id`, `kickoff_at`, `club_side`, `status`, `home_score`, `away_score`, poločas, externí ID, veřejné poznámky | N:1 k týmové sezóně, soupeři, soutěži a sezóně přes ně; 0..1 report článek a 0..N galerie | Nepoužít samostatnou tabulku výsledků. Pokud je `played`, musí být obě skóre nezáporná; pro jiné stavy skóre není veřejně vyhodnoceno. Čas ukládat s časovou zónou. |
| `standing_entries` | řádek tabulky pro `competition_edition`: soupeř/klubový tým, pořadí a statistiky | N:1 k soutěžní edici, odkaz buď na `opponent`, nebo na `team_season` | CHECK: právě jeden typ týmu. `position` a oficiální `points` jsou autoritativní uložené hodnoty; `goal_difference` generuje DB jako `goals_for - goals_against`. Ruční tabulka je jediná MVP strategie. |
| `player_season_statistics` | omezené ověřené agregáty: hráč, team_season, appearances, starts, minutes, goals, assists, cards, clean_sheets | 1 řádek na hráč–team_season; později může být odvozen z eventů | Vytvořit až když klub skutečně vede spolehlivý zdroj. Nesmí předstírat přesnost. |
| `team_season_statistics` | pouze ověřené agregáty týmu za sezónu | N:1 k `team_season`; preferované odvození ze zápasů/tabulky | Nesmí být druhým ručně spravovaným zdrojem výsledků. Pokud jde hodnotu bezpečně odvodit z autoritativních dat, implementuje se jako výpočet/view, nikoliv duplicita. |
| `articles` | redakční obsah: `title`, `slug`, `excerpt`, `body`, `status`, `published_at`, `author_profile_id`, `category_id`, cover, meta data, volitelný `team_id`, `match_id`, `gallery_id` | N:1 category/author; volitelné kontextové vazby | Obsah vyžaduje sanitizovaný strukturovaný editor, ne neomezené HTML. `published_at` je povinné při publikaci. |
| `article_categories` | adminem konfigurovatelná kategorie: název, slug, pořadí, aktivita | 1:N články | Slug je jedinečný a veřejný; deaktivace nesmaže články. |
| `galleries` | album: `title`, `slug`, `description`, `published_at`, `status`, `cover_media_id`, volitelný tým/zápas | 1:N k `gallery_media`; kontextové vazby | Cover musí být buď položka galerie, nebo explicitně schválené médium. Při změně slugu řešit redirect. |
| `gallery_media` | pořadí a alternativní text konkrétního média v galerii: `gallery_id`, `media_id`, `display_order`, `alt_text` | M:N gallery–media s pořadím | Neodstraňovat médium, které je stále referencované; reference kontroluje DB i CMS. |
| `media_assets` | centrální evidence souboru: bucket/path, původní název, MIME, velikost, rozměry, `alt_text`, stav, uploader | referencováno FK z profilů, coverů, galerijních položek a partnerů | Storage cesta není veřejný identifikátor. Originál a varianty musí mít vztah/prefix; přístup přes policy a optimalizované URL. |
| `partner_tiers` | konfigurovatelná hierarchie partnerů: název, slug, pořadí | 1:N partners | Nehardcodovat obchodní stupně do frontendu. |
| `partners` | název, tier, logo, URL, popis, pořadí, `is_active` | N:1 tier a media asset | Validovat URL a nezkreslovat logo. Deaktivace zachovává historii. |
| `events` | pouze nezápasové události: název, popis, čas, místo, tým, obrázek, status | N:1 volitelný team/venue/media | Zápas se sem nikdy nekopíruje. Nejasný typ události je důvod k upřesnění, ne k další tabulce. |
| `club_pages` | řízené klubové textové stránky (`about`, `history`) a jejich SEO: slug/key, title, body, status, meta | především 1 záznam na povolený typ stránky | Nejde o page builder: povolené klíče a struktura jsou fixní. |
| `site_settings` | singleton: oficiální název, výchozí metadata, kontakt, sociální odkazy, favicon, omezené homepage featured odkazy | 1:1 logicky za klub | DB constraint zaručí jediný řádek. Obrazová a kontaktní data se neduplikuji v `club_pages`. |
| `redirects` | starý slug → cílová interní cesta, typ přesměrování | podpora stability URL | Slouží jen po změně publikovaného slugu; zakázat řetězení a smyčky. |
| `profiles`, `roles`, `user_roles` | profil Auth uživatele a capability role | `profiles.id = auth.users.id`; M:N role | Neukládat heslo ani tokens mimo Supabase Auth. Počáteční tři role viz §9. |
| `audit_log` | neměnná provozní stopa změn | actor → profil, resource type/id, action, čas, bezpečné metadata | Bez celých textů článků, hesel, tokenů, IP a zbytečných osobních údajů. |

### 7.4 Klíčové integritní podmínky

| Oblast | Pravidlo |
|---|---|
| Sezóny | maximálně jedna `is_current`; `start < end`; nelze hard-delete při existujících vazbách |
| Slugs | unikátní v rámci daného veřejného typu; normalizované na lowercase ASCII; publikovaná změna zakládá redirect |
| Team history | `team_season` je unikátní kombinace týmu a sezóny; membership je časově omezené a archivovatelné |
| Match | povinný interní sezónní tým a soupeř; datum; stav z uzavřeného seznamu; validní skóre pouze při odehraném stavu |
| Tabulka | jeden `standing_entry` na tým a soutěžní edici; exactly-one check pro interní tým/soupeře; počítané hodnoty se nepřepisují ručně |
| Publikace | veřejně čitelné jen `published` a datum nejpozději nyní; draft/archiv zůstává neveřejný |
| Média | whitelist MIME/velikosti/rozměrů; `media_asset` nelze smazat při existující FK; mazání z galerie není mazání assetu |
| Nastavení | `site_settings` singleton; konfigurovatelné featured položky musí odkazovat na publikovaný/aktivní objekt |
| Účet | uživatel bez aktivní role se nedostane do admin operace ani přímým požadavkem |

### 7.5 Doporučené indexy

- všechny cizí klíče a slugs;
- `matches(team_season_id, kickoff_at desc)`, `matches(status, kickoff_at)` a `matches(competition_edition_id, kickoff_at)`;
- `articles(status, published_at desc)`, `articles(category_id, published_at desc)`;
- `player_team_memberships(team_season_id, status, display_order)`;
- `standing_entries(competition_edition_id, position)`;
- `galleries(status, published_at desc)`, `gallery_media(gallery_id, display_order)`;
- `media_assets(created_at desc)` a admin-only vyhledávací index nad názvem/title;
- `audit_log(resource_type, resource_id, created_at desc)`.

Indexy jsou návrh pro očekávané dotazy. F2 musí ověřit plán skutečných dotazů a nepřidávat index jen „pro jistotu“.

### 7.6 Proč tento model není zbytečně složitý

| Nezavádět nyní | Důvod |
|---|---|
| samostatnou entitu `result` | výsledek patří přirozeně k zápasu |
| tabulku pro každou statistiku (góly, karty, minuty) | pro MVP stačí jeden ověřený sezónní agregát; event log až při reálném sběru |
| univerzální content blocks/page builder | články potřebují omezený editor, klubové stránky řízený obsah |
| obecný polymorfní `entity_links` | zhoršil by FK integritu a bezpečné mazání |
| tabulku „homepage section“ pro každý pixel | featured reference v `site_settings` pokryjí schválené potřeby |
| model pro externí sportovní poskytovatele | ponechat `external_id` a export/import boundary, ale nezavádět API před výběrem zdroje |

### 7.7 Závazný view model zápasu

Databáze ukládá zápas přes interní `team_season`, `opponent`, `club_side`, `home_score` a `away_score`. Veřejný frontend tuto kombinaci **nesmí samostatně interpretovat**. Ve F2 proto vznikne konzistentní doménový/view model `MatchPresentation`, který jediným způsobem připraví data pro web a CMS náhled:

| Pole `MatchPresentation` | Zdroj / význam |
|---|---|
| `homeTeam` | prezentovaný domácí tým podle `club_side` a vazeb `team_season`/`opponent` |
| `awayTeam` | prezentovaný hostující tým podle `club_side` a vazeb `team_season`/`opponent` |
| `homeScore` | `matches.home_score`; pouze pokud je výsledek veřejně platný |
| `awayScore` | `matches.away_score`; pouze pokud je výsledek veřejně platný |
| `clubSide` | uložená hodnota `home` nebo `away`; nesmí se odhadovat z názvu týmu |
| `result` | stavově bezpečná prezentace výsledku odvozená z `status` a skóre, včetně korektního prázdného/odloženého stavu |

Tento model neznamená novou databázovou entitu ani API. Je to závazný doménový kontrakt mezi datovou vrstvou a UI, který zabrání rozdílnému výkladu domácí/hostující strany na homepage, kartě, detailu a v administraci.

---

## 8. Media and storage architecture

### 8.1 Bucket a přístupový model

| Bucket / oblast | Viditelnost | Obsah | Pravidlo |
|---|---|---|---|
| `club-public` | privátní | optimalizované webové varianty fotografií, log a coverů | public a admin UI používají autorizované aplikační endpointy; žádné přímé anon/authenticated Storage URL |
| `club-originals` | privátní | původní uploady pro archiv a reprocesing | pouze oprávněný administrátor; nikdy přímo nevkládat do public HTML |
| `club-private` | privátní, pouze pokud vznikne nutná potřeba | neveřejné exporty či pracovní podklady | nevytvářet, dokud nebude konkrétní účel |

Originální soubor se po serverově autorizovaném uploadu ověří a dostane evidenci `media_asset`. Z něj vzniknou pojmenované varianty pro potřebné použití (např. thumbnail, karta, široký cover). Veřejné varianty se poskytují přes `/api/media/public/{id}`: endpoint nejprve ověří aktuální publikaci a práva přes veřejný RLS klient, potom čte bajty serverovým klientem a odpovídá `no-store`. Admin náhled zůstává za capability kontrolou a používá serverový endpoint. Z rolí `anon` ani `authenticated` se objekt přímo nestahuje; `service_role` se nikdy neposílá klientovi. Přesné rozměry, limit souboru a transformační mechanismus jsou úkol F2, protože musí vycházet z vybraného řešení a skutečných klubových fotoaparátů.

> Před přechodem historického bucketu z public na private je nutné vyprázdnit Supabase Storage CDN cache. Propagace cache purge může trvat až 60 sekund a nevyčistí prohlížečové ani již stažené kopie; uploady proto používají nulové `cacheControl` a aplikační endpointy vracejí `no-store`. Cache purge a kontrola starých přímých URL jsou hosted release gates, ne lokální ověření.

### 8.2 Povinná pravidla uploadu

- povolit jen předem schválené rastrové formáty a SVG pouze pro důvěryhodná loga po samostatné sanitizaci;
- ověřit MIME, signaturu souboru, velikost a obrazové rozměry na serveru, ne jen podle přípony;
- server určí cestu a název (`uuid`/neodhadnutelný klíč); původní název je jen metadata;
- upload i mazání vyžadují capability `media.manage` a Storage policy;
- odstranit EXIF/GPS metadata z veřejných variant, pokud nemají schválený účel;
- vyžadovat smysluplný alt text pro informativní obrázek; u dekorativního případu explicitně označit dekorativní použití;
- před mazáním ukázat seznam vazeb a nabídnout odpojení/náhradu. Hard delete teprve pro nepoužitý asset a oprávněného Super Administratora.

### 8.3 Licence, autenticita a soukromí

Media Library musí evidovat zdroj/poznámku o oprávnění k použití, není-li soubor evidentně ve vlastnictví klubu. Brand dokument upřednostňuje skutečnou klubovou fotografii. U hráčů a zejména mládeže je nutné schválit publikační pravidla a informační text. GDPR vyžaduje zákonný důvod, transparentnost a přiměřené zabezpečení zpracování; nejde o automatický technický checkbox. [GDPR, čl. 5, 6 a 13](https://eur-lex.europa.eu/eli/reg/2016/679/)

---

## 9. Authentication, authorization and admin architecture

### 9.1 Přihlášení a session

- Supabase Auth je jediný systém pro přihlášení administrátorů.
- V MVP se použije e-mail + heslo a bezpečný reset hesla; žádné vlastní ukládání hesel.
- Aktuální přihlášení probíhá přes Next.js server action a Supabase SSR proxy; session cookies jsou `HttpOnly`, `Secure` v produkci, `SameSite=Lax` a `Path=/`. Token se nevystavuje do URL, local storage ani logu. `HttpOnly=false` je přípustné pouze pro explicitní browser client, který sám spravuje relaci; nyní nemá aplikační call site.
- Middleware/layout smí přesměrovat nepřihlášeného návštěvníka z `/admin`, ale definitivní ověření role probíhá v serverové operaci a RLS.
- Pozvánku uživatele, deaktivaci a změnu role může provést pouze Super Administrator přes serverový endpoint; service-role klíč se pro tento úzký účel nikdy neposílá do prohlížeče.
- Volitelné MFA se posoudí před produkcí podle počtu a citlivosti účtů. Pro Super Administrátora je doporučené, pokud jej zvolený poskytovatel a provozní schopnost klubu podporují.

### 9.2 Role a capabilities

**RESOLVED — OQ-04:** Role se modelují jako explicitní capabilities, ne jako podmínky v UI. Závazný bezpečnostní řetězec je `Authentication → User Profile → Role → Capability → Server authorization → RLS`. Počet účtů může být malý, ale tento model zabraňuje budoucímu přepisování oprávnění. Schování tlačítka nikdy není bezpečnostní mechanismus.

| Capability | Super Administrator | Content Administrator | Sports Administrator |
|---|:---:|:---:|:---:|
| `dashboard.read` | ✓ | ✓ | ✓ |
| články, kategorie, klubové stránky | ✓ | create/read/update/publish/archive | read |
| galerie a media | ✓ | manage | read |
| partneři, události, homepage highlights | ✓ | manage | read |
| týmy, staff, hráči, sezóny, soutěže | ✓ | read | manage |
| zápasy, tabulky, ověřené statistiky | ✓ | read | manage |
| site settings a SEO výchozí hodnoty | ✓ | omezeně dle explicitní capability | read |
| uživatelé, role, redirecty | ✓ | — | — |
| hard delete / citlivé operace | ✓ | — | — |

`manage` znamená create, read, update, archivaci a publikaci v doméně, kde to workflow dovoluje. Nastavení přesných capabilities se zaznamená v F2 před vznikem RLS policies. Nezakládat uživatelské vlastnictví článků jako dodatečné omezení, dokud klub skutečně nepotřebuje redakční workflow více autorů.

### 9.3 RLS a database permissions

1. **RLS je zapnuté na všech aplikačních tabulkách i Storage bucketech.**
2. Anonymní čtení je explicitně omezeno na řádky, které jsou současně publikované/aktivní a bezpečné pro veřejnost.
3. Přihlášený uživatel nemá automaticky právo zápisu. Policy volá bezpečnou pomocnou DB funkci typu `has_capability(auth.uid(), 'matches.manage')`.
4. Zápis souvisejících tabulek (např. `gallery_media`) ověřuje capability rodičovského modulu, ne jen existenci session.
5. `profiles`, role, audit a privátní metadata nejsou veřejně čitelné. Uživatelský profil čte jen samotný uživatel a Super Administrator v nezbytném rozsahu.
6. Service role klíč je pouze serverový secret. Běžné CMS CRUD příkazy mají pracovat s uživatelskou session, aby RLS sloužilo jako druhá ochranná linie.
7. Každá policy získá automatizovaný pozitivní i negativní test: anonym, Content Admin, Sports Admin a Super Admin.

### 9.4 CMS moduly a MVP hranice

| Modul | MVP rozsah | Poznámka |
|---|---|---|
| Dashboard | další zápas, poslední výsledek, koncepty, poslední aktivita, rychlé akce, užitečná varování | bez falešné analytiky |
| Články | seznam, filtr, koncept, editace, preview, publikace, archiv, kategorie, SEO fallback | plánování publikace až později |
| Týmy + sezóny + soutěže | trvalý tým, sezónní profil, přiřazení soutěže | nelze oddělit od korektních zápasů |
| Hráči + staff | profily, historické členství, soupiska, fotografie | jen schválené osobní údaje |
| Zápasy + tabulky | fixture, stav, výsledek, report/gallery vztah; ruční tabulka s výpočty | žádný externí sync |
| Statistiky | jen ověřené základní agregáty nebo jasný empty state | detailní zápasové eventy nejsou MVP |
| Média + galerie | upload, reuse, alt text, cover, pořadí, bezpečné mazání | bulk upload až pokud bude přiměřeně jednoduchý |
| Partneři + events | aktivita, pořadí, tier; nezápasová událost | event nesmí duplikovat match |
| Club + settings | kontakty, sociální sítě, výchozí SEO, omezené featured hodnoty | bez drag-and-drop builderu |
| Users + audit | pozvání, role, deaktivace; minimální trace významných změn | jen Super Admin |

### 9.5 CMS workflow a použitelnost

- Formulář je rozdělen na „základní údaje“, „vztahy“, „média“, „SEO“ a „nebezpečné akce“. Povinné pole a očekávaný formát jsou viditelné před uložením.
- Ukládání nabízí jen logické akce: `Uložit koncept`, `Uložit`, `Publikovat`, `Archivovat`; hard delete je oddělený, potvrzený a vzácný.
- Všechny seznamy mají serverovou paginaci, primární vyhledávání a pouze smysluplné filtry.
- Po úspěchu se zobrazí krátké české potvrzení; po chybě srozumitelná opravitelná informace. Technický detail patří do logu.
- Dlouhý článek a složité formuláře dostanou varování před opuštěním s neuloženými změnami.
- Preview neobchází RLS: zobrazuje koncept pouze ověřenému oprávněnému uživateli nebo přes krátkodobý, odvolatelný, nepředvídatelný token, pokud bude tato varianta vůbec nutná.

---

## 10. Public website, component architecture and design-system implementation

### 10.1 Veřejný web proti `Website_Structure.md`

Navržené routy zachovávají primární navigaci `DOMŮ / KLUB / TÝMY / ZÁPASY / TABULKA / STATISTIKY / NOVINKY / GALERIE / PARTNEŘI / KONTAKT`. Záznamy hráčů a detailní stránky jsou dostupné kontextově, nikoli jako další položka primary navigation. Tím se přesně drží princip stručné navigace.

Každý dynamický veřejný blok má následující jediný administrativní zdroj:

| Veřejný prvek | Autoritativní data | Poznámka |
|---|---|---|
| next match / latest result | `matches` | seřazení podle stavu a času; žádná ruční homepage kopie |
| current standings | `standing_entries` + `competition_edition` | pro aktuální relevantní tým/soutěž z řízeného nastavení |
| latest news / featured article | `articles` + volitelná featured reference | publikované články, nepřepisovat ručním textem |
| upcoming events | `events` | pouze nezápasové události |
| team squad / staff | časově platná membership | profil nepřepisuje minulou sezonu |
| gallery preview/detail | `galleries`, `gallery_media`, `media_assets` | publikované album, lazy obrázky |
| partners | `partners`, `partner_tiers` | aktivní řazení podle tier/pořadí |
| contact/social | `site_settings` | jediný kontakt pro `/kontakt`, footer a klubový kontext |

### 10.2 Vrstvy komponent

| Vrstva | Příklady | Pravidlo |
|---|---|---|
| Tokens | barvy, typografie, spacing, radius, focus, motion, z-index, container | žádná náhodná opakovaná hodnota v komponentě |
| Primitiva | Button, Link, Input, Select, Dialog, Alert, Badge, Table, Pagination | semantické HTML a přístupný stav jako výchozí |
| Layout | PublicHeader, PublicFooter, AdminShell, PageContainer, Section, Breadcrumbs | nesmí znát doménový SQL model |
| Doménové zobrazování | MatchCard, MatchHeader, TeamCard, PlayerCard, NewsCard, GalleryCard, PartnerCard, StandingsTable | přijímá již validovaná view data, žádné přímé dotazy |
| Stránkové sekce | HomeNextMatch, TeamSquad, ArticleRelatedContent, GalleryGrid | skládají existující komponenty; neklonují jejich vzhled |
| Admin patterns | ResourceList, ResourceForm, RelationPicker, MediaPicker, PublishActions | stejné workflow a validace pro jednotlivé moduly |

Nezavádět univerzální komponentu `Card` se stovkami přepínačů. Společné chování patří do primitiv, ale sportovní karta, článek a partner mají dostat vlastní jasný doménový kontrakt.

### 10.3 Převod Brand Guidelines a Design Systemu

| Zdrojové pravidlo | Implementační rozhodnutí |
|---|---|
| Černá dominuje, zlatá je akcent | CSS tokeny `color.background`, `surface`, `accent`, `text`; zákaz volných hex hodnot mimo token definition |
| Inter, česká diakritika, výkonnost | hostovat/načíst pouze potřebné řezy a subset, používat fallback sans-serif, otestovat dlouhá česká jména |
| 4px spacing scale, 1200–1320px container | spacing/container tokeny; přesná hodnota containeru se potvrdí ve F3 na reálném obsahu |
| Mobile-first a minimálně 44×44px | komponenty navržené od úzkého viewportu; dotykové oblasti neodpovídají nutně jen velikosti ikony |
| Přístupné stavy, pohyb omezený uživatelem | `:focus-visible`, stavové tokeny a `prefers-reduced-motion`; stav nikdy pouze barvou |
| Autentická fotografie, kontrolovaný crop | varianty obrázků mají účelové poměry stran; galerie neřeže důležitý obsah agresivně |
| Admin je produktivní, ne dekorativní | sdílené tokeny a typografie, ale hustší tabulky, méně efektů a desktopová priorita |

### 10.4 Chybové, prázdné a načítací stavy

Každá veřejná a admin doména musí mít definovaný stav „žádná data“, „nenačteno“ a „nepovolená akce“. Prázdné statistiky například vysvětlí, že pro danou sezónu zatím nejsou ověřená data; nesmí simulovat analytiku. Většina veřejných stránek načítací spinner nepotřebuje díky serverovému renderu. Tam, kde se mění filtr nebo admin tabulka, se používá stručný skeleton nebo lokální indikace, nikoliv blokování celé obrazovky.

---

## 11. Security recommendation

### 11.1 Model hrozeb a opatření

| Hrozba | Opatření v návrhu | Ověření před produkcí |
|---|---|---|
| návštěvník upraví data přes přímý požadavek | RLS na tabulkách/storage, serverová capability kontrola, žádný service key v klientu | negativní integrační test pro anon a každou roli |
| přihlášený Content Admin upraví zápas | oddělené capability pro obsah a sportovní data | RLS test + ruční pokus přes admin URL/API |
| zveřejnění draftu či interních údajů | public policy pouze pro publikované/aktivní záznamy, server cache tagy oddělené od admin dat | kontrola anonymní relace a cache po unpublish |
| škodlivý nebo příliš velký soubor | serverová validace signatury/MIME/limitu, policy, privátní originály, bez spustitelných souborů | upload testy pro zakázaný typ, falešnou příponu a limit |
| XSS v článku | omezený strukturovaný editor a serverová sanitizace, žádné raw HTML bez allowlistu | test vložení skriptu/event atributu |
| zneužití formuláře / CSRF | MVP bez kontaktního formuláře; admin mutace přes session, origin/CSRF strategii dle Next.js adapteru a rate limit přihlášení | penetrační checklist F7 |
| únik secretů | `.env` mimo git, serverové proměnné oddělené od `NEXT_PUBLIC_*`, rotace při incidentu | scan repozitáře/CI a kontrola preview proměnných |
| únos admin session | HTTPS, HTTP-only/Secure/SameSite cookies, logout, reset hesla, krátké rozumné session policy, případně MFA | manuální test session a revokace |
| náhodné zničení historie | constraints, archive workflow, reference checks, záloha a obnova | test hard delete a restore drill |

### 11.2 Validace a audit

- Každý vstup se validuje dvakrát: přátelsky v prohlížeči a autoritativně na serveru.
- Servery přijímají jen známá pole; žádné hromadné mapování request body do databáze.
- Texty, slugy, URL, data, skóre, statusy, media references a vztahy používají explicitní schema.
- Chyba validace se vrací česky bez implementačního detailu; detail jde do chráněného logu.
- Významné mutace se zapisují do `audit_log`; záznam obsahuje kdo/co/kdy, nikoliv hesla, celé tokeny nebo zbytečný obsah.
- Rate limiting se týká přihlášení, resetu hesla a budoucího kontaktního formuláře. Pro běžné čtení stránek se spolehne na CDN; další WAF/rate-limit službu nezavádět před zjištěním skutečného problému.

### 11.3 Osobní údaje a soukromí

Technický návrh snižuje objem osobních údajů, ale nenahrazuje právní rozhodnutí klubu. Před naplněním produkce musí klub určit správce údajů, účely, právní základ, dobu uchování, proces pro námitky/žádosti a pravidla pro mládež. Oficiální české metodické stanovisko ÚOOÚ uvádí, že pro sportovní klub může být zveřejnění běžných jmenných údajů hráčů, fotek a výsledků založeno na oprávněném zájmu, avšak nejde o univerzální souhlas pro jakýkoli rozsah dat. [ÚOOÚ pro sportovní kluby](https://uoou.gov.cz/profesional/qa-otazky-a-odpovedi/cinnosti-spolku-sportovnich-klubu-a-obdobnych-zajmovych-sdruzeni)

Následující údaje nejsou součástí MVP bez samostatného schválení: datum narození, adresa, telefon, e-mail hráče/staffu, zdravotní informace, přesná poloha, osobní dokumenty a neveřejné klubové poznámky.

---

## 12. Performance strategy

### 12.1 Výkonnostní zásady

1. Veřejný obsah je primárně server-rendered a cacheovaný; klientský JavaScript dostává jen interaktivní ostrovy.
2. Homepage nenatahuje plný archiv ani plné galerie: načte jen malý, záměrně definovaný počet položek.
3. Dotazy vybírají pouze potřebné sloupce, mají limit/paginaci a index podle filtrů. N+1 dotazy se řeší jedním doménovým dotazem/view, ne prohlížečovou smyčkou.
4. Public obrázky používají velikost pro konkrétní slot, lazy loading pod přehybem, definované rozměry a moderní optimalizovaný formát, pokud jej prohlížeč podporuje.
5. Hero nebo LCP obrázek je jeden cíleně optimalizovaný asset s prioritou; nepreloadovat každou kartu.
6. Tabulky na mobilu necpou deset sloupců do šířky: horizontální scroll s označením nebo přístupná zjednodušená karta podle reálného obsahu.

### 12.2 Datové dotazy a cache

| Oblast | Dotazová strategie | Cache / invalidace |
|---|---|---|
| Homepage | malý počet účelových dotazů: next match, latest played, relevantní tabulka, několik článků/galerií/partnerů | tag homepage + tag dané domény po změně |
| Detail týmu | aktivní/požadovaná `team_season`, omezené výsledky a zápasy, členství, relevantní tabulka | tag team + season + related content |
| Match detail | jeden match a pouze existující vztahy/report/galerie | tag match, po výsledku i team/standings/homepage |
| Archiv/listing | validované filtry, keyset nebo offset pagination podle objemu | krátká ISR cache na veřejné listy |
| Admin | vždy autorizovaný serverový dotaz s paginací | nekacheovat citlivá data napříč session |
| Média | veřejné optimalizované URL s CDN cache; originál nikdy ne | cache key odpovídá neměnné variantě/obsahu |

### 12.3 Měřitelné cíle F7

- žádná chyba kritických public route při anonymním přístupu;
- žádný velký neoptimalizovaný originál jako hero/karta;
- mobilní navigace, tabulka, formulář a galerie zůstávají ovladatelné na běžném telefonu;
- Core Web Vitals se změří na reálném preview s realistickými médii; cíle a rozpočet se schválí ve F7 podle vybraného hostingu, nikoli podle prázdných placeholderů;
- každá admin list route je stránkovaná a nevrací neomezený počet médií/zápasů.

---

## 13. SEO strategy

### 13.1 Povinné SEO základy

| Oblast | Rozhodnutí |
|---|---|
| Metadata | serverově generovaný výchozí title/description z `site_settings`; detailní obsah může použít schválené vlastní SEO hodnoty |
| Canonical | jeden canonical pro veřejnou stránku, viz §6.4; admin, preview, interní filtry a nepublikovaný obsah neindexovat |
| Sitemap | dynamická `sitemap.xml` pouze pro publikované indexovatelné routy: statické stránky, týmové/players profily, matches, articles, galleries, categories podle rozhodnutí |
| Robots | `robots.txt` povolí public web a blokuje `/admin`, preview a interní cesty; nefunguje jako jediná ochrana dat |
| Open Graph | výchozí club image, pro článek/galerii/match preferovat vlastní cover; title/description musí odpovídat veřejnému obsahu |
| Structured data | JSON-LD dle skutečných dat: `SportsOrganization`/`SportsTeam` pro klub, `SportsEvent` pro zápas, `NewsArticle` pro článek, `ImageGallery` kde je vhodné |
| URL | lowercase český slug bez interního ID, redirect po změně publikovaného slugu |
| Hreflang | nevytvářet pro MVP, protože produkt je pouze česky |

### 13.2 Pravidla indexace

- Publish workflow kontroluje, zda má objekt title, validní slug a dostatečný obsah pro veřejný detail.
- Empty state, neexistující filtr, nepublikovaný objekt a preview se neindexují.
- Stránka statistik se indexuje jen tehdy, pokud má skutečný relevantní veřejný obsah.
- Paginované a filtrované výpisy dostanou definovanou strategii canonical/noindex ve F4, aby nevznikaly tisíce téměř stejných URL.
- Rich text článku zachovává sémantickou hierarchii; jediný H1 patří stránce, nikoliv libovolně vloženému obsahu.

---

## 14. Accessibility strategy

Základním cílem je WCAG 2.2 AA pro veřejný web i přiměřeně pro admin. Tento cíl se realizuje během návrhu komponent, ne až automatizovaným auditem na konci.

- sémantické landmarky `header`, `nav`, `main`, `footer`, tabulky s `caption` a správnými hlavičkami;
- jeden H1 na stránku, logická hierarchie nadpisů a čitelné české popisky;
- plně ovladatelná klávesnice, viditelný `focus-visible`, skip link a správné řízení fokusu v dialogu/menu/lightboxu;
- barevný kontrast ověřený pro normální text, velký text, focus a stavové informace; chyba, úspěch ani zápasový status nesmí být sděleny jen barvou;
- formuláře mají viditelný label, popis chyby propojený s polem a nápovědu k formátu;
- obrázek má kvalitní kontextový alt text nebo je explicitně dekorativní; logo má smysluplný název;
- `prefers-reduced-motion` zkrátí/odstraní nepodstatný pohyb;
- mobilní cíle mají přiměřenou dotykovou plochu a obsah nepředpokládá hover;
- admin se testuje na klávesnici včetně relation pickeru, media dialogu, publikování a destruktivních potvrzení.

---

## 15. Deployment, environments, backup and recovery

### 15.1 Prostředí

| Prostředí | Účel | Data a přístupy |
|---|---|---|
| Local development | vývoj F1–F8 | lokální nebo izolovaný vývojový Supabase projekt; pouze syntetická/testovací data |
| Preview | kontrola konkrétní změny před sloučením | vlastní neprodukční proměnné a data; nikdy zápis do produkce |
| Production | veřejný ostrý web | vlastní Supabase projekt, ostrá data, omezený seznam administrátorů, vlastní doména |

Samostatný dlouhodobý staging není v první verzi povinný. Pokud se začne často měnit produkční data nebo více lidí paralelně spravuje obsah, přidá se isolovaný staging projekt — jde však o další provozní náklad a administraci. Preview nikdy nesmí získat produkční service-role secret.

### 15.2 Nasazení

1. Zdrojový kód je v soukromém nebo odpovídajícím řízeném Git repozitáři.
2. Pull request/změna spustí lint, type check, testy a preview deploy.
3. Hlavní větev po úspěšné kontrole nasadí Vercel produkci.
4. Databázové změny se před produkcí aplikují jako verzovaná migrace se schváleným plánem návratu; nikdy manuální ad-hoc změna v dashboardu bez evidence.
5. Proměnné prostředí jsou oddělené po prostředích. Veřejné proměnné obsahují nanejvýš veřejnou URL/anonymní key; serverové secret proměnné nesmí do browser bundle, logu ani screenshotu.
6. Produkční deploy neznamená automatické publikování konceptů; obsahový workflow je nezávislý.

### 15.3 Zálohy a obnova

| Aktivum | Strategie | Cíl obnovy |
|---|---|---|
| PostgreSQL | Supabase Pro denní zálohy se 7denní retencí plus pravidelný ověřený externí export podle provozního runbooku | obnova databáze do definovaného bodu/backup verze |
| Storage originály a public varianty | pravidelný export manifestu + kopie do odděleného neveřejného úložiště; kontrola, že objekt i metadata existují | obnova média i vazby k `media_asset` |
| Zdrojový kód a konfigurace | Git historie, dokumentovaný seznam environment proměnných bez hodnot | redeploy stejné verze bez rekonstrukce z paměti |
| Kritická nastavení / RLS | migrace a policy v repozitáři | opakovatelně vytvořené DB schéma a permissions |

Supabase Pro aktuálně uvádí denní zálohy se sedmidenní retencí; tento rozsah neřeší dlouhodobou havárii ani omylem smazaná média mimo zvolenou retenci, proto je nutný samostatný export a pravidelný restore test. [Supabase Pricing](https://supabase.com/pricing)

**Orientační provozní cíle MVP:** RPO 24 hodin (maximální akceptovatelná ztráta nových dat) a RTO 8 hodin (cílová doba obnovy). Nejsou důvodem k nákupu PITR ani enterprise služeb. Jednou za čtvrtletí se provede dokumentovaný test obnovy v neprodukčním prostředí. Při každém incidentu se rotují dotčené secrets a přezkoumají auditní záznamy.

### 15.4 Monitoring

- Vercel: stav deploye, chyby funkcí, spotřeba a výkonové metriky.
- Supabase: dostupnost databáze, Auth/Storage chyby, využití prostoru, egress a logy.
- Externí jednoduchý uptime monitor může každých několik minut kontrolovat veřejnou homepage a posílat e-mail správci; je doporučený, ale ne nutný pro F1–F6.
- Alerts nastavovat pro neúspěšný deploy, dostupnost, růst storage/egress, chyby uploadu a překročení nákladového limitu.
- Do monitoringu a logů nevkládat těla formulářů, session tokeny nebo veřejně zbytečné osobní údaje.

---

## 16. Cost Recommendation

Ceny jsou orientační k 24. 8. 2026, v USD bez DPH, kurzu, ceny domény a případných usage/seat nákladů. Nejde o garantovanou konečnou měsíční cenu. Je nutné je ověřit bezprostředně před produkčním nákupem a aktivovat rozpočtové limity. Vercel uvádí Pro od 20 USD/měsíc za developer seat včetně 20 USD usage kreditu; Supabase Pro od 25 USD/měsíc pro organizaci, s prvním Micro compute krytým 10 USD kreditem. [Vercel Pricing](https://vercel.com/pricing), [Supabase pricing a compute](https://supabase.com/pricing)

| Kategorie | Služba | Orientační náklad | Doporučení |
|---|---|---:|---|
| Required | Vercel Pro | 20 USD/měsíc × počet developer seatů | produkční hostování a deploy; Hobby je jen pro osobní nekomerční použití |
| Required | Supabase Pro | od 25 USD/měsíc | produkční PostgreSQL, Auth, Storage, 7denní backup; nastavit spend cap |
| Required | Doména | obvykle jednotky až nižší desítky EUR/rok | koupit/obnovit u důvěryhodného registrátora; cena závisí na TLD a smlouvě |
| Required | Provozní minimum celkem | **přibližně od 45 USD/měsíc + doména** | bez DPH a domény; bez případných usage/seat nákladů; není garantovaná konečná cena |
| Recommended | Externí záloha medií | dle zvoleného úložiště a objemu | potřebná pro skutečnou recovery strategii; nejprve určit velikost médií |
| Recommended | Uptime alert | 0–nízké jednotky USD/měsíc | včasná informace při výpadku |
| Recommended | Error monitoring | free tier nebo nízký placený tarif | až po ověření, že standardní logy nestačí; anonymizovat data |
| Optional / future | Samostatný staging Supabase compute | od nákladů dalšího projektu | až při paralelním vývoji / potřebě realistických testů |
| Post-MVP only | Point-in-time recovery | aktuálně od 100 USD/měsíc za 7 dní | výslovně není součástí MVP a nesmí být pořízeno kvůli orientačnímu RPO/RTO |
| Optional / future | Externí sports API, newsletter, analytics, social publishing | neurčeno | schválit až s konkrétním use case, vlastníkem a limity |

Supabase Pro má podle aktuálního ceníku 8 GB databázového místa na projekt, 100 GB Storage a 250 GB egress/cached egress v zahrnuté kvótě; nadlimitní přenos a storage se účtují. Měsíčně proto kontrolovat zejména fotografie a egress. [Supabase billing](https://supabase.com/docs/guides/platform/billing-on-supabase)

---

## 17. Main technical risks

| Riziko | Pravděpodobnost | Dopad | Doporučené opatření |
|---|---|---|---|
| Rozšiřování schváleného MVP CMS během implementace | střední | vysoký | držet finální MVP scope; detailní statistiky, automatická synchronizace a API jsou post-MVP |
| Přepisování týmů a hráčů při nové sezóně | střední | vysoký | od F2 používat `team_season` a časové membership; zákaz přímého přepsání historie |
| Chybný výsledek nebo tabulka na veřejném webu | střední | vysoký reputační | jeden zdroj `matches`, validace skóre, audit log, publish/confirm UI a revalidation |
| Neoprávněná změna dat přes API/Storage | střední | vysoký | RLS, capability policies, serverové ověření, negativní testy rolí, žádný service key v klientu |
| Zveřejnění nevhodných osobních údajů/fotek mládeže | střední | vysoký | datová minimalizace, schválené publikační pravidlo, evidence oprávnění a snadná archivace/stažení |
| Náklady rostou kvůli originálním fotografiím | střední | střední až vysoký | privátní originály, optimalizované varianty, kvóty/alerty, pravidelný audit velikosti |
| Nevyhovující kontrast/ovladatelnost tmavého designu | střední | střední | design token matrix, WCAG testy s klávesnicí a reálným obsahem již ve F3 |
| Nekvalitní nebo chybějící reálný obsah před launch | vysoká | vysoký | obsahový checklist F6, nejdříve schválená data a média; nedoplňovat je smyšlenkami |
| Ztráta databáze nebo medií | nízká až střední | vysoký | Pro backup + externí export + čtvrtletní restore drill + runbook |
| Vendor změna cen/limitů | střední | střední | spend cap, měsíční revize, PostgreSQL export a storage manifest, žádné kritické proprietární rozšíření |
| Budoucí sportovní API nemá kvalitní data/licenci | střední | střední | manuální data zůstávají autoritativní; integrační adapter až po výběru poskytovatele a zkušebním importu |

---

## 18. Open Questions

### 18.1 RESOLVED — schválená rozhodnutí OQ-01 až OQ-07

| ID | Schválené rozhodnutí | Závazný dopad |
|---|---|---|
| OQ-01 | `RESOLVED` — samostatná route `/vysledky` nevznikne. | Výsledky jsou blok `/zapasy`; `matches` je jediný autoritativní zdroj a neexistuje entita/tabulka `results`. |
| OQ-02 | `RESOLVED` — jediná obsahová stránka kontaktu je `/kontakt`. | `/klub/kontakt` případně vrací 308 redirect; nevznikají duplicitní kontaktní data. |
| OQ-03 | `RESOLVED` — finální MVP CMS obsahuje core i sports dependencies. | Dashboard, Articles, Teams, Players, Matches, Media, Galleries, Partners, Club Settings, Seasons, Competitions, Staff, Standings a Events. Statistiky jen základní a ověřené. |
| OQ-04 | `RESOLVED` — role jsou Super Administrator, Content Administrator a Sports Administrator. | Capability-based authorization se vynucuje serverově i přes RLS; UI není bezpečnostní hranice. |
| OQ-05 | `RESOLVED` — MVP dodržuje datovou minimalizaci hráčů a staffu. | Citlivé a nadbytečné údaje jsou mimo scope; před produkčním naplněním mládeže existuje konkrétní publikační proces. |
| OQ-06 | `RESOLVED` — architektura čeká na finální assety před F3. | Bez náhradního/fake loga; před F3 musí být primární SVG, potřebné varianty, ochranná zóna a font/licenční informace. |
| OQ-07 | `RESOLVED` — MVP používá ručně spravované, databázově validované tabulky. | Bez externího sportovního API, automatické synchronizace a event-based statistik; odvoditelné hodnoty se nevedou duplicitně. |

### 18.2 Skutečně otevřené provozní otázky

| ID | Otázka k rozhodnutí klubu | Proč je nutná | Doporučený postup |
|---|---|---|---|
| OQ-08 | Kdo bude schvalovat/publikovat obsah a jak rychle se mají měnit výsledky? | Určuje workflow, cache a odpovědnost. | Každý oprávněný editor publikuje ve své doméně; změna cíleně invaliduje veřejnou cache okamžitě. |
| OQ-09 | Je na MVP nutný kontaktní formulář? | Bez mailboxu, retence a antispamu je rizikový. | Ne; zobrazit schválené kontakt údaje. |
| OQ-10 | Je produkční doména již vlastněna a kdo spravuje DNS? | Nutné pro launch, SSL, e-mail/recovery a přesměrování. | Zjistit před F9; přístup omezit na pověřené osoby. |
| OQ-11 | Jaká je očekávaná velikost/frekvence foto uploadů? | Ovlivní transformace, storage, backup a měsíční náklady. | Změřit vzorek reálných médií ve F2/F6. |
| OQ-12 | Jsou vyžadovány právní stránky (privacy/cookies/imprint) a analytika? | Dokumentace je neurčuje, ale může jít o zákonnou/provozní povinnost. | Žádnou analytiku/cookies nenasazovat bez schváleného účelu; právní text poskytne klub/právní konzultace. |
| OQ-13 | Jaká je schválená retence a okruh přístupu k `audit_log`? | Architektura definuje minimální záznamy, ale dosud není potvrzena provozní retence. | Před F5 potvrdit 24 měsíců jako výchozí návrh nebo jej změnit podle provozního/právního posouzení. |

---

## 19. Implementation Quality Gate

Žádná budoucí fáze není dokončena jen proto, že „kód funguje“. Každá fáze musí mít doloženo:

- dokončený implementační rozsah schválený pro danou fázi;
- `lint`, `typecheck` a produkční `build` bez chyb;
- relevantní automatizované testy podle změněné oblasti;
- bezpečnostní kontroly odpovídající fázi (např. RLS/role ve F2 a F5, upload policy u médií, secret scan při CI);
- splněná acceptance criteria fáze;
- stručnou dokumentaci změn, rozhodnutí a ověření.

Další fáze nezačne, dokud předchozí fáze nesplní acceptance criteria nebo výjimka není výslovně schválena a zaznamenána. Quality Gate je závazný pro F1 až F9.

---

## 20. Implementation roadmap

| Fáze | Objective | Úkoly | Závislosti | Rizika | Acceptance criteria |
|---|---|---|---|---|---|
| F0 — Audit & Architecture | Schválit společný technický směr. | Tento audit, mapping, DB, bezpečnost, náklady, otevřené otázky. | Všech 6 dokumentů. | Skryté rozhodnutí, scope creep. | `TECHNICAL_ARCHITECTURE.md` je ve verzi 1.1 se stavem `APPROVED`; OQ-01 až OQ-07 jsou `RESOLVED`. |
| F1 — Project Foundation | Připravit opakovatelný bezpečný základ. | Next.js/TS setup, repozitář, env schema, lint/format/typecheck, test baseline, CI, README, rozhodnutí verzí. | Schválené F0. | Předčasná knihovna/struktura. | Lokální start, CI green, žádný secret v git, popsané prostředí. |
| F2 — Database & Backend | Založit autoritativní data a bezpečnost. | Migrace entit, constraints/indexy, Auth/profile/role, RLS, Storage buckets/policies, `MatchPresentation`, seed pouze syntetických test dat, datová vrstva. | F1, schválená OQ-03/04/05/07. | Chybná historie, RLS bypass, media policy. | Testy pro vztahy, role a anon přístup; žádný draft neveřejný; změna zápasu se nezdvojuje ani nemění domácí/hostující výklad. |
| F3 — Design System Implementation | Převést schválený systém na přístupné tokeny a základ UI. | Font, color/semantic tokeny, layout, primitives, states, public/admin shell, mobile a contrast QA. | F1, dodané brand assets dle resolved OQ-06. | Neověřený kontrast, příliš dekorativní admin. | Tokeny použité konzistentně, keyboard/focus a responsive základ funkční na reálném textu. |
| F4 — Public Website | Dodat úplný veřejný MVP nad reálnou strukturou. | Routy, homepage, klub, týmy/hráči, zápasy/tabulka, novinky, galerie, partneři, kontakt, empty/error stavy. | F2 + F3; OQ-09 pouze pokud by klub výslovně schválil formulář. | Duplicita dat, velké obrázky, prázdné data. | Každý schválený public route je serverově indexovatelný a čte jeden zdroj dat. |
| F5 — Admin / CMS | Umožnit bezpečnou běžnou správu bez programování. | Auth UI, dashboard, priority moduly, formuláře, preview, media workflow, role, audit, archive. | F2 + F3 + jasný MVP scope. | Složitý workflow, přímé obcházení oprávnění. | Content/Sports/Super role projdou scénáři; publikace se projeví veřejně, destruktivní akce jsou bezpečné. |
| F6 — Content & Integration | Naplnit a propojit schválený reálný obsah. | Import/ruční vložení ověřených dat, media metadata, vazby, redirects, homepage highlights, obsahová QA. | F4 + F5, publikační proces, dodané assets; OQ-08/11. | Vymyšlená data, právně nevyhovující média. | Žádná placeholdrová „skutečná“ data, všechny aktivní public bloky mají schválené zdroje. |
| F7 — Quality | Zpevnit výkon, SEO, bezpečnost a přístupnost. | CWV měření, image audit, SEO/structured data, RLS negative tests, a11y, responsive, logging/monitoring, backup runbook. | F4–F6. | Optimalizace bez reálných medií, skrytý auth bug. | Schválené test reporty, metadata/sitemap/robots, restore plán a alerty jsou ověřené. |
| F8 — Testing | Provést regresní a acceptance test před launch. | Funkční flow, edge cases, role matrix, mobil/tablet/desktop, content review, recovery rehearsal. | F7. | Chybějící scenáře nebo přístup. | Všechny kritické scénáře pass nebo mají výslovně schválenou výjimku. |
| F9 — Production Deployment | Bezpečně spustit ostrý provoz. | Doména/DNS, production env, deploy, záloha před launch, monitoring, smoke test, dokumentace předání. | F8, OQ-10/12/13. | DNS/secret chyba, nejasné vlastnictví služeb. | HTTPS, public/admin smoke test, restore kontakt/runbook a ownership služeb potvrzeny. |

---

## 21. F0 acceptance criteria a finální shrnutí

F0 je dokončena: dokument je ve verzi 1.1 se stavem `APPROVED` a je závaznou technickou source of truth. OQ-01 až OQ-07 jsou uzavřené. Zbývající OQ-08 až OQ-13 jsou provozní rozhodnutí; neblokují přípravu F1, ale musí být uzavřena před dotčenou implementační nebo produkční fází.

### 21.1 Critical Findings

- Nejdůležitější datové riziko — sezónní historie týmů a hráčů — řeší schválený model `team_season` a membership, nikoli přepisování záznamů.
- Rozsah MVP CMS je nyní uzavřen: obsahuje i nezbytné sportovní moduly; statistiky zůstávají omezené na ověřená data.
- Výsledky i kontakt mají jeden zdroj a jednu obsahovou cestu. Nevznikne duplicita `/vysledky` ani druhý kontaktní obsah.
- Datová minimalizace a publikační proces chrání hráče/staff; konkrétní pravidlo pro mládež je povinný provozní vstup před naplněním reálného obsahu.
- Brand assety jsou explicitní vstup pro F3, nikoli důvod k tvorbě náhradních aktiv nebo změně architektury.

### 21.2 Architecture Recommendation

Jeden full-stack Next.js projekt, Supabase pro PostgreSQL/Auth/Storage, Vercel pro hosting a GitHub pro zdrojový kód/CI. Bez dalšího CMS, samostatného backendu, mikroservis, Redis, GraphQL, realtime nebo externí sportovní integrace v MVP.

### 21.3 Database Recommendation

Relační model se sezónou, trvalým týmem, sezónním týmem, historickými přiřazeními hráče/staffu, jediným zápasem s výsledkem a oddělenou evidencí médií. `MatchPresentation` je závazný doménový kontrakt pro jednotný výklad domácí/hostující strany. Použít FK, controlled statusy, indexy, RLS a archivaci.

### 21.4 CMS Recommendation

CMS v `/admin` se třemi rolemi a capability politikami. MVP obsahuje Dashboard, Articles, Teams, Players, Matches, Media, Galleries, Partners, Club Settings, Seasons, Competitions, Staff, Standings a Events. Detailní statistiky, automatická synchronizace a externí API jsou post-MVP.

### 21.5 Security Recommendation

Supabase Auth, HTTP-only sessions, RLS na každé tabulce/bucketu, serverová validace, bezpečné uploady, rozdělené secrets a testy zamítnutého přístupu. Service role pouze na serveru a jen pro úzké systémové úkony. Přístup je vždy `authentication → profile → role → capability → server authorization → RLS`.

### 21.6 Performance Recommendation

ISR/server rendering pro public obsah, cílená invalidace po CMS změně, paginované dotazy, minimalizovaný client JS a optimalizované media varianty. Originály jsou privátní v `club-originals`; `club-public` je také privátní a public web používá pouze optimalizované varianty zprostředkované aplikačním endpointem s kontrolou aktuálních práv. Veřejné media response se neukládají do Next/Vercel cache ani do browser cache.

### 21.7 Cost Recommendation

Orientační základní produkční náklad je přibližně od 45 USD/měsíc bez DPH, domény a případných usage/seat nákladů. Před nákupem se ověří aktuální ceník a nastaví spend cap; nejde o garantovanou konečnou měsíční cenu. PITR ani jiné drahé enterprise služby nejsou součástí MVP.

### 21.8 Main Risks

Největší zbývající rizika jsou kvalita reálného obsahu, práva k médiím/osobním údajům, růst foto nákladů, chyby historických dat a RLS konfigurace. Každé má konkrétní opatření v §17 a kontrolu v Quality Gate.

### 21.9 Open Questions

Skutečné otevřené provozní otázky jsou pouze OQ-08 až OQ-13 v §18.2. Nevznikl žádný `NEW OPEN QUESTION` ani nový architektonický konflikt.

### 21.10 Recommended Next Step

Architektura je připravena pro další fázi. Čekat na výslovné zadání k vytvoření `IMPLEMENTATION_PLAN.md` pro F1; produkční implementaci v rámci tohoto kroku stále nezahajovat.

---

## 22. FINAL ARCHITECTURE DECISIONS

1. **Stack:** Next.js, React, TypeScript, Supabase PostgreSQL/Auth/Storage, Vercel a GitHub.
2. **Tvar systému:** jeden full-stack monolit; bez mikroservis, samostatného backendu, Redis, GraphQL, externího CMS, page builderu, realtime a sportovního API v MVP.
3. **Výsledky:** žádná `/vysledky` ani tabulka `results`; `/zapasy` zobrazuje nadcházející zápasy, poslední výsledky a archiv z entity `matches`.
4. **Kontakt:** jediná obsahová URL je `/kontakt`; `/klub/kontakt` může pouze 308 přesměrovávat.
5. **Historie:** datový řetězec je `team → team_season → player_team_membership → player`; sezónní data se nepřepisují.
6. **Zápas:** používá interní `team_season`, `opponent`, `club_side`, `home_score` a `away_score`; `MatchPresentation` centralizuje jeho veřejnou interpretaci.
7. **MVP CMS:** obsahuje core moduly i Seasons, Competitions, Staff, Standings a Events; statistiky jsou jen základní a ověřené.
8. **Tabulky/statistiky:** tabulky jsou ručně spravované a DB validované; neexistuje externí API ani automatická synchronizace. Odvoditelné hodnoty se neukládají duplicitně.
9. **Role:** Super Administrator, Content Administrator a Sports Administrator; capability-based authorization se vynucuje na serveru a RLS.
10. **Soukromí:** datová minimalizace pro hráče/staff, citlivé údaje mimo MVP, publikační proces pro fotografie a mládež před reálným obsahem.
11. **Média:** `club-originals` i `club-public` jsou privátní. Public/admin náhledy procházejí serverovým endpointem s čerstvou RLS/capability kontrolou; přímé Storage URL se nevydávají. Při běžném zobrazení se originály nepřenášejí ani netransformují. Odvolání přístupu nezruší kopii, kterou si někdo již stáhl nebo má v browser cache.
12. **Brand:** finální SVG logo, varianty, ochranná zóna a licence jsou povinný vstup před F3; nepoužívají se náhradní/fake assety.
13. **Provoz:** orientační základ je od 45 USD/měsíc bez DPH, domény a usage/seat nákladů; PITR a enterprise služby nejsou MVP.
14. **Obnova:** Supabase backup, externí export DB, záloha médií, Git historie, dokumentovaný restore postup a pravidelný restore test; orientačně RPO 24 hodin a RTO 8 hodin bez nákupu PITR.
15. **Quality Gate:** každá budoucí fáze musí splnit implementaci, lint, typecheck, build, relevantní automatizované testy, bezpečnostní kontroly, acceptance criteria a dokumentaci změn; bez toho další fáze nezačne.
