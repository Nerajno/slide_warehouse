# ADR-0003: Migrate from shadcn-vue tokens to the `sw-*` design system

## Status

Accepted (token source values subsequently wired to `@nerajno/dialects` in [ADR-0004](./0004-dialects-token-spine.md))

## Date

2026-05-21

## Context

The early UI mixed shadcn-vue Tailwind semantic utilities (`border-border`, `text-muted-foreground`, `bg-primary`, `ring-ring`, etc.), unused `components/ui/badge` and `components/ui/button` primitives (which caused duplicate component name warnings in Nuxt auto-imports), and scattered raw palette classes plus hand-written `dark:` overrides.

That coupling made contrast fixes, theming, and visual consistency hard to verify across components and pages.

## Decision

Standardize component styling on semantic `--sw-*` CSS custom properties and Tailwind `sw.*` aliases:

- Replace shadcn-vue utility tokens with `--sw-*` tokens across components and pages (`9d494c2`, 2026-05-21; no PR).
- Remove unused `components/ui/badge` and `components/ui/button` files.
- Consolidate reusable UI primitives in `assets/css/component.css` and token definitions in `assets/css/tokens.css`.
- Remove dead unreferenced components and enforce token-only usage in `components/`, `pages/`, `layouts/`, `app.vue`, and `error.vue` (with `components/OgImage/` exempt because Satori needs literals) via `tests/no-raw-colours.test.ts` ([PR #83](https://github.com/Nerajno/slide_warehouse/pull/83)).

## Alternatives considered

### Keep shadcn-vue semantic tokens and `components/ui/*`

- **Pros:** Familiar convention for teams already using shadcn-vue generators.
- **Cons:** Triggered duplicate component name warnings in Nuxt, left unused wrapper files around, and encouraged mixing raw Tailwind palette classes with theme overrides instead of enforcing project-specific semantic roles (surface, CTA, rail, status).
- **Rejected because:** A thin, repo-owned `--sw-*` contract matched the small component set with less indirection and cleaner contrast auditing.

### Keep raw Tailwind palette utilities with `dark:` variants per component

- **Pros:** Zero upfront CSS token authoring.
- **Cons:** Repeated light/dark decisions in every template made regressions like low-contrast text and mismatched accent hues easy to introduce and hard to test automatically.
- **Rejected because:** Centralizing colours in CSS custom properties lets automated tests verify contrast across themes in one place.

## Consequences

### Positive

- Single semantic token vocabulary (`--sw-*`) decouples components from the underlying colour system, which later made adopting `@nerajno/dialects` ([ADR-0004](./0004-dialects-token-spine.md)) a token-layer swap with no component rewrites.
- Eliminated duplicate component name warnings from `components/ui/*`.
- `tests/no-raw-colours.test.ts` prevents accidental reintroduction of raw palette utilities, `dark:` overrides, hex codes, or `rgb()`/`hsl()` literals.

### Negative / Trade-offs

- Custom `--sw-*` tokens require maintaining `assets/css/tokens.css` and `assets/css/component.css` directly instead of dropping in upstream shadcn-vue updates.
- Residual helper dependencies (`radix-vue`, `reka-ui`, `class-variance-authority`, `clsx`, `tailwind-merge`) still remain in `package.json` and may need periodic pruning.

## Links

- Direct commit (no PR): `9d494c2` (2026-05-21, migrate components to `sw-*` tokens and delete `components/ui/badge` and `components/ui/button`)
- [PR #57](https://github.com/Nerajno/slide_warehouse/pull/57) (`7324eee`, containing `f4dd3e7`, 2026-07-28): amplified the `sw-*` system layer and removed six unreferenced components
- [PR #83](https://github.com/Nerajno/slide_warehouse/pull/83) (`27c5036`, 2026-10-17): removed remaining dead components, moved live ones onto `--sw-*` tokens, and added `tests/no-raw-colours.test.ts`
- Related files: [assets/css/tokens.css](../../assets/css/tokens.css), [tailwind.config.ts](../../tailwind.config.ts), [tests/no-raw-colours.test.ts](../../tests/no-raw-colours.test.ts)
