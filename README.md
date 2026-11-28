# Dawnform

**Repository:** <https://github.com/MikkoWuyin-dev/Dawnform> · **Live demo:** <https://dawnform.vercel.app>

**Dawnform** is an original, open-source, React-first workspace UI kit in active development, built
on the Apache-2.0 HeroUI v3 library, Recharts, TanStack and React Router. Its goal is a cohesive,
reusable system for workspace and admin applications. The repository includes a Dashboard, Mail,
Chat, CRM, Finances, Billing, Auth and Marketing demo, plus a **DataGrid** (pinning, virtualization,
bulk actions), a **9-chart suite**, a **⌘K command palette**, a **Sheet** (snap points,
drag-to-dismiss, nesting) and a **four-skin theming system** (Default / Glass / Mauve / Brutalism).
The installable component API is an early 0.x subset and is growing; see the
[product scope and public API inventory](docs/PRODUCT-SCOPE.md).

Dawnform is an independent project. No HeroUI Pro package, extracted source or gated asset is
included, and there is no paywall circumvention. It is **not affiliated with or endorsed by HeroUI
or NextUI Inc.**

> **Current implementation status:** the workspace app is also Dawnform's living example and
> regression surface. Its datasets are deterministic fixtures, mutations persist to `localStorage`,
> and sending mail / streaming chat / signing in are local mocks. There is no backend or production
> authentication service; this repo is a UI kit and demonstration app, not a deployed SaaS backend.

![Dashboard](docs/shots/dashboard.png)

<sub>Dashboard in the default skin at 1440 px. More route, skin and mobile captures in [docs/shots](docs/shots).</sub>

## Quickstart

For a **fresh checkout**, use the lockfile install:

```bash
npm ci
npm run dev # http://localhost:5173
```

Before handing off a change, run the same deterministic checks used by CI:

```bash
npm run verify # production app + library build, lint, browserless QA
npm run test:consumer # packed library types + clean consumer production build
npx playwright install chromium # one-time browser download for local E2E
npm run test:e2e # real-browser keyboard, interaction, and responsive checks
```

`npm run verify` is a convenience for `npm run build && npm run lint && npm run qa`. Lint currently
has known warnings but must have **0 errors**; QA must have 0 failures across 21 routes and 38
behavior assertions. E2E needs the Chromium version pinned by the installed Playwright package; on
Ubuntu CI, dependencies are installed with `npx playwright install --with-deps chromium`.

Requires Node `^20.19.0` or `>=22.12.0` (Vite 8's engine requirement).

## Reusable component package

Dawnform's library is `@mikkowuyin-dev/dawnform`, a scoped package published to **GitHub
Packages**. It has two entry points — `.` for the primitives and `./charts` for the nine-chart suite
— plus a stylesheet shipped as **source CSS**. Fixture-bound pages and app-specific stateful
components stay out of the package API. The 0.x API is still evolving, so pin the version. Use
**0.2.1 or later**: 0.2.0 shipped chart styles incomplete (see [`CHANGELOG.md`](CHANGELOG.md)). See
[`docs/COMPONENTS.md`](docs/COMPONENTS.md) for exports, examples, peer requirements and API
boundaries, and [`CHANGELOG.md`](CHANGELOG.md) for what each release contains.

### Installing

The package is scoped to **GitHub Packages**, which needs one `.npmrc` line and a token with
`read:packages`. Nothing else about the package is hosted privately.

```ini
# .npmrc
@mikkowuyin-dev:registry=https://npm.pkg.github.com
//npm.pkg.github.com/:_authToken=${NODE_AUTH_TOKEN}
```

```bash
export NODE_AUTH_TOKEN=...                       # GitHub token with read:packages
npm install @mikkowuyin-dev/dawnform@0.2.1
npm install react@^19.0.0 react-dom@^19.0.0 @heroui/react@^3.2.8 @heroui/styles@^3.2.8 \
            @tanstack/react-table@^8.21.3 tailwindcss@^4.3.5
npm install recharts@^3.0.0                      # only if you import from ./charts
```

Confirm the install without a browser — this is the check the packed-consumer test performs:

```bash
node --input-type=module -e "import('@mikkowuyin-dev/dawnform').then(m => console.log(Object.keys(m).length, 'exports'))"
# 22 exports
```

Four things that trip up automated installs, stated once:

- **ESM only.** `exports` declares an `import` condition and no `require`; `require('@mikkowuyin-dev/dawnform')` fails with `ERR_PACKAGE_PATH_NOT_EXPORTED`. Use `import`, or a bundler that does.
- **No `@source` for you to write.** The shipped `styles.css` carries `@source "./index.js"` beside the built entry, so your Tailwind already scans the package's components. Adding your own `@source` for this package is redundant.
- **SSR-safe.** The packed-consumer test server-renders the main entry and production-builds both a main-entry and a charts-entry app.
- **Peers are yours to provide.** React, HeroUI, Tailwind CSS and (optionally) Recharts are peers; the package bundles none of them and has two runtime dependencies, `@tanstack/react-virtual` and `lucide-react`.

The package bundles neither Tailwind nor HeroUI, because the consuming app already has both. Your
app's Tailwind v4 compiles Dawnform's stylesheet and generates the utilities its components use:

```css
/* your main CSS, in this order */
@import "tailwindcss";
@import "@heroui/styles";
@import "@mikkowuyin-dev/dawnform/styles.css";
```

```tsx
import { EmptyState, SectionCard, Segmented, Sheet, Skeleton, ThemeProvider } from "@mikkowuyin-dev/dawnform";
```

Charts are a separate entry (11 exports), so a consumer who never charts never installs Recharts:

```tsx
import { RevenueArea, retentionSeries } from "@mikkowuyin-dev/dawnform/charts";
```

`react`, `react-dom`, `@heroui/react`, `@heroui/styles`, `@tanstack/react-table` and `tailwindcss`
are peers; `recharts` is an **optional** peer needed only for `./charts`. `@tanstack/react-virtual`
and `lucide-react` are the only regular dependencies. Installing the package alone pulls no
demo-only tooling — no `react-router-dom`, no `@tailwindcss/vite`.

Add `class="dawnform-canvas"` to `<body>` if you want Dawnform's page background (the Glass skin's
gradients live there). The stylesheet defines no `html`, `body` or `:root` layout rules, so it will
not restyle a host page that did not opt in.

`npm run build` now builds both the app and the library; `npm run build:lib` builds only the
package artifacts under `dist/library` and `dist/types`.

## Routes

**21 testable URLs across 17 page components**, all lazy-loaded. The full route table also includes
two redirects (`/mail`, `/chat`) and a `*` catch-all; the QA harness mounts the 21 static URLs.

| Area | Route(s) | What's there |
| --- | --- | --- |
| Dashboard | `/` | Overview / Sales / Expenses / Monthly tabs with real panels, 4 KPI cards, sales area chart, traffic donut, employees table |
| Orders | `/orders` | Summary stats, search, status + date-range filters, detail **Sheet** with a nested refund Sheet, filtered CSV export |
| Tracker | `/tracker` | Tag filters, To Do / In Progress / Completed kanban columns with drag-and-drop and keyboard move buttons, live-region announcements, new-task composer, assignees, subtask progress |
| New | `/new` | Create order / task / report form layout |
| Mail | `/mail` → `/mail/inbox`, `/mail/:folder`, `/mail/:folder/:threadId` | Folders, searchable thread list, reading pane, reply/forward, compose **Sheet**, attachments, archive/trash/delete-forever with inline confirm, live unread badge |
| Chat | `/chat` → `/chat/assistant-showcase`, `/chat/library`, `/chat/explore`, `/chat/:threadId` | AI thread with reasoning, grouped tool calls, approval card, sources, attachments, simulated streaming, model picker |
| CRM | `/crm`, `/crm/deals`, `/crm/contacts`, `/crm/accounts` | Pipeline overview, deals board, contact and account tables, create/delete flows, filters, empty states |
| Finances | `/finances` | Cashflow bar chart, expense breakdown, searchable transactions, CSV export |
| Billing | `/billing` | Plans, add-ons, cart Sheet, invoices, CSV export |
| Analytics | `/analytics` | 9-chart suite, range-aware (7D / 30D / 90D / 12M), KPIs and deltas derived from the active window |
| Directory | `/employees` | DataGrid: sorting, filters, column pinning, virtualization, bulk actions |
| Auth | `/auth` | Sign in, sign up, OTP, forgot password, onboarding tabs with validation and errors |
| Marketing | `/marketing` | Hero, bento grid, pricing, testimonials, FAQ, CTAs |
| Component Kit | `/kit` | Interactive Dawnform primitives, live skin/theme switcher, upload chips, Sheet demo |
| Settings | `/settings` | Organization profile, address, currency, dirty-state save/reset, persisted |
| Help | `/help` | Docs / community / support cards, FAQ accordion, contact footer |
| 404 | `*` | Not-found page with a route back |

## Core building blocks

### DataGrid — `/employees`

The `/employees` page is a fixture-backed example built with TanStack Table v8 + TanStack Virtual.
The package now exposes a generic `DataGrid<TData>` renderer that accepts a consumer-configured
TanStack `Table<TData>` instance; the employee-specific columns, filters, actions, and data remain in
the app adapter (`src/components/employee-directory-grid.tsx`). See [`docs/COMPONENTS.md`](docs/COMPONENTS.md)
for the current prototype API.

The example supports:

- sorting, global search, department/status filters, column visibility
- **column pinning** (left: select + Worker ID, right: Actions) with sticky offsets from column sizes
- **row selection** (single + select-all) driving a bulk action bar (Export CSV / Assign / Remove)
- **virtualized rows** — 240 rows render as ~18 DOM nodes
- responsive defaults: on `≤639px` the ID/type/start columns hide so Member leads

Three bugs worth remembering:

- **Virtualizer vs sticky header**: the header sits inside the scroll container, so the virtualizer
  needs `scrollMargin: headerHeight` and rows must translate by `start - headerHeight`. Without it,
  offsets drift and rows slide underneath the header.
- **`Checkbox.onChange` emits a boolean, not an event.** TanStack's `getToggleAllRowsSelectedHandler()`
  does `event.target.checked` → `Cannot read properties of undefined (reading 'checked')`, and
  select-all silently does nothing. Use
  `onChange={(isSelected: boolean) => table.toggleAllRowsSelected(isSelected)}`.
- **HeroUI `Checkbox` renders a visually-hidden `<input>`** inside a `<label>`; click
  `[data-slot="checkbox-content"]` in tests, not `[role="checkbox"]`.

### Chart suite — `/analytics`

`src/components/charts/` wraps Recharts in one shared chrome — `ChartCard` (title, description, KPI +
delta, legend), `ChartTooltip`, `axisStyle`, `chartPalette` — and exports nine chart types: **Area,
Bar, Line, Donut, Radar, Radial, Scatter, Composed, Treemap**.

- **Colours are `var(--chart-1…5)`**, defined once in `src/styles/dawnform.css`; `--chart-1/2` alias
  the skin's `--accent`/`--success`, so the entire suite re-tints with the skin. Hex values here
  break Glass/Mauve/Brutalism instantly.
- **Axis margins matter.** Negative left margins (`left: -18`) silently clipped the leading digit of
  `100k` and turned `25%` into `%`. Each chart now uses `left: 0` plus an explicit `YAxis width`.
- **Recharts only paints leaf nodes in a nested Treemap**, so segment → region nesting lost the
  segment grouping. `segmentTreemap` flattens the tree and carries `segmentIndex` on each leaf,
  which is what makes the colour meaningful.
- Treemap labels are truncated to the cell width instead of spilling across neighbours.

### Command palette — ⌘K / Ctrl+K

`src/components/command-palette.tsx` — grouped results (Navigate / Actions / People),
type-to-filter, ↑↓ + ↵ + esc, and actions that actually mutate state (toggle theme, switch skin,
start a chat, compose mail). Opened from the header search button or the keyboard shortcut.

### Sheet

`src/components/sheet.tsx` — right panel on desktop, bottom sheet on phones (`side="auto"`), left
drawer for navigation.

- **Snap points**: opens at `snapPoints[initialSnap]`, resizes live while dragging, snaps to the
  nearest point on release.
- **Drag-to-dismiss**: closes below 60% of the shortest snap, or on a downward flick
  (velocity > 0.55 px/ms). Dragging *up* grows the sheet to the next snap.
- **Nesting**: a module-level `openSheets` stack means Escape closes only the top layer and body
  scroll is released when the last sheet closes. Portals are used so a transformed ancestor can't
  trap the fixed panel.

Three bugs caught while testing:

- **Rules of Hooks**: the gesture `useRef` sat *after* `if (!open) return null`, so the hook count
  changed between renders → "Rendered more hooks than during the previous render".
- **Signed drag distance**: measuring only `max(0, dy)` meant an upward drag could never expand the
  sheet, and dragging down from the smallest snap never dismissed because no snap point was closer
  than where it already sat.
- Test selector lesson: `[aria-hidden]` matched the backdrop, not the drag handle — the handle now
  carries `data-sheet-handle`.

### Loading states — skeletons

Routes are lazy, so their chunk downloads behind a skeleton shaped like the page that is arriving:
KPI rows and a chart for `/` and `/analytics`, a three-column board for `/tracker`, a table for the
record pages, panes for mail and chat (`src/components/page-skeleton.tsx`). The shapes come from two
primitives shipped in the package:

```tsx
import { Skeleton, SkeletonText } from "@mikkowuyin-dev/dawnform";

<div role="status" aria-live="polite">
  <span className="sr-only">Loading invoices…</span>
  <Skeleton className="h-4 w-40" />
  <SkeletonText lines={3} />
</div>
```

The shapes are `aria-hidden` decoration; the region that owns the data does the announcing. The chat
thread reuses the same primitive while a reply is pending.

### Motion

The package ships motion, not motion policy. Two opt-in classes collapse Dawnform's animations and
transitions to near-instant: `dawnform-respect-reduced-motion` does it in pure CSS while the OS asks
for less motion, and `dawnform-reduce-motion` does it whenever your app decides to add the class. The
demo uses the second, following the operating-system preference from `src/lib/motion.ts` (class on
`<html>`, kept in sync through `matchMedia` change events). Details and both snippets are in
[`docs/COMPONENTS.md`](docs/COMPONENTS.md#motion).

### Skins

Four token-based skins in `src/lib/skins.ts` + `src/styles/dawnform.css`: **Default**, **Glass**,
**Mauve**, **Brutalism**. A skin is nothing but a `[data-skin="…"]` block that redefines CSS variables
(`--accent`, `--surface*`, `--background`, `--border`, `--radius`, `--border-width`,
`--surface-shadow`…), so every component re-themes without prop changes or duplicate markup.

- **Glass** — translucent 48% white panes, `backdrop-filter: blur(18px) saturate(150%)`, tinted
  canvas gradient, 1rem radius.
- **Mauve** — plum accent `oklch(0.55 0.13 320)`, warm off-white, plum-tinted shadows.
- **Brutalism** — acid `oklch(0.87 0.19 96)`, `--radius: 0`, 2px borders, hard offset shadows.

Two cascade gotchas learned the hard way:

1. `bg-background` is a **utility**, so it beats any `@layer components` override. The page canvas is
   therefore an opt-in class (`.dawnform-canvas`, applied to `<body>` in this demo) rather than a
   `body` rule in the shipped stylesheet, and Glass layers its gradients on that class. The app shell
   root carries no background class at all.
2. Recharts accepts CSS vars directly (`stroke="var(--accent)"`), so charts re-tint per skin —
   hardcoding hex values silently breaks every non-default skin.

## Structure

```
src/
  App.tsx                      lazy routes + error boundary
  qa-entry.tsx                 test-only mount harness (never in the app bundle)
  components/
    app-shell.tsx              sidebar + topbar + mobile drawer
    data-grid.tsx              public TanStack Table renderer + Virtual
    employee-directory-grid.tsx fixture-backed demo adapter and actions
    sheet.tsx                  snap points, drag-to-dismiss, nesting
    command-palette.tsx        ⌘K palette
    charts/                    shared frame + 9 chart types
    mail/                      folder nav, thread list, thread view, composer
    ai/                        conversation rail, message blocks, prompt input
    crm/                       pipeline, deals, contacts, accounts views
    widgets.tsx                KpiCard, SectionCard, Delta, EmptyState, …
    skeleton.tsx               Skeleton + SkeletonText (shipped primitives)
    page-skeleton.tsx          route-shaped loading screens (demo-only)
  data/                        deterministic fixtures (dashboard, mail, chat, crm, …)
  lib/
    analytics-range.ts         730-day history + bucketing
    csv.ts                     single CSV path for every export
    theme.tsx                  light/dark + skin, persisted
    motion.ts                  maps prefers-reduced-motion onto the opt-in class
    *-store.ts                 module-level stores (useSyncExternalStore)
  pages/*.tsx                  17 lazy-loaded routes
  index.css                    demo-only CSS (chrome, shortcuts); no page-wide motion override
  styles/dawnform.css          tokens, component classes and the motion opt-in class — shipped as the package stylesheet
scripts/                       2 QA instruments + 15 Playwright suites
docs/                          progress report, provenance notes, audits, screenshots
```

Initial JS is about 198 kB gzipped; the chart engine (about 110 kB gzipped) loads only on pages that chart. (Measured from `npm run build` on 28 November 2026.)

## State & persistence

All state is client-side. Module-level stores exposed through `useSyncExternalStore` persist
versioned snapshots to `localStorage`; "Reset demo data" controls restore the deterministic fixture.

| Key | Owns |
| --- | --- |
| `dawnform-theme` / `dawnform-skin` | Light/dark mode and active skin |
| `dawnform-mail-v2` | Read/star/folder state, sent mail, drafts, trash |
| `dawnform-chat-v2` | Conversations, messages, approvals, reactions |
| `dawnform-crm-v2` | Deals, contacts, accounts created or removed in the demo |
| `dawnform-settings-v2` | Organization profile and preferences |
| `dawnform-notifications-v2` | Notification-center read state |

## Exports

`src/lib/csv.ts` is the single CSV path (`toCsv` + `downloadCsv`) used by every export control.
Cells containing `,` `"` or newlines are quoted and escaped.

| Control | File | Contents |
| --- | --- | --- |
| DataGrid Export | `employees.csv` | selected rows, else all filtered rows |
| CRM Accounts Export | `crm-accounts.csv` | the currently filtered accounts |
| Analytics Export | `analytics-{range}.csv` | one row per bucket of the active range |
| Orders Export | `orders.csv` | the currently filtered rows |
| Dashboard Download | `dashboard-{overview,sales,expenses,monthly}.csv` | matches the active tab and range |
| Finances Export | `finances-transactions.csv` | the currently filtered transactions |
| Billing Export | `billing-invoices.csv` | invoice history |

Exports deliberately follow the active filters — exporting a filtered view must not dump the whole
table — and no export body may contain a hard-coded number (enforced by the QA invariant `C1b`).

## Analytics ranges

`src/lib/analytics-range.ts` generates a deterministic **730-day** daily history (seeded PRNG, fixed
end date so builds are reproducible) and buckets it per range:

| Range | Window | Bucket | Points |
| --- | --- | --- | --- |
| 7D | 7 days | 1 day | 7 |
| 30D | 30 days | 3 days | 10 |
| 90D | 90 days | 7 days | 13 |
| 12M | 365 days | calendar month | 12 |

Every KPI, delta and series is derived from the days actually in the window, and deltas compare
against the preceding window of the same length — that is why 730 days exist rather than 365.

Gotcha found: fixed 30-day chunking across a year produced **13 buckets with a repeated month
label**; 12M now groups by calendar month and drops a partial leading month.

## Verification

Two gates; the first needs no browser at all.

```bash
npm run qa          # scripts/qaaudit.mjs (token cascade) + scripts/qadom.mjs (jsdom + axe)
```

`npm run qa` measures WCAG 2.2 AA contrast from the **real CSS cascade** (resolving `var()`,
`color-mix()` and `@layer`, compositing translucent paints), mounts **all 21 testable routes** in
jsdom, asserts **38 interaction outcomes** (an action must change state, not just render), and runs
**axe-core per route**. Current result:

- **0 failures** across 21 routes and 38 behaviours
- **axe: 21/21 clean routes**
- **80/80 normative contrast pairs pass** across 4 skins × light/dark (tightest: Glass light 4.74:1)
- `tsc -b` clean · `vite build` clean · `oxlint src scripts` 0 errors

The Playwright browser suite is run with `npm run test:e2e`. It starts its own Vite server and checks
keyboard navigation, command-palette focus restoration, invite validation and disclosure, dashboard
search, segmented-control arrow behavior, sheet focus containment/restoration, mobile navigation,
horizontal overflow at desktop and phone widths, kanban moves by keyboard and by drag (including the
live-region announcement), and the reduced-motion opt-in. Shared component accessibility contracts are
documented in [`docs/ACCESSIBILITY.md`](docs/ACCESSIBILITY.md). Install Chromium once with
`npx playwright install chromium`; CI installs the same browser and runs the suite automatically.
The screenshot scripts in `scripts/shot*.mjs` remain optional and require a running app.

Post-fix scorecard: [`docs/QA-RE-AUDIT-2026-11-26.md`](docs/QA-RE-AUDIT-2026-11-26.md) (5.2 → ≈7.7/10).
Original instrumented audit: [`docs/UX-AUDIT-2026-11-26.md`](docs/UX-AUDIT-2026-11-26.md).

## HeroUI v3 gotchas hit during the build (all fixed)

1. **`Switch` renders nothing without composition.** It's a field, not a toggle:
   ```tsx
   <Switch isSelected={x} onChange={setX}>
     <Switch.Content>
       <Switch.Control><Switch.Thumb /></Switch.Control>
     </Switch.Content>
   </Switch>
   ```
   A bare `<Switch>` with just `Switch.Content` paints nothing.
2. **`Tabs.Indicator` goes inside each `Tabs.Tab`**, never inside `Tabs.List` — otherwise
   `<SharedElement> must be rendered inside a <SharedElementTransition>`.
3. **`Dropdown.Trigger` already renders a `<button>`.** Wrapping your own `<button>` inside it
   produces a nested-button React error; put the content (avatar, label) in directly.
4. **`Select` is `Trigger > Value + Indicator`, with a `ListBox` inside `Select.Popover`.**
   Filter selects need explicit `value`/`onChange`; uncontrolled `defaultValue` is fine for forms.
5. **Table** is `Table.ScrollContainer > Table.Content > Header/Body > Row > Cell`
   (`isRowHeader` on the first column). No `Table` without `Table.Content`.
6. **Import order in CSS is load-bearing:** `tailwindcss` → `@heroui/styles` → `@mikkowuyin-dev/dawnform/styles.css`.
7. **Avoid duplicate React** (`resolve.dedupe`) or you get "Invalid hook call" at runtime, which SSR
   will *not* catch.

## Known limitations

- **No backend or data-fetching layer.** Every dataset is a fixture; exports are built client-side
  from what is on screen. People and companies are fictional, and domains use `.example`.
- **Mail sending, chat replies and auth are mocks.** Nothing leaves the device; chat "streaming" is
  a deterministic local simulation and the footer says so.
- **Attachments are name/size chips** — file contents are never read or uploaded.
- **Persistence is per-browser `localStorage`**, not a sync layer. Fixture changes require bumping
  the storage key.
- **Four charts are structural** (Radar, Radial, Scatter, Treemap) and deliberately do not respond
  to the range tabs; the time-series and volume charts do.
- **Responsive coverage is partial:** the real-browser suite checks `/`, `/analytics`, and
  `/employees` at 360, 390, 720, and 1440 CSS pixels, including dashboard-tab bounds; it also checks
  a computed keyboard focus indicator and theme operation when localStorage methods fail. Full
  mobile clipping, actual 200% browser zoom, hit-target sizing, and cross-skin visual focus remain
  open; see [`docs/AUDIT-STATUS.md`](docs/AUDIT-STATUS.md).
- The dashboard's Invite action generates a preview-only demo link; it does not send email or
  persist invitations. The employee panel's search, sort, and column visibility operate on the
  displayed rows.

## Brand assets

- `public/favicon.svg` — the full-colour noon-sun mark, used as the favicon.
- `public/dawnform-mark-mono.svg` — the simplified monochrome sun used in the sidebar. It is applied
  as a CSS mask, so it inherits `currentColor` in every skin and light/dark theme.
- `src/components/dawnform-mark.tsx` — `<DawnformMark />`, with `variant="mono"` (default) and
  `variant="color"`.

The mark is derived from artwork by [SVG Repo](https://www.svgrepo.com) under the
[SVG Repo License](https://www.svgrepo.com/page/licensing); attribution is appreciated, not required.

## Documentation

- [`docs/PROGRESS-REPORT.md`](docs/PROGRESS-REPORT.md) — historical build log and fix history
- [`docs/COMPONENTS.md`](docs/COMPONENTS.md) — component API, props, states, and examples
- [`docs/ACCESSIBILITY.md`](docs/ACCESSIBILITY.md) — shared accessibility contracts and verification
- [`docs/BUILD-NOTES.md`](docs/BUILD-NOTES.md) — build notes: capability map, stack and verification
- [`docs/AUDIT-STATUS.md`](docs/AUDIT-STATUS.md) — current verification status and open browser checks
- [`docs/QA-RE-AUDIT-2026-11-26.md`](docs/QA-RE-AUDIT-2026-11-26.md) — historical post-fix scorecard snapshot
- [`docs/UX-AUDIT-2026-11-26.md`](docs/UX-AUDIT-2026-11-26.md) — historical instrumented baseline
- [`docs/shots/`](docs/shots) — screenshots of routes, skins, dark mode and mobile
- [`PROVENANCE.md`](PROVENANCE.md) — how the demo was produced and what it excludes
- [`CONTRIBUTING.md`](CONTRIBUTING.md) — workflow plus the provenance attestation
- [`THIRD-PARTY-NOTICES.md`](THIRD-PARTY-NOTICES.md) — runtime dependency licences and texts
- [`LICENSE`](LICENSE) — MIT for the original code in this repository

## Provenance and licensing

Dawnform is an independent project. The app is written against the **open-source** `@heroui/react`
and `@heroui/styles` packages (both Apache-2.0). HeroUI **Pro** templates,
`@heroui-pro/react` and the Pro CLI are commercial products: no Pro source, binary, Figma file or
download endpoint is included here, and no paywall or licence check is bypassed. The component code
is original.

Publicly served previews were studied as an interface reference. This is **not a certified
clean-room process** (the same team saw the previews), but the demo content is original: people,
companies and order IDs are fictional, and domains use the reserved `.example` TLD. No preview
copy, fixture data or assets are reproduced. See [`PROVENANCE.md`](PROVENANCE.md) for the full
scope and the checks that back these claims.

Dawnform is the project name. HeroUI is a trademark of its owners; this repository is unaffiliated
with and not endorsed by HeroUI. The original code is **MIT licensed** (see
[`LICENSE`](LICENSE)); that licence does not cover trademarks or third-party packages (see
[`THIRD-PARTY-NOTICES.md`](THIRD-PARTY-NOTICES.md)).
