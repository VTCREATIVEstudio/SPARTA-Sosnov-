# T029-F4-02 — reprodukovatelný schema-drift audit

**Stav:** BLOCKED do získání porovnatelných produkčních a lokálních snapshotů.
**Rozsah:** read-only porovnání katalogu `public`; žádné aplikační řádky, zápisy,
migrace, opravy migration history ani deployment.

## Baseline a očekávaný rozdíl

Schválená produkční baseline obsahuje přesně těchto 11 migrací:

`20260831160000`, `20260831161000`, `20260831162000`, `20260831163000`,
`20260831164000`, `20260831165000`, `20260906190035`, `20260928125841`,
`20260928153205`, `20261009120000`, `20261009140000`.

F4-01 migrace `20261009210000_f4_restrict_anon_public_columns.sql` do produkční
baseline nepatří. Porovnání produkce proti čisté databázi vytvořené z 11 výše
uvedených migrací proto určuje **skutečný drift**. Samostatný snapshot databáze
vytvořené z aktuálního PR (12 migrací) ukazuje **očekávaný kandidátní rozdíl
F4-01**. Tato očekávaná změna grantů se nesmí zaměnit za drift ani započítat
jako nasazenou opravu.

## Reprodukce

1. Zaznamenej přesný `origin/main` SHA a ověř, že odpovídá schválené baseline.
   V této revizi je to `3cfe94b9d99d3509cf93ea7b510ce2948c715e3c`. Pro baseline
   použij čistý checkout tohoto SHA; nepoužívej pracovní databázi PR, která už
   obsahuje F4-01.
2. V izolovaném lokálním Supabase projektu proveď `supabase db reset --local`.
   Ověř `supabase migration list --local`: lokální databáze musí obsahovat
   právě 11 uvedených migrací. Pokud Docker/Supabase nejsou dostupné, baseline
   se nevydává za ověřenou.
3. Na této baseline spusť read-only dotaz
   [`../supabase/audit/t029_schema_snapshot.sql`](../supabase/audit/t029_schema_snapshot.sql)
   a ulož jediný JSON výsledek jako `baseline-11.json`.
4. Ověř cílový projekt a spusť tentýž SELECT-only dotaz v produkčním SQL Editoru
   v read-only transakci. Ulož jediný JSON výsledek jako `production.json`.
   Nepoužívej service-role klíč v klientovi, nevypisuj connection string a
   nepřidávej výstup s aplikačními řádky.
5. V samostatné čisté lokální DB PR spusť `supabase db reset --local`, ověř
   stejných 11 baseline migrací plus F4-01 migraci a ulož výsledek dotazu jako
   `candidate-12.json`.
6. Ve třech souborech musí být přímo JSON objekt vrácený dotazem. Porovnej je:

   ```powershell
   node scripts/t029-compare-schema-snapshots.mjs `
     .\baseline-11.json .\production.json .\candidate-12.json
   ```

   `baseline_vs_production` musí mít `NO_SCHEMA_DRIFT` a nula rozdílů, než lze
   schema-drift položku uzavřít. Každý rozdíl je skutečný drift k posouzení;
   automaticky se nepotlačuje. `baseline_vs_f4_01_candidate` vypisuje kandidátní
   změny proti 11-migrační baseline. Ověř, že se týkají výhradně grantů pro
   `media_assets`, `articles` a `site_settings` a odpovídají přesnému SQL
   F4-01. Nečekané tabulky, sloupce, typy, constrainty, RLS, policies nebo
   funkce znamenají STOP a review.

Snapshot zahrnuje tabulky a RLS příznaky, sloupce včetně typů/defaultů,
constraints a jejich validaci, policy definice, tabulkové a sloupcové ACL,
efektivní anon tabulková práva, efektivní anon `SELECT` pro každý sloupec a
funkce včetně identity argumentů, návratového typu, volatility, `SECURITY
DEFINER`, konfigurace (`search_path`), hashe těla a ACL/efektivního `EXECUTE`.
Výstup lze vytvořit pouze read-only SELECTem ze systémových katalogů.
CI spouští tentýž dotaz na čerstvé lokální databázi PR, aby ověřilo jeho SQL
syntaxi a kandidátní snapshot. CI nemá produkční přístup; tento krok sám o sobě
nepotvrzuje shodu s produkcí ani 11-migrační baseline.

## Očekávaná F4-01 odchylka

F4-01 ruší tabulkový `SELECT` pro `anon`/`PUBLIC` na třech obsahových tabulkách,
odstraňuje případné staré sloupcové granty a obnovuje úzký veřejný allowlist.
Efektivní `anon SELECT` má po migraci zůstat pravdivý pro veřejné sloupce a být
nepravdivý pro přesně těchto 12 interních sloupců:

- `media_assets`: `original_filename`, `size_bytes`, `source_note`,
  `uploaded_by`, `created_at`, `updated_at`;
- `articles`: `author_profile_id`, `created_at`, `updated_at`;
- `site_settings`: `updated_by`, `created_at`, `updated_at`.

Tento kandidátní rozdíl je očekávaný pouze vůči 11-migrační baseline. Produkční
údaj `anon SELECT = true` pro 12/12 je samostatně doložené neopravené riziko;
F4-01 není nasazena.

## Doložená produkční evidence k 10. 10. 2026

Předaná owner evidence uvádí přesnou shodu historie migrací 11/11; `public` má
31 tabulek, 288 sloupců, 213 constraints, 142 RLS policies a 6 funkcí. RLS je
zapnuto na 31/31 tabulkách a anonymní tabulkové zápisy jsou zakázány na 31/31.
Anonymní čtení je `articles` 16/16, `media_assets` 14/14 a `site_settings`
13/13 sloupců. Všech 12 chráněných interních sloupců F4-01 je nadále čitelných
roli `anon`. Pět kontrolovaných FK je validních. RPC
`get_public_matches` má pouze částečně ověřené produkční tělo, `search_path` a
ACL.

Jde o předané výsledky, nikoli nezávislé spuštění tohoto postupu. Bez tří JSON
snapshotů nelze tvrdit shodu katalogu ani absenci skutečného driftu. Samotných
11/11 migrací potvrzuje pouze migration history, nikoli shodu aktuálního schématu.

## Výsledek / blokace

- **Skutečný drift:** UNKNOWN — porovnání snapshotů nebylo provedeno.
- **F4-01 očekávaný rozdíl:** přesný rozsah je definován migrací; nenastal v
  produkci, která stále uděluje efektivní anon `SELECT` na 12/12 sloupcích.
- **F4-02:** BLOCKED — vedle snapshotů zbývá úplné nezávislé ověření živého RPC
  těla/`search_path`/ACL, dalších grantů a připravenosti veřejného obsahu a
  hostingu.
- **T029:** BLOCKED. Tento postup ani jeho budoucí PASS neschvaluje migraci,
  merge, deployment ani launch.
