# SPARTA SOSNOVÁ — AKTUÁLNÍ STAV

**Účel dokumentu:** živý popis skutečného stavu implementace.
**Stav:** AKTIVNÍ
**Poslední kontrola:** 30. 8. 2026

## 1. Aktuální fáze

**F1 — Základ projektu**

F0 — Audit a architektura je podle současného předání projektu
a schválené architektury dokončena.

Základ F1 je lokálně implementován. F1 Quality Gate zatím není uzavřen.

## 2. Stav repozitáře

Lokální repozitář:
- Git repozitář existuje.
- Aktuální lokální větev: `master`.
- GitHub remote zatím není nastaven.
- Běžná Git historie zatím nemá vytvořený commit.
- Projektové soubory jsou lokálně zatím nesledované.

Před vytvořením GitHub baseline je nutné stav lokálního repozitáře
zkontrolovat a vědomě sjednotit s cílovým GitHub repozitářem.

## 3. Implementovaný základ

Lokálně je potvrzeno:
- základ aplikace Next.js
- React
- TypeScript ve strict režimu
- ESLint
- Prettier
- Vitest
- Playwright
- validace prostředí pomocí Zod
- bezpečnostní hlavičky
- skript pro audit závislostí
- skript pro kontrolu secrets
- konfigurace GitHub Actions CI
- foundation route a testy

## 4. Současný rozsah aplikace

Implementovaná veřejná route je neutrální technická route:
`/foundation`

Nejde o veřejnou homepage klubu.

Zatím nejsou implementovány:
- databáze Supabase
- autentizace
- autorizace/RBAC
- RLS
- Storage a backend médií
- fotbalový datový model
- správa zápasů
- týmy a hráči
- novinky
- galerie
- partneři
- veřejný klubový web
- administrace/CMS

## 5. F1 Quality Gate

Podle předání projektu je třeba dokončit zejména:
- opravy/verifikaci formátování
- kompatibilitu TypeScript/ESLint
- ověření aliasů testů
- E2E smoke test
- produkční build
- bezpečnostní kontroly

### Známý problém
docs/DEPENDENCY_DECISIONS.md eviduje F1-OQ-01:
TypeScript `7.0.2` je mimo deklarovaný peer rozsah současného ESLint
toolingu. Dokumentace uvádí schválené řešení, které musí být provedeno
řízeným ticketem.

## 6. Dokumentace

Projekt obsahuje hlavní specifikace, architekturu, design, CMS
a implementační plán.

Tento workflow přidává:
- `AGENTS.md`
- `CURRENT_STATE.md`
- `docs/CODEX_DEVELOPMENT_WORKFLOW.md`
- `docs/TICKETS.md`
- `docs/CODEX_TASK_TEMPLATE.md`
- `docs/CODEX_COMPLETION_REPORT.md`
- `docs/QA_CHECKLIST.md`

`PROJECT_HANDOVER.md` zůstává předávacím/historickým dokumentem a není
nahrazen dokumentem CURRENT_STATE.md.

## 7. Zjištěný rozpor v dokumentaci

`IMPLEMENTATION_PLAN.md` obsahuje hlavičku uvádějící, že plán
„čeká na společné schválení“, zatímco `PROJECT_HANDOVER.md` a
architektura s ním pracují jako se schváleným plánem.

Tento rozpor nesmí Codex vyřešit potichu.

Před úkolem, který závisí na statusu schválení implementačního plánu,
musí být rozpor explicitně vyřešen.

## 8. Další řízený cíl

1. Zavést a schválit Codex workflow.
2. Vytvořit ověřený GitHub baseline.
3. Dokončit F1 Quality Gate.
4. Teprve po přijetí F1 začít F2 — Databáze a backend.

## 9. Pravidlo

F2 nesmí začít před úspěšným dokončením F1 Quality Gate
a výslovným přijetím milníku F1.
