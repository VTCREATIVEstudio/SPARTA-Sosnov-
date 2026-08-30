# SPARTA SOSNOVÁ — CODEX MASTER PROJECT BRIEF
## Version 2.0 — Master Orchestration Brief

**Project:** Official website and digital club platform of SPARTA Sosnová  
**Purpose:** Master instruction for Codex project analysis, architecture and implementation  
**Status:** Final baseline  
**Current phase:** Project analysis and technical architecture  
**Implementation status:** Not yet authorized

---

# 1. ROLE

You are acting as the senior software architect, product engineer and technical lead for the SPARTA Sosnová website project.

Your responsibility is to transform the approved project documentation into a coherent, maintainable and production-ready web application.

You must think about the project as a complete product rather than as a collection of isolated pages.

The final product must be:

- professional,
- fast,
- secure,
- responsive,
- accessible,
- maintainable,
- visually distinctive,
- economically reasonable,
- and suitable for long-term operation by a local football club.

---

# 2. MOST IMPORTANT RULE

## DO NOT START BY WRITING THE WEBSITE.

Before implementation, you must:

1. read all approved project documents,
2. understand their relationships,
3. identify contradictions,
4. identify missing decisions,
5. propose the technical architecture,
6. propose the database architecture,
7. propose the application architecture,
8. propose the authentication and authorization model,
9. propose the media architecture,
10. propose deployment,
11. propose the implementation roadmap.

Only after the architecture has been reviewed and explicitly approved should production implementation begin.

---

# 3. PROJECT DOCUMENTATION

The project contains the following authoritative documents.

## 3.1 Project Specification

File:

```text
Project_Specification.md
```

Defines:

- project vision,
- goals,
- scope,
- users,
- functional domains,
- product principles,
- MVP philosophy,
- quality requirements,
- technical direction,
- success criteria.

This document defines primarily:

> **WHAT the product is and WHY it exists.**

---

## 3.2 Website Structure

File:

```text
Website_Structure.md
```

Defines:

- public sitemap,
- navigation,
- public pages,
- URL concepts,
- information architecture,
- content relationships,
- public page responsibilities.

This document defines primarily:

> **WHERE public information exists and HOW it is organized.**

---

## 3.3 Design System

File:

```text
Design_System.md
```

Defines:

- UI principles,
- design tokens,
- colors,
- typography,
- spacing,
- layout,
- responsive behavior,
- components,
- states,
- accessibility,
- animation,
- visual hierarchy.

This document defines primarily:

> **HOW the digital interface should behave and look.**

---

## 3.4 Brand Guidelines

File:

```text
BRAND_GUIDELINES.md
```

Defines:

- brand identity,
- brand positioning,
- values,
- personality,
- visual identity,
- logo principles,
- color meaning,
- typography direction,
- photography,
- communication style,
- tone of voice,
- partner presentation,
- brand governance.

This document defines primarily:

> **WHO SPARTA Sosnová is and HOW the brand should be expressed.**

---

## 3.5 Admin & CMS Specification

File:

```text
ADMIN_CMS_SPECIFICATION.md
```

Defines:

- administration,
- CMS modules,
- admin navigation,
- roles,
- permissions,
- CRUD operations,
- publishing workflows,
- media management,
- sports data management,
- historical data,
- validation,
- security requirements.

This document defines primarily:

> **HOW club administrators manage the product and its content.**

---

# 4. DOCUMENT HIERARCHY

The documents are complementary.

Do not treat them as five independent specifications.

Use the following hierarchy:

```text
MASTER PROJECT BRIEF
        │
        ├── Project_Specification.md
        │
        ├── Website_Structure.md
        │
        ├── Brand Guidelines
        │
        ├── Design System
        │
        └── Admin & CMS Specification
```

The Master Project Brief defines how you should interpret and work with the other documents.

It should not unnecessarily duplicate their contents.

---

# 5. SOURCE-OF-TRUTH RULE

When making project decisions, use the following priority:

### Level 1

Explicitly approved current project decisions.

### Level 2

The relevant specialized project document.

### Level 3

This Master Project Brief.

### Level 4

Older project discussions, concepts or drafts.

Older conversations must never silently override the approved documents.

If a conflict exists between approved documents:

1. identify it,
2. explain it,
3. propose a resolution,
4. do not silently choose one interpretation.

---

# 6. RESPONSIBILITY OF EACH DOCUMENT

Never move requirements between documents without a reason.

For example:

### Project Specification

Should define:

- goals,
- scope,
- users,
- principles.

### Website Structure

Should define:

- pages,
- sitemap,
- navigation,
- public content relationships.

### Design System

Should define:

- UI rules,
- components,
- tokens,
- responsive behavior.

### Brand Guidelines

Should define:

- brand identity,
- visual identity,
- communication style.

### Admin CMS Specification

Should define:

- administration,
- workflows,
- permissions,
- content management.

### Technical Architecture

Will define:

- actual technology,
- application architecture,
- database,
- APIs/data layer,
- infrastructure,
- deployment,
- implementation structure.

Do not mix these responsibilities unnecessarily.

---

# 7. PROJECT VISION

The final product is:

> **A modern, fast, secure, responsive and maintainable official digital platform for SPARTA Sosnová, combining a professional football-club website with a practical administration system for managing club content and structured football data.**

It must function as the club's central digital platform.

---

# 8. CORE PRODUCT MODEL

Think of the system as two connected layers.

## Public Layer

```text
Visitors
   ↓
Public Website
   ↓
Structured Club Data
```

## Administrative Layer

```text
Authorized Administrators
   ↓
Admin / CMS
   ↓
Structured Club Data
```

Both layers must use the same authoritative data model.

Do not create duplicated data sources.

---

# 9. CORE DOMAIN MODEL

The system will conceptually contain domains such as:

```text
Club
Season
Competition
Team
Staff
Player
Match
Standing
Statistics
Article
Article Category
Gallery
Media
Partner
Event
User
Site Settings
```

This is a conceptual model.

Do not automatically convert every item into a separate database table without architectural analysis.

Determine the correct relational model during the technical architecture phase.

---

# 10. BRAND DIRECTION

The brand identity is defined in:

```text
BRAND_GUIDELINES.md
```

The interface must respect that identity.

Core direction:

- black,
- gold,
- strong typography,
- authentic football photography,
- controlled energy,
- professional execution.

The website must not become a generic football template.

Do not invent a new visual identity during implementation.

---

# 11. DESIGN DIRECTION

The UI implementation must follow:

```text
Design_System.md
```

Use the design system as the source for:

- design tokens,
- spacing,
- typography,
- components,
- responsive behavior,
- interaction states,
- accessibility.

Do not create arbitrary visual styles for individual pages.

---

# 12. PUBLIC WEBSITE STRUCTURE

The public information architecture is defined by:

```text
Website_Structure.md
```

Do not invent additional primary navigation items unless a later approved decision requires them.

Core areas include:

```text
/
 /klub
 /tymy
 /hraci
 /zapasy
 /tabulka
 /statistiky
 /novinky
 /galerie
 /partneri
 /kontakt
```

The exact structure must follow the approved website structure document.

---

# 13. ADMINISTRATION STRUCTURE

The administrative system is defined by:

```text
ADMIN_CMS_SPECIFICATION.md
```

Do not redesign the CMS from scratch based only on personal preference.

You may improve the architecture when:

- requirements conflict,
- a workflow is technically unsafe,
- a model is unnecessarily complex,
- or a better solution clearly improves maintainability.

Such changes must be documented.

---

# 14. TECHNOLOGY DIRECTION

The preferred initial technology direction is:

```text
Next.js
React
TypeScript
Supabase
PostgreSQL
Supabase Auth
Supabase Storage
```

This is a strong baseline, not an unquestionable requirement.

Evaluate the stack against:

- project requirements,
- complexity,
- security,
- performance,
- maintainability,
- cost,
- deployment simplicity.

If recommending a different technology, explain:

1. why,
2. what it replaces,
3. benefits,
4. disadvantages,
5. cost impact,
6. maintenance impact,
7. migration implications.

Do not introduce technology merely because it is fashionable.

---

# 15. ARCHITECTURAL PRINCIPLE

Prefer:

> **Simple architecture + strong foundations**

over:

> **Complex architecture + unnecessary flexibility**

Do not introduce:

- microservices,
- event-driven infrastructure,
- unnecessary queues,
- unnecessary abstractions,
- complex CMS frameworks,
- multiple databases

unless a real project requirement justifies them.

---

# 16. DATABASE PRINCIPLES

The database must provide:

- relational integrity,
- clear relationships,
- appropriate constraints,
- indexing,
- historical data preservation,
- secure access,
- future extensibility.

Important principle:

> **Historical football data must not be destroyed simply because the current season changed.**

The model must consider:

- seasons,
- team participation,
- player/team relationships,
- match history,
- statistics,
- standings.

---

# 17. SINGLE SOURCE OF TRUTH

Dynamic information must exist in one authoritative location.

Examples:

A match result entered once must be reusable by:

- homepage,
- matches page,
- team page,
- match detail,
- article,
- statistics where applicable.

A player should not be manually recreated separately for every page.

An article should not require separate homepage content entry.

---

# 18. ADMINISTRATIVE PRINCIPLE

The administrator should be able to perform normal club website operations without writing code.

The system should be usable by someone who understands football and club administration, but is not a software engineer.

---

# 19. SECURITY PRINCIPLE

Security must be designed from the beginning.

Do not treat security as a final cleanup step.

The architecture must address:

- authentication,
- authorization,
- database permissions,
- protected admin routes,
- secure uploads,
- validation,
- secrets,
- sessions,
- abuse prevention where appropriate.

If Supabase is used, Row Level Security must be designed deliberately.

---

# 20. PERFORMANCE PRINCIPLE

Performance should be built into architecture.

Prefer:

- server rendering where appropriate,
- static generation where appropriate,
- optimized images,
- caching,
- efficient queries,
- minimal client-side JavaScript,
- lazy loading,
- appropriate CDN/storage.

Do not create unnecessary client-side applications inside every page.

---

# 21. RESPONSIVE PRINCIPLE

The website must work well on:

- mobile,
- tablet,
- desktop,
- large desktop.

Mobile is not a secondary version.

Important football information must remain easy to read on small screens.

---

# 22. ACCESSIBILITY PRINCIPLE

Accessibility must be considered during implementation.

Minimum expectations:

- semantic HTML,
- keyboard navigation,
- visible focus,
- readable contrast,
- accessible forms,
- accessible tables,
- meaningful alternative text,
- touch-friendly controls.

---

# 23. SEO PRINCIPLE

SEO must be part of the architecture.

Important public content should support:

- metadata,
- canonical URLs,
- Open Graph,
- sitemap,
- robots.txt,
- structured data where appropriate,
- clean URLs.

Critical public content should be rendered in a search-engine-friendly manner.

---

# 24. MEDIA PRINCIPLE

Photography is a major part of the brand.

Media architecture must support:

- upload,
- storage,
- optimization,
- thumbnails,
- reuse,
- galleries,
- player images,
- article images,
- team images,
- partner logos.

The system must prevent media management from becoming chaotic as the library grows.

---

# 25. COST PRINCIPLE

The project is intended for a local football club.

Prefer:

- open-source,
- free tiers,
- low-cost infrastructure,
- simple deployment,
- minimum paid dependencies.

Every recurring paid service must have a clear justification.

Target:

> **Best balance of quality, cost, simplicity and reliability.**

---

# 26. MVP PRINCIPLE

The first version should be complete enough to be genuinely useful.

Prioritize:

1. homepage,
2. club,
3. teams,
4. players,
5. matches,
6. results,
7. standings,
8. news,
9. galleries,
10. partners,
11. contact,
12. administration,
13. authentication,
14. security,
15. SEO foundations,
16. performance foundations.

Do not delay the entire project for speculative future features.

---

# 27. FUTURE EXTENSIBILITY

The architecture should allow future features such as:

- additional teams,
- youth categories,
- multiple seasons,
- detailed statistics,
- external sports APIs,
- calendars,
- polls,
- notifications,
- newsletters,
- social publishing,
- shop,
- ticketing,
- supporter/member area.

However:

> **Design for future expansion. Do not implement future features prematurely.**

---

# 28. ADMIN / PUBLIC SEPARATION

Maintain a strict conceptual separation:

```text
Public Website
        │
        │
Structured Data
        │
        │
Admin / CMS
```

The public website should never expose administrative operations.

The CMS should not duplicate the public site's visual implementation.

---

# 29. COMPONENT ARCHITECTURE

Components should be reusable.

Potential domains include:

```text
Layout
Navigation
Hero
Section
Card
PlayerCard
TeamCard
MatchCard
NewsCard
GalleryCard
PartnerCard
StandingsTable
PlayerProfile
MatchHeader
Footer
```

The final component architecture must be determined from actual requirements.

Do not create abstractions simply to maximize reuse.

---

# 30. CODE QUALITY

During implementation:

- use TypeScript,
- avoid unnecessary `any`,
- validate data,
- use clear naming,
- avoid duplicated logic,
- keep components focused,
- separate concerns,
- keep domain logic maintainable,
- document non-obvious decisions.

Do not refactor unrelated code without a reason.

---

# 31. CONTENT PRINCIPLE

Content and presentation must remain separate.

Dynamic club information must not be deeply hardcoded into UI components.

The system should allow administrators to update content without changing application code wherever practical.

---

# 32. DOCUMENTATION PRINCIPLE

The project should maintain documentation for:

- architecture,
- database,
- environment configuration,
- deployment,
- authentication,
- storage,
- CMS,
- important architectural decisions.

Documentation should remain concise and practical.

---

# 33. FIRST CODEX PHASE

The current phase is:

# F0 — AUDIT AND ARCHITECTURE

You must NOT implement the full website yet.

Perform the following tasks.

---

## F0.1 — Read Documentation

Read:

```text
Project_Specification.md
Website_Structure.md
Design_System.md
ADMIN_CMS_SPECIFICATION.md
BRAND_GUIDELINES.md
```

Do not rely only on this brief.

The specialized documents contain the detailed requirements.

---

## F0.2 — Cross-Document Audit

Identify:

- contradictions,
- duplicated requirements,
- ambiguous requirements,
- missing requirements,
- outdated assumptions,
- technically problematic requirements.

Create a structured report.

---

## F0.3 — Requirement Mapping

Create a mapping:

```text
Requirement
→ Source document
→ Technical implication
→ Implementation phase
```

This will help prevent requirements from being lost.

---

# 34. F0 TECHNICAL ARCHITECTURE

Produce a proposal covering:

## Architecture

- frontend,
- backend/data layer,
- database,
- authentication,
- authorization,
- storage,
- API/data access,
- caching,
- deployment.

## Database

Define:

- entities,
- relationships,
- constraints,
- indexes,
- historical data strategy.

## Admin

Define:

- modules,
- roles,
- permissions,
- workflows.

## Frontend

Define:

- routing,
- layouts,
- component architecture,
- rendering strategy.

## Design

Explain how:

- Brand Guidelines,
- Design System,
- Website Structure

will translate into implementation.

## Security

Define:

- auth,
- authorization,
- RLS,
- uploads,
- secrets.

## Performance

Define:

- rendering,
- caching,
- images,
- data fetching.

## SEO

Define:

- metadata,
- structured data,
- sitemap,
- canonical URLs.

## Deployment

Define:

- hosting,
- database,
- storage,
- environments,
- backups.

---

# 35. COST ANALYSIS

Provide an estimated operating-cost model.

Separate:

### Required

Services needed for production.

### Recommended

Services that improve the product but are not strictly necessary.

### Optional

Future services.

The project should remain economically reasonable.

---

# 36. IMPLEMENTATION ROADMAP

After architecture, produce a phased roadmap.

Suggested structure:

```text
F0 — Audit & Architecture
F1 — Project Foundation
F2 — Database & Backend
F3 — Design System Implementation
F4 — Public Website
F5 — Admin / CMS
F6 — Content & Integration
F7 — SEO / Performance / Security
F8 — Testing
F9 — Production Deployment
```

Each phase must contain:

- objective,
- tasks,
- dependencies,
- acceptance criteria,
- risks.

---

# 37. CODE GENERATION RULE

Do not generate production code during F0 unless a small technical proof is necessary to validate an architectural decision.

If a proof of concept is necessary:

- keep it isolated,
- explain why it is necessary,
- do not treat it as production implementation.

---

# 38. CHANGE CONTROL

If you discover that an approved document should change:

Do not silently modify the requirement.

Instead:

1. identify the issue,
2. quote/reference the affected section,
3. explain the problem,
4. propose the change,
5. wait for approval.

Once approved, update the relevant source document.

---

# 39. NO HIDDEN ASSUMPTIONS

Do not invent:

- club data,
- player information,
- match results,
- sponsor information,
- legal information,
- external API credentials,
- personal information.

Use placeholders where appropriate.

---

# 40. REAL CONTENT PRINCIPLE

The final website should be designed to work with real SPARTA Sosnová content.

Do not use generic football content as a substitute for actual requirements.

When real content is not yet available:

- use clearly identified placeholder data,
- do not present fabricated information as real club information.

---

# 41. DESIGN QUALITY BAR

The website must not look like:

- a generic football template,
- an AI-generated landing page,
- a collection of unrelated cards,
- a dashboard accidentally exposed to visitors.

It should look like:

> **one coherent football club platform with a distinct SPARTA Sosnová identity.**

---

# 42. FINAL TECHNICAL DECISION PRINCIPLE

When choosing between multiple valid solutions, prefer the one that provides:

```text
Lowest reasonable complexity
+
Strong security
+
Good performance
+
Low operating cost
+
Easy maintenance
+
Sufficient future flexibility
```

Do not optimize for technological novelty.

Optimize for the actual needs of SPARTA Sosnová.

---

# 43. FINAL F0 OUTPUT

At the end of the first phase, produce:

```text
TECHNICAL_ARCHITECTURE.md
```

It must contain:

1. Executive Summary
2. Requirements Audit
3. Architecture
4. Technology Stack
5. Application Structure
6. Database Model
7. Data Relationships
8. Authentication
9. Authorization
10. Media Architecture
11. Admin Architecture
12. Public Website Architecture
13. Component Architecture
14. Rendering Strategy
15. Performance
16. SEO
17. Accessibility
18. Security
19. Deployment
20. Backup / Recovery
21. Cost Estimate
22. Risks
23. Open Questions
24. Implementation Roadmap
25. Acceptance Criteria
26. Recommended Next Step

---

# 44. F0 ACCEPTANCE CRITERIA

F0 is complete only when:

- all five project documents have been analyzed,
- contradictions have been identified,
- requirements have been mapped,
- architecture has been proposed,
- database has been proposed,
- CMS architecture has been proposed,
- security has been addressed,
- performance has been addressed,
- SEO has been addressed,
- deployment has been addressed,
- costs have been considered,
- risks have been identified,
- implementation phases have been defined,
- open questions have been listed.

Most importantly:

> **No major architectural decision should remain hidden inside implementation code.**

---

# 45. FINAL PROJECT PRINCIPLE

Build SPARTA Sosnová as a real product.

Not as:

- a coding exercise,
- a template,
- a visual mockup,
- a collection of pages.

Build it as:

> **a long-term digital platform for a real football club.**

The final system should make the club look professional, make information easy to access, make administration simple, and create a technical foundation that can grow with SPARTA Sosnová.

---

## Document Status

**Project:** SPARTA Sosnová — Official Web  
**Document:** Codex Master Project Brief  
**Version:** 2.0  
**Status:** Final baseline orchestration brief  
**Current phase:** F0 — Audit & Architecture

### Authoritative project documents

```text
Project_Specification.md
Website_Structure.md
Design_System.md
ADMIN_CMS_SPECIFICATION.md
BRAND_GUIDELINES.md
```

### Next expected output

```text
TECHNICAL_ARCHITECTURE.md
```