# SPARTA Sosnová — manifest veřejných brand assetů

**Stav:** AUDITED / APPROVED FOR IMPLEMENTATION

**Datum auditu:** 5. 9. 2026

**Počet assetů:** 22

Všechny uvedené soubory jsou uloženy přímo pod repository `public/`; nevzniká
zanoření `public/Public/`. SVG soubory prošly kontrolou XML, `viewBox`, vložených
rasterů, aktivního obsahu, externích referencí a fontových závislostí. Rastrové
soubory prošly kontrolou formátu, rozměrů a dekódování.

## Oficiální loga

| Path | Typ / role | Technické údaje | SHA-256 | Použití a omezení |
|---|---|---|---|---|
| `public/brand/logo-sparta-sosnova-primary.svg` | `OFFICIAL_LOGO` / primary | SVG 600 × 600; `viewBox 0 0 600 600` | `6db1ae8bf85a4a3e8adf2597821568d7d6d41cbfa3a2e92534d47e9c15e08650` | Hlavní logo; bez deformace, přebarvení a efektů. |
| `public/brand/logo-sparta-sosnova-reversed.svg` | `OFFICIAL_LOGO` / reversed | SVG 600 × 600; `viewBox 0 0 600 600` | `788fa7ee48f0834527247c1e9a21422f497037e5fe65b7d7d2f4b57bba4e99b5` | Pro tmavé pozadí; zachovat proporce a barvy. |
| `public/brand/logo-sparta-sosnova-positive.svg` | `OFFICIAL_LOGO` / positive | SVG 600 × 600; `viewBox 0 0 600 600` | `b21bf572b1ec8e31d0bd227f1cb53f1a5e296628c5595ba35894c9dba5366cc1` | Pro světlé pozadí; zachovat proporce a barvy. |
| `public/brand/logo-sparta-sosnova-symbol.svg` | `OFFICIAL_LOGO` / symbol | SVG 600 × 600; `viewBox 0 0 600 600` | `b21bf572b1ec8e31d0bd227f1cb53f1a5e296628c5595ba35894c9dba5366cc1` | Samostatný znak; schválený obsah je totožný s positive variantou. |

## Partneři

| Path | Typ / role | Technické údaje | SHA-256 | Použití a omezení |
|---|---|---|---|---|
| `public/partners/avej-vending.svg` | `PARTNER_LOGO` / hlavní partner | SVG 2000 × 300; `viewBox 0 0 2000 300` | `129a9ded41d0697884f92d90b05fd98d4d88d4c45a706bb4293860fd4f1018e7` | Pořadí 1; odkaz `https://www.avejvending.cz/`; nerekolorovat. |
| `public/partners/obec-sosnova.svg` | `PARTNER_LOGO` / partner | SVG 981 × 363; `viewBox 0 0 981 363` | `053e455eb4d10826baea07b1a1853e684776816875829cd525bc08ac21dd0178` | Pořadí 2; odkaz `https://www.sosnova.org/`; nerekolorovat. |
| `public/partners/vt-creative.svg` | `PARTNER_LOGO` / partner projektu | SVG 2172 × 724; `viewBox 0 0 2172 724` | `057bebb51cf3bb4cf763fa061fb955ed09d79e462e2dbe7f0d44332634f8cdd8` | Pořadí 3; bez odkazu; repository kopie má schválený název a doplněný `viewBox`. |

## Hero a sociální asset

| Path | Typ / role | Technické údaje | SHA-256 | Použití a omezení |
|---|---|---|---|---|
| `public/images/hero/homepage-hero.webp` | `HERO_VISUAL` / homepage | WebP 1672 × 941 | `85fbd2bae098ea51f0231ff7de5421d8533677aae9f18b92163946167cd63086` | Public MVP; crop, optimalizace a overlay povoleny; není dokumentární fotografie. |
| `public/social/opengraph-image.jpg` | `SOCIAL_ASSET` / default OG | JPEG 1200 × 630 | `a05a5c9d0d69141bdc931052d6aecf104dd088583c9ae3b5894a5d053aafdb27` | Výchozí sociální náhled; první MVP nevytváří další variantu. |

## Technické ikony

| Path | Typ / role | Technické údaje | SHA-256 | Použití a omezení |
|---|---|---|---|---|
| `public/icons/favicon.ico` | `TECHNICAL_ICON` / favicon | ICO 16, 32, 48, 64, 128 a 256 px | `2eec734a63e873028a983741eb1493a6a1da112ded0ae319f299f776c3bf75b7` | Browser favicon; neměnit identitu. |
| `public/icons/icon-192.png` | `TECHNICAL_ICON` / app icon | PNG 192 × 192 | `043f00ee9023a6734fcbe9d11f6a7a2908e5083d25f2f65001137ae7bc60560e` | Technické použití; optimalizace canvasu povolena. |
| `public/icons/icon-512.png` | `TECHNICAL_ICON` / app icon | PNG 512 × 512 | `ecea25cf89f0faa22bd7517ef07b0c839c6c8af909193d603d3003d7be5eeb9d` | Technické použití; optimalizace canvasu povolena. |
| `public/icons/apple-touch-icon.png` | `TECHNICAL_ICON` / Apple touch | PNG 180 × 180 | `2d11781d5f73c4ae2432b535f8eb372bc8e6d0a335e5d38480dc4dceec5e9cb9` | Apple touch icon; zachovat proporce a barvy. |

## Marketingové vizuály

Všechny položky mají typ `MARKETING_VISUAL`. Smějí být použity jako section
background, promo, storytelling nebo dekorativní vizuál. Nesmějí nahrazovat logo,
určovat oficiální barvy, sloužit jako favicon ani být automaticky přebarvovány.

| Path | Priorita | Technické údaje | SHA-256 |
|---|---|---|---|
| `public/images/brand-visuals/stadium-logo.webp` | HIGH | WebP 5504 × 3072 | `3cda148fde2e4d21b2fda849c86b07e6b5aa864dd64e879c3c4ac08b6c8faeb4` |
| `public/images/brand-visuals/orbit-logo.webp` | HIGH | WebP 2752 × 1536 | `fd451947e018e3a8b7568bf7882a8db58d9b854b5cdab10feafea5b967c5f0ff` |
| `public/images/brand-visuals/smoke-logo.webp` | HIGH | WebP 2752 × 1536 | `e8d683c536ce46ad234d215b7727ea681854229544ba8c475baf29c0059c9ef0` |
| `public/images/brand-visuals/energy-burst-white.webp` | MEDIUM | WebP 2752 × 1536 | `8774289cbab92e8136df27602a03192588b1d96cac3081e8d99dec251cc6a7e2` |
| `public/images/brand-visuals/ember-logo.webp` | MEDIUM | WebP 2752 × 1536 | `349c9df80f85ebfd1799db0fc6f1f5e4b9efbc89fee07bcf1b0a4044879600e3` |
| `public/images/brand-visuals/mobile-logo-wallpaper.webp` | MEDIUM | WebP 3072 × 5504 | `ca4cee8694b87c26130ddb45f087b6ddbafdc46a301a18ca43ad16b047d490ae` |
| `public/images/brand-visuals/ice-energy-logo.webp` | CAMPAIGN / LOW | WebP 2752 × 1536 | `63d9ff8eb9cff96d5cd0ec7b716bb2c890c36f664df61d99c8f5493bbe573608` |
| `public/images/brand-visuals/particle-logo.webp` | CAMPAIGN / LOW | WebP 2752 × 1536 | `cab39c806c32b733a7a8f48e1aa90c7ce365820a348928ab1a639bc71491ba9e` |
| `public/images/brand-visuals/cyan-energy-ring.webp` | RESERVE / EXPERIMENTAL | WebP 1377 × 768 | `59cd75ff7a749dcb344e80edc57204fef5754d436d14a8e064a19acf425b8173` |

## Transfer notes

- Autoritativní vstupní sada byla před přenosem auditována mimo repozitář.
- `partners/VT-CREATIVE-studio.svg` byl na základě rozhodnutí vlastníka přenesen jako
  `public/partners/vt-creative.svg` a pouze v repository kopii dostal
  `viewBox="0 0 2172 724"`.
- Zdrojový VT soubor nebyl změněn.
- Přenos nevytvořil `public/Public/` a nepřepsal žádný dřívější repository asset.
