# T029-B-02 — veřejné UI pro MVP B

**Stav:** REVIEW. Vydání **BLOCKED / NO-GO**. Výchozí main
`de2ee86da931de35396a88505e8860a57d6785ec` ([PR #67](https://github.com/VTCREATIVEstudio/SPARTA-Sosnov-/pull/67),
[post-merge CI](https://github.com/VTCREATIVEstudio/SPARTA-Sosnov-/actions/runs/42842370013)).
Rozsah navazuje na čtecí audit T029-B-01 a [rozhodnutí MVP B](T029_SCOPE_REVIEW_VARIANT_B.md).

## Acceptance

| Oblast | Podmínka přijetí | Ověření |
| --- | --- | --- |
| Navigace | V desktopovém a mobilním menu jsou Domů, Klub, Týmy, Hráči, Zápasy, Partneři a Kontakt. Aktuální sekce Hráči funguje i na detailu. | Playwright, klávesnice a focus po otevření a zavření menu. |
| Homepage | Původní statický hero, CTA na Klub a tři schválená SVG. Zápas, výsledek, novinky a události se zobrazí pouze při dostupnosti publikované položky. | Playwright a komponentové testy pro naplněný i prázdný stav. |
| Zápasy | Samostatný přehled má pravdivý prázdný stav, když pro vydání nejsou publikované zápasy. Stávající veřejné čtení vyžaduje `is_public`. První vlna má nulový výběr, přidání položky podléhá samostatnému zdrojovému a obsahovému schválení. | Fixture pro prázdná data, veřejné položky a skryté zápasy. Kontrola skutečného výběru před vydáním. |
| Odložené sekce | Tabulka, Statistiky, Novinky a Galerie jsou mimo menu a sitemap. Přímé odkazy mají platný obsahový, prázdný nebo 404 stav a `noindex`, i když existuje publikovaný obsah. | SEO unit a E2E nad naplněnými fixture. |
| Hráči | Stejný portrétový rám 4:5 a dekorativní silueta na kartě i detailu bez fotky. Skutečná veřejná fotografie ji nahradí s alternativním textem. | Komponentové testy a 320/390/768/1440 px bez vodorovného přetečení. |
| Vedení | Veřejný A-tým vynechá starší týmovou roli `president` a nadále zobrazuje sportovní členy realizačního týmu. Správné zveřejnění vedení **BLOCKED**. | Regresní komponentový test a read-only porovnání zdrojů níže. |
| Interní ukázka | `/foundation` vrací v release buildu HTTP 404 bez ukázkového obsahu. Vývojová trasa a její komponentové testy zůstávají k dispozici. | Přímý požadavek na produkční build v CI, vývojový Playwright. |
| Review | Přesné SHA, kontrola formátu, lint, typy, testy, build a bezpečnostní smoke. Chráněné Preview a QA zdokumentovat podle jeho skutečné dostupnosti. | Draft PR a odkazy na běhy u jeho aktuálního HEAD. |

## Vedení klubu — oddělená náprava BLOCKED

`data-access/teams.ts` načítá aktivní veřejná členství z
`team_staff_memberships` a osoby ze `staff_members`. Migrace
`20260831164000_seed_confirmed_club_data.sql` přidělila `otomar-nemecek`
k A-týmu jako `president`. Čtecí sonda 10. 11. 2026 potvrdila aktivní veřejné
členství a jméno **Otomar Němeček**. Dosavadní UI tuto roli překládalo jako
„Prezident“. **Pavel Košík** v kontrolovaném zdroji vedení chybí.

Vlastník při review B-02 potvrdil správné jméno **Otomar Němeček**.
[Evidence T031-DOC-01](T031_OWNER_DECISIONS_2026-2027.md) uvádí Pavla Košíka
jako předsedu a Otomara Němečka jako čestného prezidenta. Současný kontrakt
týmového členství má jen obecnou roli `president` a neumí odlišit předsedu
od čestného prezidenta.

Před samostatnou nápravou je třeba schválit zdroj klubových funkcí,
mapování potvrzených osob na tento zdroj a způsob publikace. Případná
změna dat nebo kontraktu potřebuje samostatný návrh, izolovanou QA a
splnění bezpečnostních, obnovovacích a schvalovacích bran. Aplikační kandidát do té doby
potlačuje sporné členství ve veřejné prezentaci podle role. Datový stav
a jeho přístupová pravidla se tím nemění.

Vlastník při review B-02 potvrdil, že stejnojmenné záznamy soupisky
`zdenek-sames-8` a `zdenek-sames-22` patří dvěma různým hráčům. První
záznam má číslo dresu 8, druhý číslo 22. Ověření těchto dvou identit je
uzavřeno. Soupiska a její datové vazby nejsou předmětem změny B-02.

## STOP

Draft PR pro review vlastníka. Vydání podléhá
[release readiness](audit-2026/RELEASE_READINESS.md). T031-03 má stav
**BLOCKED, `can_apply: false`**. T034 má vlastní Draft PR #59.
