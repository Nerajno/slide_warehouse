# ADR-0005: Use Supabase + Netlify Edge Function for privacy-light analytics

## Status

Accepted

## Date

2026-11-01

## Context

The repository needed lightweight deck-view analytics to measure which talks get opened, from which referrers, and from which regions (for example, evaluating discovery flow without tracking individual visitors). Because Slide Warehouse is statically deployed on Netlify, there is no persistent application server to write metrics.

Third-party trackers introduce cookies, consent-banner overhead, and vendor scripts that conflict with a privacy-respecting presentation site.

## Decision

Track deck views with a Netlify Edge Function (`netlify/edge-functions/track-deck-view.ts`) writing to a Supabase Postgres table (`public.deck_views`):

- `composables/useAnalytics.ts` fires a non-blocking `POST /.netlify/functions/track-deck-view` on deck mount.
- The edge function attaches timestamp, user-agent, referrer, and Netlify geo (`country`, `city`) — no cookies and no persistent user identifiers — and returns HTTP 200 `{ tracked: false }` on Supabase failure so analytics never breaks page viewing.
- Schema lives in versioned SQL migrations under `supabase/migrations/`:
  - `20261028233500_create_deck_views.sql` creates `deck_views`, indexes on `deck_id` and `timestamp`, enables RLS, and adds an `anon` INSERT-only policy (`with check (deck_id <> '')`) with **no SELECT policy**.
  - `20261028235000_revoke_rls_auto_enable_execute.sql` runs `revoke execute on function public.rls_auto_enable() from public, anon, authenticated;` to clear Supabase security advisor warnings for `SECURITY DEFINER` exposure on the `ensure_rls` event-trigger function.
- Reads happen only via the Supabase dashboard/SQL Editor (service role).

## Alternatives considered

### Google Analytics / third-party SaaS tracker

- **Pros:** Turnkey dashboards with zero schema or edge-function code.
- **Cons:** Adds third-party scripts, cookies/fingerprinting concerns, consent-banner UX friction, and ad-blocker blind spots.
- **Rejected because:** Violates the project's no-cookie, no-third-party-tracker requirement.

### No analytics (Netlify server logs only)

- **Pros:** Zero database setup or environment variables.
- **Cons:** Limited retention, no structured querying across `deck_id`, referrer, and geo without log drains or paid add-ons.
- **Rejected because:** Basic SQL aggregation in Postgres gives direct visibility into deck discovery metrics.

## Consequences

### Positive

- Zero cookies, zero persistent identifiers, and zero client-side analytics SDKs.
- Strict least-privilege access: `anon` can only INSERT non-empty `deck_id` rows and cannot read analytics back; `rls_auto_enable()` is not executable by API roles.
- Analytics outages never degrade deck viewing because the edge function swallows insert errors cleanly.
- Schema changes are reproducible and reviewed in `supabase/migrations/`.

### Negative / Trade-offs

- Free-tier Supabase projects auto-pause after ~1 week of inactivity, causing the edge function to return `503` until restored.
- The edge function uses the legacy JWT anon key (`Authorization: Bearer`) rather than newer `sb_publishable_...` keys.
- No in-app analytics dashboard exists; metrics are queried directly via SQL in the Supabase dashboard.

## Links

- [PR #55](https://github.com/Nerajno/slide_warehouse/pull/55) (`ba3eedc`, 2026-07-15): initial `track-deck-view` edge function, `useAnalytics` composable, `ANALYTICS_SETUP.md`, and tests
- [PR #93](https://github.com/Nerajno/slide_warehouse/pull/93) (`fb23d44`, 2026-11-01): added `supabase/migrations/20261028233500_create_deck_views.sql` and `.mcp.json` scoped to `Slide_warehouse`
- [PR #92](https://github.com/Nerajno/slide_warehouse/pull/92) (`b1d493d`, 2026-11-01): revoked API `EXECUTE` on `rls_auto_enable()` and pointed `ANALYTICS_SETUP.md` at migrations
- Related files: [ANALYTICS_SETUP.md](../../ANALYTICS_SETUP.md), [composables/useAnalytics.ts](../../composables/useAnalytics.ts), [netlify/edge-functions/track-deck-view.ts](../../netlify/edge-functions/track-deck-view.ts), [supabase/migrations/20261028233500_create_deck_views.sql](../../supabase/migrations/20261028233500_create_deck_views.sql), [supabase/migrations/20261028235000_revoke_rls_auto_enable_execute.sql](../../supabase/migrations/20261028235000_revoke_rls_auto_enable_execute.sql)
