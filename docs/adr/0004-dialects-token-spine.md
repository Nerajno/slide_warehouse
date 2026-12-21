# ADR-0004: Adopt the `@nerajno/dialects` OKLCH token spine (`teach` surface)

## Status

Accepted

## Date

2026-12-13

## Context

After [ADR-0003](./0003-sw-design-system.md), Slide Warehouse had clean `--sw-*` semantic aliases, but the underlying hex values, font imports (Google Fonts), theme initialization script, and contrast checks were maintained solely inside this repo. Across sibling sites under `@nerajno`, maintaining separate hand-tuned colour scales caused visual drift and repeated accessibility fixes.

## Decision

Adopt `@nerajno/dialects` (pinned to `github:Nerajno/dvlpr-dialects#v0.1.0` in `package.json`) as the OKLCH token spine on the `teach` surface (chalkboard teal accent, Fraunces display, Plus Jakarta Sans body, JetBrains Mono mono):

- Import `@nerajno/dialects/fonts.css` and `@nerajno/dialects/tokens.css` before local CSS in `assets/css/main.css` so fonts are self-hosted via fontsource packages instead of Google Fonts.
- Set `data-surface="teach"` in `nuxt.config.ts` `app.head.htmlAttrs` and inline `@nerajno/dialects/theme-init.js` before first paint (migrating saved preference from `sw-theme` to `theme` and defaulting first visits to the OS preference).
- Keep all `--sw-*` custom properties in `assets/css/tokens.css` as aliases or `color-mix(in oklch, ...)` derivations over spine tokens so existing components did not need rewriting.
- Add the Dialects Tailwind preset in `tailwind.config.ts`.
- Verify resolved light/dark colours, WCAG contrast (34 pairs × 2 modes = 68 checks), focus-ring opacity/offset, and ΔE separation with `tests/helpers/resolve-tokens.ts` and `tests/dialects-tokens.test.ts`.

Documented local overrides where the spine falls short:

- Upcoming/now amber maps to `--dial-learn` (ochre) because `--dial-build` sits ΔE 6 from `--danger`.
- Light `--sw-warning` is darkened locally via `color-mix(in oklch, var(--warning) 70%, var(--text-strong))` because the spine's light `--warning` measures 2.3:1 on cards (< 3:1 SC 1.4.11).
- Dark `--sw-primary-bg` mixes `--accent` into `--bg-card` because dark `--accent-soft` (~3.8:1) cannot hold body text.
- The cyan topic swatch shifted from hue ~222 to ~233 to maintain ΔE 10 separation from the teal accent.

## Alternatives considered

### Keep standalone hex tokens inside `slide_warehouse`

- **Pros:** No external GitHub dependency; no local overrides needed for spine discrepancies.
- **Cons:** Duplicates palette, typography, and theme-init logic across sibling projects, relies on external Google Fonts requests, and lacks perceptually uniform OKLCH mixing.
- **Rejected because:** A shared OKLCH spine keeps the brand system cohesive and makes contrast math predictable across modes.

### Rewrite all components directly to raw Dialects class names

- **Pros:** Eliminates the `--sw-*` alias layer.
- **Cons:** Large diff across every template/page, higher merge-conflict risk, and loses site-specific semantic roles like `--sw-cta` and `--sw-rail-live`.
- **Rejected because:** Aliasing `--sw-*` over spine tokens delivered the migration cleanly without churning components.

## Consequences

### Positive

- Self-hosted fonts remove runtime Google Fonts requests and prevent fallback flashes.
- OKLCH `color-mix()` derivations and automated resolution tests (`tests/dialects-tokens.test.ts`) measure true rendered contrast across both themes.
- Focus rings (`#87`, `#98`) are opaque and meet ≥3:1 contrast on every surface and topic swatch.
- Theme initialization matches OS preference on first visit instead of forcing dark mode.

### Negative / Trade-offs

- Dependency is pinned to a GitHub tag (`github:Nerajno/dvlpr-dialects#v0.1.0`), so CI needs git HTTPS rewrite rules for public GitHub deps (see `.github/workflows/ci.yml`).
- Several local `color-mix()` workarounds must stay until upstream `@nerajno/dialects` adjusts light `--warning` and dark `--accent-soft`.
- Satori (`nuxt-og-image`) cannot read variable woff2 fonts, so `nuxt.config.ts` keeps static Google/local woff font configs for `components/OgImage/DeckCard.vue`.

## Links

- [PR #96](https://github.com/Nerajno/slide_warehouse/pull/96) (`8833ddb`, 2026-12-13): add `@nerajno/dialects` v0.1.0, teach surface tokens, Tailwind preset, self-hosted fonts, and contrast tests
- [PR #100](https://github.com/Nerajno/slide_warehouse/pull/100) (`408e2fe`, 2026-12-13): focus-ring contrast and offset fixes (`#87`, `#98`)
- Related files: [assets/css/main.css](../../assets/css/main.css), [assets/css/tokens.css](../../assets/css/tokens.css), [nuxt.config.ts](../../nuxt.config.ts), [tailwind.config.ts](../../tailwind.config.ts), [tests/dialects-tokens.test.ts](../../tests/dialects-tokens.test.ts)
