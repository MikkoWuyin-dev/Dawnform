# Changelog

Published releases of `@mikkowuyin-dev/dawnform` (dist-tag `latest`): on the public npm registry
from 0.2.2, on GitHub Packages for 0.2.0 and 0.2.1. A published version number is permanent, so
every release needs a version bump before the next publish.

Numbers in these entries are measured, not estimated: tarball size and file count from
`npm pack`, install footprint from the packed-consumer test.

## 0.2.2 — 29 November 2026

Tagged `v0.2.2` at `ec2f30f`, published by Publish package run 46303271257.

Registry move. No code changes from 0.2.1.

**Changed**

- Published to the public npm registry (npmjs.com) instead of GitHub Packages, with npm provenance.
  Installing needs no `.npmrc` and no token. 0.2.0 and 0.2.1 stay on GitHub Packages.
- The publish workflow uses the repository secret `NPM_TOKEN`, an npm granular token with publish
  rights to the `@mikkowuyin-dev` scope only.

## 0.2.1 — 28 November 2026

Tagged `v0.2.1` at `5940a42`, published by Publish package run 46180196172.

Fix release. **Do not use 0.2.0 with `./charts`.**

**Fixed**

- Chart styles were incomplete in consuming apps. The shipped stylesheet pointed Tailwind's
  `@source` at `index.js` only, so classes used only by `charts.js` were never generated: tooltip
  colour dots rendered at zero size, tooltips lost their shadow, the donut and radial centre label
  lost its size, and the centre overlay no longer let pointer events through to the chart. The
  stylesheet now has an `@source` line for every built entry, and the consumer smoke test fails if
  any built `.js` file is missing one or if chart-only classes are absent from a charts consumer's
  CSS.
- `Sheet` moved focus inside after a 60 ms timer, which could pull focus back to the first control
  after the user had already moved it. Focus now moves in synchronously when the sheet opens, and
  only if it is not already inside.
- 0.2.0's entry above listed `PageSkeleton` as a package export. It is demo-only; the package
  exports `Skeleton` and `SkeletonText`.

**Tooling**

- `Publish package` refuses to run unless the `Quality gates` run for the exact commit on `main`
  finished green.

## 0.2.0 — 28 November 2026

First published release. Tagged `v0.2.0` at `535d782`, published by [Publish package run
46160522084](https://github.com/MikkoWuyin-dev/Dawnform/actions/runs/46160522084).

**Package**

- ESM-only entry points: `.` with 22 exports, `./charts` with 11 exports, plus `./styles.css`.
  `exports` declares an `import` condition and no `require`.
- Stylesheet shipped as **source CSS** with its own `@source "./index.js"` pointer, so a consuming
  app adds no `@source` of its own.
- Tarball: 25 files, 35.9 kB packed, 112.2 kB unpacked. A bare install pulls **59 packages** with no
  `recharts`, `react-router-dom` or `@tailwindcss/vite`.
- Peers: React 19, HeroUI v3 (`@heroui/react`, `@heroui/styles`), `@tanstack/react-table`,
  `tailwindcss` v4, and an **optional** `recharts` v3 for `./charts`. Runtime dependencies are only
  `@tanstack/react-virtual` and `lucide-react`.

**Components and behaviour**

- DataGrid with column pinning, virtualization and bulk actions; nine-chart suite; ⌘K command
  palette; Sheet with snap points, drag-to-dismiss and nesting; four-skin theming.
- Skeleton loaders (`Skeleton`, `SkeletonText`), with `aria-hidden` shapes owned by a
  `role="status"`.
- Reduced motion as two opt-in classes: `.dawnform-reduce-motion` (the app decides, via
  `matchMedia`) and `.dawnform-respect-reduced-motion` (pure CSS, inside
  `@media (prefers-reduced-motion: reduce)`). Use one, not both.
- Tracker kanban: card movement and column behaviour fixed, including keyboard and pointer moves.

**Tooling**

- `prepublishOnly` only rebuilds the library; the packed-consumer smoke runs in CI on every push
  instead of blocking each publish.
- `Publish package` workflow: manual, `main`-only, with `publish` and `pack` modes, a confirmation
  word, and a guard that refuses an already-published version.
