# Architecture & Data Model

System architecture, runtime flows, and data schemas for **Slide Warehouse**. Every path, collection, table, and workflow below maps directly to this repository.

> **Source-of-truth notes (discrepancies verified against the repo)**
> - `.claude/rules/content-schema.md` does not exist in this repository; [`content.config.ts`](../content.config.ts) is the canonical schema and [`types/index.ts`](../types/index.ts) holds app-level TypeScript interfaces.
> - Pinia store lives at `stores/deckStore.ts` (exports `useDeckStore`), not `stores/decks.ts`.
> - Analytics handler is a Netlify **Edge Function** at `netlify/edge-functions/track-deck-view.ts` (not `netlify/functions/`), routed at `/.netlify/functions/track-deck-view` via `export const config = { path: "/.netlify/functions/track-deck-view" }`.
> - `content/history.json` exists on disk alongside `content/history/*.json`, but `content.config.ts` only loads `history/*.json` for the `history` collection.
> - In `content.config.ts`, `decks` and `legacy` omit `title` and `description` because Nuxt Content v3 `type: 'page'` collections provide page metadata implicitly. See [Schema Discrepancies](#schema-discrepancies) below for the full diff against `types/index.ts`.

---

## System Architecture

```mermaid
flowchart TD
  subgraph Authoring["Git Repository Content and Assets"]
    CDecks["content/decks/*.md (decks collection)"]
    CLegacy["content/legacy/*.md (legacy collection)"]
    CHistory["content/history/*.json (history collection)"]
    CSpeaker["content/speaker.json (speaker collection)"]
    PReveals["public/reveals/ (Reveal.js HTML decks)"]
    PLegacyFiles["public/legacy-files/ (PDF, PPTX, Keynote)"]
    PLegacyThumbs["public/legacy-thumbnails/ (slide thumbnails)"]
  end

  subgraph NuxtApp["Nuxt 3 Application (nuxt.config.ts)"]
    Pages["pages/ (index, about, legacy, decks/[id], topics/)"]
    Components["components/ (DeckCard, DeckGrid, HistorySection, LegacyDeckGrid, OgImage/DeckCard)"]
    Composables["composables/ (useDecks, useAnalytics, useRecentDecks, useSearch, useTopics, useTheme, useCopyLink)"]
    Store["stores/deckStore.ts (Pinia useDeckStore)"]
    Utils["utils/deck.ts (deckSlug, isDisplayed, forDisplay, withSlug)"]
    ContentMod["@nuxt/content v3 (better-sqlite3 queryCollection)"]
    HideMod["modules/hide-reveals.ts (strips hidden reveals on build)"]
    OgMod["nuxt-og-image (Satori DeckCard)"]
  end

  subgraph Netlify["Netlify Hosting and Edge Runtime (netlify.toml)"]
    Build["Build: npm run build (Node 22, publish dist)"]
    CDN["Static CDN + headers (immutable /reveals/*)"]
    EdgeFn["netlify/edge-functions/track-deck-view.ts (POST /.netlify/functions/track-deck-view)"]
  end

  subgraph Supabase["Supabase Analytics (supabase/migrations/)"]
    DeckViews["public.deck_views (RLS enabled, anon INSERT only)"]
  end

  subgraph Actions["GitHub Actions (.github/workflows/)"]
    CI["ci.yml (typecheck, lint, test, build, e2e)"]
    Links["links.yml (local legacy asset check + lychee)"]
    Pdf["pdf-export.yml (decktape Reveal.js PDF artifacts)"]
  end

  CDecks --> ContentMod
  CLegacy --> ContentMod
  CHistory --> ContentMod
  CSpeaker --> ContentMod

  ContentMod --> Store
  ContentMod --> Pages
  ContentMod --> Components
  Utils --> Store
  Utils --> Pages
  Composables --> Pages
  Store --> Composables
  Components --> Pages
  OgMod --> Pages

  CDecks --> HideMod
  PReveals --> Build
  PLegacyFiles --> Build
  PLegacyThumbs --> Build
  HideMod --> Build
  Pages --> Build
  Build --> CDN

  CDN -->|"GET /decks/:id and /reveals/*"| Pages
  Composables -->|"async POST deckId"| EdgeFn
  EdgeFn -->|"POST /rest/v1/deck_views"| DeckViews

  PReveals --> Pdf
  CLegacy --> Links
  PLegacyFiles --> Links
  PLegacyThumbs --> Links
  Pages --> CI
```

### Build & Visibility Enforcement

- `nuxt.config.ts` prerenders `/`, `/about`, `/legacy`, `/decks/**`, and `/topics/**` with `nitro.prerender.crawlLinks: true`.
- `modules/hide-reveals.ts` runs on Nitro's `compiled` hook in production builds (skipped in `nuxt dev`). It reads frontmatter from `content/decks/*.md` and deletes from the built `publicDir`:
  - the entire `reveals/<dir>` folder when `displayedStatus === false`, or when every entry in `versions[]` has `displayedStatus === false`;
  - individual `reveals/<dir>/<revealFile>` files for hidden versions.
- It rejects any `revealBasePath` that resolves outside `publicDir`.
- `netlify.toml` serves `/*` with `X-Frame-Options: SAMEORIGIN`, `X-Content-Type-Options: nosniff`, `Referrer-Policy: strict-origin-when-cross-origin`, and `/reveals/*` with `Cache-Control: public, max-age=31536000, immutable`.

### GitHub Actions Workflows

| Workflow | Triggers | What It Does |
| --- | --- | --- |
| `.github/workflows/ci.yml` | PR and push to `main` | Runs `typecheck`, `lint`, `test` (Vitest), `build`, and `e2e` (Playwright Chromium). |
| `.github/workflows/links.yml` | Weekly cron (`0 9 * * 1`), `workflow_dispatch`, PRs touching `content/**`, `public/legacy-files/**`, `public/legacy-thumbnails/**`, `README.md`, `docs/**` | Verifies local `fileUrl` / `thumbnailUrl` paths in `content/legacy/*.md` exist under `public/`, then runs `lychee` against the live sitemap, `README.md`, and `docs/`. Opens or updates a `[Link Check] Broken links detected` issue on scheduled/manual failures. |
| `.github/workflows/pdf-export.yml` | Push to `main` touching `public/reveals/**`, `workflow_dispatch` (optional `deck_id`) | Serves `public/` via `http-server`, exports Reveal.js HTML files to 1920x1080 PDFs with `decktape`, uploads `public/pdfs/` as a 30-day workflow artifact. |

---

## Opening a Deck (Sequence)

Traces a visitor navigating to `/decks/:id` in `pages/decks/[id].vue`.

```mermaid
sequenceDiagram
  autonumber
  actor Visitor
  participant Page as "pages/decks/[id].vue"
  participant Content as "@nuxt/content queryCollection('decks')"
  participant DeckUtil as "utils/deck.ts"
  participant Frame as "Sandboxed Reveal.js iframe"
  participant Recent as "useRecentDecks (localStorage)"
  participant Analytics as "useAnalytics"
  participant Edge as "netlify/edge-functions/track-deck-view.ts"
  participant DB as "Supabase public.deck_views"

  Visitor->>Page: Open /decks/:id (optional ?v=N)
  Page->>Content: where('path', '=', '/decks/:id').first()
  Content-->>Page: Deck row (or null)
  Page->>DeckUtil: isDisplayed(row)
  alt Missing or hidden deck
    Page-->>Visitor: HTTP 404 (Deck not found)
  else Visible deck
    Page->>DeckUtil: forDisplay(row) (filter hidden versions, set id from stem, resolve currentVersion)
    DeckUtil-->>Page: Visible DeckFrontmatter
    Page->>Content: queryCollection('decks').all() for related talks
    Content-->>Page: All decks -> withSlug() (filter displayedStatus, match shared tags, max 3)
    Page->>Page: On mount, watch ?v= query and pick version if present in versionOptions
    Page->>Page: Compute revealSrc = revealBasePath / (version.revealFile ?? vN.html)
    Page->>Frame: Render iframe with sandbox="allow-scripts" and src=revealSrc
    Frame-->>Visitor: Interactive Reveal.js deck (@load clears skeleton)
    par Client-side mount side effects (non-blocking)
      Page->>Recent: addRecent(route.params.id) -> localStorage['sw:recent'] (max 6)
    and Async analytics beacon
      Page->>Analytics: trackDeckView(route.params.id)
      Analytics->>Edge: POST /.netlify/functions/track-deck-view { deckId }
      Edge->>Edge: Attach timestamp, user-agent, referer, context.geo (country, city)
      Edge->>DB: POST /rest/v1/deck_views (Bearer SUPABASE_ANON_KEY)
      DB-->>Edge: Insert accepted (RLS anon insert policy)
      Edge-->>Analytics: HTTP 200 { tracked: true | false }
    end
  end
```

Notes on version resolution and focus:
- `pages/decks/[id].vue` queries by `path`, not `id`, because Nuxt Content v3 overwrites `id` on `type: 'page'` collections with the source file path (`decks/decks/<slug>.md`).
- When `?v=N` matches a visible option in `versionOptions`, `selectedVersion` switches to `N`. Selecting a non-current version updates `?v=` via `router.replace`; selecting `currentVersion` clears `?v=`.
- The iframe uses `sandbox="allow-scripts"` and `allow="fullscreen"`. Keyboard focus state is mirrored onto the wrapper via `data-focused` because Tab into a sandboxed iframe leaves `:focus-within` unset in Chromium.
- Analytics failures are swallowed with `console.warn` so page rendering is never blocked. Missing Supabase env vars return `503` from the edge function.

---

## Data Model

### Content Collections ER Diagram (`content.config.ts`)

```mermaid
erDiagram
  decks ||--o{ deck_versions : "versions"
  decks ||--o{ deck_resources : "resources"
  speaker ||--o| speaker_social_handles : "socialHandles"
  speaker ||--o{ speaker_links : "links"
  speaker ||--o| speaker_stats : "stats"
  speaker ||--o| speaker_recent_talk : "recentTalk"
  speaker ||--o{ speaker_pipeline : "pipeline"

  decks {
    string id "optional (overwritten by Content v3)"
    string_array tags "default empty array"
    number slideCount "optional"
    number durationMinutes "optional"
    number currentVersion "optional"
    string tier "optional"
    string conference "optional"
    string location "optional"
    string conferenceUrl "optional"
    string videoUrl "optional"
    string status "optional"
    boolean downloadable "optional"
    boolean featured "optional"
    boolean displayedStatus "default true"
    boolean mostRecent "optional"
    object preview "optional ({ variant, line? })"
    string revealBasePath "optional"
    string createdAt "optional"
    string updatedAt "optional"
    string_array events "optional"
    string thumbnail "optional"
  }

  deck_versions {
    number version "required"
    string label "required"
    string date "required"
    string revealFile "required"
    string changes "optional"
    boolean displayedStatus "default true"
  }

  deck_resources {
    string label "required"
    string url "required"
  }

  legacy {
    string_array tags "default empty array"
    string format "optional"
    string fileUrl "optional"
    string thumbnailUrl "optional"
    string conference "optional"
    string date "optional"
    boolean downloadable "optional"
  }

  history {
    string id "required"
    string conference "required"
    string date "required"
    string location "required"
    string status "required"
    number year "required"
  }

  speaker {
    string name "required"
    string bio "required"
  }

  speaker_social_handles {
    string x "optional"
    string github "optional"
    string devto "optional"
  }

  speaker_links {
    string label "required"
    string url "required"
  }

  speaker_stats {
    number totalTalks "required"
    number conferencesCount "required"
    number since "required"
  }

  speaker_recent_talk {
    string title "required"
    string conference "required"
    string hashtag "optional"
    string location "optional"
    string date "required"
    number durationMinutes "optional"
    string deckSlug "optional"
    string recordingUrl "nullable, optional"
  }

  speaker_pipeline {
    string name "required"
    string location "optional"
    string date "required"
    string status "required"
  }
```

### Collection Tables (`content.config.ts`)

#### `decks` (`type: 'page'`, `source: 'decks/*.md'`)

| Field | Zod Type | Default / Optionality | Notes |
| --- | --- | --- | --- |
| `id` | `z.string()` | Optional | Overwritten by Nuxt Content v3 on `type: 'page'` collections with the source path; `deckSlug()` derives route slug from `stem`. |
| `tags` | `z.array(z.string())` | Default `[]` | Topic tags used for filtering and related talks. |
| `slideCount` | `z.number()` | Optional | Total slide count. |
| `durationMinutes` | `z.number()` | Optional | Talk length in minutes. |
| `currentVersion` | `z.number()` | Optional | Active version number; falls back to newest visible version when hidden. |
| `versions` | `z.array(object)` | Optional | Delivery history entries (see sub-table below). |
| `tier` | `z.string()` | Optional | Talk length label fallback (e.g. `'30min'`, `'45min'`, `'60min'`). |
| `conference` | `z.string()` | Optional | Event name. |
| `location` | `z.string()` | Optional | Event city/location. |
| `conferenceUrl` | `z.string()` | Optional | Link to conference site. |
| `videoUrl` | `z.string()` | Optional | Recording URL. |
| `status` | `z.string()` | Optional | e.g. `'upcoming'`, `'delivered'`, `'archived'`. |
| `downloadable` | `z.boolean()` | Optional | Whether download is offered. |
| `featured` | `z.boolean()` | Optional | Featured flag. |
| `displayedStatus` | `z.boolean()` | Default `true` | `false` hides deck from lists/stats, 404s `/decks/:id`, and strips reveals from build output. |
| `mostRecent` | `z.boolean()` | Optional | Marks the deck highlighted by `HeroSection.vue`. |
| `preview` | `z.object({ variant, line? })` | Optional | HTML `SlidePreview` variant (`'solid'`, `'tint'`, `'ink'`, `'plain'`, default `'tint'`) and optional subtitle `line`. |
| `revealBasePath` | `z.string()` | Optional | Public URL base path (e.g. `'/reveals/networking-talk'`). |
| `createdAt` | `z.string()` | Optional | ISO date string. |
| `updatedAt` | `z.string()` | Optional | ISO date string used for sorting. |
| `events` | `z.array(z.string())` | Optional | List of events where delivered. |
| `resources` | `z.array(object)` | Optional | External resource links (see sub-table below). |
| `thumbnail` | `z.string()` | Optional | Thumbnail image path for OG metadata. |

`decks.versions[]`:

| Field | Zod Type | Default / Optionality | Notes |
| --- | --- | --- | --- |
| `version` | `z.number()` | Required | Numeric version identifier (used in `?v=`). |
| `label` | `z.string()` | Required | Picker label (usually event and year). |
| `date` | `z.string()` | Required | ISO date string. |
| `revealFile` | `z.string()` | Required | HTML filename relative to `revealBasePath`. |
| `changes` | `z.string()` | Optional | Summary of changes for this version. |
| `displayedStatus` | `z.boolean()` | Default `true` | `false` removes version from picker and strips file in production builds. |

`decks.resources[]`:

| Field | Zod Type | Default / Optionality |
| --- | --- | --- |
| `label` | `z.string()` | Required |
| `url` | `z.string()` | Required |

#### `legacy` (`type: 'page'`, `source: 'legacy/*.md'`)

| Field | Zod Type | Default / Optionality | Notes |
| --- | --- | --- | --- |
| `tags` | `z.array(z.string())` | Default `[]` | Topic tags. |
| `format` | `z.string()` | Optional | e.g. `PDF`, `PowerPoint`/`PPTX`, `Keynote`/`KEY`. |
| `fileUrl` | `z.string()` | Optional | Download path under `public/legacy-files/`. Verified by `links.yml`. |
| `thumbnailUrl` | `z.string()` | Optional | Preview image under `public/legacy-thumbnails/`. Verified by `links.yml`. |
| `conference` | `z.string()` | Optional | Event name. |
| `date` | `z.string()` | Optional | ISO date string. |
| `downloadable` | `z.boolean()` | Optional | Downloadable flag. |

#### `history` (`type: 'data'`, `source: 'history/*.json'`)

| Field | Zod Type | Default / Optionality | Notes |
| --- | --- | --- | --- |
| `id` | `z.string()` | Required | Event slug identifier. |
| `conference` | `z.string()` | Required | Conference name. |
| `date` | `z.string()` | Required | ISO date string. |
| `location` | `z.string()` | Required | Event location. |
| `status` | `z.string()` | Required | e.g. `'delivered'`, `'confirmed'`, `'cfp-open'`. |
| `year` | `z.number()` | Required | Grouping year in `HistorySection.vue`. |

#### `speaker` (`type: 'data'`, `source: 'speaker.json'`)

| Field | Zod Type | Default / Optionality | Notes |
| --- | --- | --- | --- |
| `name` | `z.string()` | Required | Speaker display name. |
| `bio` | `z.string()` | Required | Short speaker bio. |
| `socialHandles` | `z.object({ x?, github?, devto? })` | Optional | All three keys are optional `z.string()`. |
| `links` | `z.array({ label, url })` | Optional | Both keys required `z.string()`. |
| `stats` | `z.object({ totalTalks, conferencesCount, since })` | Optional | All three keys required `z.number()`. |
| `recentTalk` | `z.object(...)` | Optional | `title`, `conference`, `date` required `z.string()`; `hashtag`, `location`, `deckSlug` optional `z.string()`; `durationMinutes` optional `z.number()`; `recordingUrl` nullable optional `z.string()`. |
| `pipeline` | `z.array(object)` | Optional | `name`, `date`, `status` required `z.string()`; `location` optional `z.string()`. |

### Schema Discrepancies

Because `.claude/rules/content-schema.md` is absent, discrepancies are recorded between `content.config.ts` (runtime Zod validation) and `types/index.ts` (static TypeScript interfaces):

| Area | `content.config.ts` | `types/index.ts` |
| --- | --- | --- |
| `decks.title`, `decks.description` | Omitted (inherited from Nuxt Content v3 `type: 'page'`) | Required `string` on `DeckFrontmatter` |
| `decks.tags`, `tier`, `status` | Loose `z.string()` | Narrow string unions (`Tag`, `'30min' \| '45min' \| '60min'`, `'upcoming' \| 'delivered' \| 'archived'`) |
| `decks` field optionality | Nearly all fields optional except `displayedStatus` (default `true`) and `tags` (default `[]`) | `id`, `title`, `description`, `tags`, `slideCount`, `durationMinutes`, `createdAt`, `updatedAt`, `revealBasePath`, `currentVersion`, `versions` are required |
| `history.status` | `z.string()` | `'delivered' \| 'confirmed' \| 'cfp-open'` on `ConferenceEvent` |
| `speaker` nested objects | `socialHandles`, `links`, `stats`, `recentTalk`, `pipeline` optional; `recentTalk.hashtag/location/durationMinutes/deckSlug/recordingUrl` and `pipeline[].location` optional | Required on `SpeakerData` / `ConferencePipelineItem` |
| `content/history.json` | Not referenced (`source: 'history/*.json'`) | Exists on disk alongside `content/history/*.json` |

---

### Supabase Analytics Schema (`supabase/migrations/`)

#### Table: `public.deck_views`

Source: `supabase/migrations/20261028233500_create_deck_views.sql`

```mermaid
erDiagram
  deck_views {
    bigint id PK "generated always as identity"
    text deck_id "not null"
    timestamptz timestamp "not null"
    text user_agent "nullable"
    text referrer "nullable"
    text country "nullable"
    text city "nullable"
    timestamptz created_at "default now()"
  }
```

| Column | Type | Constraints / Default |
| --- | --- | --- |
| `id` | `bigint` | `PRIMARY KEY GENERATED ALWAYS AS IDENTITY` |
| `deck_id` | `text` | `NOT NULL` |
| `timestamp` | `timestamptz` | `NOT NULL` |
| `user_agent` | `text` | Nullable (edge function defaults to `'unknown'`) |
| `referrer` | `text` | Nullable (edge function defaults to `'direct'`) |
| `country` | `text` | Nullable (`context.geo?.country?.name`) |
| `city` | `text` | Nullable (`context.geo?.city`) |
| `created_at` | `timestamptz` | `DEFAULT now()` |

#### Indexes

- `idx_deck_views_deck_id` on `public.deck_views (deck_id)`
- `idx_deck_views_timestamp` on `public.deck_views (timestamp)`

#### Row Level Security & Grants

- `ALTER TABLE public.deck_views ENABLE ROW LEVEL SECURITY;`
- Policy `"Allow anonymous inserts"` on `public.deck_views`:
  - `FOR INSERT TO anon WITH CHECK (deck_id <> '')`
- No `SELECT`, `UPDATE`, or `DELETE` policy is defined for `anon` (the anon key is write-only; reads happen via dashboard / SQL Editor with service role).
- `supabase/migrations/20261028235000_revoke_rls_auto_enable_execute.sql`:
  - `REVOKE EXECUTE ON FUNCTION public.rls_auto_enable() FROM public, anon, authenticated;`
