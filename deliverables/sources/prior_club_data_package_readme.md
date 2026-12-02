# SPARTA SOSNOVÁ — CLUB DATA PACKAGE 2026

**Stav: PARTIAL — READY FOR OWNER DATA REVIEW**
**Ověřeno:** 9. 11. 2026
**Rozsah:** neveřejný předávací balíček; žádný import ani databázová změna.

## Co balíček obsahuje

- `club.json`: klub, A-tým, sezona a soutěžní identita z projektu/FAČR; kontakty s nevyjasněným zveřejněním jsou vynechány.
- `players.csv`: 36 hráčských záznamů z aktuálního read-only snapshotu Supabase. Jména, čísla a pozice odpovídají schválenému seed snapshotu; jde o historické potvrzení z 31. 8. 2026, ne o nové potvrzení soupisky k dnešnímu dni.
- `partners.csv`: 3 aktivní partner records; URL loga a práva nejsou doložena.
- `matches.csv`: 2 sekundárně doložené kandidátní zápasy; oba potřebují potvrzení oficiálními záznamy, u 7. 11. chybí výsledek.
- `standings.json`: výslovný stav nedostupné autoritativní tabulky. Tabulka není dopočítaná ze zápasů.
- `media_manifest.csv`: 375 položek z lokální složky; soubory byly pouze čteny. SHA-256 všech 375 cest souhlasí, právo publikace není ověřeno u žádné.
- `media_candidates.csv`: 115 kandidátů pro loga/pozadí, soupisku, týmové fotografie, partnery a galerii; jsou určeni k lidské kontrole, ne k přímé publikaci.
- `sources.csv`, `PROJECT_HISTORY_FINDINGS.md`, `CODEX_HANDOFF.md`, `REVIEW_REQUIRED.md`.

## Úplnost a zdroje

| Doména | Záznamy | Stav |
| --- | ---: | --- |
| Zápasy 2026/27 | 2 kandidátní fixture | NEEDS_REVIEW; oficiální úplný rozpis/výsledky nebylo možné ověřit, FAČR odmítla přímé načtení (403) |
| Soutěžní tabulka | 0 ověřených řádků | UNAVAILABLE; oficiální pořadí/body nebyly dostupné |
| Klub / A-tým | 1 / 1 | oficiální FAČR identita ověřena; veřejné kontakty a vedení potřebují kontrolu |
| Hráči | 36 | OWNER-CONFIRMED historicky 31. 8.; vyžaduje potvrzení sezony 2026/27 a revizi duplicitních jmen |
| Vedení / staff | 2 záznamy z DB | NEEDS_REVIEW: prezident Otomar Němeček je v aktuální DB, starší klubová stránka uvádí Pavla Košíka jako předsedu |
| Partneři | 3 | jména a aktivní stav v DB; weby, současná loga a právo zveřejnění NEEDS_REVIEW |
| Média | 375 | hash PASS; 375/375 práv NEEDS_REVIEW |

## Omezení

FAČR je primární zdroj, ale její aktuální stránky soutěže/klubu při této kontrole vracely 403. Fotbalunas pro sezonu 2026/27 uvádí jinou soutěž a rozpis než FAČR/klubové materiály; jeho výsledky nejsou převzaty jako potvrzená data. Kompletní projektové konverzace nelze v tomto prostředí prohledat; shrnutí historie vychází z dostupného kontextu, nalezených souborů v ChatGPT Library a autoritativních dokumentů repozitáře.

## Bezpečné použití

Tento balíček není importní dávka T030/T031 a není schválením publikace. Nepředávat soubory z manifestu veřejnému webu. Před přípravou importu doplnit oficiální source URL a identifikátory zápasů, samostatně schválený kontrakt pro `standing_entries`, aktuální potvrzení soupisek a vedení a evidenci práv konkrétních mediálních variant.
