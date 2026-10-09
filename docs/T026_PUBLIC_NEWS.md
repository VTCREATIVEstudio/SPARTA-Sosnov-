# T026 — Veřejné novinky

## Rozsah

Veřejný seznam `/novinky` a detail `/novinky/[slug]` čtou existující `articles`
přes anonymního Supabase klienta. Seznam má 12 článků na stránku, stabilní
řazení podle `published_at` a `id` a validovaný parametr `page`. Neplatné či
neexistující stránky a neznámé články vracejí 404.

Detail používá stávající schválený `version: 1` blokový JSON kontrakt z T020
(`paragraph`, `heading`, `list`, `link`). Stejný `parseClubBody` kontrakt
kontroluje seznam, detail i sitemap. Migrace `20261009120000` přidává privátní
DB validátor a `CHECK` pro stav `published`; koncepty mohou dál obsahovat
nevalidní JSON tělo. Před přidáním omezení migrace zamkne tabulku, spočítá
konfliktní publikované řádky a při konfliktu skončí s počtem bez výpisu obsahu
a bez automatických oprav. Detail nevalidní obsah navíc bezpečně odmítne s
`noindex`; HTML se z DB nikdy nevkládá. Text vykresluje React s escapováním.
Strukturované `NewsArticle` JSON-LD používá pouze veřejný allowlist DTO bez
interních UUID a údajů profilu autora.

Po DB omezení vychází přesný seznamový `count` i `range` pouze z validních
publikovaných článků; aplikační validace stránky selže bezpečně, pokud by DB
kontrakt někdo obešel. Seznam i detail mají canonical a OG metadata. První
neprázdná stránka a validní detaily jsou indexovatelné; prázdné, chybové a další
stránky seznamu jsou `noindex`. Sitemap obsahuje jen články s validním veřejným tělem. Cover
používá veřejnou variantu `club-public`. Související odkazy se zobrazí jen z
existujících vazeb na veřejný tým a zápas, které propustí RLS.

## Bezpečnost a odložené části

Veřejné dotazy současně vyžadují `publication_status = 'published'` a
`published_at <= now`; existující `articles_public_read` RLS uplatňuje stejnou
hranici. Publikované tělo musí mít stejnou verzi, neprázdné `blocks`, platné
typy bloků a přesná povolená pole, délkové limity textů a bezpečné odkazy jako
renderer. Délky se měří v Unicode code points. Anonym nemá právo zápisu.
Existující RLS pro autentizované zápisy vyžaduje `content.manage`; T026
nepřidává žádnou serverovou mutaci, která by měnila publikační workflow nebo
obcházela capability guard. Deaktivace kategorie nemaže veřejný článek: RLS
zpřístupní její řádek anonymovi jen po dobu, kdy je přiřazen k publikovanému
článku s dosaženým `published_at`. Tím zůstává `article_categories!inner`
konzistentní v seznamu, detailu, počtech i sitemap; nepoužívané neaktivní
kategorie zůstávají skryté. CMS/editor, preview, upload a vazba článek–galerie
jsou mimo T026. Lokální seed nemá publikované články,
proto nad ním veřejný seznam pravdivě ukazuje prázdný stav. Produkční stav
obsahu z tohoto seedu nevyvozujeme.

## Ověření

Cílené unit, component a integration testy ověřují stránkování, bezpečné stavy,
publikační filtry, DTO/metadata a escapování. Izolovaný T026 Playwright fixture
ověřuje naplněný seznam, stránkování, detail, 320 px mobilní viewport,
canonical, JSON-LD, `noindex`, 404 a sitemap. Unit/pgTAP testy pokrývají
shodu validačního kontraktu, směs konceptů a publikovaných článků, počty i
hranice stránek.
Obecný E2E test nad prázdným seedem ověřuje prázdný stav.

Ověření T026-P2-FIX: `npm run lint`, `npm run typecheck`, `npm test`
(190 passed / 4 skipped), build s CI proměnnou `SITE_URL`, security audit
(0 zranitelností), secret scan a izolovaný T026 Playwright (4/4) prošly.
Cílený Prettier prošel; celorepo `npm run format:check` na Windows checkoutu
hlásí existující CRLF odchylky v nesouvisejících souborech. Lokální
`npm run db:start` blokuje neběžící Docker Desktop Linux engine, proto pgTAP,
DB/RLS lint/advisory byly ověřeny v PR CI runu `37961163838` na SHA
`0594b04608880665810517af09ba779ab853789b`: **PASS**, včetně nového 35-testového
pgTAP souboru a T026 E2E. P1 `jsonb_object_length` je opraveno použitím
`jsonb_object_keys`. P2 je opraveno novou RLS migrací; oba review thready PR #29
jsou zodpovězeny a vyřešeny. Nezávislé review nebylo kvůli limitu Codex Review
služby dostupné; merge proběhl po výslovném schválení vlastníka.

## Uzavření T026

PR #29 byl squash-mergeován jako `e42f3ea9167a2e486b670c1cead2a399eb09fdae`.
Post-merge CI / verify run `37964481541` skončil **SUCCESS** na tomto přesném
merge SHA. T026 je **DONE**; bez další změny databáze nebo obsahu.
