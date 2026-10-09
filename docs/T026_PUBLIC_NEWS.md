# T026 — Veřejné novinky

## Rozsah

Veřejný seznam `/novinky` a detail `/novinky/[slug]` čtou existující `articles`
přes anonymního Supabase klienta. Seznam má 12 článků na stránku, stabilní
řazení podle `published_at` a `id` a validovaný parametr `page`. Neplatné či
neexistující stránky a neznámé články vracejí 404.

Detail používá stávající schválený `version: 1` blokový JSON kontrakt z T020
(`paragraph`, `heading`, `list`, `link`). Neplatný nebo prázdný publikovaný
obsah se nezobrazí a má bezpečný chybový stav s `noindex`; HTML se z DB nikdy
nevkládá. Text vykresluje React s escapováním. Strukturované `NewsArticle`
JSON-LD používá pouze veřejný allowlist DTO bez interních UUID a údajů profilu autora.

Seznam i detail mají canonical a OG metadata. První neprázdná stránka a
validní detaily jsou indexovatelné; prázdné, chybové a další stránky seznamu
jsou `noindex`. Sitemap obsahuje jen články s validním veřejným tělem. Cover
používá veřejnou variantu `club-public`. Související odkazy se zobrazí jen z
existujících vazeb na veřejný tým a zápas, které propustí RLS.

## Bezpečnost a odložené části

Veřejné dotazy současně vyžadují `publication_status = 'published'` a
`published_at <= now`; existující `articles_public_read` RLS uplatňuje stejnou
hranici. Anonym nemá právo zápisu. Existující RLS pro autentizované zápisy
vyžaduje `content.manage`; T026 nepřidává žádnou serverovou mutaci, která by
měnila publikační workflow nebo obcházela capability guard. CMS/editor,
preview, upload a vazba článek–galerie jsou mimo T026. Nová migrace, seed,
RLS policy ani závislost nevzniká. Lokální seed nemá publikované články,
proto nad ním veřejný seznam pravdivě ukazuje prázdný stav. Produkční stav
obsahu z tohoto seedu nevyvozujeme.

## Ověření

Cílené unit, component a integration testy ověřují stránkování, bezpečné stavy,
publikační filtry, DTO/metadata a escapování. Izolovaný T026 Playwright fixture
ověřuje naplněný seznam, stránkování, detail, 320 px mobilní viewport,
canonical, JSON-LD, `noindex`, 404 a sitemap bez nevalidního článku.
Obecný E2E test nad prázdným seedem ověřuje prázdný stav.

Lokální Quality Gate: `npm run lint` PASS, `npm run typecheck` PASS,
`npm test` 187 passed / 4 skipped, `npm run build` PASS,
`npm run security:dependencies` 0 zranitelností,
`npm run security:secrets` PASS, izolovaný T026 Playwright 4/4 PASS.
`npm run format:check` na Windows checkoutu selhal na koncích řádků
napříč 149 soubory; cílený Prettier `--end-of-line auto` prošel.
Lokální `npm run db:start` blokuje neběžící Docker Desktop Linux engine,
proto databázový/RLS a obecný E2E gate ověří CI PR. Stav PR CI a review
se ověřuje na přesném HEAD před owner merge approval.
