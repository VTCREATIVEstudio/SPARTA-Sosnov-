# SPARTA SOSNOVÁ — REGISTR TICKETŮ

## Stavy
- BACKLOG
- READY
- PLANNING
- IN PROGRESS
- TESTING
- REVIEW
- DONE
- BLOCKED

## Pravidla
Každý ticket musí mít:
- unikátní ID
- fázi
- název
- cíl
- rozsah
- acceptance criteria
- požadované kontroly
- stav

## Počáteční backlog

| ID | Fáze | Název | Stav |
|---|---|---|---|
| T001 | Workflow | Zavedení Codex Workflow 1.0 | DONE |
| T002 | Git | Ověřený GitHub baseline | REVIEW |
| T003 | F1 | Vyřešit F1-OQ-01 kompatibilitu TypeScriptu | DONE |
| T004 | F1 | Vyřešit problémy formátování F1 | DONE |
| T005 | F1 | Ověřit konfiguraci aliasů testů | DONE |
| T006 | F1 | Spustit a ověřit E2E smoke test | DONE |
| T007 | F1 | Ověřit produkční build | DONE |
| T008 | F1 | Dokončit F1 Quality Gate | REVIEW |
| T009 | F2 | Základ Supabase | BACKLOG |
| T010 | F1 | Opravit bezpečnostní nálezy code review | DONE |

## Závislosti
T002 baseline je publikovaný v PR #2, ale parent ticket není DONE před review a merge rozhodnutím.

T003–T007 jsou práce F1 Quality Gate.

T007 byl ověřen v úspěšném GitHub CI běhu v rámci F1 Quality Gate.

T008 má splněné technické acceptance criteria a čeká na final review a merge rozhodnutí pro PR #2.

T010 odstranil bezpečnostní nálezy review: logovací události se serializují jen jako
bezpečné identifikátory a secret scan zahrnuje všechny Git-trackované textové soubory,
včetně šifrovaných PEM klíčů.

T009 nesmí začít před dokončením T008 a výslovným přijetím F1.
