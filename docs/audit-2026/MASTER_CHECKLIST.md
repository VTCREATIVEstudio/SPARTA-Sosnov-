# SPARTA Sosnová — Master checklist 2026

> **Scope override 10. 11. 2026:** vlastník schválil [MVP B — postupné veřejné vydání](../T029_SCOPE_REVIEW_VARIANT_B.md). Původní checklist níže je historický audit úplného sportovního MVP. Jeho tvrzení „26 zápasů a oficiální tabulka blokují celý launch“ již **neplatí** pro nesouvisející schválené veřejné sekce B. Pro zveřejněné zápasy platí individuální ověření a bezpečný importní kontrakt; spornou tabulku nezobrazovat. DB security, přiměřený recovery gate, doména/alias, QA a owner GO zůstávají BLOCKED. Podrobné nové GO/NO-GO je v [release readiness](RELEASE_READINESS.md).

**Baseline:** `main` `ad11772e84afbdc6dd31c9445feb669757e0c313`; GitHub checked 8. 11. 2026.
**State labels:** PASS, PARTIAL, BLOCKED, NOT VERIFIED. P0 is a release stop, P1 public MVP, P2 follow-up, P3 deferrable. Supabase/Vercel observations are from 2. 11. 2026 unless stated.

## A. Project, Git and ticket map

| Requirement | Evidence / acceptance | State / priority |
| --- | --- | --- |
| F0 and T001–T002 workflow/Git baseline | `AGENTS.md`, architecture/plan, PR history | PASS / P3 |
| T003–T008 F1 foundation/gates | `docs/TICKETS.md` and historical CI records | PASS / P3 |
| T009–T013 F2/Supabase/RLS | migration, seed, RLS and ticket/CI evidence | PASS for implementation / P3 |
| T014 data/application layer | `docs/T014_DATA_APPLICATION_LAYER.md` and CI/merge records | PASS / P3 |
| T015–T016 brand/design foundation | per-ticket docs and `docs/brand/*` | PASS for approved baseline / P3 |
| T017–T018 homepage | per-ticket docs and CI; visual review with accepted content outstanding | PARTIAL / P1 |
| T019 GitHub/CI hardening | `docs/T019_GITHUB_CI_HARDENING.md`; effective branch protection uncertain | PARTIAL / P1 |
| T020–T024 club/contact/teams/players/matches | per-ticket docs and merged implementation; live content not proven | PARTIAL / P1 |
| T025 standings/statistics | `standing_entries` is authority; 0 entries in snapshot | BLOCKED / P1 |
| T026–T028 news/gallery/partners | merged routes; 0 news/gallery and 3 partner records in snapshot | PARTIAL / P1 |
| T029 Final Quality Gate | `docs/F4_FINAL_QUALITY_GATE.md` and environment evidence | BLOCKED / P0 |
| T030 planner | Offline planner only; no apply and no standings import | PASS within scope / P1 |
| T031-01 contracts | `docs/T031_01_EXPORT_CONTRACTS.md`; tests/CI | PASS within scope / P1 |
| T031-02 exporter | `docs/T031_02_READ_ONLY_EXPORTER.md`; synthetic tests, no live export | PASS implementation; PARTIAL objective / P1 |
| T031-RB-01 backup | `docs/T031_REMOTE_BACKUP_RUNBOOK.md`; no full remote backup evidence | BLOCKED / P1 |
| T031-RV-01 restore | `docs/T031_LOCAL_RESTORE_SANDBOX.md`; catalog gaps remain | BLOCKED / P1 |
| T031-03 to T031-10 | import plan only; registry/acceptance incomplete | NOT VERIFIED / P1 |
| T032 security dependencies | dated audit/merge CI; later dev advisory noted | PASS for historic scope / P2 |
| T033 public-key guard and detail navigation | merged PR #56/#57; missing from old registry | PASS / P2 |
| T034 homepage hero | draft PR #59; separate visual acceptance required | PARTIAL / P2 |
| Issue #58 domain sync | Issue remains open | BLOCKED / P1 |
| Complete issue/branch inventory | only current main, open PRs, #58 and latest CI refreshed | NOT VERIFIED / P2 |

## B. Technical checklist

| Requirement | Evidence / acceptance | State / priority |
| --- | --- | --- |
| Main and CI SHA alignment | main and CI run `40125401186` match `ad11772…`; deployment not freshly linked | PARTIAL / P1 |
| Frontend routes/error handling | source tree, ticket docs, CI | PASS code gate; PARTIAL live flow / P1 |
| Schema/RLS/anon column grants | 2 Nov read-only audit: 12 migrations, 31 RLS tables, 12 internal columns blocked | PARTIAL / P1 |
| Excess grants/TRUNCATE/default ACL | restore had anon DML/TRUNCATE on 31 public tables; hosted source had excess authenticated TRUNCATE and broad default ACL | BLOCKED / P1 |
| `get_public_matches` SECURITY DEFINER | Advisor finding; verify exact function/owner/search_path/ACL and denied paths | PARTIAL / P1 |
| Auth and leaked-password protection | snapshot reported disabled protection; full restore unknown | BLOCKED / P1 |
| Migrations and automation | source history 12; restored migration catalog differed; current automation not refreshed | PARTIAL / P1 |
| Full DB/Auth/Storage recovery | runbook plus incomplete isolated catalog comparison | BLOCKED / P1 |
| Local config and secrets | env contract/secret scan exist; provider/local presence-only audit needed | PARTIAL / P1 |
| GitHub Actions | run `40125401186` success on exact current main | PASS for run / P1 |
| Branch protection | prior API read could not confirm effective rules | NOT VERIFIED / P1 |
| Vercel deployment/Preview | 2 Nov: READY deployment; protected access; Preview fallback | BLOCKED / P1 |
| Club domain/DNS/TLS/alias | Issue #58 open; auto assignment off in dated snapshot | BLOCKED / P1 |
| Public anonymous access | anonymous HTTP returned 302 in dated snapshot | BLOCKED / P1 |
| SEO/robots/sitemap | code and historical Preview tests; production URL/content stale | PARTIAL / P1 |
| Responsive/a11y | historical fallback checks at 320/390/768/1440; real candidate review missing | PARTIAL / P1 |
| Performance/monitoring/alerting | no accepted production measure or responder drill | NOT VERIFIED / P1 |
| Dependencies | T032 historic pass; moderate dev-only minimatch advisory | PARTIAL / P2 |

## E. Requirement-to-evidence traceability

| Requirement | Implementation evidence | Test/verification evidence | Approval evidence | State |
| --- | --- | --- | --- | --- |
| Logo and black/gold identity | T015/T016 and `docs/brand/ASSET_MANIFEST.md`, `BRAND_CONFIRMATION.md` | Merged ticket CI; rendered candidate not freshly reviewed | Asset/token approval recorded; release visual approval pending | PARTIAL |
| Homepage | T017/T018 in `main` | CI `40125401186`; historical responsive fallback checks | Candidate with approved content not accepted | PARTIAL |
| Rosters/profiles | T021/T023 in `main`; 1 team/36 players in 2 Nov snapshot | Ticket CI; live data completeness not rechecked | Current roster/consent acceptance not evidenced | PARTIAL |
| Matches/results/archive | T024 in `main`; snapshot had no match rows | Ticket CI; no real dataset E2E evidence | Club source/batch acceptance absent | BLOCKED |
| Competition and official table | T025 reads `standing_entries` as authority | CI covers code contract; no table rows in snapshot | Official table source and exact batch approval absent | BLOCKED |
| Partner presentation | T028 in `main`; 3 partner rows in snapshot | Ticket CI; current links/logos not checked | Exact names/assets/permission need owner check | PARTIAL |
| News/gallery | T026/T027 in `main`; snapshot had no content/files | Ticket CI and historical route tests | Owner may select content or accept actual empty state; exact acceptance pending | PARTIAL |
| Contact | T020 in `main` | Ticket CI; current details not rechecked | Club confirmation of displayed details needed | PARTIAL |
| Database permissions/RPC | RLS/migrations and `get_public_matches` implementation in repo | Main pgTAP CI; isolated negative privilege tests still required | Security owner acceptance absent | PARTIAL |
| Backup/recovery | T031 runbook/exporter and incomplete restore sandbox | Historical comparison found material parity gaps | Complete recovery acceptance absent | BLOCKED |
| Hosting/domain | T029 environment and #58 runbook/issues | Historical protected HTTP/Preview checks only | Owner domain/public-access GO absent | BLOCKED |
| T034 visual hero | Draft PR #59, not in main | PR CI PASS; actual visual checks pending | Separate visual owner acceptance absent | PARTIAL |

## C. Product requirements

| Requirement | Evidence / acceptance | State / priority |
| --- | --- | --- |
| Official logo and black/gold identity | T015/T016, brand manifest/confirmation | PASS assets/tokens / P1 |
| Premium homepage | T017/T018 merged; rendered candidate with accepted content not reviewed | PARTIAL / P1 |
| Rosters and profiles | T021/T023 merged; 1 team/36 players in snapshot; current completeness unverified | PARTIAL / P1 |
| Featured players/medallions | No accepted content/asset contract in MVP | NOT VERIFIED / P3 |
| Matches, results and archive | T024 merged; 0 matches in snapshot | BLOCKED / P1 |
| Competitions and official table | T025 reads `standing_entries`; no rows; batch v1 omits standings | BLOCKED / P1 |
| Club history and separate leadership | Outside selected MVP; approved copy absent | NOT VERIFIED / P3 |
| Partners (avejvending s.r.o., Obec Sosnová, VT CREATIVE studio) | T028 merged/3 records; exact names/assets/links/permission need owner confirmation | PARTIAL / P1 |
| News and gallery | T026/T027 merged; snapshot empty; owner may approve truthful empty state | PARTIAL / P1 |
| Contact | T020 merged; current displayed details need owner confirmation | PARTIAL / P1 |
| Mobile/accessibility on actual candidate | prior fallback checks only | PARTIAL / P1 |
| SEO on production domain | metadata contracts exist; canonical/domain require fresh check | PARTIAL / P1 |

## D. Release acceptance

| Gate | Close with | State |
| --- | --- | --- |
| Data | Club-sourced matches/results; versioned standings contract; accepted exact batch hashes | BLOCKED |
| Recovery | Protected DB/Auth export + separate Storage files; isolated schema/ACL/RLS/triggers/Auth/Storage parity | BLOCKED |
| Security | Least privilege incl. TRUNCATE/default ACL, accepted RPC contract, negative tests | BLOCKED |
| Preview | Protected Preview with isolated non-production data and exact batch | BLOCKED |
| UX/SEO | Owner accepts exact candidate; 320/390/768/1440, keyboard/focus/contrast, SEO/404/performance | BLOCKED |
| Operations | Named responder, alert test, rollback rehearsal, fresh provider evidence | NOT VERIFIED |
| Promotion | Explicit owner approvals, exact artifact/SHA, domain→deployment→SHA, anonymous postflight | BLOCKED |

Source files: `docs/F4_FINAL_QUALITY_GATE.md`, `docs/T029_ENV_CONFIGURATION.md`, `docs/T031_REMOTE_BACKUP_RUNBOOK.md`, `docs/T031_LOCAL_RESTORE_SANDBOX.md`, `docs/T031_CONTROLLED_CONTENT_IMPORT_PLAN.md`, `docs/QA_CHECKLIST.md`.
