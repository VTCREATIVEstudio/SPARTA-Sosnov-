# T033-ENV-01 — hranice veřejných a serverových klíčů

**Datum:** 24. 10. 2026. **Stav:** REVIEW. Řeší preventivní nález T033-010;
nebyl prokázán únik současných produkčních secrets. T029 zůstává BLOCKED.

## Podporovaný kontrakt

| Konfigurace | Přijímané typy |
| --- | --- |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | `sb_publishable_…`, legacy Supabase JWT s rolí `anon` |
| `SUPABASE_SECRET_KEY` | `sb_secret_…`, legacy Supabase JWT s rolí `service_role` |

Legacy JWT musí mít tři base64url části, JSON hlavičku s `HS256`, issuer
`supabase` nebo lokální `supabase-demo` a očekávanou roli. User-session JWT,
jiná role, poškozený formát a nepřiměřeně dlouhá hodnota jsou odmítnuty.
Jde pouze o klasifikaci konfigurace, nikoli ověření JWT podpisu, platnosti
nebo příslušnosti k projektu. Tyto vlastnosti nadále ověřuje Supabase API;
payload klíče se nepoužívá pro aplikační autorizaci.

Přechod na nové typy klíčů nevyžaduje rotaci existujících hodnot ani změnu
Auth/RLS. Legacy `anon` zůstává podporovaný kvůli lokálnímu CLI a CI.
Kontrakt odpovídá [Supabase API key migration](https://supabase.com/docs/guides/getting-started/migrating-to-new-api-keys).

## Místo vynucení

- `lib/supabase/environment-validation.mts` je jediný sdílený validátor pro
  runtime, Next konfiguraci a samostatný lokální checker. Explicitní ESM
  TypeScript podporuje Node podle stávajících engines `^22.18.0 || >=24.0.0`;
  nová závislost ani změna package module type není potřeba.
- `lib/env.ts` odmítá záměnu veřejného/elevated klíče a zamezuje použití
  public klíče jako serverového. Chyba neobsahuje hodnotu proměnné.
- `next.config.ts` odmítne neplatný nebo elevated public klíč před spuštěním
  bundleru, i když URL chybí. Samotná runtime kontrola by nezabránila tomu,
  aby Next do klientského kódu vložil chybně nastavenou `NEXT_PUBLIC_*` hodnotu.
- Supabase API URL musí být HTTPS origin bez credentials/cesty/query/hash.
  HTTP je povoleno jen na `localhost`, `127.0.0.1`, `[::1]` mimo Vercel
  Production. Vercel Production vyžaduje HTTPS i pro `SITE_URL`.
- Chybějící veřejná konfigurace zůstává podporovaný bezpečný fallback.
  `SUPABASE_SECRET_KEY` není pro veřejné stránky povinný. Preview origin
  a noindex kontrakt z T029-ENV-05 zůstávají zachované.
- Lokální fixture klíče používají zjevně syntetický `sb_publishable_` tvar;
  žádná fixture nezačne používat produkční projekt nebo reálný secret.

## Ověření

- Vitest 351 PASS / 6 SKIP; negativní případy zahrnují secret/service-role
  i user-session v public proměnné, legacy kompatibilitu, chybné originy,
  produkční HTTP a zastavení Next konfigurace bez vypsání hodnot.
- Skutečný Next build se syntetickým elevated canary skončil před bundlováním;
  canary nebyl v logu ani klientských souborech. Nešlo o skutečný secret.
- Produkční build bez DB, Preview build + E2E 2/2 a lokální T024 fixture
  E2E 10/10 PASS. Lint a TypeScript PASS.
- Aktuální Production public key a API origin byly přečteny bezpečnou
  cestou a novým validátorem přijaty; hodnoty nebyly vypsány. Současný klíč
  již v T029-ENV-04/05 přijalo také veřejné API správného projektu.

Žádný hosted secret nebyl měněn, serverový secret nebyl čten, nebyly
provedeny DB/Storage zápisy, migrace nebo nové projekty. Plný secret scan,
least-privilege ACL/default ACL, Auth settings a síťová izolace jsou
samostatné nálezy T033; tento guard je neuzavírá.
