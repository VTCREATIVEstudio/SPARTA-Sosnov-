# SPARTA SOSNOVÁ --- WEBSITE STRUCTURE

## Version 1.0 --- Final Website Structure

**Project:** Official website and digital club portal of SPARTA Sosnová  
**Document:** Website Structure  
**Status:** Final baseline structure  
**Purpose:** Define the public website information architecture, sitemap
and page responsibilities

\---

# 1\. Purpose of This Document

This document defines the structure of the public-facing website of
SPARTA Sosnová.

It specifies:

* the sitemap,
* page hierarchy,
* navigation,
* page responsibilities,
* relationships between public pages,
* URL structure,
* major content blocks,
* and the intended information architecture.

This document does **not** define:

* database schema,
* backend architecture,
* authentication,
* CMS implementation,
* technical stack,
* deployment,
* detailed UI styling,
* component implementation.

Those topics belong in the relevant project documentation.

\---

# 2\. Core Information Architecture

The public website should be organized around the following primary
areas:

1. Domů
2. Klub
3. Týmy
4. Zápasy
5. Tabulka
6. Statistiky
7. Novinky
8. Galerie
9. Partneři
10. Kontakt

The navigation should remain concise.

Secondary information should be accessible through relevant contextual
links rather than overcrowding the main navigation.

\---

# 3\. Primary Navigation

Recommended primary navigation:

``` text
DOMŮ
KLUB
TÝMY
ZÁPASY
TABULKA
STATISTIKY
NOVINKY
GALERIE
PARTNEŘI
KONTAKT
```

The exact visual presentation may change during UI design.

The information architecture should remain stable unless a later
approved revision changes it.

\---

# 4\. Global Website Structure

``` text
/
├── klub
│   ├── historie
│   ├── vedeni
│   └── kontakt
│
├── tymy
│   └── \[team-slug]
│
├── hraci
│   └── \[player-slug]
│
├── zapasy
│   ├── \[match-slug]
│   └── archiv
│
├── tabulka
│
├── statistiky
│   ├── hraci
│   └── tymy
│
├── novinky
│   ├── \[article-slug]
│   └── kategorie
│
├── galerie
│   └── \[gallery-slug]
│
├── partneri
│
└── kontakt
```

Homepage remains:

``` text
/
```

\---

# 5\. Homepage

## URL

``` text
/
```

## Purpose

The homepage is the main entry point and information hub.

It should immediately communicate:

* club identity,
* current sporting situation,
* latest activity,
* next important event,
* latest news.

## Recommended content hierarchy

### 5.1 Hero / Club Identity

Potential content:

* SPARTA Sosnová identity,
* strong club imagery,
* headline,
* short message,
* primary call to action.

The hero should establish the visual identity without becoming an
oversized advertisement.

### 5.2 Next Match

Display:

* SPARTA Sosnová,
* opponent,
* date,
* time,
* venue,
* competition,
* team,
* match status.

Provide a link to the match detail page.

### 5.3 Latest Result

Display:

* teams,
* final score,
* date,
* competition,
* venue,
* link to match detail.

### 5.4 Current Standings

Compact standings preview.

Display only the information necessary for quick orientation.

Provide a link to the full standings page.

### 5.5 Latest News

Display selected recent articles.

Recommended information:

* image,
* category,
* title,
* publication date,
* short excerpt.

### 5.6 Upcoming Events

Display selected upcoming club events.

### 5.7 Gallery Preview

Display a small selection of recent or featured galleries.

### 5.8 Partners

Display selected official partners.

### 5.9 Social Media / Community

Provide links to official social channels.

\---

# 6\. Club

## URL

``` text
/klub
```

## Purpose

Present the identity and background of SPARTA Sosnová.

## Main content

* club introduction,
* club identity,
* mission/values where approved,
* general club information,
* important facts.

## Subpages

### 6.1 History

URL:

``` text
/klub/historie
```

Purpose:

Present the history and development of the club.

Potential content:

* important milestones,
* historical events,
* achievements,
* significant seasons,
* historical photographs.

### 6.2 Management

URL:

``` text
/klub/vedeni
```

Purpose:

Present official club leadership and responsible persons.

Potential content:

* name,
* role,
* photograph where appropriate,
* contact information where publicly approved.

### 6.3 Club Contact

URL:

``` text
/klub/kontakt
```

This may either be a dedicated page or redirect/contextual link to
`/kontakt`.

Avoid maintaining duplicate contact information in two independent
places.

\---

# 7\. Teams

## URL

``` text
/tymy
```

## Purpose

Provide an overview of all active club teams.

## Main content

Each team card may display:

* team name,
* category,
* season,
* team image,
* short description,
* next match,
* current position where available.

## Team Detail

URL:

``` text
/tymy/\[team-slug]
```

## Purpose

Provide a complete public profile of a specific team.

## Recommended sections

### Team Header

* team name,
* category,
* season,
* team image.

### Staff

* head coach,
* assistant coach,
* other approved staff.

### Players

List of players belonging to the team.

Each player links to:

``` text
/hraci/\[player-slug]
```

### Next Match

Display the team's next scheduled match.

### Recent Results

Display recent completed matches.

### Schedule

Display upcoming and recent matches for the selected team.

### Standings

Display the relevant competition table where available.

### Statistics

Display team-related statistics where available.

### News

Display articles associated with the team.

\---

# 8\. Players

## URL

``` text
/hraci
```

## Purpose

Provide an overview of club players.

Players should normally be grouped or filterable by team.

## Player List

Possible filters:

* team,
* category,
* position,
* active/inactive status.

The exact filters should only be implemented if useful for the actual
amount of data.

## Player Detail

URL:

``` text
/hraci/\[player-slug]
```

## Recommended content

* player photograph,
* name,
* jersey number,
* position,
* current team,
* short profile,
* season statistics,
* career/club information where approved.

## Related content

Where useful, show:

* upcoming matches,
* recent matches,
* related news.

Do not overload the player profile with data that is not meaningful to
supporters.

\---

# 9\. Matches

## URL

``` text
/zapasy
```

## Purpose

Central hub for match information.

## Main sections

### Upcoming Matches

Display:

* date,
* time,
* home team,
* away team,
* venue,
* competition,
* team,
* match status.

### Recent Results

Display completed matches and scores.

### Match Archive

Provide access to historical matches.

Possible filters:

* team,
* season,
* competition,
* home/away,
* result status.

Filters should be implemented according to the actual data volume.

\---

# 10\. Match Detail

## URL

``` text
/zapasy/\[match-slug]
```

## Purpose

Provide complete information about one match.

## Recommended content hierarchy

### Match Header

* home team,
* away team,
* date,
* time,
* venue,
* competition,
* season,
* match status.

### Score

For completed matches:

* final score,
* half-time score where available.

### Match Information

* venue,
* competition,
* referee information where available,
* attendance where approved,
* additional official information.

### Match Statistics

Only display when data exists.

Possible statistics:

* goals,
* cards,
* substitutions,
* lineups,
* other match statistics.

### Match Report

Link or embedded content from the related article/report where
applicable.

### Related Content

* team,
* players,
* photographs,
* related article,
* gallery.

\---

# 11\. Match Data Principles

Match information should have a single authoritative source.

Do not maintain:

* one result for the match page,
* another result for the homepage,
* another result for the team page.

All public views should derive from the same underlying match data.

\---

# 12\. Standings

## URL

``` text
/tabulka
```

## Purpose

Provide the current competition standings.

## Recommended content

* competition,
* season,
* position,
* team,
* matches,
* wins,
* draws,
* losses,
* goals scored,
* goals conceded,
* goal difference,
* points.

## Filters

Where multiple competitions or teams exist, support:

* season,
* competition,
* team/category.

The page should remain simple if only one competition is currently
relevant.

\---

# 13\. Statistics

## URL

``` text
/statistiky
```

## Purpose

Provide a central statistics area.

The statistics section should be expandable over time.

## Subsections

### Player Statistics

URL:

``` text
/statistiky/hraci
```

Potential statistics:

* appearances,
* starts,
* minutes,
* goals,
* assists,
* yellow cards,
* red cards.

### Team Statistics

URL:

``` text
/statistiky/tymy
```

Potential statistics:

* matches,
* wins,
* draws,
* losses,
* goals scored,
* goals conceded,
* points,
* clean sheets.

## Important rule

Statistics must not be displayed simply for the sake of having a
statistics page.

Only meaningful and reliable data should be presented.

\---

# 14\. News

## URL

``` text
/novinky
```

## Purpose

Central publishing hub for club news.

## Recommended content

* featured article,
* latest articles,
* categories,
* publication dates,
* article thumbnails,
* short excerpts.

## Article Detail

URL:

``` text
/novinky/\[article-slug]
```

## Article content

Recommended structure:

* category,
* title,
* cover image,
* publication date,
* author,
* article body,
* related team,
* related match,
* related gallery,
* related articles,
* social sharing metadata.

\---

# 15\. News Categories

URL:

``` text
/novinky/kategorie/\[category-slug]
```

Possible categories may include:

* A-tým,
* mládež,
* zápasy,
* klub,
* přestupy,
* partneři,
* akce,
* oznámení.

The category system must remain configurable.

Do not hardcode the list permanently into the frontend.

\---

# 16\. Gallery

## URL

``` text
/galerie
```

## Purpose

Present visual content from the club.

## Gallery List

Display:

* cover image,
* title,
* date,
* short description,
* optional related team,
* optional related match.

## Gallery Detail

URL:

``` text
/galerie/\[gallery-slug]
```

Display:

* gallery title,
* date,
* description,
* image grid,
* optional related match/team/article.

Images should open in an accessible lightbox or equivalent viewer.

The implementation should not sacrifice performance for visual effects.

\---

# 17\. Partners

## URL

``` text
/partneri
```

## Purpose

Present official club partners and sponsors.

## Recommended structure

Partners may be grouped by configurable category/tier.

Each partner can display:

* logo,
* name,
* short description,
* website link.

Partner logos should link externally when an official URL is available.

The presentation should give meaningful visibility without making the
page look like an advertisement wall.

\---

# 18\. Contact

## URL

``` text
/kontakt
```

## Purpose

Provide official contact information.

Potential content:

* club name,
* address,
* email,
* phone,
* responsible persons,
* social media,
* venue,
* other official contact channels.

A contact form may be added if technically and operationally justified.

It is not mandatory for the initial MVP.

\---

# 19\. Global Header

The header is present throughout the public website.

It should contain:

* club logo,
* primary navigation,
* mobile navigation trigger,
* optional highlighted CTA,
* optional compact match/status element if appropriate.

The header must remain usable on mobile.

\---

# 20\. Global Footer

The footer should contain:

* club logo,
* short club identity statement,
* primary navigation links,
* important links,
* contact information,
* social media,
* partner-related information where appropriate,
* legal links,
* copyright.

The footer must not become a second oversized navigation system.

\---

# 21\. Global Utility Elements

Potential global elements:

* breadcrumbs on deeper pages,
* page title,
* section heading,
* back navigation where useful,
* social sharing,
* cookie/privacy controls where legally required.

Use only elements that improve navigation.

\---

# 22\. Search

A global search system is **not mandatory for the first MVP**.

It may become useful when the amount of:

* articles,
* players,
* matches,
* galleries

becomes sufficiently large.

If implemented later, search should cover structured public content
rather than arbitrary database fields.

\---

# 23\. Error and Empty States

The website must have defined states for:

* page not found,
* no upcoming matches,
* no previous results,
* no articles,
* no galleries,
* no players,
* unavailable statistics,
* unavailable standings.

Empty states should explain the situation clearly.

Do not display broken-looking empty containers.

\---

# 24\. Loading States

Dynamic sections should have appropriate loading states where necessary.

Avoid unnecessary loading spinners when server rendering or static
generation can provide immediate content.

Loading UI must be consistent with the design system.

\---

# 25\. SEO-Friendly URL Rules

Public URLs should be:

* readable,
* stable,
* descriptive,
* lowercase,
* free from unnecessary parameters.

Preferred examples:

``` text
/novinky/sparta-zvitezila-v-domacim-utkani
/hraci/jan-novak
/tymy/a-tym
/zapasy/sparta-sosnova-vs-souper
```

Avoid exposing internal database IDs where a stable slug can be used.

\---

# 26\. Content Relationships

Public content should be interconnected.

Examples:

### Article → Match

A match report can link to its match detail.

### Article → Team

An article can be associated with a team.

### Article → Gallery

An article can reference a related gallery.

### Match → Team

A match belongs to one or more relevant teams.

### Match → Gallery

A match can have a related photo gallery.

### Player → Team

A player belongs to a team for a defined period/context.

### Team → Players

A team page displays its current players.

### Partner → Club

Partners belong to the club and can be categorized.

These relationships should create useful contextual navigation
throughout the website.

\---

# 27\. Seasonal Structure

The information architecture must be capable of handling multiple
seasons.

Relevant areas may eventually support:

``` text
/tymy/\[team-slug]?season=...
/zapasy?season=...
/tabulka?season=...
/statistiky?season=...
```

The exact URL implementation should be determined during technical
architecture.

The public structure must not assume that the current season is the only
season that will ever exist.

\---

# 28\. Team and Competition Context

Where necessary, pages should clearly communicate:

* team,
* season,
* competition.

Users should never have to guess which team's data they are viewing.

This is especially important for:

* standings,
* statistics,
* matches,
* player lists.

\---

# 29\. Content Priority

The website should prioritize information in this general order:

### Priority 1 --- Immediate football information

* next match,
* latest result,
* current standings.

### Priority 2 --- Current club activity

* latest news,
* upcoming events,
* recent galleries.

### Priority 3 --- Club information

* teams,
* players,
* club information.

### Priority 4 --- Supporting information

* partners,
* historical content,
* additional statistics.

This hierarchy should influence homepage and navigation design.

\---

# 30\. Mobile Navigation

On mobile devices:

* primary navigation should collapse into a dedicated menu,
* important actions should remain easy to access,
* match information should remain readable,
* tables should be responsive,
* cards should not become excessively tall,
* galleries should remain usable,
* forms should be touch-friendly.

Avoid simply shrinking the desktop navigation.

\---

# 31\. Accessibility Structure

Each page should maintain:

* one logical primary page heading,
* semantic sections,
* meaningful link labels,
* keyboard-accessible controls,
* accessible tables,
* accessible image descriptions where relevant.

Interactive components must not depend exclusively on hover.

\---

# 32\. Performance-Oriented Structure

The page architecture should allow:

* server-rendered content where appropriate,
* static generation for stable pages,
* dynamic rendering only where necessary,
* optimized images,
* lazy loading for below-the-fold media,
* minimal client-side JavaScript.

Large galleries and media-heavy pages must be designed with performance
in mind.

\---

# 33\. Public vs Administrative Structure

The public website and administration are separate concerns.

Public:

``` text
/
├── klub
├── tymy
├── hraci
├── zapasy
├── tabulka
├── statistiky
├── novinky
├── galerie
├── partneri
└── kontakt
```

Administration:

``` text
/admin
```

The internal admin structure is defined separately in:

`ADMIN\_CMS\_SPECIFICATION.md`

Do not mix public information architecture with internal CMS navigation.

\---

# 34\. Recommended Admin Boundary

Although administration is outside the scope of this document, the
public website should assume that content will originate from a
centralized administration system.

Public pages should therefore be designed around reusable structured
data rather than manually maintained page-specific content.

\---

# 35\. MVP Public Pages

The first public release should include at minimum:

``` text
/
 /klub
 /tymy
 /tymy/\[team-slug]
 /hraci
 /hraci/\[player-slug]
 /zapasy
 /zapasy/\[match-slug]
 /tabulka
 /statistiky
 /novinky
 /novinky/\[article-slug]
 /galerie
 /galerie/\[gallery-slug]
 /partneri
 /kontakt
```

The following may be deferred if they are not required by the initial
content volume:

* `/statistiky/hraci`
* `/statistiky/tymy`
* `/klub/historie`
* `/klub/vedeni`
* advanced search
* advanced filtering
* extensive historical archives.

\---

# 36\. Navigation Philosophy

The website should always answer three questions quickly:

1. **Co se v klubu děje?**
2. **Kdy a s kým Sparta hraje?**
3. **Kdo Sparta Sosnová je?**

The structure should support these questions without forcing the user
through unnecessary pages.

\---

# 37\. Information Architecture Rules

1. Avoid duplicate information sources.
2. Prefer relationships between content instead of duplicated content.
3. Keep URLs stable.
4. Keep navigation predictable.
5. Do not hide important football information.
6. Do not overload the homepage.
7. Use contextual links between related content.
8. Keep public and admin information architecture separate.
9. Design for multiple teams and seasons.
10. Do not build future features into the navigation unless they have
real content.

\---

# 38\. Out of Scope for This Document

The following are intentionally excluded:

* database tables,
* SQL schema,
* API design,
* authentication,
* authorization,
* CMS implementation,
* component code,
* visual design tokens,
* color values,
* typography specifications,
* hosting,
* deployment,
* CI/CD,
* external integrations.

These belong in other project documents.

\---

# 39\. Document Authority

This document defines the **public information architecture and website
structure**.

It should be treated as the source of truth for:

* public sitemap,
* page responsibilities,
* URL concepts,
* navigation hierarchy,
* public content relationships.

If a technical implementation requires a change to this structure, the
change should be explicitly documented rather than silently introduced.

\---

# 40\. Final Public Sitemap

``` text
SPARTA SOSNOVÁ
│
├── /
│   └── Domů
│
├── /klub
│   ├── Historie
│   └── Vedení
│
├── /tymy
│   └── /\[team-slug]
│
├── /hraci
│   └── /\[player-slug]
│
├── /zapasy
│   ├── /\[match-slug]
│   └── Archiv
│
├── /tabulka
│
├── /statistiky
│   ├── /hraci
│   └── /tymy
│
├── /novinky
│   ├── /\[article-slug]
│   └── /kategorie/\[category-slug]
│
├── /galerie
│   └── /\[gallery-slug]
│
├── /partneri
│
└── /kontakt
```

\---

# 41\. Final Definition

The public website structure is designed around the central idea:

> \*\*SPARTA Sosnová = klub + lidé + fotbal + výsledky + příběhy +
> komunita.\*\*

The website must make these elements naturally interconnected.

The visitor should be able to move from:

**zápasu → týmu → hráčům → článku → galerii**

or from:

**novinky → zápasu → výsledku → tabulce**

without encountering disconnected sections.

The final structure should therefore feel like one coherent club
platform rather than a collection of unrelated pages.

\---

## Document Status

**Project:** SPARTA Sosnová --- Official Web  
**Document:** Website Structure  
**Version:** 1.0  
**Status:** Final baseline  
**Related documents:**

* `Project\_Specification.md`
* `Design\_System.md`
* `ADMIN\_CMS\_SPECIFICATION.md`
* `BRAND\_GUIDELINES.md`
* `TECHNICAL\_ARCHITECTURE.md`

