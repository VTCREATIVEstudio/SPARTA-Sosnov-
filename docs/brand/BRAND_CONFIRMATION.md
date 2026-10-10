# SPARTA Sosnová — potvrzení brandu pro veřejný MVP

**Stav:** APPROVED

**Platnost:** od 5. 9. 2026

**Rozsah:** veřejný MVP web SPARTA Sosnová

Tento dokument zaznamenává finální rozhodnutí vlastníka projektu pro brand, názvy,
barvy, typografii a použití schválených assetů. V těchto oblastech má přednost před
staršími konfliktními částmi projektové dokumentace.

## 1. Identita klubu

- Veřejná marketingová značka: **SPARTA Sosnová**
- Krátký název: **Sparta Sosnová**
- Formální označení: **TJ Sparta Sosnová**
- Rok založení: **1965**
- Hlavní mužský tým: **A-tým**
- Globální slogan pro první MVP: **není definován**

Bez nového schválení se nepoužívají alternativní názvy jako FC, FK nebo AC Sparta
Sosnová.

## 2. Autoritativní paleta

| Token | Hodnota | Role |
|---|---|---|
| Primary Black | `#080808` | hlavní tmavé pozadí, header, footer a tmavé surfaces |
| Primary Gold | `#D4AF37` | hlavní akcent, aktivní stavy, CTA a dekorativní detail |
| Functional White | `#FFFFFF` | text, ikony a kontrastní UI |

Hlavní klubová kombinace je Black + Gold. Červená není součástí veřejné MVP palety
bez nového explicitního schválení. Barvy partnerů zůstávají součástí jejich log a
nezakládají klubové barevné tokeny. CMYK a Pantone hodnoty nejsou pro MVP definované.

## 3. Typografie

- Primární font: **Inter**
- Povolené řezy pro MVP: 400, 500, 600 a 700
- Implementace: `next/font`, self-hosted výstup bez browserového požadavku na Google
- Jazyková podpora: česká diakritika přes `latin` a `latin-ext`
- Další body font není pro MVP schválený

Soubor `public/fonts/InterVariable.woff2` je původní Inter v4.1 z
[`rsms/inter` commitu `e3a3d4c`](https://github.com/rsms/inter/blob/e3a3d4c57d5ecc01453a575621882a384c1995a3/docs/font-files/InterVariable.woff2)
(Git blob SHA `5a8d3e72ad7ffb62af3b146e1b1f54ab5813a212`). Licence SIL OFL 1.1
je v `public/fonts/OFL.txt`. Aplikace jej načítá přes `next/font/local`, aby build
a vývojové E2E nezávisely na dostupnosti Google Fonts; schválené řezy zůstávají
400, 500, 600 a 700.

## 4. Oficiální klubová loga

Oficiální logo identity existuje pouze pod `public/brand/`:

- `logo-sparta-sosnova-primary.svg` — hlavní varianta
- `logo-sparta-sosnova-reversed.svg` — varianta pro tmavé pozadí
- `logo-sparta-sosnova-positive.svg` — varianta pro světlé pozadí
- `logo-sparta-sosnova-symbol.svg` — samostatný klubový znak

Symbol a pozitivní varianta mají v aktuální schválené sadě shodný obsah a hash, ale
odlišnou evidovanou roli. Loga se nedeformují, svévolně nepřebarvují a nedoplňují se
do nich další efekty. Marketingové vizuály nesmějí oficiální SVG logo nahrazovat.

## 5. Hero a marketingové vizuály

`public/images/hero/homepage-hero.webp` je schválený AI-assisted marketingový hero
vizuál pro veřejný MVP. Je povoleno responzivní oříznutí, změna rozlišení,
optimalizace, `object-position` a overlay kvůli čitelnosti. Vizuál se nesmí vydávat za
dokumentární fotografii konkrétního zápasu nebo události.

Soubory pod `public/images/brand-visuals/` jsou pouze `MARKETING_VISUAL`. Smějí být
použity jako pozadí, promo nebo dekorativní vizuál, ale nesmějí nahrazovat oficiální
logo, určovat klubovou paletu ani sloužit jako zdroj faviconu.

## 6. Partneři

| Pořadí | Partner | Role | URL a chování odkazu |
|---:|---|---|---|
| 1 | Avej VENDING s.r.o. | hlavní partner | `https://www.avejvending.cz/`, externí odkaz |
| 2 | Obec Sosnová | partner | `https://www.sosnova.org/`, externí odkaz |
| 3 | VT CREATIVE studio | partner projektu / autor vizuálního řešení | bez odkazu |

Externí odkazy otevřené v nové kartě použijí `target="_blank"` a
`rel="noopener noreferrer"`. Partnerská loga se mohou responzivně škálovat a
technicky optimalizovat; nesmějí se deformovat, přebarvovat ani násilně ořezávat.

## 7. Technické ikony a sociální náhled

- Favicon a aplikační ikony pod `public/icons/` jsou odvozené ze schváleného znaku.
- Výchozí sociální náhled je `public/social/opengraph-image.jpg` o rozměru
  1200 × 630 px.
- Technická optimalizace velikosti a canvasu je povolená bez změny identity.

## 8. Governance

- Manifest všech schválených souborů je v `docs/brand/ASSET_MANIFEST.md`.
- Práva a publikační omezení hero vizuálu jsou v `docs/brand/PHOTO_RIGHTS.md`.
- Nová varianta loga, barva, font nebo změna práv vyžaduje nové rozhodnutí vlastníka.
- CMS, administrace, upload médií, kontaktní formulář, analytika a pokročilé funkce
  nejsou součástí tohoto brand baseline ticketu.
