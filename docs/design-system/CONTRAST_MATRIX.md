# T016 — Kontrastní matice veřejného UI

**Stav:** VERIFIED

**Datum ověření:** 5. 9. 2026

**Rozsah:** public-only F3 gate

## Metoda

Poměry jsou vypočtené z relativní luminance barev definovaných v
`app/globals.css`. Běžný text musí dosáhnout nejméně 4,5:1, velký text 3:1 a
viditelné hranice ovládacích prvků nebo focus indikátor nejméně 3:1 vůči
sousední ploše. Výsledky jsou zaokrouhlené na dvě desetinná místa.

## Ověřené kombinace

| Použití | Popředí | Pozadí | Poměr | Požadavek | Výsledek |
|---|---|---|---:|---:|---|
| Primární text na klubové černé | `#FFFFFF` | `#080808` | 20,03:1 | 4,5:1 | PASS — AAA |
| Primární text na základní ploše | `#FFFFFF` | `#111111` | 18,88:1 | 4,5:1 | PASS — AAA |
| Sekundární text na základní ploše | `#B8B8B8` | `#111111` | 9,52:1 | 4,5:1 | PASS — AAA |
| Sekundární text na zvýšené ploše | `#B8B8B8` | `#181818` | 8,95:1 | 4,5:1 | PASS — AAA |
| Tlumený text na zvýšené ploše | `#8C8C8C` | `#181818` | 5,28:1 | 4,5:1 | PASS — AA |
| Text primární akce | `#080808` | `#D4AF37` | 9,52:1 | 4,5:1 | PASS — AAA |
| Zlatý akcent na klubové černé | `#D4AF37` | `#080808` | 9,52:1 | 4,5:1 | PASS — AAA |
| Světlý zlatý label na klubové černé | `#E7CC73` | `#080808` | 12,67:1 | 4,5:1 | PASS — AAA |
| Focus na nejméně kontrastní veřejné ploše | `#D4AF37` | `#202020` | 7,75:1 | 3:1 | PASS |
| Silná hranice ovládání na základní ploše | `#666666` | `#111111` | 3,29:1 | 3:1 | PASS |
| Informační stav | `#8CC8FF` | `#122231` | 9,10:1 | 4,5:1 | PASS — AAA |
| Úspěšný stav | `#6DD6A0` | `#10271E` | 8,85:1 | 4,5:1 | PASS — AAA |
| Varovný stav | `#F2C94C` | `#2B2410` | 9,71:1 | 4,5:1 | PASS — AAA |
| Chybový stav | `#FF8A8A` | `#2D1414` | 7,57:1 | 4,5:1 | PASS — AAA |

## Pravidla použití

- Gold `#D4AF37` může být text nebo focus pouze na definovaných tmavých plochách.
- Gold není jediný nositel významu: aktivní navigace používá také vyšší váhu,
  linku a `aria-current`.
- Sémantické stavy používají vedle barvy textový nadpis a odpovídající ARIA roli.
- `--color-border-subtle` a `--color-border-default` jsou dekorativní oddělovače;
  nesmějí být jedinou hranicí nebo jediným nositelem stavu ovládacího prvku.
- Partnerské barvy nejsou součástí veřejných UI tokenů.

## Závěr

Kontrastní kombinace zavedené v T016 splňují svůj deklarovaný účel. Změna hodnot
tokenů nebo jejich použití na jiné ploše vyžaduje nový výpočet před merge.
