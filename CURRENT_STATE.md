# SPARTA SOSNOVÁ — AKTUÁLNÍ STAV

**Účel dokumentu:** živý popis skutečného stavu implementace.  
**Stav:** F2 COMPLETE — databáze a backend  
**Poslední kontrola:** 31. 8. 2026

## 1. Aktuální fáze

- F0: **COMPLETE**
- F1: **COMPLETE**
- F2: **COMPLETE** — databáze, migrace, RLS, seed, vzdálený audit a Quality Gate dokončeny.
- Následující řízený cíl: krok 4 — datová a aplikační vrstva.
- Administrace/CMS zůstává mimo rozsah do dokončení kroků 4–8.

## 2. Source of truth

- Autoritativní větev: `main`
- F2 bylo dodáno přes Pull Request #4 z větve `codex/f2-database-backend`.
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

## 4. Potvrzená klubová data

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

## 5. F2 Quality Gate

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

## 6. Známé neblokující položky

- Performance Advisor hlásí nepoužité indexy. U čerstvé databáze bez produkčního provozu jde o očekávanou informaci; indexy se budou vyhodnocovat až podle reálných query statistik.
- Přesné termíny a časy zápasů musí být před vložením ručně ověřeny proti oficiálnímu zdroji FAČR.
- První administrátorský účet vznikne až ve fázi administrace.
- GitHub `main` nadále nemá vynucenou branch protection; jde o governance úkol, ne F2 technický blocker.

## 7. Další řízený cíl

Krok 4 — datová a aplikační vrstva:

1. Zod schémata domén,
2. repository/service funkce,
3. jednotné chyby a bezpečné DTO,
4. stránkování, filtrování a řazení,
5. serverová služba auditních záznamů,
6. integrační testy datové vrstvy.

Administrace nesmí začít před dokončením kroků 4–8 schváleného plánu.
