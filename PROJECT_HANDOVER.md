# Current status authority — 12. 12. 2026

> Tento soubor zachovává historické předávací záznamy. Jeho níže uvedená F1 fáze a krok F1 → F2 již nejsou aktuální. Používej [CURRENT_STATE.md](CURRENT_STATE.md) pro skutečný stav, [docs/TICKETS.md](docs/TICKETS.md) pro jediný živý registr a [IMPLEMENTATION_PLAN.md](IMPLEMENTATION_PLAN.md) §24 pro aktuální pořadí. Schválené produktové a technické specifikace zůstávají zdrojem požadavků.

**Projekt:** WEB Sparta Sosnová
**Dokument:** PROJECT_HANDOVER.md
**Účel:** Předání projektu při pokračování v nové relaci nebo pod jiným účtem Codex
**Stav:** HISTORICKÝ HANDOVER — aktuální stav je v CURRENT_STATE.md
**Fáze při vzniku tohoto handoveru:** F1 — Project Foundation
**Další krok zaznamenaný v historickém snapshotu:** dokončení F1 → F2; neplatí jako aktuální plán

> **Rozhodnutí vlastníka 10. 11. 2026:** první veřejná vlna je [MVP B](docs/T029_SCOPE_REVIEW_VARIANT_B.md), nikoliv povinná kompletní tabulka a všech 26 detailů FAČR. Samostatná bezpečnostní/recovery/Preview/release schválení zůstávají potřebná. Níže uvedený handover odráží historickou plnou variantu; při rozporu o rozsahu první vlny platí novější schválený B scope. T029 zůstává BLOCKED.

> **Předání k 10. 11. 2026.** PR #64 je MERGED jako `e1886d4`. T029 zůstává
> BLOCKED. GitHub CI, Vercel Production a rozsah syntetické obnovy M4 jsou v
> [aktuálním stavu](CURRENT_STATE.md). Pro T031-03 použijte
> [sezonní evidenci](docs/T031_OWNER_DECISIONS_2026-2027.md) a
> [completion roadmap](docs/audit-2026/COMPLETION_ROADMAP.md).
> Níže uvedené fáze a provozní záznamy jsou historické.

**Projekt:** WEB Sparta Sosnová  
**Dokument:** PROJECT_HANDOVER.md  
**Účel:** Předání projektu při pokračování v nové relaci nebo pod jiným účtem Codex  
**Stav:** AKTIVNÍ  
**Aktuální fáze:** F1 — Project Foundation  
**Poslední dokončená fáze:** F0 — Audit & Architecture  
**Další povolený krok:** dokončení F1 → F2 — Database & Backend

---

# 1. ÚČEL TOHOTO DOKUMENTU

Tento dokument poskytuje aktuální provozní stav projektu webu SPARTA Sosnová při pokračování práce v nové relaci nebo pod jiným účtem Codex.

Jedná se o předávací dokument.

Nenahrazuje:

- TECHNICAL_ARCHITECTURE.md
- IMPLEMENTATION_PLAN.md
- MASTER_PROJECT_BRIEF.md
- Project_Specification.md
- Website_Structure.md
- Design_System.md
- ADMIN_CMS_SPECIFICATION.md
- BRAND_GUIDELINES.md

Tyto dokumenty zůstávají autoritativní projektovou dokumentací.

Úkolem tohoto dokumentu je zabránit ztrátě kontinuity projektu a jednoznačně určit:

- co již bylo schváleno,
- co již bylo implementováno,
- co je aktuálně blokováno,
- co bylo rozhodnuto,
- co zatím NESMÍ být implementováno,
- jaký je další povolený krok.

---

# 2. AKTUÁLNÍ STAV PROJEKTU

Projekt nyní přechází z fáze architektonického plánování do řízené implementace.

Aktuální stav:

F0 — Audit & Architecture
        ✅ SCHVÁLENO

        ↓

Implementation Plan
        ✅ SCHVÁLENO

        ↓

F1 — Project Foundation
        🟡 IMPLEMENTOVÁNO
        🔴 QUALITY GATE BLOKOVÁN

        ↓

F2 — Database & Backend
        ⛔ NEZAHÁJENO

Projekt MUSÍ zůstat ve F1, dokud neprojde F1 Quality Gate.

---

# 3. SOURCE OF TRUTH — ZDROJE PRAVDY

Je nutné respektovat následující hierarchii.

## Primární technický zdroj pravdy

TECHNICAL_ARCHITECTURE.md v1.1

Stav:

APPROVED

Tento dokument definuje schválenou technickou architekturu.

---

## Implementační zdroj pravdy

IMPLEMENTATION_PLAN.md v1.0

Stav:

APPROVED

Tento dokument definuje pořadí implementace a hranice jednotlivých fází.

---

## Projektové požadavky

Používej:

- MASTER_PROJECT_BRIEF.md
- Project_Specification.md
- Website_Structure.md
- Design_System.md
- ADMIN_CMS_SPECIFICATION.md
- BRAND_GUIDELINES.md

---

## Repository

Aktuální repository představuje skutečný stav implementace.

Pokud se stav repository liší od historické konverzace:

REPOSITORY MÁ PRIORITU.

Pokud se historická konverzace liší od schválené dokumentace:

SCHVÁLENÁ DOKUMENTACE MÁ PRIORITU.

Historická konverzace je pouze doplňkový kontext.

---

# 4. DŮLEŽITÉ PRAVIDLO PRO HISTORICKOU KONVERZACI

Historická konverzace může obsahovat:

- zastaralá rozhodnutí,
- dřívější návrhy architektury,
- zrušené routy,
- starší technologické návrhy,
- předchozí prompty,
- požadavky, které byly později změněny.

Historickou konverzaci NEPOVAŽUJ za samostatný zdroj pravdy.

Pokud je historická konverzace v rozporu s:

1. aktuálním repository,
2. TECHNICAL_ARCHITECTURE.md v1.1,
3. IMPLEMENTATION_PLAN.md v1.0,

historickou informaci ignoruj.

Nikdy neobnovuj staré rozhodnutí pouze proto, že se objevilo v dřívější části konverzace.

---

# 5. DOKONČENÁ FÁZE — F0

## F0 — Audit & Architecture

Stav:

✅ SCHVÁLENO

Architektonický audit projektu byl dokončen.

Schválená architektura je dokumentována v:

TECHNICAL_ARCHITECTURE.md v1.1

Architektura je považována za uzavřenou pro běžnou implementaci.

Neměň ji během standardní implementace.

Pokud se objeví skutečný technický problém, vytvoř:

IMPLEMENTATION OPEN QUESTION

a vyžádej si explicitní rozhodnutí.

---

# 6. SCHVÁLENÁ ARCHITEKTURA

Schválený technologický stack:

- Next.js
- React
- TypeScript
- Supabase
- PostgreSQL
- Supabase Auth
- Supabase Storage
- Vercel
- GitHub

Architektonický model:

JEDNA FULL-STACK APLIKACE

Projekt záměrně NEPOUŽÍVÁ:

- mikroservisy,
- samostatný backend,
- GraphQL,
- Redis,
- externí CMS,
- page builder,
- realtime infrastrukturu,
- externí sportovní API v MVP,
- zbytečné enterprise služby.

Tyto technologie nepřidávej bez explicitního schválení.

---

# 7. SCHVÁLENÁ DATOVÁ ARCHITEKTURA

Schválený historický vztah týmů a hráčů:

team
  ↓
team_season
  ↓
player_team_membership
  ↓
player

Tato struktura musí zachovat historické členství hráčů v týmech.

Nenahrazuj ji jednoduchým modelem:

player.team_id

---

## Soutěže

Schválená konceptuální struktura:

season
  ↓
competition_edition
  ↓
matches

---

## Zápasy

Projekt používá jednu autoritativní entitu zápasu.

NEEXISTUJE samostatná entita Results.

NEEXISTUJE samostatná databázová tabulka Results.

NEEXISTUJE samostatný zdroj obsahu `/vysledky`.

Výsledky jsou reprezentovány prostřednictvím:

/zapasy

a autoritativního záznamu zápasu.

---

# 8. MATCH PRESENTATION

Schválená architektura vyžaduje jednotný prezentační kontrakt:

MatchPresentation

Musí poskytovat konzistentní interpretaci:

- homeTeam
- awayTeam
- homeScore
- awayScore
- clubSide
- result

Frontend NESMÍ samostatně interpretovat logiku domácího/hostujícího týmu v různých komponentách.

Stejná data zápasu musí být prezentována konzistentně na veřejném webu i v CMS.

---

# 9. SCHVÁLENÉ VEŘEJNÉ ROUTY

Autoritativní veřejná route pro zápasy a výsledky:

/zapasy

Nevytvářej:

/vysledky

jako samostatný obsahový systém.

---

## Kontakt

Autoritativní kontaktní route:

/kontakt

Nevytvářej duplicitní obsah pod:

/klub/kontakt

Pokud bude někdy nutná zpětná kompatibilita:

/klub/kontakt
        ↓
308 redirect
        ↓
/kontakt

---

# 10. SCHVÁLENÝ MVP SCOPE

MVP obsahuje základní CMS funkce a sportovní závislosti potřebné pro funkční veřejný web.

## Core

- Dashboard
- Articles
- Teams
- Players
- Matches
- Media
- Galleries
- Partners
- Club Settings

## Sportovní závislosti

- Seasons
- Competitions
- Staff
- Standings
- Events

## Statistics

Pouze:

- základní,
- ověřené,
- pokud existují spolehlivá data.

MVP NEVYŽADUJE komplexní event-based statistický engine.

Externí sportovní API je POST-MVP.

---

# 11. ADMIN ROLE

Schválený administrátorský model obsahuje přesně tři hlavní role:

1. Super Administrator
2. Content Administrator
3. Sports Administrator

Autorizace:

Authentication
    ↓
Profile
    ↓
Role
    ↓
Capability
    ↓
Server authorization
    ↓
RLS

Viditelnost tlačítek není bezpečnostní mechanismus.

Bezpečnost nesmí být založena pouze na skrývání UI prvků nebo rout.

---

# 12. OCHRANA OSOBNÍCH ÚDAJŮ / HRÁČI

Schválený přístup je minimalizace osobních údajů.

Nevytvářej zbytečně:

- úplná data narození,
- soukromé adresy,
- soukromá telefonní čísla,
- soukromé e-mailové adresy,
- zdravotní údaje,
- osobní dokumenty,
- přesnou osobní lokaci,
- nepotřebné interní poznámky.

Veřejný profil hráče/staffu smí obsahovat pouze informace potřebné pro schválený veřejný sportovní účel.

U mládeže musí být před vložením produkčních dat respektována pravidla zveřejňování.

---

# 13. MEDIA ARCHITEKTURA

Schválený storage model rozlišuje:

club-originals
club-public

Originály jsou privátní.

Veřejný web používá optimalizované veřejné varianty.

Originální soubory nesmí být zbytečně vystaveny veřejnosti.

Externí media platformu nepřidávej bez explicitního schválení.

---

# 14. BRAND ASSETS

Finální brand assets jsou vyžadovány před dokončením implementace Design Systemu.

Nevytvářej:

- náhradní logo,
- falešné klubové assety,
- neoficiální klubové barvy,
- falešné fotografie hráčů,
- náhradní branding prezentovaný jako finální.

Během foundation fáze lze používat neutrální technické placeholdery, ale nesmí být vydávány za schválené klubové materiály.

---

# 15. AKTUÁLNÍ IMPLEMENTAČNÍ FÁZE

## F1 — Project Foundation

Stav:

🟡 IMPLEMENTOVÁNO  
🔴 QUALITY GATE BLOKOVÁN

Codex již vytvořil základ F1.

Mezi vytvořené části patří:

- Git repository foundation,
- Next.js,
- React,
- TypeScript,
- testy,
- CI,
- security checks,
- `.env.example`,
- README,
- dependency documentation,
- základní struktura projektu.

Nebyly implementovány:

- databáze,
- Supabase schema,
- Auth,
- Storage buckets,
- RLS,
- CMS,
- admin CRUD,
- veřejný klubový web,
- produkční deployment,
- produkční doména.

---

# 16. AKTUÁLNÍ BLOKÁTOR F1

## F1-OQ-01 — kompatibilita TypeScriptu

Původní F1 používala:

TypeScript 7.0.2

Aktuální tooling:

- Next.js 16.3.2
- React 19.2.8
- React DOM 19.2.8
- TypeScript 7.0.2
- ESLint 9.39.5
- eslint-config-next 16.3.2
- typescript-eslint 8.67.0
- Prettier 3.9.6
- Vitest 4.1.11
- Testing Library 16.3.2
- Playwright 1.62.1
- Node.js 24.13.0
- npm 11.6.2

Blokující dependency chain:

eslint-config-next@16.3.2
        ↓
typescript-eslint@8.67.0
        ↓
peer dependency:
typescript >=4.8.4 <6.1.0

Projekt současně používá:

typescript@7.0.2

To způsobuje selhání lintovacího tooling stacku.

---

# 17. SCHVÁLENÉ ŘEŠENÍ F1-OQ-01

Řešení bylo explicitně schváleno:

TypeScript 7.0.2
        ↓
TypeScript 6.0.3

Cílová verze:

typescript@6.0.3

Zachovej:

- Next.js 16.3.2
- React 19.2.8
- React DOM 19.2.8
- ESLint 9.39.5
- eslint-config-next 16.3.2
- typescript-eslint 8.67.0

Neměň lintovací stack.

Nevypínej lint pravidla.

Nepoužívej `--force`.

Nepoužívej nekompatibilní peer dependency override jako workaround.

---

# 18. DALŠÍ KROK — F1-OQ-01

Další povolená akce:

1. změnit TypeScript na 6.0.3;
2. aktualizovat `package-lock.json`;
3. opravit tři soubory, které nyní selhávají `format:check`;
4. opravit konfiguraci test runneru pro alias `@/`;
5. znovu spustit celý F1 Quality Gate.

Povinné kontroly:

- format:check
- lint
- typecheck
- unit/integration tests
- component tests
- E2E smoke test
- production build
- dependency security scan
- secret scan
- CI

---

# 19. DŮLEŽITÉ — F2 NESMÍ ZAČÍT

F2 není zahájena.

NEVYTVÁŘEJ:

- databázové schema,
- migrace,
- Supabase tabulky,
- RLS,
- Supabase Storage buckets,
- Auth,
- backend domain models,
- sportovní data,
- produkční databázová připojení.

Projekt musí nejprve projít:

F1 QUALITY GATE

---

# 20. AKTUÁLNÍ NEBLOKUJÍCÍ PROBLÉMY F1

## Format

Tři soubory vyžadují formátování.

Stav:

❌ musí být opraveno

## Test alias

Test runner potřebuje konfiguraci pro:

@/

Stav:

❌ musí být opraveno

## Typecheck / build

Tyto chyby souvisejí s konfliktem TypeScript/configuration.

Stav:

❌ musí být znovu spuštěny po přechodu na TypeScript 6.0.3

## E2E

E2E zatím nebylo spuštěno, protože Quality Gate byl již blokovaný.

Stav:

⏳ musí být spuštěno po opravách

---

# 21. F1 ACCEPTANCE CRITERIA

F1 je dokončena POUZE pokud:

1. funguje čistý checkout;
2. dependencies lze nainstalovat z lockfile;
3. development server se spustí;
4. format check projde;
5. lint projde;
6. typecheck projde;
7. unit/integration testy projdou;
8. component testy projdou;
9. E2E smoke test projde;
10. production build projde;
11. CI projde;
12. secret scan projde;
13. dependency/security scan projde;
14. `.env.example` existuje bez skutečných secretů;
15. do Git nebyly přidány nové secrets;
16. README umožní nový checkout spustit bez ústního vysvětlování;
17. repository neobsahuje skutečná klubová data;
18. fake klubový obsah není prezentován jako skutečný;
19. F2+ fáze nebyly zahájeny;
20. schválená architektura nebyla změněna.

---

# 22. F1 QUALITY GATE

Požadovaný konečný stav:

F1 QUALITY GATE
STATUS: PASS

Finální report musí obsahovat:

- Completed
- Verified
- Dependencies changed
- Security checks
- Format
- Lint
- Typecheck
- Tests
- E2E
- Build
- CI
- Scope violations
- Open Questions
- Next allowed phase

Pokud nejsou žádná porušení scope:

Scope violations: NONE

Pokud nejsou nové otázky:

Open Questions: NONE

---

# 23. STOP CONDITION

Po úspěšném dokončení F1:

STOP.

Nezačínej automaticky F2.

Další povolená fáze bude:

F2 — DATABASE & BACKEND

ale pouze po explicitním schválení člověkem.

---

# 24. ROADMAPA PROJEKTU

Schválená roadmapa:

F0 — Audit & Architecture
        ✅ APPROVED

F1 — Project Foundation
        🟡 IN PROGRESS
        🔴 QUALITY GATE BLOCKED

F2 — Database & Backend
        ⛔ NOT STARTED

F3 — Design System Implementation
        ⛔ NOT STARTED

F4 — Public Website
        ⛔ NOT STARTED

F5 — Admin / CMS
        ⛔ NOT STARTED

F6 — Content & Integration
        ⛔ NOT STARTED

F7 — Quality
        ⛔ NOT STARTED

F8 — Testing
        ⛔ NOT STARTED

F9 — Production Deployment
        ⛔ NOT STARTED

---

# 25. PRINCIP QUALITY GATE

Projekt používá následující model:

IMPLEMENT
    ↓
VERIFY
    ↓
QUALITY GATE
    ↓
HUMAN APPROVAL
    ↓
NEXT PHASE

Nikdy nepoužívej:

IMPLEMENT
    ↓
AUTOMATICALLY CONTINUE

Každá fáze musí být samostatně ověřena.

---

# 26. ARCHITEKTONICKÁ DISCIPLÍNA

Nepřidávej komplexitu bez konkrétního požadavku.

Vyhýbej se:

- mikroservisám,
- zbytečným abstrakčním vrstvám,
- zbytečným knihovnám,
- duplicitním zdrojům dat,
- duplicitním obsahovým systémům,
- předčasné optimalizaci,
- zbytečným externím službám.

Projekt je určen pro jeden fotbalový klub.

Architektura musí být profesionální, ale přiměřená velikosti projektu.

---

# 27. ŽÁDNÁ VYMYŠLENÁ KLUBOVÁ DATA

Codex nesmí vymýšlet skutečné klubové informace.

To zahrnuje:

- hráče,
- staff,
- zápasy,
- výsledky,
- statistiky,
- sponzory,
- kontaktní údaje,
- historii klubu,
- fotografie,
- oficiální prohlášení,
- soutěžní informace.

Syntetická data lze používat pouze pro development/test tam, kde jsou výslovně potřeba.

Syntetická data nikdy nesmí být vložena do produkce jako skutečný obsah.

---

# 28. ŽÁDNÉ AUTOMATICKÉ ZMĚNY ARCHITEKTURY

Pokud implementace odhalí skutečný architektonický problém:

NEMĚŇ automaticky:

- framework,
- databázovou architekturu,
- authentication model,
- authorization model,
- routing model,
- storage architekturu,
- deployment architekturu.

Místo toho vytvoř:

IMPLEMENTATION OPEN QUESTION

a uveď:

- problém,
- dotčený dokument,
- dopad,
- možné varianty,
- doporučení.

Čekej na explicitní schválení.

---

# 29. AKTUÁLNÍ STAV V JEDNOM BLOKU

PROJEKT:
WEB Sparta Sosnová

F0:
AUDIT & ARCHITECTURE
✅ APPROVED

TECHNICAL ARCHITECTURE:
v1.1
✅ APPROVED

IMPLEMENTATION PLAN:
v1.0
✅ APPROVED

CURRENT PHASE:
F1 — PROJECT FOUNDATION

F1 STATUS:
🟡 IMPLEMENTED
🔴 QUALITY GATE BLOCKED

CURRENT BLOCKER:
F1-OQ-01

BLOCKER:
TypeScript 7.0.2 je nekompatibilní s
typescript-eslint 8.67.0 používaným přes
eslint-config-next 16.3.2.

APPROVED FIX:
TypeScript 6.0.3

ADDITIONAL F1 FIXES:
- opravit formátování tří souborů,
- nastavit alias @/ pro test runner,
- znovu spustit celý Quality Gate,
- spustit E2E,
- spustit production build.

F2:
⛔ NOT STARTED

NEXT ACTION:
Aplikovat TypeScript 6.0.3 a dokončit F1 Quality Gate.

NEXT PHASE AFTER APPROVAL:
F2 — DATABASE & BACKEND

---

# 30. FINÁLNÍ PRAVIDLO PŘEDÁNÍ

Nová relace Codex musí nejprve ověřit stav repository proti tomuto dokumentu.

Nezačínej okamžitě implementaci.

Nejdříve ověř:

Repository state
+
PROJECT_HANDOVER.md
+
TECHNICAL_ARCHITECTURE.md v1.1
+
IMPLEMENTATION_PLAN.md v1.0

Pokud jsou konzistentní:

pokračuj od F1-OQ-01.

Pokud jsou nekonzistentní:

ZASTAV SE a nahlas rozdíl.

Nehádej.

Nevymýšlej řešení.

Nesjednocuj konfliktní stav automaticky.

---

# 31. OKAMŽITÝ DALŠÍ PŘÍKAZ

Po ověření předání je další autorizovaný implementační příkaz:

SCHVÁLENÍ F1-OQ-01

Připni TypeScript na 6.0.3,
oprav F1 konfiguraci,
spusť kompletní F1 Quality Gate
a zastav se před F2.

Žádná jiná fáze není v současné chvíli autorizována.
