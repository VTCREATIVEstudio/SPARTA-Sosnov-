# T029-ENV — konfigurace GitHub / Vercel / Supabase

**Stav:** T029-ENV-05 DONE, **T029 nadále BLOCKED**. Tento dokument popisuje
pouze konfiguraci; neuděluje souhlas k nasazení, obnově ani migraci databáze.

## Autoritativní identita služeb

- GitHub: `VTCREATIVEstudio/SPARTA-Sosnov-`, produkční větev `main`.
- Vercel: tým `vaclav2`, existující projekt `sparta-sosnova`
  (`prj_kGBXsbucz8VzcGkErbegCPTXimbK`).
- Supabase: **existující** produkční projekt `Web_SPARTA_Sosnova`
  (`gugowshjjaooxfpagmje`, `eu-west-1`).
- Nový Supabase projekt **není požadavkem tohoto ticketu**. Preview může až do
  odděleného schválení používat bezpečný fallback bez databázových proměnných.

## Kontrakt prostředí

| Proměnná | Lokální vývoj | Vercel Production | Vercel Preview |
| --- | --- | --- | --- |
| `NEXT_PUBLIC_SUPABASE_URL` | Vyplnit pro zvolený cíl | Povinná; musí odpovídat zamýšlenému produkčnímu Supabase | Nenastavovat na produkci automaticky |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | Publishable key z téhož cíle | Povinný; ověřit příslušnost ke stejnému projektu | Pouze pro samostatně schválený bezpečný cíl |
| `SITE_URL` | Obvykle `http://127.0.0.1:3000` | Schválený kanonický HTTPS origin | Ignorována; origin se odvozuje z `VERCEL_BRANCH_URL`, případně `VERCEL_URL` |
| `SUPABASE_SECRET_KEY` | Nechat prázdný, není-li nutná privilegovaná lokální funkce | Server-only; správnost hodnoty a oprávnění nejsou doloženy | Nepřenášet produkční secret do Preview |

Nepředpokládat, že proměnné `SUPABASE_URL`, `SUPABASE_ANON_KEY`,
`POSTGRES_URL` a další hodnoty přidané integrací nahrazují aplikační
`NEXT_PUBLIC_*` názvy. `NEXT_PUBLIC_*` hodnoty se vkládají do buildu.

## Místní kontrola bez zveřejnění hodnot

Z kořene repozitáře (PowerShell):

```powershell
node scripts/check-local-config.mjs
git status --short --branch
vercel whoami
vercel project inspect --non-interactive
```

Kontrola skriptem vypisuje jen `OK`, `CHYBA` a obecná upozornění.
Nevypisovat, nekopírovat ani necommitovat obsah `.env.local`,
`.vercel/`, žádné heslo, `VERCEL_OIDC_TOKEN` nebo privátní klíč.
`vercel link` v některých verzích CLI může měnit `.env.local`; po
propojení vždy spustit kontrolu znovu. Pro místní propojení CLI může
existovat `.vercel/repo.json`, i když `.vercel/project.json` chybí:
identitu ověřuje `vercel project inspect --non-interactive`.

Kontrola je **statická**. PASS neověřuje dostupnost vzdálené databáze,
RLS, správnost publishable klíče vůči konkrétnímu projektu ani
platnost `SUPABASE_SECRET_KEY`. Tyto důkazy vyžadují samostatné
read-only integrační testy s výslovně určeným cílem.

## Release gate

1. Ověřit místní konfiguraci a ignorování souborů.
2. Ověřit jména, prostředí a **správnost** hodnot Vercel proměnných
   bez jejich zveřejnění v logu či PR.
3. Zkontrolovat Git integraci, produkční větev `main` a omezení
   publikace domény; nevydávat úspěšný preview build za produkční deploy.
4. Provést schválené read-only HTTP/RLS kontraktní testy nad správným cílem.
5. Kontrolovat `npm run format:check`, lint, typecheck, testy, CI a
   případný rozdíl oproti `main`. Merge i produkční release vyžadují
   samostatné schválení vlastníka.

**Nevykonáno původním T029-ENV-02:** žádné databázové zápisy, migrace, nové
Supabase projekty, nasazení, zásahy do živých secretů nebo merge.

## T029-ENV-04/05 — ověřené prostředí a náprava, 24. 10. 2026

- Výchozí `origin/main`: `c33b4bcd2dba8472a5503d0cf4dd58fd12539c1f`;
  post-merge CI `40106940882`: SUCCESS. Produkční deployment
  `dpl_v4233W31caq7eknTvUNrYUxzYB9z` odpovídá témuž SHA.
- Po schválení opravy vlastníkem byl chybějící alias
  `sparta-sosnova.vercel.app` přiřazen k tomuto existujícímu deploymentu.
  Přihlášené čtení homepage, 11 dalších veřejných tras, `robots.txt`
  a `sitemap.xml` vrátilo HTTP 200. Homepage a veřejné stránky vracejí
  canonical na `https://sparta-sosnova.vercel.app`; sitemap obsahuje 43 URL.
- Vercel Authentication zůstává zapnutá pro všechny deploymenty.
  HTTP PASS přes autentizovaný účet neznamená anonymně dostupný web.
- Veřejné Production Supabase proměnné odpovídají existujícímu projektu;
  publishable key byl přijat API. Serverový secret nebyl čten ani použit.
- Preview má pouze `SITE_URL` a žádné produkční DB secrets. Jeho původní
  origin ukazoval na produkční doménu. Nový kód používá výhradně HTTPS
  hostname z automatických Vercel proměnných; nesmí obsahovat protokol,
  přihlašovací údaje, cestu, port, query ani fragment. Chybějící nebo
  neplatný Preview hostname zastaví konfiguraci místo návratu k produkci.
- Preview odpovědi mají `X-Robots-Tag: noindex, nofollow`, `robots.txt`
  zakazuje celý web a sitemap je prázdná bez čtení veřejných DB zdrojů.
  Produkce a lokální vývoj nadále používají explicitní `SITE_URL`.
- Žádná `.env.local`, `.vercel/`, původní větev ani rozpracované změny
  nebyly převzaty nebo přepsány. Implementace vzniká v samostatném worktree.

PR #54 prošlo CI `40119780096` na HEAD
`7b387bd5d008f74b80c83dd2b6c843a4fb8702d7`, skutečným Preview HTTP/browser
QA a squash mergem `c708c0cef97e528a47b76fc65a96bacbc4664694`.
Post-merge CI `40120514900`: SUCCESS. Produkční deployment
`dpl_8ZPfr4SivJmnuwRQYP5SeQMT2Vth` je READY na merge SHA; přihlášené
kontroly homepage, partnerů, robots a sitemap prošly znovu. Produkce má
správný canonical a zachovanou sitemap 43 URL bez Preview noindex hlavičky.

Obsahová práva, média, úplná záloha/obnova a finální release QA zůstávají
samostatné gates. Změna originu ani provozní HTTP PASS je neuzavírají.

Lokální validace implementace: lint, TypeScript, secret scan, CRLF-aware
format check a build bez public DB env PASS; Vitest 326 PASS / 6 SKIP
(DB integrační sada bez credentials). `npm run test:e2e:preview`: 2/2 PASS
nad skutečným Preview buildem bez DB. Ověřeno canonical, HTTP noindex,
robots, prázdná sitemap, redirect, klávesnicový skip link a šířky
320/390/768/1440 px. Stejný browserový kontrakt je přidaný do CI.
