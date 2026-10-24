# T031-NET-02 — izolovaný Docker a syntetický Supabase test

**Datum:** 24. 10. 2026
**Výsledek:** **SYNTHETIC / PARTIAL** — fáze 1 PASS; fáze 2 BLOCKED před
repozitářovými migracemi a syntetickými daty.
**Rozsah:** pouze nové lokální Docker prostředky. Nebyla použita skutečná
klubová ani uživatelská data, produkční credentials, vzdálené Supabase,
databáze `54322` ani `55422`.

## Fáze 1 — loopback síťová sonda

**Výsledek: PASS.** Compose konfigurace publikovala jediný port jako
`127.0.0.1:56429 -> 8080/tcp`. Runtime `docker inspect` potvrdil stejný
`HostIp`; Windows hlásil listener pouze `127.0.0.1:56429`. HTTP sonda na
loopbacku vrátila očekávaný marker. `::1` a zjištěné další IPv4/IPv6 adresy
hostitele (Wi-Fi a Docker/WSL rozhraní) službu nedosáhly. Nebyl zjištěn
listener na `0.0.0.0`, `::` ani na jiné adrese hostitele.

Sonda používala samostatný Compose projekt
`sparta-sosnova-t031-net-02-probe`, kontejner
`sparta-sosnova-t031-net-02-probe-probe-1` a síť
`sparta-sosnova-t031-net-02-probe_default`. Po ověření byl kontejner zastaven;
nebyl odstraněn.

## Fáze 2 — syntetický Supabase Compose

**Výsledek: BLOCKED; celkový test zůstává SYNTHETIC / PARTIAL.**

Nový projekt `sparta-sosnova-rr01-net01` použil novou bridge síť
`sparta-sosnova-rr01-net01-network`, nové projektové kontejnery a volumes:

- `sparta-sosnova-rr01-net01-db-config`
- `sparta-sosnova-rr01-net01-pgdata`
- `sparta-sosnova-rr01-net01-storage`

Před jakýmkoli aplikačním SQL se ověřily bindings a listenery. Databáze byla
publikována pouze jako `127.0.0.1:56422 -> 5432/tcp`; Windows listener byl
`127.0.0.1:56422`. Port `56421` neměl listener, protože API gateway zůstala
ve stavu `created`. Nebyla nalezena žádná jiná publikovaná služba.

Compose start nedokončil zdravé spuštění stacku. Auth kontejner opakovaně
selhával při připojení k PostgreSQL rolí `supabase_auth_admin` s chybou
`password authentication failed`. Bezpečné porovnání hodnot pouze v paměti
potvrdilo, že Compose předal Auth i DB stejnou novou lokální proměnnou
`POSTGRES_PASSWORD` z neveřejného `.env`; samotná přítomnost této hodnoty ale
neprokazuje, že inicializované heslo role v PostgreSQL odpovídá konfiguraci.
Kořen nesouladu mezi konfigurací a stavem role zůstává **UNKNOWN**. Nebyla
provedena změna hesla ani katalogová SQL diagnostika.

Při startu Compose byla DB nejprve označena jako nezdravá, což přerušilo
start závislých služeb; následný stav DB healthchecku byl `healthy`, ale Auth
zůstával v restartovací smyčce a API gateway nebyla spuštěna. Syntetické
testy vyžadují zdravé Auth/API a úspěšné ověření bindings všech publikovaných
portů, proto zde práce skončila.

### Provedeno / neprovedeno

- Statická konfigurace Compose byla validní a obsahovala přesně dvě publikované
  host bindingy: API `127.0.0.1:56421` a DB `127.0.0.1:56422`.
- Runtime byla ověřena pouze DB binding `127.0.0.1:56422`; API binding nebylo
  možné ověřit, protože API kontejner neběžel. Fáze 2 proto není síťový PASS.
- Běžely pouze platformní inicializační kroky oficiálního PostgreSQL image.
  **Žádná repozitářová migrace, seed, fixture ani aplikační SQL nebyly spuštěny.**
- Nebyly testovány GRANT/default privileges, role `anon`/`authenticated`/
  `PUBLIC`, `TRUNCATE`, RLS, Auth trigger, Storage policies, funkce, sekvence
  ani migrační historie. Nejsou pro tyto oblasti výsledky PASS.
- Neproběhl export ani obnova skutečné databáze.

## Stav prostředků po zastavení

Služby projektu `sparta-sosnova-rr01-net01` jsou zastavené; kontejnery,
uvedená volumes a síť zůstaly zachované, bez destruktivního cleanupu. Sonda
z fáze 1 je také zastavená. Opakovaná kontrola po zastavení nenašla listener
na portech `56421`, `56422` ani `56429`. Projektový `.env` s náhodnými
lokálními credentials zůstal mimo repozitář v
`%LOCALAPPDATA%\T031-NET-02\sparta-sosnova-rr01-net01\.env`.

## Historické kontroly a CI při NET-02

- `docker compose config --format json`: PASS pro statickou konfiguraci; výstup
  s secrets nebyl vypsán.
- Fáze 1 runtime port binding, listener a dostupnost: PASS.
- Fáze 2 runtime: BLOCKED — nesoulad autentizace `supabase_auth_admin`, Auth
  unhealthy a API gateway nespouštěna.
- Migrační a syntetické databázové kontroly: BLOCKED / NOT RUN.
- Repo CI nebylo spuštěno. `.github/workflows/ci.yml` provádí `db:reset` a
  databázové/Storage/E2E kroky s repozitářovými klubovými fixtures; jejich běh
  by překročil zákaz použití skutečných klubových dat v tomto úkolu. Bezpečný
  syntetický CI profil nebyl připraven, proto nelze vykázat CI PASS.

T031-NET-02 neposkytuje důkaz úplné obnovitelnosti. T031-RR-01 i T029 nadále
zůstávají **BLOCKED**.

## Oddělený navazující výsledek NET-03 D5

Pozdější izolovaný test D5 ověřil syntetickou PostgreSQL DB a Supabase Auth
samostatně: nová DB byla inicializována, GoTrue `v2.197.0` úspěšně aplikovalo
75 vlastních migrací a obě služby prošly healthchecky. Výsledek je
**SYNTHETIC DB + AUTH PASS** a je zdokumentován v
`docs/T031_NET_03_SYNTHETIC_DB_AUTH.md`. Tento navazující test nemění zdejší
historický výsledek NET-02, který zůstává **SYNTHETIC / PARTIAL**: jeho Auth
ověření selhalo před aplikačními migracemi a syntetickými fixtures. Ani D5
neověřilo nezávisle úplnou migrační historii databáze nebo vzdálenou obnovu;
T031-RR-01 a T029 proto zůstávají **BLOCKED**.

## Dokumentační dodatek — T031-NET-02-REVIEW-02 (24. 10. 2026)

Tento dodatek zachovává výše uvedené historické výsledky. Compose soubory v
`scripts/t031-net-02/` jsou historickými vstupy NET-02; Supabase override je
**HISTORICAL / NOT APPROVED FOR REUSE**. Nejde o konfiguraci úspěšného NET-03
D5 ani o schválený postup pro další spuštění. Doplněny byly pouze komentáře;
provozní hodnoty YAML se nezměnily.

### SQL bind mounty a odchozí komunikace

- **Windows mounty — PARTIAL:** override používá sedm SQL bind mountů.
  NET-03 D2 zaznamenalo běžné neprázdné Windows zdroje, ale adresáře na všech
  sedmi cílech v Linuxové sondě. D3 následně ověřilo image `COPY --chmod=0444`
  bez SQL bindů. To nedokazuje stejnou příčinu původního Auth selhání NET-02;
  jeho kořen zůstává **UNKNOWN**. D2 problém nastal i s read-only bindy,
  takže samotné doplnění `ro` není doloženou opravou tohoto Windows problému.
- **Zapisovatelnost — VERIFIED:** všech sedm SQL bindů má pouze `:Z`, bez
  `ro`. `Z` určuje SELinux označení, nikoli read-only přístup; výchozí režim
  je zapisovatelný. Kontejner tak podle konfigurace může měnit připojené
  zdrojové SQL soubory v mezích hostitelských oprávnění. Není doloženo, že
  je skutečně změnil. Krátká syntaxe navíc může při chybějícím zdroji vytvořit
  adresář; to samo nevysvětluje D2, kde zdrojové soubory existovaly.
  [Docker Compose volumes](https://docs.docker.com/reference/compose-file/services/#volumes)
- **Odchozí izolace — PARTIAL:** loopback bindingy omezují příchozí přístup
  přes publikované host porty. Odchozí síťová izolace NET-02 **nebyla
  prokázána**; override používá bridge síť bez `internal: true` a sonda má
  implicitní výchozí síť. Tato konfigurace neposkytuje záruku blokace
  odchozího provozu. Skutečné odchozí spojení ani únik dat nejsou doloženy.
  D5 mělo samostatně ověřenou interní síť; jeho výsledek se na NET-02
  nepřenáší.
  [Docker Compose networks](https://docs.docker.com/reference/compose-file/networks/#internal)

### Reprodukovatelnost — VERIFIED omezení

Override není úplný samostatný bootstrap. V tomto PR není uložen jeho
upstream základ, sada odkazovaných init souborů ani úplný manifest skutečně
použitých vstupů. Předchozí offline review doložilo čtení upstream Compose a
`roles.sql` na commitu
[`7e866ef83e89e35cdda45a6c98abd069d5fa1b2f`](https://github.com/supabase/supabase/blob/7e866ef83e89e35cdda45a6c98abd069d5fa1b2f/docker/docker-compose.yml)
([záznam review](https://github.com/VTCREATIVEstudio/SPARTA-Sosnov-/pull/52#issuecomment-6379080756)).
To není úplný důkaz totožnosti všech vstupů původního běhu NET-02. Přesná
posloupnost všech souborů `-f`, pracovní adresář a kontrolní součty všech
skutečně použitých vstupů zůstávají v této evidenci **UNKNOWN**. Relativní
cesty při slučování Compose souborů vycházejí z prvního základního souboru,
nikoli automaticky z adresáře override.
[Docker Compose merge](https://docs.docker.com/compose/how-tos/multiple-compose-files/merge/)

Použité `!override` vyžaduje Docker Compose **2.24.4 nebo novější**; přesná
verze původního běhu není zde zaznamenána (**UNKNOWN**). Image tagy v YAML
nejsou neměnnými digesty; úplná sada vyřešených image digestů původního běhu
je rovněž **UNKNOWN**. Totéž omezení identity platí pro tag `node:24-bookworm`
v sondě, i když `pull_policy: never` zakazuje automatický pull této služby.
[Docker Compose !override](https://docs.docker.com/reference/compose-file/merge/#replace-value)

### Pozdější CI — ověřeno 24. 10. 2026

Historická položka „Repo CI nebylo spuštěno“ výše popisuje původní NET-02.
Při této dokumentační opravě bylo pouze přečteno již existující CI:
`CI / verify` na PR HEAD `ff98b427261b3a7b3ac61e93ce36d344e09b08d3` skončilo
**SUCCESS**, run
[`40067798206`](https://github.com/VTCREATIVEstudio/SPARTA-Sosnov-/actions/runs/40067798206).
Na tomto HEAD PR obsahovalo pět změněných souborů, včetně záznamu NET-03 D5;
popis PR uvádějící čtyři soubory a pouze přeskočené CI je zastaralý. Popis PR
v tomto lokálním úkolu nebyl změněn.

Tento CI PASS patří uvedenému SHA před lokální dokumentační opravou. Není
reprodukcí Windows NET-02/D5, potvrzením deploymentu ani důkazem úplné obnovy.
V T031-NET-02-REVIEW-02 nebylo spuštěno nové CI, Docker, SQL, build ani
deployment. Technická rizika nejsou touto dokumentační opravou odstraněna;
NET-02 zůstává **SYNTHETIC / PARTIAL**, D5 **SYNTHETIC DB + AUTH PASS** a
T031-RR-01 i T029 zůstávají **BLOCKED**.
