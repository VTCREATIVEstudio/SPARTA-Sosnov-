# Supabase – lokální vývoj

## Požadavky

- Docker Engine nebo Docker Desktop
- Supabase CLI 2.116.0
- Node.js a npm ve verzích uvedených v `package.json`

## První spuštění

```bash
cp .env.example .env.local
npm ci
npm run db:start
npm run db:reset
```

Lokální URL a publishable key vypíše `supabase status`. Zkopírujte je pouze do `.env.local`; soubor se necommitije.

## Povinné kontroly

```bash
npm run db:lint
npm run db:advisors
npm run db:test
```

Po připojení cílového projektu se navíc spustí Supabase Database Advisors a zkontroluje se, že Data API vystavuje pouze schválené objekty. Explicitní SQL granty a RLS jsou dvě samostatné vrstvy; obě musí projít.

Po skončení lze lokální stack zastavit příkazem `npm run db:stop`.

## Připojení vzdáleného projektu

Schválený cílový projekt:

- název: `Web_SPARTA_Sosnova`
- project ref: `gugowshjjaooxfpagmje`
- region: `eu-west-1`
- PostgreSQL: 17

Šest migrací bylo na projekt nasazeno a vzdálený bezpečnostní audit prošel 2026-08-31. Security Advisor nemá žádný aktivní nález; informační hlášení o nepoužitých indexech jsou u nové databáze bez produkčního provozu očekávaná.

Připojení smí provést vlastník schváleného Supabase projektu ve své autentizované relaci:

```bash
supabase login
supabase link --project-ref gugowshjjaooxfpagmje
supabase db push --dry-run
```

Teprve po review výstupu `--dry-run` je možné migrace aplikovat. Access token, heslo databáze ani service-role key se neukládají do Git repozitáře.
