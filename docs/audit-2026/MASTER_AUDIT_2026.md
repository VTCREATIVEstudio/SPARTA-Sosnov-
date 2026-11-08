# SPARTA Sosnová — Master project audit 2026

**Verdikt:** READY FOR OWNER REVIEW

**Release:** BLOCKED — T029

**GitHub baseline:** `main` `ad11772e84afbdc6dd31c9445feb669757e0c313`; CI run `40125401186`; GitHub rechecked 8. 11. 2026.

**Supabase/Vercel evidence:** audit snapshot from 2. 11. 2026, not refreshed on 8. 11.
**Safety:** read-only audit; no production, database, secret or provider setting was changed.

## Scope and evidence rules

The audit reconstructs requirements from `AGENTS.md`, `IMPLEMENTATION_PLAN.md`, `CURRENT_STATE.md`, `PROJECT_HANDOVER.md`, `docs/TICKETS.md`, T029/T031 documents, product/brand documents and GitHub PR/CI. Implementation is compared with the exact `main` SHA above. A PR branch, prototype, synthetic test, historical CI or owner-reported setting is not proof of production state.

`PASS` is limited to the stated evidence. `PARTIAL` means only part of the work or contract is proven. `BLOCKED` means a known gate remains. `NOT VERIFIED` means the required evidence was unavailable. P0 means a release/security stop, P1 is required for public MVP, P2 is follow-up, P3 is deferrable.

## Executive findings

- **Actually complete:** F0–F2, public design foundation, implemented public routes and their recorded CI gates. PR #57 is on audited `main`. T031-01 contracts and T031-02 read-only exporter are implemented. These do not constitute live import, full backup or recovery.
- **Partially complete:** the public MVP has broad code coverage but not accepted data or release evidence. Supabase snapshot on 2 Nov had 0 matches, 0 standings, 0 articles, 0 galleries and 0 Storage objects; it had 3 partners, 1 team and 36 players. The Vercel candidate used the fallback and was protected.
- **Skipped or misrecorded:** `docs/TICKETS.md` omitted T033/T034 and does not track T031-03 through T031-10 as a complete sequence. `CURRENT_STATE.md`, README and handover were stale. T031-02 `DONE` can be misread as completed recovery even though it is an exporter only.
- **Incorrect closure:** no evidence shows that T029 was wrongly merged or closed. The risk is describing an implementation ticket as operational recovery. T029 correctly remains `BLOCKED`; synthetic DB/Auth PASS is not a full restore PASS.
- **Required before launch:** source-backed approved matches/results/table and a separate `standing_entries` contract; full isolated DB/Auth/Storage recovery; least-privilege grants and RPC review; verified hosting/domain/DNS/TLS and anonymous access; Preview with approved data; complete content/security/UX/release QA on exact SHA; owner GO.
- **Can be deferred:** CMS/admin, club history, separate leadership, player medallions, analytics, forms and advanced statistics. T034 hero has independent visual acceptance.

## A — GitHub and requirements reconstruction

| Check | State | Evidence |
| --- | --- | --- |
| Current main | PASS | `git ls-remote` on 8 Nov returned `ad11772e84afbdc6dd31c9445feb669757e0c313`. |
| Main CI | PASS | [CI 40125401186](https://github.com/VTCREATIVEstudio/SPARTA-Sosnov-/actions/runs/40125401186) SUCCESS on exact SHA. This is a software gate only. |
| Open PRs | PARTIAL | Live GitHub read: #51/#52 open drafts, `DIRTY`; #59 open draft, `CLEAN`, not merged into main. |
| Issue #58 | BLOCKED | [Issue #58](https://github.com/VTCREATIVEstudio/SPARTA-Sosnov-/issues/58) remains open for durable production-domain/deployment synchronization. |
| All branches/issues history | NOT VERIFIED | This refresh covered main, open PRs, #58 and latest main CI, not a complete export of every historical branch/issue or provider setting. |
| T001–T028 | PASS for documented implementation | Register/per-ticket docs and merge/CI evidence. `DONE` does not establish live content or launch acceptance. |
| T029 | BLOCKED | `docs/F4_FINAL_QUALITY_GATE.md`, `docs/T029_ENV_CONFIGURATION.md`; content/recovery/release gates remain. |
| T030 | PASS within offline scope | Offline planner only; no apply and no standings/roster/catalog import. |
| T031-01/02 | PARTIAL toward full objective | Versioned offline contracts and read-only exporter are merged. They do not prove remote backup, upload, executor or restore. |
| T031-RB/RV | BLOCKED | Remote full export and local restore parity remain incomplete. Planned T031-03…10 are not fully represented in registry. |
| T032 | PASS for dated dependency closeout | Merged closeout and CI do not close T029. A later dev-only `minimatch` advisory is separately tracked. |
| T033 | PASS, registry omission | PR #56/#57 merged into audited main; absent from `docs/TICKETS.md` before this change. |
| T034 | PARTIAL | Draft PR #59 on separate SHA; visual desktop/mobile review not complete. |

## B — Technical and operational review

Operational evidence below is from 2 Nov 2026. Refresh provider state before any operational action. No secret values are reproduced.

| Area | State | Finding |
| --- | --- | --- |
| App, tests and CI | PASS on audited SHA | CI covers format, lint, typecheck, unit/component/integration, DB/pgTAP, build, secrets/dependencies and E2E. It does not prove production content/access/recovery. |
| Supabase schema/RLS | PARTIAL | Snapshot: PostgreSQL 17.6, 12 migrations, 31 RLS tables, 12 internal columns blocked for anon and no anon DML. Not a current drift check. |
| Excess privileges/default ACL | BLOCKED | Restore had anon DML/TRUNCATE on 31 public tables. Hosted-source audit also found excess authenticated TRUNCATE and broad default ACL. RLS does not protect TRUNCATE. Test fixes in isolation first. |
| `get_public_matches` | PARTIAL | Security Advisor flagged public `SECURITY DEFINER`; verify exact SQL, owner, `search_path`, ACL and negative tests against current source. |
| Auth | NOT VERIFIED | Leak protection was off in snapshot. Complete Auth export and functional restore are not proven. |
| Migrations | PARTIAL | Source history had 12 migrations. Restore lacked migration evidence and differed in indexes/constraints. T031-02 fingerprint is not proof of full schema-to-migration parity. |
| Backup/recovery | BLOCKED | Local catalog comparison found missing 5 Storage policies, Auth trigger and migration schema/tables. Full DB/Auth/Storage recovery not proven. |
| Storage | BLOCKED | Files are separate from DB dumps; bucket objects were 0 in snapshot. Need separate file inventory/restore validation. |
| Local configuration/secrets | PARTIAL | Repo documents environment variables and secret boundary. Provider values and local `.env*` require safe presence-only checks; never print values. |
| Actions/branch protection | PARTIAL | Main CI exact SHA passed. Effective branch protections/required checks were not fully verified. |
| Vercel/domain | BLOCKED | 2 Nov snapshot: READY deployment and `sparta-sosnova.vercel.app`, `autoAssignCustomDomains=false`, production-target metadata mismatch and Vercel protection enabled. Anonymous request returned 302. Club domain and public access unproven. |
| Preview | BLOCKED | READY Preview used fallback without Supabase variables; not an accepted data-backed candidate. |
| Monitoring/alerts | NOT VERIFIED | No proven working alert, named responder or escalation drill. |
| Performance/dependencies | PARTIAL | CI passed; audit noted moderate dev-only `minimatch` advisory. No accepted production performance measurement. |

## C — Product and visual review

Accepted MVP scope: homepage, rosters, partners, contact, verified matches/results and official table. News/gallery may show a truthful empty state after owner reviews actual copy/UI. History, separate leadership, player medallions and CMS are deferred. Club supplied sources and precise empty-state acceptance remain necessary.

| Requirement | State | Finding |
| --- | --- | --- |
| Official logo and black/gold identity | PASS for assets/tokens | T015/T016 and `docs/brand/*`; this does not certify full rendered homepage acceptance. |
| Premium homepage | PARTIAL | T017/T018 merged; snapshot deployment rendered fallback with sparse content. Fresh visual review with approved data required. |
| Featured players | NOT VERIFIED | No accepted featured-player content/asset contract in selected MVP. AI portraits must not be presented as authentic player photos. |
| Rosters/profiles | PARTIAL | T021/T023 merged; snapshot had 1 team/36 players. Current relations, completeness, consent and candidate QA need owner review. |
| Matches/results | BLOCKED | T024 code exists, snapshot contained 0 matches. |
| Competition/official table | BLOCKED | T025 uses authoritative `standing_entries.position/points`; snapshot had no rows and batch v1 omits the table. Never derive it from matches. |
| Archive | PARTIAL | T024 route/contract exists; approved archive records and content QA are missing. |
| History/leadership | NOT VERIFIED / deferred | Outside accepted MVP; approved copy/personnel evidence not found. |
| Partners | PARTIAL | T028 merged and snapshot had 3 records. Confirm exact names `avejvending s.r.o.`, Obec Sosnová and VT CREATIVE studio, logos, links and permission against current approved material. |
| News/gallery | PARTIAL | T026/T027 merged, but snapshot had 0 rows/assets. A truthful empty state is allowed; exact rendered copy/UI acceptance remains. |
| Responsive/a11y | PARTIAL | Historical fallback QA covered 320/390/768/1440, skip link, reduced motion and overflow. Real candidate, contrast and full keyboard review remain. |
| SEO | PARTIAL | Metadata/robots/sitemap contracts exist. Production canonical/domain and final content require candidate verification. |

## D — priority conclusion

P0: recovery/security/domain/public-access stop gates and explicit owner GO. P1: accepted data and standings contract, non-production import pilot, real Preview, QA and owner acceptance. P2: `minimatch`, evidence reconciliation and optional T034 visual acceptance. P3: history, leadership, medallions, CMS and analytics.

Detailed evidence and closure criteria: [Master checklist](MASTER_CHECKLIST.md), [Gap register](GAP_REGISTER.md), [Release readiness](RELEASE_READINESS.md), [Completion roadmap](COMPLETION_ROADMAP.md).

## Evidence index

- [GitHub main](https://github.com/VTCREATIVEstudio/SPARTA-Sosnov-/tree/ad11772e84afbdc6dd31c9445feb669757e0c313), [CI](https://github.com/VTCREATIVEstudio/SPARTA-Sosnov-/actions/runs/40125401186)
- [Issue #58](https://github.com/VTCREATIVEstudio/SPARTA-Sosnov-/issues/58), [PR #51](https://github.com/VTCREATIVEstudio/SPARTA-Sosnov-/pull/51), [PR #52](https://github.com/VTCREATIVEstudio/SPARTA-Sosnov-/pull/52), [PR #59](https://github.com/VTCREATIVEstudio/SPARTA-Sosnov-/pull/59)
- Repository sources: `docs/TICKETS.md`, `docs/F4_FINAL_QUALITY_GATE.md`, `docs/T029_ENV_CONFIGURATION.md`, `docs/T031_REMOTE_BACKUP_RUNBOOK.md`, `docs/T031_LOCAL_RESTORE_SANDBOX.md`, `docs/T031_CONTROLLED_CONTENT_IMPORT_PLAN.md`, `docs/QA_CHECKLIST.md`.
