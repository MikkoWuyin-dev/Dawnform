# Dawnform component API

Dawnform is both a workspace demo and an evolving reusable UI kit. This guide documents the
supported package entry point (`src/lib/index.ts`), the initial prop contracts, expected states, and
copy-ready examples. Pages and fixture-bound application flows are intentionally not exported.

## Install, build, and import

The package is available from this repository; **it is not yet published to npm**. Installing from
GitHub runs the package's `prepare` script, which builds the library artifacts before npm installs
its exports.

```bash
npm install github:MikkoWuyin-dev/Dawnform
```

It peers on React 19, HeroUI v3, Lucide React, and Recharts. Import the bundled stylesheet once from
your app entry point. It includes Dawnform's token/theme layers, HeroUI styles, and utility output.

```tsx
import "dawnform/styles.css";
import { EmptyState, SectionCard, Segmented, Sheet, ThemeProvider } from "dawnform";

createRoot(document.getElementById("root")!).render(
  <ThemeProvider>
    <App />
  </ThemeProvider>,
);
```

The stylesheet is global and includes base styles. If the host application already imports HeroUI or
Tailwind globals, check reset/token interactions rather than blindly importing both sets. All
components use Dawnform/HeroUI CSS tokens and Tailwind utility classes; they are not intended to work
unstyled. The package build emits `dist/library/index.js`, `dist/library/styles.css`, and declarations
under `dist/types/` (`npm run build:lib`).

## Components and contracts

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

```tsx
<SectionCard title="Monthly revenue" description="Compared with the previous period.">
  <KpiCard label="Revenue" value="$84,200" delta={8.4} hint="Last 30 days" />
</SectionCard>

<EmptyState
  title="No invoices match this filter"
  description="Try a different status or clear the search."
  action={{ label: "Clear filters", onPress: clearFilters }}
/>
```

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
import { skins, useTheme, type SkinId } from "dawnform";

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
npm run qa       # route/ARIA checks, axe, tokens, and jsdom interaction assertions
npm run test:e2e # real-browser keyboard, focus, and responsive behavior
```

## API boundary and stability

The package API is an initial, evolving 0.x surface; breaking changes may occur before 1.0. App shell,
DataGrid, CRM/Mail/Chat modules, stores, demo routes, and fixture datasets are excluded because they
are coupled to application state, local-only actions, or demo data. A component belongs in the
public entry only when its props and behavior are reusable without importing a demo page or store.
