# ADR-0001: Use Nuxt 3 + Nuxt Content v3 as the single catalogue data layer

## Status

Accepted

## Date

2026-06-28

## Context

Slide Warehouse is a repository of conference talk decks, speaking history, legacy downloads, and speaker metadata maintained by a single author in git.

The project started on Nuxt 3 with `@nuxt/content` v2.13.4 (initial commit `2565e34`, 2026-04-14; no PR). On 2026-04-27, commit `0cfa820` (no PR) added `data/decks.json` and a `/api/decks` server endpoint alongside `content/decks/*.md`. Having two sources of truth caused drift, untyped frontmatter, and empty-state bugs such as the Speaking Circuit showing zero events.

## Decision

Standardize on Nuxt 3 with `@nuxt/content` v3 (`^3.14.0` in `package.json`, backed by `better-sqlite3` `^12.11.1`) as the single catalogue data layer:

- Define Zod-validated collections in `content.config.ts`: `decks`, `legacy`, `history`, and `speaker`.
- Query all collections with `queryCollection(...)` instead of v2 `queryContent(...)` or `/api/decks`.
- Delete `data/decks.json` and `server/api/decks.get.ts`.

## Alternatives considered

### Keep `@nuxt/content` v2 + `/api/decks` (`data/decks.json`)

- **Pros:** No migration work; simple JSON manifest.
- **Cons:** Two sources of truth (`data/decks.json` vs `content/decks/*.md`) drifted out of sync, lacked schema validation across decks/history/legacy/speaker, and required a server API route that conflicts with static-only hosting.
- **Rejected because:** Dual-source ambiguity broke reliability and added maintenance overhead for every new talk.

### External headless CMS or database for catalogue metadata

- **Pros:** Web UI for editing metadata; dynamic queries without rebuilding.
- **Cons:** Adds external service coupling, credentials, and sync complexity for content that already lives in git right next to `public/reveals/`.
- **Rejected because:** Git-versioned Markdown/JSON reviewed via PRs matches the solo-author static-site workflow better.

## Consequences

### Positive

- Single source of truth for decks, legacy talks, speaking history, and speaker metadata.
- Build-time Zod schema validation in `content.config.ts` catches missing/malformed fields before deploy.
- Content updates ship in the same commit/PR as reveal HTML assets.
- Zero runtime API dependency for catalogue reads, enabling full static prerendering.

### Negative / Trade-offs

- Requires `better-sqlite3` native bindings in CI/local environments (including cross-platform lockfile entries).
- Migrating from v2 required rewriting `queryContent` calls to `queryCollection` and adapting schema/config conventions.

## Links

- Early commits (no PR): `2565e34` (initial Nuxt 3 + `@nuxt/content` v2.13.4, 2026-04-14), `0cfa820` (`data/decks.json` + `/api/decks`, 2026-04-27)
- [PR #32](https://github.com/Nerajno/slide_warehouse/pull/32) (`2b4061e`, 2026-06-27): added `content.config.ts` schemas and `content/history/*.json`, removed v2 `content:` config from `nuxt.config.ts`
- [PR #34](https://github.com/Nerajno/slide_warehouse/pull/34) (`4f79fa0`, 2026-06-27): upgraded `@nuxt/content` v2 → v3 and migrated `queryContent` → `queryCollection`
- [PR #40](https://github.com/Nerajno/slide_warehouse/pull/40) (`da13b92`, 2026-06-28): consolidated data layer to Nuxt Content v3, removed `data/decks.json` and `server/api/decks.get.ts`
- Related files: [content.config.ts](../../content.config.ts), [package.json](../../package.json), [tests/data-layer.test.ts](../../tests/data-layer.test.ts)
