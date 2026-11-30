# MASTER 01 / T035 — staging, recovery a integrační runbook

**Aktualizováno:** 1. 12. 2026
**Repo:** `VTCREATIVEstudio/SPARTA-Sosnov-`
**PR:** [#72](https://github.com/VTCREATIVEstudio/SPARTA-Sosnov-/pull/72), draft
**Větev:** `codex/t035-technical-integration`
**Výchozí main:** `46948211e3798db187108168afe75ca4256703b3`

## Stav a bezpečnostní hranice

Tento dokument zachycuje ověřený neprodukční postup a otevřené release brány.
PR #72 zůstává návrhem. Neautorizuje merge, produkční migraci, deployment,
produkční zápis, vytvoření cloudového projektu, placený tarif ani odstranění
záloh či scratch dat. Produkční SQL kontrola používá pouze `SELECT`; hodnoty
proměnných, klíče, hesla, sessions a aplikační řádky se neexportují.

## 1. Opakovatelné neprodukční prostředí

| Varianta | Ověřený stav | Rozhodnutí |
| --- | --- | --- |
| GitHub Actions + Supabase CLI | CI používá nový Ubuntu runner, připnutý CLI `2.116.0`, `npm run db:start`, verziované migrace, seed a syntetické PostgREST/RLS/Auth/Storage kontroly. Bez produkčních DB údajů. | **Používat jako kanonický izolovaný databázový staging.** Každý běh vzniká čistě a nevyžaduje placený cloud. |
| Lokální Supabase | `supabase/config.toml` má porty 54321/54322/54323. Na hostiteli jsou již jiné Supabase/restore kontejnery včetně DB portu 55422; existující stav se nesmí resetovat ani převzít jako čistý staging. | Zatím nezakládat další hostitelský stack. Pro deterministickou kontrolu použít CI runner; lokální start až po samostatné kontrole portů a vlastnictví kontejnerů. |
| Supabase cloud | Dostupný projekt `gugowshjjaooxfpagmje` je produkční; API nyní vrací pouze jeho větev `main`. Žádný samostatný testovací projekt/větev nebyl nalezen. | Cloudový testovací cíl není k dispozici. Jeho vytvoření/konfigurace vyžaduje souhlas vlastníka a nejprve potvrzení bezplatné dostupnosti. |
| Vercel Preview | SSO ochrana `all` je zapnutá. Preview metadata obsahují `SITE_URL`, ale žádné Preview `NEXT_PUBLIC_SUPABASE_*`, `SUPABASE_*` ani `POSTGRES_*` proměnné. Produkční proměnné nebyly dešifrovány ani zobrazeny. | Preview zůstává odpojené od produkční DB a renderuje bezpečné fallbacky. Chceme-li v budoucnu data-backed Preview, musí dostat oddělený testovací Supabase zdroj a syntetická nebo výslovně schválená veřejná data. |

### Opakování CI a Preview smoke

1. Push do neprodukční větve spustí `CI / verify`; jeho Supabase se vytvoří v
   čistém CI runneru z aktuálního repozitáře, migračního řetězce a seedu.
2. Spustí se lint, TypeScript, unit/integration a databázové testy, anonymní
   PostgREST kontrakty, Storage smoke, security kontroly, build a E2E.
3. `npm run test:e2e:preview` samostatně sestaví produkční build bez Supabase
   proměnných a ověří fallbackový Preview kontrakt.
4. CI ukládá screenshoty homepage a `/zapasy` pro 320, 390, 768 a 1440 px;
   při chybě ukládá i Playwright diagnostiku. Artefakt má retenci jeden den.
   Screenshoty nepředstavují pixel-perfect baseline ani QA skutečných dat.
5. Vercel SSO a Deployment Protection se během testu neobcházejí. Po každé
   dokumentační aktualizaci ověřit, že Preview odpovídá přesnému PR head SHA.

Aktuální suite prochází 16 veřejných tras včetně dynamických fallbacků ve
čtyřech šířkách. Kontroluje HTTP 200, hlavní nadpis, banner/main/footer,
konkrétní nedostupný stav, technické/secret-like řetězce, horizontální overflow,
navigační odkazy, mobilní menu a dostupnost administrace. `/admin` zůstává 404
a `noindex`; Preview `robots.txt` blokuje indexaci. Sedm testů pokrývá všechny
tyto scénáře. Ruční kontrola screenshotů 320/390/768/1440 px neukázala
horizontální přetékání ani chybné ořezy. Není to úplný WCAG audit, datová QA,
autentizační test ani živá kontrola nové chráněné Vercel URL.

Exact-head CI run `46527213477` na SHA
`13a57734ed573044281ebe99f790f8158a28819b` skončil **PASS**; zahrnul 49 E2E,
7/7 Preview smoke a samostatný PostgREST public/embed krok 6/6. Jeho vizuální
screenshoty a schema snapshoty byly staženy do složky mimo repozitář
`C:\Users\vacla\.codex\worktrees\t035-technical-integration\artifacts\ci-run-46527213477`.
Konečný běh po dokumentační aktualizaci se ověří na novém přesném SHA.

## 2. Skutečná produkční obnova a snapshot

Skutečný databázový archiv byl obnoven v M5 scratch databázi na šifrovaném P:
pod PostgreSQL rolí sandboxu, s archivem připojeným read-only jako `/backup`,
bez síťového rozhraní a bez publikovaných portů. Obnova použila
`--no-owner --no-acl`. M5 kontejner `t031-rb10-m5-20261130` zůstal zastavený;
jeho původní PGDATA a archiv nebyly měněny.

Nový dotaz
[`supabase/audit/t035_sec_04_rollback_snapshot.sql`](../supabase/audit/t035_sec_04_rollback_snapshot.sql)
vrací pouze katalogový JSON: role bez heslových polí, členství včetně grantora
a PostgreSQL 16+ options, vlastníky, raw ACL i jednotlivé grantory/privileges
pro přesných 31 aplikačních tabulek, jejich sloupcové ACL, vlastněnou sekvenci,
devět dotčených funkcí a všechny default ACL. Nečte uživatelské řádky, soubory,
hesla ani Auth sessions. Byl čerstvě spuštěn read-only proti produkci i M6.

Po zjištění příčiny vznikl samostatný M6 clone na `P:\T035-RB11-M6-20261201`
z M5 PGDATA (1 777 souborů, 71 759 287 bajtů). Kontejner
`t035-rb11-m6-20261201` používá stejnou image Supabase PostgreSQL 17.6.1.166,
`network=none`, žádné publikované porty a read-only mount archivu. Databáze
`rb10_restore` byl přepnut na vlastníka `postgres`; vlastník i raw ACL schémat
`public` a `private` se po obnově přesně shodují s produkcí. Aplikační ACL
baseline byla odvozena z čerstvého snapshotu.
Chybějící platformní role/memberships ani default ACL vlastníků
`supabase_admin`/`supabase_auth_admin` se nepřehrávaly.

| Katalogová oblast | Produkce | M5 původní restore | M6 po scoped obnově | Výsledek |
| --- | ---: | ---: | ---: | --- |
| Role mimo `pg_*` | 16 | 14 | 14 | Chybí platformní `cli_login_postgres` a `supabase_realtime_admin`; role nebyly vytvářeny. |
| Role memberships | 25 | 21 | 21 | Platformní metadata zůstala nedotčena; candidate membership guard prošel. |
| Aplikační tabulky/owner | 31, `postgres` | 31, `supabase_admin` | 31, `postgres` | Přesný owner kandidátní migrace v M6. |
| Přímé tabulkové ACL položky | 766 | 0 | 766 | Normalizované granty, grantory a options odpovídají snapshotu. |
| Sloupcové ACL položky | 31 | 0 | 31 | Normalizované položky odpovídají snapshotu. |
| Vlastněná aplikační sekvence | 1, 9 ACL položek | 1, 0 | 1, 9 | Owner `postgres`, normalizované ACL odpovídají snapshotu. |
| Dotčené funkce | 9, 29 ACL položek | 9, 0 | 9, 29 | Owners, ACL, SECURITY DEFINER a funkční settings odpovídají snapshotu. |
| Default ACL | 24 objektů, 300 ACL položek | 0 | 6 `postgres` řádků, 96 ACL položek | Obnoveny `postgres` defaulty pro `public` a `storage`; ostatní platformní defaulty se nepřehrály. |
| Efektivní matice aplikace | 744 položek | 248 rozdílů na každou API roli | Migrační postcondition + pgTAP prošly | M6 baseline před migrací odpovídala normalizovanému produkčnímu snapshotu. |

M6 nejprve prošel aplikačním katalogovým porovnáním. Kandidátní migrace
`20261128085859_t031_sec_04_consolidated_database_security.sql` se aplikovala
lokálně jako `postgres`; její vlastní fail-closed katalogové a efektivní
ACL/RLS kontroly prošly. Přímý databázový test
`080_t031_sec_04_consolidated_database_security.test.sql` pak skončil **22/22
pgTAP PASS**. První pokus odhalil rozdíl v ownerovi databáze/schématu po
`--no-owner --no-acl`; po zarovnání `rb10_restore` a `private` proběhl test znovu
v transakci. Všechna probe data i dočasné pgTAP rozšíření se rollbackem
odstranila.

Po úspěšné migraci se aplikoval samostatný rollback odvozený z raw snapshotu,
uložený na P: jako
`P:\T035-RB11-M6-20261201\rollback_from_source_snapshot.sql`. Po rollbacku
se normalizované grantor/grantee/privilege/grant-option položky a owner shodují
pro 31 tabulek, 31 sloupcových ACL, sekvenci, 9 funkcí a všech 6 `postgres`
default ACL řádků. Shodují se také SECURITY DEFINER a funkční settings. Pořadí
raw ACL textu se může mezi instancemi lišit; srovnání porovnává normalizované
ACL položky. Role/membership metadata a neaplikované platformní default ACL
zůstávají scope-limited a v tabulce výše jsou výslovně odlišeny.

Produkční role `supabase_admin` má proti sandboxu také odlišné role settings.
Žádné platformní atributy rolí ani chybějící memberships nebyly přehrány.
V M6 je ověřena přítomnost RLS/policies a ACL kontraktu; GoTrue/Auth service ani
syntetické přihlášení proti skutečnému archivu se netestovaly. Produkční
`storage.objects` i backup inventory obsahují 0 objektů; Storage byte
round-trip má stav **N/A**. Předchozí syntetický CI restore
42705680867 pokrýval pouze vlastní syntetická data.

Aktuální PAT `SPARTA-T031-DB-TEST` je v Supabase účtu nepřítomný; jeho
historické odvolání bylo potvrzeno. Použití/zneužití před odvoláním zůstává
**UNKNOWN**: dostupné projektové unified logs tento rozsah nedokládají a
Supabase Free neposkytuje Platform Audit Logs. Ostatní, nesouvisející tokeny
zůstaly beze změny.

### Bezpečný další recovery průchod

1. Zachovat M5 a archiv jako read-only referenci; M6 PGDATA i dva snapshotové
   SQL soubory ponechat na P: pro případnou kontrolu. Nic automaticky nemazat.
2. Před další recovery operací obnovit read-only produkční snapshot, zkontrolovat
   identitu zdrojové kopie a v novém scratchi opakovat isolated M6 postup.
3. Auth ověřit samostatným lokálním GoTrue s jednou syntetickou identitou a
   oddělenými testovacími secrets. Produkční Auth credentials nepoužívat.
4. Storage testovat jen tehdy, existuje-li ověřený zdrojový objekt; dnešní
   source inventory je 0/0, takže byte round-trip nelze provést.
5. Produkční migraci, merge a deployment držet odděleně; každá operace čeká na
   vlastní výslovný souhlas a splnění owner/infra bran.

## 3. G-03 — `public.get_public_matches`

- Funkce zachovává veřejné zápasy s odkazy na historické/archivované entity,
  které by anonymní invoker kvůli RLS nemohl všechny přečíst. Je umístěna v
  `public`, běží jako `SECURITY DEFINER` pod vlastníkem `postgres`, používá
  `SET search_path = ''` a kvalifikuje tabulky schématy.
- SQL je statické; není zde `EXECUTE` ani konkatenace vstupů do SQL. Filtr
  vyžaduje `m.is_public`. Výběr je explicitní a udržuje historické snapshoty
  jmen; příznak veřejné vazby týmu se odvodí z aktivního team-season/season.
- `p_status`/UUID/čas jsou typované vstupy; `p_sort_direction` ovlivňuje jen
  pevné CASE větve, nikoli SQL text. Velikost stránky se omezí na 1–100,
  offset na 0–1 000 000. Produkční read-only snapshot ukazuje explicitní
  EXECUTE grant pouze `anon` a `service_role`; není tam grant `PUBLIC` ani
  `authenticated`. Kandidátní migrace tento kontrakt i negative pgTAP případy
  zachovává.
- Riziko zátěže zůstává: `matched AS MATERIALIZED` a přesný `count(*)` mohou
  zpracovat všechny odpovídající veřejné zápasy při malé stránce. SQL limit
  omezuje odpověď, ne veškerou práci. Před veřejným loadem je třeba review
  indexů, limitů veřejných požadavků a pozorovatelnosti.
- Technické posouzení je v repozitáři a kandidát má adversariální testy; jiné
  nezávislé review a produktové přijetí přesného kontraktu ještě doloženo není.

## 4. Release status a pořadí

| Položka | Stav 1. 12. 2026 | Kdo/kde ověří |
| --- | --- | --- |
| Vzdálený `main` | `46948211e3798db187108168afe75ca4256703b3`; před tvorbou finálního kandidáta vždy obnovit. | Operátor před merge |
| GitHub Actions | Zapnuté. Privátní repo API vrátilo 403 pro účinnou branch protection/rulesets; vynucení a required checks jsou UNKNOWN. | Vlastník: [Branches](https://github.com/VTCREATIVEstudio/SPARTA-Sosnov-/settings/branches), [Rulesets](https://github.com/VTCREATIVEstudio/SPARTA-Sosnov-/settings/rules) |
| Vercel Preview protection | `SSO` enabled pro všechna nasazení; žádný bypass použit. | [Deployment Protection](https://vercel.com/vaclav2/sparta-sosnova/settings/deployment-protection) |
| Vercel Ignored Build Step | Aktuální podepsané UI ukazuje `Behavior: Don’t build anything`, `Command: exit 0`; běžné Git buildy přeskočí. Projektové nastavení nebylo změněno. | Vlastník potvrdí záměr a případné production override v [Git settings](https://vercel.com/vaclav2/sparta-sosnova/settings/git) |
| Vercel production auto-deploy | Historické canceled pokusy nic neprokazují o dalším merge. | Vlastník ověří branch/deploy nastavení v tomtéž Git settings |
| Supabase auto migration | Aktuální Integrations UI neukázalo GitHub migration trigger; `Deploy to production` a merge trigger jsou **UNKNOWN**. Produkční historie končí `20261009210000`; T031 kandidát se nenasadil. | Vlastník: [GitHub integration](https://supabase.com/dashboard/project/gugowshjjaooxfpagmje/integrations/github) |
| Kandidátní ACL migrace | Do produkce nenasazena. M6 isolated migration + snapshot-derived rollback prošly pro scoped aplikační baseline; chybí owner approval a plná platformní role/default-ACL parity. Migrace mění future defaults `postgres` globálně pro funkce a v `public`/`private`. | Owner review + fresh rollback baseline před jakýmkoli produkčním krokem |

### Release runbook — pouze po vyřešení všech předchozích bran

1. Fresh-read `origin/main`, PR head, open reviews, exact CI jobs a status
   zálohy; žádný zastaralý snapshot nepřebírat.
2. Před ACL migrací zachytit a zkontrolovat `t035_sec_04_rollback_snapshot.sql`
   na produkci a izolované obnově; porovnat role/options/grantors/owners/raw
   ACL/default ACL/effective matrix. Ověřit migraci **a** snapshot-derived
   rollback na přesně shodné baseline.
3. Vlastník ověří GitHub enforcement, Vercel automatic build/production
   settings, Deployment Protection a Supabase `Deploy to production`.
4. Vlastník zvlášť schválí merge PR #72. Merge provede přes GitHub PR; žádný
   přímý zápis do `main`.
5. Pokud migrace zůstane součástí merge, vyžadovat explicitní samostatné
   schválení její produkční aplikace. Před ní potvrdit fresh backup, migration
   runner/role a stejný přesný rollback snapshot. Nejprve provést migraci a
   ACL/RLS postflight podle schváleného pořadí, potom deploy aplikace; neznámý
   výsledek znamená STOP, ne retry.
6. Po každé schválené operaci ověřit migraci history, nové ACL a efektivní
   práva, public/admin smoke, ochranu dat, Vercel commit/alias a CI. Při
   neshodě použít jen předem otestovaný rollback z aktuálního snapshotu.

## 5. Konsolidované rozhodnutí vlastníka

Před novým feature vývojem / merge posoudit společně:

1. GitHub: potvrdit či zapnout skutečné branch protection/ruleset enforcement
   pro `main` a required `CI / verify`; doložit stav v repozitáři.
2. Supabase: zkontrolovat aktuální GitHub integraci a `Deploy to production`;
   potvrdit, které migrace spouští merge.
3. Hosting: potvrdit Ignored Build Step, production auto-deploy a SSO ochranu;
   rozhodnout, zda stačí fallback Preview/CI staging, nebo schválit samostatný
   bezplatný neprodukční Supabase projekt a oddělené Preview proměnné. Žádné
   produkční URL/keys nepoužívat.
4. Bezpečnost: přijmout přesný G-03 public contract a nákladový profil, určit
   nezávislého recenzenta; rozhodnout o kompenzacích a zbytkovém riziku chybějící
   kontroly uniklých hesel na Free. Tarif ani produkční nastavení se nemění.
5. Databáze: po kompatibilní obnově a ověřené rollback rehearsal samostatně
   rozhodnout o merge, produkční ACL migraci a aplikaci/web deploymentu. Každý
   z těchto kroků vyžaduje vlastní explicitní povolení.
6. Provoz: jmenovat vlastníka automatických záloh, retence, monitoring,
   off-site kopie, MFA správců, bezpečného credentials storage, DNS/domény a
   recovery kontaktů; stanovit bezplatné proveditelné varianty a schvalovací
   termín před produkčním spuštěním.

**Výsledek:** technická migrace/rollback rehearsal v M6 prošla v uvedeném scope.
T035 zůstává **BLOCKED pro owner gates**: branch enforcement, Supabase/Vercel
deploy spínače, nezávislé G-03 review, Auth riziko/audit rozsah, provozní
odpovědnost a schválení PR #72. PR #70 a #71 zůstávají OPEN/DRAFT a překrývají
se s kandidátem; vlastník rozhodne o jejich dalším stavu. `READY FOR OWNER MERGE
REVIEW` ani `READY FOR FEATURE DEVELOPMENT` zatím neplatí.
