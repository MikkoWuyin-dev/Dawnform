# Historical post-fix re-audit snapshot — scorecard vs. the 5.2/10 baseline

> **Historical snapshot (26 November 2026), not the current open-issues list.** Its score, branch, and
> browserless verification describe that audit's tree. For current pass/fail status and open
> verification items, see [`AUDIT-STATUS.md`](./AUDIT-STATUS.md).

**Re-audited:** 26 November 2026 · branch `arena/d1a20b4b-heroui-rebuild`
**Auditor:** Arena Agent Mode, QA / UX specialist
**Baseline:** [`docs/UX-AUDIT-2026-11-26.md`](./UX-AUDIT-2026-11-26.md) — same day, before the fix waves
**Subject:** `dawnform@0.0.0`, 21 routes / 17 page components, 4 skins × light + dark

---

## 0. Read this first: what changed in the method

The baseline was measured in a real browser (Playwright + headless Chromium + axe + `uicheck.py`).
**This re-audit could not use a browser.** The sandbox has no Chromium (the Playwright CDN and the
Google storage bucket are unreachable, `apt` is unavailable, and `@sparticuz/chromium` fails on
missing `libnss3`/`libnspr4`). That is an environment limit, not a choice, and it bounds every number
below.

The substitute is a two-tier instrument, both tiers in-repo and both runnable by anyone:

| Tier | File | What it actually measures |
| --- | --- | --- |
| 1 · cascade | `scripts/qaaudit.mjs` | WCAG contrast computed from the **real CSS token cascade** (parses `src/index.css` and inlines its `@import`s — today that pulls in Tailwind, `@heroui/styles` and the shipped `src/styles/dawnform.css`; resolves `var()`/`color-mix()`/`@layer`, composites translucent paints), plus minimum font sizes, dead-control scans, copy-honesty scans, and 15 source invariants |
| 2 · DOM | `scripts/qadom.mjs` | Vite SSR-builds `src/qa-entry.tsx`, **mounts every route in jsdom**, asserts structural ARIA + interaction *outcomes*, then runs **axe-core** on all 21 routes |

`npm run qa` runs both in `--strict` mode (exit 1 on any failure).

**What tier 2 cannot see:** geometry. jsdom has no layout engine, so `getBoundingClientRect()` is
faked and recharts needs a stubbed `ResizeObserver`. Therefore *overflow, clipping, control heights,
focus-ring visibility, and hit-target size are not measured here*. Anything in §6 stays open. axe's
`color-contrast` rule is explicitly disabled in tier 2 for the same reason — contrast is tier 1's job.

---

## 1. Score

| Dimension | Baseline | Now | Basis |
| --- | --- | --- | --- |
| Visual design & craft | 8.5 | **9.0** | 80/80 contrast pairs pass; 0 sub-minimum type; 0 colours painted outside the token cascade (new C6b); toolbar triggers reduced to one recipe |
| Interaction correctness | 4.0 | **8.0** | 0 dead controls in the source scan; 35 DOM assertions that check *outcomes* (a refund mutates the row, undo restores the thread, Save writes `localStorage`), not clicks |
| Responsive behaviour | 4.0 | **4.0 — cannot re-score** | No browser. The source-level causes are fixed, but the two measured defects (18 px page scroll at 360 px, clipped phone header) have no re-measurement |
| Accessibility (WCAG 2.2 AA) | 5.0 | **8.5** | axe: 0 violations on 21/21 routes; AA on all 8 skin × mode pairs; `aria-sort`, listbox/option + `aria-activedescendant`, focus return, skip link resolves to `<main>` |
| Content honesty | 5.0 | **9.0** | 0 hard-coded deltas, 0 hard-coded numbers in CSV exports, KPIs and chart headlines derived from the plotted series, empty states name their cause |
| **Overall** | **≈ 5.2** | **≈ 7.7 / 10** (8.6 across the four dimensions that could be re-measured) | The gap between 7.7 and 8.6 *is* the responsive row — one unmeasured dimension is holding the whole score down |

**Verdict change:** the baseline said *"do not ship as a product; ship as a template/demo."*
The transactional layer that made that true is now real and instrumented: **this is shippable as a
product-quality demo.** The remaining release gate is a single browser pass for §6 — layout,
overflow, and phone geometry — not another feature wave.

---

## 2. C6 — contrast, every skin, both modes

Required: 4.5:1 body text, 3:1 large text and UI. Worst **normative** pair per combination,
10 pairs each (muted-on-canvas, muted-on-card, accent-text-on-canvas/card, foreground-on-accent, …):

| Skin · mode | Worst pair | Need | Result |
| --- | --- | --- | --- |
| default · light | 5.06 | 4.5 | pass |
| **glass · light** | **4.74** | 4.5 | **pass — this was the C6 failure (4.40)** |
| **mauve · light** | **4.76** | 4.5 | pass |
| **brutalism · light** | **5.03** | 4.5 | pass |
| default · dark | 7.30 | 4.5 | pass |
| glass · dark | 6.92 | 4.5 | pass |
| mauve · dark | 6.56 | 4.5 | pass |
| brutalism · dark | 7.26 | 4.5 | pass |

**80/80 normative pairs pass; 88 measured** (8 extra pairs are informational — hairline borders against
canvas, where `--field-border: transparent` is the library default).

C6 is **closed on every light skin**, with glass light the tightest at 4.74:1. The fix was one token:
the glass light block now carries `--accent-text: oklch(0.52 0.2 265)` instead of inheriting the
`--accent` fill, so the accent can stay vivid as a fill while text gets a deeper colour.

Because these are *token-level* measurements, they generalise to all 21 URLs only if no component
paints text outside the cascade. That is now enforced, not assumed — the new **C6b** invariant fails
the build if any literal colour appears in a `style` prop, and it immediately found three (see §5).

---

## 3. C8 — ARIA on `/` and `/analytics`

| Route | Baseline | Measured now |
| --- | --- | --- |
| `/` | 1 tablist, **0 tabpanels**; tabs relabelled but changed nothing | 1 tablist / 1 tabpanel; every tab points at a panel that exists; **switching a tab changes the rendered content** (assertion 3) |
| `/analytics` | orphan tablists (role with no panel) | 0 orphan tablists; range + series switches are **2 radiogroups / 7 radios**; changing the range changes the rendered numbers (assertion 7) |

Supporting structure, all routes: `columnheader` count matches `aria-colindex`, `/employees` publishes
`aria-sort` on 8 of 10 headers and a header click flips `ascending → descending` (assertions 8–9);
`/` and `/finances` and `/crm` carry live regions; 0 unnamed buttons/links on any route.

---

## 4. Regression lock — nothing from wave 2 came back

Wave 2's fixes are each pinned by an assertion that would fail if the code regressed:

| Finding | Locked by | Tier |
| --- | --- | --- |
| B1 dead dashboard tabs | "switching dashboard tabs changes the content" | DOM |
| B2 lying refund dialog | "refund updates the row to Refunded" + "announces itself in a live region" | DOM |
| B5 dead bulk actions / `new.tsx` Cancel | "bulk Assign is a menu trigger with an accessible name" + `B5 grid-bulk-actions` invariant | both |
| C1 invented `3.3%` | "dashboard has no literal 3.3% delta" + `fakeDeltaLiterals` scan | both |
| C3 ignored date filter | "orders range narrows the table", "analytics 7D changes the rendered numbers" | DOM |
| C4b no error boundary | `C4b error-boundary` invariant + a per-route guard that no route renders the fallback | both |
| C5 missing titles | route/title parity (25 declarations, 21 static, 16 map keys, 0 missing) | cascade |
| C6 contrast | 80/80 normative pairs | cascade |
| C7 sub-minimum type | `typeFloor.count === 0` | cascade |
| C8 ARIA | §3 | both |
| C10 settings that don't save | "settings persisted to `dawnform-settings-v2`" + "reset clears the stored profile" | DOM |
| W3/W4 palette + range semantics | "palette results use listbox + option roles", "announces the active descendant", "closing returns focus" | DOM |
| W7 empty states | `W7 empty-states` (6 named filterable lists) + "finances empty state offers a way back" → "clearing restores the rows" | both |
| W11 chat delete undo | "undo restores the thread" + "restored thread count matches before" | DOM |
| W12 toast placement/cap | "toast viewport is top-anchored" + `W12 toast-placement` | both |
| W13 skin is one source of truth | "kit skin preview changes the document skin" + "header reflects the skin the kit chose" | DOM |

`oxlint src scripts`: **8 warnings, 0 errors** — and `scripts/` alone is now **0 warnings** (owner
backlog item 5: the three dead locals were deleted, one became a real assertion in `chattest.mjs`:
"suggestion chip stays on the new thread").

---

## 5. New findings from this pass

Found by the instruments, in the order they surfaced. All fixed in this commit.

**R1 · `C1b` — the expenses CSV exported a number the screen never shows.**
`src/pages/dashboard.tsx` multiplied a literal `25_108` by each category share, while the card above it
had been switched (wave 2, C1) to a *derived* `kpiExpenses`. So the export silently disagreed with the
UI for every range except one. This is a regression introduced by a fix — exactly the class a stale
probe hides. Root cause of the blind spot: `qaaudit`'s `csvWiredFromFixtures` probe grepped for a
`kpis.map` shape that the C1 rewrite had deleted, so it reported `false` forever and nothing gated on
it. Replaced with a real invariant: **no fixed numeric literal inside any `downloadCsv(...)` body**.
Verified to fire: re-injecting `25_108` produces `1 failure(s)` naming the file, line and literal.

**R2 · `C6b` — three components painted outside the token cascade.**
`trafficSplit` carried `color: "#34d399"`, and the dashboard's two charts hand-rolled tooltips with
`background: "rgba(20,20,28,0.92)"; color: "#fff"`. The second one is the real bug: it made the
dashboard's tooltips dark boxes on light skins, while the shared `ChartTooltip` (used by all nine other
charts) resolves `var(--overlay)` / `var(--overlay-foreground)`. Fixed by routing both tooltips through
`ChartTooltip`, giving the two `<Area>` series real `name` props, and deriving the pie's cell fills
from `slice.color` so the fixture and the drawing cannot drift apart.

**R3 · the DOM harness could pass a crashed route.** `/chat` threw on mount (`el.scrollTo is not a
function`), React handed it to `RouteErrorBoundary`, and the route still scored `ok` — "main exists,
title set" cannot tell a page from its fallback. Two changes: the harness now polyfills
`scrollTo`/`scrollBy` (the app is correct; jsdom is incomplete), and **every route is asserted not to
render the fallback text**. Same class of bug, same treatment: a guard that can go red.

**R4 · the skip-link check was wrong in the other direction.** It grepped `a[href="#main"],
a[href="#content"]`; the shell links to `#main-content`, so all 21 routes reported `skipLink: false`
while W6 was actually fine. It now finds the link by text, resolves its `href` fragment, and fails if
the target is missing or is not a landmark — so a skip link that jumps nowhere can't ship.

**R5 · `P4` had a source-level cause worth fixing.** The grid's three toolbar triggers were three
different recipes — Assign used `button--sm` + `text-xs`, Columns and Pin used bare utilities +
`text-sm` — which is precisely the 30 px-vs-34 px drift the browser audit measured. All three now
share one class recipe, so the height can't drift and they inherit skin styling and the focus ring.
`P3` was the same story in the header: the notification trigger hard-coded `h-8 w-8` next to
`Button size="sm"`, whose library height is `calc(var(--spacing) * 9)` on phones and `* 8` from `sm`
up. It is now a `Button`, so it is the same height as its neighbours at every breakpoint by
construction. (Rendered pixels still unverified — §6.)

**R6 · `P6` — the treemap label budget was optimistic.** The budget assumed 5.9 px/char at 12 px
semibold; that size averages nearer 6.6, and the ellipsis costs a full character, so names could reach
the rect edge. Budget is now `floor((width − 20) / 6.6)`. The audit's other half — "legend relies on
hue only" — is **not reproducible in source**: `ChartLegend` prints `item.label` beside every swatch,
so hue is not the only channel. Left as reported-but-rejected rather than silently marked fixed.

---

## 6. Still unverified — needs a browser, not more code

| Item | Why it can't be closed here |
| --- | --- |
| `B3` 18 px horizontal page scroll at 360 px on `/` | overflow is geometry |
| `B6` phone header clipping / compose reachability | behaviour is asserted (assertion 34: Compose renders in `<main>`); the *clipping* is not |
| `C2` analytics card scoping | needs rendered card boundaries |
| `P1` 4 px near-miss edges, 20 px sidebar gap on `/analytics` | needs pixel positions |
| `P3`/`P4`/`P5` rendered control, chip and icon heights | causes fixed in source; pixels unmeasured |
| `W7` loading + error/retry states | fixtures resolve synchronously, so a spinner would be theatre; the honest version needs a real async boundary (see recommendation) |
| Focus-ring visibility, 24 px hit targets, 200 % reflow | layout + paint |
| The 15 Playwright suites (`scripts/*.mjs`) | no Chromium; they are still the right tool once a browser exists |

Baseline's "Console/page errors: 0 across all 21 routes" now has a weaker but real analogue: **0
routes fall through to the error boundary**, checked on every run (R3).

---

## 7. Recommendation

1. **Merge.** The transactional layer is real, guarded by 35 behavioural assertions and 16 source
   invariants, and `npm run qa` fails loudly on regression.
2. **Before a public demo, run one browser pass** on the §6 list — it is one afternoon with Playwright
   available, and it is the only thing separating 7.7 from ~8.6.
3. **Keep the two harnesses as CI gates.** R1 and R3 were both caught by *instruments*, not by reading
   code, and both were inside work that had already been declared done. That is the argument for
   measurement over eyeballing.
4. If `W7` loading/retry is to be closed honestly, the shape is a real async boundary —
   `?demo=slow|fail` driving a load/error/retry state machine that the harness can then assert on —
   rather than a decorative skeleton on synchronous data.
