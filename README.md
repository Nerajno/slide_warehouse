# Slide Warehouse

[![CI](https://github.com/Nerajno/slide_warehouse/actions/workflows/ci.yml/badge.svg)](https://github.com/Nerajno/slide_warehouse/actions/workflows/ci.yml) [![Netlify Status](https://api.netlify.com/api/v1/badges/8a740d32-adc3-4a57-a121-5c2493fe328f/deploy-status)](https://app.netlify.com/projects/stellular-duckanoo-18bf92/deploys) [![Link Check](https://github.com/Nerajno/slide_warehouse/actions/workflows/links.yml/badge.svg)](https://github.com/Nerajno/slide_warehouse/actions/workflows/links.yml) [![Tests](https://img.shields.io/badge/tests-46%20Vitest%20%2B%2019%20E2E-059669)](https://github.com/Nerajno/slide_warehouse/actions/workflows/ci.yml) [![License: MIT](https://img.shields.io/badge/license-MIT-blue.svg)](#license)

A self-hosted Reveal.js presentation repository for browsing, searching, and sharing conference talks.

> **Demo:** _add link once deployed_
> **Status:** In active development — see [Known Issues](#known-issues--todo)

**Stack:** Nuxt 3 · Vue 3 · Reveal.js · Tailwind CSS · Pinia · Nuxt Content v3
**Deploy:** Netlify

---

## Table of Contents

- [Features](#features)
- [Documentation](#documentation)
- [Changelog](./CHANGELOG.md)
- [Prerequisites](#prerequisites)
- [Setup](#setup)
- [Scripts](#scripts)
- [Project Structure](#project-structure)
- [Routes](#routes)
- [Adding a Deck](#adding-a-deck)
- [Environment Variables](#environment-variables)
- [Design Tokens](#design-tokens)
- [Performance Targets](#performance-targets)
- [Known Issues / TODO](#known-issues--todo)
- [Contributing](#contributing)
- [License](#license)

---

## Features

- Browse, search, and filter decks by tag in real-time
- Sort by newest, oldest, or alphabetically
- Inline Reveal.js viewer (iframe-isolated) with fullscreen support
- Versioned presentations (`v1.html`, `v2.html`) with changelog
- Legacy presentation archive for pre-Reveal.js decks (PowerPoint, PDF, Keynote)
- Share button on every deck card — copies link to clipboard
- Light / dark / system theme toggle (persisted to `localStorage`)
- WCAG 2.2 AA compliant · Keyboard navigable · Skip-to-content link

---

## Documentation

- [Case Study](./docs/case-study.md) — problem statement, success criteria, verified outcomes, v2 improvements, and 10-minute walkthrough outline
- [Design](./DESIGN.md) — colour, type, layout, components, and the planned homepage
- [Architecture](./docs/architecture.md) — system overview, data flow, and build pipeline
- [Architecture Decision Records (ADRs)](./docs/adr/README.md) — key tradeoffs across content, deploy, styling, tokens, and analytics
- [AI Collaboration](./docs/ai-collaboration.md) — tools used, human ownership, concrete mistakes caught, verification, and data handling
- [Operations](./docs/operations.md) — deploy pipeline, environment promotion, observability, and security notes
- [Changelog](./CHANGELOG.md) — monthly history of merged pull requests

---

## Prerequisites

| Tool | Version | Required | Purpose |
| --- | --- | --- | --- |
| Node.js | `22.x` (pinned in [`.nvmrc`](./.nvmrc)) | Required | Runtime, build, and tests (`nvm use`) |
| npm | ≥ 10.x | Required | Package management and scripts |
| Playwright Chromium | installed via `npx playwright install chromium` | Required (for E2E) | Runs `npm run test:e2e` and axe checks |
| `gitleaks` | ≥ 8.x (`brew install gitleaks`) | Optional (local) / CI | Secret scanning (`gitleaks detect --no-banner`) |
| `lychee` | ≥ 0.24 (`brew install lychee`) | Optional (local) / CI | Link checking (`npm run lint:links`) |
| `decktape` | latest (`npm i -g decktape`) | Optional | Local PDF export from Reveal.js decks (CI installs it) |
| `@mermaid-js/mermaid-cli` (`mmdc`) | latest (`npm i -g @mermaid-js/mermaid-cli`) | Optional | Export Mermaid diagrams to SVG/PNG (GitHub renders Mermaid natively) |

---

## Setup

```bash
# Install dependencies
npm install

# Start dev server → http://localhost:3000
npm run dev

# Build for production (Netlify uses this)
npm run build
```

---

## Scripts

| Command             | Description                          |
| ------------------- | ------------------------------------ |
| `npm run dev`       | Start local dev server on port 3000  |
| `npm run build`     | Production build → `dist`            |
| `npm run preview`   | Preview production build locally     |
| `npm run lint`      | Run ESLint across the project        |
| `npm run lint:links` | Check Markdown links offline with `lychee` |
| `npm run typecheck` | Run `vue-tsc` type checking          |
| `npm test`          | Run Vitest unit/component tests      |
| `npm run test:e2e`  | Run Playwright E2E + axe smoke tests |

---

## Project Structure

```
slide-warehouse/
├── assets/
│   └── css/
│       └── main.css          # Global styles, design tokens, focus rings
├── components/
│   ├── SiteNav.vue           # Fixed nav — logo, links, mobile hamburger
│   ├── SiteFooter.vue        # Site footer
│   ├── SkipLink.vue          # Skip-to-content accessibility link
│   ├── HeroSection.vue       # Hero banner section
│   ├── DecksSection.vue      # Deck grid section wrapper
│   ├── HistorySection.vue    # Speaking history / circuit timeline
│   ├── DeckCard.vue          # Single deck card with share + copy button
│   ├── DeckGrid.vue          # Filterable/sortable deck grid
│   ├── DeckSidebar.vue       # Deck metadata sidebar
│   ├── FilterTags.vue        # Tag filter chip row
│   ├── SearchBar.vue         # Deck search input
│   ├── ShareButton.vue       # Copy-link-to-clipboard button
│   ├── VersionSelector.vue   # Deck version picker
│   ├── VersionChangelog.vue  # Version history list
│   ├── LegacyDeckGrid.vue    # Legacy archive grid
│   ├── SpeakerBio.vue        # Speaker bio card
│   ├── ResourceLinks.vue     # External resource links
│   └── TopicsExplorer.vue    # Tag/topic browsing grid
├── composables/
│   ├── useDecks.ts           # Deck data fetching + filtering logic
│   ├── useSearch.ts          # Search state and logic
│   ├── useTopics.ts          # Topic/tag filtering logic
│   ├── useRecentDecks.ts     # Recent deck selection logic
│   └── useTheme.ts           # Dark/light/system theme toggle
├── content/
│   ├── speaker.json          # Speaker bio, social links, pipeline
│   ├── decks/                # One .md file per deck (Nuxt Content v3)
│   │   ├── back-to-basics.md
│   │   ├── networking-talk.md
│   │   ├── people-skills-technical-skills.md
│   │   ├── skills-to-bills.md
│   │   └── vue-router-deep-dive.md
│   └── history/              # Conference history data (one JSON per event)
├── data/                     # Static typed data (supplements content/)
├── layouts/
│   └── default.vue           # App shell — SkipLink, SiteNav, main, footer
├── pages/
│   ├── index.vue             # / — hero, deck grid, search + filters
│   ├── about.vue             # /about — speaker bio + case study
│   ├── decks/[id].vue        # /decks/:id — viewer + sidebar
│   └── legacy.vue            # /legacy — legacy archive
├── public/
│   └── reveals/              # Reveal.js HTML files (per deck, per version)
│       ├── back-to-basics/
│       │   ├── back-to-basics-vueverse.html        # v1
│       │   └── back-to-basics-boisecodecamp.html   # v2
│       ├── networking-talk/
│       │   ├── v1.html
│       │   └── networking-talk-revealjs-Boise2026.html
│       ├── people-skills/
│       ├── skills-to-bills/
│       └── vue-router-deep-dive/
├── stores/
│   └── decks.ts              # Pinia store — search, filter, sort state
├── types/                    # Shared TypeScript interfaces
├── content.config.ts         # Nuxt Content v3 collection schemas (decks, history, speaker, legacy)
├── netlify.toml              # Build command + publish dir (dist) + headers
├── nuxt.config.ts
└── tailwind.config.ts        # Semantic color tokens + font config
```

---

## Routes

| Path                     | Description                                            |
| ------------------------ | ------------------------------------------------------ |
| `/`                      | Hero section + deck grid + search + filters            |
| `/about`                 | Speaker bio, case study, speaking history              |
| `/decks/:id`             | Deck viewer + metadata sidebar                         |
| `/topics`                | Browse decks by topic/tag                              |
| `/topics/:tag`           | Filtered deck list for a specific tag                  |
| `/legacy`                | Legacy presentation archive (PowerPoint, PDF, Keynote) |
| `/reveals/:slug/*.html`  | Raw Reveal.js HTML (iframe source, versioned)          |

---

## Adding a Deck

### Reveal.js Presentations

1. Create `content/decks/{slug}.md` with frontmatter (see template below)
2. Add `public/reveals/{slug}/v1.html`
3. Push to Git — Netlify rebuilds automatically

### Legacy Presentations

1. Add presentation file to `public/legacy-files/` (PDF preferred: it opens anywhere and stays small)
2. Add a 1280×720 JPG of the title slide to `public/legacy-thumbnails/`
3. Create `content/legacy/{id}.md` with `id`, `title`, `description`, `tags`, `format`, `fileUrl`, `thumbnailUrl`, `conference`, `date`, `downloadable`
4. Push to Git — Netlify rebuilds automatically

```yaml
# content/decks/my-talk.md
---
id: "my-talk"
title: "My Talk"
description: "One sentence description."
tags: ["vue", "career"]
slideCount: 20
durationMinutes: 30
createdAt: "2026-04-14"
updatedAt: "2026-04-14"
revealBasePath: "/reveals/my-talk"
currentVersion: 1
versions:
  - version: 1
    label: "Original"
    date: "2026-04-14"
    revealFile: "v1.html"
    displayedStatus: true   # optional; false hides this version from the picker
displayedStatus: true       # optional; false hides the deck everywhere
---
```

> **Hiding a deck?** Set `displayedStatus: false`. The deck drops out of every list, the hero stats and topic counts, and `/decks/{slug}` returns 404. Set it on a version instead to hide just that version from the picker. If the current version is hidden, the newest visible one opens. Both default to `true`. Production builds (`npm run build` / `npm run generate`) also strip hidden decks' folders and hidden versions' files out of `public/reveals/` in the output (`modules/hide-reveals.ts`); your source files are untouched. `npm run dev` still serves them, so you can preview before flipping the switch.

> **Adding a new version?** Increment `currentVersion`, add the new entry to `versions`, and drop `v2.html` into the same folder. The viewer picks it up automatically.


---

## Environment Variables

No environment variables are required for local development or the default Netlify deploy.

If you add analytics or a CMS integration later, document variables here:

```bash
# .env.example
# NUXT_PUBLIC_ANALYTICS_ID=
```

---

## Design Tokens

| Token   | Value                                                           |
| ------- | --------------------------------------------------------------- |
| Accent  | Amber `#d97706`                                                 |
| Primary | Emerald `#059669`                                               |
| Font    | Fraunces (display) · Plus Jakarta Sans · JetBrains Mono (mono) |

---

## Performance Targets

| Metric              | Target   |
| ------------------- | -------- |
| Lighthouse Perf     | ≥ 90     |
| Lighthouse A11y     | 100      |
| LCP                 | < 2.5s   |
| JS Bundle           | < 150 KB |

---

## Known Issues / TODO

- [x] Legacy deck metadata lives in `content/legacy/*.md` (Nuxt Content)
- [ ] No test suite yet (unit tests for the Pinia store and component smoke tests are the priority)
- [ ] `slideCount` and `durationMinutes` in frontmatter are manually entered and not validated
- [ ] No 404 page for unknown deck slugs
- [ ] Share button falls back silently when the Clipboard API is unavailable (HTTP or old browsers)
- [ ] Reveal.js version is pinned via CDN in each HTML file — no central version control

---

## Contributing

1. Fork the repo and create a branch: `git checkout -b feat/your-feature`
2. Make your changes and run `npm run lint && npm run typecheck` before committing
3. Open a pull request with a short description of what changed and why
4. Keep PRs focused — one concern per PR makes review much easier

There's no formal test gate yet, but please don't break the Lighthouse accessibility score.

---

## License

MIT.

---
