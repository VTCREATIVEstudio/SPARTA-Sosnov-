# T031-RB/RV-02 — bezpečný preflight zálohy a obnovy

**Datum read-only preflightu:** 8. 11. 2026  
**Větev / základ:** `codex/t031-rb-rv-02` z `main` `21074b21947d939ea74553d6afe9aac40b9fbc34`  
**Stav T031-RB/RV:** **BLOCKED** — úplná záloha ani obnova produkčního projektu nebyla provedena.  
**Provozní rozsah:** pouze čtení Supabase katalogů a metadat; žádné dumpy, Auth/Storage exporty, SQL zápisy, migrace, importy, deployment ani změny produkce.

## 1. Výchozí stav repozitáře

- PR #60 je sloučené do `main` jako `21074b21947d939ea74553d6afe9aac40b9fbc34`; jeho zdrojový commit byl `5a540f1749d741c29c2f6c800d9ee7577db05257`.
- `origin/main` odpovídal tomuto merge SHA při založení této větve. CI `CI / verify` run `42513522118` skončil **SUCCESS** na přesném merge SHA.
- Původní checkout `C:\Users\vacla\Desktop\webovky_sosnova` obsahuje necommitované změny a nebyl použit k implementaci. Tato evidence vznikla v odděleném čistém worktree.
- Historické auditní soubory zachovávají svůj původní baseline `ad11772…`; nejsou přepsány na nový provozní stav.

## 2. Aktuálně ověřený stav Supabase

> **Metoda:** připojený Supabase read-only projektový přístup a výhradně SELECT dotaz do PostgreSQL katalogů dne 8. 11. 2026. Nebyla čtena aplikační data, tajné hodnoty, tokeny, hesla ani obsah objektů Storage.

| Oblast | Výsledek | Důkaz a omezení |
| --- | --- | --- |
| Projekt a DB | **PASS — identita/health pouze** | Projekt `gugowshjjaooxfpagmje`, `ACTIVE_HEALTHY`, PostgreSQL 17.6.1.166, region `eu-west-1`; MCP projektové metadata. Health nenahrazuje obnovu. |
| Migrační historie | **PASS — identifikátory** | Supabase migration list vrátil 12 verzí/názvů odpovídajících 12 lokálním migračním souborům až po `20261009210000_f4_restrict_anon_public_columns`. Neověřuje hash migračního obsahu ani úplnou shodu schématu. |
| Anon tabulkové zápisy | **PASS — aktuální efektivní granty** | SELECT-only katalogový dotaz: `anon` má 0/31 veřejných tabulek s INSERT, UPDATE, DELETE nebo TRUNCATE. RLS a další schémata tím nejsou kompletně certifikována. |
| Authenticated tabulkové zápisy | **PARTIAL / P1** | `authenticated` má efektivní INSERT, UPDATE, DELETE i TRUNCATE na 31/31 veřejných tabulek. DML granty odpovídají existující migraci `20260831163000_rls_and_storage.sql`; potřeba oprávnění pro `TRUNCATE` není doložena. RLS `TRUNCATE` neřídí. |
| Výchozí ACL | **BLOCKED / P1** | Katalog `pg_default_acl` ukazuje v `public` rozsáhlé výchozí granty pro `anon` i `authenticated` při tvorbě tabulek pod rolemi `postgres` i `supabase_admin` (včetně DML, `TRUNCATE`, `TRIGGER`, `REFERENCES` a `MAINTAIN`). Přesný původ a zamýšlený rozsah nejsou prokázány; z těchto ACL samotných nevyvozujeme přístup k již existujícím tabulkám. |
| `get_public_matches` | **PARTIAL / G-03** | Aktuální katalog: vlastník `postgres`, `SECURITY DEFINER`, `search_path=""`, `anon EXECUTE=true`, `authenticated EXECUTE=false`. Odpovídá explicitnímu `SET search_path = ''` a ACL v `20260928125841_t024_historical_public_match_read_model.sql`. `040_public_matches.test.sql` ověřuje allowlist JSON a anonymní/zakázané execute chování. Advisor stále upozorňuje na veřejně volatelnou SECURITY DEFINER funkci; chybí zaznamenané nezávislé bezpečnostní/produktové přijetí tohoto veřejného kontraktu. |
| Auth hook | **PARTIAL — zdroj** | Existuje povolený trigger `auth.users.on_auth_user_created` → `private.handle_new_auth_user()`. Jeho přítomnost sama neověřuje uživatele, Auth API ani chování po obnově. |
| Storage a Auth data | **NOT VERIFIED** | Neproběhl výpis ani stažení objektů, export uživatelů, kontrola bucket policy, obnovovací test Auth/Storage, ani porovnání živých Storage policies proti obnově. Žádný Storage secret nebyl získán. |
| Kompletní záloha / obnova | **BLOCKED / G-01** | Neexistuje zde nová úplná vzdálená záloha a její obnovovací protokol. Historický lokální DB restore je jen dílčí, chybný parity test (viz následující část). |

Supabase Security Advisor při read-only kontrole hlásil veřejné `SECURITY DEFINER` RPC a vypnutou ochranu Auth proti uniklým heslům. Stav konfigurace leaked-password ochrany je produkční nastavení a nesmí se změnit v rámci tohoto preflightu.

## 3. Historická obnova a rozdíly (G-01/G-02)

`docs/T031_LOCAL_RESTORE_SANDBOX.md` popisuje lokální databázovou obnovu z 23.–24. 10. 2026, nikoli vzdálenou produkční zálohu:

- 70 tabulek mělo shodné počty řádků a podpisy sloupců; 68 obsahových hashů se shodovalo. Dva systémové migrační registry se lišily.
- Katalogová kontrola uváděla 147/142 RLS policies (chybělo pět `storage.objects` policies), 35/34 netriviálních triggerů (chyběl Auth hook), 282/280 indexů a 376/374 constraints. Migrační schema a registry chyběly v cíli.
- Obnovená DB měla navíc široká anon DML/TRUNCATE oprávnění proti zdroji. Konkrétní část sandboxu byla proto **BLOCKED**, nikoli úspěšná obnova.
- Storage API/Auth služby v tehdejším restore sandboxu neběžely. Objekty Storage, jejich obsah, Auth funkčnost a chování služeb nebyly ověřeny.
- Dřívější dumpy/manifest byly lokální citlivé artefakty; tento preflight je neotevíral, nekopíroval ani neměnil. Historický záznam říká, že nejsou v repozitáři a nelze jejich původ nezávisle znovu ověřit.

**G-02 — potvrzený problém, příčina částečně ověřena:** aktuální zdrojová DB má nadměrné efektivní `authenticated TRUNCATE` granty na 31/31 tabulek a široké výchozí ACL. Historický restore navíc prokázal nadbytečné `anon` zápisové granty proti tehdejšímu zdroji. Z katalogu nelze určit, kterou konkrétní cestou starý sandbox tyto granty získal. Náprava musí nejprve stanovit zamýšlený model oprávnění, vlastníka nových objektů a spravované role, potom připravit samostatnou kontrolovanou migraci a testy; tato větev nemění databázovou definici ani živá oprávnění.

**G-03 — zdrojový SQL kontrakt je technicky omezený, přijetí není uzavřeno:** produkční katalog odpovídá zdrojovému RPC v `search_path` a `EXECUTE` ACL. Test pokrývá výstupní allowlist a role. Zbývá nezávislá bezpečnostní revize veřejného `SECURITY DEFINER` read modelu a zaznamenané přijetí vlastníkem. Advisor warning se proto nesmí interpretovat jako důkaz chyby search path; současně nelze G-03 označit za DONE bez review.

## 4. Záloha: hranice a nová podmínka CLI

> **T031-02 exporter není zálohovací ani obnovovací nástroj.** `scripts/content-export.mjs` exportuje omezených 14 aplikačních projekcí. Nepokrývá úplné PostgreSQL schéma/data/role, managed Auth/Storage, fyzické Storage soubory ani provozní konfiguraci. Jeho migrace fingerprint porovnává identity verze/názvu proti lokálním souborům, nikoli hash živého schématu.

`docs/T031_REMOTE_BACKUP_RUNBOOK.md` dokumentuje historicky ověřené CLI `2.118.0`. Aktuální Supabase CLI je v lokálním prostředí `2.118.0`, zatímco 3.0.0 přináší změny příkazů a výchozích cílů (včetně přechodu k explicitnímu `--remote`; lokální výchozí cíl je bezpečnostně významný). Před jakýmkoli budoucím exportem proto musí správce:

1. zvolit přesnou, podporovanou a připnutou verzi CLI; zopakovat nápovědu a bezpečné chování na syntetické izolované instanci;
2. potvrdit přesnou identitu zdroje a read-only způsob připojení; ověřit TLS/certifikát na testu bez produkčních údajů;
3. ověřit prázdný, chráněný, šifrovaný a mimo-repo cílový adresář i retenční a druhou kopii; již existující zálohy ponechat nedotčené;
4. vyřešit konzistenci oddělených DB rolí/schématu/datových dumpů (časové okno bez změn nebo jiný doložený snapshot mechanismus);
5. samostatně navrhnout bezpečný export a obnovu managed Auth a Storage metadat i **skutečných souborů**. DB dump neobsahuje Storage objekty; neobnovovat je přímým vložením do `storage.objects`;
6. před skutečným exportem získat výslovné schválení vlastníka, operátora, rozsahu dat a zacházení s citlivými Auth artefakty.

> Dříve zaznamenané příkazy z CLI 2.118.0 nejsou automaticky použitelné s CLI v3. Před novým runbookovým příkazem zkontrolovat aktuální [Supabase CLI reference](https://supabase.com/docs/reference/cli) a [backup/restore postup](https://supabase.com/docs/guides/platform/migrating-within-supabase/backup-restore). Aktuální dokumentace uvádí, že standardní databázový dump vynechává managed `auth` a `storage` schémata; záloha DB není záloha souborů Storage. Viz také [Supabase Database Backups](https://supabase.com/docs/guides/platform/backups).

## 5. Blokátory a bezpečný plán uzavření

| Pořadí / priorita | Položka a odpovědná role | Závislost | Bezpečné ověření | Kritérium uzavření |
| --- | --- | --- | --- | --- |
| 1 · P1 | **G-01: určit zdroj, neprodukční cíl, operátora, šifrované úložiště a retenci** — vlastník + Supabase správce | Rozhodnutí vlastníka; žádná nová placená služba bez schválení | Ověřit identitu a oddělení cíle přes provider metadata a lokální konfiguraci; žádné přihlašovací údaje v reportu | Schválený, izolovaný cíl a ochrana artefaktů zdokumentovány; cílový provoz bez produkčních credentials |
| 2 · P1 | **G-02: vysvětlit a napravit katalogová oprávnění** — DB/security správce | Krok 1; schválená oprávňovací matice | Migrační návrh a pgTAP v čisté CI DB; negativní testy pro `anon`, `authenticated`, `TRUNCATE`, nové objekty a default ACL; žádné připojení na produkci | Vysvětleny všechny grant rozdíly; zdroj a sandbox po nové obnově mají schválenou minimální matici; produkční změna až samostatným schválením a po restore gate |
| 3 · P1 | **G-03: review veřejného SECURITY DEFINER RPC** — nezávislý DB/security reviewer + vlastník | Příprava jasného contract diff | Zopakovat CI pgTAP; ověřit přesný SQL, kvalifikaci všech objektů, vlastníka, prázdný search path, EXECUTE ACL, povolené/odmítnuté chování | Podepsané/odkazované přijetí přesného SHA a kontraktu; otevřený Advisor warning je vysvětlen, ne ignorován |
| 4 · P1 | **T031-RB: úplná DB záloha** — správce Supabase | Krok 1; CLI/TLS gate; retence; souhlas s objemem a oknem změn | Jen po odděleném schválení exportovat do nového chráněného cíle; manifest se zdrojem, verzí, časem, velikostmi, hashi a počty bez tajných údajů | Úplné inventarizované dumpy DB, rolí, migrační historie a požadovaných objektů; hashe ověřené nezávisle; žádná část není označena complete bez pokrytí |
| 5 · P1 | **T031-RB: Auth a Storage** — Auth/Storage správce | Krok 1; kompatibilní cílová platforma; samostatná metoda a práva | Testovat na odděleném projektu/stacku s pouze syntetickými uživateli a soubory; porovnat inventář, metadata, policies a hashe souborů | Auth funkční po obnově bez přenesení nepovolených sessions/secrets; všechny buckety/policies a objekty obnoveny přes podporované rozhraní a porovnány hashem |
| 6 · P1 | **T031-RV: úplná obnova** — správce DB + Auth/Storage + nezávislý reviewer | Kroky 1–5; oddělený cíl se zapnutými potřebnými službami | Obnova nové kopie, nikdy původního sandboxu ani produkce; počáteční/před/po inventář, grant/policy/trigger/function/schema/migration diff a behavior testy | Nula neobjasněných rozdílů v akceptovaném rozsahu; Auth přihlášení a Storage upload/download testované pouze syntetickými daty; recovery protokol přijat reviewerem |
| 7 · P1 | **T029 zůstává BLOCKED** — release owner | Úplná obnova, samostatné T029 gates | Žádné vydání v této práci | Uzavřít jen po všech release gates a vlastnickém převzetí; tento preflight T029 neodblokovává |

## 6. Co bylo a nebylo provedeno

- **Dokončeno v tomto preflightu:** ověření PR #60/main/CI při startu větve; čerstvá read-only kontrola Supabase identity, migračních identifikátorů, efektivních public table práv, vybraných default ACL, RPC ACL/config a Auth custom triggeru; korekce interpretace G-03 na základě aktuálního katalogu.
- **Neprovedeno:** žádné databázové dumpy, Auth exporty, Storage list/download/upload, změna oprávnění, migrace, import, restore, `supabase start`, `db reset`, `db push`, změna secrets, deployment, úprava produkce nebo přístup k historickým záložním artefaktům.
- **Nelze prohlásit:** úplnou zálohu, obnovitelnost produkčního projektu, správnou funkčnost Auth/Storage po obnově, aktuální stav lokálních restore kontejnerů ani aktuální shodu Vercel/prod deploymentu.

**Výsledek:** **BLOCKED** pro T031-RB/RV a T029. Dokument je bezpečná evidence a plán opravy; nenahrazuje export, úplnou obnovu, bezpečnostní schválení ani vlastnické rozhodnutí.

