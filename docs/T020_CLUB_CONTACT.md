# T020 — Klubové a kontaktní stránky

## Stav a schválení

- Fáze: F4-C; stav: **REVIEW — před merge chybí bezpečnostní gate**.
- Vlastník schválil implementaci až po PR a review dne 7. 9. 2026.
- Větev: `codex/t020-club-contact`, základ `origin/main` na `d507e5a`.
- Merge vyžaduje další explicitní schválení. Ticket není `DONE`.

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

- `npm ci`: PASS; produkční dependency audit níže zůstává blokátorem.
- ESLint a TypeScript: PASS.
- Vitest: **68 PASS**, 3 volitelné vzdálené testy SKIPPED.
- Build s lokální anonymní HTTP fixture: PASS; `/`, `/klub`, `/kontakt` a sitemap
  mají revalidaci 5 minut.
- Playwright nad produkčním buildem a fixture odpovídající seedu: **24/24 PASS**.
- Build bez veřejné konfigurace a HTTP smoke nových rout: PASS, znovu ověřeno
  9. 9. 2026 (HTTP 200, noindex, secret boundary, 308 a osm viewport screenshotů);
  rovněž zařazeno do PR CI.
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

## Bezpečnostní blokátor a další krok

Aktuální `npm run security:dependencies` dne 9. 9. 2026 hlásí **FAIL** kvůli
existujícímu `next@16.3.2`: [GHSA-p293-qw3h-jr36](https://github.com/vercel/next.js/security/advisories/GHSA-p293-qw3h-jr36),
critical RCE na Windows. Oprava `16.3.3` je potvrzena advisory i registry.
Vlastník schválil samostatný bezpečnostní ticket T022 až po PR/review.
Opakovaný audit dále zachytil high nález v existujícím `sharp@0.35.3`
([GHSA-rgj7-g3m4-5g8c](https://github.com/lovell/sharp/security/advisories/GHSA-rgj7-g3m4-5g8c));
ověřená oprava je `0.35.4`. Verze závislostí nejsou součástí T020 a gate se
nevypíná ani neobchází.

Před merge T020: vyřešit bezpečnostní závislost, ověřit finální PR CI na přesném
headu, dokončit review a získat explicitní schválení vlastníka. Poté post-merge
CI a dokumentační closeout. Produkční launch, další routy ani CMS tím nejsou
automaticky dokončené.
