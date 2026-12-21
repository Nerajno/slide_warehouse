# Operations

Deployment, environment promotion, observability, and security notes for Slide Warehouse (VWC 6-10–6-18).

## Deploy

- **Hosting:** Netlify (`stellular-duckanoo-18bf92`, live domain `https://slides.developingdvlpr.com/`)
- **Build command:** `npm run build` (`netlify.toml`)
- **Publish directory:** `netlify.toml` specifies `dist`; Netlify site settings point to `.output/public` (see [ADR 0002](./adr/0002-netlify-static-deploy.md) for the tracked symlink/config note)
- **Node version:** `22` (`.nvmrc` and `netlify.toml` `NODE_VERSION = "22"`)
- **PDF export:** `.github/workflows/pdf-export.yml` runs on pushes to `public/reveals/**` or via manual `workflow_dispatch` (optional `deck_id` input). It serves `public/`, renders each deck with `decktape reveal` at `1920x1080` into `public/pdfs/`, and uploads the PDFs as a GitHub Actions artifact (`retention-days: 30`) rather than committing binaries back to `main`.

> **Known deploy issue:** Netlify builds have been returning `exit code 2` (~16–18s) since PR #129 (`fb024fa`). GitHub Actions CI/build passes on Node 22. Checking the raw build log in Netlify is the next step to resolve it.

## Environment Promotion

```text
Feature branch / PR
  ├─ GitHub Actions required checks: typecheck, lint, test, build
  ├─ GitHub Actions non-required checks: e2e (Playwright + axe), gitleaks, Link Check (on path match)
  └─ Netlify Deploy Preview (automatic per PR)
        │
        ▼ (owner reviews & merges to main)
main branch
  ├─ GitHub Actions CI re-runs (cancel-in-progress disabled on main pushes)
  └─ Netlify Production Deploy → https://slides.developingdvlpr.com/
```

There is no separate staging environment — Netlify deploy previews serve as the pre-merge review environment for this public static site. Branch protection on `main` requires `typecheck`, `lint`, `test`, and `build` and blocks force-pushes and branch deletion.

## Observability

- **Analytics (`public.deck_views` in Supabase):** Written asynchronously by `netlify/edge-functions/track-deck-view.ts` (mounted at `/.netlify/functions/track-deck-view`).
  - **Recorded columns:** `id`, `deck_id`, `timestamp`, `user_agent`, `referrer`, `country`, `city`, `created_at`
  - **Not recorded (no PII):** no IP addresses, cookies, accounts, localStorage tracking IDs, or email addresses
- **Build & runtime logs:**
  - Netlify deploy logs: [stellular-duckanoo-18bf92 deploys](https://app.netlify.com/projects/stellular-duckanoo-18bf92/deploys)
  - CI, E2E, link check, and PDF export logs: [GitHub Actions](https://github.com/Nerajno/slide_warehouse/actions)
- **Performance targets:** Defined in [`README.md` — Performance Targets](../README.md#performance-targets) (Lighthouse Performance ≥ 90, Accessibility 100, LCP < 2.5s, JS bundle < 150 KB). *Lighthouse CI enforcement is a v2 follow-up.*

## Security

- **Authentication (6-15 — N/A):** No authentication or user accounts — Slide Warehouse is a public read-only presentation archive by design.
- **Secrets & environment variables (6-16):**
  - `.env` and `.env.*` (except `.env.example`) are git-ignored.
  - Only `NUXT_PUBLIC_*` values are exposed to the client bundle (`runtimeConfig.public`).
  - Automated secret scanning runs on every PR and push to `main` via the `gitleaks` job in `.github/workflows/ci.yml` (`fetch-depth: 0`).
- **Database access (Supabase RLS):**
  - Row Level Security is enabled on `public.deck_views`.
  - Anonymous clients (`anon`) have an **insert-only** policy (`with check (deck_id <> '')`) — no `SELECT`, `UPDATE`, or `DELETE` policies.
  - `EXECUTE` on `public.rls_auto_enable()` is revoked from `public`, `anon`, and `authenticated`.
- **Input validation & XSS (6-17):**
  - Search input is capped at `MAX_SEARCH_LENGTH = 100` in both `components/SearchBar.vue` (`:maxlength`) and `composables/useSearch.ts` (truncation before updating store / URL query), covered by `tests/search-max-length.test.ts`.
  - User input is never rendered with `v-html`; Vue template escaping applies everywhere.
  - Embedded Reveal.js decks run inside a sandboxed `<iframe>` (`sandbox="allow-scripts"`, no `allow-same-origin`).
- **LLM / prompt security (6-18 — N/A):** No LLM or AI features exist at runtime.
