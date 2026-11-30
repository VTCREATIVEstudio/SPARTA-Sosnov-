# MASTER 01 / T035 — staging, recovery a integrační runbook

**Aktualizováno:** 30. 11. 2026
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
5. Vercel SSO a Deployment Protection se během testu neobcházejí. Předchozí
   READY deployment na SHA `b829059c85d5fbe36be60859808cd423d375fde8` není
   důkazem nasazení novějšího konečného SHA.

Aktuální suite prochází 16 veřejných tras včetně dynamických fallbacků ve
čtyřech šířkách. Kontroluje HTTP 200, hlavní nadpis, banner/main/footer,
konkrétní nedostupný stav, technické/secret-like řetězce, horizontální overflow,
navigační odkazy, mobilní menu a dostupnost administrace. `/admin` zůstává 404
a `noindex`; Preview `robots.txt` blokuje indexaci. Sedm testů pokrývá všechny
tyto scénáře. Ruční kontrola screenshotů 320/390/768/1440 px neukázala
horizontální přetékání ani chybné ořezy. Není to úplný WCAG audit, datová QA,
autentizační test ani živá kontrola nové chráněné Vercel URL.

## 2. Skutečná produkční obnova a snapshot

Skutečný databázový archiv byl obnoven v M5 scratch databázi na šifrovaném P:
pod PostgreSQL rolí sandboxu, s archivem připojeným read-only jako `/backup`,
bez síťového rozhraní a bez publikovaných portů. Obnova použila
`--no-owner --no-acl`. Původní archiv a oba ověřené šifrované backupy zůstaly
nedotčeny. Dnešní kontejner M5 byl po read-only srovnání zastaven; scratch
`pgdata` zůstává zachován.

Nový dotaz
[`supabase/audit/t035_sec_04_rollback_snapshot.sql`](../supabase/audit/t035_sec_04_rollback_snapshot.sql)
vrací pouze katalogový JSON: role bez heslových polí, členství včetně grantora
a PostgreSQL 16+ options, vlastníky, raw ACL i jednotlivé grantory/privileges
pro přesných 31 aplikačních tabulek, jejich sloupcové ACL, vlastněnou sekvenci,
devět dotčených funkcí a všechny default ACL. Nečte uživatelské řádky, soubory,
hesla ani Auth sessions. Byl spuštěn read-only proti produkci i obnovenému cíli.

| Katalogová oblast | Produkční snapshot | Obnovený cíl | Význam |
| --- | ---: | ---: | --- |
| Neprivilegované a systémové role mimo `pg_*` | 16 | 14 | Chybí `cli_login_postgres` a `supabase_realtime_admin`; jejich produkční atributy se slepě nekopírují. |
| Role memberships | 25 | 21 | Čtyři produkční vazby nejsou v cíli; grantory a options se musí mapovat, nikoli odhadovat. |
| Aplikační tabulky/owner | 31, `postgres` | 31, `supabase_admin` | Vlastník každé tabulky je jiný; kandidátní migrace vyžaduje `postgres` a fail-closed skončí. |
| Přímé tabulkové ACL položky | 766 | 0 | Restore bez ACL neodpovídá zdrojové baseline. |
| Sloupcové ACL položky | 31 | 0 | Skryté sloupce/allowlist nejsou ve scratch cíli obnoveny. |
| Vlastněná aplikační sekvence | 1, 9 ACL položek | 1, 0 ACL položek | Vlastník cíle je také `supabase_admin`. |
| Dotčené funkce | 9, 29 ACL položek | 9, 0 explicitních ACL položek | Vlastník cíle je `supabase_admin`, nikoli zdrojový `postgres`. |
| Default ACL | 24 objektů, 300 ACL položek | 0 | Nelze prokázat budoucí granty ani bezpečný rollback defaultů. |
| Efektivní matice 31 × 3 role × 8 práv | 744 řádků | 744 řádků | Žádná z 744 položek nevytváří plnou baseline parity; efektivní rozdíly jsou 248 pro každou API roli. |

Produkční role `supabase_admin` má proti sandboxu také odlišné role settings.
Žádné atributy privilegovaných rolí, ACL ani membership nebyly do cíle
přehrány. Funkční RLS po obnově, obnovený Auth service, syntetické přihlášení
proti tomuto skutečnému archivu a negativní přístupové scénáře se neprovedly.
Předchozí syntetický CI restore 42705680867 pokrýval pouze vlastní syntetická
data. Backup inventory uváděl nula produkčních Storage objektů, takže obnova
Storage souborů z této konkrétní zálohy není ověřitelná ani deklarovaná.

### Bezpečný další recovery průchod

1. Před jakoukoli produkční změnou znovu pořídit fresh read-only snapshot a
   ověřit identitu šifrované zdrojové kopie.
2. Založit nový jedinečný scratch cíl v šifrovaném disku, read-only připojit
   archiv, nastavit `network=none` a nepublikovat porty.
3. Srovnat přesný snapshot z výše uvedeného SQL. Vytvořit explicitní
   neprivilegované role mapování pouze tam, kde je zdůvodněno a otestováno;
   nevkládat produkční hesla ani privilegované atributy.
4. Zajistit kompatibilitu owner/grantor a ACL baseline bez změny zdrojového
   archivu. Pokud přesná shoda není dosažitelná bezpečným mapováním, STOP.
5. Až nad kompatibilním disposable cílem aplikovat kandidátní migraci, ověřit
   její catalog/effective ACL/RLS kontrakty, vytvořit rollback přímo z raw
   snapshotu a ověřit migraci **i rollback** proti stejné výchozí baseline.
6. Je-li potřebný Auth test, spustit pouze lokální GoTrue s jednou syntetickou
   identitou a samostatnými testovacími tajnými údaji; Storage testuje jen
   syntetické soubory a oddělený manifest.
7. Před koncem ověřit network `none`, read-only source mount a zastavit pouze
   přesně pojmenovaný M5 kontejner. Nic automaticky nemazat.

V aktuálním běhu krok 4 selhal na zjištěném owner/ACL rozdílu. Proto nebyla
vytvořena ani vyzkoušena rollback SQL; opačné GRANT/REVOKE příkazy z migrace
nejsou snapshot-derived rollback. Produkční migrace ani produkční data se
nezměnily.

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

| Položka | Stav 30. 11. 2026 | Kdo/kde ověří |
| --- | --- | --- |
| Vzdálený `main` | `46948211e3798db187108168afe75ca4256703b3`; před tvorbou finálního kandidáta vždy obnovit. | Operátor před merge |
| GitHub Actions | Zapnuté. Privátní repo API vrátilo 403 pro účinnou branch protection/rulesets; vynucení a required checks jsou UNKNOWN. | Vlastník: [Branches](https://github.com/VTCREATIVEstudio/SPARTA-Sosnov-/settings/branches), [Rulesets](https://github.com/VTCREATIVEstudio/SPARTA-Sosnov-/settings/rules) |
| Vercel Preview protection | `SSO` enabled pro všechna nasazení; žádný bypass použit. | [Deployment Protection](https://vercel.com/vaclav2/sparta-sosnova/settings/deployment-protection) |
| Vercel Ignored Build Step | Poslední pozorované `exit 0` přeskočí automatické buildy; dostupné project API toto pole nevrací a aktuální UI musí vlastník potvrdit. | Vlastník: [Git settings](https://vercel.com/vaclav2/sparta-sosnova/settings/git) |
| Vercel production auto-deploy | Historické canceled pokusy nic neprokazují o dalším merge. | Vlastník ověří branch/deploy nastavení v tomtéž Git settings |
| Supabase auto migration | `Deploy to production` a merge trigger nejsou aktuálně přímo ověřené; stav „disabled“ ze 10. 10. je pouze historické potvrzení vlastníka. | Vlastník: [GitHub integration](https://supabase.com/dashboard/project/gugowshjjaooxfpagmje/integrations/github) |
| Kandidátní ACL migrace | Do produkce nenasazena; PR #72/CI není povolení k aplikaci. Migrace mění future defaults `postgres` globálně pro funkce a veřejně v `public`/`private`. | Owner review + ověřená rollback baseline |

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

**Výsledek:** integrační kandidát zůstává v review/blocked stavu pro merge.
Bez kompatibilní skutečné obnovy a otestovaného rollbacku se nepoužije
`READY FOR OWNER MERGE REVIEW`. `READY FOR FEATURE DEVELOPMENT` vyžaduje
schválenou integraci a ověřený integrovaný stav.
