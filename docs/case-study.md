# Slide Warehouse — Case Study

**Slide Warehouse** ([slides.developingdvlpr.com](https://slides.developingdvlpr.com/)) consolidates **60 Reveal.js deck definitions** (64 versioned HTML decks, 5 currently published and 55 staged/hidden), **7 legacy PDF talks**, and **5 conference history entries** into one static, self-hosted library with **0 host-app WCAG 2.2 AA violations** across light and dark themes.

## Problem

Conference talks were scattered across Reveal.js HTML files, PowerPoint decks, PDFs, and Keynote files with no single shareable home. After every talk, conference organizers and attendees asked for a link to the slides—forcing ad-hoc uploads, hunting through old folders, and sending inconsistent URLs. Earlier versions of a talk were either overwritten or lost, and pre-Reveal.js talks had no searchable archive.

## Success Criteria

| Criterion | Target |
| --- | --- |
| Time to open any deck | ≤ 2 clicks from `/` (direct card click is 1 click; via `#decks` jump is 2 clicks) |
| Accessibility | WCAG 2.2 AA — 0 host-app violations in light and dark themes |
| Performance | Lighthouse Performance ≥ 90, Accessibility 100 |
| Hosting cost | $0/month static hosting |

## Approach and Architecture

Slide Warehouse is built with **Nuxt 3**, **Vue 3**, **Pinia**, **Tailwind CSS**, **@nerajno/dialects**, and **Nuxt Content v3**, prerendered to static files and deployed to **Netlify**.

- Each Reveal.js talk lives as a Markdown entry in `content/decks/*.md` with versioned HTML files under `public/reveals/<slug>/`.
- Decks render inside a sandboxed `<iframe>` so each talk keeps its own Reveal.js version, theme, and CSS without leaking styles into the host app.
- Setting `displayedStatus: false` hides a deck (or a single version) across lists, hero stats, topic counts, and `/decks/:slug`, and `modules/hide-reveals.ts` strips hidden reveal folders/files from the production build output while keeping local `npm run dev` previews intact.
- Pre-Reveal.js talks live in `content/legacy/*.md` backed by local PDFs and thumbnails.
- Privacy-respecting view tracking posts to a Netlify Edge Function (`netlify/edge-functions/track-deck-view.ts`) backed by Supabase without cookies or persistent identifiers.

For full system diagrams, data flow, and route details, see [Architecture](./architecture.md). For how AI was used, reviewed, and held accountable, see [AI Collaboration](./ai-collaboration.md).

## Key Tradeoffs

Every major technical decision is recorded as an Architecture Decision Record in [docs/adr/](./adr/README.md):

- [ADR 0001 — Nuxt Content v3](./adr/0001-nuxt-content-v3.md): Git-backed Markdown/JSON collections with Zod schemas in `content.config.ts` instead of a headless CMS—zero hosting cost and PR-reviewable diffs, traded against manual frontmatter fields like `slideCount` and `durationMinutes`.
- [ADR 0002 — Netlify Static Deploy](./adr/0002-netlify-static-deploy.md): Prerendered static output (`dist`) on Netlify free tier with immutable caching for `/reveals/*` and SPA catch-all routing—$0 hosting and fast CDN delivery, traded against requiring rebuilds when decks change.
- [ADR 0003 — SW Design System](./adr/0003-sw-design-system.md): Dedicated `--sw-*` semantic styling rules for host UI components—consistent light/dark contrast and accessible focus rings, traded against ongoing cleanup of legacy hardcoded classes in older components.
- [ADR 0004 — Dialects Token Spine](./adr/0004-dialects-token-spine.md): Shared `@nerajno/dialects` package for theme initialization (`theme-init.js`), fonts, and color tokens—visual parity across projects, traded against maintaining an external Git dependency.
- [ADR 0005 — Supabase Analytics](./adr/0005-supabase-analytics.md): Non-blocking Netlify Edge Function inserting anonymous view events into Supabase `deck_views` with RLS insert-only access—no cookies or third-party trackers, traded against Supabase free-tier auto-pausing after ~1 week of inactivity.

## Measurable Outcome

All numbers below are verified from this repository at commit `47498a9` unless explicitly marked as not yet recorded.

| Metric | Value | Source |
| --- | --- | --- |
| Deck Markdown definitions | 60 total (5 visible by default, 55 hidden via `displayedStatus: false`) | `content/decks/*.md` |
| Published deck versions | 9 versions across 5 visible decks (64 total HTML files across 60 `public/reveals/` directories) | `content/decks/*.md`, `public/reveals/` |
| Unique deck tags | 9 tags across `content/decks/*.md` | `content/decks/*.md` |
| Legacy talks archived | 7 PDF decks (2021–2025) | `content/legacy/*.md` |
| Conference history entries | 5 events | `content/history/*.json` |
| Unit / component test files | 44 Vitest files | `tests/*.test.ts` |
| E2E / accessibility tests | 18 Playwright tests (10 axe WCAG 2.0–2.2 A/AA across 5 routes × light & dark, 5 smoke, 3 keyboard) | `e2e/*.spec.ts` (PR #134) |
| Host-app WCAG 2.2 AA violations | 0 in light and dark themes (excludes deck `<iframe>`; see follow-up below) | `e2e/a11y.spec.ts` (PR #134) |
| CI quality gates | 4 jobs (`typecheck`, `lint`, `test`, `build`) + `e2e` job on Node 22 | `.github/workflows/ci.yml` (PRs #130, #132, #134) |
| Automated link checking | Weekly (Mon 09:00 UTC) + PR checks on local legacy assets, live sitemap, `README.md`, and `docs/` via `lychee` | `.github/workflows/links.yml` (PR #133) |
| Monthly hosting cost | $0 (Netlify free tier static deploy) | `netlify.toml`, `nuxt.config.ts` |
| Lighthouse scores | *Not yet recorded* (owner confirmed none available) | — |
| Supabase `deck_views` counts | *Not yet recorded* (owner confirmed none available; free tier pauses after ~1 week idle) | `ANALYTICS_SETUP.md` |

**Known accessibility follow-up:** `e2e/a11y.spec.ts` scopes axe checks to the host app with `.exclude('iframe')` because Reveal.js's built-in slide-number link (`8×18px`) inside deck iframes triggers WCAG 2.5.8 `target-size`. Fixing that inside the served decks is tracked as a follow-up so the suite can audit iframes too.

## What I'd Change in v2

1. **Switch lockfile git dependency to `git+https://`:** `package-lock.json` currently resolves `@nerajno/dialects` over `git+ssh://` (1 entry), forcing `.github/workflows/ci.yml` to rewrite GitHub SSH URLs to HTTPS in all 5 jobs. Regenerating the lockfile entry against HTTPS removes that workaround.
2. **Pin Reveal.js CDN versions centrally:** Across 64 HTML files in `public/reveals/`, 50 reference `5.1.0`, 8 reference `4.6.1`, 1 references `4.3.1`, and 5 use a floating `@5` range. Centralizing or pinning a single version reduces drift and unexpected visual regressions.
3. **Add a Lighthouse CI budget gate:** Enforce the `README.md` targets (Performance ≥ 90, Accessibility 100, LCP < 2.5s, JS bundle < 150 KB) in CI so scores are tracked automatically on every PR instead of sitting unrecorded.
4. **Fix the Reveal.js slide-number touch target:** Increase the `8×18px` slide-number link inside served decks so `e2e/a11y.spec.ts` can stop excluding `iframe` and verify WCAG 2.5.8 `target-size` end-to-end.
5. **Align `pdf-export.yml` on Node 22 & validate frontmatter:** `.github/workflows/pdf-export.yml` still pins Node 20 while `.nvmrc`, CI, and `netlify.toml` use Node 22; frontmatter fields like `slideCount` and `durationMinutes` are still entered manually without automated validation.
6. **Keep single-speaker scope unless demand appears:** Add multi-speaker support only if another speaker actually needs it—`content/speaker.json` keeps the data model simple today.

## Walk Me Through It (10-Minute Talk Track)

- **0:00–1:00 — Context & Problem:** Show [slides.developingdvlpr.com](https://slides.developingdvlpr.com/). Explain the scattered-deck pain point (Reveal.js, PPTX, PDF, Keynote) and conference organizers asking for reliable shareable links.
- **1:00–2:00 — Success Criteria:** Walk through the four guardrails: ≤ 2 clicks to any deck, WCAG 2.2 AA with 0 host-app violations, Lighthouse ≥ 90 target, and $0 static hosting.
- **2:00–4:00 — Architecture & Content Pipeline:** Open `content/decks/` and `public/reveals/`. Show how one Markdown file + versioned HTML files drive routes, tags, version switching, and `modules/hide-reveals.ts` build-time stripping for the 55 hidden/staged decks. Point to [Architecture](./architecture.md).
- **4:00–6:00 — Design System & Isolation:** Walk through iframe isolation (why deck CSS stays contained), `@nerajno/dialects` theme init before first paint, and the `--sw-*` design tokens. Reference [ADR 0003](./adr/0003-sw-design-system.md) and [ADR 0004](./adr/0004-dialects-token-spine.md).
- **6:00–7:30 — Quality Gates & Accessibility:** Show `.github/workflows/ci.yml` (4 core jobs + `e2e`), the 44 Vitest test files, the 18 Playwright/axe tests passing in light & dark themes, and weekly `lychee` link checks in `.github/workflows/links.yml`. Be candid about the excluded iframe `target-size` issue.
- **7:30–8:30 — Analytics & Honest Gaps:** Explain the privacy-respecting Supabase `deck_views` Edge Function ([ADR 0005](./adr/0005-supabase-analytics.md)) and state plainly that Lighthouse scores and production view counts are not yet recorded.
- **8:30–10:00 — What I'd Change in v2 & Q&A:** Hit the concrete repo-grounded improvements—HTTPS lockfile entry, pinned Reveal.js CDN versions, Lighthouse CI budgets, Reveal.js slide-number touch target, and Node 22 alignment in `pdf-export.yml`.
