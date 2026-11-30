# Dawnform product scope and API inventory

- **Status:** planning baseline for the full-fledged UI kit direction
- **Updated:** 28 November 2026
- **Package status:** 0.2.0 and 0.2.1 published to GitHub Packages on 28 November 2026; from 0.2.2 the package publishes to the public npm registry (npmjs.com) under dist-tag `latest`, pre-stable API

This document defines what Dawnform is intended to become, records what is exposed today, and
separates reusable-kit work from the workspace demo. It is a scope and inventory, not a promise that
every candidate will ship in the next release. Update it as public APIs are added, removed, or
reclassified.

## Product definition

**Dawnform is an opinionated, React-first UI kit for polished workspace and admin applications.** It
pairs a coherent visual foundation with accessible components and reusable, higher-level patterns
for common work-app interfaces: navigation, forms, data display, feedback, charts, and overlays.

The kit and its demo app are related but distinct:

- **The kit** provides reusable APIs, styling, tokens, behavior, and documentation that can be
  installed and used without Dawnform's fixtures, routes, or application stores.
- **The demo app** shows those patterns in realistic context. It may contain local-only workflows,
  seeded data, route-specific composition, and mock integrations.

The demo should exercise the kit; the kit should not depend on the demo.

## Product contract

These are the recommended constraints for the current `0.x` direction. Items marked **to validate**
are not yet support guarantees.

| Area | Contract / current position |
| --- | --- |
| Framework | React component library. The existing package targets React 19 and TypeScript declarations. Other frameworks are out of scope. |
| Base component system | Built on HeroUI v3. Dawnform owns its theme, visual conventions, and higher-level APIs; it does not aim to reimplement every low-level primitive. Use HeroUI directly where it already provides a sound primitive. Add a Dawnform wrapper when it adds a useful variant, composition, default, or behavior—not just a renamed export. |
| Styling | Token-driven, with Dawnform CSS and HeroUI-compatible styling. Consumers import `@mikkowuyin-dev/dawnform/styles.css`, which is **source CSS**: Dawnform's tokens, skin blocks, component classes, the opt-in reduced-motion class and a Tailwind `@source` directive — no Tailwind reset, no copy of `@heroui/styles`, no `html`/`body`/`:root` layout rules (measured: 14,173 B, down from a 521,242 B precompiled copy). The consumer's own Tailwind v4 compiles it. Packed-consumer build verifies the export resolves and the stylesheet boundaries, but not visual coexistence with every host reset/import order; CSS isolation remains a pre-1.0 investigation. |
| Theming | Four existing skins (Default, Glass, Mauve, Brutalism) and light/dark mode are part of Dawnform's identity. Public components should consume semantic tokens rather than hard-coded palette values. |
| Component data/state | Public composites should be data-agnostic and accept typed props, children, or callbacks. They must not require Dawnform fixture data, route state, or private app stores. No backend, authentication provider, or data-fetching layer is implied. |
| API surface | Two entries: `src/lib/index.ts` (`.`) and `src/lib/charts.ts` (`./charts`). Treat them as the supported API; do not ask consumers to import internal file paths. The charts split exists so Recharts stays optional for consumers who never chart, and it is covered by the packed-consumer test. Add further subpath exports only when a real consumer need and package test justify them. |
| Stability | The API is experimental before 1.0. Breaking changes are permitted, but should be intentional, documented, and accompanied by migration notes when consumers exist. |
| Accessibility | Accessibility is part of each component's contract: semantic roles, accessible names, keyboard behavior, focus handling, state announcements, reduced-motion support, and contrast. See [`ACCESSIBILITY.md`](./ACCESSIBILITY.md). |
| Runtime support | React 19 is the current package peer target. The packed consumer now has a server-render smoke check for ThemeProvider, Field, Notice, WorkspaceLayout, and closed CommandMenu. This is not a full SSR/hydration or browser-matrix guarantee; do not imply broader support until tested. Theme/storage code must continue to fail safely when browser storage is unavailable. |
| Product non-goals | Dawnform is not a backend, a business SaaS, a universal framework adapter, or a replacement for every primitive in HeroUI. Domain-specific screens can remain examples unless their underlying interaction is independently reusable. |

## Public API inventory — current

These items are exported from `src/lib/index.ts` today. “Public” means present in the package entry,
not that every contract is already ready for a 1.0 stability promise.

| Area | Current public API | Assessment / follow-up |
| --- | --- | --- |
| Theme and skin | `ThemeProvider`, `useTheme`, `skins`, `Skin`, `SkinId`, `DEFAULT_SKIN`, `isSkinId` | Core foundation. Confirm provider placement, persistence behavior, and hydration expectations in consumer examples. |
| Overlay | `Sheet`, `SheetProps` | Distinctive, documented composite with responsive side/bottom presentation and nested-sheet behavior. Keep its focus, Escape, scroll-lock, and restoration contracts tested. |
| Selection | `Segmented`, `SegmentedOption` | Documented controlled radio-group pattern. Preserve the distinction between radio groups and tabs. |
| Data display | `SectionCard`, `EmptyState`, `KpiCard`, `Delta`, `StatBlock`, `ProgressRow`, `DataGrid<TData>`, `Skeleton`, `SkeletonText` | Useful core patterns. Continue to document semantic naming, formatting, and empty/recovery behavior. The skeleton pair draws `aria-hidden` shapes; announcing the pending state stays with the region that owns the data. |
| Data grid | `DataGrid<TData>`, `DataGridProps<TData>` | Renders a consumer-configured TanStack `Table<TData>` with virtual rows, sorting headers, pinning, scroll affordance, and typed consumer cells. The consuming app owns row/column setup and table features; this is a deliberate first API slice, not a batteries-included table builder. The renderer reflects the header groups and current row model produced by TanStack, so consumer-configured grouped headers, pagination, and server-side/manual row models can be rendered without Dawnform owning those behaviors. Row selection likewise remains consumer-configured; selection UI/actions are not prescribed by the renderer. |
| Identity | `PersonAvatar`, `PersonAvatarProps` | Public but intentionally small; identity text remains the consumer's responsibility. |
| Forms and feedback | `Field`, `FieldProps`, `FieldControlProps`, `Notice`, `NoticeProps`, `NoticeVariant` | Composition-only field wrapper reuses consumer-selected controls; notices provide persistent status/alert semantics. |
| Layout and commands | `WorkspaceLayout`, `WorkspaceLayoutProps`, `CommandMenu`, `CommandMenuItem`, `CommandMenuProps` | Route-agnostic slots and consumer-provided commands; demo command palette remains app-specific. |
| Charts (`./charts` entry) | Nine chart components: `RevenueArea`, `ChannelBars`, `TrafficDonut`, `OrdersComposed`, `SegmentTreemap`, `RetentionLines`, `AdoptionRadar`, `GoalsRadial`, `SpendScatter`; `retentionSeries`, `spendSeries`, `SeriesMode`. `buildRangeData`, `Range` and `RangeData` stay on the main entry because `analytics-range.ts` imports no chart library. | Strong showcase surface, and the only place Recharts is required (optional peer). Audit each chart for demo-specific assumptions and make inputs/data contracts consistently consumer-controlled before calling the suite stable. |
| Styles | `@mikkowuyin-dev/dawnform/styles.css` | Source CSS the consumer's Tailwind compiles: tokens, skins, component classes, the `.dawnform-reduce-motion` opt-in class and `@source`. Contains no Tailwind reset, HeroUI copy or global layout rules. |

## Reusable candidates — not public yet

| Area | Current implementation | Candidate boundary / acceptance direction |
| --- | --- | --- |
| Employee directory adapter | `src/components/employee-directory-grid.tsx` composes the public renderer with employee fixtures, filters, export, selection actions, and local mutations. | Demo-only adapter. It is now the first consumer of the generic renderer; keep directory-specific behavior here and prevent it leaking into the package API. |
| App-specific shell composition | `src/components/app-shell.tsx` still owns routes, Dawnform navigation data, header actions, mobile drawer, and account controls; public `WorkspaceLayout` exposes a slot-based frame only. | Keep the route-aware shell demo-only; promote navigation widgets only when they have consumer-owned props and demonstrated kit-specific value. |
| Demo command palette | `src/components/command-palette.tsx` remains tied to Dawnform routes and stores; public `CommandMenu` accepts consumer commands and callbacks. | Do not promote demo routes/actions; continue testing filtering, grouping, focus, keyboard navigation, and consumer execution. |
| Form controls and validation system | Public `Field` handles label/help/error relationships while pages continue to use HeroUI controls. | Do not build a parallel form-control or validation framework without evidence; document patterns with existing HeroUI primitives. |
| Toast/notification store | `toast-viewport.tsx`, `notification-center.tsx`, and `toast-store.ts` remain app/store-bound; public `Notice` covers persistent inline feedback only. | Extract transient notifications only after consumer-controlled lifecycle, queueing, and announcement policy are defined. |
| Domain modules | `src/components/crm/`, `mail/`, and `ai/` contain useful, polished patterns coupled to app state, fixtures, or mock workflows. | Keep as demo-only by default. Promote individual patterns only when their data/state contract can be generalized and documented independently. |
| App-specific helpers | Route error boundary, skin picker, and brand mark are used by the demo; the horizontal-scroll hint is an internal dependency of the public DataGrid. | Review helpers individually. Do not expose implementation details just because a component exists in `src/components/`; the scroll hint is not a standalone public API. |

## Explicitly demo-only for now

- Route pages in `src/pages/` and the route tree in `src/App.tsx`.
- Fixture datasets in `src/data/` and stores in `src/lib/*-store.ts`.
- Workflows whose meaning is tied to Dawnform's local demo, including simulated mail/chat, fixture-backed
  CRM mutations, invite links, and settings persistence.
- The employee-directory adapter's fixture rows, filters, CSV export, bulk actions, and app-specific
  mutations. It consumes the generic public `DataGrid` renderer but remains demo-only.

A demo-only classification is not a quality judgment. These are valuable examples; they simply are not
part of the installable API in their current form.

## Target API inventory — intended coverage

This is a coverage map, not a requirement to create a Dawnform wrapper for each item. Prefer existing
HeroUI primitives where they already meet the kit's interaction and design contracts.

| Category | Intended kit coverage | Initial priority |
| --- | --- | --- |
| Foundations | Semantic tokens, skins, theme provider/hooks, typography and layout conventions, CSS entry contract | Core; strengthen current base |
| Forms | Field composition, labels/descriptions/errors, text entry, choice controls, select/search patterns, validation examples | High |
| Navigation and layout | Page frame/header, responsive sidebar/navigation patterns, breadcrumbs/tabs where needed | High |
| Overlays and menus | Sheet/dialog, popover/menu patterns, command palette, tooltip; keyboard and focus contracts | High |
| Data display | Cards, status/identity, empty/loading/error states, tables and generic DataGrid | High; DataGrid is a flagship composite |
| Feedback | Toast/alert/status patterns with consumer-controlled state and clear announcement behavior | Medium-high |
| Charts | Current chart suite with consistent data inputs, accessible summaries, responsive examples | Medium-high; already public, needs API audit |
| Recipes | Composed workspace patterns that demonstrate components without coupling the package to a demo app | Ongoing |

## Public component readiness checklist

A component is ready to enter or mature within the public API when it:

1. Has a clear user problem and an API that does not expose Dawnform's private app data or store shape.
2. Has typed props, documented defaults, variants, composition rules, and relevant controlled-state behavior.
3. Works with Dawnform's semantic tokens across every supported skin and light/dark mode.
4. Provides keyboard parity, semantic roles/names/states, visible focus, and appropriate assistive feedback.
5. Documents responsive behavior and has tests for important viewport and interaction contracts.
6. Includes a copyable example and communicates any peer dependency or stylesheet requirement.
7. Can be imported from the built package in a clean consumer application; internal deep imports are not required.

## Change control for this inventory

- Update the **current public API** table whenever `src/lib/index.ts` or package exports change.
- Move an item to **public** only after its acceptance boundary is met; a component in `src/components/`
  is not automatically a kit component.
- Keep package tests, API docs, examples, and the accessibility contract in sync with public changes.
- Revisit browser support, SSR/hydration, CSS isolation, and release/versioning policy before the first
  stable 1.0 release.

## Release-readiness decisions (28 November 2026)

- **Publication:** **three versions are live and tagged.** `0.2.0` (`535d782`) and `0.2.1` (`5940a42`) are on GitHub Packages; `0.2.2` (`ec2f30f`) is on the **public npm registry** as `@mikkowuyin-dev/dawnform`, with `publishConfig` set to `https://registry.npmjs.org` and `access: public`, signed with provenance — so a consumer needs no `.npmrc` and no token. GitHub Packages demanded a `read:packages` token for every install, even of a public package, which is why 0.2.2 moved. Every published version is frozen: a version number can never be reused, so any change needs a bump first. Publishing is manual: `.github/workflows/publish.yml` is dispatch-only and `main`-only, with a `publish` mode (build on the runner, publish with the `NPM_TOKEN` secret and `--provenance`) and a `pack` mode (build on the runner and attach the `.tgz` as an artifact for publishing by hand, which needs no toolchain because publishing a tarball skips lifecycle scripts). It refuses to run off `main`, without the confirmation word, when the Quality gates run for that exact commit is not green, or when the version already exists, and a failed publish prints its npm output into the job summary. `CHANGELOG.md` records every release and `v0.2.0`, `v0.2.1`, `v0.2.2` are annotated tags. The dist-tag is `latest`; there is no `next` channel. `prepublishOnly` rebuilds the library only, with the consumer smoke running in CI on every push. The package cannot be built on a phone (TypeScript 7's native compiler publishes 20 platform packages and none of them is Android), which is why the build is delegated to a runner.
- **Dependencies for consumers:** peers are `react`, `react-dom`, `@heroui/react`, `@heroui/styles`, `@tanstack/react-table`, `tailwindcss` and an **optional** `recharts`; regular dependencies are `@tanstack/react-virtual` and `lucide-react`. A bare install of the package pulls **59 packages** (it was 137 before the split) and no Recharts unless the consumer installs it.
- **Consumer validation:** `npm run test:consumer` packs Dawnform and proves three things: a main-entry consumer with no Recharts installed type-checks, server-renders and builds; the bare install pulls no `react-router-dom`, `@tailwindcss/vite` or `recharts`; a charts-entry consumer with Recharts builds `./charts`. It also asserts a single React installation. This confirms package resolution, dependency hygiene, entry points and a narrow server-render smoke — not browser-matrix support or visual coexistence.
- **CSS:** `styles.css` is source CSS: tokens, skins, component classes, the `.dawnform-reduce-motion` class and `@source`. Import it after your own `tailwindcss` and `@heroui/styles` imports. It carries no reset, no HeroUI copy and no `html`/`body`/`:root` layout rules, but reset/token coexistence in arbitrary hosts is still unverified.
- **Motion:** the package ships opt-in classes, not the policy. `.dawnform-respect-reduced-motion` collapses motion in pure CSS while the OS prefers less of it; `.dawnform-reduce-motion` collapses it whenever the app adds the class. The demo uses the latter, mapping it onto `prefers-reduced-motion`.
- **Runtime:** React 19 is the current peer target. A clean consumer server-renders ThemeProvider plus Field, Notice, WorkspaceLayout, closed CommandMenu, `Skeleton` and `SkeletonText`. No formal browser matrix or general SSR/hydration guarantee is made; overlays, charts, DataGrid and full hydration need separate validation. Theme storage tolerates blocked browser storage.
- **CI:** `.github/workflows/quality.yml` runs on pull requests and pushes to `main`, and can be manually dispatched; `.github/workflows/publish.yml` is manual-only and main-only. It runs clean dependency install, build/lint/QA, packed consumer test, Playwright Chromium install, and browser E2E. PR #8's Quality gates check is green; one E2E step failed once and passed on re-run (see `AUDIT-STATUS.md`).

## Related docs

- [`COMPONENTS.md`](./COMPONENTS.md) — current package usage and component contracts.
- [`ACCESSIBILITY.md`](./ACCESSIBILITY.md) — shared accessibility contracts.
- [`AUDIT-STATUS.md`](./AUDIT-STATUS.md) — current verification and open QA items.
