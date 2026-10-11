# T029-F4-01 — deployment runbook

**Stav dle postflightu 10. 10. 2026:** APPLIED / HISTORY RECORDED; technický postflight PASS; F4-07 nastavení MITIGATED / OWNER-CONFIRMED, tehdejší migrační přístup omezen CLI 403 · **migrace:** `20261009210000_f4_restrict_anon_public_columns.sql`

**Rozsah:** pouze granty `anon`/`PUBLIC` na `media_assets`, `articles` a `site_settings`. Tento dokument není schválením produkčního provedení.

## Historický read-only postflight — 10. 10. 2026

Dokumentační REWORK PR #33 dne 11. 10. 2026 zachovává tuto časově vymezenou
evidenci. Neprovedl nové nezávislé ověření produkce, nastavení integrace ani
CLI přístupu; níže uvedené výsledky nejsou potvrzením jejich dnešního stavu.

Následná kontrola od 02:52 UTC zjistila změnu proti původnímu preflightu:
produkce již obsahuje verzi `20261009210000` a odpovídající sloupcová práva.
Migrace se **nespouští znovu** a neprovádí se `migration repair`, protože je
již evidovaná. Níže uvedený postup nasazení popisuje původní očekávaný stav
před změnou; není pokynem k opakování na dnešní produkci.

| Kontrola | Výsledek a rozsah |
| --- | --- |
| Cíl | Supabase connector `list_projects` potvrzuje `Web_SPARTA_Sosnova`, ref `gugowshjjaooxfpagmje`, `ACTIVE_HEALTHY`; shodný ref je v lokálním linked projektu. |
| Historie | `list_migrations`: všech 12 verzí a názvů odpovídá souborům v merge commitu PR #32 `cecb5a9ce7e76dc99fc5d1b66a29398c115111f6`, včetně `20261009210000_f4_restrict_anon_public_columns`. Samotná historie nedokazuje schválení; původ provedení byl následně dohledán v logu níže. |
| Interní sloupce | Všech 12 existuje; efektivní anon `SELECT` je 12/12 **false**. Živý PostgREST se samostatným publishable klientem bez uživatelské session zamítl každý z 12 sloupců: HTTP 401, PostgreSQL `42501`. |
| Veřejný allowlist | 13/13 sloupců `articles`, 8/8 `media_assets`, 10/10 `site_settings` má efektivní anon `SELECT=true`; tabulkový `SELECT=false` na všech třech tabulkách. |
| RLS a vazby | RLS na 31/31 aplikačních tabulkách; anon nemá tabulkový INSERT/UPDATE/DELETE na žádné z nich. Pět FK uvedených v preflightu existuje a je validních. Kontrolované public read policies mají očekávané publikační podmínky. Nejde o nové úplné porovnání katalogových snapshotů. |
| Ostatní role | Všech 6 reprezentativních kontrol `authenticated`/`service_role` z části D postflightu zůstává `true`. |
| Veřejné Data API | Sedm PostgREST dotazů vrací HTTP 200 bez chyby: seznam/detail/sitemap článků, nastavení s favicon, seznam/detail galerií a partneři s logem. Dotazy používají veřejné sloupce a embedy podle současné datové vrstvy. Nastavení a partneři vrátili po jednom řádku; obsah řádků se do evidence nevypisoval. |
| Obsah a Storage | Read-only dotazy jako anon: 0 veřejných zápasů, článků a galerií. Oba buckety mají 0 objektů; `club-public` je public a `club-originals` private. Prázdné odpovědi neověřují render skutečného článku, fotografie ani galerie. |
| CLI | Supabase CLI 2.118.0: `supabase migration list --linked` stále končí `DbConfigLoginRoleStatusError`, HTTP 403, nedostatečné oprávnění k endpointu login role. Jde o blokaci tohoto CLI přístupu, nikoli důkaz chybějící historie; tu přečetl connector. |

**Dílčí výsledek:** technické kontroly sloupcových práv, uvedených veřejných
dotazů a migrační historie prošly. Webové UI ani produkční deploy nebyly
ověřeny. Technická náprava F4-01 je doložena v uvedeném rozsahu; samostatné
schválení produkčního kroku není doložené a proces řeší nález F4-07 níže. V tomto ověření
proběhly pouze read-only SQL/Data API operace; žádná migrace, oprava historie,
import, upload ani deploy. Hodnoty klíčů a privátní řádky nejsou v dokumentaci.

Před další migrací musí být zajištěný oprávněný operátor a řádný způsob
záznamu historie; přetrvávající 403 je stop podmínka. T029/F4-02 zůstávají
BLOCKED kvůli obsahu, médiím, hostingu a zbývajícím akceptačním důkazům.

Po potvrzení vypnutí automatického deploye byly kolem 05:18 UTC zopakovány
pouze kontroly historie a CLI: connector nadále vrací stejných 12 verzí a
názvů; linked CLI znovu vrací `DbConfigLoginRoleStatusError` / 403. Tato dílčí
kontrola neopakuje výše uvedený kompletní sloupcový/Data API postflight.

## F4-07 — automatické nasazení po merge

Původ změny byl dohledán read-only v Supabase `workflow_run_logs` pro interval
10. 10. 2026 01:17–01:20 UTC:

- 01:17:27 UTC: merge PR #32, SHA `cecb5a9ce7e76dc99fc5d1b66a29398c115111f6`.
- 01:18:04.552964 UTC: workflow klonuje Git větev `main`.
- 01:18:08.800447 UTC: `Applying migration... file=20261009210000_f4_restrict_anon_public_columns.sql`.
- 01:18:09 UTC: GitHub check aplikace `supabase`, název `Supabase Preview`,
  ID `114095882887`, končí SUCCESS na uvedeném merge SHA. Log vynechává seed
  chráněné větve; žádné funkce k deploymentu nenalezl.
- 01:26:32 UTC: teprve potom končí post-merge CI / verify `38012602877` SUCCESS.

`list_branches` současně potvrzuje výchozí produkční branch s `git_branch=main`
a `project_ref=gugowshjjaooxfpagmje`. Provedení migrace tak má doložený
automatický workflow, čas a návaznost na merge commit. Žádné samostatné
schválení produkčního provedení před tímto workflow není v tomto úkolu doložené.
Schválení merge neslouží jako zpětné schválení produkčního zápisu.

Oficiální [dokumentace GitHub integrace](https://supabase.com/docs/guides/deployment/branching/github-integration)
uvádí, že volba **Deploy to production** nasazuje při push/merge do produkční
větve. Přesná současná hodnota přepínače v Dashboardu nebyla přečtena: dostupný
prohlížeč vyžaduje přihlášení. Pozorované automatické provedení je ale doložené
výše. Codex nastavení integrace neměnil.

### Potvrzení vlastníka — 10. 10. 2026

Vlastník v tomto projektovém chatu sdělil: **„Deploy to production na supabase
bylo vypnuto“**. Jde o odpověď na požadavek vypnout tuto volbu pro projekt
`gugowshjjaooxfpagmje`. Náprava nastavení F4-07 se eviduje jako
**MITIGATED / OWNER-CONFIRMED**. Není to tvrzení o přímém ověření Codexem:
read-only kontrola stejného Dashboardu nadále ukázala přihlašovací stránku.
Přesný čas změny přepínače ani její auditní záznam nebyly získány.

**Další migrační preflight:** ověřit, že **Deploy to production** zůstává
vypnuté, a zapsat stav cílového projektu před dalším migračním merge. Změna
nastavení není souhlas s merge ani s produkčním nasazením. Samostatný DB deploy
vyžaduje explicitní approval vlastníka a oprávněného operátora s funkčním
přístupem a řádným zápisem migrační historie; stávající CLI 403 je nadále stop
podmínkou pro použití této cesty. F4-01 se znovu nespouští ani neopravuje její
již doložená historie. F4-02/T029 nejsou tímto připravené k vydání.

## Rizika a rozhodnutí

- Původní owner-reported audit potvrdil efektivní `anon SELECT` na všech 12 interních sloupcích. Postflight z 10. 10. 2026 výše již ověřil jejich zákaz; tento historický nález nelze používat jako aktuální stav produkce.
- Migrace nejprve odebere tabulkový i sloupcový `SELECT` rolím `anon` a `PUBLIC`, poté přidá minimální allowlist. `authenticated` a `service_role` nemění. `has_column_privilege` kontroluje efektivní právo; neočekávaný grant vyvolá výjimku a transakce se vrátí zpět.
- RLS ani řádky se nemění. RLS zůstává druhou hranicí; sloupcové granty omezují, která pole PostgREST může vrátit.
- Zachované relace PostgREST používají FK `articles.category_id`, `articles.cover_media_id`, `articles.team_id`, `articles.match_id` a `site_settings.favicon_media_id`. Média si ponechávají `id` a veřejná metadata pro cover, favicon, galerii a partnerská loga.
- Veřejné DTO jsou allowlistová: články vybírají veřejná pole a embed kategorie/cover/team/match; nastavení vrací kontakt, SEO, sociální odkazy, featured ID a favicon; media DTO vrací ID, object path, MIME, rozměry a alt text. Interní autor, provenance, název originálu, velikost a auditní časy se do DTO nepřenášejí.
- SQL Editor neaktualizuje automaticky `supabase_migrations.schema_migrations`. Přímé použití na vzdáleném projektu proto vyžaduje zvláštní následný krok pro evidenci verze; nepřidávej záznam ručně SQL příkazem. Supabase doporučuje vzdálené změny řídit migracemi a upozorňuje, že ruční SQL obchází historii ([Supabase Database Migrations](https://supabase.com/docs/guides/deployment/database-migrations)).
- Read-only katalogové porovnání a přesná 11-migrační baseline jsou doloženy v `docs/T029_F4_02_SCHEMA_DRIFT_AUDIT.md`; nebyl zjištěn neobjasněný drift. Produkční helper `rls_auto_enable()` je očekávaný platformní objekt, který migrace zabezpečuje. F4-02 a T029 zůstávají BLOCKED i po doloženém technickém postflightu F4-01, dokud neprojdou obsahové, hostingové a postflight gates.

## Historický postup před aplikací F4-01

Následující preflight, provedení a postflight uchovávají původní postup pro
tehdy neaplikovanou migraci. Produkční historie při kontrole 10. 10. 2026
už obsahovala 12/12 migrací; podmínka absence F4-01 proto pro tento projekt
není splněna. Nespouštět migraci ani opravu její existující historie znovu.

## Předpoklady a stop podmínky

Provedení je dovoleno až po samostatném výslovném schválení vlastníka, merge schváleného PR a ověření přesného merge SHA. Nespouštěj obsah nezkontrolovaného draftu.

Před SQL Editorem musí vlastník ověřit:

1. Otevřený Dashboard patří přesně do produkčního projektu `gugowshjjaooxfpagmje`; cílové prostředí je potvrzené druhou kontrolou.
2. Schválený merge commit obsahuje přesně uvedený migrační soubor a plnou historii předchozích migrací odpovídající produkci. Katalogová baseline a historie 11/11 jsou nyní doloženy v auditní evidenci; před provedením znovu ověř přesný cíl a aktuální vzdálenou historii. Jakýkoli rozdíl znamená **STOP**.
3. Preflight SQL níže potvrdil existenci tabulek/sloupců, očekávané FK, RLS, politiky a absenci verze `20261009210000` ve vzdálené historii. Neočekávaný výsledek znamená **STOP**, žádnou ruční opravu schématu/grantů.
4. Zaznamenána je kopie aktuálního výsledku preflightu, čas, projekt, provádějící osoba a merge SHA. SQL skript pochází z ověřeného merge commitu, nikoli ručně přepisované kopie.
5. Ještě před jakýmkoli SQL zápisem musí oprávněný operátor úspěšně ověřit linked přístup pro následnou řádnou evidenci migrace. Přetrvávající 403 znamená **STOP před zápisem**, nikoli povolení obejít evidenci přes SQL Editor.

## Read-only preflight SQL

Spusť před migrací v SQL Editoru. Dotazy nic nemění. Porovnej úplný výpis migrací s verzovanými soubory; výpis nesmí obsahovat cílovou verzi.

```sql
-- A. Vzdálená historie migrací; přesné dvojice version/name porovnej s repozitářem.
select version, name
from supabase_migrations.schema_migrations
order by version;

-- B. Cílové sloupce musí existovat; is_rls_enabled musí být true.
with expected(table_name, column_name) as (
  values
    ('media_assets', 'original_filename'), ('media_assets', 'size_bytes'),
    ('media_assets', 'source_note'), ('media_assets', 'uploaded_by'),
    ('media_assets', 'created_at'), ('media_assets', 'updated_at'),
    ('articles', 'author_profile_id'), ('articles', 'created_at'),
    ('articles', 'updated_at'),
    ('site_settings', 'updated_by'), ('site_settings', 'created_at'),
    ('site_settings', 'updated_at')
)
select e.table_name, e.column_name,
       (c.column_name is not null) as column_exists,
       coalesce(t.relrowsecurity, false) as rls_enabled,
       coalesce(t.relforcerowsecurity, false) as force_rls
from expected e
left join information_schema.columns c
  on c.table_schema = 'public'
 and c.table_name = e.table_name
 and c.column_name = e.column_name
left join pg_class t on t.oid = to_regclass(format('public.%I', e.table_name))
order by e.table_name, e.column_name;

-- C. FK sloužící veřejným PostgREST embedům musí být validní a zachované.
select conrelid::regclass as source_table,
       conname,
       confrelid::regclass as target_table,
       convalidated
from pg_constraint
where contype = 'f'
  and (
    (conrelid = 'public.articles'::regclass
      and confrelid in ('public.article_categories'::regclass,
                        'public.media_assets'::regclass,
                        'public.teams'::regclass,
                        'public.matches'::regclass))
    or (conrelid = 'public.site_settings'::regclass
      and confrelid = 'public.media_assets'::regclass)
  )
order by source_table::text, conname;

-- D. Zaznamenej stávající veřejné SELECT politiky; migrace je nesmí měnit.
select schemaname, tablename, policyname, permissive, roles, cmd, qual
from pg_policies
where schemaname = 'public'
  and tablename in ('media_assets', 'articles', 'site_settings')
order by tablename, policyname;

-- E. Ověř aktuální efektivní práva; před opravou se očekává true u 12 položek.
with blocked(table_name, column_name) as (
  values
    ('media_assets', 'original_filename'), ('media_assets', 'size_bytes'),
    ('media_assets', 'source_note'), ('media_assets', 'uploaded_by'),
    ('media_assets', 'created_at'), ('media_assets', 'updated_at'),
    ('articles', 'author_profile_id'), ('articles', 'created_at'),
    ('articles', 'updated_at'),
    ('site_settings', 'updated_by'), ('site_settings', 'created_at'),
    ('site_settings', 'updated_at')
)
select table_name, column_name,
       has_column_privilege('anon', format('public.%I', table_name), column_name, 'SELECT')
         as anon_can_select_before
from blocked
order by table_name, column_name;
```

**Preflight PASS:** všech 12 sloupců a všechna očekávaná FK existují; RLS a publikované read policies jsou přítomné; migrace není v historii; úplná historie a schéma odpovídají schválené repository baseline. Výpis nyní očekává `anon_can_select_before = true` pro všech 12 položek podle owner-reported auditu. Jakákoli odchylka znamená STOP a nové review.

## Provedení v Supabase Dashboard SQL Editoru

1. Až po splnění všech předpokladů otevři SQL Editor v potvrzeném produkčním projektu. Nevkládej service key ani jiný secret do SQL.
2. Z otevřeného merge SHA zkopíruj celý obsah `supabase/migrations/20261009210000_f4_restrict_anon_public_columns.sql`. Zachovej `BEGIN;` i závěrečný `COMMIT;` beze změny. Migrace obsahuje fail-closed kontrolu; výjimka znamená rollback celého bloku.
3. Spusť skript jako jediný celek jednou. Při chybě zapiš přesnou chybu a čas; neprováděj ruční `GRANT`, nepokračuj dalším SQL a ověř postflight. Při úspěchu ulož výsledek a čas.
4. Spusť postflight SQL níže. Pokračuj jen při všech očekávaných výsledcích a po pozitivním smoke veřejných API cest v aplikaci.
5. Protože SQL Editor sám historii nezapíše, oprávněný release operátor se schváleným repozitářem a správně propojeným produkčním projektem ověří `supabase migration list --linked`. Pokud verze není evidována, po potvrzení úspěšného postflight a přesného cílového projektu spusť `supabase migration repair --linked --status applied 20261009210000`, následně znovu `supabase migration list --linked` a read-only SQL kontroly tabulky `schema_migrations`. Tento příkaz pouze opravuje evidenci; SQL migraci znovu neprovádí. Nepoužívej jej, pokud cílový projekt nebo stav databáze není jistý. Při 403 zůstaň `APPLIED / HISTORY UNRECORDED / BLOCKED`; neprováděj přímý INSERT do interní tabulky.
6. Ulož bezpečnou evidenci: projekt/ref, merge SHA, verze migrace, aktér, UTC čas, výstup pre/postflight, CLI history výstup a smoke výsledky. Nezahrnuj privátní řádky ani secrets.

Supabase dokumentuje `migration repair` jako opravu vzdálené historie, která sama nespouští SQL; verze se porovnávají podle timestampu ([Supabase CLI reference](https://supabase.com/docs/reference/cli/supabase-test-db)).

## Read-only post-deployment SQL

Spusť po úspěšném provedení. Část A musí dát 12 řádků `anon_can_select = false`; B musí vrátit všechna veřejná oprávnění jako true; C musí ukázat tabulkový SELECT false a RLS true; D musí zachovat oprávnění `authenticated` a `service_role`. Spusť E jako role `anon` v jedné transakci; dotazy musí vykonat bez permission errorů i když tabulky jsou prázdné. Výsledky E obsahují pouze schválená veřejná pole.

```sql
-- A. Všech 12 chráněných sloupců: všechna efektivní anon práva musí být false.
with blocked(table_name, column_name) as (
  values
    ('media_assets', 'original_filename'), ('media_assets', 'size_bytes'),
    ('media_assets', 'source_note'), ('media_assets', 'uploaded_by'),
    ('media_assets', 'created_at'), ('media_assets', 'updated_at'),
    ('articles', 'author_profile_id'), ('articles', 'created_at'),
    ('articles', 'updated_at'),
    ('site_settings', 'updated_by'), ('site_settings', 'created_at'),
    ('site_settings', 'updated_at')
)
select table_name, column_name,
       has_column_privilege('anon', format('public.%I', table_name), column_name, 'SELECT')
         as anon_can_select
from blocked
order by table_name, column_name;

-- B. Allowlist veřejných sloupců: všechna efektivní anon práva musí být true.
with allowed(table_name, column_name) as (
  values
    ('media_assets', 'id'), ('media_assets', 'bucket_id'),
    ('media_assets', 'object_path'), ('media_assets', 'mime_type'),
    ('media_assets', 'width'), ('media_assets', 'height'),
    ('media_assets', 'alt_text'), ('media_assets', 'status'),
    ('articles', 'id'), ('articles', 'title'), ('articles', 'slug'),
    ('articles', 'excerpt'), ('articles', 'body'),
    ('articles', 'publication_status'), ('articles', 'published_at'),
    ('articles', 'category_id'), ('articles', 'cover_media_id'),
    ('articles', 'team_id'), ('articles', 'match_id'),
    ('articles', 'meta_title'), ('articles', 'meta_description'),
    ('site_settings', 'singleton'), ('site_settings', 'official_name'),
    ('site_settings', 'founded_year'), ('site_settings', 'default_meta_title'),
    ('site_settings', 'default_meta_description'), ('site_settings', 'contact'),
    ('site_settings', 'social_links'), ('site_settings', 'favicon_media_id'),
    ('site_settings', 'featured_article_id'), ('site_settings', 'featured_gallery_id')
)
select table_name, column_name,
       has_column_privilege('anon', format('public.%I', table_name), column_name, 'SELECT')
         as anon_can_select
from allowed
order by table_name, column_name;

-- C. Tabulkový SELECT nesmí být obnoven; RLS a FK musí zůstat.
select table_name,
       has_table_privilege('anon', format('public.%I', table_name), 'SELECT')
         as anon_has_table_select,
       (select relrowsecurity from pg_class
        where oid = to_regclass(format('public.%I', table_name))) as rls_enabled
from (values ('media_assets'), ('articles'), ('site_settings')) as tables(table_name)
order by table_name;

-- D. Migrace nesmí odebrat přístup administrátorským/serverovým rolím.
select role_name, table_name, column_name,
       has_column_privilege(role_name, format('public.%I', table_name), column_name, 'SELECT')
         as role_can_select
from (values
  ('authenticated', 'media_assets', 'uploaded_by'),
  ('authenticated', 'articles', 'author_profile_id'),
  ('authenticated', 'site_settings', 'updated_by'),
  ('service_role', 'media_assets', 'uploaded_by'),
  ('service_role', 'articles', 'author_profile_id'),
  ('service_role', 'site_settings', 'updated_by')
) as preserved(role_name, table_name, column_name)
order by role_name, table_name;

-- E. Ověření SQL/RLS kontraktu jako anon. Vykonání je read-only; rollback ukončí test.
begin;
set transaction read only;
set local role anon;
select a.title, a.slug, a.excerpt, a.published_at, a.body,
       c.name as category_name, c.slug as category_slug,
       m.object_path, m.mime_type, m.width, m.height, m.alt_text
from public.articles a
join public.article_categories c on c.id = a.category_id
left join public.media_assets m on m.id = a.cover_media_id
where a.publication_status = 'published'
  and a.published_at <= timezone('utc', now())
order by a.published_at desc, a.id asc
limit 1;

select s.official_name, s.founded_year, s.default_meta_title,
       s.default_meta_description, s.contact, s.social_links,
       s.featured_article_id, s.featured_gallery_id,
       m.object_path, m.mime_type, m.width, m.height, m.alt_text
from public.site_settings s
left join public.media_assets m on m.id = s.favicon_media_id
where s.singleton;

select g.slug, m.object_path, m.mime_type, m.width, m.height, m.alt_text
from public.galleries g
join public.gallery_media gm on gm.gallery_id = g.id
join public.media_assets m on m.id = gm.media_id
where g.publication_status = 'published'
  and g.published_at <= timezone('utc', now())
  and m.bucket_id = 'club-public'
  and m.status = 'active'
limit 1;
rollback;
```

Výsledek E porovnej s následným smoke přes anon Data API/PostgREST: `/`, `/kontakt`, `/novinky`, detail článku, `/galerie`, detail galerie a `/partneri`. SQL dotazy neověří PostgREST schema cache ani render UI. Zachovej aktuální RLS policies; žádný úspěch neodvozuj z prázdné množiny dat, ověř především bezchybný dotaz a HTTP odpověď veřejných endpointů.

Po dokončení zůstává F4-01 otevřený do doložení těchto výsledků; F4-02 a T029 zůstávají BLOCKED do doložení vlastních acceptance evidence.

## Recovery

- **Skript skončí chybou před COMMIT:** PostgreSQL transakce má být rollbacknutá. Ulož chybu, spusť pouze read-only postflight/preflight diagnostiku a zastav se. Najdi konkrétní dodatečný grant, drift nebo chybějící objekt; neobcházej fail-closed kontrolu.
- **Skript doběhne, ale chráněný sloupec je stále čitelný:** nepřidávej další široký `REVOKE` ani neměň RLS naslepo. Zastav aplikaci další migrace, zaznamenej efektivní právo a jeho zdroj (`PUBLIC`, role membership, schema drift), připrav cílenou opravu a nové review. Nikdy automaticky neobnovuj tabulkový `SELECT` ani nadměrné anon granty.
- **Veřejný endpoint selže:** zachovej minimální allowlist. Ověř přesný chybový sloupec, jeho existenci/FK a PostgREST odpověď; povol pouze konkrétní chybějící veřejný sloupec po doložení jeho použití v DTO/query a schválení opravy. Negrantuj celý řádek/tabulku.
- **DB správná, migrace chybí v historii:** nepouštěj SQL znovu a nevkládej řádek ručně. Po ověření stejného produkčního projektu a postflightu autorizovaný CLI operátor použije `migration repair --status applied` pro přesnou verzi. Pokud není dostupný nebo historie nesedí, ponech stav `APPLIED / HISTORY UNRECORDED / BLOCKED` a eskaluj vlastníkovi.
- **Potřeba návratu:** žádný automatický rollback grantů. Nejprve zdokumentuj incident a připrav úzce cílenou, reviewovanou forward migraci, která zachová zákaz interních polí a obnoví pouze prokázané veřejné sloupce. Zpětné udělení tabulkového SELECT není přijatelný recovery krok.

## Historická evidence při přípravě

- Při přípravě byl PR #32 draft a produkční SQL v tomto úkolu nebylo spuštěno. PR byl následně sloučen jako `cecb5a9ce7e76dc99fc5d1b66a29398c115111f6` s post-merge CI `38012602877` PASS. Pozdější historický postflight z 10. 10. 2026 je uveden nahoře.
- PR CI ověřuje lokální čerstvou Supabase/PostgREST a E2E, nikoli vzdálenou produkční DB.
- Vlastníkem dodané F4-02 údaje jsou částečné a owner-reported. Runbook uchovává původní proceduru; není pokynem k opakování migrace ani důkazem připravenosti release.
