# T021 — Public Teams

**Stav:** REVIEW
**Větev:** `codex/t021-public-teams`

## Rozsah

- veřejný seznam `/tymy` pouze z aktivních `team_seasons` aktuální aktivní sezony;
- detail `/tymy/[team-slug]` s identitou, sezonou, ověřenou soutěží,
  realizačním týmem a aktuální soupiskou;
- číslo dresu, pozice a kapitán vycházejí výhradně z aktivního a časově platného
  `player_team_memberships` záznamu dané týmové sezony;
- publikovaní hráči a členové staffu jsou dále omezeni existujícími RLS policies;
- neplatný, neexistující nebo neaktivní slug vrací veřejnou 404;
- route-specific metadata, canonical, sitemap, loading/error/empty stavy,
  responzivita a ovládání klávesnicí.

## Rozhodnutí

- Seznam nevychází pouze z `teams.status`; root query je `team_seasons`, aby se
  nezobrazil tým bez aktivního kontextu aktuální sezony.
- Obrázek týmové sezony má přednost před výchozím obrázkem trvalého týmu.
- Soutěž se načítá přes existující `competition_editions` a
  `competition_team_entries` contract.
- Zápasový přehled nebyl přidán: autoritativní data záměrně neobsahují zápasy s
  neověřenými termíny. Nebyla vytvořena náhradní data.

## Scope guard

- žádná DB migrace, změna RLS, seed, tabulka ani dependency;
- žádná hráčská, zápasová, tabulková, statistická, obsahová, CMS, admin nebo auth
  routa;
- žádný externí sportovní zdroj.

## Ověření

- cílené unit/component/integration testy: PASS;
- TypeScript: PASS;
- ESLint: PASS;
- produkční build bez public Supabase konfigurace: PASS;
- kompletní gate, Playwright se skutečným lokálním Supabase a CI evidence budou
  doplněny před označením ticketu DONE.
