# T027 — Veřejné galerie

## Rozsah a kontrakt

Veřejný, server-rendered seznam `/galerie` a detail `/galerie/[slug]` čtou
existující tabulky `galleries`, `gallery_media` a `media_assets` anonymním
Supabase klientem. Veřejný filtr v aplikaci odpovídá RLS:
`publication_status = 'published'` a `published_at <= now()`. Média se zobrazí
jen z RLS povolených aktivních `club-public` variant, které jsou členem dané
galerie. `club-originals` ani jeho cesta se do DTO nedostane. Alt text se bere
z `gallery_media.alt_text`, poté `media_assets.alt_text`, jinak je prázdný.
Pořadí snímků je `display_order`; seznam používá stránkování a stabilní řazení.

Detail publikované galerie může být prázdný. Jeho metadata jsou `noindex` a
není v sitemap, dokud galerie nemá alespoň jednu dostupnou fotografii.
Neznámá/nepublikovaná galerie vrací 404; chyby čtení používají obecný error
stav. Seznam obsahuje jen galerie s alespoň jednou dostupnou fotografií.

## Mimo rozsah a bezpečnost

Bez migrací a změn RLS/Storage, CMS, upload UI, vazby článek–galerie a lightboxu.
Cover galerie je první bezpečně dostupný snímek v jejím pořadí, čímž zůstává
vazba obrázku na publikovanou galerii ověřitelná. Veřejné DTO je allowlist bez
UUID, bucket ID, původního názvu souboru, source note a neveřejných polí.

## Acceptance criteria

- Seznam a detail používají existující RLS, anonymního klienta a 300 s cache;
  seznam má validované stránkování, stabilní pořadí a bezpečné prázdné/chybové
  stavy. Detail podporuje publikované prázdné album a vrací 404 pro ostatní.
- Jen aktivní `club-public` fotografie galerie se zobrazí, použijí v OG/JSON-LD
  nebo vstoupí do sitemap. Alt text má schválenou prioritu a žádný popis není
  vymyšlen. `club-originals` a interní identifikátory nejsou ve veřejném DTO.
- Metadata mají canonical; sitemap obsahuje jen galerie s dostupnou fotografií.
  Stránky jsou responzivní, sémantické, ovladatelné klávesnicí a bez horizontálního
  přetékání na 320 px.
- Cílené unit, integration, pgTAP/RLS, component a Playwright testy pokrývají
  stránkování, 404, publikování, soukromá média, metadata, sitemap, empty/error
  stavy a accessibility. Změny DB/RLS, dependencies a production deployment: 0.

## Stav a evidence

Ticket T027 schválen 9. 10. 2026; PR #30 vznikl z větve
`codex/t027-public-gallery`, založené přímo z `e42f3ea9167a2e486b670c1cead2a399eb09fdae`.
Kód HEAD `8072852b9cba18901a3b8e40f6451639bb5c8372` má CI run `37968438889`
**SUCCESS**, včetně DB/RLS a všech Playwright bran. První CI run `37967487726`
odhalil zastaralý pevný seznam odkazů v homepage E2E; očekávání `/galerie` bylo
doplněno v `8072852` a následný run prošel. Nezávislé Codex review:
**bez prokázaných nálezů**. PR bylo následně sloučeno se souhlasem vlastníka.

### Lokální ověření

- `npm test`: **200 passed / 4 skipped**; cílené gallery unit/component/
  integration/sitemap testy: **33 passed**.
- T027 Playwright: **4/4 passed** (stránkování, 320 px, focus/semantika, detail,
  alt precedence, empty/404, canonical, JSON-LD a sitemap). Regresní T024 E2E:
  **10/10** a no-public-env **1/1**; T025 **5/5**; T026 **4/4**.
- `npm run lint`, `npm run typecheck`, dependency audit, secret scan, build bez
  public Supabase proměnných a Prettier check změněných formátovatelných souborů:
  **PASS**. Celorepo `npm run format:check` hlásí 142 souborů mimo tuto změnu.
- Lokální `npm run db:start`/pgTAP nelze spustit: Docker Desktop Linux engine
  není dostupný; databázové/RLS acceptance proto potvrdilo PR CI `37968438889`.
- Nezávislý Codex review: **bez prokázaných nálezů**.

PR #30 bylo následně sloučeno jako `45a478974bf7a40a973a4a5a489ab2bde20e870c`.
Post-merge CI `37978406545` má na tomto přesném SHA stav **SUCCESS**. T027 je **DONE**.

Izolované lokální spuštění původního homepage E2E bez DB/public fixture nedává
jeho datové empty states; CI reprodukovalo přesně jedinou chybu nové navigační
URL a finální celé E2E CI prošlo. Produkční nasazení není součástí T027.
