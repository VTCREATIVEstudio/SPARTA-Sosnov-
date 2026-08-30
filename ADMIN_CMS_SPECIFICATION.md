# SPARTA SOSNOVÁ --- ADMIN & CMS SPECIFICATION

## Version 1.0 --- Final Administration and CMS Specification

**Project:** Official website and digital club portal of SPARTA Sosnová\
**Document:** Admin & CMS Specification\
**Status:** Final baseline specification\
**Purpose:** Define the complete functional scope, structure, workflows
and requirements of the administration system

------------------------------------------------------------------------

# 1. Purpose

This document defines the administration and content-management system
for the official SPARTA Sosnová website.

The administration system must allow authorized club users to maintain
the website without requiring direct access to source code.

The CMS is not intended to be a generic enterprise CMS.

It should be a focused **club management and publishing interface**
designed around the real operational needs of SPARTA Sosnová.

The system should prioritize:

-   simplicity,
-   speed,
-   clarity,
-   reliability,
-   security,
-   structured data,
-   safe content management,
-   and future extensibility.

------------------------------------------------------------------------

# 2. Core Principle

The administration system should follow the principle:

> **One source of truth, one clear workflow, minimum unnecessary
> complexity.**

If information exists as structured data, it should be managed once and
reused throughout the public website.

Examples:

-   a match result entered in the match module must automatically appear
    wherever that match is displayed;
-   a player assigned to a team must automatically appear on the
    relevant team page;
-   an article published through the CMS must automatically become
    available on the public news section;
-   a partner edited in the partner module must update all relevant
    partner displays.

Avoid duplicated manual data entry.

------------------------------------------------------------------------

# 3. Administrative Goals

The CMS must allow authorized users to:

1.  manage club information,
2.  manage teams,
3.  manage players,
4.  manage staff,
5.  manage matches,
6.  manage competitions and seasons,
7.  manage standings where applicable,
8.  manage player/team statistics,
9.  publish articles,
10. manage galleries,
11. manage media,
12. manage partners,
13. manage events,
14. manage public-facing settings,
15. manage selected SEO metadata,
16. manage administrative users and permissions where authorized.

------------------------------------------------------------------------

# 4. Admin URL

The administration system should be isolated from the public website.

Recommended base:

``` text
/admin
```

Possible sections:

``` text
/admin
/admin/dashboard
/admin/articles
/admin/teams
/admin/players
/admin/staff
/admin/matches
/admin/seasons
/admin/competitions
/admin/standings
/admin/statistics
/admin/galleries
/admin/media
/admin/partners
/admin/events
/admin/settings
/admin/users
```

The exact routing may be adjusted during technical architecture.

------------------------------------------------------------------------

# 5. Admin Design Philosophy

The public website and admin interface have different goals.

## Public website

**Brand + emotion + storytelling**

## Administration

**Clarity + speed + control**

The admin UI should therefore be:

-   visually consistent with SPARTA Sosnová,
-   but substantially more functional and restrained,
-   dense enough for efficient work,
-   easy to scan,
-   optimized for desktop,
-   usable on smaller screens where practical.

Avoid decorative elements that slow down administration.

------------------------------------------------------------------------

# 6. Dashboard

## URL

``` text
/admin
```

## Purpose

The dashboard is the operational starting point for administrators.

It should provide a concise overview of the current state of the club
website.

------------------------------------------------------------------------

## 6.1 Dashboard Content

Recommended modules:

### Upcoming Match

Display:

-   team,
-   opponent,
-   date,
-   time,
-   venue,
-   competition,
-   match status.

### Latest Result

Display:

-   team,
-   opponent,
-   score,
-   date,
-   link to detail/edit.

### Recent Articles

Display:

-   title,
-   status,
-   author,
-   publication date,
-   quick edit action.

### Recent Activity

Potential entries:

-   article published,
-   player updated,
-   match result entered,
-   gallery created,
-   partner changed.

### Quick Actions

Examples:

-   New article
-   New match
-   New player
-   New gallery
-   Upload media
-   New event

### System / Content Warnings

Examples:

-   unpublished draft count,
-   missing team information,
-   incomplete match data,
-   failed media processing,
-   other relevant operational warnings.

Do not create fake analytics simply to fill the dashboard.

------------------------------------------------------------------------

# 7. Authentication

The admin system must require authentication.

Unauthenticated visitors must not access administrative content or
operations.

Authentication should preferably use the selected project authentication
provider.

The implementation must support secure:

-   login,
-   logout,
-   session handling,
-   password recovery where applicable,
-   protected routes.

------------------------------------------------------------------------

# 8. Authorization

Authentication and authorization are separate concerns.

The system should support roles.

Recommended initial roles:

### Super Administrator

Full access.

Can:

-   manage all content,
-   manage settings,
-   manage users,
-   manage permissions,
-   perform administrative operations.

### Content Administrator

Can manage:

-   articles,
-   galleries,
-   media,
-   events,
-   selected club content.

### Sports Administrator

Can manage:

-   teams,
-   players,
-   staff,
-   matches,
-   results,
-   standings,
-   statistics.

The exact role model may be simplified if the initial number of
administrators is very small.

The architecture must nevertheless allow additional roles later.

------------------------------------------------------------------------

# 9. Permission Principles

Permissions should be based on capabilities rather than hidden UI
assumptions.

A user who does not have permission to edit a resource must not be able
to perform the operation by manually calling an API endpoint.

Authorization must therefore be enforced server-side and at the
database/security layer where applicable.

------------------------------------------------------------------------

# 10. Admin Navigation

Recommended navigation:

``` text
Dashboard

Obsah
├── Články
├── Galerie
├── Média

Sport
├── Týmy
├── Hráči
├── Realizační týmy
├── Zápasy
├── Sezóny
├── Soutěže
├── Tabulky
└── Statistiky

Klub
├── Informace o klubu
├── Události
└── Partneři

Nastavení
├── Web
├── SEO
├── Sociální sítě
└── Uživatelé
```

The exact navigation may change after technical architecture review.

------------------------------------------------------------------------

# 11. Admin Layout

The admin layout should generally contain:

-   persistent sidebar/navigation,
-   top bar,
-   page title,
-   optional breadcrumbs,
-   primary action,
-   content area.

On smaller screens the sidebar should collapse into an appropriate
mobile navigation.

------------------------------------------------------------------------

# 12. Resource List Pattern

Most admin modules should follow a consistent pattern.

Example:

``` text
Page title
Description
Primary action

Search / Filters

Data table

Pagination

Bulk actions where appropriate
```

Each module should use the same interaction patterns where possible.

------------------------------------------------------------------------

# 13. Resource Detail / Edit Pattern

Recommended structure:

``` text
Page title
Status
Main form
Secondary information
Relationships
SEO
Actions
```

Primary action should be visually obvious.

Destructive actions must be separated from normal save actions.

------------------------------------------------------------------------

# 14. Save Behavior

The system should clearly distinguish:

-   Save
-   Save and publish
-   Save draft
-   Publish
-   Archive
-   Cancel

Do not make important actions ambiguous.

After successful actions, provide clear feedback.

------------------------------------------------------------------------

# 15. Unsaved Changes

Where practical, the system should warn users before leaving a form with
unsaved changes.

This is particularly important for:

-   long articles,
-   match reports,
-   team editing,
-   complex forms.

------------------------------------------------------------------------

# 16. Articles Module

## URL

``` text
/admin/articles
```

## Purpose

Manage public club news and articles.

------------------------------------------------------------------------

## 16.1 Article List

Display:

-   title,
-   category,
-   status,
-   author,
-   publication date,
-   related team,
-   related match,
-   last updated.

Actions:

-   edit,
-   preview,
-   publish,
-   unpublish/archive,
-   delete where permitted.

------------------------------------------------------------------------

# 17. Article Creation

## URL

``` text
/admin/articles/new
```

Fields:

### Required

-   title,
-   body,
-   status.

### Recommended

-   excerpt,
-   cover image,
-   category,
-   author,
-   publication date,
-   related team,
-   related match,
-   related gallery.

### SEO

-   SEO title,
-   meta description,
-   social image where applicable.

------------------------------------------------------------------------

# 18. Article Editor

The article editor must support structured content.

Possible content elements:

-   headings,
-   paragraphs,
-   bold,
-   italic,
-   lists,
-   links,
-   images,
-   quotations,
-   dividers.

Avoid creating a full page-builder system unless a real requirement
emerges.

The editor should prioritize writing quality and predictable rendering.

------------------------------------------------------------------------

# 19. Article Status

Supported states:

``` text
Draft
Published
Archived
```

Potential future states:

``` text
Scheduled
```

Scheduled publishing is not mandatory for the MVP.

------------------------------------------------------------------------

# 20. Article Preview

Administrators should be able to preview an article before publication.

Preview should approximate the actual public presentation.

------------------------------------------------------------------------

# 21. Teams Module

## URL

``` text
/admin/teams
```

## Purpose

Manage all club teams.

------------------------------------------------------------------------

# 22. Team Fields

Potential fields:

-   name,
-   slug,
-   category,
-   season,
-   description,
-   team image,
-   active status,
-   display order,
-   competition,
-   coach,
-   assistant coaches.

The exact schema will be finalized during technical architecture.

------------------------------------------------------------------------

# 23. Team Management

Administrators should be able to:

-   create team,
-   edit team,
-   archive team,
-   assign players,
-   assign staff,
-   assign competition,
-   manage team image,
-   manage team description.

------------------------------------------------------------------------

# 24. Team History

A team should not be permanently tied to only one season.

The architecture must allow historical team data.

A team/category and a seasonal participation should be distinguishable
where necessary.

This prevents historical data from being overwritten when a new season
starts.

------------------------------------------------------------------------

# 25. Players Module

## URL

``` text
/admin/players
```

## Purpose

Manage player profiles.

------------------------------------------------------------------------

# 26. Player Fields

Potential fields:

-   first name,
-   last name,
-   display name,
-   slug,
-   photograph,
-   jersey number,
-   position,
-   current team,
-   biography,
-   active status,
-   display order.

Potential future fields:

-   date of birth,
-   height,
-   preferred foot,
-   nationality,
-   career history.

Only collect and publish personal data that the club has a legitimate
reason and authorization to publish.

------------------------------------------------------------------------

# 27. Player Assignment

Players must be assignable to teams.

The architecture should support changes over time.

Do not simply overwrite a player's historical team information if
historical statistics or seasons depend on it.

------------------------------------------------------------------------

# 28. Player Statistics

Administrators may manage statistics such as:

-   appearances,
-   starts,
-   minutes,
-   goals,
-   assists,
-   yellow cards,
-   red cards,
-   clean sheets where relevant.

The initial implementation should remain focused on reliable data.

Do not create dozens of statistical fields without a real data source.

------------------------------------------------------------------------

# 29. Staff / Coaching Module

## URL

``` text
/admin/staff
```

The system should support staff such as:

-   head coach,
-   assistant coach,
-   goalkeeper coach,
-   team manager,
-   other approved roles.

Staff may be associated with one or more teams depending on the final
data model.

------------------------------------------------------------------------

# 30. Matches Module

## URL

``` text
/admin/matches
```

## Purpose

Manage upcoming, played and historical matches.

This is one of the most important modules in the CMS.

------------------------------------------------------------------------

# 31. Match Creation

Required or expected information:

-   home team,
-   away team,
-   date,
-   time,
-   competition,
-   season,
-   venue,
-   status.

Optional:

-   referee,
-   attendance,
-   notes,
-   external match ID,
-   related gallery,
-   related article.

------------------------------------------------------------------------

# 32. Match Status

Supported states:

``` text
Scheduled
Played
Postponed
Cancelled
Abandoned
```

The status must affect how the match is presented publicly.

------------------------------------------------------------------------

# 33. Match Result

For played matches:

-   home score,
-   away score,
-   half-time score where available,
-   match status.

The result must be entered only once and reused throughout the website.

------------------------------------------------------------------------

# 34. Match Statistics

Optional structured data:

-   goals,
-   assists,
-   cards,
-   substitutions,
-   lineups,
-   attendance,
-   other available official statistics.

The CMS should not require administrators to enter information that the
club does not actually maintain.

------------------------------------------------------------------------

# 35. Match Report Relationship

A match may be connected to an article.

The relationship should allow:

``` text
Match
↕
Match Report / Article
```

This enables visitors to move naturally between result and report.

------------------------------------------------------------------------

# 36. Seasons Module

## URL

``` text
/admin/seasons
```

## Purpose

Manage seasons.

Potential fields:

-   name,
-   start date,
-   end date,
-   active status,
-   archived status.

Examples:

``` text
2026/2027
2027/2028
```

The system must support historical seasons.

------------------------------------------------------------------------

# 37. Competitions Module

## URL

``` text
/admin/competitions
```

Potential fields:

-   competition name,
-   organization,
-   season,
-   category,
-   active status.

The same competition structure may be used across multiple seasons.

------------------------------------------------------------------------

# 38. Standings Module

## URL

``` text
/admin/standings
```

The system should support management of league tables.

Two future strategies should be possible:

### Manual

Administrator enters/updates standings.

### External

Standings may later be synchronized from a sports-data source.

The MVP may use manual management.

------------------------------------------------------------------------

# 39. Standings Editing

If standings are manually maintained, the interface should minimize
errors.

Potential functionality:

-   select competition,
-   select season,
-   edit rows,
-   reorder teams,
-   update statistics,
-   calculate derived values where possible.

Where mathematically derivable, values such as:

``` text
goal difference
points
```

should preferably be calculated rather than repeatedly entered manually.

------------------------------------------------------------------------

# 40. Statistics Module

## URL

``` text
/admin/statistics
```

The module should provide structured statistics management.

It may include:

-   player statistics,
-   team statistics,
-   season statistics,
-   match statistics.

The interface should be designed around actual data requirements.

Avoid building a generalized analytics platform.

------------------------------------------------------------------------

# 41. Gallery Module

## URL

``` text
/admin/galleries
```

## Purpose

Create and manage photo albums.

------------------------------------------------------------------------

# 42. Gallery Fields

Potential fields:

-   title,
-   slug,
-   description,
-   cover image,
-   date,
-   related team,
-   related match,
-   publication status.

------------------------------------------------------------------------

# 43. Gallery Image Management

Administrators should be able to:

-   upload images,
-   select existing media,
-   reorder images,
-   remove images from gallery,
-   set cover image,
-   add alt text where appropriate.

Bulk upload should be supported if practical.

------------------------------------------------------------------------

# 44. Media Library

## URL

``` text
/admin/media
```

## Purpose

Provide centralized media management.

------------------------------------------------------------------------

# 45. Media Library Requirements

The media library should allow:

-   upload,
-   preview,
-   search,
-   filter,
-   reuse,
-   metadata editing,
-   deletion where safe.

Potential metadata:

-   filename,
-   title,
-   alt text,
-   description,
-   upload date,
-   file type,
-   dimensions,
-   usage references.

------------------------------------------------------------------------

# 46. Media Safety

Deleting media that is currently referenced by public content should not
silently break that content.

The system should either:

-   prevent deletion,
-   warn clearly,
-   or provide a safe replacement/reference workflow.

------------------------------------------------------------------------

# 47. Image Processing

Uploaded images should be processed appropriately for web use.

Potential processing:

-   optimization,
-   thumbnails,
-   responsive sizes,
-   format conversion.

The public website should not unnecessarily serve original
high-resolution files.

------------------------------------------------------------------------

# 48. Partner Module

## URL

``` text
/admin/partners
```

## Purpose

Manage sponsors and partners.

------------------------------------------------------------------------

# 49. Partner Fields

Potential fields:

-   name,
-   logo,
-   website,
-   description,
-   category,
-   display priority,
-   active status.

------------------------------------------------------------------------

# 50. Partner Ordering

Administrators should be able to define display order.

Do not rely solely on alphabetical ordering.

The order may represent:

-   partnership tier,
-   importance,
-   sponsorship agreement,
-   presentation preference.

------------------------------------------------------------------------

# 51. Events Module

## URL

``` text
/admin/events
```

## Purpose

Manage general club events.

Potential fields:

-   title,
-   description,
-   date,
-   time,
-   venue,
-   category,
-   image,
-   status,
-   related team.

Matches should remain managed in the match module rather than duplicated
as generic events.

------------------------------------------------------------------------

# 52. Club Information Module

## URL

``` text
/admin/settings/club
```

Manage:

-   club name,
-   short description,
-   long description,
-   contact information,
-   address,
-   email,
-   phone,
-   social media,
-   official links.

Global club information should be stored centrally.

------------------------------------------------------------------------

# 53. Website Settings

## URL

``` text
/admin/settings
```

Potential settings:

-   site title,
-   default description,
-   default social image,
-   favicon,
-   contact information,
-   social links,
-   default SEO settings,
-   selected homepage configuration.

Avoid turning this into an uncontrolled collection of miscellaneous
settings.

------------------------------------------------------------------------

# 54. Homepage Management

The homepage should not require a complex page builder.

Where configurable content is necessary, use controlled settings such
as:

-   featured article,
-   featured gallery,
-   featured partner,
-   selected team,
-   hero content.

Avoid allowing administrators to freely rearrange every pixel of the
homepage.

The design should remain controlled by the design system.

------------------------------------------------------------------------

# 55. SEO Management

Selected public pages should support editable SEO metadata.

Potential fields:

-   SEO title,
-   meta description,
-   canonical URL,
-   social image,
-   indexing status.

Default values should be generated automatically when custom values are
not provided.

------------------------------------------------------------------------

# 56. User Management

## URL

``` text
/admin/users
```

Only authorized administrators should access this section.

Potential actions:

-   invite user,
-   assign role,
-   deactivate user,
-   change permissions,
-   review account status.

Password management should preferably be delegated to the authentication
provider.

------------------------------------------------------------------------

# 57. Audit Trail

An audit mechanism is recommended.

Important administrative actions may be recorded:

-   login,
-   article publication,
-   match result modification,
-   player changes,
-   deletion,
-   settings changes,
-   user/permission changes.

The exact audit scope can be determined during technical architecture.

------------------------------------------------------------------------

# 58. Delete vs Archive

The CMS should distinguish between:

### Delete

Permanent removal.

Use carefully.

### Archive

Content is retained but no longer active/public.

Archiving is preferred for:

-   old players,
-   teams,
-   seasons,
-   articles,
-   events,
-   partners,
-   historical data.

Historical sports data should not be casually deleted.

------------------------------------------------------------------------

# 59. Slugs

Public content that uses slugs should have predictable slug management.

Examples:

``` text
a-tym
jan-novak
sparta-sosnova-vs-souper
sparta-porazila-soupere
```

If a published slug changes, the system should consider URL redirects
where technically appropriate.

------------------------------------------------------------------------

# 60. Validation

All admin forms must validate data.

Validation should exist:

-   client-side for usability,
-   server-side for security and integrity.

Examples:

-   required fields,
-   valid dates,
-   valid URLs,
-   valid scores,
-   valid email addresses,
-   valid image types,
-   file-size limits.

------------------------------------------------------------------------

# 61. Error Handling

Errors should be:

-   understandable,
-   actionable,
-   localized appropriately,
-   non-destructive.

Avoid generic messages such as:

``` text
Something went wrong.
```

when a useful explanation is available.

------------------------------------------------------------------------

# 62. Success Feedback

After successful actions, show clear confirmation.

Examples:

``` text
Článek byl uložen.
```

``` text
Výsledek zápasu byl aktualizován.
```

``` text
Hráč byl přidán do týmu.
```

Feedback should not interrupt the workflow unnecessarily.

------------------------------------------------------------------------

# 63. Confirmation Dialogs

Confirmation should be required for destructive or high-impact
operations.

Examples:

-   permanent deletion,
-   removal of media,
-   user deactivation,
-   destructive data changes.

Do not ask for confirmation for every normal save action.

------------------------------------------------------------------------

# 64. Bulk Operations

Bulk actions may be useful for:

-   articles,
-   media,
-   galleries,
-   partners,
-   players.

Potential actions:

-   archive,
-   publish,
-   delete,
-   assign category,
-   reorder.

Bulk operations must include clear confirmation when destructive.

------------------------------------------------------------------------

# 65. Search and Filtering

Admin lists should support search/filtering where useful.

Examples:

### Articles

-   title,
-   category,
-   status,
-   date.

### Players

-   name,
-   team,
-   position,
-   status.

### Matches

-   team,
-   season,
-   competition,
-   status,
-   date.

### Media

-   filename,
-   type,
-   date.

Do not add complex filters merely because the UI supports them.

------------------------------------------------------------------------

# 66. Pagination

Large lists should use pagination or efficient loading.

Especially:

-   articles,
-   matches,
-   media,
-   players.

Avoid loading thousands of records into the browser unnecessarily.

------------------------------------------------------------------------

# 67. Sorting

Tables should allow relevant sorting.

Examples:

-   date,
-   name,
-   status,
-   display order.

Sorting must be predictable.

------------------------------------------------------------------------

# 68. Preview

Where practical, administrators should be able to preview public content
before publishing.

Priority:

1.  articles,
2.  galleries,
3.  team profiles,
4.  player profiles.

------------------------------------------------------------------------

# 69. Publishing Workflow

Recommended article workflow:

``` text
Create
↓
Draft
↓
Edit
↓
Preview
↓
Publish
↓
Update / Archive
```

The workflow should remain simple.

------------------------------------------------------------------------

# 70. Match Workflow

Recommended match workflow:

``` text
Create fixture
↓
Scheduled
↓
Match played
↓
Enter result
↓
Add statistics/report/media
↓
Publish complete information
```

The system should not require every optional step.

------------------------------------------------------------------------

# 71. Player Workflow

Recommended:

``` text
Create player
↓
Assign team
↓
Add profile/photo
↓
Publish
↓
Update during season
↓
Archive or transfer contextually
```

Historical information should remain recoverable.

------------------------------------------------------------------------

# 72. Gallery Workflow

Recommended:

``` text
Create gallery
↓
Upload/select images
↓
Set cover
↓
Order images
↓
Add metadata
↓
Publish
```

------------------------------------------------------------------------

# 73. Partner Workflow

Recommended:

``` text
Create partner
↓
Upload logo
↓
Add URL/category
↓
Set priority
↓
Activate
```

------------------------------------------------------------------------

# 74. Data Integrity

The CMS must protect relationships.

Examples:

-   a player cannot be assigned to a nonexistent team;
-   a match cannot reference nonexistent teams;
-   an article cannot reference a deleted match without a clear handling
    strategy;
-   a gallery cannot reference missing media;
-   deleting a team must not silently destroy historical match data.

Use database constraints and application-level validation.

------------------------------------------------------------------------

# 75. Historical Data

The system must preserve historical club information where appropriate.

Important examples:

-   previous seasons,
-   old matches,
-   former players,
-   former teams,
-   previous standings,
-   historical articles,
-   old galleries.

Historical content should not disappear simply because it is no longer
current.

------------------------------------------------------------------------

# 76. Localization

The initial CMS language should be Czech.

User-facing labels should use consistent Czech terminology.

Technical implementation should allow future localization if needed, but
multilingual support is not required for the initial MVP.

------------------------------------------------------------------------

# 77. Accessibility

The admin interface must support:

-   keyboard navigation,
-   visible focus,
-   readable labels,
-   accessible forms,
-   adequate contrast,
-   accessible error messages.

Admin productivity must not come at the expense of basic accessibility.

------------------------------------------------------------------------

# 78. Responsive Admin

The primary target for administration is desktop.

However, the admin should remain usable on tablets and smaller screens
for common actions.

Mobile should not necessarily provide every advanced desktop workflow.

------------------------------------------------------------------------

# 79. Security Requirements

The CMS must enforce:

-   authenticated access,
-   role-based authorization,
-   server-side authorization,
-   secure sessions,
-   protected routes,
-   database access policies,
-   secure media upload,
-   file-type restrictions,
-   file-size limits,
-   input validation,
-   CSRF protection where applicable,
-   safe handling of secrets.

------------------------------------------------------------------------

# 80. Database Security

If Supabase is used, Row Level Security must be designed deliberately.

Do not rely only on hiding UI controls.

A user who cannot edit an object in the UI must also be unable to modify
it through direct requests.

------------------------------------------------------------------------

# 81. Media Security

Media uploads must validate:

-   file type,
-   file size,
-   filename handling,
-   storage path,
-   authorization.

Do not allow arbitrary executable files to be uploaded into public
storage.

------------------------------------------------------------------------

# 82. Performance

The admin must remain responsive even as content grows.

Consider:

-   pagination,
-   server-side filtering,
-   efficient queries,
-   lazy loading,
-   optimized media previews,
-   avoiding unnecessary client-side state.

------------------------------------------------------------------------

# 83. Notifications

The CMS may provide lightweight notifications for:

-   successful saves,
-   publishing,
-   errors,
-   important warnings.

Do not build a complex notification center unless needed.

------------------------------------------------------------------------

# 84. Dashboard Analytics

Advanced analytics are not part of the initial CMS.

Possible future metrics:

-   page views,
-   article performance,
-   referral sources,
-   social performance.

If analytics are added later, they should not complicate core club
administration.

------------------------------------------------------------------------

# 85. External Integrations

The architecture should allow future integration with:

-   football competition data,
-   sports statistics,
-   social networks,
-   Google services,
-   email services,
-   analytics.

External integrations should not be mandatory for the initial MVP.

------------------------------------------------------------------------

# 86. API / Data Layer Principle

The CMS should interact with the same authoritative data layer used by
the public website.

Do not create separate disconnected data stores for:

-   public pages,
-   admin pages,
-   match results,
-   statistics.

------------------------------------------------------------------------

# 87. Content Reuse

Content should be reusable.

Examples:

A player profile can appear on:

-   players page,
-   team page,
-   match lineup,
-   statistics page,
-   article references.

A match can appear on:

-   homepage,
-   team page,
-   matches page,
-   match detail,
-   article,
-   related gallery.

------------------------------------------------------------------------

# 88. Homepage Content Rules

The CMS should allow limited editorial control over homepage highlights.

Possible controls:

-   featured article,
-   featured gallery,
-   highlighted event,
-   selected partner.

However, the homepage structure itself should remain controlled by the
frontend design system.

Do not build a free-form drag-and-drop page builder for the MVP.

------------------------------------------------------------------------

# 89. Admin Auditability

Important data changes should be traceable where practical.

Especially:

-   match scores,
-   player transfers,
-   publication status,
-   user roles,
-   settings.

The level of audit detail should be proportional to project size.

------------------------------------------------------------------------

# 90. Backup Considerations

The system must have a reliable backup strategy for:

-   database,
-   important media,
-   configuration.

Backup requirements should be finalized with the infrastructure
architecture.

------------------------------------------------------------------------

# 91. Recovery

The project should have a documented recovery strategy.

At minimum, the technical architecture should define:

-   how database data can be restored,
-   how media can be restored,
-   how production configuration can be reconstructed.

------------------------------------------------------------------------

# 92. Admin Content Model

The CMS should conceptually manage these domains:

``` text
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

The final database entities and relationships must be determined during
technical architecture.

This list is a functional model, not a mandatory SQL schema.

------------------------------------------------------------------------

# 93. Admin Module Priority

## Tier 1 --- Essential

-   Dashboard
-   Articles
-   Teams
-   Players
-   Matches
-   Media
-   Galleries
-   Partners
-   Club settings

## Tier 2 --- Important

-   Seasons
-   Competitions
-   Standings
-   Statistics
-   Staff
-   Events

## Tier 3 --- Future

-   advanced scheduling,
-   automated data synchronization,
-   advanced analytics,
-   advanced user roles,
-   bulk automation,
-   external publishing integrations.

------------------------------------------------------------------------

# 94. MVP CMS

The initial production CMS should provide at minimum:

``` text
Dashboard
Articles
Teams
Players
Matches
Media
Galleries
Partners
Club Settings
Authentication
Authorization
```

If the project requires it, the following should also be included in the
MVP:

``` text
Seasons
Competitions
Standings
Statistics
Staff
Events
```

The final MVP boundary should be confirmed after technical architecture
and real content requirements are reviewed.

------------------------------------------------------------------------

# 95. Admin Quality Standard

Every admin module should answer:

### Can I find what I need quickly?

### Can I understand the current state?

### Can I make the change safely?

### Can I undo/archive where appropriate?

### Will the public website update correctly?

### Will my action preserve historical data?

### Is the workflow understandable without technical knowledge?

If the answer is no, the module requires redesign.

------------------------------------------------------------------------

# 96. What the CMS Must Not Become

The CMS should not become:

-   a generic enterprise CMS,
-   a complex page builder,
-   an ERP,
-   a social network,
-   a full CRM,
-   a full sports analytics platform,
-   a complicated workflow engine.

The CMS exists to make running the SPARTA Sosnová website simple.

------------------------------------------------------------------------

# 97. Relationship to Public Website

The CMS must directly support the public website defined in:

`Website_Structure.md`

Every major public dynamic section should have a clear administrative
source.

Example:

``` text
Public homepage
    ↓
CMS-managed content
    ↓
Structured data
```

The public site should not contain duplicate manually maintained
versions of CMS data.

------------------------------------------------------------------------

# 98. Relationship to Design System

The admin interface should follow:

`Design_System.md`

but should adapt the design language for productivity.

Use:

-   the same color tokens,
-   typography,
-   spacing,
-   component logic,
-   accessibility principles.

Do not copy public decorative patterns into the admin.

------------------------------------------------------------------------

# 99. Relationship to Project Specification

This document implements the administration requirements defined by:

`Project_Specification.md`

If requirements conflict, the newer approved project decision takes
precedence.

Conflicts should be explicitly reported.

------------------------------------------------------------------------

# 100. First Technical Architecture Task

Before implementing the CMS, Codex must analyze this specification and
produce:

1.  final admin module architecture,
2.  role and permission model,
3.  database entity model,
4.  entity relationships,
5.  CRUD requirements,
6.  validation strategy,
7.  media architecture,
8.  authentication architecture,
9.  authorization architecture,
10. audit strategy,
11. backup considerations,
12. implementation roadmap.

Do not immediately generate the entire CMS.

The architecture should be reviewed before major implementation begins.

------------------------------------------------------------------------

# 101. Final Definition

The SPARTA Sosnová CMS should be:

> **A focused, secure and practical administration system that allows
> the club to manage its website, football data, media and
> communications from one place without requiring programming
> knowledge.**

The guiding philosophy is:

**Less administration. More football.**

The system should make it easier for the club to publish, maintain and
present what is actually happening around SPARTA Sosnová.

------------------------------------------------------------------------

## Document Status

**Project:** SPARTA Sosnová --- Official Web\
**Document:** Admin & CMS Specification\
**Version:** 1.0\
**Status:** Final baseline\
**Related documents:**

-   `Project_Specification.md`
-   `Website_Structure.md`
-   `Design_System.md`
-   `BRAND_GUIDELINES.md`
-   `TECHNICAL_ARCHITECTURE.md`
