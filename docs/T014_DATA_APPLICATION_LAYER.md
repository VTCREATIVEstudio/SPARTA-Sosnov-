# T014 — Datová a aplikační vrstva

## Stav

REVIEW

## Cíl

Vytvořit malé, typované a serverové datové moduly nad existujícím Supabase
schématem. Veřejné čtení musí vracet pouze bezpečné DTO, přijímat validované
filtry a respektovat RLS. Privilegovaný klient smí použít jen úzká služba pro
append-only auditní záznam.

## Rozsah

- společné Zod kontrakty pro slug, UUID, datum, stránkování a směr řazení;
- jednotná aplikační chyba a bezpečný chybový DTO bez databázových detailů;
- veřejné read moduly pro zápasy, tým a soupisku, tabulku, články, galerie,
  události, partnery, klubové stránky a globální nastavení;
- explicitní výběr sloupců, deterministické řazení a maximální velikost stránky;
- mapování databázových odpovědí na camelCase DTO;
- serverová služba pro vložení validovaného záznamu do `audit_log`;
- unit a integrační testy validačních, paginačních a datových kontraktů;
- read-only ověření vybraných kontraktů proti cílovému Supabase projektu.

## Mimo rozsah

- změny databázového schématu, migrací, RLS nebo Storage policies;
- přihlašovací a administrační routy;
- CMS formuláře, mutace doménových dat a capability guardy;
- public UI, design systém, cache tagy a revalidace;
- výběr rich-text editoru nebo nový formát obsahu článků;
- nové produkční nebo vývojové závislosti.

## Závazná implementační pravidla

- Veřejné dotazy používají request-scoped Supabase server client a explicitní
  filtry publikovaných/aktivních dat i tam, kde je stejný filtr v RLS.
- Komponenta nikdy nesestavuje databázový dotaz a nezná serverový secret.
- Všechny vstupy přicházející z routy nebo `searchParams` se přijímají jako
  `unknown` a validují pomocí Zod.
- Stránkování je 1-based, velikost stránky je nejvýše 100 a každý stránkovaný
  dotaz má stabilní pořadí před použitím `range()`.
- Chyba pro uživatele je česká a bez detailu implementace. Původní chyba zůstává
  pouze jako serverová `cause`; do bezpečného logu jde stabilní kód a operace.
- Auditní metadata smějí obsahovat jen jednoduché ne-citlivé hodnoty. Hesla,
  tokeny, cookies, autorizační hlavičky a celé formulářové payloady se odmítají.
- Auditní zápis vyžaduje identitu aktéra a používá `SUPABASE_SECRET_KEY` pouze v
  modulu označeném `server-only`.

## Acceptance Criteria

- [x] Neplatné filtry, slugy, UUID, datumy a stránkování jsou odmítnuty bezpečnou
      validační chybou.
- [x] Veřejné seznamy vracejí `items`, `page`, `pageSize`, `total` a
      `totalPages` a nikdy nenačítají neomezený počet řádků.
- [x] Každý veřejný DTO obsahuje jen pole potřebná pro budoucí veřejné routy.
- [x] Zápas používá výhradně `MatchPresentation` pro home/away a výsledek.
- [x] Databázová chyba neunikne do veřejného chybového DTO ani logu jako celý
      dotaz, token nebo citlivý payload.
- [x] Auditní služba dovolí jen databází schválené akce, validní identifikátory a
      bezpečná metadata.
- [x] Nevznikne žádný browser import admin klienta ani serverového secretu.
- [x] Unit/integration testy, lint, typecheck, build, dependency audit a secret
      scan projdou.
- [x] Relevantní read-only dotazy proti cílovému Supabase projektu potvrdí tvar
      nasazených dat bez jejich změny.

## Výsledek implementace

- Veřejná datová vrstva pokrývá týmy a soupisky, soutěže, zápasy, tabulku,
  články, galerie, události, partnery, klubové stránky a globální nastavení.
- Všechny moduly jsou `server-only`, používají explicitní výběr polí, bezpečné
  DTO a Zod validaci databázové odpovědi.
- Auditní zápis získává identitu aktéra z ověřených claims; capability guard
  zůstává závaznou součástí budoucí CMS mutace a není součástí T014.
- Pro runtime kompatibilitu je minimum Node.js zarovnáno na `>=22.0.0` podle
  instalovaného `@supabase/supabase-js` `2.112.4`; verze dependencies se neměnily.
- Úplný lokální `format:check` na Windows hlásí devět dříve existujících CRLF
  souborů. Kontrola celého repozitáře s `--end-of-line auto` i cílená kontrola
  T014 procházejí; nesouvisející F2 soubory nebyly mechanicky přepsány.
- Lokální databázové/pgTAP testy nebyly znovu spuštěny, protože T014 nemění
  schéma, RLS ani Storage a na pracovním počítači není Docker runtime. Platí
  poslední F2 CI důkaz `89/89 PASS`.

Podrobný seznam kontrol je v `docs/T014_COMPLETION_REPORT.md`.

## Podmínky STOP

Práce se zastaví, pokud by byla nutná změna schématu/RLS, nový produkční balíček,
nový formát strukturovaného článku nebo rozhodnutí o CMS/Auth workflow.
