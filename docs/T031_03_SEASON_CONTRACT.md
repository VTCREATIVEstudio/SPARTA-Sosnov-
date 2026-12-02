# T031-03 — ověření sezony 2026/2027 a kontrakt tabulky

> **Rozsah prvního vydání upraven 10. 11. 2026.** Podle [rozhodnutí vlastníka pro MVP B](T029_SCOPE_REVIEW_VARIANT_B.md) není doplnění plného historického zdrojového balíčku (všech 26 FAČR ID, tabulky 9. 11. a všech účastníků) bezpodmínečným blockerem *nesouvisejících* veřejných sekcí. Tento **kontrakt a jeho úplná dávka se nemění**: data BLOCKED, `can_apply: false`. Publikace případných jednotlivých zápasů musí mít svůj schválený bezpečný proces a důkazy; změna scope není automatická výjimka.

**Stav implementace — REVIEW. Datová brána — BLOCKED.**
Výchozí `main` `4cab8eb9bb7f60f195e37962e77f7efd0eda5aa0` po
[PR #65](https://github.com/VTCREATIVEstudio/SPARTA-Sosnov-/pull/65).
[Post-merge CI / verify](https://github.com/VTCREATIVEstudio/SPARTA-Sosnov-/actions/runs/42814969586)
je PASS na tomto SHA. `can_apply: false`.

> **Navazující rozhodnutí vlastníka (2. 12. 2026):** pozdější výslovné
> schválení podkladů a importu pro MASTER 02 řeší chybějící approval/screenshot
> blocker pouze pro samostatnou, omezenou MASTER 02 cestu popsanou v
> [`MASTER_02_INTEGRATION.md`](MASTER_02_INTEGRATION.md). Tento historický
> T031-03 offline kontrakt ani jeho `can_apply: false` se tím nemění. MASTER 02
> eviduje vlastní hashovaný vstup, neznámé zdrojové pásmo, samostatný čas
> importu a explicitní neověřenou/nesynchronizovanou provenienci; nevytváří
> FAČR externí ID ani netvrdí nezávislé ověření.

**Odpovědnost** Správce klubových dat a technický reviewer. Vlastník schvaluje
konkrétní podklady, mapování a obsah dávky. Závislosti jsou T031-DOC-01, katalog
T030 v2 a [krok 1C completion roadmap](audit-2026/COMPLETION_ROADMAP.md).

## Acceptance criteria a testy

| Požadavek | Ověření |
| --- | --- |
| Zachovat všech 26 zápasů a 14 řádků tabulky jako kandidáty. | SHA-256 obou kopií vstupů, kontrola CRC původního MVP ZIP a porovnání všech řádků podle hodnot. |
| Použít samostatný `standing-entries` v1. | Striktní Zod schémata dávky a baseline. T030 batch v1 a snapshot v2 mají své stávající formáty. |
| Převzít pořadí, body, statistiky a čas platnosti z oficiálního zdroje. | Test zachování pořadí, kontroly statistické konzistence, pásma, přesnosti snapshotu a hashů skutečných bajtů. |
| Vyžadovat jednoznačnou identitu a existující vazby. | Testy duplicit pořadí, UUID a účastníků, chybějícího soupeře a soutěžní účasti, nesprávné sezony a změny existující identity. |
| Vyloučit DB generovaná pole a nedoložené schválení. | Test odmítnutí `goal_difference`, chybějícího, změněného, odvolaného a expirovaného approval, zastaralého snímku a produkčního cíle. |
| Předat přehled všech otevřených položek. | Soukromý JSON registr a čitelný offline report obsahují 26 zápasů, 14 účastníků a tři partnery. Draft PR je bod pro nezávislou kontrolu. |

## Evidence zdrojů a mapování

Dvě místní kopie CSV a XLSX odpovídají hashům v
[evidenci vlastníka](T031_OWNER_DECISIONS_2026-2027.md). Oproti původnímu
`SPARTA_SOSNOVA_MVP_DATA_PACKAGE_V1_REVIEW.zip` se shoduje 26/26 zápasů
v kole, stranách, datu, čase a skóre a 14/14 řádků tabulky ve všech
statistikách a pořadí. Rozpis obsahuje 13 vyplněných výsledků. Tabulka má
180 týmových startů, 80 výher, 20 remíz, 80 proher, skóre 439:439 a 260 bodů.
Jde o shodu přenosu a aritmetiky. Přijetí závisí na primární evidenci FAČR.
Použit byl archiv z Downloads. Jiná lokální rozbalená složka s prázdným
`standings.json` obsahuje odlišnou revizi.

Mapovací registr obsahuje názvy přímo ze zdroje a odděluje klubovou identitu,
účastníka edice a cílové FK. Pro Spartu existuje podklad v seedu včetně
`teams → team_seasons → competition_team_entries`. Dva aliasy soupeřů jsou
doložené v seedu a jeden další kandidát pochází ze staršího lokálního
záznamu. U deseti soupeřů příslušný záznam v prověřených podkladech chybí.
Všechny vazby čekají na potvrzení v přesném neprodukčním cíli. Příslušnost
sdružených týmů, týmů A a rezerv B/C se musí doložit pro konkrétní ročník.

Partnery spojuje slug s existujícím SVG z repozitáře. Registr zachycuje přesné
SHA-256 pro Avej VENDING s.r.o. (`avej-vending.svg`), Obec Sosnová
(`obec-sosnova.svg`) a VT CREATIVE studio (`vt-creative.svg`). Jedno
partnerské UUID je explicitní v seedu a dvě pocházejí z archivního podkladu.
Seed zbývající partnery identifikuje přes slug. `partners.logo_media_id`
je volitelné FK do `media_assets`. Propojení na konkrétní DB médium a důkaz
práv k přesné verzi loga nejsou doložené.

Původní soubory, kandidáti, mapování a approval evidence se ukládají mimo
repozitář. Používají se místní soubory `T031-03-candidates.v1.json` a
`T031-03-OFFLINE-REPORT.md`. JSON registr má SHA-256
`762bd51c7832f302c9c3e263e0267bbfffdc68e244de74f85dc41131f5bbea29`.
Zachovává původní řádky a otevřené položky. Jeho formát je určen pro review
zdrojových kandidátů.

## Kontrakt `standing-entries` v1

Zdroj pravdy pro pole je
[standing-entries.ts](../scripts/content-intake/standing-entries.ts).
Vazby odpovídají
[migraci jádra](../supabase/migrations/20260831161000_core_domains.sql).
Dávka pokrývá jeden úplný snapshot jedné soutěžní edice.

| Část | Obsah |
| --- | --- |
| Dávka | `contract`, `schema_version: 1`, `batch_id`, úplná identita `target`, `competition_edition_id`, `season_id`, `prepared_at`, `source` a `rows`. |
| `source` | HTTPS odkaz FAČR, `competition_external_id` shodné s identitou edice v cílovém katalogu, `table_sha256` skutečných bajtů tabulkového souboru, jeden až čtyři `primary_sha256` prvotních dokladů v předaném pořadí, ověřený `participant_count` a čas snapshotu. |
| Čas snapshotu | `local_at` je místní datum a čas s minutovou přesností. `time_zone` je doložené pásmo IANA a `valid_at` je odpovídající ISO instant s offsetem nebo `Z`. Čas se musí shodovat při převodu, patřit do sezony a předcházet přípravě dávky nebo s ní být shodný. |
| `rows[]` | `source_participant_id` pro účastníka soutěžní edice, přesný `source_team_name` a `entry` s projekcí DB. |
| `entry` | Stabilní `id`, edice, právě jedno z `team_season_id` a `opponent_id`, `position`, `played`, `won`, `drawn`, `lost`, `goals_for`, `goals_against`, `points`, explicitní `is_public`. `goal_difference` generuje DB, takže striktní projekce jej odmítá. |
| Baseline | `standing-entries-baseline` v1, přesný `target`, `captured_at`, `export_ref`, rozsah `complete-standings-and-catalogue`, úplné `standing_entries` a šest katalogových projekcí podle T030. Projekce edice přidává `external_id`. Snímek cíle nesmí být starší než 24 hodin. |
| Nezávislé schválení | Soukromý trust soubor obsahuje `allowedTargets`, `productionProjectRefs`, `productionDbHosts` a `review` s `ref`, `state: accepted-for-planning`, `reviewed_at`, `expires_at` a `subject_sha256`. Subject je kanonický SHA-256 objektu `{ batch, baseline }`. |

Validátor kontroluje počty v rozsahu PostgreSQL `smallint`, souvislou řadu
pozic, jedinečnost ID a účastníků a sezónní účast interních týmů. Kontroluje
součet výher, remíz a proher, standardní bodování 3–1–0, vzájemnou bilanci
kompletní tabulky a konflikty s existujícími řádky. Případný oficiální bodový
odpočet nebo jiné schéma bodování vyžaduje evidenci a samostatné rozhodnutí
o verzi kontraktu. Pořadí a body se přebírají ze zdroje. Kontrolní rovnice
odhalují rozpor. `matches` se při práci s tabulkou nečte.

Snapshot a důkazy jsou metadata dávky. DB pro ně v `standing_entries` nemá
sloupce. Stávající kontrakt T030 a exporter T031-02 nevydávají baseline v1
pro tabulku. Jeho budoucí naplnění vyžaduje oprávněný a úplný neprodukční
snímek. Validátor může zkontrolovat strukturu, vazby v dodaných datech a
totožnost bajtů. Potvrzení obsahu prvotního dokladu, úplnosti exportu a
platnosti samotného souhlasu přebírá nezávislý reviewer.

### Lokální použití

```powershell
npm run content:standings:check -- --batch <JSON> --baseline <JSON> --table <soubor> --primary <důkaz> --trust <JSON>
```

`--primary` se opakuje pro každý doklad. Vstupní soubory patří mimo
repozitář, limit je 10 MiB na soubor. Report na stdout obsahuje cesty polí
a kódy blokací bez hodnot vstupů. Pro strukturně platnou dávku a baseline
obsahuje i subject hash pro následné nezávislé schválení. Kód 0 znamená `CONTRACT_CHECK_ONLY`,
1 `BLOCKED` a 2 chybu načtení nebo použití. Každý validační report má
`can_apply: false`. Nástroj nemá síťové ani zápisové rozhraní k DB.

## Rozhodnutí vlastníka před přijetím dávky

1. Dodat pro všech 26 zápasů oficiální ID a detailní URL FAČR, potvrdit strany,
   sportoviště, termíny v doloženém pásmu, přesuny a 13 vyplněných výsledků.
2. Dodat `IMG_4478.jpeg` a `IMG_4479.png` nebo rovnocenný úplný primární
   export s URL. Potvrdit pásmo času 9. 11. 2026 07:18, doložit Horní
   Libchavu a uzavřít rozpory u Dubice a Horní Libchavy.
3. Potvrdit všech 14 účastníků edice a cílové vazby včetně aliasů, rezerv a
   sdružení. Pokud v cílovém katalogu potřebné entity chybí, rozhodnout o
   jejich přípravě v samostatném rozsahu.
4. Potvrdit mapování tří partnerů a vazbu každé zvolené verze loga na
   konkrétní neveřejnou evidenci práv. Případné logo v DB potřebuje
   doložené `logo_media_id`.
5. Určit izolovaný cíl a oprávněného operátora, přístup a retenci podkladů.
   Po vyřešení zdrojů, mapování, baseline a viditelnosti schválit pro plánování
   přesnou dávku vázanou na její hash a cílový snímek.

Dřívější rozhodnutí zůstávají evidována podle T031-DOC-01. Konkrétní
dávka dosud nemá schválení. **STOP po Draft PR pro review vlastníka.**
