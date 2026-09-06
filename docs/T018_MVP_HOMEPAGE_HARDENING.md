# T018 — Post-merge hardening veřejné homepage

## Stav

**PLANNING — NÁVRH ČEKÁ NA SCHVÁLENÍ, IMPLEMENTACE NEZAČALA.**

## Fáze

F4-B — launch-critical hardening po T017

## Kontext

- T017 je po schváleném merge Pull Requestu #10 a zeleném post-merge CI `DONE`.
- Automatizované review PR #10 zaznamenalo na implementačním commitu `226a3c5`
  tři nálezy priority P2. Finální PR head `583f485` přidal jen dokumentační
  handoff, takže aplikační kód nálezy nezměnil.
- Read-only kontrola `main` potvrdila, že aktuální implementace stále:
  1. nepoužívá dostupný cover publikovaného článku;
  2. preloaduje header logo i hero obrázek zároveň;
  3. spoléhá na `connection()` jako na runtime obnovu chybějících
     `NEXT_PUBLIC_*` hodnot, přestože je Next.js při buildu staticky nahradí.
- PR CI i post-merge CI jsou skutečně `PASS`; uvedené chování však jejich scénáře
  nekontrolují.
- Zrychlený veřejný MVP má být spuštěn nejpozději 11. 9. 2026. Známé problémy
  homepage proto mají přednost před rozšiřováním F4 o další routy.

## Cíl

Odstranit tři přesně identifikované post-merge nedostatky T017 bez redesignu,
změny databáze nebo rozšíření funkčního scope. T018 má před dalším F4 ticketem
obnovit soulad homepage s vlastním mediálním, výkonovým a environment kontraktem.

## Approval point

Před zahájením implementace musí vlastník samostatně schválit tento rozsah T018.
Schválení návrhu neopravňuje ke sloučení budoucího implementačního Pull Requestu.

## Rozsah

### 1. Cover publikovaného článku

- pokud `PublicArticleListItemDto.cover` obsahuje validovaný public media asset,
  vykreslit jej v homepage news kartě přes současné Next.js image řešení;
- zachovat poměr stran, responzivní `sizes`, lazy loading a bezpečný public URL
  kontrakt;
- alt text převzít jen z validovaného public media DTO; dekorativní fallback
  nevymýšlet;
- při `cover: null` zachovat stabilní kartu bez obrázku a bez layout shiftu;
- neměnit počet článků, řazení, datový dotaz ani přidávat detailní route.

### 2. Jediný image preload na homepage

- před změnou přečíst relevantní lokální Next.js Image dokumentaci v
  `node_modules/next/dist/docs/`;
- zajistit, aby homepage preloadovala jako obrázek pouze schválený hero WebP;
- odstranit bezpodmínečný preload header loga nebo jej omezit tak, aby nekonkuroval
  hero LCP požadavku;
- zachovat viditelnost, rozměry, proporce a přístupný brand odkaz loga;
- nepřidávat ruční `<link rel="preload">` ani nový image loader.

### 3. Pravdivý environment a runtime kontrakt

- odstranit tvrzení a implementační větev, že `connection()` může po buildu
  obnovit chybějící staticky referencované `NEXT_PUBLIC_SUPABASE_URL` a
  `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`;
- zachovat současné public názvy proměnných a anonymní publishable key; nevytvářet
  druhý tajný nebo privilegovaný klientský kontrakt;
- pro produkční data-backed build explicitně vyžadovat obě public Supabase
  proměnné už v build prostředí a zaznamenat tuto podmínku do launch dokumentace;
- build vytvořený bez těchto hodnot musí při požadavku na `/` vrátit bezpečný
  veřejný stav bez databázového detailu a bez HTTP 500;
- `SUPABASE_SECRET_KEY`, admin klient ani service role nesmějí vstoupit do public
  renderovací cesty nebo browser bundle;
- zachovat současnou 300s cache pro správně nakonfigurovanou data-backed homepage.

### 4. Regresní testy a dokumentace

- přidat component test pro článek s coverem i bez coveru;
- přidat HTML/E2E kontrolu, že homepage obsahuje právě jeden image preload a míří
  na hero asset;
- ověřit build a spuštěnou homepage s platným anonymním public kontraktem;
- ověřit build bez public Supabase env a následný request na `/`, který nesmí
  skončit HTTP 500 ani zveřejnit technický detail;
- aktualizovat `.env.example`, README nebo launch checklist jen v rozsahu nutném
  pro pravdivý build-time kontrakt;
- po implementaci zapsat přesné lokální, PR a post-merge důkazy samostatně.

## Mimo rozsah

- nové veřejné routy včetně `/klub`, `/kontakt`, `/tymy`, `/zapasy` a `/novinky`;
- změna textů, pořadí nebo počtu homepage sekcí;
- redesign news karty, hero, headeru nebo public shellu;
- nové brand assety nebo transformace zdrojových médií;
- změny databáze, migrací, RLS, Storage, seedu a vzdálených dat;
- CMS, administrace, upload médií, kontaktní formulář a analytika;
- server-only náhrada publishable konfigurace, nový secret nebo service role;
- nová produkční závislost.

## Předpokládané zasažené oblasti

- `components/homepage/homepage-content.tsx` a scoped styles;
- `components/layout/public-shell.tsx` pouze kvůli preload kontraktu;
- `app/(public)/page.tsx` a `lib/env.ts` pouze kvůli pravdivému missing-env toku;
- cílené unit/component/Playwright testy;
- `.env.example`, README a stavová dokumentace podle skutečného výsledku.

Seznam je návrh hranice, ne povolení k nesouvisejícím refaktorům.

## Acceptance Criteria

- [ ] Homepage článek s validním coverem vykreslí public obrázek; `cover: null`
      zachová stabilní no-image layout.
- [ ] Hero WebP je jediný obrázek preloadovaný na `/`; header logo se dál
      korektně zobrazí bez deformace.
- [ ] Implementace ani dokumentace netvrdí, že `connection()` obnoví po buildu
      chybějící `NEXT_PUBLIC_*` hodnoty.
- [ ] Produkční data-backed build má explicitní build-time Supabase env kontrakt.
- [ ] Build bez public Supabase env může obsloužit `/` bezpečně bez HTTP 500,
      úniku technického detailu nebo pokusu použít admin klienta.
- [ ] Správně nakonfigurovaná homepage dál používá anonymní public klient, RLS a
      300s cache.
- [ ] Public bundle neobsahuje `SUPABASE_SECRET_KEY`, admin klient ani service
      role.
- [ ] Viewporty 320, 390, 768 a 1440 px nemají regresi nebo page-level overflow;
      keyboard, focus, reduced motion a kontrast zůstávají funkční.
- [ ] Není přidána závislost ani změněna databáze, RLS, Storage, seed, obsah nebo
      odložený scope.

## Požadované kontroly

- cílený Prettier a celý repozitář s dokumentovaným Windows EOL postupem;
- `npm run lint`;
- `npm run typecheck`;
- `npm test` včetně cover/no-cover a environment větví;
- `npm run build` s anonymním public Supabase kontraktem;
- samostatný build bez public Supabase env a HTTP smoke request na `/`;
- `npm run test:e2e` včetně jediného image preloadu;
- `npm run security:dependencies`;
- staged `npm run security:secrets`;
- public bundle scan na `SUPABASE_SECRET_KEY`, admin klient a service role;
- screenshot review viewportů 320, 390, 768 a 1440 px;
- kontrola layout shiftu news karet, hero LCP kandidáta, keyboard/focus,
  reduced-motion, kontrastu a page-level overflow.

## Rizika a mitigace

| Riziko | Mitigace |
|---|---|
| Cover z privátního originálu vstoupí do UI | používat jen validované public media DTO a public URL helper |
| Odstranění preloadu poškodí rozměry loga | zachovat explicitní width/height a ověřit screenshoty shellu |
| Missing-env větev zakryje chybný produkční deploy | produkční build-time env označit jako povinný launch gate a testovat obě větve |
| Oprava přeroste do změny config architektury | ponechat existující public proměnné; širší aliasy nebo secrets jsou mimo scope |
| Zelené unit testy znovu minou HTML preload | přidat browser/HTML assertion nad skutečnou route |

## Odhad

Při zachování rozsahu přibližně půl až jeden pracovní den včetně obou build
scénářů, E2E a vizuální regrese.

## Definition of Done

T018 lze označit jako `DONE` pouze po schváleném merge, zeleném finálním PR CI a
zeleném post-merge CI. Všechny tři výchozí review nálezy musí mít konkrétní test
nebo ověřovací důkaz.

## STOP point

Po schválení návrhu implementovat T018 v nové samostatné větvi. Po vytvoření
implementačního Pull Requestu se zastavit; bez nového explicitního schválení
vlastníka PR neslučovat a nezačínat klubové ani jiné navazující F4 routy.
