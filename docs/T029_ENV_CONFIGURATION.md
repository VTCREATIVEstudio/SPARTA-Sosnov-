# T029-ENV-02 — konfigurace GitHub / Vercel / Supabase

**Stav:** rozpracované ověření, **T029 nadále BLOCKED**. Tento dokument popisuje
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
| `SITE_URL` | Obvykle `http://127.0.0.1:3000` | Ověřit skutečnou kanonickou produkční doménu, HTTPS | Neprohlašovat za produkční doménu bez revize |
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

**Nevykonáno tímto ticketem:** žádné databázové zápisy, migrace, nové
Supabase projekty, nasazení, zásahy do živých secretů nebo merge.
