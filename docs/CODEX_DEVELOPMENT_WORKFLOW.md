# SPARTA SOSNOVÁ — CODEX DEVELOPMENT WORKFLOW 1.0

## 1. Účel
Tento dokument definuje provozní workflow pro vývoj webu SPARTA Sosnová
pomocí ChatGPT, Codexu a GitHubu.

Doplňuje schválenou architekturu a implementační plán. Nenahrazuje je.

## 2. Role

### Product Owner — Václav
Rozhoduje o prioritách, klubových požadavcích, obsahu, vizuálním směru
a konečném přijetí výsledku.

### ChatGPT — architekt / projektový manažer / reviewer
Analyzuje požadavky, kontroluje dokumentaci, identifikuje rozpory,
definuje tickety, připravuje zadání pro Codex, kontroluje výsledky
a určuje další krok.

### Codex — implementační agent
Prozkoumává repozitář, podle potřeby plánuje, implementuje zadaný rozsah,
spouští kontroly a vytváří completion report.

### GitHub — zdroj pravdy
Obsahuje schválený stav repozitáře, historii, Pull Requesty a CI.

## 3. Hlavní cyklus

```text
Požadavek
  ↓
Kontrola dokumentace
  ↓
Kontrola architektury a rozsahu
  ↓
Ticket
  ↓
Codex inspect
  ↓
Plán, pokud je úkol komplexní
  ↓
Implementace
  ↓
Testy / build / bezpečnostní kontroly
  ↓
Completion report
  ↓
Kontrola ChatGPT
  ↓
PASS nebo REWORK
  ↓
Aktualizace CURRENT_STATE
  ↓
Git commit / Pull Request
  ↓
STOP POINT podle potřeby
  ↓
Další ticket
```

## 4. Velikost úkolů
Preferuj malé, samostatně ověřitelné úkoly.

Každý ticket má mít:
- cíl
- fázi
- rozsah
- mimo rozsah
- kontext
- požadavky
- acceptance criteria
- požadované kontroly
- formát reportu

## 5. Kdy musí Codex nejprve plánovat
Plán je povinný, pokud úkol:
- mění více architektonických vrstev,
- mění databázi,
- mění autentizaci/autorizaci,
- mění bezpečnost,
- zavádí novou závislost,
- vytváří významný CMS subsystém,
- mění veřejný kontrakt,
- má významné migrační nebo regresní riziko.

## 6. Kdy může implementovat přímo
Přímá implementace je přípustná, pokud:
- rozsah je malý,
- požadavky jsou jednoznačné,
- architektura je již rozhodnutá,
- acceptance criteria jsou jasná,
- není potřeba nové architektonické rozhodnutí.

## 7. Pravidlo nejasnosti
Při rozporu dokumentace, nejasném požadavku nebo neapproved
architektonickém rozhodnutí se Codex zastaví a problém nahlásí.

## 8. Quality Gate
Hotový kód neznamená automaticky hotový ticket.
Musí být splněna acceptance criteria a relevantní kontroly.

## 9. STOP POINTY
Povinné zastavení:
- po významném architektonickém milníku,
- na konci implementační fáze,
- před přechodem F1 → F2,
- před produkčním nasazením.

## 10. Dokumentace
Používej existující dokumenty podle jejich účelu.
Nevytvářej duplicitní zdroje pravdy.

`CURRENT_STATE.md` = skutečný aktuální stav.
`PROJECT_HANDOVER.md` = předání a historický kontext.
`IMPLEMENTATION_PLAN.md` = pořadí fází.
`TECHNICAL_ARCHITECTURE.md` = schválená architektura.

## 11. Git workflow

```text
aktuální main
  ↓
samostatná codex/* větev
  ↓
soustředěná změna
  ↓
kontroly
  ↓
commit a push pracovní větve
  ↓
Pull Request
  ↓
CI / verify = PASS
  ↓
review
  ↓
STOP POINT
  ↓
explicitní schválení vlastníka
  ↓
squash merge vlastníkem
  ↓
post-merge CI / verify na main
  ↓
closeout / DONE
```

`main` je pro Codex procesně read-only. Codex na něm přímo neimplementuje,
necommituje ani do něj nepushuje. Každá změna musí vzniknout v samostatné
`codex/*` větvi založené z aktuálního `main` a vstoupit do `main` pouze přes
Pull Request.

Před merge musí být `CI / verify` ve stavu **PASS**. Úspěšné CI však samo o sobě
merge neopravňuje; po review následuje STOP POINT a merge vyžaduje explicitní
schválení vlastníka. Squash merge provádí vlastník. Ticket lze uzavřít jako
`DONE` až po úspěšném post-merge `CI / verify` na `main`. Force push do `main` je
zakázán a historie `main` se nepřepisuje.

## 12. Hlavní implementační fáze
Schválená posloupnost je:

F1 — Základ projektu
F2 — Databáze a backend
F3 — Design systém a UI základ
F4 — Veřejný web
F5 — Admin CMS
F6 — Reálný obsah a vztahy
F7 — Zpevnění kvality
F8 — Akceptace / regrese
F9 — Produkce

Povývojové úpravy řeš jako další tickety, nikoli jako konkurenční
druhou fázi projektu.

## 13. Aktuální priorita
Priorita není F2.

Priorita je:
1. workflow baseline,
2. GitHub baseline,
3. F1 Quality Gate,
4. F2 až po přijetí F1.
