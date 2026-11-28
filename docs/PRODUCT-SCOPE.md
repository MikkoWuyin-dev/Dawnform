# Dawnform product scope and API inventory

**Status:** planning baseline for the full-fledged UI kit direction  
**Updated:** 27 November 2026  
**Package status:** `0.1.0`, unpublished, pre-stable API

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
| Styling | Token-driven, with Dawnform CSS and HeroUI-compatible styling. Consumers currently import `dawnform/styles.css`; the generated stylesheet includes global/base styles. Packed-consumer build verifies the style export resolves, but not visual coexistence with every host reset/Tailwind/HeroUI import order. Documented integration stance: import once and check host reset/token conflicts; CSS isolation remains a pre-1.0 investigation, not a current guarantee. |
| Theming | Four existing skins (Default, Glass, Mauve, Brutalism) and light/dark mode are part of Dawnform's identity. Public components should consume semantic tokens rather than hard-coded palette values. |
| Component data/state | Public composites should be data-agnostic and accept typed props, children, or callbacks. They must not require Dawnform fixture data, route state, or private app stores. No backend, authentication provider, or data-fetching layer is implied. |
| API surface | `src/lib/index.ts` is the current public entry. Treat it as the supported API; do not ask consumers to import internal file paths. Add subpath exports only when a real consumer need and package test justify them. |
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
| Data display | `SectionCard`, `EmptyState`, `KpiCard`, `Delta`, `StatBlock`, `ProgressRow`, `DataGrid<TData>` | Useful core patterns. Continue to document semantic naming, formatting, and empty/recovery behavior. |
| Data grid | `DataGrid<TData>`, `DataGridProps<TData>` | Renders a consumer-configured TanStack `Table<TData>` with virtual rows, sorting headers, pinning, scroll affordance, and typed consumer cells. The consuming app owns row/column setup and table features; this is a deliberate first API slice, not a batteries-included table builder. The renderer reflects the header groups and current row model produced by TanStack, so consumer-configured grouped headers, pagination, and server-side/manual row models can be rendered without Dawnform owning those behaviors. Row selection likewise remains consumer-configured; selection UI/actions are not prescribed by the renderer. |
| Identity | `PersonAvatar`, `PersonAvatarProps` | Public but intentionally small; identity text remains the consumer's responsibility. |
| Forms and feedback | `Field`, `FieldProps`, `FieldControlProps`, `Notice`, `NoticeProps`, `NoticeVariant` | Composition-only field wrapper reuses consumer-selected controls; notices provide persistent status/alert semantics. |
| Layout and commands | `WorkspaceLayout`, `WorkspaceLayoutProps`, `CommandMenu`, `CommandMenuItem`, `CommandMenuProps` | Route-agnostic slots and consumer-provided commands; demo command palette remains app-specific. |
| Charts | Nine chart components: `RevenueArea`, `ChannelBars`, `TrafficDonut`, `OrdersComposed`, `SegmentTreemap`, `RetentionLines`, `AdoptionRadar`, `GoalsRadial`, `SpendScatter`; `retentionSeries`, `spendSeries`, `buildRangeData`, `Range`, `RangeData`, `SeriesMode` | Strong showcase surface. Audit each chart for demo-specific assumptions and make inputs/data contracts consistently consumer-controlled before calling the suite stable. |
| Styles | `dawnform/styles.css` | Required for the current visual system. Validate the global CSS contract in a separate consumer app. |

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

## Release-readiness decisions (27 November 2026)

- **Publication:** remains unpublished at `0.1.0`; the repository package is Git-installable and its `prepare` builds package outputs. No publish workflow or stable release is configured. For 0.x, use explicit release notes and increment the package version for every published artifact; keep the API marked experimental. Before 1.0, add a changelog and define the npm owner, tag/channel, and release workflow.
- **Consumer validation:** `npm run test:consumer` packs Dawnform, installs the tarball and toolchain into a clean temporary consumer with its own dependency tree, type-checks imports, and makes a production Vite build. This confirms package resolution, build integration, and a narrow server-render smoke for selected components—not browser-matrix support, hydration, or CSS visual coexistence.
- **CSS:** `dawnform/styles.css` currently bundles Dawnform's generated token/theme and global styles. Import once; consumers must verify reset/token conflicts with their host stylesheet. CSS isolation/coexistence is not guaranteed across arbitrary Tailwind/HeroUI setups yet.
- **Runtime:** React 19 is the current peer target. A clean consumer server-renders ThemeProvider plus Field, Notice, WorkspaceLayout, and closed CommandMenu. No formal browser matrix or general SSR/hydration guarantee is made; interactive overlays, charts, DataGrid, and full hydration behavior need separate validation. Theme storage tolerates blocked browser storage.
- **CI:** the workflow runs on pull requests and pushes to `main`, and can be manually dispatched (`workflow_dispatch`) once the branch is available on GitHub. It runs clean dependency install, build/lint/QA, packed consumer test, Playwright Chromium install, and browser E2E. Local results do not imply hosted CI has run for unpushed changes.

## Related docs

- [`COMPONENTS.md`](./COMPONENTS.md) — current package usage and component contracts.
- [`ACCESSIBILITY.md`](./ACCESSIBILITY.md) — shared accessibility contracts.
- [`AUDIT-STATUS.md`](./AUDIT-STATUS.md) — current verification and open QA items.
