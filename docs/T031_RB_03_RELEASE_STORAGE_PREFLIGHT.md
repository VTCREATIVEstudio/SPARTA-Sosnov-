# SPARTA SOSNOVÁ — T031-RB-03
## Ověření release ochrany a příprava zabezpečeného zálohování

**Stav:** PARTIAL / BLOCKED — primární trezor ověřen; úplná cesta Auth/Storage restore a nezávislá offline kopie nejsou ověřené

**Release ochrana:** OWNER-CONFIRMED, nikoli VERIFIED

**Roadmap:** Krok 1, větev 1A — G-01; práce nepokračuje do dalšího kroku

**Datum kontroly:** 8. 11. 2026
**GitHub baseline:** `main` `c6e691e102f19e2e1a9295d7a3d43356a74d0a16`

## Rozhodnutí a rozsah

Vlastník 8. 11. 2026 potvrdil, že v Supabase GitHub Integration vypnul přepínač **Deploy to production**. Toto je evidence **OWNER-CONFIRMED**. Nezávislé přečtení aktuální hodnoty přepínače se nepodařilo, proto ji tento dokument neoznačuje jako VERIFIED.

Původní preflight připravil read-only posouzení release ochrany, dostupných disků, ACL, kapacity a budoucího postupu. Nebyl proveden produkční SQL dotaz, dump, export Auth/Storage, migrace, import, restore ani změna produkčního nastavení/oprávnění; žádný deployment ani merge se neprovedl. Nebyl použit žádný skutečný obsah klubu k testování. T029 a T031-RB/RV zůstávají BLOCKED.

## Recovery execution — 9. 11. 2026

- Primární `E:\T031-Backup\primary.hc` má 64 GiB; připojený svazek je NTFS. Chráněná ACL kořene povoluje Full Control pouze operátorovi, SYSTEM a Administrators. Test zápisu a čtení souboru `postrestart-io-20261109-011122.txt` se shodoval; SHA-256 před i po čtení `1a3d7d13f418b23db7443540f802f787c513783280e2c5c4b3d130cfc2b13467`. Odpojení a remount již byly ověřeny; při kontrole 9. 11. byl svazek znovu připojen jako `P:`.
- Externí HDD není dostupný. Druhý trezor a nezávislá offline kopie jsou **PENDING / BLOCKED**; náhradní kopie na E: nebyla vytvořena.
- Zdrojový syntetický stack s CLI 2.118.0 při startu na oddělené síti s `host_binding_ipv4=127.0.0.1` přesto publikoval DB, API, Studio, mail a analytics na `0.0.0.0` a `::`. `HostConfig.PortBindings` DB požadoval prázdné `HostIp`; příčina chování Docker Desktopu nebyla prokázána. Stack byl zastaven bez smazání jeho tří volumes. Žádná syntetická uživatelská data ani objekty nebyly vytvořeny. Původní stacky zůstaly beze změny.
- Neškodný kontejner `t031-loopback-probe-20261109` s explicitním `127.0.0.1:58190:8080` vykázal v `NetworkSettings.Ports` pouze `127.0.0.1`. Na hostiteli se loopback připojil; `::1`, zjištěné IPv4 adresy Wi-Fi a WSL a zjištěné globální i link-local IPv6 adresy připojení nenavázaly. Test z dalšího zařízení nebyl proveden. Kontejner byl zastaven a zachován.
- **BLOCKED:** samostatná konfigurace úplného Supabase stacku s prokazatelnou explicitní vazbou a správnou inicializací dosud není připravena. Syntetický PostgreSQL/Auth/Storage backup, manifest a restore nebyly provedeny. Není doložena obnovitelnost produkce. Další krok: připravit a ověřit oddělenou konfiguraci všech služeb a volumes, zopakovat kontrolu jejich skutečných bindings, následně provést syntetický backup/restore. Produkční export a merge vyžadují samostatné schválení.

## Historický checkpoint před restartem Windows — 8. 11. 2026

Vlastník oznámil dokončení instalace VeraCryptu 1.26.29; instalátor požaduje restart Windows. Restart byl odložen. V souladu s tímto stop bodem nebyl vytvořen ani připojen žádný VeraCrypt kontejner a nebyla spuštěna operace vyžadující funkční ovladač po instalaci. Heslo nebylo zadáno ani uloženo.

E: je `Disk 1`, model `ST1000DM010-2EP102`, SATA/GPT, NTFS, 931,5 GiB, stav `Healthy / Online`; při kontrole měl 619,5 GiB volného místa. Nová složka `E:\T031-Backup` byla vytvořena s chráněným DACL: Full Control mají pouze aktuální operátor, SYSTEM a Administrators. DACL kořene E: se po změně shoduje s hodnotou před ní. `E:\T031-Backup\primary.hc` dosud neexistuje.

Externí HDD nebyl připojen: inventura našla pouze interní SATA/NVMe disky a žádný USB/removable svazek. Žádný externí disk ani jeho soubory nebyly změněny.

Docker Desktop 29.9.2 a Supabase CLI 2.118.0 jsou dostupné. Existující kontejnery, volumes i instance na portech 54322 a 55422 zůstaly beze změny. Byly vytvořeny dvě nové prázdné Docker bridge sítě pro budoucí zdroj a restore: `t031-rec-src-20261108` a `t031-rec-restore-20261108`; obě mají `Internal=true`, IPv4 host binding `127.0.0.1` a žádné připojené kontejnery. Nový Supabase stack ani nové volumes zatím neběží. Windows Firewall je zapnutý ve všech profilech, příchozí provoz je výchozím pravidlem blokován a odchozí povolen; pravidla firewallu nebyla měněna.

Dva prázdné lokální Supabase projektové adresáře byly inicializovány v `%TEMP%\t031-recovery-20261108` s oddělenými ID `t031-synthetic-source-20261108` a `t031-synthetic-restore-20261108`. Zatím neobsahují migrace ani syntetická data. CLI nebylo aktualizováno; místní nápověda verze 2.118.0 potvrzuje `--network-id`, `db dump --local` a `storage cp --local --experimental`. Proměnné `SUPABASE_ACCESS_TOKEN`, `SUPABASE_DB_PASSWORD`, `SUPABASE_SERVICE_ROLE_KEY` a `SUPABASE_URL` nebyly nastavené; žádné produkční credentials ani data nebyly použity.

**Stav checkpointu:** storage ACL a síťové předpoklady jsou připravené. Šifrovaný kontejner a syntetický Auth/Storage backup/restore jsou **BLOCKED / NOT STARTED** do restartu. Sekundární kopie navíc čeká na připojení externího HDD. Přesný další krok po restartu: znovu ověřit instalaci a ovladač VeraCryptu, vytvořit `primary.hc` jako standardní pevný 64 GiB NTFS kontejner, nechat vlastníka zadat heslo přímo do VeraCryptu, připojit jej, nastavit ACL uvnitř svazku a ověřit zápis/čtení/hash a odpojení. Teprve poté spustit oba nové Supabase projekty na uvedených oddělených sítích a pokračovat syntetickým backup/restore. Produkční export ani import se neprovádí.

## GitHub a CI baseline

- Aktuální `main` je `c6e691e102f19e2e1a9295d7a3d43356a74d0a16`; PR #60 a #61 jsou sloučené.
- PR #60: finální PR CI `42511182903` a post-merge CI `42513522118` SUCCESS.
- PR #61: finální PR CI `42515617051` a post-merge CI `42517691258` SUCCESS.
- PR #62 zůstává **Draft**, bez merge: head `26f7b9635f690a117f30d15224516baa8e9608aa`; verify run `42523167152` SUCCESS. Tento ticket jeho stav ani obsah nemění.
- PR #51 a #52 zůstávají otevřené Draft a GitHub je označuje jako ne-sloučitelné kvůli konfliktům. Na jejich přesných head SHA existují úspěšné verify běhy `40044775734` a `40079901512`; u #52 byla Vercel Preview anotace úspěšná, Supabase Preview bylo přeskočeno.
- Na aktuálním main je verify `42517691258` SUCCESS a Supabase Preview SUCCESS. Tyto výsledky ověřují běh workflow, nikoli aktuální Supabase přepínač ani schopnost obnovit produkční data.
- Read-only metadata větve `main` vrací `protected=false`, současně `protection.enabled=true` a žádné required status checks. Enforce ochrany nebyl nezávisle prokázán.

## Release ochrana před automatickými migracemi

### Vlastnické potvrzení a nezávislé ověření

Supabase MCP zpřístupnilo metadata projektu, nikoli nastavení GitHub Integration. Pokus o otevření nastavení projektu v Dashboardu skončil přesměrováním na přihlášení. Přihlašovací údaje nebyly zadávány ani obcházeny. Aktuální poloha přepínače proto zůstává **OWNER-CONFIRMED / NOT VERIFIED**.

### Mechanismy nalezené v repozitáři

Read-only kontrola aktuálního main zjistila jeden workflow `.github/workflows/ci.yml`. Spouští CI na pull requestech a push do main; databázové příkazy jsou lokální `db start`, `db reset`, lint/advisors a testy. Workflow neobsahuje vzdálené `db push` ani produkční migraci. `package.json` obsahuje pouze lokální databázové skripty a `supabase/config.toml` neurčuje produkční vzdálený cíl. Hledání v main nenašlo `supabase db push`, `supabase link`, `SUPABASE_ACCESS_TOKEN` ani produkční migrační příkaz.

To vylučuje nalezený automatický migrační příkaz v kontrolovaném obsahu repozitáře, ne externí mechanismus. Zbývá vlastníkem zkontrolovat mimo repozitář GitHub/Supabase integrace, organizací definované Actions, další CI/CD, Terraform nebo jiné migrační pipeline. Supabase dokumentace popisuje jak GitHub Integration, tak vlastní CLI/CI a Terraform cesty; vypnutí jednoho přepínače samo o sobě neprokazuje, že neexistuje jiná pipeline.

### Ověřovací úkon vlastníka

V přihlášeném Supabase Dashboardu otevřít **Project → Integrations → GitHub Integration**, ověřit správný projekt a propojený repozitář a pouze přečíst stav **Deploy to production**. Pořídit interní důkaz se zobrazeným projektem a časem kontroly. Přepínače neměnit. Následně zkontrolovat GitHub Actions, případné workflow schedules/environment approvals a všechny externí CI/CD/Terraform konfigurace, které mohou mířit na produkční projekt. Zaznamenat, co bylo skutečně zkontrolováno.

## Úložiště a lokální bezpečnostní kontroly

Read-only inventura Windows zobrazila tyto interní fixed NTFS svazky:

| Svazek | Popisek | Celkem | Volno | Výsledek ACL kořene |
|---|---|---:|---:|---|
| C: | NVMe_1TB | 930,9 GiB | 194,2 GiB | `Authenticated Users` mají Modify; vlastník Administrators |
| D: | SSD_EVO_1TB | 931,5 GiB | 262,0 GiB | `Authenticated Users` mají Modify; vlastník SYSTEM |
| E: | HDD_Úložiště_1TB | 931,5 GiB | 619,7 GiB | `Authenticated Users` mají Modify; vlastník SYSTEM |

F: je systémový rezervovaný svazek bez použitelné kapacity. Kontrolní proces nedostal oprávnění ke čtení BitLocker/CIM/physical-disk metadat; šifrování, fyzická nezávislost svazků a jejich hardwarová identita tedy **nejsou ověřené**. Volné místo je předběžný údaj, nikoli potvrzení dostatečné kapacity backupu a restore.

**Doporučení:** v současném stavu nepoužívat C:, D: ani E: jako backup cíl. Všechny mají na kořeni široké oprávnění Modify a šifrování není potvrzené. Preferovaný cílový typ je vyhrazený NTFS svazek s ověřeným BitLockerem, ACL omezeným na určeného operátora, SYSTEM a administrátory, bez synchronizace do repozitáře nebo běžné cloudové složky. E: má nejvíc volného místa, ale samotná kapacita jej bezpečným cílem nedělá; lze jej znovu posoudit až po samostatné ACL/BitLocker kontrole a schválené konfiguraci.

Druhá kopie musí být úplná, na fyzicky nezávislém šifrovaném médiu, po ověření hashů odpojená a uložená odděleně. Žádné druhé vhodné médium nebylo v dostupné inventuře potvrzeno. Nebyl vytvořen adresář ani testovací soubor.

Před cílovou volbou je nutné znát bezpečně získaný odhad celkové velikosti DB/Auth i Storage objektů. Každá kopie musí pojmout celý export a manifest; izolovaný restore potřebuje navíc pracovní prostor minimálně pro rozbalený export a cílový projekt. V tomto preflightu se kvůli zákazu produkčního SQL a exportu citlivých dat velikost zdrojových dat nezjišťovala.

## Přesný plán úplné zálohy a izolované obnovy

Níže uvedený postup je **přípravný, dosud neprovedený**. Produkční čtení/export i restore čekají na samostatné schválení vlastníka, uzavření storage gate a nezávislé ověření release ochrany.

### 1. Vstupní brány

1. Vlastník písemně potvrdí přesný zdrojový Supabase project ref, operátora, povolené read-only přihlašovací prostředky a časové okno.
2. Vlastník nezávisle ověří přepínač a ostatní produkční migrační pipeline podle předchozí části.
3. Určený operátor z lokální administrátorské relace ověří BitLocker status, skutečný stav ACL cílového adresáře, vlastníka, fyzickou identitu médií a kapacitu. ACL musí odmítnout běžné účty; žádné široké `Authenticated Users: Modify`.
4. Schválí se druhé fyzicky nezávislé šifrované médium a jeho uložení. Zatím se nepoužije placená služba.
5. Před produkčním exportem se prokáže úplný backup/restore PostgreSQL, Auth a Storage na čistém syntetickém zdroji a izolovaném cíli. Pokud Auth nebo Storage cesta není úplná, dále se nepokračuje.

### 2. Syntetický nácvik — bez skutečných dat

- Použít nové izolované lokální Supabase/Docker prostředí s novým názvem projektu, porty, volumes a sítí; nejdřív ověřit, že porty nejsou obsazené. Vázat API pouze na loopback. Nedotýkat se existujících kontejnerů/projektů na portech 54322 a 55422.
- Naplnit pouze uměle vytvořenými testovacími daty: role, tabulky, omezení, granty, RLS, trigger, testovací Auth uživatelé a syntetické Storage soubory včetně privátního objektu.
- Uzamknout přesnou CLI verzi a podle jejího aktuálního `--help` ověřit syntaxi pouze vůči lokálnímu cíli. CLI v3 změnila cílení: hosted DB musí být vybrána explicitně; nikdy se nespoléhat na implicitní cíl. Současné oficiální dokumenty a lokální historický test CLI 2.118.0 nestačí jako důkaz pro tento postup.
- Vygenerovat roles/schema/data backup. Ověřit, které managed schemas CLI vynechává. Oficiální CLI dump standardně vynechává managed `auth` a `storage`; proto se samotný obecný dump nesmí považovat za úplný Auth/Storage backup.
- Odděleně ověřit podporovaný export/obnovu úplné Auth schema a dat na syntetickém cíli, včetně users, identities, faktorů, souvisejících tabulek, triggerů a migrační evidence. CSV `auth.users` není úplná záloha. Zaznamenat, které relace/tokeny se z bezpečnostních důvodů zneplatní a jak se v izolaci nastaví nové secrets; nepřenášet produkční JWT ani klíče.
- Pro Storage vytvořit manifest bucketů a objektů (bucket/key, velikost, content type, další potřebná metadata a SHA-256) a stáhnout syntetické soubory autorizovanou read-only cestou. Nepoužívat service-role nebo S3 full-access klíč jako read-only credential. Metadata/objekty obnovit přes Storage API, ne přímým INSERT do `storage.objects`.
- Uložit dva shodné šifrované backup balíčky na dvě nezávislá média. Porovnat SHA-256 celého balíčku i každého souboru. Ověřit odpojení druhého média.
- Obnovit do nového izolovaného projektu, ne do zdroje ani stávajícího sandboxu. DB obnovovat v pořadí roles → schema → data, s `ON_ERROR_STOP` a atomickou obnovou tam, kde ji formát dumpu podporuje. Platformní bootstrap/managed schemas řešit samostatně podle ověřené kompatibility CLI a cílové Supabase verze. Auth nastavení obnovit bez kopírování produkčních secrets; Storage bucket metadata/policies a soubory obnovit přes podporované API.
- Ověřit migrační historii, tabulky/sloupce, PK/FK/indexy/constraints, role a grants (včetně TRUNCATE), RLS policies, funkce/triggery, Auth počty a syntetické login/factor scénáře, Storage buckety/objekty/metadata a všechny hashe. Každý nezdokumentovaný rozdíl znamená STOP; nesmí se „opravit“ produkčním SQL.

### 3. Produkční backup — až po schválení všech bran

Připravit neměnný manifest projektu, CLI verze, čas/UTC, operátora, cíl a použitých příkazů. Použít aktuálně oficiálně podporovanou CLI syntaxi s explicitním vzdáleným cílem a credentials předanými schváleným bezpečným mechanismem; nevkládat hesla/tokény do chatu, Git historie, URL, logu nebo shell history. Příkazový vzor CLI dokumentace pro PostgreSQL je rozdělen na role-only, schema a data-only dump (včetně `--use-copy` a explicitních výjimek vector tabulek, pokud existují). Syntaxi je nutné předem ověřit ve stejné připnuté verzi a na syntetickém projektu.

PostgreSQL, úplné Auth a Storage soubory se evidují jako samostatné součásti jednoho konzistentního backup setu. Seznamy a hashe souborů jsou součástí manifestu; hodnoty Auth, obsah souborů a secrets se do protokolu nezapisují. Na zdroj se po dobu backupu nesmí zapisovat přes tuto úlohu; pokud nelze zajistit konzistentní snapshot/časový bod přes všechny tři části, označit sadu jako nekonzistentní a zastavit se. Dvě šifrované kopie ověřit hashově a druhou odpojit.

### 4. Izolovaný restore a uzavření

Obnovit celý set do nového Supabase projektu nebo lokálního Supabase stacku, který má vlastní project ref/ports, síť, volumes a credentials. Ověřit před prvním připojením, že cílový endpoint není produkční; žádné produkční secrets, webhooks, SMTP nebo OAuth credentials nepřenášet. Provést katalogové, integrační a negativní oprávňovací kontroly uvedené výše. Zaznamenat přesný restore report, hashe, rozdíly a limity; po nezávislé kontrole potvrdit návratový test z druhé kopie.

Úspěšný syntetický restore je nutná, nikoli dostačující podmínka produkčního backupu. G-01 lze uzavřít až po zdokumentované úplné PostgreSQL + Auth + Storage záloze, dvou ověřených kopiích a úspěšném izolovaném restore s akceptovanou paritou a review vlastníka.

## Akceptační kritéria

- Přepínač GitHub Integration nezávisle přečten a doložen jako vypnutý; další externí migratory inventory dokončeno.
- Šifrování, ACL, kapacita, fyzická nezávislost a offline stav obou médií doloženy.
- Na syntetických datech úspěšně otestována úplná PostgreSQL/Auth/Storage záloha, oba backup copies a izolovaný restore.
- Manifest a SHA-256 umožňují ověřit celý balíček i jednotlivé Storage objekty; žádné nezdokumentované rozdíly.
- Žádný export či restore do produkce; žádné skutečné citlivé klubové záznamy v přípravné fázi.
- Nezávislý review a explicitní souhlas vlastníka před produkčním exportem či další fází.

## Překážky a přesný další krok

1. **Nejbližší krok:** vlastník ručně přečte Dashboard přepínač a dokončí kontrolu všech externích CI/CD/Terraform cest; Codex nyní nemá přístup k této soukromé konfiguraci.
2. Určený operátor s oprávněnou lokální relací provede read-only BitLocker, ACL a disk identity kontrolu a identifikuje druhé offline médium. Nynější C:/D:/E: zatím neprošly bezpečnostní branou.
3. Po doložení úložiště se provede pouze syntetický backup/restore test s novou izolovanou instancí a umělými daty.
4. Teprve po úspěšném testu, nezávislém review a samostatném souhlasu vlastníka se naplánuje produkční read-only export a jeho izolovaný restore. Produkční SQL, migrace, settings changes, sensitive exports a merge nejsou tímto dokumentem autorizovány.

## Dokumentační zdroje

- [Master Completion Roadmap](audit-2026/COMPLETION_ROADMAP.md) — krok 1A / G-01.
- [T031 remote backup runbook](T031_REMOTE_BACKUP_RUNBOOK.md) a [T031 read-only preflight](T031_RB_RV_02_PREFLIGHT.md) — historické evidence a dosavadní stop podmínky.
- [Supabase GitHub Integration](https://supabase.com/docs/guides/deployment/ci/github-action) — migrace a deployment při push, nastavení Deploy to production.
- [Supabase deployment & branching](https://supabase.com/docs/guides/deployment/branching) — vlastní CLI/CI a Terraform mechanismy.
- [Supabase CLI backup/restore](https://supabase.com/docs/guides/platform/migrating-within-supabase/backup-restore) a [CLI v3 migration guide](https://supabase.com/docs/guides/local-development/cli/migrating-to-v3) — dump scope, explicitní remote target a aktuální CLI chování.
- [Supabase database backup docs](https://supabase.com/docs/guides/platform/backups) — běžná DB záloha nezahrnuje Storage object files.

*Checkpoint je součástí pokračujícího Draft PR #63. Původní špinavý checkout a PR #62 zůstaly nedotčené; merge ani produkční promotion nebyly provedeny.*
