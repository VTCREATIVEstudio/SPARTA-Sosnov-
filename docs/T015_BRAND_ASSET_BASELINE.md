# T015 — Brand asset baseline a autoritativní design tokeny

## Fáze

F3-A — Design System Implementation

## Stav

DONE

## Cíl

Založit auditovaný a dokumentovaný brand základ veřejného MVP bez implementace
homepage nebo plného komponentního design systému.

## Rozsah

- přenést 22 schválených assetů přímo do repository `public/`;
- použít schválené mapování a technickou opravu repository kopie VT CREATIVE;
- potvrdit Black `#080808`, Gold `#D4AF37` a White `#FFFFFF` jako autoritativní
  palette;
- zapojit Inter 400/500/600/700 přes `next/font`;
- zavést pouze základní globální brand tokeny;
- vytvořit brand confirmation, asset manifest a evidenci práv;
- minimálně sjednotit konfliktní části `Design_System.md` a `BRAND_GUIDELINES.md`;
- uvést T014 do skutečného stavu po merge a aktualizovat živý stav projektu.

## Mimo rozsah

- homepage, public navigation, footer a nové veřejné routy;
- kompletní sada UI primitives a admin shell;
- CMS, administrace, upload médií, kontaktní formulář a analytika;
- změny databáze, RLS, Storage nebo aplikační vrstvy T014;
- nové či automaticky generované brand assety;
- produkční deploy.

## Acceptance Criteria

- [x] `public/` obsahuje přesně 22 schválených assetů bez `public/Public/`.
- [x] Všechny SVG jsou validní, renderovatelné a mají `viewBox`.
- [x] SVG neobsahují skripty, aktivní externí reference ani nepovolený vložený raster.
- [x] Rastrové soubory lze dekódovat a odpovídají manifestovaným rozměrům.
- [x] VT je pod cílem `public/partners/vt-creative.svg` bez změny kresby.
- [x] Barvy, font, názvy, partneři, hero a práva mají jeden dokumentovaný kontrakt.
- [x] Globální CSS používá autoritativní barvy přes proměnné a Inter přes `next/font`.
- [x] Nebyla přidána závislost ani zahájena F4/F5 práce.
- [x] Quality Gate je PASS s níže uvedenou Windows EOL poznámkou.

## Požadované kontroly

- `npm run format:check`
- `npm run lint`
- `npm run typecheck`
- `npm test`
- `npm run test:e2e`
- `npm run build`
- `npm run security:dependencies`
- `npm run security:secrets`
- asset/SVG audit a kontrola hashů proti manifestu
- vizuální kontrola foundation route na mobilu a desktopu

## Výsledek kontrol 5. 9. 2026

- asset/SVG audit: **PASS** — 22 assetů, 7 SVG a 15 rasterů; hash manifestu 22/22;
- SOURCE/repository porovnání: **PASS** — 21 souborů bitově shodných, VT se liší
  pouze schváleným `viewBox`;
- cílený Prettier pro změněné aplikační soubory: **PASS**;
- celý repozitář s `--end-of-line auto`: **PASS**;
- `npm run lint`: **PASS**;
- `npm run typecheck`: **PASS**;
- `npm test`: **PASS** — 23 testů prošlo, 3 existující integrační testy byly
  přeskočeny podle jejich environmentální podmínky;
- `npm run test:e2e`: **PASS** — 1 Chromium smoke test;
- `npm run build`: **PASS**;
- `npm run security:dependencies`: **PASS** — 0 zranitelností;
- `npm run security:secrets`: **PASS** po zařazení celé změny do indexu;
- desktop 1440 × 900 a mobil 390 × 844: **PASS** — Inter aktivní, bez
  horizontálního overflow, správné základní barvy;
- kontrast White/Black 20,03:1 a Gold/Black 9,52:1: **PASS**.

Lokální výchozí `npm run format:check` na Windows označil 30 nezměněných souborů
kvůli koncům řádků. Stejná kontrola s `--end-of-line auto` prošla bez změny
nesouvisejících souborů; cílená kontrola změněného CSS a TSX prošla ve výchozím
režimu.

## Review handoff

- Implementační commit: `a256e49`
- Dokumentační handoff commit: `ab35700`
- Pull Request #6: **MERGED**
- Merge commit: `b9be7fd`
- Finální PR CI `33926790251`: **PASS**
- Post-merge CI `33927300999`: **PASS**
- Výsledný stav T015: **DONE**

## STOP point

STOP point T015 byl dosažen po schváleném merge a úspěšném post-merge CI. Tento
dokumentační closeout neimplementuje T016 ani žádnou F4 routu.
