# T016 — Veřejný MVP design foundation a public shell

## Stav

**DONE — SLOUČENO, PR I POST-MERGE CI JSOU PASS.**

## Fáze

F3-B — zrychlený public-MVP podrozsah Design System Implementation

## Kontext rozhodnutí

- T015 je dokončený a dodal auditované assety, Inter a základní brand tokeny.
- F2 a T014 poskytují veřejné datové kontrakty potřebné pro pozdější F4 routy.
- Zrychlený veřejný MVP má být spuštěn nejpozději 11. 9. 2026.
- CMS, administrace, admin shell, upload médií, kontaktní formulář, analytika a
  pokročilé funkce jsou rozhodnutím vlastníka odložené po launchi.
- Původní `IMPLEMENTATION_PLAN.md` váže F4 na kompletní F3 včetně admin shellu.

Tento návrh proto zavádí vědomě omezený **public-only F3 gate**. Jeho schválení
umožní stavět zrychlený F4 veřejný MVP nad veřejnými tokeny, primitives a shellem,
ale nebude znamenat dokončení plného F3. Odložená admin část zůstane v post-launch
backlogu.

## Approval point — splněno

Vlastník projektu 5. 9. 2026 výslovně potvrdil obě rozhodnutí:

1. schválil rozsah T016 uvedený níže;
2. schválil, že úspěšný public-only F3 gate může pro zrychlený MVP odemknout F4,
   přestože admin shell a form primitives zůstávají odložené.

## Cíl

Vytvořit minimální, přístupný a znovupoužitelný veřejný UI základ, ze kterého mohou
následující F4 tickety bezpečně sestavit homepage a veřejné routy bez ad-hoc barev,
spacingu nebo interakčních patternů.

## Navržený rozsah

### 1. Veřejné design tokeny

- rozšířit CSS variables pro surfaces, text, borders a přístupné semantic states;
- definovat typography scale, line-height a schválené řezy Inter;
- definovat 4px spacing scale, radius, borders, shadows, motion, z-index, container
  a content-driven breakpointy;
- zachovat Black `#080808`, Gold `#D4AF37` a White `#FFFFFF` jako autoritativní
  klubové hodnoty;
- zdokumentovat kontrastní matici a nepoužívat partnerské barvy jako UI tokeny.

### 2. Global base a responsive pravidla

- doplnit základní typografii, odkazy, focus, selection a responsive media pravidla;
- respektovat `prefers-reduced-motion`;
- ověřit českou diakritiku, dlouhá jména a šířky 320, 390, 768 a 1440 px;
- zachovat server-first rendering a nepřidávat globální client provider bez nutnosti.

### 3. Minimální public UI primitives

- Link / CTA a Button;
- Alert;
- EmptyState, ErrorState a LoadingState;
- responsive Table shell;
- Pagination;
- layout primitives pro Container, Section a Stack pouze pokud odstraní skutečnou
  duplicitu;
- všechny interaktivní prvky musí mít viditelný focus, smysluplné stavy a nejméně
  44px touch target tam, kde jde o dotykové ovládání.

API primitives musí zůstat konkrétní a malé; nevytvářet obecný widget s desítkami
flags ani novou produkční závislost.

### 4. Public shell

- skip link;
- responzivní header s oficiální schválenou variantou loga;
- hlavní navigace a přístupné mobilní otevření/zavření;
- aktivní stav navigace rozlišit i jinak než pouze barvou;
- footer se základní klubovou identifikací a místem pro schválené odkazy;
- breadcrumbs contract pro pozdější vnořené routy;
- public a admin vzhled nesměšovat; admin shell v tomto ticketu nevzniká.

### 5. Ověřovací povrch a dokumentace

- interní noindex foundation stránka nebo ekvivalent pro vizuální ověření stavů;
- component testy pro důležité stavy a přístupné názvy;
- keyboard walkthrough public shellu;
- desktop/mobile screenshot review;
- aktualizace živého stavu a ticket evidence.

## Předpokládané zasažené oblasti

- `app/globals.css`;
- `components/ui/`;
- `components/layout/`;
- interní route pod `app/(public)/foundation/` pouze pro ověření;
- `tests/components/` a `tests/e2e/`;
- dokumentace kontrastu a vizuálního checklistu.

Konečný implementační diff musí zůstat menší než tento seznam, pokud některá
abstrakce není pro první veřejné routy skutečně potřebná.

## Mimo rozsah

- homepage `/` a její datové sekce;
- nové veřejné obsahové routy;
- napojení na Supabase a změny T014 data-access vrstvy;
- metadata, sitemap a robots implementace F4;
- admin shell, autentizace a CMS;
- Input, Select, Textarea, Checkbox a administrační formulářové patterny;
- kontaktní formulář;
- gallery viewer nebo lightbox;
- upload a transformace médií;
- analytika;
- nové logo, nová brand paleta nebo automatické přebarvování assetů;
- produkční deploy.

## Acceptance Criteria

- [x] Sdílené veřejné vizuální hodnoty mají pojmenované CSS variables.
- [x] Komponenty nepřidávají náhodné klubové HEX hodnoty, spacing nebo radius.
- [x] Kontrastní matice pokrývá text, gold akcent, focus a semantic states.
- [x] Inter a fallback správně zobrazují českou diakritiku a dlouhé řetězce.
- [x] Public primitives mají ověřené default, focus, disabled/loading/error stavy
      pouze tam, kde dávají smysl.
- [x] Header, navigace, mobilní menu, skip link a footer jsou ovladatelné klávesnicí.
- [x] Aktivní navigace není rozlišená pouze barvou.
- [x] Viewporty 320, 390, 768 a 1440 px nemají nechtěný horizontální overflow.
- [x] Reduced-motion preference je respektována.
- [x] Oficiální SVG loga zachovávají proporce a nejsou přebarvená.
- [x] Nebyla přidána produkční závislost ani změna databáze.
- [x] Homepage, F4 routy a odložená admin část nebyly zahájeny.

## Implementovaný výsledek

- globální veřejné tokeny pokrývají barvy, typografii, 4px spacing, shape,
  elevation, motion, focus, touch targety, 1200px container, layout a z-index;
- malé public primitives poskytují akce, sémantické zprávy, stavové panely,
  responzivní tabulku, stránkování a základní layout;
- public shell obsahuje skip link, oficiální logo, responzivní navigaci s řízením
  focusu, footer a breadcrumbs contract;
- interní `/foundation` route zůstává `noindex, nofollow` a slouží pouze k ověření
  veřejného základu;
- kontrastní matice je v `docs/design-system/CONTRAST_MATRIX.md` a provedený UI
  walkthrough v `docs/design-system/PUBLIC_UI_CHECKLIST.md`.

## Lokální Quality Gate

- cílený Prettier: **PASS**;
- celý repozitář s `--end-of-line auto`: **PASS**;
- ESLint: **PASS**;
- TypeScript: **PASS**;
- Vitest: **31 PASS**, 3 volitelné vzdálené testy **SKIPPED**;
- production build: **PASS**;
- Playwright E2E: **8 PASS**;
- production dependency audit: **0 zranitelností**;
- staged secret scan: **PASS**;
- desktop/mobile screenshot review: **PASS**;
- keyboard, reduced-motion a kontrast: **PASS**.

Pull Request #8 byl sloučen merge commitem `5dc3faf`. Finální PR head `d8286b4`
ověřil PR CI `33930806806`: **PASS**. Následný post-merge CI `33931236568` je také
**PASS**, včetně databázových, RLS a E2E regresních kontrol.

## Požadované kontroly

- cílený Prettier změněných souborů;
- celý repozitář s dokumentovaným Windows EOL postupem;
- `npm run lint`;
- `npm run typecheck`;
- `npm test`;
- `npm run build`;
- `npm run test:e2e`;
- `npm run security:dependencies`;
- staged `npm run security:secrets`;
- keyboard a reduced-motion walkthrough;
- desktop/mobile vizuální kontrola;
- kontrastní výpočty s evidovanými poměry.

## Rizika a omezení

| Riziko | Mitigace |
|---|---|
| Ticket přeroste do homepage redesignu | zakázat `/` a public content routy v rozsahu T016 |
| Ad-hoc styly vzniknou před tokeny | nejdříve uzavřít tokeny a kontrast, potom komponenty |
| Mobile menu nebude přístupné | keyboard test, focus management a smysluplný accessible name |
| Public-only gate bude mylně označen za celé F3 | stav plného F3 ponechat `IN PROGRESS`, admin část evidovat post-launch |
| Příliš obecné primitives zpomalí launch | implementovat pouze prokazatelně potřebné varianty bez nové knihovny |

## Odhad

Při zachování tohoto rozsahu je realistický implementační rámec přibližně jeden až
dva pracovní dny včetně testů a review. T016 samo o sobě web nespustí; po jeho
schváleném merge musí následovat nejméně F4 homepage/public routy, launch QA a
produkční nasazení.

## Definition of Done

T016 lze označit jako `DONE` pouze po schváleném merge, zeleném PR i post-merge CI a
zdokumentovaném public-only F3 gate. Plný F3 zůstane `IN PROGRESS`, dokud nebude po
launchi dokončena nebo nově přeplánována odložená admin část.

Tyto podmínky jsou splněné: T016 je `DONE` a schválený public-only F3 gate je
`COMPLETE`. Toto uzavření neoznačuje plný F3 za dokončený.

## STOP point

T016 je uzavřený. F4 homepage ani veřejné obsahové routy nesmějí začít bez nového,
samostatně schváleného ticketu. První návrh je evidovaný jako T017 ve stavu
`PLANNING`.
