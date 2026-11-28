# Dawnform component API

Dawnform is an evolving, React-first UI kit for workspace and admin applications, accompanied by a
workspace demo. This guide documents the current package entry point (`src/lib/index.ts`), component
contracts, expected states, and copy-ready examples. The public API is an early 0.x subset; see the
[product scope and API inventory](PRODUCT-SCOPE.md) for the intended direction and candidates.
Pages and fixture-bound application flows are intentionally not exported.

## Install, build, and import

`@mikkowuyin-dev/dawnform` is scoped for **GitHub Packages**, which requires the scope to equal the
lowercase GitHub owner. Install **0.2.1 or later**: 0.2.0 is published but its chart styles are
incomplete (see `CHANGELOG.md`). The
steps below are what a consuming app needs.

### Installing from GitHub Packages

The consuming app needs an `.npmrc` line mapping the scope to GitHub's registry, and a GitHub token
with `read:packages` supplied through an environment variable. Never commit a real token, and never
commit an `.npmrc` that contains one.

```ini
# .npmrc
@mikkowuyin-dev:registry=https://npm.pkg.github.com
//npm.pkg.github.com/:_authToken=${NODE_AUTH_TOKEN}
```

```bash
export NODE_AUTH_TOKEN=...   # GitHub token with read:packages
npm install @mikkowuyin-dev/dawnform
```

Peer requirements: React 19, HeroUI v3 (`@heroui/react` and `@heroui/styles`), Tailwind CSS v4, and
`@tanstack/react-table` (the DataGrid renders a table instance you create). `recharts` is an
**optional** peer, needed only for the `./charts` entry. `@tanstack/react-virtual` and
`lucide-react` are the only regular dependencies, so installing the package alone pulls no
demo-only tooling.

### Charts are a separate entry

The nine chart components plus `retentionSeries`, `spendSeries` and the `SeriesMode` type live on
`@mikkowuyin-dev/dawnform/charts`. The main entry never imports Recharts, so install it only if you
use charts:

```bash
npm install recharts
```

```tsx
import { buildRangeData, type Range } from "@mikkowuyin-dev/dawnform";
import { RevenueArea, retentionSeries, type SeriesMode } from "@mikkowuyin-dev/dawnform/charts";

const range: Range = "30D";
const data = buildRangeData(range);
```

`buildRangeData`, `Range` and `RangeData` stay on the main entry: that module generates the
analytics windows itself and imports no chart library.

### Stylesheet setup

**Dawnform ships source CSS, not compiled output. Your app's Tailwind v4 compiles it.** Dawnform
deliberately does not bundle Tailwind or HeroUI: a second copy of either would arrive later in the
cascade and override your own utilities, your HeroUI theme variables, and your `body` styles.

Your app needs Tailwind CSS v4 and the HeroUI stylesheet, and imports Dawnform's stylesheet third —
in that order, in your main CSS file:

```css
@import "tailwindcss";
@import "@heroui/styles";
@import "@mikkowuyin-dev/dawnform/styles.css";
```

That file contains only Dawnform's own CSS: the skin token blocks, the `--chart-1…5` palette,
`--accent-text` and its `@theme` mapping, the `.card-surface` treatments, the opt-in motion class, and
an `@source` directive that points your Tailwind at the package's built JS so the utility classes
inside Dawnform's components get generated. It defines no `html`, `body` or `:root` layout rules, so it
cannot restyle your page. (Measured on this repository: 14,173 bytes, versus roughly 521 KB for the old
precompiled stylesheet.)

Optionally, add the canvas class to `<body>` for Dawnform's page background, which is where the Glass
skin's gradients live:

```html
<body class="dawnform-canvas">
```

Then import components normally. The JS bundle imports no CSS — the stylesheet is yours to place:

```tsx
import { EmptyState, SectionCard, Segmented, Sheet, ThemeProvider } from "@mikkowuyin-dev/dawnform";

createRoot(document.getElementById("root")!).render(
  <ThemeProvider>
    <App />
  </ThemeProvider>,
);
```

Two package-level behaviours to know about, both scoped to something you opt into: Brutalism sets
`border-radius: 0` on every element, and motion collapses only when you apply the
`dawnform-reduce-motion` class (see [Motion](#motion)). All components use Dawnform/HeroUI CSS tokens and
Tailwind utility classes; they are not intended to work unstyled. The package build emits
`dist/library/index.js`, `dist/library/styles.css`, and declarations under `dist/types/`
(`npm run build:lib`).

### Motion

Reduced motion is opt-in, and there are two ways to opt in. Use one or the other.

| Class | Placement | Behaviour |
| --- | --- | --- |
| `dawnform-respect-reduced-motion` | `<html>` or any wrapper | Pure CSS: motion collapses while `prefers-reduced-motion: reduce` matches. No script, no listener. |
| `dawnform-reduce-motion` | `<html>` or any wrapper | Your app decides: motion collapses whenever the class is present, whatever the OS setting is. |

The CSS-only option is the shortest path:

```html
<html class="dawnform-respect-reduced-motion">
```

If the app already tracks the preference itself — a settings toggle, a stored choice — drive the
second class instead:

```tsx
const query = window.matchMedia("(prefers-reduced-motion: reduce)");
const apply = () =>
  document.documentElement.classList.toggle("dawnform-reduce-motion", query.matches);
apply();
query.addEventListener("change", apply);
```

Either way Dawnform's animations and transitions collapse to near-instant (`0.01ms`, a single
iteration, `scroll-behavior: auto`). Nothing changes until a class is present: a blanket
`@media (prefers-reduced-motion)` rule that reached every element of your page would also restyle
animations Dawnform does not own. The demo uses the JavaScript form (`src/lib/motion.ts`).

## Components and contracts

### `DataGrid<TData>`

A responsive, virtualized visual renderer for a consumer-configured TanStack Table instance. The
consumer owns the row model, columns and `cell` renderers, state, filtering, selection, sorting, and
other enabled table features; Dawnform renders accessible headers and rows, sticky pinned columns,
the scroll region, and an optional empty state. This initial API is intentionally TanStack-shaped and
is a public prototype, not yet a fully batteries-included table builder.

Required props: `table: Table<TData>` from `@tanstack/react-table` and `ariaLabel: string`. Optional
props: `emptyState` (defaults to “No rows to display.”), `maxBodyHeight` (default `560` px),
`rowHeight` (default `56` px), `overscan` (default `8` rows), and `className` for the scroll region.
Sorting, filtering, selection, column visibility, grouping, pagination, and pinning are configured on the table instance; provide the corresponding TanStack row models and state handlers for the features you use. The renderer renders TanStack's header groups and current row model. Client-side and manual/server-driven pagination are therefore consumer-owned; DataGrid does not fetch data, add pagination controls, or define selection UX. Supply an empty-state-aware page model if the active page has no rows.

```tsx
import { useMemo } from "react";
import { DataGrid } from "@mikkowuyin-dev/dawnform";
import {
  getCoreRowModel,
  getSortedRowModel,
  useReactTable,
  type ColumnDef,
} from "@tanstack/react-table";

type Task = { id: string; title: string; owner: string };
const data: Task[] = [
  { id: "task-1", title: "Review navigation", owner: "Mina" },
  { id: "task-2", title: "Document the API", owner: "Leo" },
];

function TaskGrid({ onOpenTask }: { onOpenTask: (task: Task) => void }) {
  const columns = useMemo<ColumnDef<Task, unknown>[]>(() => [
    { accessorKey: "title", header: "Task" },
    { accessorKey: "owner", header: "Owner" },
    {
      id: "actions",
      header: "Actions",
      enableSorting: false,
      cell: ({ row }) => (
        <button type="button" onClick={() => onOpenTask(row.original)}>Open</button>
      ),
    },
  ], [onOpenTask]);
  const table = useReactTable({
    data,
    columns,
    getRowId: (task) => task.id,
    getCoreRowModel: getCoreRowModel(),
    getSortedRowModel: getSortedRowModel(),
  });

  return <DataGrid table={table} ariaLabel="Tasks" maxBodyHeight={480} />;
}
```

`DataGrid` provides a keyboard-focusable scroll region, a mobile horizontal-scroll instruction linked
to the region, table/row/cell semantics, and sortable-header state. Consumer column definitions are
responsible for accessible labels and appropriate cell content. For the employee-directory example,
see `src/components/employee-directory-grid.tsx`; the generic renderer itself imports no fixture data
or app stores.

### `Field`

`Field` composes a visible label, optional help and validation text, and render-prop control attributes. Props are `label`, render-prop `children`, optional `id`, `description`, `error`, `required`, and `className`. Apply the supplied attributes to the actual input/select/textarea; Dawnform does not replace HeroUI form controls.

```tsx
<Field label="Work email" description="Used for account updates." required error={emailError}>
  {(control) => <input {...control} type="email" autoComplete="email" />}
</Field>
```

When present, error text is associated using `aria-describedby`, and the control receives `aria-invalid`. Help and error ids are combined. Use a visible error string; do not rely on color or the required asterisk alone.

### `Notice`

Persistent inline feedback with `variant="info" | "success" | "warning" | "danger"`, required `title`, optional children and `className`. It uses `role="status"` for routine updates and `role="alert"` for danger. Avoid using persistent notices as a substitute for transient toast behavior.

### `WorkspaceLayout`

Route-agnostic composition frame with optional `sidebar`, `mobileNavigation`, `header`, required `children`, and optional `sidebarLabel`, `className`, and `minHeight`. Slots own their navigation and actions; no app routes or stores are included. Sidebar is shown at large breakpoints and `mobileNavigation` uses a native disclosure on narrow viewports.

### `CommandMenu`

Controlled, app-agnostic command chooser. Provide `open`, `onOpenChange`, and `items` (`id`, `label`, `onSelect`, optional `group`, `description`, `keywords`, `icon`, and `disabled`). Optional `label`, `placeholder`, and `emptyMessage` customize the dialog. It supports text filtering, arrow-key navigation, Enter activation, Escape/backdrop dismissal, and focus return. This package API is separate from the demo's route/store-specific palette.

### `Sheet`

Controlled modal side panel / bottom sheet. Props: `open: boolean`, `onOpenChange(open)`, required
accessible `title`, optional `description`, `children`, `footer`, `side`, `header`, `snapPoints`,
`initialSnap`, and `nested`.

- `side="auto"` (default) renders on the right above the phone breakpoint and from the bottom on
  phones. Explicit values: `right`, `left`, `bottom`.
- Bottom sheets use `snapPoints` as viewport-height fractions in ascending order (default `[0.5,
  0.92]`). `initialSnap` is the selected array index. Dragging resizes/snaps; dragging down can
  dismiss. For side panels, vertical snap points do not apply.
- `nested` marks a child layer so Escape closes only the top sheet. Scroll lock is shared among open
  sheets.
- The default header includes the title and a close button. A custom `header` replaces that visual
  header; continue to provide `title` for the dialog's accessible name and include your own close
  control.

```tsx
const [open, setOpen] = useState(false);

<button type="button" onClick={() => setOpen(true)}>View details</button>
<Sheet
  open={open}
  onOpenChange={setOpen}
  title="Order details"
  description="Review this order before taking action."
  side="auto"
  footer={<button type="button" onClick={() => setOpen(false)}>Done</button>}
>
  <p>Panel content</p>
</Sheet>
```

**Accessibility:** modal dialog, initial focus inside, Tab/Shift+Tab containment, Escape handling for
the topmost sheet, and focus restoration on close. Keep a trigger in the page and do not remove the
close path when supplying a custom header.

### `Segmented` and `SegmentedOption`

Controlled, single-selection radio group (not tabs). Required props: `options: { id, label, title? }[]`,
`value`, `onChange(id)`, and a meaningful `ariaLabel`. Optional `className` and `size: "sm" | "md"`
(default `"sm"`). `label` can be a React node; `title` adds a browser tooltip.

```tsx
const [period, setPeriod] = useState("30D");
const periods = ["7D", "30D", "90D", "12M"].map((id) => ({ id, label: id }));

<Segmented
  ariaLabel="Analytics date range"
  options={periods}
  value={period}
  onChange={setPeriod}
/>;
```

One option is selected at a time. The selected radio is checked and is the only item in the Tab
sequence. Arrow keys (left/right/up/down) move selection and focus; Home/End choose the first/last
option. Use this when the choice changes a value or view mode without switching a tab panel.

### Data display primitives

| Component | Props and behavior |
| --- | --- |
| `SectionCard` | Optional `title`, `description`, `actions`, `className`, `bodyClassName`; required `children`. Renders a labelled section/card layout. Use `actions` for controls associated with the card. |
| `EmptyState` | Required `title`; optional `description`, `className`, and `action: { label, onPress }`. Announces the empty state with `role="status"`; make the title explain the cause and offer recovery when possible. |
| `KpiCard` | Required `label`, string `value`, and `delta: number \| null`; optional `goodWhenUp` (default true), `hint`. `null` or a near-zero delta renders neutral rather than inventing direction. |
| `Delta` | `value: number \| null`; optional `goodWhenUp` (default true). A null/near-zero delta is shown neutrally; up/down styling follows `goodWhenUp`. |
| `StatBlock` | Required text `label` and `value`; compact label/value pair. |
| `ProgressRow` | Required `label` and numeric `percent`; optional formatted `value`. Use a percent in the 0–100 range and provide a textual value when the number alone is ambiguous. |
| `PersonAvatar` | `person: { initials: string }`; optional `size: "sm" | "md" | "lg"` (default `"sm"`). Exported `PersonAvatarProps` documents the prop shape. The decorative avatar is not a substitute for adjacent readable identity text. |
| `Skeleton` | Optional `className` Tailwind utilities for size and shape; defaults to a full-width 16px bar. Renders `aria-hidden`: it is decoration, so announce the pending state on the region that owns the data. |
| `SkeletonText` | Optional `lines` (1–8, default 3) and `className`. Stacked text bars with a shorter last line. Also `aria-hidden`; pair it with a `role="status"` region carrying an `sr-only` message. |

```tsx
<SectionCard title="Monthly revenue" description="Compared with the previous period.">
  <KpiCard label="Revenue" value="$84,200" delta={8.4} hint="Last 30 days" />
</SectionCard>

<EmptyState
  title="No invoices match this filter"
  description="Try a different status or clear the search."
  action={{ label: "Clear filters", onPress: clearFilters }}
/>

<div role="status" aria-live="polite">
  <span className="sr-only">Loading invoices…</span>
  <Skeleton className="h-4 w-40" />
  <SkeletonText lines={3} />
</div>
```

`Skeleton` and `SkeletonText` draw the shape; the surrounding region does the announcing. Do not put a
skeleton over content that is already synchronous — a placeholder that never resolves is worse than no
placeholder.

### Chart suite

The chart components are thin Recharts examples that consume Dawnform's chart tokens. Their
container must have a measurable height (for example, `className="h-64"`) because Recharts uses a
responsive container. `Range` is `"7D" | "30D" | "90D" | "12M"`; `RangeData` is the result of
`buildRangeData(range)`.

| Component/helper | Input |
| --- | --- |
| `RevenueArea` | Required `data: RangeData["series"]`; optional `mode: "both" | "actual" | "target"` (default `"both"`). |
| `ChannelBars`, `TrafficDonut` | Required `data: RangeData["channels"]`. |
| `OrdersComposed` | Required `data: RangeData["ordersComposed"]`. |
| `SegmentTreemap` | Required `data: RangeData["segments"]`. |
| `RetentionLines` | Optional `range` (default `"30D"`); `retentionSeries(range)` returns the matching chart data. |
| `AdoptionRadar`, `GoalsRadial`, `SpendScatter` | Optional `range` (default `"30D"`). `spendSeries(range)` exposes the plotted spend/revenue series. |
| `buildRangeData` | Creates a deterministic `RangeData` dataset with series, orders, channels, segments, totals, deltas, and labels for the chosen range. |

```tsx
const data = buildRangeData("30D");

<div className="h-64">
  <RevenueArea data={data.series} mode="both" />
</div>
```

Chart colors come from `--chart-*` tokens so they adapt to the selected skin. Keep accompanying
labels/legends; do not encode the only distinction in color. Supply an accessible textual summary
when the chart is important to understanding the page.

### Theme API

`ThemeProvider` provides `useTheme()`, which returns `{ theme, toggle, skin, setSkin }`. `theme` is
`"light" | "dark"`; `skin` is a `SkinId` (`"default" | "glass" | "mauve" | "brutalism"`). The
provider applies `data-theme`, `data-skin`, and the `dark` class to `<html>`, and persists the values
in browser local storage. It renders children unchanged; it does not add a visual wrapper.

Also exported: `skins`, `Skin`, `SkinId`, `DEFAULT_SKIN`, and `isSkinId(value)`.

```tsx
import { skins, useTheme, type SkinId } from "@mikkowuyin-dev/dawnform";

function AppearanceMenu() {
  const { theme, toggle, skin, setSkin } = useTheme();
  return (
    <div>
      <button type="button" onClick={toggle}>Switch from {theme} mode</button>
      <label>
        Skin
        <select value={skin} onChange={(event) => setSkin(event.target.value as SkinId)}>
          {skins.map((item) => <option key={item.id} value={item.id}>{item.label}</option>)}
        </select>
      </label>
    </div>
  );
}
```

Use one provider near the app root. A consumer outside the provider receives a safe no-op default,
so changes will not persist there; wrap components that need theme state. For server-rendered
applications, avoid assuming browser storage is available before hydration.

## Accessibility and testing

Accessible naming, focus, keyboard, state semantics, reduced motion, and contrast contracts are
specified in [`ACCESSIBILITY.md`](ACCESSIBILITY.md). Automated checks:

```bash
npm run qa            # route/ARIA checks, axe, tokens, and jsdom interaction assertions
npm run test:consumer # clean package install, declaration check, core SSR smoke, consumer Vite build
npm run test:e2e      # real-browser keyboard, focus, and responsive behavior
```

## API boundary and stability

The package API is an initial, evolving 0.x surface; breaking changes may occur before 1.0. The
employee-directory adapter, app shell, CRM/Mail/Chat modules, stores, demo routes, and fixture
datasets remain outside the public API because they are coupled to application state, local-only
actions, or demo data. The generic `DataGrid` renderer is public, but its current API requires a
TanStack table instance and is still a prototype. A component belongs in the public entry only when
its props and behavior are reusable without importing a demo page or store.
