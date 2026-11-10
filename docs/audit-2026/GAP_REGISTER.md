# SPARTA Sosnová — gap register 2026

**Rozsah B (schváleno vlastníkem 10. 11. 2026):** novější [produktové rozhodnutí](../T029_SCOPE_REVIEW_VARIANT_B.md) upravuje pouze data, která blokují první veřejnou vlnu. Úplný historický sportovní import je odložitelný; bezpečnost, obnovitelnost před zápisem, QA, DNS/alias, monitoring a samostatné release GO zůstávají aktivní. Ostatní řádky a starší baseline zůstávají zdrojem historických důkazů.

**Baseline:** `main` `ad11772e84afbdc6dd31c9445feb669757e0c313`; GitHub checked 8. 11. 2026. Supabase/Vercel evidence is from 2. 11. 2026 and must be refreshed before operational work.

| Gap | Priority / state | Responsible role | Dependency | Closure evidence |
| --- | --- | --- | --- | --- |
| G-01 Full DB/Auth/Storage recovery absent | P1 / BLOCKED | Supabase administrator | Confirm source, isolated target, operator, protected storage/retention | Timestamped inventory/hashes; isolated full restore; schema/migration/grant/RLS/policy/trigger/Auth/Storage parity and behavior report |
| G-02 Restore missing policies/trigger/migrations and has excessive grants | P1 / BLOCKED | Database/security administrator | G-01 isolation and catalog baseline | Explain/fix catalog diffs; address hosted-source authenticated TRUNCATE and broad default ACL; least-privilege grants; negative anon/auth tests including TRUNCATE; no production SQL without separate approval |
| G-03 Public `get_public_matches` security contract incomplete | P1 / PARTIAL | Backend/database reviewer | Inspect exact function and current grants | Accepted SQL/ownership/search_path/execute policy; allowed and denied behavior tests; CI exact SHA |
| G-04 Domain/deployment identity unsynchronized | P1 / BLOCKED | Vercel/domain administrator | Refresh provider and resolve Issue #58 | Approved domain mapping, DNS/TLS, alias→deployment→SHA check and rollback test |
| G-05 Anonymous website access unproven | P1 / BLOCKED | Vercel admin and release owner | Choose access policy; ready candidate | Unauthenticated production route/content smoke; Preview stays protected/noindex |
| G-06 Verified matches/results missing | P1 pro publikované jednotlivé zápasy; P2 odložený úplný archiv | Club data owner/content admin | Club sources and competition/season identities | Accepted exact selected match and independently reviewed source, unique stable identity/dedup and hash; full 26 IDs deferred if not published |
| G-07 Official standings absent and not in intake v1 | P2 / DEFERRED for B; full-data gate BLOCKED | Club data owner and import maintainer | Only if standings are published; approved official source and contract | Versioned `standing_entries` contract/tests; official positions/points; DB-derived goal difference; never derive table from matches |
| G-08 News/gallery empty or unapproved | P1 / PARTIAL | Content owner/product owner | Supply approved content or approve actual empty state | Rights/source refs and hashes, or owner acceptance of rendered copy on Preview |
| G-09 Partner data/assets need confirmation | P1 / PARTIAL | Club owner/content admin | Approved partner materials | Verify avejvending s.r.o., Obec Sosnová, VT CREATIVE studio names, logos, URLs and permission |
| G-10 Candidate UX/a11y/SEO not accepted | P1 / BLOCKED | QA/product owner | Selected B content and protected Preview, not all of G-06/G-07 | 320/390/768/1440; keyboard/focus/contrast/reduced motion; canonical/robots/sitemap/404/performance evidence |
| G-11 Monitoring responder/alert unknown | P1 / NOT VERIFIED | Operations owner | Hosting/project access | Alert reaches named responder; escalation and rollback rehearsal recorded |
| G-12 T031-03…10 absent/incomplete in registry | P1 / NOT VERIFIED | Technical project manager | Owner accepts MVP sequence | Individual tickets with scope, role, dependencies, acceptance, evidence and stop points |
| G-13 T033/T034 missing from old registry | P2 / PARTIAL | Technical project manager | PR #56/#57 merged; #59 draft | Record T033 with merge evidence; T034 as draft/review and separate visual gate |
| G-14 Complete issues/branches inventory not refreshed | P2 / NOT VERIFIED | Repository maintainer | GitHub read access | Dated all-issue/branch/PR/CI inventory reconciled to registry |
| G-15 Dev-only `minimatch` advisory | P2 / PARTIAL | Dependency maintainer | Check current lockfile/upstream fix | Separate ticket, compatible remediation, full audit and CI |
| G-16 T034 desktop/mobile visual acceptance | P2 / PARTIAL | Product/brand owner and frontend reviewer | PR #59 exact Preview/assets | Crop, pause/skip, keyboard and reduced-motion acceptance plus CI on final SHA |
| G-17 Club history, leadership, medallions, CMS, analytics | P3 / deferred | Product owner | Post-launch scope and approved source content | Separate approved tickets and materials |
| G-18 Hosted service snapshot is historical | P1 / NOT VERIFIED current | Vercel/Supabase administrators | Before operational action | Fresh timestamped read-only provider/config/DB evidence with IDs and redacted outputs |

## Items that do not close these gaps

- T031-01 contracts and T031-02 read-only exporter are merged, but are not remote backup, restore, importer or permission to connect to production.
- T032 dependency closeout is complete for its recorded scope; it does not close T029 or later advisories.
- Green main CI proves only the tested SHA and automated checks. It is not owner approval, recovery, public access, content or monitoring evidence.
