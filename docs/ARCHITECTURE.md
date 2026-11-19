# TISS-PISS Architecture

## What this is

A Manifest V3 browser extension built with **WXT + Vite + Vue 3 + Tailwind v4**. A content script runs on `*://*.tiss.tuwien.ac.at/*` and rewrites TISS (TU Wien's info system) pages:

- **Dashboard** on `education/favorites.xhtml?psite=dash`
- **Group calendar** on `education/course/groupList.xhtml`
- **Nav stars** (pinned pages) in the sidebar
- **Course favorites** harvested from the TISS favorites page, exposed to spotlight search
- **Global restyle** via injected CSS
- **Spotlight search** overlay (Alt+Space) over pinned nav pages + course favorites

Alias `@`/`~` both map to the repo root (WXT convention), so components live at `components/*.vue` and are imported as `@/components/...`.

---

## Repo layout

```
entrypoints/
  tiss.content/
    index.ts                    # content script entry point
    date.ts                     # date/week helpers + types
    groups.ts                   # group parsing + sector/clustering pipeline
    groupRender.ts              # color assignment + calendar grid + renderGroups
    navFavorites.ts             # pinned nav pages (WXT storage)
    dashboard.ts                # mounts Dashboard.vue
    media.ts                    # TISS icon → bundled SVG replacement
    pageStyle.css               # main page restyle (injected inline)
    shadowStyle.css             # theme vars/utilities for shadow-root UI
    *.test.ts                   # vitest + happy-dom
components/
  Dashboard.vue
  GroupCalendar.vue
  SpotilightSearch.vue
wxt.config.ts
package.json
```

No popup entrypoint (removed). No `src/` directory.

---

## Entry point: `entrypoints/tiss.content/index.ts`

Content script (`defineContentScript`, `cssInjectionMode: "ui"`, `async main(ctx)`). Order of operations:

1. **Early return** if `body.hilfe` (help pages untouched)
2. **Asset base URL** from first `<link rel="stylesheet" href$="basic.css">` → CSS variable `--base-url`
3. **Inject CSS**: create `<style>` with `pageStyle.css` (imported `?inline`) into `document.head`
4. **Locale**: `window.PISSLocale = document.documentElement.lang || "en"`
5. **`cleanupHtml(assetBaseUrl)`**: rewrite header/footer, move nav links, fix Lehre link, drop spacing
6. **`injectNavStars()`** (async, fire-and-forget)
7. **If `/education/favorites.xhtml`**: `injectFavCatFilters()` + `storeFavorites()` (category checkboxes + harvest course favorites into `localStorage["tiss-piss-favorites"]`)
8. **If `/education/course/groupList.xhtml`**: insert `#group-calendar` after `#globalMessagesPanel`, run `runGroupListScript()`
9. **`checkCustomPages()`**: on `psite=dash` mount `Dashboard.vue` into `div#contentInner`
10. **Icon replacement**: `replaceImageURL` on all `img`, `replaceBackgroundIcon` on `.item-incomplete/.item-complete` accordion headers
11. **Spotlight UI**: `createShadowRootUi` mounting `SpotilightSearch.vue` with reactive `searchItems` ref (rebuilt by `storeFavorites`)

`searchItems` is a module-level `ref(buildSearchItems())`; `refreshSearchItems()` repopulates from `localStorage["tiss-piss-favorites"]` plus a hardcoded "Calendar" entry.

---

## Data flow: Group Calendar

```
parseGroupList()  →  Group[] (name, status, dates[], weekDates[], index)
       │
       ▼
getMinMaxDate()   →  [minDate, maxDate]   (internal)
       │
       ▼
calcGroupSectors(groups, min, max)  →  Sector[]   (week ranges with identical time slots)
       │
       ▼
sectors.map(perSectorClustering)  →  WeekClustering[]   (clusters = groups with overlapping times)
       │
       ▼
calcClusterSectors()  →  ClusteringSector[]   (adjacent sectors with same clustering)
       │
       ▼
getClusterColors()  →  InfoClusteredSector[]   (colors assigned by group set, propagated)
       │
       ▼
calcCalendars()  →  AllCalendars (Map<sectorIdx, CalendarWeek>)   (per-sector day grids with slot packing)
       │
       ▼
renderGroups() mounts GroupCalendar.vue with groups, sectorClusterings, clusteredSectors, allCalendars
```

`GroupCalendar.vue` provides enrolment-status checkboxes. Filtering is applied to the displayed clusters and calendar entries while preserving the original group indices used by the precomputed schedule data. Sector tabs (clickable) select `currentSectorIdx`.

### Types (from `groups.ts`)

```ts
Group = { name, status: ENROLLED|POSSIBLE|NOT_POSSIBLE|OVER|UNKNOWN, dates: CalendarDateTime[], weekDates: WeekDateTime[], index }
GroupTimeEntry = { groupIdx, startHour, endHour, day }
Sector = { startWeek, endWeek, length, idx, entries: GroupTimeEntry[] }
WeekClustering = { startWeek, endWeek, length, clusters: number[][] }   // each inner array = group indices
ClusteringSector = { startIdx, endIdx, clusters: number[][], length }
```

From `groupRender.ts`:

```ts
ClusterInfo = { idx, color, groups: number[] }
InfoClusteredSector = { startIdx, endIdx, clusters: ClusterInfo[] }
CalendarEntry = { cluster, day, startHour, endHour, slot }
CalendarDay = { day, slots, entries: CalendarEntry[] }
CalendarWeek = { days: CalendarDay[], colorMap: Map<clusterIdx, color> }
AllCalendars = Map<sectorIdx, CalendarWeek>
```

From `date.ts`:

```ts
CalendarDateTime = { day, month, year, startHour, endHour }
WeekDateTime = { week, year, startHour, endHour, weekDay }
CalendarDate = { year, month, day }
```

### Key algorithms

| Function | Purpose | Caveat |
|----------|---------|--------|
| `getWeek()` | ISO 8601 week via Thursday-nearest (UTC) | Deliberate UTC (see audit exceptions) |
| `weekIter()` | Generator of week numbers between dates | Handles year boundary in tests; compares week numbers |
| `calcGroupSectors` | Merge consecutive weeks with identical `entries` arrays | |
| `perSectorClustering` | Greedy: place each group in first cluster where all its entries overlap some cluster entry | Order-dependent, not maximal |
| `calcClusterSectors` | Merge adjacent sectors with identical `clusters` arrays | |
| `getClusterColors` | Assign colors by sorted group-index key; non-overlapping clusters first, then avoid reused colors on overlap | Clusters sharing group indices get related colors |
| `calcCalendars` | Per-sector day grids (7 days × 17 hours) with greedy slot packing | Uses first group of each cluster as representative |

---

## Nav Favorites (`navFavorites.ts`)

Two unrelated "favorites" concepts exist:

1. **Nav favorites (pinned pages)** — sidebar links starred and shown on Dashboard.
2. **Course favorites** — harvested from TISS favorites page into `localStorage["tiss-piss-favorites"]` for spotlight search.

Nav favorites details:

- **Storage**: WXT storage item `local:pissNavFavorites` (`storage.defineItem<NavFavorite[] | null>`, fallback `null`)
- **Categories**: `education` | `organization` | `research` | `general` (derived from URL or `body` class)
- **Defaults**: "Favorites" and "Calendar" links from `#supNav .linkBlock a`
- **UI**: Star `span` (`data-piss-star`) prepended to each link in `#supNav`, click toggles favorite
- **Sync**: `toggleNavFavorite()` reads → mutates → writes; throws on storage failure so callers can skip optimistic UI
- **Dashboard**: `Dashboard.vue` groups pinned links by category

---

## CSS

- **`pageStyle.css`**: main restyle. Tailwind v4 (`@import "tailwindcss/theme.css" layer(theme)` + `utilities.css`), CSS custom properties for theming (`--bg`, `--surface`, `--accent-*`, `--font-*`), scoped to `body.organisation/lehre/forschung/hilfe`, heavy `!important`. Nav star styles near top. Injected at runtime as an inline `<style>`.
- **`shadowStyle.css`**: theme variables + Tailwind theme/utilities, imported by content script (feeds the shadow-root UI / spotlight search).

---

## Vue Components

| Component | Mount point | Props |
|-----------|-------------|-------|
| `Dashboard.vue` | `#piss-dashboard-host` inside `#contentInner` (via `dashboard.ts`) | (none) |
| `GroupCalendar.vue` | `#group-calendar` (injected after `#globalMessagesPanel`) | `groups, sectorClusterings, clusteredSectors, allCalendars` |
| `SpotilightSearch.vue` | shadow root overlay (WXT `createShadowRootUi`) | `values: {name, description, id, url}[]` |

`GroupCalendar.vue` computes:
- `filteredCalendars` / `currentCalendar` — enrolment-status filtering, selected by `currentSectorIdx` (clickable sector tabs)
- `textColor(bgHex)` — WCAG luminance contrast for label readability
- `visibleGroupIndices`, `filteredClusteredSectors`

`SpotilightSearch.vue`: toggled by Alt+Space; filters by name; navigates same-origin http(s) URLs on Enter/click.

---

## Media (`media.ts`)

- `replaceImageURL(element, baseUrl)` — rewrites known TISS icon `src`s to bundled SVGs/PNGs via `browser.runtime.getURL`
- `replaceBackgroundIcon(element, icon)` — sets `background-image` for accordion headers (`check`/`cross`)
- `replaceTuwelLogo(element)` — TUWEL logo replacement
- `iconReplacements` map keys are relative srcs (after stripping `baseUrl`); `icons` map keys are logical icon names

---

## Audit Exceptions (intentional design decisions, not bugs)

| # | Area | Decision | Why |
|---|------|----------|-----|
| 3 | `weekIter` | No year-boundary guard beyond week-number comparison | `currentWeek`/`endWeek` are numbers; same week number recurs each year. Spans cannot exceed one year (TISS courses don't). Not an infinite loop. |
| 8 | `getWeek()` | Uses UTC, ignores time zones | Deliberate. Avoids "timezone BS" — week numbers stay consistent regardless of user's locale or DST. |
| 11 | CSS `!important` | Heavy usage | Required: extension CSS doesn't reliably override page CSS in all browsers. TISS uses `#id` selectors with high specificity. 
| 13 | Color palette | Hardcoded 50-color array | Generated by a complex algorithm (not ported to JS). No extra dependency for a palette. Wrapping after 50 is intentional (visual clutter). |
| 15 | WXT `storage` | Used for nav favorites | Included by default in the stack; solves cross-browser storage compatibility (Chrome `storage.local` vs Firefox vs Safari). |

---

## Dev notes
- While tech-debt is as important as in other projects, bundle-size is not. This is a browser extension. Doesn't matter if it's 100kB, 10 MB or 100 MB.
- The TISS UI has not been updated in around 15 years. Resistance to UI changes is thus less important, and if it ever does update, hopefully, it makes any part of the extension that it breaks obsolete, e.g. if it updates the visuals and breaks the CSS, we don't need CSS for better visuals anymore.

---

## Build / Dev

- WXT + Vite + `@wxt-dev/module-vue`; Tailwind via `@tailwindcss/vite`
- Content script runs in **isolated world**; CSS injected via `?inline` import + runtime `<style>`
- `wxt.config.ts`: permissions `storage` (plus `favicon` on Chrome); web-accessible resources `icons/*.svg`, `TUWEL_Logo.png`; gecko id `tiss-piss@patzl.dev`
- Scripts: `dev`, `dev:firefox`, `build`, `build:firefox`, `zip`, `zip:firefox`, `compile` (`vue-tsc --noEmit`), `test` (`vitest run`), `postinstall` (`wxt prepare`)
- Tests: vitest + happy-dom; files `date.test.ts`, `groups.test.ts`, `groupRender.test.ts` (37 tests)

---

## Files (relevant)

- `entrypoints/tiss.content/index.ts` — content script entry point
- `entrypoints/tiss.content/date.ts` / `date.test.ts`
- `entrypoints/tiss.content/groups.ts` / `groups.test.ts`
- `entrypoints/tiss.content/groupRender.ts` / `groupRender.test.ts`
- `entrypoints/tiss.content/navFavorites.ts`
- `entrypoints/tiss.content/dashboard.ts`
- `entrypoints/tiss.content/media.ts`
- `components/Dashboard.vue`, `components/GroupCalendar.vue`, `components/SpotilightSearch.vue`
- `wxt.config.ts`, `package.json`, `tsconfig.json`
