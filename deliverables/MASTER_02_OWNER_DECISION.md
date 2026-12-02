# MASTER 02 — rozhodnutí vlastníka a evidence zdrojů

**Výchozí stav:** commit `c0257979e28abce761ec697f110430e868ca0cfe` na větvi
`codex/master-02-data-integration`.

## Rozhodnutí vlastníka

- Balíček `SPARTA_SOSNOVA_Podklady_2026-2027.zip` je schválen jako autoritativní
  výchozí podklad. Dne 2. 12. 2026 byl dodán do pracovního prostoru, uložen jako
  `deliverables/sources/SPARTA_SOSNOVA_Podklady_2026-2027.zip` a ověřen hashem
  uvedeným níže. CSV a XLSX uvnitř mají stejné bajty a SHA-256 jako dříve
  použité a uložené zdrojové soubory.
- CSV a XLSX jsou schválené pro import. Vlastníkem dodatečně potvrzené údaje:
  26 zápasů, 13 výsledků, 14 týmů; názvy týmů mezi soubory souhlasí. Sparta:
  13 zápasů, 5 výher, 0 remíz, 8 proher, skóre 30:37, 15 bodů. Tyto statistiky
  se v souborech shodují. Jde o schválené podklady, nikoli nezávislé ověření
  ani živou synchronizaci FAČR.
- Auditní XLSX uvádí stav tabulky zachycený 9. 11. 2026 v 7:18. Jde o čas
  zachycení historického stavu, ne importu ani konec platnosti. Zdrojové časové
  pásmo není doloženo. Některé hodnoty posledního řádku jsou v samotném XLSX
  uvedeny jako rekonstruované autorem z kontrolních součtů; originální snímky
  nejsou dostupné a vlastník jejich dohledávání výslovně nepožaduje.
- Schváleny jsou historická 36členná soupiska jako výchozí snapshot, jednotné
  siluety bez dodaných fotografií, dříve schválené identifikovatelné kontakty,
  tři dodaná loga partnerů, již implementované vedení a implementace datového
  modelu historických tabulek.
- Chybějící externí identifikátory se nedoplňují odhadem. Použije-li se existující
  vazba, musí ji podpořit přesná shoda nebo zaznamenaná jednoznačná aliasová
  shoda. Jinak vzniká pouze interní identita; nerozhodnuté položky zůstávají
  oddělené.
- Schváleno read-only posouzení `site-admin-foundation` a selektivní převzetí
  kompatibilních částí. Jeho původní dirty worktree se nemění.

## Zachované zdrojové soubory a SHA-256

| Soubor v této větvi | SHA-256 |
| --- | --- |
| `deliverables/sources/Sparta_Sosnova_Rozpis_ChatGPT.csv` | `2d62bd831216ae5075837de47c03679103dcee55ca815f649720e795ddd5b104` |
| `deliverables/sources/SPARTA_SOSNOVA_Tabulka_souteze_2026-2027_AUDIT(1).xlsx` | `7fff9722c55e017054a133fcd5147f9f3c2d92a0bff56ea0005a836628b3a5e4` |
| `deliverables/sources/approved_roster_snapshot_players.csv` | `ed04c6eab43aef249be450511c931b32167608f1300a5e870d0f847103878e06` |
| `deliverables/sources/approved_partner_records.csv` | `830454fb60973451d095021b0811f358b04850ddcc55d98fb590ddf2297466b6` |
| `deliverables/sources/SPARTA_SOSNOVA_Podklady_2026-2027.zip` | `a3522a73a6db0c007bff44f70857663297462eda869db3e14b51e8f4e8c2ecb6` |
| `public/partners/avej-vending.svg` | `129a9ded41d0697884f92d90b05fd98d4d88d4c45a706bb4293860fd4f1018e7` |
| `public/partners/obec-sosnova.svg` | `053e455eb4d10826baea07b1a1853e684776816875829cd525bc08ac21dd0178` |
| `public/partners/vt-creative.svg` | `057bebb51cf3bb4cf763fa061fb955ed09d79e462e2dbe7f0d44332634f8cdd8` |

Logo SHA-256 values represent the UTF-8 file content with LF line endings as
stored in Git. The validator normalizes Windows checkout line endings before
hashing so the approved asset identity is stable across environments.

## Obsah schváleného ZIP

SHA-256 archivních položek (ověřená integrita ZIP CRC):

| Položka | SHA-256 |
| --- | --- |
| `SPARTA_SOSNOVA_Tabulka_souteze_2026-2027_AUDIT(1).xlsx` | `7fff9722c55e017054a133fcd5147f9f3c2d92a0bff56ea0005a836628b3a5e4` |
| `Sparta_Sosnova_Rozpis_ChatGPT.csv` | `2d62bd831216ae5075837de47c03679103dcee55ca815f649720e795ddd5b104` |
| Logo Obec Sosnová PNG | `11657731ab05fb0a61c05a3dac37968986875fa55524960c3adc46abb815a0f1` |
| Logo VT CREATIVE studio PNG | `74f622aac3d7e8a6f02c4aba0056d45293aaae9f21ac19ea28c1c19c908493a8` |
| Logo Avej VENDING PNG | `1d123d7297b5bd89fdb5a3a5e8a3966d5294cb326e6eb766f5eea8083f652500` |

Jména tří log položek v ZIP zachovávají původní diakritiku. Kontrolní součty
výše identifikují jejich původní PNG bajty; schválené publikované SVG zůstávají
samostatnými soubory s hashi uvedenými výše.

The roster and partner CSVs are from the previously delivered review package.
That package's older README says the data still needs review. The owner's
current approval above supersedes that review gate only for the historical
roster snapshot and the three named partner records/logos; it does not supply
missing website URLs or external IDs. The ZIP is preserved with its archive
checksum and member checksums above.

## Evidence classification

- **OWNER-APPROVED:** source use and the decisions listed above.
- **SOURCE-RECORDED:** the audit XLSX reports its screenshot method, internal
  arithmetic reconciliation and a partially reconstructed final row.
- **NOT INDEPENDENTLY VERIFIED:** screenshot bytes, current FAČR state, source
  timezone and the reconstructed final-row values.
- **NOT LIVE-SYNCHRONIZED:** imported historical snapshot.
- **UNKNOWN:** undocumented source timezone, absent external IDs and URLs not
  supplied by approved evidence.

## Ochrana neveřejného podkladu — 2. 12. 2026

Soubor `prior_club_data_package_readme.md` nepatřil do schváleného ZIPu ani do
schválených podkladů MASTER 02. Z kandidáta PR #73 byl odstraněn. Originál je
uchován mimo sledovaný Git prostor v lokálním soukromém úložišti důkazů;
konkrétně `C:\Users\vacla\AppData\Local\SPARTA-Sosnova\private-evidence\20261202-pr73\prior_club_data_package_readme.md`.
Přístup dědí pouze SYSTEM, Administrators a účet vlastníka. SHA-256:
`F91509DCB197F0F1E362EBF7E935F6EC438A682D4F420C2D1299F3698FB313B4`.

Kontrola současné i jediné historické verze v commitu
`20f8a8d9fc7547e7494c922e2f2437f6b43144ca` nenašla přihlašovací údaje,
tokeny, osobní kontaktní údaje ani neveřejné mediální soubory. Text uvádí
historické souhrny a jména vedení, která již byla obsažena v `main` před PR
#73 a jejichž aktuální podobu řeší schválené klubové podklady. Repo je private.
Historický Git objekt zůstává dosažitelný; při tomto nálezu není doložen důvod
pro přepis historie. Pokud budoucí klasifikace označí obsah za citlivý, historie
se bude řešit samostatným návrhem a novým výslovným schválením vlastníka.
