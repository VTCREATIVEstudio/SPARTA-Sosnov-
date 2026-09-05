# SPARTA SOSNOVÁ — AKTUÁLNÍ STAV

**Účel dokumentu:** živý popis skutečného stavu implementace.  
**Stav:** T016 DONE — T017 REVIEW, PR #10 OPEN
**Poslední kontrola:** 5. 9. 2026

## 1. Aktuální fáze

- F0: **COMPLETE**
- F1: **COMPLETE**
- F2: **COMPLETE** — databáze, migrace, RLS, seed, vzdálený audit a Quality Gate dokončeny.
- Krok 4 / T014: **DONE** — sloučeno přes Pull Request #5 v commitu `2ae12fc`;
  PR CI `33900383427` a post-merge CI `33902754326` jsou PASS.
- F3: **IN PROGRESS** — T015 brand baseline a T016 public-only část jsou dokončené.
  Schválený public-only F3 gate je **COMPLETE** a odemyká zrychlený F4 veřejný
  MVP; plný F3 zůstává otevřený kvůli odloženému admin shellu a formulářovým
  primitives.
- Administrace/CMS, upload médií, kontaktní formulář, analytika a pokročilé funkce
  jsou odloženy po zrychleném veřejném MVP launchi.
- F4: **IN PROGRESS** — T017 homepage je implementovaná v otevřeném Pull Requestu
  #10; implementační CI je PASS a merge čeká na samostatné schválení vlastníka.

## 2. Source of truth

- Autoritativní větev: `main`
- F2 bylo dodáno přes Pull Request #4 z větve `codex/f2-database-backend`.
- T014 bylo dodáno přes Pull Request #5 a je součástí `main` od commitu `2ae12fc`.
- T015 bylo dodáno přes Pull Request #6 a je součástí `main` od merge commitu
  `b9be7fd`.
- T016 bylo dodáno přes Pull Request #8 a je součástí `main` od merge commitu
  `5dc3faf`.
- T017 zatím není součástí `main`; probíhá review větve
  `codex/t017-mvp-homepage` založené z commitu `101034e`. Pull Request #10 je
  otevřený a jeho implementační commit je `226a3c5`.
- Sites zůstává pouze referenčním vizuálním prototypem.
- Produkční implementace se vyvíjí výhradně v tomto GitHub repozitáři.

## 3. Implementovaný F2 základ

- Supabase projekt `Web_SPARTA_Sosnova` v regionu `eu-west-1`
- PostgreSQL 17
- Supabase Auth jako jediný zdroj identity
- profily, klubové role, capabilities a přiřazení rolí
- týmy, hráči, realizační tým a soupisky po sezonách
- soutěže, ročníky, soupeři, sportoviště a zápasy
- výsledky jako autoritativní součást zápasů
- ručně ověřovaná soutěžní tabulka
- články, klubové stránky, galerie, média, události a partneři
- globální nastavení, přesměrování a append-only audit log
- Supabase Storage buckety a policies
- explicitní Data API granty
- Row Level Security na všech 31 aplikačních tabulkách
- typované browser, server a admin Supabase klienty
- TypeScript typy generované z nasazeného schématu
- základní data-access vrstva zápasů

## 4. Implementovaný T014 základ

- společné Zod kontrakty pro slug, UUID, datum, stránkování a řazení
- jednotné bezpečné aplikační chyby bez úniku databázového detailu
- server-only veřejné repository/service funkce pro sportovní, obsahová a
  globální data
- explicitní výběr veřejných polí a camelCase DTO
- omezené a deterministicky řazené stránkování
- `MatchPresentation` jako jediný prezentační kontrakt zápasu
- append-only auditní služba s aktérem odvozeným z ověřených claims a s
  validovanými ne-citlivými metadaty
- unit a integrační testy včetně volitelného read-only ověření nasazeného
  Supabase projektu
- runtime kontrakt Node.js `>=22.0.0` podle instalované verze Supabase klienta

## 5. Potvrzená klubová data

- sezona 2026/27 a A-tým
- soutěž MACRON 8. liga — Českolipská
- 36 publikovaných hráčských záznamů
- Michal Podroužek jako jediný aktivní kapitán
- Jakub Poláček s číslem 13
- Pavel Bílý s číslem 47
- prezident Otomar Němeček
- hlavní trenér Daniel Kýček
- Avej VENDING s.r.o., Obec Sosnová a VT CREATIVE studio
- klubová adresa a potvrzený kontaktní e-mail

Zápasy a tabulka nebyly naplněny neověřenými časy nebo odhadovanými daty.

## 6. F2 Quality Gate

Pull-request CI běh `33411382785`:

- formátování: **PASS**
- ESLint: **PASS**
- TypeScript: **PASS**
- unit/component testy: **8/8 PASS**
- production build: **PASS**
- dependency audit: **0 zranitelností**
- secret scan: **PASS**
- čistý Supabase start a všechny migrace: **PASS**
- database lint: **PASS — bez schema errors**
- Database Advisors: **PASS — bez nálezů**
- pgTAP databáze, granty, constraints, seed a RLS: **89/89 PASS**
- Playwright E2E smoke: **PASS**

Vzdálený Supabase audit:

- Security Advisor: **0 nálezů**
- žádná aplikační tabulka bez RLS
- anonymní role nemá zápisová oprávnění
- anonymní role nemá přístup k profilům ani audit logu
- privilegované helpery nejsou veřejně spustitelné
- žádné duplicitní aktivní číslo dresu
- žádný veřejný Storage bucket

## 7. T014 Quality Gate

- cílený Prettier T014: **PASS**
- celý repozitář s `--end-of-line auto`: **PASS**
- standardní `npm run format:check`: **NEPROŠLO lokálně** — devět dříve
  existujících CRLF souborů ve Windows checkoutu; nejde o obsahovou chybu T014
- ESLint: **PASS**
- TypeScript: **PASS**
- Vitest: **23/23 PASS**, tři volitelné vzdálené testy se bez env přeskočí
- read-only Supabase integrační test s veřejným klíčem: **3/3 PASS**
- production build: **PASS**
- dependency audit: **0 zranitelností**
- secret scan: **PASS**
- Playwright smoke: **1/1 PASS**
- změny schématu, RLS, Storage nebo vzdálených dat: **žádné**

## 8. Známé neblokující položky

- Performance Advisor hlásí nepoužité indexy. U čerstvé databáze bez produkčního provozu jde o očekávanou informaci; indexy se budou vyhodnocovat až podle reálných query statistik.
- Přesné termíny a časy zápasů musí být před vložením ručně ověřeny proti oficiálnímu zdroji FAČR.
- První administrátorský účet vznikne až ve fázi administrace.
- GitHub `main` nadále nemá vynucenou branch protection; jde o governance úkol, ne F2 technický blocker.
- Cílová databáze zatím neobsahuje publikované články ani galerie. Jejich
  neprázdný detail proto nelze read-only ověřit bez vložení umělých dat; seznamové
  kontrakty a nasazené FK byly ověřeny.
- Lokální Docker runtime není dostupný. T014 nemění databázi, proto se opírá o
  poslední F2 databázový CI důkaz a read-only vzdálené dotazy.

## 9. Implementovaný T015 základ

- 22 auditovaných brand assetů je přeneseno přímo pod `public/` bez
  `public/Public/` nesting.
- Oficiální loga jsou oddělená od marketingových vizuálů a partnerských log.
- Repository kopie VT CREATIVE používá schválený název a doplněný `viewBox`.
- Inter 400/500/600/700 je zapojený přes `next/font` bez nové závislosti.
- Globální CSS definuje autoritativní Black `#080808`, Gold `#D4AF37` a White
  `#FFFFFF` tokeny.
- Brand confirmation, asset manifest s hashi a evidence práv jsou v `docs/brand/`.
- `Design_System.md` a `BRAND_GUIDELINES.md` respektují novější finální brand
  rozhodnutí.
- Homepage, nové public routy, UI primitives, admin/CMS, databáze a T014 aplikační
  vrstva nebyly v T015 změněny.

## 10. T015 Quality Gate a merge evidence

- asset/SVG audit a manifest: **PASS** — 22/22 assetů;
- SOURCE/repository porovnání: **PASS** — 21 shodných souborů a pouze schválená
  transformace VT;
- cílený Prettier a celý repozitář s `--end-of-line auto`: **PASS**;
- lint, typecheck, unit/integration testy, build a E2E: **PASS**;
- dependency audit a staged secret scan: **PASS**;
- vizuální kontrakt na desktopu a mobilu včetně overflow a základního kontrastu:
  **PASS**.
- Pull Request #6: **MERGED**;
- merge commit: `b9be7fd`;
- finální PR CI `33926790251`: **PASS**;
- post-merge CI `33927300999`: **PASS**.

Výchozí `npm run format:check` lokálně označil 30 nezměněných souborů kvůli Windows
koncům řádků. Kontrola s `--end-of-line auto` i výchozí cílená kontrola změněných
aplikačních souborů prošly; nesouvisející soubory nebyly přeformátovány.

## 11. Implementovaný T016 základ

- rozšířené veřejné CSS tokeny pro barvy, typografii, spacing, shape, elevation,
  motion, focus, touch targety a layout;
- malé public UI primitives pro akce, zprávy, loading/empty/error stavy,
  responzivní tabulku, stránkování a layout;
- public shell se skip linkem, oficiálním logem, responzivní navigací, řízením
  focusu, footerem a breadcrumbs contractem;
- interní noindex `/foundation` route pro ověření komponent bez zahájení homepage
  nebo F4 obsahových rout;
- kontrastní matice a opakovatelný public UI checklist v `docs/design-system/`;
- component a E2E testy klíčových přístupnostních a responzivních kontraktů.

## 12. T016 Quality Gate a merge evidence

- cílený Prettier: **PASS**;
- celý repozitář s `--end-of-line auto`: **PASS**;
- ESLint: **PASS**;
- TypeScript: **PASS**;
- Vitest: **31 PASS**, 3 volitelné vzdálené testy **SKIPPED**;
- production build: **PASS**;
- Playwright E2E: **8 PASS**;
- production dependency audit: **0 zranitelností**;
- staged secret scan: **PASS**;
- viewporty 320, 390, 768 a 1440 px: **PASS**, bez page-level overflow;
- keyboard, reduced-motion, kontrast a desktop/mobile screenshot review: **PASS**;
- nové závislosti, databázové změny, F4 routy nebo odložené funkce: **žádné**.

- Pull Request #8: **MERGED**;
- finální PR head: `d8286b4`;
- merge commit: `5dc3faf`;
- finální PR CI `33930806806`: **PASS**;
- post-merge CI `33931236568`: **PASS**, včetně databázových, RLS a E2E regresních
  kontrol.

GitHub Actions emitoval neblokující upozornění, že některé použité actions cílené
na Node.js 20 byly vynuceně spuštěny na Node.js 24. Výsledek CI tím nebyl ovlivněn;
aktualizace actions je samostatný provozní follow-up, nikoli součást T016 ani T017.

## 13. Implementovaný T017 základ

- indexovatelná server-rendered homepage `/` nad public shellem a schváleným
  hero vizuálem;
- nejbližší zápas, poslední výsledek, články, události, partneři a klubová
  identifikace s bezpečnými empty/error stavy;
- anonymní server-only Supabase klient s publishable key a 300s Next.js data
  cache bez zásahu do cookie/session nebo auditní cesty;
- route-specific metadata, canonical, Open Graph, favicony, robots, sitemap a
  omezený `SportsOrganization` JSON-LD;
- `/foundation` dál `noindex, nofollow`, bez odkazu v produkční navigaci a bez
  záznamu v sitemapě;
- žádné nové závislosti, databázové změny, CMS, formulář, analytika ani nové
  veřejné detailní routy.

## 14. T017 lokální review evidence

- ESLint a TypeScript: **PASS**;
- cílený formát a celý repozitář s `--end-of-line auto`: **PASS**; výchozí
  format check lokálně označuje 33 dříve existujících CRLF souborů;
- Vitest: **46 PASS**, 3 volitelné vzdálené testy **SKIPPED**;
- production build: **PASS**; s anonymním public kontraktem je `/` statická route
  s revalidací 5 minut, bez Supabase env se bezpečně renderuje za běhu;
- Playwright s lokálním read-only public kontraktem: **16/16 PASS**;
- dependency audit: **0 zranitelností**;
- staged secret scan: **PASS**;
- public bundle secret/admin scan: **PASS**;
- viewporty 320, 390, 768 a 1440 px, screenshot review, keyboard/focus,
  reduced-motion, SEO HTML a page-level overflow: **PASS**;
- skutečný lokální Supabase/RLS běh: **NOT VERIFIED — environment limitation**;
  Docker ani Podman nejsou dostupné.

## 15. T017 Pull Request evidence

- Pull Request #10: **OPEN**, mergeable, není draft;
- implementační commit `226a3c5`;
- PR CI `33934506179`: **PASS**, včetně čistého Supabase startu, anonymních public
  dotazů, production buildu, database lint/Advisors, pgTAP/RLS a Playwright;
- finální PR head po dokumentačním handoff commitu musí znovu projít CI.

T017 zůstává `REVIEW`. Stav `DONE` vyžaduje schválený merge, zelený finální PR CI
a zelený post-merge CI.

## 16. Další řízený postup

1. Ověřit CI finálního PR headu po dokumentačním handoff commitu.
2. Zastavit před merge T017 a vyžádat si samostatné schválení vlastníka.
3. Po schváleném merge a post-merge CI samostatně dokumentačně uzavřít T017.
4. Teprve poté navrhnout další launch-critical public ticket; plný F3,
   CMS, administrace, upload médií, kontaktní formulář a analytiku ponechat mimo
   zrychlený launch scope.
