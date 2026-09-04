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

Každý ticket musí mít unikátní ID, fázi, název, cíl, rozsah, acceptance criteria, požadované kontroly a stav.

## Registr

| ID | Fáze | Název | Stav |
|---|---|---|---|
| T001 | Workflow | Zavedení Codex Workflow 1.0 | DONE |
| T002 | Git | Ověřený GitHub baseline | DONE |
| T003 | F1 | Vyřešit F1-OQ-01 kompatibilitu TypeScriptu | DONE |
| T004 | F1 | Vyřešit problémy formátování F1 | DONE |
| T005 | F1 | Ověřit konfiguraci aliasů testů | DONE |
| T006 | F1 | Spustit a ověřit E2E smoke test | DONE |
| T007 | F1 | Ověřit produkční build | DONE |
| T008 | F1 | Dokončit F1 Quality Gate | DONE |
| T009 | F2 | Základ Supabase, schéma, migrace, seed a RLS | DONE |
| T010 | F1 | Opravit bezpečnostní nálezy code review | DONE |
| T011 | F2 | Připojit a auditovat cílový Supabase projekt | DONE |
| T012 | F2 | Doplnit potvrzená data SPARTY Sosnová | DONE |
| T013 | F2 | Dokončit F2 Quality Gate a merge | DONE |
| T014 | Krok 4 | Datová a aplikační vrstva | REVIEW |

## F2 acceptance evidence

- PR #4 obsahuje šest databázových migrací a kompletní F2 implementaci.
- Cílový Supabase projekt je připojený a migrace jsou nasazené.
- Všech 31 aplikačních tabulek má aktivní RLS.
- Security Advisor nemá žádný aktivní nález.
- CI běh `33411382785` ověřil 8 aplikačních testů, 89 pgTAP testů, build, lint, TypeScript, dependency audit, secret scan a E2E smoke test.
- Produkční data byla schválena vlastníkem projektu a neobsahují žádný tajný klíč.

## Závislosti

- T014 může začít až po uzavření T013.
- Administrace/CMS zůstává blokovaná do dokončení kroků 4–8 schváleného plánu.

Detailní rozsah a acceptance criteria T014 jsou v
`docs/T014_DATA_APPLICATION_LAYER.md`.
