---
name: Slide Warehouse
description: Conference talk archive at slides.developingdvlpr.com
source: "@nerajno/dialects v0.1.0, teach surface"
# Resolved light-mode values, for design tools that need hex.
# assets/css/tokens.css is the source of truth. Never paste these into components.
colors:
  background: "#f6fbf9"
  surface: "#fcfffe"
  surface-2: "#eff5f2"
  border: "#d4ddd9"
  border-strong: "#808c87"
  text: "#16221d"
  text-secondary: "#303b36"
  text-muted: "#5d6662"
  primary: "#166e54"
  on-primary: "#ffffff"
  primary-tint: "#afd4c5"
  on-primary-tint: "#1b5643"
  accent: "#805307"
  accent-tint: "#deeae1"
  on-accent-tint: "#534b10"
  cta: "#16221d"
  on-cta: "#fcfffe"
typography:
  display: { fontFamily: Fraunces, fontSize: 96px, fontWeight: 600, lineHeight: 0.95 }
  section: { fontFamily: Fraunces, fontSize: 48px, fontWeight: 600, lineHeight: 1.05 }
  card-title: { fontFamily: Fraunces, fontSize: 20px, fontWeight: 600, lineHeight: 1.25 }
  body: { fontFamily: Plus Jakarta Sans, fontSize: 15px, fontWeight: 400, lineHeight: 1.7 }
  label: { fontFamily: Plus Jakarta Sans, fontSize: 13px, fontWeight: 500, lineHeight: 1.6 }
  meta: { fontFamily: JetBrains Mono, fontSize: 12px, fontWeight: 400, lineHeight: 1.5 }
rounded: { btn: 6px, tag: 6px, card: 12px, modal: 16px, pill: 9999px }
spacing: { card-gap: 12px, component-md: 16px, component-lg: 24px, section-lg: 64px, section-xl: 80px }
---

# Slide Warehouse design

How the site looks and why. Read this before changing UI.

**Status:** items marked **(planned)** come from the December 2026 homepage mockup and are not built yet. Work is tracked in [#141](https://github.com/Nerajno/slide_warehouse/issues/141). Everything else describes `main`.

When this file and the code disagree on a value, `assets/css/tokens.css` and `tailwind.config.ts` win. Fix this file.

## Overview

A speaker's archive. Visitors are organisers deciding whether to book Nerando, and attendees looking for a deck they saw. Both need the same two things: proof he speaks, and the deck, fast.

- **Quiet page, loud headline.** One very large heading, then calm.
- **The talk is the artifact.** Show titles and slides, not decoration.
- **Say it once.** One lead deck and one booking style per page.

## Colour

Colour comes from [Dialects](https://github.com/Nerajno/dvlpr-dialects), `teach` surface, through `--sw-*` aliases ([ADR-0004](./docs/adr/0004-dialects-token-spine.md)). Use the aliases only. CI rejects raw palette classes, hex and `dark:` in components.

| Role | Token | Light | Dark |
|---|---|---|---|
| Page | `--sw-bg` | `#f6fbf9` | `#090f0c` |
| Card | `--sw-surface` | `#fcfffe` | `#121a17` |
| Quiet fill | `--sw-surface-2` | `#eff5f2` | `#0f1613` |
| Hairline | `--sw-border` | `#d4ddd9` | `#232b28` |
| Input edge | `--sw-border-2` | `#808c87` | `#636f6a` |
| Headings | `--sw-text-1` | `#16221d` | `#e8f1ed` |
| Body | `--sw-text-2` | `#303b36` | `#c7d0cc` |
| Meta | `--sw-text-3` | `#5d6662` | `#98a19d` |
| Teal | `--sw-primary` | `#166e54` | `#54bb97` |
| Teal tint | `--sw-primary-bg` | `#afd4c5` | `#1e332b` |
| Text on teal tint | `--sw-primary-text` | `#1b5643` | `#86cbb0` |
| Ochre | `--sw-accent` | `#805307` | `#d39747` |
| Ochre tint | `--sw-accent-bg` | `#deeae1` | `#1e2e23` |
| Booking ink | `--sw-cta` | `#16221d` | `#e8f1ed` |

Each colour has one meaning:

- **Teal:** available, delivered, archived. Links and main buttons.
- **Ochre:** hasn't happened yet. Confirmed talks and open CFPs.
- **Ink:** book a talk. Nothing else.

Two places break this today: the hero's "Most recent" card uses ochre for a delivered talk ([#146](https://github.com/Nerajno/slide_warehouse/issues/146) removes it), and the footer booking button is ochre ([#149](https://github.com/Nerajno/slide_warehouse/issues/149)).

Topic chips are neutral. Topic colours appear only on the `/topics` grid.

## Typography

| Use | Face | Class |
|---|---|---|
| Hero headline | Fraunces 600, 60 → 76 → 96px | `font-display text-6xl sm:text-7xl lg:text-8xl` |
| Section heading | Fraunces 600, 36 → 48px | `.sw-section-head` |
| Card title | Fraunces 600, 20px | `.sw-deck-card__title` |
| Body | Plus Jakarta Sans, 15px | `font-sans` |
| Labels, buttons | Plus Jakarta Sans 500, 12–13px | `font-sans` |
| Slide counts, versions, topics | JetBrains Mono, 12px | `font-mono` |

- 96px is the ceiling.
- Use `tabular-nums` for stats and dates.
- No small uppercase label above a heading. (`/about` still has one.)

## Layout

- Page width `max-w-page` (1200px). Side padding `px-page-x lg:px-page-x-lg` (24px, then 48px) on **every** section. Browse Decks is currently off this grid ([#144](https://github.com/Nerajno/slide_warehouse/issues/144)).
- Sections: `py-section-xl` (80px) with a hairline between them.
- Two-column sections use a 12-column grid from `lg` and stack below it.
- No horizontal scroll at 320px.

## Shape and depth

- Controls 6px, cards 12px, modals 16px, pills full.
- Cards rest on a 1px hairline. Shadow appears on hover only.
- Dividers are hairlines. No coloured stripe on a card edge.

## Homepage

Order: Hero → Browse Decks → Speaking history → Speaker → Footer.

### Hero (planned, [#146](https://github.com/Nerajno/slide_warehouse/issues/146))

- 7 columns copy, 5 columns photo. On small screens: copy, photo, stats.
- Headline "Talks that connect.", lede, then **Browse Decks** (teal) and **Speaker History** (outline).
- The photo is real, self-hosted, 4:3, with a caption bar: name left, years right in mono.
- Four stats below, each a link. Decks and Slides go to `#decks`, Deliveries and Conferences to `#history`. Numbers come from content and are correct in the server HTML.

### Browse Decks (planned, [#147](https://github.com/Nerajno/slide_warehouse/issues/147), [#148](https://github.com/Nerajno/slide_warehouse/issues/148))

1. Heading and result count, with search and sort alongside from `lg`.
2. Topic pills, built from the decks' own tags.
3. **Spotlight:** the featured deck, preview left and details right, teal border. The only promoted deck on the page. Filters apply to it, sort doesn't, and it isn't repeated below.
4. **Grid:** 1 column, 2 from `md`, equal heights.

Search covers title, description and topic. Event name and a Most Slides sort are planned ([#150](https://github.com/Nerajno/slide_warehouse/issues/150)).

### Speaking history

- A vertical rail with one node per event: teal ring for delivered, filled ochre for upcoming.
- **(planned, [#142](https://github.com/Nerajno/slide_warehouse/issues/142))** Intro in the left 4 columns, timeline in the right 8. Newest year first, earliest to latest inside a year.
- A past event never shows Confirmed or CFP open ([#143](https://github.com/Nerajno/slide_warehouse/issues/143)).

### Speaker (planned, [#149](https://github.com/Nerajno/slide_warehouse/issues/149))

Bio, portrait and socials in 6 columns, About These Slides in 3, Book a Talk card in 3. This moves out of the footer.

### Footer (planned, [#149](https://github.com/Nerajno/slide_warehouse/issues/149))

One row: copyright, Topics, Legacy decks, "Made with Reveal.js".

## Components

Use the classes in `assets/css/component.css` before writing new ones.

| Component | Class or file | Rule |
|---|---|---|
| Main button | `.sw-btn-primary` | One per group |
| Second button | `.sw-btn-secondary` | Teal outline |
| Booking button | `.sw-btn-cta` | Ink. Booking only |
| Icon button | `.sw-btn-icon` | Needs an accessible name |
| Topic chip | `.sw-tag` | Neutral, links to `/topics/<tag>` |
| Filter pill | `.sw-filter-pill` | `aria-pressed`; selected = teal tint, border and weight |
| Status | `.sw-status--*` | Always has a text label |
| Deck card | `DeckCard.vue` | The only deck card. The title link covers the whole card |
| Copy link | `ShareButton.vue`, `useCopyLink` | Copies the full URL, announces it, shows the URL if the clipboard fails |
| Empty state | `.sw-empty-state` | Says what happened and offers a way back |

### Slide preview (planned, [#148](https://github.com/Nerajno/slide_warehouse/issues/148))

A 16:9 title slide drawn in HTML from frontmatter. Not a screenshot, not an iframe. Hidden from screen readers, because the card already says it all.

| Variant | Fill | Text |
|---|---|---|
| `solid` (spotlight default) | `--sw-primary-solid` | `--sw-on-primary` |
| `tint` (grid default) | `--sw-primary-bg` | `--sw-text-1`, `--sw-primary-text` |
| `ink` (code talks) | `--sw-cta` | `--sw-on-cta` |
| `plain` | `--sw-surface-2` | `--sw-text-1`, `--sw-text-2` |

There is no ochre variant: it would read as "upcoming".

## Motion

- 150ms for colour, 200ms for cards, `ease-out-smooth`.
- The stat count-up runs once and never replaces the real number for screen readers ([#29](https://github.com/Nerajno/slide_warehouse/issues/29)).
- Everything stops under `prefers-reduced-motion`.

## Accessibility

WCAG 2.2 AA in both themes.

- Text 4.5:1. Icons, input edges and focus rings 3:1. Checked in `tests/dialects-tokens.test.ts`; add new pairs there.
- Focus: 3px `--sw-focus-ring`. Filled controls add a 2px offset.
- Touch targets are 44px on touch screens.
- Colour never carries meaning alone.
- No skipped heading levels.

## What we did not take from the mockup

The mockup is a layout reference, not code to paste.

| In the mockup | We keep | Why |
|---|---|---|
| Hex palette (`#00452A`, `#7D570C`) | Dialects `teach` | One system across the sibling sites. The mockup's dark-mode focus ring is 1.5–1.7:1 and its input borders 1.7:1; both need 3:1 |
| Playfair and Poppins | Fraunces and Plus Jakarta Sans | Self-hosted already, same serif + sans idea |
| Material Symbols, Tailwind CDN | Inline SVG, built CSS | No third-party requests |
| 64px headline | 96px | The headline is the page's one loud moment |
| Amber "Featured" badge and booking button | Teal badge, ink button | Each colour has one meaning |
| "Topics" and "Legacy" linking to `#decks` | `/topics`, `/legacy` | Those pages exist |
| No menu on small screens | Current mobile menu | Navigation would disappear |
| Copy button that only shows a message | `useCopyLink` | It has to actually copy |
| Theme resets on reload | Saved theme | Current behaviour |
| Typed-in stats, topics and dates | Content collections | They go stale |

## Do and don't

- **Do** use `--sw-*` tokens, reuse `DeckCard`, and check both themes at 390px.
- **Don't** add a second promoted deck, a second booking style, or a new colour for an old meaning.
- **Don't** override Dialects here to change the brand. Change it in Dialects and bump the version.
