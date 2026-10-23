# T029-F4-02 — reprodukovatelný schema-drift audit

**Stav:** historické katalogové porovnání před F4-01 je dokončeno; aktuální
read-only kontrola grantů F4-01 je v části níže. F4-02/T029 zůstávají BLOCKED.
**Rozsah:** read-only porovnání katalogu `public`; žádné aplikační řádky, zápisy,
migrace, opravy migration history ani deployment.

## Aktuální provozní evidence a CI — 23. 10. 2026

Tato kontrola ověřila aktuální Supabase stav, migrační historii, přesně 12
interních sloupcových oprávnění a počty vybraných obsahových tabulek. Neprovedla
nové úplné katalogové snapshot porovnání ani veřejné PostgREST dotazy. Výsledek
proto není nový `NO_UNEXPLAINED_SCHEMA_DRIFT` ani úplný T029 PASS.

- Projekt `Web_SPARTA_Sosnova` (`gugowshjjaooxfpagmje`, `eu-west-1`) hlásí
  `ACTIVE_HEALTHY`, PostgreSQL 17.6.
- Read-only migration history obsahuje přesně 12 verzí: `20260831160000`,
  `20260831161000`, `20260831162000`, `20260831163000`, `20260831164000`,
  `20260831165000`, `20260906190035`, `20260928125841`, `20260928153205`,
  `20261009120000`, `20261009140000`, `20261009210000`. Poslední migrace je
  `f4_restrict_anon_public_columns`; není důvod ji znovu aplikovat.
- Read-only `has_column_privilege('anon', ..., 'SELECT')` vrátilo `false` pro
  všech 12 interních sloupců: `media_assets` (`original_filename`, `size_bytes`,
  `source_note`, `uploaded_by`, `created_at`, `updated_at`), `articles`
  (`author_profile_id`, `created_at`, `updated_at`) a `site_settings`
  (`updated_by`, `created_at`, `updated_at`). Anonymní tabulkové zápisy nebyly
  nalezeny. Jde o současnou efektivní kontrolu těchto oprávnění; není to nový
  PostgREST průchod veřejnými dotazy.
- Aktuální počty: `matches=0`, `articles=0`, `galleries=0`,
  `gallery_media=0`, `partners=3`, `site_settings=1`, `teams=1`, `players=36`.
  Buckety `club-public` (public) a `club-originals` (private) mají po 0 objektů.
- Aktuální Security Advisor uvádí veřejně volatelnou `SECURITY DEFINER` RPC
  `get_public_matches` a vypnutou ochranu Auth proti uniklým heslům. Tato
  dokumentace jejich nové nezávislé payload/security review neprovádí.
- Dávka v4 nebyla nalezena v repozitáři ani v prohledané klubové záloze.
  Připojený Vercel účet neobsahuje projekt SPARTA; hosting u jiného poskytovatele
  tím není vyloučen. Hosting/preview, záloha a úspěšný restore test, produkční
  env, doména/DNS/TLS a release QA zůstávají **UNKNOWN/BLOCKED**. T031-02 je
  read-only exporter, nikoli plná DB/Storage záloha.
- GitHub `main` je `4910c1496e69525dccaef73555cd3c09de13f88c`; PR #43 (T029-S1)
  sloučilo opravu závislostí. Post-merge CI `39886445240` na přesném SHA je
  **SUCCESS** a produkční dependency audit uvedl 0 zranitelností. `next` i
  `eslint-config-next` byly aktualizovány `16.3.8` → `16.4.2`. Předchozí CI PR #42
  běhy `39883481617`, `39883687373` a `39883927265` historicky selhaly na
  kritickém Next.js dependency auditu; poslední běh se týkal HEAD
  `63ab5b68781ab7ada5fb3b9ea534c13e26a808a8`. Tento historical failure byl
  odstraněn z aktuálního `main`, nikoli zpětně změněn.
- Branch metadata při read-only kontrole vracela současně
  `protected=false` a `protection.enabled=true` s prázdnými required checks.
  GET branch protection a GET rulesets vrátily 403; vynucování pravidel je
  **UNKNOWN**. Pravidla nebyla změněna.

**Aktuální závěr:** F4-01 je podle migration history a read-only grant kontroly
technicky v tomto rozsahu napravená; historické P1 tvrzení o 12/12 čitelných
sloupcích popisuje stav před nasazením. Post-merge CI `39886445240` a dependency
audit jsou současné důkazy software gate na `main`, nikoli produkční drift
porovnání. T029 zůstává **BLOCKED** kvůli obsahu a médiím, dávce v4,
hostingu/preview, záloze/obnově, finální bezpečnostní akceptaci a release QA.
Tato kontrola neuděluje release souhlas.

**Časový rozsah:** katalogové porovnání níže zachycuje stav před aplikací
F4-01. Následná read-only kontrola 10. 10. 2026 od 02:52 UTC už nalezla
produkční historii 12/12 a všech 12 interních sloupců nepřístupných jako anon.
Historický postflight a jeho omezení jsou v
[`T029_F4_01_DEPLOYMENT_RUNBOOK.md`](T029_F4_01_DEPLOYMENT_RUNBOOK.md).
Následující výroky „není nasazena“ a 11-migrační baseline jsou historické;
nelze podle nich znovu aplikovat migraci ani posuzovat dnešní stav produkce.
Nové úplné porovnání katalogových snapshotů v následném ověření neproběhlo.
Dokumentační REWORK 11. 10. 2026 neprováděl nové živé ověření produkce.

## Historická baseline a očekávaný rozdíl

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

## Reprodukce historického porovnání před F4-01

1. Zaznamenej přesný `origin/main` SHA a ověř, že odpovídá schválené baseline.
   V této revizi je to `3cfe94b9d99d3509cf93ea7b510ce2948c715e3c`. Pro baseline
   použij čistý checkout tohoto SHA; nepoužívej pracovní databázi PR, která už
   obsahuje F4-01.
2. Zachovej běžící vývojový stack. Pro baseline a kandidáta vytvoř dva
   samostatné dočasné Supabase workdiry s unikátními `project_id` a volnými
   porty. Baseline workdir musí obsahovat přesně 11 migrací z `origin/main`,
   kandidát přesně těchto 11 migrací plus F4-01. V obou workdirách spusť
   `supabase start` a ověř `supabase migration list --local`; nepoužívej
   databázi aplikace ani existující lokální databázi.
3. V každém workdiru spusť stejný read-only SELECT:
   [`../supabase/audit/t029_schema_snapshot.sql`](../supabase/audit/t029_schema_snapshot.sql).
   Normalizuj CLI JSON výstup přes
   [`../scripts/t029-extract-schema-snapshot.mjs`](../scripts/t029-extract-schema-snapshot.mjs)
   na `baseline-11.json` a `candidate-12.json`.
4. V připojeném Supabase spusť tentýž SELECT-only dotaz na ověřeném produkčním
   projektu. Předej celý JSON výsledek lokálnímu extractor skriptu; skript
   rozbalí MCP `<untrusted-data-…>` obálku bez vykonávání jejího obsahu. Ulož
   `production.json` pouze do lokálního dočasného adresáře. Produkční JSON se
   neukládá do repozitáře ani CI artefaktu a neobsahuje aplikační řádky.
5. Porovnej snapshoty:

   ```powershell
   node scripts/t029-compare-schema-snapshots.mjs `
     .\baseline-11.json .\production.json .\candidate-12.json
   ```

   `baseline_vs_production` musí být `NO_UNEXPLAINED_SCHEMA_DRIFT`. Audit
   samostatně vypisuje přesně rozpoznaný hostovaný helper `rls_auto_enable()`;
   jiný rozdíl selže a vyžaduje review. `baseline_vs_f4_01_candidate` musí být
   `EXPECTED_F4_01_DELTA`; comparator sestaví očekávaný výsledek přímo z
   veřejného allowlistu a blokovaných sloupců v migraci a odmítne jakýkoli
   další rozdíl.

Snapshot zahrnuje tabulky a RLS příznaky, sloupce včetně typů/defaultů,
constraints a jejich validaci, policy definice, tabulkové a sloupcové ACL,
efektivní anon tabulková práva, efektivní anon `SELECT` pro každý sloupec a
funkce včetně identity argumentů, návratového typu, volatility, `SECURITY
DEFINER`, konfigurace (`search_path`), hashe těla a ACL/efektivního `EXECUTE`.
Hash těla nejprve převádí CRLF/CR na LF, aby Windows a Linux vytvořily shodný
otisk stejného PostgreSQL `prosrc`.
Výstup lze vytvořit pouze read-only SELECTem ze systémových katalogů.
CI pořizuje a krátkodobě publikuje pouze lokální 11/12 migrační snapshoty.
CI nemá produkční přístup a produkční snapshot se do artefaktu nepřidává.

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

## Doložená produkční evidence před následným postflightem

Read-only Supabase connector ověřil úplnou produkční historii: přesných 11/11
verzí i názvů odpovídá schváleným migracím `main`; F4-01 v ní není. `public` má
31 tabulek, 288 sloupců, 213 constraints, 142 RLS policies a 6 funkcí. RLS je
zapnuto na 31/31 tabulkách a anonymní tabulkové zápisy jsou zakázány na 31/31.
Anonymní čtení je `articles` 16/16, `media_assets` 14/14 a `site_settings`
13/13 sloupců. Všech 12 chráněných interních sloupců F4-01 je nadále čitelných
roli `anon`. Pět kontrolovaných FK je validních. Následné úplné katalogové
porovnání nezávisle ověřilo tělo RPC `get_public_matches`, `search_path` a ACL.

Kompletní produkční katalogový JSON byl získán připojeným read-only Supabase
dotazem do ověřeného projektu a předán lokálně; nevznikl produkční zápis.
Výstup odpovídá evidovaným počtům. Produkční JSON není součástí PR.

## Výsledek porovnání k 10. 10. 2026

- Čistá baseline `origin/main` `3cfe94b9d99d3509cf93ea7b510ce2948c715e3c`:
  11/11 migrací, 31 tabulek, 288 sloupců, 213 constraints, 142 policies,
  5 migračních funkcí, 0 views.
- Čistý PR kandidát: 12/12 migrací, stejné počty tabulek/sloupců/constraints/
  policies a 5 migračních funkcí, 0 views.
- Produkce: ověřené počty 31/288/213/142/6/0. Porovnání proti baseline
  neodhalilo neobjasněný drift (`NO_UNEXPLAINED_SCHEMA_DRIFT`). Jediný surový
  rozdíl je hostovaný `public.rls_auto_enable()` event trigger: baseline ho
  nemá, produkce jej má s `search_path=pg_catalog`, `SECURITY DEFINER` a
  `EXECUTE` jen pro `postgres`/`service_role`. Jeho přítomnost předvídá a ACL
  zabezpečuje migrace `20260831165000_harden_hosted_database.sql`.
- Po normalizaci line endings odpovídá tělo RPC `get_public_matches` baseline
  migraci; shodují se také katalogové `search_path` a ACL. Regresní pgTAP test
  vyžaduje přesně top-level klíče `items`, `total` a přesný allowlist klíčů
  položky. Veřejný JSON kontrakt se nezměnil.
- PR kandidát vykazuje `EXPECTED_F4_01_DELTA`, přesně rozsah migrace:
  12 interních sloupců přechází z efektivního anon `SELECT=true` na `false`,
  vzniká 31 explicitních sloupcových `SELECT` grantů pro veřejný allowlist a
  mizí tři tabulkové anon `SELECT` granty na `articles`, `media_assets` a
  `site_settings`. Ostatní katalogové objekty se proti 11-migrační baseline
  nezměnily.
- Produkce nadále zpřístupňuje všech 12 interních sloupců roli `anon`; F4-01
  proto není nasazena a tato evidence není schválením její migrace.

## Historický výsledek před F4-01

- **Skutečný drift:** žádný neobjasněný katalogový drift proti baseline.
  Surový rozdíl `rls_auto_enable()` je zdokumentovaný a zabezpečený hostovaný
  platformní helper, nikoli F4-01 změna.
- **F4-01 očekávaný rozdíl:** ověřen přesně na kandidátovi; v produkci nenastal,
  která stále uděluje efektivní anon `SELECT` na 12/12 sloupcích.
- **F4-02:** BLOCKED — snapshot porovnání a katalogové granty jsou ověřeny;
  zbývá náprava 12/12 interních anon `SELECT` práv přes samostatně schválenou
  F4-01, schválená veřejná data/Storage objekty, hosting/env/doména a následné
  produkční postflight kontroly.
- **T029:** BLOCKED. Tento postup ani jeho budoucí PASS neschvaluje migraci,
  merge, deployment ani launch.

## Zbývající blokace po postflightu 10. 10. 2026

Historický postflight z 10. 10. 2026 doložil historii 12/12, zákaz všech
12 interních anon SELECT práv a zachované veřejné přístupy. F4-01 proto
není vedena jako nadále neopravená produkční chyba a migrace se neopakuje.
F4-07 je **MITIGATED / OWNER-CONFIRMED**, bez nezávislého ověření nastavení.
F4-02/T029 zůstávají **BLOCKED** kvůli schválenému obsahu a médiím, doplnění
Storage objektů, hostingu a produkční konfiguraci, doméně/DNS/TLS a zbývajícím
release, akceptačním a bezpečnostním důkazům. Novější stav a omezený rozsah
důkazů jsou v části „Aktuální read-only provozní evidence — 23. 10. 2026“ výše.
Tato dokumentační aktualizace není úplný produkční audit ani schválení merge,
importu nebo deploymentu.
