# T018 — Post-merge hardening veřejné homepage

## Stav

**DONE — OPRAVA STORAGE KONTRAKTU, VZDÁLENÉ NASAZENÍ, MERGE, FINÁLNÍ PR CI A POST-MERGE CI JSOU OVĚŘENÉ.**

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

Odstranit tři přesně identifikované post-merge nedostatky T017 bez redesignu nebo
rozšíření funkčního scope. Úzká následná migrace smí pouze sladit přístupový režim
`club-public` se schválenou architekturou. T018 má před dalším F4 ticketem obnovit
soulad homepage s vlastním mediálním, výkonovým a environment kontraktem.

## Approval point

Vlastník 6. 9. 2026 samostatně schválil rozsah T018 a zahájení implementace.
Schválení návrhu neopravňuje ke sloučení implementačního Pull Requestu; merge
nadále vyžaduje nové explicitní schválení.

Po P1 review nálezu vlastník 6. 9. 2026 schválil veřejný `club-public` a úzkou
opravu Pull Requestu #12. Schválení zahrnuje pouze aditivní migraci přístupového
režimu a cílené regresní testy; nezahrnuje vzdálené nasazení ani merge opraveného
HEAD.

Vlastník následně schválil merge Pull Requestu #12 a 7. 9. 2026 samostatně
schválil vzdálené nasazení migrace. Obě operace jsou dokončené a ověřené.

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
- jiné změny databáze, migrací, RLS, Storage, seedu nebo vzdálených dat než
  schválené nastavení `club-public.public = true`;
- CMS, administrace, upload médií, kontaktní formulář a analytika;
- server-only náhrada publishable konfigurace, nový secret nebo service role;
- nová produkční závislost.

## Předpokládané zasažené oblasti

- `components/homepage/homepage-content.tsx` a scoped styles;
- `components/layout/public-shell.tsx` pouze kvůli preload kontraktu;
- `app/(public)/page.tsx` a `lib/env.ts` pouze kvůli pravdivému missing-env toku;
- cílené unit/component/Playwright testy;
- aditivní Storage migrace, pgTAP bucket kontrakt a lokální CI Storage HTTP smoke;
- `.env.example`, README a stavová dokumentace podle skutečného výsledku.

Seznam je návrh hranice, ne povolení k nesouvisejícím refaktorům.

## Acceptance Criteria

- [x] Homepage článek s validním coverem vykreslí public obrázek; `cover: null`
      zachová stabilní no-image layout.
- [x] Hero WebP je jediný obrázek preloadovaný na `/`; header logo se dál
      korektně zobrazí bez deformace.
- [x] Implementace ani dokumentace netvrdí, že `connection()` obnoví po buildu
      chybějící `NEXT_PUBLIC_*` hodnoty.
- [x] Produkční data-backed build má explicitní build-time Supabase env kontrakt.
- [x] Build bez public Supabase env může obsloužit `/` bezpečně bez HTTP 500,
      úniku technického detailu nebo pokusu použít admin klienta.
- [x] Správně nakonfigurovaná homepage dál používá anonymní public klient, RLS a
      300s cache.
- [x] Public bundle neobsahuje `SUPABASE_SECRET_KEY`, admin klient ani service
      role.
- [x] Viewporty 320, 390, 768 a 1440 px nemají regresi nebo page-level overflow;
      keyboard, focus, reduced motion a kontrast zůstávají funkční.
- [x] Není přidána závislost ani změněno doménové schéma, RLS, seed, obsah nebo
      odložený scope; jediná Storage změna nastavuje schválený veřejný režim
      `club-public` a zachovává privátní `club-originals`.

## Implementovaný výsledek

- news karta vykreslí validovaný `club-public` cover přes `next/image`, bezpečně
  sestavenou a segmentově kódovanou URL, responzivní `sizes`, lazy loading a
  stabilní rám 16:9; `cover: null` nevytváří náhradní asset;
- Next Image povoluje jen nakonfigurovaný Supabase origin a public bucket path;
  lokální IP je povolena pouze ve vývojovém režimu a jen při explicitním
  loopback Supabase originu;
- header logo zachovává explicitní rozměry a proporce bez preloadu; jediný image
  preload na `/` vytváří schválený hero WebP;
- missing-env větev už nepoužívá `connection()` ani datovou/cache vrstvu a vrací
  statický bezpečný veřejný stav; pozdější runtime doplnění `NEXT_PUBLIC_*`
  hotový build záměrně nepřepne na data-backed větev;
- správně nakonfigurovaná větev dál používá anonymní publishable klient, RLS a
  300s cache; cache key byl verzován kvůli bezpečné aktivaci nové prezentace;
- aditivní migrace nastavuje `club-public` jako veřejný bucket pro publikovatelné
  webové varianty a explicitně zachovává privátní `club-originals`;
- pgTAP a CI HTTP smoke ověřují public stažení, odmítnutí public stažení originálu
  a odmítnutí anonymního uploadu;
- CI nově sestaví a HTTP otestuje missing-env variantu ještě před startem
  lokálního Supabase a po data-backed buildu kontroluje public bundle proti
  serverovému secret/admin kontraktu;
- `.env.example` a README označují obě veřejné Supabase hodnoty jako povinný
  build-time launch gate.

## Lokální Quality Gate

- cílený Prettier a celý repozitář s `--end-of-line auto`: **PASS**; výchozí
  `npm run format:check` označuje 56 dříve existujících CRLF souborů mimo změny
  T018;
- cílené testy environment větví, media URL a cover/no-cover: **9/9 PASS**;
- ESLint: **PASS**;
- TypeScript: **PASS**;
- Vitest: **53 PASS**, 3 volitelné vzdálené testy **SKIPPED** bez public env;
- produkční data-backed build s anonymním public kontraktem: **PASS**; `/` je
  staticky předrenderovaná s revalidací 5 minut;
- samostatný build bez public Supabase env: **PASS**; spuštěná `/` vrátila
  **HTTP 200**, bezpečný stav nedostupnosti a žádný kontrolovaný technický detail;
- Playwright: **17/17 PASS**, včetně právě jednoho image preloadu na hero;
- produkční dependency audit: **0 zranitelností**;
- staged secret scan: **PASS**;
- public bundle scan na `SUPABASE_SECRET_KEY`, service role a admin klienta:
  **PASS**;
- viewporty 320, 390, 768 a 1440 px: **PASS**, bez page-level overflow;
- cover fixture na 320 a 1440 px: **PASS**; lazy image se načetla, zachovala 16:9
  rám a při zpožděném načtení měla nulový posun pozice i výšky;
- desktop/mobile screenshot review, keyboard/focus, reduced motion, kontrast a
  shell regrese: **PASS**;
- skutečný lokální Supabase/RLS běh: **NOT VERIFIED — environment limitation**;
  Docker ani Podman nejsou dostupné, proto jej musí znovu doložit PR CI.

## Pull Request a merge evidence

- implementační větev: `codex/t018-homepage-hardening`;
- implementační commit: `ec65eca`;
- Pull Request #12: **MERGED**;
- původní PR CI `34052061061`: **PASS**, ale následné review odhalilo nepokrytý P1
  nesoulad public URL a privátního bucketu;
- opravný commit: `0853c55`;
- PR CI opravené implementace `34053843251`: **PASS**, včetně public/private
  Storage HTTP smoke, všech migrací, pgTAP/RLS, buildů a E2E;
- vzdálená migrace: **NASAZENA** jako `20260906194204`;
- vzdálené ověření: `club-public.public = true`, `club-originals.public = false`,
  oba buckety bez objektů, zápisové policies zachované a Security Advisor bez
  nálezů;
- finální PR HEAD: `a6f9ce0`;
- finální PR CI `34055777256`: **PASS**, včetně Storage smoke, migrací, pgTAP/RLS,
  buildů, bezpečnostních kontrol a E2E;
- merge commit: `e461414f6fc278be76095f94cef9fb6d2ebd61cf`;
- post-merge CI `34071139190` nad přesným merge commitem: **PASS** ve všech krocích.

## Požadované kontroly

- cílený Prettier a celý repozitář s dokumentovaným Windows EOL postupem;
- `npm run lint`;
- `npm run typecheck`;
- `npm test` včetně cover/no-cover a environment větví;
- `npm run build` s anonymním public Supabase kontraktem;
- samostatný build bez public Supabase env a HTTP smoke request na `/`;
- database lint/Advisors, pgTAP/RLS testy a public/private Storage HTTP smoke;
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
| Public URL míří do privátního bucketu | aditivní migrace, pgTAP flagy a skutečný HTTP smoke public/private endpointu |
| Do `club-public` vstoupí neveřejný obsah | bucket používat pouze pro schválené webové varianty; originály ponechat v `club-originals` |
| Odstranění preloadu poškodí rozměry loga | zachovat explicitní width/height a ověřit screenshoty shellu |
| Missing-env větev zakryje chybný produkční deploy | produkční build-time env označit jako povinný launch gate a testovat obě větve |
| Oprava přeroste do změny config architektury | ponechat existující public proměnné; širší aliasy nebo secrets jsou mimo scope |
| Zelené unit testy znovu minou HTML preload | přidat browser/HTML assertion nad skutečnou route |

## Odhad

Při zachování rozsahu přibližně půl až jeden pracovní den včetně obou build
scénářů, E2E a vizuální regrese.

## Definition of Done

T018 lze označit jako `DONE` pouze po schváleném vzdáleném nasazení migrace,
schváleném merge, zeleném finálním PR CI a zeleném post-merge CI. Výchozí review
nálezy i následný Storage P1 mají cílený test nebo ověřovací důkaz. Všechny
technické i governance podmínky Definition of Done jsou splněné.

## STOP point

T018 je uzavřený. Bez samostatného schválení vlastníka nezačínat klubové ani jiné
navazující F4 routy nebo odložený scope.
