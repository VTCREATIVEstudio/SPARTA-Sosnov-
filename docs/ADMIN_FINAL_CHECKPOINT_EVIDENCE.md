# ADMIN FINAL — checkpoint helper audit

**Aktualizace:** 10. 12. 2026
**Rozsah:** kompletní statický audit helper chainu, plný syntetický native capture→restore E2E, offline v2 orchestrace a následné zachování/ověření skutečného izolovaného DB checkpointu.

## Skutečný izolovaný DB checkpoint

- Projekt: `hnfzqzcqydrdgcsobbxd`; checkpoint adresář `P:\ADMIN-FINAL-DB-CHECKPOINT-20261205-204417-3a131484\database-checkpoint-2ede76deff13465193aa01cb084286b9`.
- Owner výstup: `CHECKPOINT_CAPTURE=PASS`, `RESTORE_SMOKE=PASS`, `KEY_MAPPING=PASS`, `CHECKPOINT=RETAINED`. Ověřená SHA-256: `database.dump` `6064e3d761a9dc63de4e4e5f6eeb4c3656caaded1e648c8b9299cf1b4df01a38`; `manifest.json` `2ee0688fef29868316694e49606869ddd27fa75aee103143e2a82e91036f5960`; restore sidecar vedle checkpoint adresáře `P:\ADMIN-FINAL-DB-CHECKPOINT-20261205-204417-3a131484\restore-result-database-checkpoint-2ede76deff13465193aa01cb084286b9-23501187da5f4461a4e9f4a69ec058d7.json` má SHA-256 `f4af65b6fc4c6d310a686220690ec30ce47ce665f4d10b6ec7345139b2979a05`.
- Sidecar potvrzuje projekt ref, `status=PASS`, `network=none`, checkpoint bind `read-only`, dočasné PGDATA/config bindy `read-write`, žádné host binds/porty, read-only rootfs a cleanup PASS. Obnovené schema/RLS/policy counts odpovídají zdroji; checkpoint obsahuje migrační ledger 17/17, protože byl pořízen před migration #18. Manifestový `restoreSmoke=NOT_RUN` je capture-time značka; samostatný restore sidecar pro tentýž dump dokládá pozdější `PASS`.
- Dump, manifest a sidecar zůstávají zachovány na šifrovaném disku P:. Capture ani restore se neopakuje.

## Výsledek syntetického E2E

SYNTHETIC_CAPTURE_E2E_PASS na VeraCrypt P:. Syntetická data, žádné Supabase connection (0). Native capture použil PostgreSQL 17.12 na loopback, TLS verify-full s test CA, pg_dump custom a pg_dumpall role-only bez role passwords. Chybná CA byla odmítnuta před publikací; manifest, velikosti a SHA devíti souborů souhlasí. Ledger je fixture 17/17, datový probe má dva syntetické řádky a RLS fixture jednu policy. Migration #18 se neaplikovala.

| Artefakt | SHA-256 |
|---|---|
| Report P:\ADMIN-FINAL-DB-CHECKPOINT-20261205-204417-3a131484\synthetic-e2e-7b81642c71764625a2ccdb826eeaf1a3\synthetic-native-capture-report.json | 92fa076a9ba33c04f49fd7a720ccd5f45bff4a960bb6da8aab04ab9233bb6d89 |
| Manifest | 8affa54067abb596ab8d17e91ab44287ee4d076b8408c414f0cb9345bf9f3516 |
| Syntetický database.dump | 35b48a1636441613396937fc0706785f8e81739558b34489da766e7c8fd15b15 |
| Restore sidecar | 67ca3fa3c4740b83808f83f492663c50acd4257350b5321543f45233a7d0ab90 |

Skutečný docker inspect v restore sidecaru dokládá tři bindy: /checkpoint RW=false + ReadOnly=true; PGDATA a /etc/postgresql-custom RW=true + ReadOnly=false. HostConfig.Binds=[]; tmpfs jsou /tmp (rw,noexec,nosuid,size=64m) a /var/run/postgresql (rw,noexec,nosuid,size=16m,mode=3777); síť none, žádné port bindings, PublishAllPorts=false, read-only rootfs. Použitý image je připnutý na sha256:658d1c9b09ae4f61b8e95087b6859181b4b7d6940d769cf7b605609c8aad43e9. Obnovený schema/RLS/policy stav a ledger odpovídají fixture. Dump zůstal po odděleném restore zachován; zdrojový PGDATA, restore scratch, pgsodium test key, passfile a kontejnery byly po ověření uklizeny.

### V2 orchestrace

Po úplném auditu byl v2 helper opraven. Před jakýmkoli owner credential promptem ověřuje přesné SHA native E2E reportu, sidecaru, manifestu a dumpu; aktuální SHA capture/restore/harness/ledger/mount modulu; stavy cleanupu; přímé Mounts, HostConfig.Mounts, Binds, tmpfs, network/ports/rootfs i typy booleanů. Restore subprocess předává jen nutné Windows prostředí a nedědí PGPASSWORD, Supabase/Vercel tokeny ani DOCKER_HOST/CONTEXT.

Offline regresní report:
P:\ADMIN-FINAL-DB-CHECKPOINT-20261205-204417-3a131484\synthetic-wrapper-v2-report-3ff5904afed442fc8d50bca105f0b04a\synthetic-wrapper-v2-report.json
SHA-256 fcc28bfbffa9a1743a9816c7e02610d386d495e2d4f4703887fe26fd4be86718; status SYNTHETIC_WRAPPER_V2_PASS; 5 capture / 3 API / 3 restore simulace; cleanup PASS; síť, DB a Docker volání 0. Ověřil capture failure bez osiřelého klíče, oddělení capture/restore, zachování dumpu při API/restore chybě, offline retry bez nového capture/API, key mapping, redakci tajemství, izolaci potomka a stale report odmítnutí.

| Součást | SHA-256 |
|---|---|
| Create-AdminFinalCheckpoint.ps1 | 1561447d35b5c084f91c009c656a11642d38d588b9315c04598c0977e92556a1 |
| Test-AdminFinalCheckpointRestore.ps1 | 602c02943ad6a2c0d4bff50ed792453b19a5d75ba3aa32b390c4abc2f80993e1 |
| Native capture E2E harness | 1d3b78912ae5c752bb7c281513524337d739a93736ea53e0609ceaf3a576b580 |
| Migration ledger module | 3b691a81bf96d34d10e2152ea4959ed0085c9326281d4eeac1aad38e21df4000 |
| Restore mount module | 75035390ce882439ff0724c644414582a19d34d089bf169c8951722040d897e6 |
| V2 owner wrapper | 0d747e7d92d32c93d76e49ed41d04f3776648bce69fc0b6cc2242409d856baca |
| V2 offline regression | 607934293eb9290b9052c76a02a82143f4546691f00518c71607dd55e0953886 |

## Zbývající hranice důkazu

- Skutečný databázový checkpoint a jeho DB restore smoke jsou PASS podle zachovaného sidecaru výše. Tento důkaz nezahrnuje obnovení všech Auth účtů/owner ACL ani Storage objektových bajtů; ty zůstávají samostatnou OPEN PRE-RELEASE GATE.
- Native E2E byl loopback syntetický. Zpráva výslovně neprohlašuje OS-level egress allowlist; firewall se neměnil. Supabase Management API token, skutečný pgsodium root key/Vault decrypt, hosted role restore ani skutečné Auth/Storage nebyly použity.
- Náhodný syntetický klíč neprokazuje obnovu reálného ciphertextu; owner/ACL parita a bajty Storage zůstávají samostatnou OPEN PRE-RELEASE GATE před MASTER 05.
- Přesný docker inspect původního owner-reported bind-mode selhání nebyl zachován. Úspěšný syntetický restore nyní dokládá správné režimy, ale historická příčina zůstává UNKNOWN.
- Native syntetický helper ověřil 17/17 fixture. Skutečný checkpoint restore porovnal snapshot 17/17 se zdrojem. Následně izolovaný projekt aplikoval migration #18 a post-migration schema/RLS/GRANT/advisors byly ověřeny; hosted authenticated CRUD/login zůstávají neověřené. Aktuální remote ledger má 18 řádků; poslední `version=20261209210442`, `name=20261205065322_admin_final_atomic_audit_and_hard_delete`. Verze odpovídá současnému souboru a name zachovává dřívější timestamp prefix se stejným logical suffixem. Ledger nebyl ručně upravován.

## Oficiální backup postup

Oficiální platform-to-self-hosted průvodce doporučuje rozdělené dumpy rolí, schématu a dat přes Supabase CLI; zároveň výslovně varuje, že přímý raw `pg_dump` může zahrnout interní Supabase objekty a selhat při obnově. CLI reference uvádí, že běžný `db dump` vynechává schémata `auth`, `storage` a extension a bez `--data-only`/`--role-only` nezahrnuje řádky/vlastní role; průvodce restore přitom zmiňuje `auth.users` v exportu. Tento dokumentační rozdíl znamená, že CLI postup bez ověření konkrétní verze nelze označit za rovnocenný plnému helper rozsahu. Platformní backupy neobsahují bajty Storage objektů a mohou záviset na tarifu; nejsou zde nahrazovány. Závěr: ověřený syntetický native helper splňuje lokální bezpečnostní kontrakt, ale nepředstavuje důkaz reálné obnovitelnosti Supabase managed projektu. [Supabase CLI `db dump`](https://supabase.com/docs/reference/cli/supabase-db-remote), [Supabase platform-to-self-hosted restore](https://supabase.com/docs/guides/self-hosting/restore-from-platform), [Supabase backups](https://supabase.com/docs/guides/platform/backups), [PostgreSQL pg_dump](https://www.postgresql.org/docs/current/app-pgdump.html), [PostgreSQL pg_dumpall](https://www.postgresql.org/docs/current/app-pgdumpall.html).

**Stav:** synthetic capture/restore, skutečný izolovaný DB capture/restore, migration #18 a post-migration schema/RLS/GRANT/advisors PASS v uvedeném rozsahu. Hosted administrátorská akceptace zůstává BLOCKED kvůli nedostupné testovací `super_admin` identitě. Owner/ACL + Storage-bytes recovery zůstává samostatnou OPEN PRE-RELEASE GATE před MASTER 05. MASTER 05 se nezahajuje.
