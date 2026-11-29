# Dawnform — build notes

These notes record how the workspace kit was assembled, which capabilities are implemented, and
how each one is verified. Dawnform is an original implementation written against the public
open-source HeroUI v3 API; it contains no Pro source, assets, licence keys, or extracted bundles.
See [`PROVENANCE.md`](../PROVENANCE.md) for the attestation and
[`THIRD-PARTY-NOTICES.md`](../THIRD-PARTY-NOTICES.md) for dependency licences.

## Approach

- Compose the shell and pages from the open-source `@heroui/react` primitives, Recharts and
  TanStack, using conventional workspace information architecture (sidebar, top bar, list/detail
  panes, settings, help).
- Keep all data local and deterministic: fictional people, companies on the reserved `.example`
  TLD, original task/FAQ/marketing copy and order IDs.
- Prefer a plain, inspectable implementation over hidden behaviour. Every interactive control
  either works or is clearly labelled as a demo affordance.
- Persist demo state in `localStorage` under versioned `dawnform-*` keys so fixtures can be reset.

## Dashboard and shell

| Capability | Implementation |
|---|---|
| App layout (sidebar + navbar + main) | `src/components/app-shell.tsx`, hand-composed |
| Sidebar (collapsible, rail, mobile drawer) | Desktop rail + mobile drawer via CSS transitions and `Sheet` |
| Navbar | Sticky top bar with page title, search, skin switcher, theme toggle, invite, account menu |
| KPIs and dashboard charts | Recharts `AreaChart` and `PieChart` directly |
| Employees table | TanStack Table v8 + TanStack Virtual, with search, filter and column controls |
| Orders detail and refund | `Sheet` primitive with nested sheet and snap points |

Fixture data lives in `src/data/`. Layout, copy and data are original; no third-party template
copy or assets are reproduced.

## Advanced capabilities built originally

| Capability | Implementation |
| --- | --- |
| Design-system skins (Glass / Mauve / Brutalism) | `[data-skin]` token blocks in `src/styles/dawnform.css` (the file shipped as the package stylesheet) |
| Generic `DataGrid` renderer — sorting headers, pinning, virtualized rows, scroll affordance | `src/components/data-grid.tsx`; consumes a typed TanStack `Table<TData>` instance |
| Employee directory example — filters, selection, bulk actions, CSV | `src/components/employee-directory-grid.tsx`; demo adapter over the generic renderer |
| Command palette (⌘K) | `src/components/command-palette.tsx` |
| 9-chart suite (Area, Bar, Line, Donut, Radar, Radial, Scatter, Composed, Treemap) | Recharts behind a shared tooltip/legend/KPI chrome |
| Sheet — snap points, drag-to-dismiss, nesting | `src/components/sheet.tsx` + order detail/refund demo on `/orders` |
| Field / Notice / WorkspaceLayout / CommandMenu | Consumer-configurable field composition, status feedback, slot-based responsive frame, and app-agnostic command registry; exported from `src/lib/index.ts` |

## Mail implementation

Conventional three-pane mail IA (folders, thread list, reading pane), written from scratch with
original copy and fixtures.

| Capability | Implementation |
|---|---|
| App shell entry with live unread badge | Folder rail inside `/mail`, collapsed to a left `Sheet` below 1280px |
| Thread list | `src/components/mail/thread-list.tsx` — search, timestamps, stars, unread dots, draft chips |
| Reading pane with threaded messages | `src/components/mail/thread-view.tsx` — dividers, attachments, Reply/Forward prefill |
| Composer (slide-over) | `src/components/mail/composer.tsx` — the shared `Sheet` primitive, real file-attachment chips, validation |
| Send confirmation | Store-driven flash snackbar (`setFlash`), reused by Chat |
| Starred/folder filtering, badge counts | `useSyncExternalStore` mailbox in `src/lib/mail-store.ts`, `localStorage` persistence, fixture reset |

Fixtures in `src/data/mail.ts` use fictional senders and subjects with original prose. Verified by
`scripts/mailtest.mjs` (desktop + mobile) and the dark/mobile/skin screenshot passes.

## Chat implementation

Root redirects to `/chat/assistant-showcase`, with a saved-prompt Library and starter-prompt
Explore section. The model is a fully local, deterministic mock — nothing leaves the device.

| Capability | Implementation |
|---|---|
| Conversation list | `src/components/ai/conversation-rail.tsx` — activity-stamped list, Library/Explore browse section, new-chat action; collapses to a left `Sheet` below 1280px |
| Prompt input with model picker + attachments | `src/components/ai/prompt-input.tsx` — Aster 2 Pro (default) / Basalt 3 Opus / Basalt 3 Sonnet / Cinder 2 Pro via HeroUI `Dropdown`, file attachments as name/size chips, Enter to send |
| Reasoning steps | `ReasoningBlock` — “Thought for Ns” disclosure with numbered Search → Plan steps |
| Tool-call groups with I/O blocks | `ToolsBlock` — grouped calls with mono input/output panes |
| Approval card (Reject/Approve) | `ApprovalBlock` — approve/reject persists per message and flips to a resolved banner |
| Sources and attachments | `SourcesBlock` (domain-listed links), `AttachmentBlock` chips |
| Message actions (copy/like/dislike/regenerate) | `ActionsBlock` — clipboard copy, reaction toggles persisted on the message, regenerate re-streams a canned reply |
| Streaming | Local mock: shimmer skeleton + “Thinking…” for ~1.5s, then a deterministic reply (FNV-1a hash of the prompt → pool pick). The footer states “Mock model — nothing is sent anywhere.” |
| Library of saved prompts | All seven cards seed real threads |
| Explore starter prompts | One click seeds a local conversation with the prompt text and streams the reply |

State lives in `src/lib/chat-store.ts` (the same external-store pattern as mail), persisted to
`localStorage` (`dawnform-chat-v2`) with fixture reset. Verified by `scripts/chattest.mjs` — zero
console errors, alongside `mailtest`, `gridtest`, `cmdtest` and `sheettest`.

## Stack

- React 19.3, TypeScript, Vite 8
- HeroUI v3 (`@heroui/react`, `@heroui/styles`) — Apache-2.0
- Tailwind CSS v4, Tailwind Variants
- TanStack Table v8, TanStack Virtual
- Recharts, Lucide icons

## Verification

| Command | What it checks |
|---|---|
| `npm run verify` | `npm run build` + lint + strict browserless QA |
| `npm run build` | TypeScript build + Vite app bundle + reusable component library/types/CSS |
| `npm run test:consumer` | Clean packed-package install, TypeScript API/declarations, core component server-render smoke, and consumer production Vite build |
| `npm run lint` | oxlint over `src` and `scripts` (0 errors; current warnings are noted in `AUDIT-STATUS.md`) |
| `npm run qa` | jsdom route render, axe-core accessibility, keyboard and interaction checks, contrast audit (21 routes, 38 behavior checks) |
| `npm run test:e2e` | Real-browser keyboard, focus, interaction, and responsive smoke checks; install Playwright Chromium first |
| `node scripts/mailtest.mjs` | Mail flows (Playwright) |
| `node scripts/chattest.mjs` | Chat flows (Playwright) |
| `node scripts/gridtest.mjs` | DataGrid sorting, selection, virtualization (Playwright) |
| `node scripts/cmdtest.mjs` | Command palette (Playwright) |
| `node scripts/sheettest.mjs` | Sheet snap/nesting/dismiss (Playwright) |

The Playwright suites require a local Chromium (`npx playwright install chromium`).

## Publishing the package

`.github/workflows/publish.yml` (Actions → *Publish package* → **Run workflow**) is the only supported way to publish; it is manual-only and refuses to run off `main`.

| Mode | What it does | Needs |
| --- | --- | --- |
| `publish` | Builds on the runner and uploads to npmjs.com with provenance | the repository secret `NPM_TOKEN` (npm granular token, publish rights to `@mikkowuyin-dev` only) |
| `pack` | Builds on the runner and attaches the `.tgz` to the run (kept 7 days) | a token only at the moment someone publishes the file by hand |

Both modes run `npm ci` and the packed-consumer smoke first, and both stop if the version in `package.json` is already published — a version number can never be reused, so a re-publish means bumping the version.

**Why it is not done from a phone.** `npm run build:lib` starts with `tsc`, and TypeScript 7 ships a native compiler that resolves its binary as `@typescript/typescript-${process.platform}-${process.arch}`. That resolves to `@typescript/typescript-android-arm64` on Android, and TypeScript publishes 20 platform packages with no Android build — so the build fails before Vite runs, even though Vite 8's bundler (Rolldown) *does* ship an Android arm64 binding. Build on a runner, then publish there or publish the downloaded tarball.

## Refreshing screenshots

Start the dev server, then run these from `docs/` so the files land in `docs/shots/`:

```bash
cd docs
node ../scripts/shot.mjs          # dashboard, orders, tracker, analytics, settings, help, employees, inbox
node ../scripts/shot2.mjs         # dark dashboard/tracker/mail, mobile views
node ../scripts/shot3.mjs         # four skins, plus glass/brutalism dark
node ../scripts/shot4.mjs         # mobile directory and overflow check
node ../scripts/shot-routes.mjs   # mail and chat routes, glass mail, dark chat
node ../scripts/charttest.mjs && node ../scripts/chartdark.mjs && node ../scripts/chartskins.mjs
node ../scripts/croptest.mjs && node ../scripts/gridtest.mjs && node ../scripts/cmdtest.mjs
node ../scripts/sheettest.mjs && node ../scripts/rangetest.mjs && node ../scripts/nextsteps.mjs
```

Some scripts also assert behaviour and print `ERRORS: none`; use them as a visual smoke test, not a
substitute for `npm run qa`.
