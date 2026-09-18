# T020 — Klubové a kontaktní stránky

## Stav a schválení

- Fáze: F4-C; stav: **DONE**.
- Vlastník schválil implementaci až po PR a review dne 7. 9. 2026.
- Větev: `codex/t020-club-contact`, základ `origin/main` na `d507e5a`.
- Vlastník schválil merge dne 19. 9. 2026; PR #16 je sloučený a post-merge CI
  je **PASS**.

## Cíl a rozsah

Veřejné `/klub` a `/kontakt` používají existující public shell a anonymní
server-only datovou vrstvu. Klubové jméno, rok založení a kontakty mají jediný
zdroj v `site_settings`; text stránky pochází z publikovaného `club_pages.about`.
Čtení podle pevného klíče `about` funguje nezávisle na editovatelném slugu.

- `/klub/kontakt` vrací 308 na `/kontakt`, včetně zachování query parametrů.
- Navigace odkazuje pouze na existující vstupy; breadcrumbs označují aktuální stránku.
- Data mají 300s cache a routy 300s revalidaci; metadata sdílejí čtení v rámci requestu.
- Chybějící build-time veřejná konfigurace nevolá datovou/cache vrstvu.
- Výpadek služby, prázdný obsah a neplatný obsah mají rozdílné bezpečné stavy.
- Při absenci veškerého čitelného obsahu je stránka `noindex` a není v sitemapě.
- Canonical a Open Graph jsou specifické pro každou route; schválený OG asset je zachován.
- Stránky nemají nový klientský JavaScript nad existující navigaci ani image preload.

Mimo rozsah: `/klub/historie`, `/klub/vedeni`, CMS, editor, formulář, upload,
analytika, změny databáze/RLS/Storage/seedu, zápisy do vzdálených dat a závislosti.

## Veřejný kontrakt klubového textu

Renderer přijímá malý strukturovaný JSON kontrakt, nezávislý na budoucí volbě
CMS editoru. Nemění databázový sloupec `jsonb` a nevkládá HTML z databáze.
Budoucí editor musí vytvořit tento kontrakt nebo mít samostatně ověřený adapter.

```json
{
  "version": 1,
  "blocks": [
    { "type": "paragraph", "text": "Schválený klubový text." },
    { "type": "heading", "text": "Nadpis části" },
    { "type": "list", "items": ["Schválená informace"] },
    { "type": "link", "label": "Kontakt", "href": "/kontakt" }
  ]
}
```

Příklad pouze popisuje formát; nebyl vložen do databáze jako skutečný obsah.
Maximum je 100 bloků, 5 000 znaků textu, 160 znaků nadpisu/popisku a 50 položek
v seznamu. Neznámá pole a verze se odmítají. Prázdné `{}`, `[]` a prázdné
`blocks` představují empty state. Text vykresluje React s escapováním.
Interní odkazy jsou omezené na existující routy a homepage kotvy; externí na
HTTPS bez credentials, whitespace a zpětných lomítek.

Kontakty podporují `addressLine`, `postalCode`, `city`, validovaný `email` a
volitelný `phone`. `social_links` podporuje položky `{label, url}` s HTTPS URL.
Neznámá/neplatná pole se nezobrazí; platná sourozenecká pole zůstanou dostupná.
Adresy ani kontakty se nekopírují do klubového textu.

## Ověřený obsah a prostředí

Read-only dotaz pod rolí `anon` dne 7. 9. 2026 potvrdil ve vzdáleném projektu
název, rok 1965, adresu a schválený e-mail; publikované klubové stránky ani
sociální odkazy nebyly přítomné. Žádná vzdálená data nebyla změněna.

Repository seed nastavuje `contact = {}`, zatímco schválená migrace a cílová
databáze mají kontaktní hodnoty. Jde o existující rozdíl mimo T020. E2E nad čistým
seedem ověřuje empty state; naplněné kontakty a strukturovaný text byly ověřeny
samostatnou lokální read-only HTTP fixture a component testy.

## Lokální kontroly a review

- Čisté `npm@11.17.0 ci`: PASS; produkční dependency audit: **0 zranitelností**.
- ESLint a TypeScript: PASS.
- Vitest: **68 PASS**, 3 volitelné vzdálené testy SKIPPED.
- Finální build s Next.js `16.3.3` a lokální anonymní HTTP fixture: PASS;
  `/`, `/klub`, `/kontakt` a sitemap mají revalidaci 5 minut.
- Playwright nad produkčním buildem a fixture odpovídající seedu: **24/24 PASS**.
- Build bez veřejné konfigurace a HTTP smoke nových rout: PASS, znovu ověřeno
  18. 9. 2026 po převzetí T022 (HTTP 200, noindex, secret boundary, 308 a osm
  viewport screenshotů); rovněž zařazeno do PR CI.
- Naplněná fixture: HTTP 200, 308 redirect, mailto, text, secret boundary a osm
  screenshotů při šířkách 320, 390, 768, 1440 px: PASS.
- Desktop/mobile screenshot review: PASS; proporce loga, čitelnost a overflow.
- E2E: klávesnice, skip link, mobilní menu, reduced motion, canonical, OG,
  robots, sitemap, 404 a funkčnost interních odkazů: PASS.
- Bezpečnostní testy: published/time filtry, odmítnutí neznámého klíče,
  escapování textu, URL a kontaktní validace, absence technických detailů: PASS.
- Celý Prettier s `--end-of-line auto`: PASS. Výchozí lokální kontrola po obnově
  worktree hlásila 93 CRLF souborů; obsahová kontrola prošla. Změněné soubory se
  před commitem formátují cíleně, nezměněný Windows baseline se nepřeformátovává.
- Prettier nad LF obsahem Git indexu: **97 souborů PASS**; staged secret scan,
  `git diff --cached --check` a secret/admin scan `.next/static`: **PASS**.
- Skutečný lokální Supabase/RLS: **NOT VERIFIED — Docker/Podman unavailable**.
  Úspěšný běh nad HTTP fixture není důkazem funkční RLS; ten musí dodat CI.

Review opravilo případ, kdy nedostupné nastavení a neplatný/prázdný klubový JSON
mohly ponechat route indexovatelnou. Metadata a sitemap nyní sdílejí podmínku
skutečně čitelného textu; regresní test pokrývá obě neplatné varianty.

## Bezpečnostní gate a merge evidence

T022 opravil Next.js na `16.3.3` a sharp na `0.35.4`. PR #17 byl po explicitním
schválení squash-mergeován jako `436c580d487859137caff60599b58269dea5d616`;
finální PR CI `34285615311` a post-merge CI `35397772960` jsou **PASS**.
T020 převzalo tento `origin/main` merge commitem bez přepisování historie.

Po převzetí T022 dne 18. 9. 2026 znovu prošly Prettier, ESLint, TypeScript,
68 Vitest testů (3 volitelné SKIPPED), produkční audit bez nálezů, secret scan,
oba produkční buildy, missing-env HTTP smoke a všech **24/24 E2E** scénářů.

Implementační head `c79fc0c025f1fe7566c5fc497006727ef2f43181` ověřilo PR CI
`35398591825`: **PASS**. Finální dokumentační head
`5d8fc07a5d2b63a0d20fb90a79c406801daf1e85` ověřilo PR CI `35399090253`:
**PASS**. Prošly čistá instalace, formát, lint, TypeScript, 68 testů,
dependency/secret audit, missing-env build a smoke `/`, `/klub` a `/kontakt`,
čistý Supabase, Storage smoke, produkční build, public bundle scan,
DB lint/advisors, pgTAP/RLS a všech 24 E2E scénářů.

Vlastník dne 19. 9. 2026 explicitně schválil merge. Pull Request #16 byl
squash-mergeován jako `289a66aec02f93f0c83fa3e79f4b90252ac5e7a7`.
Post-merge CI `35399629897` na přesném merge SHA je **PASS**, včetně všech kroků
uvedených výše. T020 je `DONE`. Produkční launch, další routy ani CMS tím nejsou
automaticky dokončené.
