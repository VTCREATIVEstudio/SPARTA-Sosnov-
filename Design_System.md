# SPARTA SOSNOVÁ --- DESIGN SYSTEM

## Version 1.0 --- Final Design System

**Project:** Official website and digital club portal of SPARTA Sosnová\
**Document:** Design System\
**Status:** Final baseline design system\
**Purpose:** Define the visual language, UI principles, design tokens
and reusable interface rules for the SPARTA Sosnová website

------------------------------------------------------------------------

# 1. Purpose

This document defines the visual and interaction language of the SPARTA
Sosnová website.

It establishes:

-   brand expression,
-   color system,
-   typography,
-   spacing,
-   layout,
-   responsive behavior,
-   visual hierarchy,
-   UI components,
-   interaction principles,
-   imagery,
-   iconography,
-   accessibility,
-   animation,
-   and design quality standards.

The purpose is to ensure that the website feels like **one coherent club
platform**, even as new pages and features are added.

This document does not define:

-   database architecture,
-   API architecture,
-   authentication,
-   CMS logic,
-   deployment,
-   business logic.

Those areas belong in the technical and CMS documentation.

------------------------------------------------------------------------

# 2. Design Vision

The SPARTA Sosnová website should communicate:

-   strength,
-   football,
-   ambition,
-   identity,
-   local community,
-   competitiveness,
-   pride,
-   professionalism,
-   modernity.

The visual language should feel:

**strong, dark, athletic, premium, energetic and authentic.**

It should not feel:

-   generic,
-   corporate,
-   childish,
-   overly futuristic,
-   template-driven,
-   overloaded with effects,
-   or like an automatically generated AI website.

------------------------------------------------------------------------

# 3. Core Design Principle

The design should follow one central principle:

> **Strong identity, controlled energy.**

SPARTA Sosnová should have a recognizable visual character, but the
interface must remain usable.

Visual impact must never compromise:

-   readability,
-   navigation,
-   accessibility,
-   performance,
-   content hierarchy.

------------------------------------------------------------------------

# 4. Brand Expression

The primary visual direction is based on:

-   black,
-   gold,
-   white,
-   controlled neutral tones for functional UI.

For the public MVP, the authoritative club palette is Black `#080808`,
Gold `#D4AF37` and functional White `#FFFFFF`. Red is not an approved
public-MVP brand color without a new explicit owner decision.

The website should be predominantly dark in its strongest brand moments,
with gold used as a high-value accent.

Gold should communicate:

-   importance,
-   achievement,
-   premium quality,
-   highlights,
-   active states.

It should not be used everywhere.

------------------------------------------------------------------------

# 5. Color System

## 5.1 Primary Brand Color --- Black

Black is the dominant foundation.

Conceptual role:

-   background,
-   navigation,
-   hero sections,
-   strong visual blocks,
-   premium surfaces.

Suggested base:

``` text
Brand Black
#080808
```

This is the authoritative digital brand-black value.

------------------------------------------------------------------------

## 5.2 Secondary Black / Dark Surface

Used for separation between dark sections.

``` text
Dark Surface
#111111
```

Use for:

-   cards,
-   panels,
-   secondary navigation,
-   content blocks.

------------------------------------------------------------------------

## 5.3 Elevated Surface

Used for surfaces that need to appear visually above the base
background.

``` text
Elevated Surface
#181818
```

Use sparingly.

------------------------------------------------------------------------

## 5.4 Primary Gold

Gold is the main accent color.

Suggested base:

``` text
Club Gold
#D4AF37
```

Gold should be used for:

-   primary accents,
-   active navigation,
-   key statistics,
-   important labels,
-   borders,
-   selected states,
-   premium visual highlights.

Avoid using gold as the background of large text-heavy areas.

------------------------------------------------------------------------

## 5.5 Light Gold

Used for subtle highlights.

``` text
Light Gold
#E7CC73
```

Possible uses:

-   hover states,
-   secondary highlights,
-   subtle gradients,
-   decorative elements.

------------------------------------------------------------------------

## 5.6 White

``` text
White
#FFFFFF
```

Used primarily for:

-   main text,
-   strong headings,
-   icons,
-   high-contrast UI.

------------------------------------------------------------------------

## 5.7 Primary Text

``` text
Text Primary
#FFFFFF
```

Preferred for most body text on dark surfaces.

------------------------------------------------------------------------

## 5.8 Secondary Text

``` text
Text Secondary
#B8B8B8
```

Used for:

-   metadata,
-   descriptions,
-   secondary information,
-   timestamps.

------------------------------------------------------------------------

## 5.9 Muted Text

``` text
Text Muted
#777777
```

Use only for genuinely low-priority information.

Do not use muted gray for essential content.

------------------------------------------------------------------------

## 5.10 Borders

Primary border:

``` text
Border
#2A2A2A
```

Subtle border:

``` text
Border Subtle
#202020
```

Gold borders should be reserved for selected or important elements.

------------------------------------------------------------------------

## 5.11 Semantic Colors

Semantic colors should be used consistently.

### Success

Used for:

-   successful actions,
-   confirmed states,
-   positive status.

### Warning

Used for:

-   warnings,
-   postponed events,
-   attention states.

### Error

Used for:

-   validation errors,
-   failed operations,
-   destructive warnings.

### Info

Used for:

-   informational notices,
-   neutral system messages.

Exact semantic color values should be selected to preserve sufficient
contrast against the dark UI.

------------------------------------------------------------------------

# 6. Color Usage Rules

## Rule 1

Black should dominate.

## Rule 2

Gold should attract attention, not fill every component.

## Rule 3

White should carry the main information.

## Rule 4

Gray should establish hierarchy, not hide content.

## Rule 5

Semantic colors must not replace the brand color system.

## Rule 6

Do not introduce arbitrary colors into individual components.

## Rule 7

All colors must be represented through design tokens.

------------------------------------------------------------------------

# 7. Typography

Typography must be:

-   strong,
-   modern,
-   readable,
-   athletic,
-   professional.

The system should preferably use a contemporary sans-serif typeface.

The final font selection should prioritize:

1.  readability,
2.  Czech/Latin language support,
3.  availability,
4.  performance,
5.  visual character.

A recommended initial direction is:

``` text
Primary Font:
Inter
```

Alternative display font may be introduced only if it clearly
strengthens the brand without creating inconsistency.

Avoid using too many font families.

------------------------------------------------------------------------

# 8. Typography Hierarchy

Recommended hierarchy:

``` text
Display
H1
H2
H3
H4
Body Large
Body
Body Small
Caption
Label
```

------------------------------------------------------------------------

# 9. Display Typography

Used primarily for:

-   hero headlines,
-   major campaign statements,
-   major match scores,
-   exceptional club moments.

Characteristics:

-   large,
-   bold,
-   compact,
-   high visual impact.

Do not use display typography for ordinary content.

------------------------------------------------------------------------

# 10. Headings

Headings should create clear hierarchy.

Recommended weight:

``` text
H1: 700–800
H2: 700–800
H3: 600–700
H4: 600
```

Exact sizes should be implemented as responsive tokens rather than fixed
values on every viewport.

------------------------------------------------------------------------

# 11. Body Text

Body text should prioritize readability.

Recommended:

``` text
Weight: 400–500
Line height: approximately 1.5–1.7
```

Avoid overly narrow text columns.

------------------------------------------------------------------------

# 12. Labels and Metadata

Labels such as:

-   date,
-   competition,
-   team,
-   category,
-   status

should be visually secondary but easy to scan.

Use:

-   smaller type,
-   medium weight,
-   muted color,
-   uppercase only when it improves hierarchy.

Do not turn every label into uppercase decorative typography.

------------------------------------------------------------------------

# 13. Numbers and Scores

Football scores require strong visual hierarchy.

Important numeric information may use:

-   heavier font weight,
-   larger size,
-   tabular numerals where supported.

Examples:

-   4 : 2
-   12 bodů
-   3.  místo

Numbers should remain highly readable on mobile.

------------------------------------------------------------------------

# 14. Spacing System

Use a consistent spacing scale.

Base unit:

``` text
4px
```

Recommended scale:

``` text
4
8
12
16
24
32
40
48
64
80
96
128
```

The system should use spacing tokens instead of arbitrary values.

------------------------------------------------------------------------

# 15. Layout Grid

The website should use a consistent responsive grid.

Recommended desktop principle:

-   centered content container,
-   maximum readable width,
-   flexible columns,
-   consistent gutters.

Suggested maximum content width:

``` text
1200–1320px
```

The exact value should be selected during implementation based on
content density and visual testing.

------------------------------------------------------------------------

# 16. Page Width

Full-width sections may be used for:

-   hero areas,
-   major club statements,
-   large imagery,
-   selected campaign sections.

Content-heavy areas should remain constrained.

Avoid unnecessarily wide text blocks.

------------------------------------------------------------------------

# 17. Responsive Breakpoints

The system should be designed around content-driven breakpoints.

Suggested baseline:

``` text
Mobile: < 640px
Tablet: 640–1023px
Desktop: 1024–1279px
Large Desktop: 1280px+
```

These are implementation guidelines rather than absolute design
restrictions.

Components should adapt based on available space.

------------------------------------------------------------------------

# 18. Mobile-First Principle

Every component must be considered first in its mobile form.

Mobile design must not be an afterthought.

Prioritize:

-   readable typography,
-   touch targets,
-   clear hierarchy,
-   simple navigation,
-   compact cards,
-   horizontally scrollable tables where necessary.

------------------------------------------------------------------------

# 19. Touch Targets

Interactive elements should have sufficiently large touch targets.

Target approximately:

``` text
44 × 44px minimum
```

where practical.

Avoid tiny icon-only controls without adequate clickable area.

------------------------------------------------------------------------

# 20. Border Radius

The visual language should use restrained rounding.

Suggested scale:

``` text
Small: 4px
Medium: 8px
Large: 12px
XL: 16px
```

Do not make every component heavily rounded.

The brand should feel athletic and structured rather than playful.

------------------------------------------------------------------------

# 21. Borders and Dividers

Borders should be subtle.

Use borders primarily to:

-   separate content,
-   define cards,
-   structure tables,
-   indicate states.

Avoid decorative borders around every section.

Gold borders should be reserved for:

-   selected items,
-   highlighted cards,
-   important actions,
-   special club content.

------------------------------------------------------------------------

# 22. Shadows

Shadows should be restrained.

Prefer:

-   subtle elevation,
-   surface contrast,
-   border contrast.

Avoid:

-   large glowing shadows,
-   excessive neon effects,
-   unrealistic 3D depth.

------------------------------------------------------------------------

# 23. Gradients

Gradients may be used selectively.

Appropriate uses:

-   hero overlays,
-   image readability,
-   subtle background transitions,
-   gold accent effects.

Do not use gradients as decoration without functional or compositional
purpose.

------------------------------------------------------------------------

# 24. Hero Sections

Hero sections are major brand moments.

A hero may combine:

-   strong football imagery,
-   dark overlay,
-   club logo,
-   large headline,
-   short supporting message,
-   CTA.

The image must remain secondary to the message.

Text must remain readable under all supported image conditions.

------------------------------------------------------------------------

# 25. Cards

Cards are a primary structural pattern.

Use cards for:

-   players,
-   teams,
-   matches,
-   news,
-   galleries,
-   partners,
-   events.

A card should have:

1.  clear hierarchy,
2.  meaningful information,
3.  predictable interaction,
4.  consistent spacing.

Do not put every piece of content into a card.

------------------------------------------------------------------------

# 26. Player Card

Player cards should emphasize:

-   player image,
-   player name,
-   number,
-   position,
-   team.

Optional secondary data may be included.

The card should visually prioritize the player rather than statistics.

------------------------------------------------------------------------

# 27. Team Card

Team cards should emphasize:

-   team identity,
-   team name,
-   category,
-   season,
-   optional next match.

Use team imagery when available.

------------------------------------------------------------------------

# 28. Match Card

Match cards should prioritize:

1.  team identities,
2.  date/time,
3.  score or match status,
4.  venue.

The score must be the most visually prominent element for completed
matches.

------------------------------------------------------------------------

# 29. News Card

News cards should contain:

-   image,
-   category,
-   title,
-   date,
-   optional excerpt.

The title must remain readable at all responsive sizes.

------------------------------------------------------------------------

# 30. Gallery Card

Gallery cards should emphasize imagery.

Recommended:

-   large image,
-   title,
-   date,
-   optional image count.

Avoid excessive text.

------------------------------------------------------------------------

# 31. Partner Card

Partner presentation should be clean and respectful.

Use:

-   logo,
-   partner name,
-   optional category,
-   optional short description.

Do not distort partner logos.

Maintain adequate whitespace.

------------------------------------------------------------------------

# 32. Buttons

Buttons should have a clear hierarchy.

Recommended types:

### Primary

Used for the most important action.

Visual direction:

-   gold background,
-   dark text,
-   strong contrast.

### Secondary

Used for important but non-primary actions.

Visual direction:

-   transparent/dark surface,
-   light border,
-   light text.

### Ghost

Used for low-emphasis actions.

### Destructive

Used for irreversible administrative actions.

Public website should use destructive buttons sparingly.

------------------------------------------------------------------------

# 33. Button Rules

Buttons should:

-   have clear labels,
-   use action-oriented language,
-   maintain consistent height,
-   provide visible hover/focus states,
-   remain usable on touch devices.

Avoid vague labels such as:

-   "Klikni"
-   "Více"

Prefer:

-   "Zobrazit zápas"
-   "Číst celý článek"
-   "Zobrazit tým"

------------------------------------------------------------------------

# 34. Links

Text links should be recognizable.

Avoid relying exclusively on color.

Use:

-   hover,
-   underline where appropriate,
-   movement or icon where helpful.

Links should never be visually confused with normal body text.

------------------------------------------------------------------------

# 35. Navigation

Primary navigation should be:

-   simple,
-   stable,
-   highly readable.

Desktop:

-   logo,
-   primary navigation,
-   optional highlighted action.

Mobile:

-   logo,
-   menu trigger,
-   optional important shortcut.

Avoid oversized navigation systems.

------------------------------------------------------------------------

# 36. Active Navigation

The current section should be clearly identifiable.

Possible indicators:

-   gold text,
-   gold underline,
-   gold accent,
-   subtle background.

Do not rely on color alone where accessibility is affected.

------------------------------------------------------------------------

# 37. Breadcrumbs

Breadcrumbs are recommended for deeper pages.

Example:

``` text
Domů / Týmy / A-tým
```

They should be:

-   compact,
-   secondary,
-   easy to understand.

------------------------------------------------------------------------

# 38. Tables

Tables are important for:

-   standings,
-   statistics,
-   match information.

Tables must prioritize readability.

On mobile:

-   use responsive table layouts,
-   horizontal scrolling where necessary,
-   or convert rows into appropriate cards when this provides a better
    experience.

Do not squeeze ten columns into a narrow mobile screen.

------------------------------------------------------------------------

# 39. Standings Table

The standings table should emphasize:

-   position,
-   team,
-   points.

Secondary statistics should be visually lighter.

The current SPARTA Sosnová row should be clearly identifiable without
using excessive decoration.

------------------------------------------------------------------------

# 40. Match Detail Layout

Match detail pages should have strong visual hierarchy.

Recommended order:

1.  competition / status,
2.  teams,
3.  score,
4.  date/time,
5.  venue,
6.  additional match data,
7.  statistics,
8.  report,
9.  related media.

The page should immediately answer:

**Who played? When? Where? What was the result?**

------------------------------------------------------------------------

# 41. Player Detail Layout

Recommended order:

1.  player image,
2.  name,
3.  number / position,
4.  team,
5.  profile,
6.  statistics,
7.  related content.

Do not make statistics dominate the identity of the player.

------------------------------------------------------------------------

# 42. Team Detail Layout

Recommended order:

1.  team identity,
2.  next match,
3.  recent results,
4.  squad,
5.  standings,
6.  statistics,
7.  news.

The exact order may be adapted according to content availability.

------------------------------------------------------------------------

# 43. Article Layout

Article pages should prioritize reading.

Recommended:

1.  category,
2.  title,
3.  date,
4.  cover image,
5.  article body,
6.  related match/team,
7.  gallery,
8.  related articles.

Avoid excessive sidebars on mobile.

------------------------------------------------------------------------

# 44. Gallery Layout

Gallery pages should prioritize photography.

Use:

-   responsive image grid,
-   consistent aspect handling,
-   lazy loading,
-   accessible image viewer.

Do not crop images aggressively if doing so destroys important
photographic content.

------------------------------------------------------------------------

# 45. Forms

Forms should be:

-   simple,
-   clearly labeled,
-   grouped logically,
-   validated,
-   accessible.

Every field should have a visible label.

Placeholder text must not be the only label.

Error messages should explain how to fix the problem.

------------------------------------------------------------------------

# 46. Admin Interface Direction

The admin interface is visually related to the public website but should
prioritize productivity.

It should be:

-   cleaner,
-   denser,
-   more functional,
-   less decorative.

Public website:

**brand + emotion + storytelling**

Admin:

**clarity + speed + control**

The admin should not simply reproduce the public website.

------------------------------------------------------------------------

# 47. Dashboard

The dashboard should emphasize:

-   upcoming matches,
-   recent results,
-   recent articles,
-   recent activity,
-   quick actions,
-   important warnings.

Avoid meaningless decorative analytics.

------------------------------------------------------------------------

# 48. Media

Photography is a major part of the club identity.

Image selection should prioritize:

-   authentic club photography,
-   real players,
-   real matches,
-   real supporters,
-   real club environment.

Stock football photography should be avoided when authentic club imagery
is available.

------------------------------------------------------------------------

# 49. Image Treatment

Images should generally retain their authentic appearance.

Possible treatments:

-   dark overlays,
-   subtle contrast,
-   controlled cropping,
-   consistent aspect ratios for cards.

Avoid excessive filters.

Do not apply heavy artificial effects that make club photography look
synthetic.

------------------------------------------------------------------------

# 50. Logo Usage

The official club logo must:

-   retain correct proportions,
-   maintain sufficient clear space,
-   never be stretched,
-   never be distorted,
-   never be recolored arbitrarily,
-   never be placed on backgrounds where it becomes unreadable.

Approved logo variants should be used according to the brand guidelines.

------------------------------------------------------------------------

# 51. Iconography

Icons should be:

-   simple,
-   modern,
-   consistent,
-   recognizable.

Prefer a single icon family.

Avoid mixing unrelated icon styles.

Icons should support meaning rather than serve as decoration.

------------------------------------------------------------------------

# 52. Icon Rules

Do not use icons when text is already clearer.

Important actions should not depend on an icon alone.

Icon-only buttons must include accessible labels.

------------------------------------------------------------------------

# 53. Animation

Animation should be subtle and purposeful.

Good uses:

-   hover feedback,
-   navigation transitions,
-   image reveal,
-   card interaction,
-   page transitions where appropriate,
-   match status emphasis.

Avoid:

-   constant motion,
-   excessive parallax,
-   spinning decorative elements,
-   large animation sequences,
-   animations that slow down navigation.

------------------------------------------------------------------------

# 54. Motion Principles

Animation should be:

-   fast,
-   controlled,
-   predictable.

Recommended general duration:

``` text
Fast: 120–180ms
Normal: 180–280ms
Slow: 300–500ms
```

Avoid long transitions for everyday interactions.

------------------------------------------------------------------------

# 55. Reduced Motion

Respect user preferences for reduced motion.

Animations must not be essential to understanding content.

------------------------------------------------------------------------

# 56. Accessibility

Accessibility is a core design requirement.

The design must support:

-   readable contrast,
-   keyboard navigation,
-   visible focus states,
-   semantic hierarchy,
-   accessible forms,
-   meaningful alternative text,
-   accessible tables,
-   touch-friendly controls.

------------------------------------------------------------------------

# 57. Contrast

Text must maintain sufficient contrast against its background.

Gold should not automatically be used for small text on light surfaces.

Do not sacrifice readability for brand aesthetics.

------------------------------------------------------------------------

# 58. Focus States

All keyboard-interactive controls must have a visible focus state.

Focus should be visually clear and consistent with the brand.

Gold can be used as an accent, provided sufficient contrast is
maintained.

------------------------------------------------------------------------

# 59. Empty States

Empty states should be calm and informative.

Examples:

``` text
Žádné naplánované zápasy.
```

``` text
Pro tuto sezónu zatím nejsou k dispozici statistiky.
```

Do not present empty areas as broken components.

------------------------------------------------------------------------

# 60. Error States

Error messages should:

-   explain what happened,
-   avoid technical jargon for normal users,
-   provide a useful next action.

Example:

``` text
Tento obsah se nepodařilo načíst.
Zkuste stránku obnovit.
```

Detailed technical errors belong in logs, not in the public UI.

------------------------------------------------------------------------

# 61. Loading States

Loading states should use:

-   skeletons,
-   subtle placeholders,
-   or minimal progress indicators.

Avoid showing a full-screen spinner for small content updates.

------------------------------------------------------------------------

# 62. Content Density

The visual system should maintain a controlled content density.

Do not:

-   fill every empty area,
-   use decorative elements to compensate for missing content,
-   stack too many cards,
-   create unnecessarily long pages.

Whitespace is part of the design.

------------------------------------------------------------------------

# 63. Visual Rhythm

Pages should alternate between:

-   dense information sections,
-   breathing space,
-   visual moments,
-   structured content.

This is especially important on:

-   homepage,
-   team pages,
-   match pages,
-   article pages.

------------------------------------------------------------------------

# 64. Brand Energy

The website should be able to become visually more intense for important
moments such as:

-   derby,
-   major victory,
-   promotion,
-   club anniversary,
-   important announcement.

However, the normal website state should remain controlled.

The system must therefore support **high-energy states without changing
the underlying design language**.

------------------------------------------------------------------------

# 65. Special Match / Campaign Sections

Special campaigns may use:

-   stronger imagery,
-   larger typography,
-   more dramatic backgrounds,
-   gold highlights,
-   controlled motion.

They must still respect:

-   spacing,
-   typography,
-   accessibility,
-   responsive behavior.

------------------------------------------------------------------------

# 66. Design Tokens

All important design decisions should be implemented through reusable
tokens.

Token categories should include:

``` text
Colors
Typography
Spacing
Radius
Borders
Shadows
Breakpoints
Motion
Z-index
Container widths
```

Components should not contain arbitrary repeated values where a token
exists.

------------------------------------------------------------------------

# 67. Component States

Interactive components should define appropriate states:

``` text
Default
Hover
Focus
Active
Selected
Disabled
Loading
Error
Success
```

Not every component needs every state.

Only meaningful states should be implemented.

------------------------------------------------------------------------

# 68. Component Consistency

If two components perform the same conceptual function, they should look
and behave consistently.

For example:

-   all primary buttons,
-   all match cards,
-   all article cards,
-   all form fields,
-   all table headers.

Do not create visually different versions without a documented reason.

------------------------------------------------------------------------

# 69. Design System Evolution

The design system must be extendable.

New components should reuse existing:

-   tokens,
-   typography,
-   spacing,
-   surfaces,
-   interaction patterns.

Before creating a new visual pattern, check whether an existing
component can be extended.

------------------------------------------------------------------------

# 70. Content and Design Relationship

Design should adapt to real content.

Do not assume:

-   all player names are short,
-   all article titles have equal length,
-   all photographs have identical proportions,
-   all teams have the same amount of information.

Layouts must gracefully handle variable content.

------------------------------------------------------------------------

# 71. Czech Language Considerations

The website is primarily intended for Czech-speaking users.

Typography must correctly support:

-   Czech diacritics,
-   long words,
-   dates,
-   names,
-   football terminology.

Avoid designs that break because Czech labels are longer than English
equivalents.

------------------------------------------------------------------------

# 72. Date and Time Presentation

Public-facing dates should use Czech-friendly formatting.

Examples:

``` text
23. 8. 2026
```

``` text
23. 8. 2026, 17:00
```

The exact implementation should use locale-aware formatting rather than
hardcoded strings.

------------------------------------------------------------------------

# 73. Data Status Presentation

Sports information should use clear states.

Examples:

``` text
PŘÍŠTÍ ZÁPAS
ODEHRÁNO
ODLOŽENO
ZRUŠENO
NEDOHRÁNO
```

Status should be understandable through both text and visual styling.

------------------------------------------------------------------------

# 74. Public Website Personality

The public website should feel:

-   confident,
-   direct,
-   passionate,
-   local,
-   professional.

Avoid exaggerated marketing language.

The design should let real football content carry the emotional weight.

------------------------------------------------------------------------

# 75. What to Avoid

The following are explicitly discouraged:

-   generic football templates,
-   excessive neon,
-   excessive gradients,
-   overuse of gold,
-   excessive glassmorphism,
-   excessive rounded cards,
-   meaningless animation,
-   oversized empty hero sections,
-   stock-photo-heavy presentation,
-   inconsistent icons,
-   random typography,
-   arbitrary colors,
-   tiny text,
-   poor contrast,
-   desktop-only layouts,
-   unnecessary visual noise.

------------------------------------------------------------------------

# 76. Quality Standard

Every implemented page should pass the following questions:

### Brand

Does it look like SPARTA Sosnová?

### Hierarchy

Can the user immediately identify what is important?

### Usability

Can the user understand what to do next?

### Responsiveness

Does it work on mobile?

### Accessibility

Can users with different interaction needs use it?

### Performance

Does the design avoid unnecessary technical weight?

### Consistency

Does it look like part of the same system?

### Content

Does the design work with real club content?

------------------------------------------------------------------------

# 77. Design Acceptance Criteria

The design system is successfully implemented when:

1.  The public website has a consistent visual language.
2.  Brand colors are tokenized and used consistently.
3.  Typography is consistent.
4.  Spacing is systematic.
5.  Components are reusable.
6.  Responsive behavior is predictable.
7.  Accessibility is considered from the start.
8.  Real club photography can be used effectively.
9.  Match and sports information remains highly readable.
10. The design remains strong without excessive effects.
11. New pages can be created without inventing a new visual language.
12. The public website and admin interface feel related but serve
    different purposes.

------------------------------------------------------------------------

# 78. Implementation Guidance

When translating this design system into code:

-   use design tokens,
-   centralize theme values,
-   create reusable components,
-   avoid inline arbitrary styling where practical,
-   keep responsive rules consistent,
-   use semantic HTML,
-   preserve accessibility,
-   test real content,
-   test long Czech names and titles,
-   test mobile layouts early.

The implementation should favor maintainability over visual hacks.

------------------------------------------------------------------------

# 79. Design System Relationship to Other Documents

This document works together with:

### `Project_Specification.md`

Defines:

-   project goals,
-   scope,
-   product principles,
-   technical direction.

### `Website_Structure.md`

Defines:

-   public sitemap,
-   pages,
-   navigation,
-   content relationships.

### `ADMIN_CMS_SPECIFICATION.md`

Defines:

-   administration,
-   CMS modules,
-   admin workflows.

### `BRAND_GUIDELINES.md`

If present, defines:

-   official brand rules,
-   logo rules,
-   approved visual assets,
-   official brand materials.

### `TECHNICAL_ARCHITECTURE.md`

Defines:

-   implementation architecture,
-   framework,
-   database,
-   infrastructure.

------------------------------------------------------------------------

# 80. Final Design Direction

The final design language of SPARTA Sosnová should be summarized as:

> **Dark foundation. Gold identity. Strong typography. Real football.
> Controlled energy. Professional execution.**

The website should feel like a club with ambition and identity, not like
a software template decorated with a football logo.

The design system must support both sides of the club:

**Emotion on the public side.\
Efficiency on the administrative side.**

------------------------------------------------------------------------

## Document Status

**Project:** SPARTA Sosnová --- Official Web\
**Document:** Design System\
**Version:** 1.0\
**Status:** Final baseline\
**Related documents:**

-   `Project_Specification.md`
-   `Website_Structure.md`
-   `ADMIN_CMS_SPECIFICATION.md`
-   `BRAND_GUIDELINES.md`
-   `TECHNICAL_ARCHITECTURE.md`
