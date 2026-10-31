# T034 — Úprava skutečné homepage podle konceptu

**Stav:** REVIEW

**Větev:** `codex/t034-homepage-hero-implementation`

**Výchozí `origin/main`:** `ad11772e84afbdc6dd31c9445feb669757e0c313`

**Rozsah:** intro a fotografie hlavního hero bloku homepage

## Cíl a rozsah

Přenést schválený směr konceptu T034 na skutečnou homepage T017: krátký
přeskočitelný úvod, plynulý přechod do hero a automatická výměna fotografie po
10 sekundách. Veřejné obsahové kontrakty a datové sekce T017 zůstávají zachované.

Změna přidává pouze úzkou klientskou komponentu pro prezentační pohyb a
ovládání. Homepage dál načítá data serverově přes stávající orchestrace a její
hero používá stejné věcné texty i CTA na `#aktualne`.

## Rozhodnutí o videu

Zdrojová knihovna `Média` obsahovala 24 video souborů. SHA-256 identifikoval
12 dvojic souborů se shodným obsahem, tedy 12 unikátních klipů. V Chromium byly
ověřeny dekódování, rozměry a délky klipů a prohlédnuty snímky přibližně na
10 %, 50 % a 90 % délky. Unikátní klipy obsahují generované logo revealy,
abstraktní efekty, grafiku hráče a plakátový vizuál. Nebyl nalezen doložitelný
skutečný klubový fotbalový záběr.

Intro proto není video. Je to krátká CSS grafická animace oficiálního reverzního
loga, jemného zlatého světelného pole a linky. Klip se v homepage nepřehrává a
animace se nikde nevydává za klubový záběr.

## Fotografie a práva

Vlastník projektu 31. 10. 2026 potvrdil ověření práv k týmové fotografii,
fotografii při hře a domácímu hřišti; autorem je Václav Tima — VT CREATIVE studio.
Kopie do `public/images/hero/t034/` byly vytvořeny bez změny bajtů a jejich SHA-256
se shoduje se zdroji. Evidence je přenesena do `docs/brand/PHOTO_RIGHTS.md`.

Vizuální kontrola potvrdila tři různé kompozice: širokou týmovou fotografii
s částečně zakrytým pravým okrajem, akční fotografii na výšku a fotografii
hřiště na výšku. Každý snímek proto má vlastní desktopový a úzký mobilní
`object-position`. Text má tmavý gradientový overlay.

## Chování a přístupnost

- Úvod trvá nejvýše 480 ms a lze jej kdykoli přeskočit; délka respektuje pomalý limit z Design Systemu.
- Zobrazený úvod se neopakuje při další návštěvě homepage v téže session.
- Úvodní tlačítko po přeskočení přesune fokus na CTA hero.
- `prefers-reduced-motion` úvod vynechá a vypne automatickou rotaci.
- Fotografie se mění po 10 sekundách. K dispozici je předchozí/další snímek,
  výběr konkrétní fotografie a pauza/pokračování.
- Neaktivní snímky jsou skryté před asistivními technologiemi a inertní.
- Každá fotografie má český alternativní text; změna snímku nespouští hlasité
  automatické oznámení.
- Barvy, logo, písmo Inter a existující CSS Modules vycházejí z T015/T016.
- Nevznikla nová závislost, databázový kontrakt, obsahová data ani produkční
  konfigurace.
- Samostatný Playwright profil `playwright.t034.config.ts` používá výhradně
  lokální HTTP fixture na `127.0.0.1:54332`; testovací Next výstup je oddělený
  do `.next-t034-e2e`. Fixture obsahuje tři syntetické schválené partnery a
  prázdné veřejné výpisy. Nevolá Supabase, síťové API ani produkci.
- CI workflow spouští tento samostatný profil jako T034 homepage E2E gate.

## Kontroly

- Cílený Prettier check aplikačních zdrojů, testů a T034 dokumentace: **PASS**.
- `.github/workflows/ci.yml` má existující Prettier odchylky už na výchozím
  `origin/main`; nový T034 krok odpovídá okolnímu stylu, zbytek workflow nebyl
  hromadně přeformátován.
- Celorepozitářový `npm run format:check`: **FAIL** kvůli 223 souborům mimo
  Prettier formát; jde o nezměněné soubory mimo rozsah T034.
- `npm run lint`: **PASS**.
- `npm run typecheck`: **PASS**.
- `npm test` po doplnění limitu intro: **PASS**, 361 passed, 6 skipped (56 test files; 1 skipped).
- `npm run build`: první pokus bez povinného `SITE_URL` skončil před sběrem dat stránek;
  opakování s lokálním `SITE_URL=http://127.0.0.1:3000` a bez Supabase env: **PASS**.
  Build ověřuje kompilaci, ne vzdálená data.
- `npm run security:secrets`: **PASS**.
- `npm run security:dependencies`: **PASS**, 0 produkčních zranitelností.
- `git diff --check`: **PASS**. Závislosti a databázové soubory se nezměnily.
- `npx playwright test --config playwright.t034.config.ts`: **PASS**, 12/12
  homepage scénářů při 320, 390, 768 a 1440 px; zahrnuje navigaci, SEO,
  přístupnost ovládání, skip intro a reduced motion. Všechny odpovědi poskytlo
  izolované lokální HTTP fixture bez Supabase či produkčních dat.
- Samostatná vizuální Playwright kontrola při 1440×900 a 390×844: **PASS**.
  Bez horizontálního přetečení a chyb stránky; ověřeno přeskočení úvodu,
  čitelnost hero textu a mobilní ořez všech tří snímků.

T034 je připravené k review po lokálních unit, typecheck, lint, build, secret scan,
vizuálních kontrolách a 12/12 E2E na syntetickém lokálním fixture. Skutečná
Supabase/RLS integrace tímto fixture ověřena není. Celorepozitářový formát stále
hlásí 223 nezměněných souborů mimo formát; změněné zdrojové soubory prošly
cíleným Prettier checkem. Změny nejsou sloučené ani nasazené.
