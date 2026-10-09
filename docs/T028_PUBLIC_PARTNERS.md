# T028 — Veřejní partneři

## Rozsah a kontrakt

`/partneri` čte aktivní `partners` v aktivních `partner_tiers` přes existující
server-only `getPublicPartners`. Řazení určuje DB (`partner_tiers.display_order`,
`partners.display_order`, stabilní slug). Veřejné zobrazení je omezeno na
potvrzené identity Avej VENDING s.r.o., Obec Sosnová a VT CREATIVE studio a dvě
schválené kategorie `hlavni-partner` a `oficialni-partner`. Používá existující
SVG assety a potvrzené HTTPS odkazy z `partner-presentation.ts`; chybějící DB logo
není překážkou zobrazení a VT nemá vymyšlený odkaz.

Načtou se všechny stránky existujícího stránkovaného datového kontraktu. Pokud
neexistuje aktivní schválený partner, zobrazí se prázdný stav; při chybě dotazu
obecný chybový stav bez DB detailu. Metadata mají canonical `/partneri`, indexaci
jen při dostupném obsahu; sitemap URL přidá jen pro tento stav. Navigace vede na
stránku, homepage sekce zůstává zachována.

## Acceptance a bezpečnost

- Jen veřejná data přes anonymního klienta a stávající RLS; bez migrace, CMS,
  uploadu, privátních Storage souborů a nových závislostí.
- Logo pochází ze schváleného lokálního SVG, název a aktivita z DB. Odkazy jsou
  pouze schválené HTTPS adresy, `target="_blank"` má `rel="noopener noreferrer"`.
- Responzivní sémantické sekce, klávesnicový focus, textová identita partnera,
  prázdný/chybový stav, canonical, sitemap a noindex při nedostupnosti obsahu.
- Unit testy pořadí, kategorií, stránek, stavů a SEO; E2E fixture ověřuje aktivní
  filtr, pořadí, odkazy, mobilní viewport, focus, canonical a sitemap.

## Stav a evidence

T028 je připravené k PR review ve větvi `codex/t028-public-partners` z
`45a478974bf7a40a973a4a5a489ab2bde20e870c`.

- Lokálně `npm test`: **205 passed / 4 skipped**; cílené partnerské a homepage
  testy zahrnují pořadí kategorií, odkazy, prázdný a chybový stav.
- T028 Playwright fixture: **1 passed** na 320 px a 1440 px. Ověřuje aktivní
  partnery/kategorie, pořadí, schválené odkazy, focus, canonical a sitemap.
- `npm run lint`, `npm run typecheck`, produkční build bez veřejných Supabase
  proměnných, dependency audit (0 zranitelností), secret scan, `git diff --check`
  a cílený Prettier check: **PASS**.
- Výchozí celorepo `npm run format:check` hlásí 140 nezměněných Windows/CRLF
  souborů; formátování všech změněných souborů prošlo s `--end-of-line auto`.
- Nezávislé read-only review našlo dva nálezy (řazení kategorií při shodě a
  historický text T027); oba jsou opravené. Další prokázaný nález není.
- DB/RLS a finální Quality Gate ověří PR CI. Merge a produkční deployment
  čekají na samostatný souhlas vlastníka.
