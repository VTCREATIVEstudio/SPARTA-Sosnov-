# SPARTA Sosnová — release readiness

**Decision:** BLOCKED for public launch.

**Audit review:** READY FOR OWNER REVIEW.

**Code baseline verified 10 Nov 2026** — `e1886d44536fc2b614edfdf4f177161bc32d9df6`.
Post-merge [CI / verify 42807953398](https://github.com/VTCREATIVEstudio/SPARTA-Sosnov-/actions/runs/42807953398)
passed. Production and alias evidence is recorded in [CURRENT_STATE.md](../../CURRENT_STATE.md).
**Scope:** homepage, rosters, partners, contact, verified matches/results and official table. News/gallery may use truthful empty states after owner reviews the exact UI. CMS and deferred features are outside this MVP.

| Gate | State | Required evidence before GO |
| --- | --- | --- |
| Code/CI | PASS for audited SHA | CI / verify on final candidate SHA; artifact bound to approved SHA |
| Source/deployment alignment | BLOCKED | Refresh provider deployment/alias; exact deployment matches approved main SHA/artifact |
| Content | BLOCKED | Club accepts exact batch, sources, IDs and rights; no invented scores or standings |
| Matches/official table | BLOCKED | Accepted records and separate versioned `standing_entries` contract |
| Recovery | BLOCKED | M4 verified isolated synthetic recovery. For release, obtain a protected DB/Auth export and separate Storage files, then demonstrate isolated restore parity and behavior |
| Database security | BLOCKED | Least privilege incl. TRUNCATE/default ACL; RPC review; isolated negative tests; separate approval for production changes |
| Hosting/domain | BLOCKED | Fresh provider/project/env-presence check without values, DNS/TLS and domain→deployment mapping; resolve #58 |
| Anonymous public access | BLOCKED | Explicit owner decision and unauthenticated route smoke; Preview remains protected/noindex |
| Preview candidate | BLOCKED | Protected Preview on isolated non-production data and exact accepted batch |
| UX/accessibility/SEO | BLOCKED | Owner-reviewed 320/390/768/1440 candidate, keyboard/focus/contrast/reduced motion, canonical/robots/sitemap/404/performance |
| Monitoring/rollback | NOT VERIFIED | Named alert responder, tested alert, rollback by app/data/domain layer and postflight record |
| Owner release decision | BLOCKED | Explicit GO for exact artifact, batch and production operations. CI PASS is not approval. |

## No-go conditions

Do not promote or open anonymous access while any P0 or P1 gate is BLOCKED or NOT VERIFIED. Stop if project, domain, SHA, batch hash, backup, migration inventory or approval is ambiguous. Production writes, migrations, uploads, promotion and public access each need their separately approved procedure.

## Promotion acceptance

1. Record approved SHA, artifact, batch/snapshot hashes, target and release owner.
2. Verify the protected recovery bundle and independently identify restore target.
3. Run only individually approved production data operations with preflight, audit and postflight evidence.
4. Promote the reviewed artifact and verify `canonical domain → deployment → exact SHA`.
5. In an unauthenticated session check selected routes, content, empty states, metadata, robots and sitemap.
6. Confirm alerts/logs and named responder; stop or roll back the affected layer on failure.
7. Close T029 only after every gate has evidence and owner acceptance.

GitHub was rechecked 8. 11. 2026. Supabase/Vercel observations are from 2. 11. 2026, not current-state confirmation.
