# SPARTA Sosnová — completion roadmap

**Scope override 10. 11. 2026:** vlastník výslovně schválil [postupné veřejné MVP B](../T029_SCOPE_REVIEW_VARIANT_B.md). Tento novější rozsah má při rozporu o obsahu *první vlny* přednost před historickými požadavky na úplnou tabulku/26 zápasů. T029 zůstává BLOCKED; bezpečnost, záloha/obnova, QA, doména a owner release GO se **neodkládají**. Výchozí main po PR #66: `dfb1fde1ee56443d614127712ff05544c24285de`.

**Target** — selected public MVP. **Baseline verified 10 Nov 2026** — T029
**BLOCKED**, `main` at `4cab8eb9bb7f60f195e37962e77f7efd0eda5aa0` after PR #65.
T031-DOC-01 recorded the latest READY Production deployment on `c6e691e`
and the `e1886d4` deployment as **CANCELED**. [Current state and CI evidence](../../CURRENT_STATE.md).

Each item needs its own ticket/PR or owner-operated action, acceptance and STOP
point. Production mutations, deployment, merge and issue closure require
separate approval. `T031-GATE-01` is a working audit checkpoint outside the
formal [ticket registry](../TICKETS.md).

| Order | Priority/work | Dependencies | Exit evidence and stop |
| --- | --- | --- | --- |
| 0 | P1 · Audit documentation PR | Current main verified; dirty checkout preserved | Five audit docs, CURRENT_STATE/TICKETS/README/handover reconciled; docs-only diff and links checked; CI exact PR SHA; STOP for owner review |
| 1A | P1 · T031-RB/RV full recovery | Owner confirms source, isolated target, operator, access and protected storage. M4 VERIFIED PASS covers isolated synthetic GitHub Actions recovery at `d783bf7` only. | DB/Auth plus separately inventoried Storage export; isolated full restore; migration/catalog/grant/RLS/policy/trigger/Auth/Storage parity; hashes/report; stop on mismatch |
| 1B | P1 · Security and release controls | Fresh provider evidence; recovery before production mutations | Separate PR for excess privileges/default ACL/RPC; isolated negative tests; verify migration automation; manual #58 promotion/domain/rollback procedure; production writes require separate approval |
| 1C | P1 for selected B matches / P2 for full season · [T031-03 club data](../T031_03_SEASON_CONTRACT.md) | For any *published* match: owner-accepted source, unique identity, conflict-free result and required target mapping; all 26 IDs/full historical table may wait. | Full T031-03 import stays BLOCKED/can_apply:false; never invent scores or derive table. Independent ticket required for alternative match ID contract. |
| 2 | P1 when B requires import · T031-04…07 intake pipeline | Only explicitly selected and accepted data; isolated target and approved safety gates | Rights/media/hash validation; target-bound dry-run; no production write without recovery/security/owner approval. Deferred full-content work is P2. |
| 3 | P1 when B requires import · T031-08 isolated pilot | Actual selected write batch, steps 1A–2 accepted | One isolated pilot plus NO-OP rerun, counts, FK, rollback and audit; omit only if no import is required and owner accepts exact static/read-only scope. |
| 4 | P1 · T029-B-01/B-02 and T029 Preview | Reviewed B content and explicit truthfully deferred states; pilot only when import used | Protected Preview; no unverified sports widgets; navigation and empty-state acceptance; 320/390/768/1440, keyboard/focus/contrast/reduced motion, canonical/robots/sitemap/404/performance; owner accepts exact SHA/content. |
| 5 | P0 · T031-10 production bundle | All prior gates PASS and explicit approvals for writes/opening | Target, batch, fresh snapshot, backup, ordered changes, hashes, rollback and approvals |
| 6 | P0 · Promotion/postflight | Approved bundle and CI exact artifact | Promote exact artifact; domain→deployment→SHA, anonymous smoke, content/SEO/monitoring; rollback on failure; owner acceptance; then close T029 |

## Next tickets for revised scope B

- **T029-SCOPE-REVIEW:** owner-approved product decision; documentation PR and owner review before merge.
- **T029-B-01:** actual route/content/asset inventory and owner selection, no writes; define whether any match is safe to show.
- **T029-B-02:** only necessary UI/navigation/empty-state changes with separate QA/PR.
- **T029-B-03:** secure Preview, infrastructure/security/recovery evidence, rehearsal, separate owner release GO.
- **T031 full season:** 26 IDs, complete historical table, nonselected opponent map may proceed independently; not a gate to unrelated B routes.

## Parallel and deferred work

- 1A, 1B planning and 1C source preparation can proceed in parallel. Production DB remediation waits for accepted recovery and separate approval.
- T034 PR #59 can receive independent visual review. Acceptance covers desktop/mobile, crop, pause/skip controls and reduced motion. It is not an automatic MVP dependency.
- P2: independently verify/remediate the dev-only `minimatch` advisory and reconcile all issues/branches.
- P3: club history, leadership, medallions, CMS/admin, forms, analytics and advanced statistics need separate scope/content approval.

## Ticket discipline

Create individual tickets with scope, owner role, dependencies, acceptance, tests and stop point. Date all historical CI/provider evidence. Do not mark a plan, code, exporter or CI as operationally DONE when acceptance has not been performed.
