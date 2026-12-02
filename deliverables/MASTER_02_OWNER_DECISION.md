# MASTER 02 — rozhodnutí vlastníka a evidence zdrojů

**Výchozí stav:** commit `c0257979e28abce761ec697f110430e868ca0cfe` na větvi
`codex/master-02-data-integration`.

## Rozhodnutí vlastníka

- Balíček `SPARTA_SOSNOVA_Podklady_2026-2027.zip` je schválen jako autoritativní
  výchozí podklad. Tento konkrétní ZIP nebyl v dostupných pracovních cestách
  nalezen; jeho obsah proto není vydáván za uložený ani hashovaný. Závislá data
  se zpracovávají pouze z níže uvedených dostupných zdrojů a výslovných rozhodnutí.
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
| `public/partners/avej-vending.svg` | `dd05f15bb9ac7f16fbb98f17d7032018c29b10b62fe574bcc36ffc54949a601a` |
| `public/partners/obec-sosnova.svg` | `b80679ba95e55ee7affb4848e36e67905b3af54fab0a1cc3c76587f1a8a037ec` |
| `public/partners/vt-creative.svg` | `44c94f29dc43c09cae136869abb9c8b676476060384430d763cbe43b0672178e` |

The roster and partner CSVs are from the previously delivered review package.
That package's older README says the data still needs review. The owner's
current approval above supersedes that review gate only for the historical
roster snapshot and the three named partner records/logos; it does not supply
missing website URLs or external IDs. The exact newly approved ZIP and its hash
remain unavailable in this workspace.

## Evidence classification

- **OWNER-APPROVED:** source use and the decisions listed above.
- **SOURCE-RECORDED:** the audit XLSX reports its screenshot method, internal
  arithmetic reconciliation and a partially reconstructed final row.
- **NOT INDEPENDENTLY VERIFIED:** screenshot bytes, current FAČR state, source
  timezone and the reconstructed final-row values.
- **NOT LIVE-SYNCHRONIZED:** imported historical snapshot.
- **UNKNOWN:** missing ZIP bytes, undocumented source timezone, absent external
  IDs and URLs not supplied by approved evidence.
