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
| T014 | Krok 4 | Datová a aplikační vrstva | DONE |
| T015 | F3-A | Brand asset baseline a autoritativní design tokeny | DONE |
| T016 | F3-B | Veřejný MVP design foundation a public shell | DONE |
| T017 | F4-A | Veřejná MVP homepage — launch-critical řez | DONE |
| T018 | F4-B | Post-merge hardening veřejné homepage | REVIEW |

## F2 acceptance evidence

- PR #4 obsahuje šest databázových migrací a kompletní F2 implementaci.
- Cílový Supabase projekt je připojený a migrace jsou nasazené.
- Všech 31 aplikačních tabulek má aktivní RLS.
- Security Advisor nemá žádný aktivní nález.
- CI běh `33411382785` ověřil 8 aplikačních testů, 89 pgTAP testů, build, lint, TypeScript, dependency audit, secret scan a E2E smoke test.
- Produkční data byla schválena vlastníkem projektu a neobsahují žádný tajný klíč.

## Závislosti

- T014 bylo dokončeno a sloučeno přes Pull Request #5 v merge commitu `2ae12fc`.
- T015 bylo dokončeno a sloučeno přes Pull Request #6 v merge commitu `b9be7fd`.
- T016 vyžadovalo dokončené T015; rozsah i public-only F3 gate vlastník schválil
  5. 9. 2026.
- T016 dokončilo schválený public-only F3 gate, ale neuzavírá plný F3; admin shell
  a formulářové primitives zůstávají odložené.
- T017 rozsah i zahájení implementace vlastník schválil 5. 9. 2026; ticket používá
  public-only F3 gate a existující F2/T014 veřejné kontrakty bez změny
  databázového schématu.
- T018 rozsah i zahájení implementace vlastník schválil 6. 9. 2026; tři známé
  post-merge review follow-upy T017 jsou implementované v otevřeném Pull Requestu
  #12. Po následném P1 review vlastník schválil veřejný `club-public`, aditivní
  migraci a cílené testy. Commit `0853c55` prošel PR CI `34053843251`; migrace je
  vzdáleně nasazena jako `20260906194204` a ověřena bez bezpečnostních nálezů.
  Ticket čeká na finální CI dokumentačního HEAD a nové schválení merge.
- Administrace/CMS, upload médií, kontaktní formulář a analytika jsou rozhodnutím
  vlastníka odloženy po zrychleném veřejném MVP launchi.

## T015 acceptance evidence

- všech 22 schválených assetů, brand kontrakt, Inter a základní tokeny jsou v `main`;
- Pull Request #6 byl sloučen merge commitem `b9be7fd`;
- finální PR CI `33926790251` je **PASS**;
- post-merge CI `33927300999` je **PASS**;
- T015 nezasáhlo do databáze, T014 aplikační vrstvy ani odložených funkcí.

Detailní rozsah a acceptance criteria T014 jsou v
`docs/T014_DATA_APPLICATION_LAYER.md`.

Detailní rozsah a acceptance criteria T015 jsou v
`docs/T015_BRAND_ASSET_BASELINE.md`.

Detailní rozsah a completion evidence T016 jsou v
`docs/T016_MVP_PUBLIC_DESIGN_FOUNDATION.md`.

Detailní rozsah a completion evidence T017 jsou v
`docs/T017_MVP_HOMEPAGE.md`.

Rozsah a lokální acceptance evidence T018 jsou v
`docs/T018_MVP_HOMEPAGE_HARDENING.md`.

## T016 acceptance evidence

- veřejné tokeny, primitives, public shell a interní noindex showcase jsou v
  `main`;
- lokální formátování, lint, typecheck, 31 testů, build, 8 E2E testů, dependency
  audit a staged secret scan prošly;
- Pull Request #8 byl sloučen merge commitem `5dc3faf`;
- finální PR CI `33930806806` je **PASS**;
- post-merge CI `33931236568` je **PASS**;
- viewporty 320, 390, 768 a 1440 px, keyboard, reduced motion, kontrast a
  screenshot review prošly;
- homepage, F4 obsahové routy, databáze a odložené funkce nebyly změněny;
- schválený public-only F3 gate je uzavřený; plný F3 zůstává `IN PROGRESS`.

## T017 acceptance evidence

- veřejná homepage, public shell navigace, pravdivé obsahové stavy, partnerský
  adapter a route-specific SEO jsou v `main`;
- server-only orchestrace používá anonymní public Supabase klient, paralelní
  omezené dotazy, 300s cache a nemění auditní klient, databázi, RLS ani seed;
- lokálně prošly cílený formát a celorepozitářový formát s Windows EOL postupem,
  lint, typecheck, 46 testů, build, 16 browserových E2E scénářů, dependency audit,
  staged secret scan, public bundle scan a screenshot review čtyř viewportů;
- build s anonymním public kontraktem potvrdil `/` jako statickou route s
  revalidací 5 minut; pozdější review zjistilo, že původní runtime-only fallback
  pro chybějící build-time `NEXT_PUBLIC_*` nebyl platný a opravu převzalo T018;
- lokální skutečný Supabase/RLS běh není kvůli chybějícímu Docker/Podman runtime
  ověřený;
- Pull Request #10 byl sloučen merge commitem
  `9e593064dfc254cd900e5ae049a21a4fe3a44c86`;
- finální PR head `583f485` ověřilo CI `33934821941`: **PASS**, včetně čistého
  Supabase, anonymních public dotazů, buildu, pgTAP/RLS a E2E;
- post-merge CI `33935192984`: **PASS** pro přesný merge commit;
- T017 je `DONE`; merge, finální PR CI a post-merge CI jsou doložené.
- Post-merge review kontrola eviduje nepoužitý cover článku, souběžný preload
  header loga a hero obrázku a neplatný předpoklad runtime obnovy build-time
  `NEXT_PUBLIC_*` hodnot; všechny tři follow-upy přebírá T018 před dalším
  rozšiřováním F4.
