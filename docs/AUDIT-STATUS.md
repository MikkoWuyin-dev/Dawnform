# Current audit status

**Status date:** 28 November 2026
**Codebase:** `main` at `535d782` (PR #9 and PR #10 merged).
**Package:** `@mikkowuyin-dev/dawnform@0.2.0` — **published** to GitHub Packages on 28 November 2026.

> This is the current issue/status index. The dated UX and QA reports below are historical snapshots:
> their measurements and branch references describe the code as it existed on 26 November, not this
> working tree. Do not treat their old finding lists or scores as today's open backlog.

## Verified in the current working tree

| Area | Current result | Evidence |
| --- | --- | --- |
| Route-level DOM/accessibility checks | **Pass:** 21 routes, axe reports 21/21 clean, and 38 behavior assertions pass. | `npm run verify`; `scripts/qadom.mjs` |
| Token checks | **Pass:** 80/80 normative contrast pairs across four skins × light/dark (88 measured including the informational border/hairline pairs), 0 failures. | `scripts/qaaudit.mjs` |
| Lint | **Pass with existing warnings:** 0 errors, 8 warnings — unchanged from the pre-packaging baseline. | `npm run lint` |
| Production app + package builds | **Pass:** `npm run verify` builds the demo app and both library entries. Current artifacts: `dist/library/index.js` 33,809 B, `dist/library/charts.js` 16,424 B, `dist/library/styles.css` 14,173 B; demo CSS 522,402 B. No `prepare` script runs on install any more; `prepublishOnly` only rebuilds the library (`build:lib`), and the consumer smoke runs in CI on every push. | `npm run build`; `vite.lib.config.ts`; `tsconfig.lib.json` |
| Playwright browser suite | **Pass locally and hosted:** keyboard, command palette, invite validation, dashboard search, DataGrid sorting/virtualization, mobile table scroll cues, 360/390/720/1440 px layout, focus indicator, denied-storage theme, kanban moves (keyboard + drag), reduced-motion opt-in. | `npm run test:e2e`; [Quality gates run for #8](https://github.com/MikkoWuyin-dev/Dawnform/actions/runs/46141914062) |
| Packed-package consumer smoke | **Pass:** three checks — a main-entry consumer with no Recharts installed type-checks, server-renders and builds; a bare `npm install` of the tarball pulls **59 packages** with no `recharts`, `react-router-dom` or `@tailwindcss/vite`; a charts-entry consumer with Recharts type-checks and builds `@mikkowuyin-dev/dawnform/charts`. Asserts a single React installation, declarations, stylesheet boundaries and `@source` utilities. | `npm run test:consumer`; `scripts/consumer-smoke.mjs`; `tests/consumer/`, `tests/consumer-charts/` |
| Kanban board (`/tracker`) | **Pass:** cards move between columns by pointer drag and by labelled move buttons (keyboard-operable), each move is written to a polite live region and a toast; the composer closes on Escape without leaking the remembered column; column ids no longer leak into the tag filters. | `npm run test:e2e`; `src/pages/tracker.tsx` |
| Skeleton loading | **Pass:** `Skeleton` and `SkeletonText` ship from the package entry (`aria-hidden` shapes; the owning region announces), lazy routes get route-shaped skeletons (`src/components/page-skeleton.tsx`), and the chat's pending reply reuses the primitive. The packed consumer renders both. | `npm run test:consumer`; `src/components/skeleton.tsx` |
| Reduced motion | **Pass:** the shipped stylesheet carries two opt-in classes instead of a page-wide media override — `.dawnform-reduce-motion` (the app decides) and `.dawnform-respect-reduced-motion` (pure CSS, inside a `prefers-reduced-motion` block). The demo uses the first, applying it from the OS preference and keeping it in sync. E2E asserts the class appears with the OS preference and that computed transition durations collapse to `0.01ms`; the QA source check asserts both shipped rules exist. | `npm run test:e2e`; `src/lib/motion.ts`; `src/styles/dawnform.css` |
| Dashboard Invite behavior | **Verified in DOM QA:** opens a sheet, validates the email, creates a demo link, and discloses that no email is sent. | `scripts/qadom.mjs`; `src/components/app-shell.tsx` |
| Responsive overflow and mobile table affordances | **Pass:** `/`, `/analytics` and `/employees` have no page-level horizontal overflow at 360, 390, 720 and 1440 px; both mobile table scrollers show their cue, are keyboard reachable and scroll. | `npm run test:e2e` |
| Keyboard focus indicator | **Pass as a presence check:** a computed outline or shadow is present on the first keyboard stop, repeated across four skins × light/dark. This does not establish painted contrast. | `npm run test:e2e` |
| Restricted-storage theme behavior | **Pass:** theme initializes with defaults and toggles when localStorage methods throw. | `npm run test:e2e`; `src/lib/theme.tsx` |

## Open verification items

| Item | Status / why it remains open | Next evidence needed |
| --- | --- | --- |
| Package publication | **Pass:** `0.2.0` is live on `https://npm.pkg.github.com` under dist-tag `latest`, published by the dispatch-only [Publish package run #46160522084](https://github.com/MikkoWuyin-dev/Dawnform/actions/runs/46160522084) from `main` at `535d782` in `publish` mode, with every guard step and the packed-consumer smoke green. `0.2.0` is now frozen; no changelog, git tag or owner record exists yet. | `.github/workflows/publish.yml`; `npm view @mikkowuyin-dev/dawnform@0.2.0 --registry=https://npm.pkg.github.com` |
| Consumer token scope | **Docs written, choice open:** the install section prescribes an `.npmrc` scope mapping plus `NODE_AUTH_TOKEN` with `read:packages`. Fine-grained vs classic PAT is Michael's call. | Confirm the token type consumers will use; adjust the wording if it changes. |
| E2E flake | **Unexplained, not reproduced:** one hosted run of PR #8 failed inside `npm run test:e2e` after 29 s; the same commit passed on re-run, and four consecutive local runs passed. The failing log was unreadable from the authoring sandbox (log blob host blocked) and the job API exposes only the exit code. | If it recurs: raise the 30 s dev-server readiness wait, or add a single step-level retry. Both are gate-neutral. |
| Curated screenshots in the repo | **Open:** the Task 2 before/after captures exist only as local artifacts and are not committed. | Decide whether `docs/shots/` should hold curated captures. |
| CSS coexistence | **Not fully verified:** the shipped stylesheet now contains only tokens, component classes, the motion class and `@source` — no Tailwind reset, no HeroUI copy, no `html`/`body`/`:root` layout rules — but arbitrary host reset/import orders are untested. | Add host-style integration fixtures before 1.0. |
| Browser and SSR support | **Not guaranteed:** no browser matrix. The packed consumer server-renders ThemeProvider, Field, Notice, WorkspaceLayout, CommandMenu and the skeleton primitives; overlays, charts, DataGrid hydration and full hydration are unverified. | Define and test a browser matrix and a broader SSR/hydration contract. |
| Historical W7 loading/error/retry states | **Partially closed:** lazy routes now have route-shaped skeletons, and the chat's pending reply is a real asynchronous boundary. Fixture data is still synchronous, so no fake loading states were added to it. | Revisit when page data becomes asynchronous; then specify error, retry and empty states per surface. |
| Deep-link/deployment check | **Pass:** Vercel builds the demo from `devDependencies`; `/`, `/analytics` and `/employees` were confirmed rendering on the preview, which closes the devDependencies question. | Vercel preview deployments |

## Historical reports

- [`PROGRESS-REPORT.md`](./PROGRESS-REPORT.md) — implementation/fix log from before the packaging work. File paths inside it were correct for its date; the stylesheet references were updated to today's layout where they would mislead.
- [`UX-AUDIT-2026-11-26.md`](./UX-AUDIT-2026-11-26.md) — instrumented baseline before the 26 November fix waves.
- [`QA-RE-AUDIT-2026-11-26.md`](./QA-RE-AUDIT-2026-11-26.md) — browserless re-audit snapshot from its named historical branch.

Those reports remain useful for the original reproductions and fix rationale. Consult this status page
for current verification and remaining uncertainty; when a new finding is confirmed, add its current
file/route, reproduction, and automated assertion here and link to the test that guards it.
