# Changelog

Published releases of `@mikkowuyin-dev/dawnform` (GitHub Packages, dist-tag `latest`). A published
version number is permanent, so every release needs a version bump before the next publish.

Numbers in these entries are measured, not estimated: tarball size and file count from
`npm pack`, install footprint from the packed-consumer test.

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
- Skeleton loaders (`Skeleton`, `PageSkeleton`), with `aria-hidden` shapes owned by a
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
