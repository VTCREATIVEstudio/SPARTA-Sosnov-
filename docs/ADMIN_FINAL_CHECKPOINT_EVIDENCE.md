# ADMIN FINAL — checkpoint helper audit

**Datum:** 6. 12. 2026

**Rozsah:** read-only audit helperu a plný syntetický lokální E2E; žádný skutečný DB dump ani síťové spojení s projektem `hnfzqzcqydrdgcsobbxd`.

## Výsledek

Finální syntetický běh skončil `SYNTHETIC_E2E_PASS`; oddělená offline obnova skončila `SYNTHETIC_PASS`. Vytvořený archive dump, devět manifestovaných artefaktů a restore sidecar odpovídají ověřeným délkám a SHA-256. Test použil jen lokální digest-pinned Supabase Postgres image, náhodný testovací pgsodium klíč a deterministické fixture řádky. Migration #18 nebyla aplikována.

| Artefakt | SHA-256 |
|---|---|
| [Syntetický E2E report](P:/ADMIN-FINAL-DB-CHECKPOINT-20261205-204417-3a131484/synthetic-e2e-9763a56e1e7942319f09d44ce275237b/synthetic-e2e-report.json) | `0f933a105593bd8131d8df32cd24a749b6cca99a924be5f957dd708546e216da` |
| Databázový dump | `70e8d2cef70a594068f8805f97eb027fd306126db94199be902d8e0f81526b0e` |
| Manifest | `a6e324f9328ef16e5c43d1f33a09fd2af34b8aa8400e4809a02115f36ada3077` |
| Restore sidecar | `f622701a43e548c8bbb440876e566bb2c5481bf623349fafa0c6d45fc9eee8d3` |

## Co E2E ověřil

- VeraCrypt P: / NTFS, omezené DACL a nové cíle bez zásahu do obou dřívějších `checkpoint-staging-*` adresářů.
- Reálný `docker inspect` pro exportní, mount-probe, source a restore kontejnery: `PublishAllPorts=false`, nula port bindings, síť `none`, read-only root filesystem a vypnutý log driver.
- Restore mounty: `/checkpoint` read-only; `/var/lib/postgresql/data` a `/etc/postgresql-custom` read-write; přesně tři runtime bindy i tři deklarované bindy, `HostConfig.Binds=[]`, dva omezené tmpfs. Write probe odmítl zápis do checkpointu a potvrdil zápis do dat/config mountu.
- Dump 17/17 **syntetických** řádků ledgeru, dva kontrolní řádky s hashem, offline restore, schema/RLS-count kontrolu a ověření Vault decrypt canary testovacím klíčem.
- Kontrolu všech devíti velikostí a hashů manifestu, zachování checkpointu po restore a cleanup zdrojového kontejneru, restore scratch a testovacího klíče; po běhu nezůstal žádný označený kontejner.
- Restore nyní přijímá samostatnou chráněnou cestu pro pgsodium root key mimo checkpoint; syntetický test ověřil tuto cestu bez čtení ani přepsání dřívějšího root-level testovacího souboru.
- Durable file flush všech artefaktů i manifestu (`Flush(true)`) a same-volume zveřejnění přes `MoveFileExW` / `MOVEFILE_WRITE_THROUGH`. Power-loss fault injection nebyl proveden.

SHA-256 helperů použitých tímto během:

| Helper | SHA-256 |
|---|---|
| Capture | `6646cc8abf2c5ab350eaa550693ff620f526afb0a9172d7b84307a9d3ae72c74` |
| Offline restore | `ec710e984a6b61a8140d08d0bfd2871e3400c5d9c11f1cadb4c7ecde514422bd` |
| Syntetický E2E | `f636846ed6dde8643fb322d9748488203c67c78e5c0b42039eb1d2ba81c7290b` |
| Docker mount validator | `eb0195eed4ccfb1b9c21477c4ebdd2feefe23d284d5e4648359a2a954fe9bc6e` |

## Zbývající hranice důkazu

- Skutečný projektový checkpoint stále neexistuje. V P: rootu nejsou finální `database-checkpoint-*`; staré staging adresáře zůstaly nedotčené. Jejich obsah nebyl vydáván za platnou zálohu.
- Syntetický ledger je fixture; test neaplikoval 17 skutečných SQL migrací. Restore administrátorskou rolí nedokazuje RLS role-deny.
- Náhodný testovací pgsodium klíč neověřuje původ ani decryptaci skutečného projektu. Hosted Auth/Storage metadata, extension/owner/ACL parity a Storage bajty se tímto během neprokazují.
- Syntetický dump/restore kontejnery jsou bez sítě; skutečný capture používá pevný Session Pooler cíl a TLS `verify-full`, ale OS-level outbound egress není allowlistovaný. Firewall se neměnil. To zůstává uvedeným omezením a není to důkaz síťového no-egress.
- Dřívější zůstatkový soubor `project-root-key.secret` nebyl testem použit ani upraven. Skriptovací operace jeho odstranění byla automaticky zamítnuta, proto byl ponechán nedotčený.

Oficiální dokumentace popisuje Management API pro pgsodium jako experimentální Beta endpoint; `GET /v1/projects/{ref}/pgsodium` vyžaduje `secrets:read`, a fine-grained token navíc `project_admin_write`. Výstup `root_key` je 32 bajtů hex-encoded. Hodnota musí zůstat pouze v lokálním chráněném souboru.

Pro logický checkpoint je vhodný ověřený native `pg_dump -Fc` a samostatný `pg_dumpall --roles-only --no-role-passwords`. Supabase CLI `db dump` a hosted backup nejsou ekvivalentní tomuto rozsahu managed schémat a lokální obnovy; předchozí 403 požadavky se neopakují. Dokumentace: [pg_dump](https://www.postgresql.org/docs/17/app-pgdump.html), [pg_dumpall](https://www.postgresql.org/docs/17/app-pg-dumpall.html), [Supabase CLI db dump](https://supabase.com/docs/reference/cli/supabase-config#supabase-db-dump), [Supabase backups](https://supabase.com/docs/guides/platform/backups), [pgsodium Management API](https://supabase.com/docs/reference/api/v1-get-pgsodium-config), [FileStream.Flush](https://learn.microsoft.com/en-us/dotnet/api/system.io.filestream.flush?view=net-7.0), [MoveFileExW](https://learn.microsoft.com/en-us/windows/win32/api/winbase/nf-winbase-movefileexw).

**Stav checkpointu:** `BLOCKED` — syntetický E2E je PASS, skutečný checkpoint a `RESTORE_SMOKE=PASS` pro izolovaný Supabase projekt nejsou doložené. Migrace #18 se bez skutečného obnovitelného checkpointu nespouští.
