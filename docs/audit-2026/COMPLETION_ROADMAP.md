# SPARTA Sosnová — completion roadmap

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
| 1C | P1 · [T031-03 club data](../T031_03_SEASON_CONTRACT.md) | Use the [owner decision and source record](../T031_OWNER_DECISIONS_2026-2027.md). Obtain per-match FAČR IDs/URLs, primary standings evidence and team/partner mappings. | Map current entities; separately versioned `standing_entries` contract; accept exact batch/source/hash; import official position/points, never derive standings from matches |
| 2 | P1 · T031-04…07 intake pipeline | Accepted package and isolated target | Rights/media/hash validation; dry-run tied to target/input/snapshot; upload reconciliation; local/Preview-only transaction executor; changed-input/stale-snapshot/mid-run error/retry tests |
| 3 | P1 · T031-08 isolated pilot | Steps 1A–2 accepted | One pilot with counts/relations/audit, idempotent rerun and failure rollback; reconcile actual state; stop on ambiguous outcome |
| 4 | P1 · T031-09 and T029 Preview | Pilot passed, separate non-prod data and accepted batch | Protected data-backed Preview; page/empty-state acceptance; 320/390/768/1440, keyboard/focus/contrast/reduced motion, canonical/robots/sitemap/404/performance; alert test; owner accepts exact SHA/batch |
| 5 | P0 · T031-10 production bundle | All prior gates PASS and explicit approvals for writes/opening | Target, batch, fresh snapshot, backup, ordered changes, hashes, rollback and approvals |
| 6 | P0 · Promotion/postflight | Approved bundle and CI exact artifact | Promote exact artifact; domain→deployment→SHA, anonymous smoke, content/SEO/monitoring; rollback on failure; owner acceptance; then close T029 |

## Parallel and deferred work

- 1A, 1B planning and 1C source preparation can proceed in parallel. Production DB remediation waits for accepted recovery and separate approval.
- T034 PR #59 can receive independent visual review. Acceptance covers desktop/mobile, crop, pause/skip controls and reduced motion. It is not an automatic MVP dependency.
- P2: independently verify/remediate the dev-only `minimatch` advisory and reconcile all issues/branches.
- P3: club history, leadership, medallions, CMS/admin, forms, analytics and advanced statistics need separate scope/content approval.

## Ticket discipline

Create individual tickets with scope, owner role, dependencies, acceptance, tests and stop point. Date all historical CI/provider evidence. Do not mark a plan, code, exporter or CI as operationally DONE when acceptance has not been performed.
