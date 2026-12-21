# Changelog

All notable changes to Slide Warehouse are documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/), grouped by month (`YYYY-MM`) from merged pull requests (`#33`–`#137`).

## [Unreleased]

## [2026-12]

### Added
- Add keyboard shortcuts modal to deck viewer ([#126](https://github.com/Nerajno/slide_warehouse/pull/126))
- Move design tokens onto the Dialects token spine ([#96](https://github.com/Nerajno/slide_warehouse/pull/96))

### Fixed
- Bump Netlify `NODE_VERSION` to 22 to restore deploys ([#132](https://github.com/Nerajno/slide_warehouse/pull/132))
- Show the focus ring around the deck viewer while it has focus ([#128](https://github.com/Nerajno/slide_warehouse/pull/128))
- Remove three placeholder legacy talks and verify all assets ([#127](https://github.com/Nerajno/slide_warehouse/pull/127))
- Put the generated deck OG card on the site's type and palette ([#125](https://github.com/Nerajno/slide_warehouse/pull/125))
- Unify deck cards and make the whole card the link target ([#124](https://github.com/Nerajno/slide_warehouse/pull/124))
- Render the error page inside the site layout with context-aware copy ([#123](https://github.com/Nerajno/slide_warehouse/pull/123))
- Show legacy years from the date string and name download links ([#121](https://github.com/Nerajno/slide_warehouse/pull/121))
- Give the deck breadcrumbs the focus ring ([#109](https://github.com/Nerajno/slide_warehouse/pull/109))
- Give the deck breadcrumbs the focus ring ([#99](https://github.com/Nerajno/slide_warehouse/pull/99))
- Make the focus ring opaque and ≥3:1 on every surface ([#97](https://github.com/Nerajno/slide_warehouse/pull/97))

### Changed
- Dialects tokens branch integration (`Feature/dialects tokens`) ([#100](https://github.com/Nerajno/slide_warehouse/pull/100))

### Documentation
- Add case study and README doc links ([#137](https://github.com/Nerajno/slide_warehouse/pull/137))
- Add ADR template, index, and 5 backfilled ADRs ([#136](https://github.com/Nerajno/slide_warehouse/pull/136))
- Add architecture diagram and data model ([#135](https://github.com/Nerajno/slide_warehouse/pull/135))

### CI
- Add Playwright smoke, a11y, and keyboard suites in CI ([#134](https://github.com/Nerajno/slide_warehouse/pull/134))
- Add scheduled and PR lychee link checker ([#133](https://github.com/Nerajno/slide_warehouse/pull/133))
- Add typecheck, lint, test, and build workflow ([#130](https://github.com/Nerajno/slide_warehouse/pull/130))

### Chore
- Pin Node 22 and add Playwright/axe/lychee prerequisites ([#129](https://github.com/Nerajno/slide_warehouse/pull/129))
- Type away the explicit `any` lint errors ([#122](https://github.com/Nerajno/slide_warehouse/pull/122))
- Ignore local `.impeccable` artifacts ([#95](https://github.com/Nerajno/slide_warehouse/pull/95))

## [2026-11]

### Added
- Legacy archive: seven recovered talks and card thumbnails ([#94](https://github.com/Nerajno/slide_warehouse/pull/94))
- Supabase analytics DB: `deck_views` migration, grant fix, docs ([#92](https://github.com/Nerajno/slide_warehouse/pull/92))

### Chore
- Supabase analytics DB branch (`Chore/supabase analytics db`) ([#93](https://github.com/Nerajno/slide_warehouse/pull/93))

## [2026-10]

### Added
- Hide hidden reveal files (`Feature/hide hidden reveal files`) ([#91](https://github.com/Nerajno/slide_warehouse/pull/91))
- Booking CTA on deck pages ([#89](https://github.com/Nerajno/slide_warehouse/pull/89))
- Tag chips link to their topic pages ([#79](https://github.com/Nerajno/slide_warehouse/pull/79))
- Version picker on deck pages ([#78](https://github.com/Nerajno/slide_warehouse/pull/78))

### Fixed
- Show the card share button on devices that can't hover ([#90](https://github.com/Nerajno/slide_warehouse/pull/90))
- Keep topic colours off brand and status hues ([#86](https://github.com/Nerajno/slide_warehouse/pull/86))
- Skip link and keyboard hint for the deck viewer ([#84](https://github.com/Nerajno/slide_warehouse/pull/84))
- Bring remaining touch targets up to 44px ([#82](https://github.com/Nerajno/slide_warehouse/pull/82))
- Make deck page separators legible ([#81](https://github.com/Nerajno/slide_warehouse/pull/81))
- Add the missing H2 on topic pages ([#80](https://github.com/Nerajno/slide_warehouse/pull/80))
- Link `/topics` and `/legacy`; nav links work from every page ([#77](https://github.com/Nerajno/slide_warehouse/pull/77))
- Prerender deck pages so direct links stop bouncing home ([#76](https://github.com/Nerajno/slide_warehouse/pull/76))
- Replace dead duration pills with the real talk length ([#74](https://github.com/Nerajno/slide_warehouse/pull/74))
- Deck links guard, real SSR stats, status colours apart from brand ([#72](https://github.com/Nerajno/slide_warehouse/pull/72))

### Documentation
- Design review punchlist linked to issues `#59`–`#71` ([#73](https://github.com/Nerajno/slide_warehouse/pull/73))

### Chore
- Remove dead components, move the rest onto colour tokens ([#83](https://github.com/Nerajno/slide_warehouse/pull/83))
- Add arm64 and linux-x64 native bindings to lockfile ([#58](https://github.com/Nerajno/slide_warehouse/pull/58))

## [2026-07]

### Added
- Privacy-respecting analytics ([#55](https://github.com/Nerajno/slide_warehouse/pull/55))
- WCAG 2.4.8 breadcrumb navigation ([#54](https://github.com/Nerajno/slide_warehouse/pull/54))
- Per-deck dynamic OG images via `nuxt-og-image` ([#48](https://github.com/Nerajno/slide_warehouse/pull/48))

### Fixed
- Promote "Book a Talk" CTA with `mailto` ([#56](https://github.com/Nerajno/slide_warehouse/pull/56))
- Add missing `recently-updated` sort option ([#53](https://github.com/Nerajno/slide_warehouse/pull/53))

### Changed
- Amplify the design system, fix deck routes, wire up lint ([#57](https://github.com/Nerajno/slide_warehouse/pull/57))

## [2026-06]

### Added
- Recently Updated sort filter ([#52](https://github.com/Nerajno/slide_warehouse/pull/52))
- Search autocomplete / type-ahead ([#51](https://github.com/Nerajno/slide_warehouse/pull/51))
- PDF export via Decktape GitHub Actions ([#49](https://github.com/Nerajno/slide_warehouse/pull/49))

### Fixed
- WCAG audit — iframe sandbox, `aria-hidden` SVG, WCAG tests ([#45](https://github.com/Nerajno/slide_warehouse/pull/45))
- Remove empty placeholder URL fields from deck content ([#42](https://github.com/Nerajno/slide_warehouse/pull/42))
- Mobile nav focus management, `aria-controls`, Escape key ([#41](https://github.com/Nerajno/slide_warehouse/pull/41))
- Consolidate data layer to Nuxt Content v3 ([#40](https://github.com/Nerajno/slide_warehouse/pull/40))
- Switch filter pills to `aria-pressed`, `role=group` ([#39](https://github.com/Nerajno/slide_warehouse/pull/39))
- Rename "Talks" stat label to "Deliveries" in SpeakerOverview ([#38](https://github.com/Nerajno/slide_warehouse/pull/38))
- Wrap decorative CTA arrows in `aria-hidden` spans ([#36](https://github.com/Nerajno/slide_warehouse/pull/36))
- Harden DeckViewer iframe sandbox and `postMessage` origin validation ([#35](https://github.com/Nerajno/slide_warehouse/pull/35))
- Migrate Nuxt Content v2→v3 and fix Speaking Circuit empty state ([#34](https://github.com/Nerajno/slide_warehouse/pull/34))
- Use canonical site URL for OG image and `runtimeConfig` ([#33](https://github.com/Nerajno/slide_warehouse/pull/33))

### Documentation
- Restructure stacked PRD — eliminate colliding §1 numbering ([#50](https://github.com/Nerajno/slide_warehouse/pull/50))
- Updated performance budget (`Issue-11/Updated performance budget`) ([#47](https://github.com/Nerajno/slide_warehouse/pull/47))
- Record build time in PRD performance budget ([#46](https://github.com/Nerajno/slide_warehouse/pull/46))

### Chore
- Verify P3 features already implemented (tests) ([#44](https://github.com/Nerajno/slide_warehouse/pull/44))
- Add deck viewer UX regression tests (US-2.5, BUG-1) ([#43](https://github.com/Nerajno/slide_warehouse/pull/43))
- Verify social links accessibility already compliant (tests) ([#37](https://github.com/Nerajno/slide_warehouse/pull/37))
