# ADR-0002: Deploy as a statically prerendered site on Netlify

## Status

Accepted

## Date

2026-10-16

## Context

Slide Warehouse serves Reveal.js slide decks (`public/reveals/*`) and content-driven catalogue pages with low write frequency. Hosting needs custom security/cache headers (`X-Frame-Options: SAMEORIGIN`, `X-Content-Type-Options: nosniff`, `Referrer-Policy`, immutable caching for `/reveals/*`) and an edge function endpoint for analytics without running a full Node.js SSR server.

Deployment config churned on day one (2026-04-14, no PRs): `2565e34` started with `publish = ".output/public"` and `NUXT_PRESET = "netlify"`, `a603384` tried `.netlify/publish`, `d927751` switched to `NITRO_PRESET`, `a02c500` switched to `npm run generate` + `.output/public`, and `67c1bc7` dropped the invalid Nitro preset. Later on 2026-05-05 (no PRs), `255bd55` switched `command` back to `npm run build` with an SPA catch-all redirect (`/* → /index.html` with status 200), and `ae0d094` changed `publish` to `"dist"`.

Because Netlify serves static files without a Nuxt server, leaving deck routes as `ssr: true` caused direct `/decks/<slug>` links to fall through the catch-all redirect to `/index.html` and hydrate as the homepage.

## Decision

Deploy Slide Warehouse as a statically prerendered site on Netlify:

- Keep `netlify.toml` with Node 22 (`NODE_VERSION = "22"`, matching `.nvmrc`), SPA fallback redirect, security headers, and `Cache-Control: public, max-age=31536000, immutable` for `/reveals/*`.
- Explicitly prerender all directly loadable routes in `nuxt.config.ts` via `routeRules` (`/`, `/about`, `/legacy`, `/decks/**`, `/topics/**`) and enable `nitro.prerender.crawlLinks = true` so newly linked decks are emitted without editing a manual route list.
- Guard prerender configuration with `tests/prerender-routes.test.ts`.

Note on `publish = "dist"` vs `.output/public`: `netlify.toml` currently declares `command = "npm run build"` and `publish = "dist"`, while Nuxt 3/Nitro emits static assets to `.output/public` (and creates a `dist` symlink to `.output/public` when running `nuxt generate`). This mismatch is documented here as existing config drift rather than silently rewritten.

## Alternatives considered

### Server-side rendering (SSR) with Nitro `netlify` preset

- **Pros:** Renders dynamic routes on demand without precomputing every route at build time.
- **Cons:** Introduces cold-start latency, server function complexity, and runtime cost for a catalogue that only changes on git pushes. Leaving `ssr: true` without an active server silently broke direct deck URLs.
- **Rejected because:** Every route is known at build time from `content/`, so static prerendering gives faster responses, simpler debugging, and reliable per-route OG meta tags.

### Client-side SPA fallback only (no prerendering)

- **Pros:** Fastest build; single `index.html` entry point.
- **Cons:** Direct links to `/decks/<slug>` hit the catch-all redirect, serve homepage meta/OG tags to link unfurlers, and previously hydrated as `/` instead of the deck page.
- **Rejected because:** Shareable deck URLs and accurate Open Graph previews are core product requirements.

## Consequences

### Positive

- Direct links to decks, topics, `/about`, and `/legacy` serve pre-built HTML with accurate titles and OG tags.
- `crawlLinks: true` automatically picks up newly added decks linked from the homepage.
- Immutable caching on `/reveals/*` keeps repeat slide deck loads fast.
- `NODE_VERSION = "22"` aligns Netlify builds with `.nvmrc` and CI.

### Negative / Trade-offs

- Every new deck or content edit requires a rebuild/redeploy.
- `netlify.toml` (`publish = "dist"` with `command = "npm run build"`) diverges from `.output/public` (referenced in `PR #76` and created via symlink only by `nuxt generate`); any build-command or preset change must verify the published directory contains the prerendered routes.

## Links

- Early commits (no PR): `2565e34`, `a603384`, `d927751`, `a02c500`, `67c1bc7` (2026-04-14); `255bd55`, `ae0d094` (2026-05-05)
- [PR #76](https://github.com/Nerajno/slide_warehouse/pull/76) (`33a21fd`, 2026-10-16): prerender deck, topic, and legacy routes with `crawlLinks: true`
- [PR #132](https://github.com/Nerajno/slide_warehouse/pull/132) (`65841e5`, 2026-12-21): bump Netlify `NODE_VERSION` from 20 to 22 to match `.nvmrc`
- Related files: [netlify.toml](../../netlify.toml), [nuxt.config.ts](../../nuxt.config.ts), [tests/prerender-routes.test.ts](../../tests/prerender-routes.test.ts)
