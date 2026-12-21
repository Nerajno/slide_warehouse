# Architecture Decision Records

This directory records the major architectural decisions behind Slide Warehouse, including the context, rejected alternatives, and trade-offs.

Decisions `0001`–`0005` are backfilled from repository history. Where early commits landed directly on `main` without a pull request, the exact commit SHA is cited instead of a PR number.

| ADR | Title | Status | Date |
| --- | --- | --- | --- |
| [0000-template.md](./0000-template.md) | ADR template | Template | — |
| [0001-nuxt-content-v3.md](./0001-nuxt-content-v3.md) | Use Nuxt 3 + Nuxt Content v3 as the single catalogue data layer | Accepted | 2026-06-28 |
| [0002-netlify-static-deploy.md](./0002-netlify-static-deploy.md) | Deploy as a statically prerendered site on Netlify | Accepted | 2026-10-16 |
| [0003-sw-design-system.md](./0003-sw-design-system.md) | Migrate from shadcn-vue tokens to the `sw-*` design system | Accepted (values sourced via [0004](./0004-dialects-token-spine.md)) | 2026-05-21 |
| [0004-dialects-token-spine.md](./0004-dialects-token-spine.md) | Adopt the `@nerajno/dialects` OKLCH token spine (`teach` surface) | Accepted | 2026-12-13 |
| [0005-supabase-analytics.md](./0005-supabase-analytics.md) | Use Supabase + Netlify Edge Function for privacy-light analytics | Accepted | 2026-11-01 |
