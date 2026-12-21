# AI Collaboration Note

Slide Warehouse was built with AI coding assistants under human architecture, review, and merge control. Every change that lands on `main` is verified by automated checks and reviewed before merge — I can defend every line in this repository, including code AI drafted.

## Tools Used

- **Claude Code** — feature and bugfix implementation, parallel worktree dispatch, and Playwright MCP accessibility/visual audits
- **Antigravity CLI (multi-agent orchestrator)** — brief-first pipeline pairing builder agents on isolated git worktrees with fresh-context reviewer/tester agents
- **GitHub Actions** — automated `typecheck`, `lint`, `test`, `build`, `e2e`, `gitleaks`, and `lychee` checks on every PR and push to `main`

## What AI Did vs. What I Owned

| Area | AI handled | I owned |
| --- | --- | --- |
| Scoping & tradeoffs | Drafted briefs, surfaced repo discrepancies, listed alternatives | Approved briefs, chose tradeoffs (e.g., deleting placeholder talks in `#101`, omitting an unmeasured Lighthouse badge in `#119`, excluding Reveal.js iframes in `#117`) |
| Implementation | Drafted Vue/TS components, tests, docs, ADRs, and GitHub Actions YAML on isolated branches | Set architecture and design direction (`@nerajno/dialects`, `sw-*` tokens, static Netlify deploy) |
| Verification | Ran Vitest, Playwright/axe, ESLint, `typecheck`, `lychee`, `gitleaks`, and fresh-context diff reviews | Reviewed results, decided when to fix vs. file follow-ups, and approved every merge to `main` |
| Production & governance | Prepared PRs and flagged risks (e.g., failing Netlify builds, duplicate Netlify sites) | Production changes, Netlify account decisions, and final merge approval |

## Where AI Got It Wrong

Four concrete mistakes preserved in git history, and how review or tooling caught them:

1. **Placeholder legacy talks shipped with 404 downloads** ([commit `255bd55`](https://github.com/Nerajno/slide_warehouse/commit/255bd55) → fixed in [PR #127](https://github.com/Nerajno/slide_warehouse/pull/127))
   - Three legacy entries (`css-mastery-2020`, `intro-to-javascript-2018`, `react-patterns-2019`) were committed with generic venues and no backing PDFs or thumbnails. The original placeholder guard didn't check that referenced files exist on disk.
   - **Catch:** Visual/content audit found the 404s. PR #127 removed the 3 entries and removed the exclusion list in `tests/legacy-decks.test.ts` so every `content/legacy/*.md` entry must resolve under `public/` and match its format badge.

2. **Focus-ring fix PR targeted the wrong base branch** ([PR #99](https://github.com/Nerajno/slide_warehouse/pull/99) → fixed in [PR #109](https://github.com/Nerajno/slide_warehouse/pull/109))
   - PR #99 merged the breadcrumb focus-ring fix (`#98`) into `fix/focus-ring-contrast` instead of `main`, leaving `main` without the fix until a later audit noticed `#98` was still open.
   - **Catch:** Git ancestry check during backlog triage showed `#98` wasn't on `main`. PR #109 re-landed the fix directly on `main`.

3. **CI workflow missed a `git+ssh://` lockfile dependency** ([PR #130](https://github.com/Nerajno/slide_warehouse/pull/130), fixed in commit [`ef0f828`](https://github.com/Nerajno/slide_warehouse/commit/ef0f828))
   - The initial `.github/workflows/ci.yml` draft ran `npm ci` directly on `ubuntu-latest`, unaware that `package-lock.json` resolves the public `@nerajno/dialects` package over `git+ssh://git@github.com/...`. Runners without an SSH key would have failed `npm ci` immediately. It also set `cancel-in-progress: true` globally, which would cancel in-flight `main` push runs during rapid merges.
   - **Catch:** Fresh-context reviewer agent caught both before the PR was even pushed. Commit `ef0f828` added HTTPS `insteadOf` rewrites before `npm ci` and scoped cancellation to `pull_request` events only.

4. **Dead `./LICENSE` link in `README.md`** (fixed in [PR #129](https://github.com/Nerajno/slide_warehouse/pull/129))
   - `README.md` linked to `./LICENSE` even though no `LICENSE` file existed anywhere in git history.
   - **Catch:** Running `lychee --offline README.md docs/` after installing prerequisites (`#111`) flagged the missing file immediately; PR #129 removed the broken link.

*(Additional audit-caught fixes: focus-ring contrast in [PR #97](https://github.com/Nerajno/slide_warehouse/pull/97), deck iframe focus indicator in [PR #128](https://github.com/Nerajno/slide_warehouse/pull/128), and factual key/count nits in ADR 0004 caught by fresh-context review in [PR #136](https://github.com/Nerajno/slide_warehouse/pull/136).)*

## How AI Output Gets Verified

Every PR runs through automated and human gates before merge:

- **Static checks:** `npm run typecheck` (`vue-tsc` strict mode) and `npm run lint` (ESLint)
- **Unit & component tests:** `npm test` — 46 Vitest files (310 tests), including schema/doc drift guards and content asset checks
- **End-to-end & accessibility:** `npm run test:e2e` — 19 Playwright + `@axe-core/playwright` checks across 5 routes in both light and dark themes
- **Link & secret checks:** `lychee` (`links.yml` on PRs and weekly against production) and `gitleaks` (secret scanning)
- **Fresh-context review:** A separate reviewer agent audits diffs against the approved brief's acceptance criteria before returning a PR
- **Failure verification:** CI failure detection was proven with a deliberate failing test on throwaway draft [PR #131](https://github.com/Nerajno/slide_warehouse/pull/131) (`CI/test` failed in 1m33s; PR closed and branch deleted)

## Data Handling

- **No secrets or PII shared with models:** API keys and tokens live in local `.env` (git-ignored) or Netlify/GitHub secrets — never pasted into prompts or committed to the repo.
- **Public repository only:** All source, content, and migrations are public in `Nerajno/slide_warehouse`.
- **Analytics privacy:** View tracking (`supabase/migrations/20261028233500_create_deck_views.sql`) stores `deck_id`, `timestamp`, `user_agent`, `referrer`, `country`, and `city` — no cookies, IP addresses, user IDs, or email addresses.
