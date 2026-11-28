# Current audit status

**Status date:** 27 November 2026
**Codebase:** current working tree on `arena/1ea51a76-dawnform`, based on merged PR #4 commit `70d35b9`.

> This is the current issue/status index. The dated UX and QA reports below are historical snapshots:
> their measurements and branch references describe the code as it existed on 26 November, not this
> working tree. Do not treat their old finding lists or scores as today's open backlog.

## Verified in the current working tree

| Area | Current result | Evidence |
| --- | --- | --- |
| Route-level DOM/accessibility checks | **Pass:** 21 routes, axe reports 21/21 clean, and 38 behavior assertions pass. | `npm run qa`; `scripts/qadom.mjs` |
| Playwright browser suite | **Baseline pass:** hosted CI passed on merged PR #4 (`70d35b9`); the suite had passed locally earlier using a temporary Chromium workaround. New cross-skin focus-presence and key mobile target-size assertions were added to E2E but remain unverified in this turn: Chromium could not launch because the sandbox lacks `libnspr4.so`. Hosted CI for this branch remains unrun. | [Quality gates run](https://github.com/MikkoWuyin-dev/Dawnform/actions/runs/46044945593); `.github/workflows/quality.yml`; `npm run test:e2e` |
| Token checks | **Pass:** strict QA reports 80/80 normative contrast pairs passing across four skins × light/dark. The border/hairline pairs printed as `FAIL` are informational, non-normative checks; the strict summary remains 0 failures. | `scripts/qaaudit.mjs` |
| Production app + package builds | **Pass:** `npm run build` builds both the Vite app and reusable ESM/types/CSS package. Git-based installation invokes `prepare` to create library artifacts. | `package.json`, `vite.lib.config.ts`, `tsconfig.lib.json` |
| Packed-package consumer smoke | **Pass locally after clean dependency install:** the packed tarball and toolchain are installed into a temporary consumer dependency tree, declarations type-check for DataGrid and new public primitives, core components render to HTML without browser globals, and the consumer production Vite build imports `dawnform` plus `dawnform/styles.css`. Hosted CI for this branch remains unrun. | `npm run test:consumer`; `scripts/consumer-smoke.mjs`; `tests/consumer/` |
| Lint | **Pass with existing warnings:** 0 errors; `oxlint` reports 8 warnings. | `npm run lint` |
| Dashboard Invite behavior | **Verified in DOM QA:** it opens a sheet, validates the email, creates a demo link, and discloses no email is sent. The invite is intentionally local/mock, not an email integration. | `scripts/qadom.mjs`; `src/components/app-shell.tsx` |
| Responsive overflow and mobile table affordances | **Pass on merged PR #4:** `/`, `/analytics`, and `/employees` have no page-level horizontal overflow at 360, 390, 720 (200%-zoom-equivalent CSS width from 1440), and 1440 px; dashboard tabs stay within the viewport. This branch adds browser checks that both mobile table scrollers show their cue, remain keyboard reachable, and actually scroll at 360/390 px. | `npm run test:e2e`; `scripts/e2e.mjs` |
| Keyboard focus indicator smoke check | **Baseline pass:** Chromium reported a computed outline or shadow for the first keyboard-focused stop. E2E now repeats the presence check across four skins × light/dark, but this new assertion has not yet run; computed style still does not establish painted contrast or visibility. | `npm run test:e2e`; `scripts/e2e.mjs` |
| Restricted-storage theme behavior | **Pass:** theme initializes with defaults and toggles in-session when localStorage methods throw; persistence failure is safely ignored. | `npm run test:e2e`; `src/lib/theme.tsx` |
| Shared component accessibility guidance | **Documented:** contracts and API expectations are in `ACCESSIBILITY.md` and `COMPONENTS.md`. | `docs/ACCESSIBILITY.md`, `docs/COMPONENTS.md` |

## Open verification items

| Item | Status / why it remains open | Next evidence needed |
| --- | --- | --- |
| Historical B3: dashboard overflow at 360 px | **Closed for the reported route-level reproduction:** the E2E suite now checks `/`, `/analytics`, and `/employees` at 360 px; dashboard tab buttons are explicitly checked against the viewport. | `npm run test:e2e`; `scripts/e2e.mjs` |
| Historical B6 / C2 / P1 / P3–P5: mobile clipping, chart-card scoping, alignment, rendered control sizes | **Partially verified:** at 360 × 640, `/employees` places a 978 px virtualized grid in a 326 px scroll viewport; `/orders` places a 720 px table in a 318 px horizontal scroller. Both retain horizontal scrolling and now show a mobile-only “Swipe or scroll to see all columns” cue. The scroll regions are keyboard reachable and reference the instruction for assistive technology; automated coverage checks the cue and scroll behavior at 360/390 px. Inbox Compose and mobile-drawer Log out are visible at this size. Other historical chart/card alignment and control-size findings remain unmeasured. | Run `npm run test:e2e`; continue targeted review for historical chart/card alignment and control heights. |
| Focus-ring visibility, hit-target size, and 200% reflow | **Partially verified:** the suite checks 720 px CSS viewport as a 200%-zoom equivalent, and now has unrun assertions for computed focus-indicator presence in all skins and 24×24 px minimum on mobile navigation, Log out, and Compose targets. These do not establish actual browser zoom/reflow or painted focus contrast, and the targeted sizing does not cover every control. | Run the updated browser suite; perform manual browser-zoom and cross-skin visual review; expand hit-area checks if a full audit is needed. |
| Theme storage access when browser storage is blocked | **Closed for storage-method failures:** theme loads defaults and toggles in-session when localStorage get/set/remove operations throw. Writes fail softly; state remains usable. | `npm run test:e2e`; `src/lib/theme.tsx` |
| Historical W7 loading/error/retry states | **Deferred, not a confirmed defect:** all data is synchronous local fixture content, so adding pretend loading UI would be misleading. | Revisit when a real asynchronous data boundary is introduced; then specify and test loading, failure, retry, and empty states. |
| CSS coexistence | **Not fully verified:** the packed consumer resolves Dawnform's global stylesheet, but this does not prove visual coexistence with arbitrary host Tailwind/HeroUI resets or import order. | Add host-style integration fixtures and consider splitting app-only global CSS before 1.0. |
| Browser and SSR support | **Not guaranteed:** React 19 is the peer target and there is no formal browser matrix. The packed-consumer test now server-renders ThemeProvider and several core primitives; this does not cover full hydration, overlays, charts, or DataGrid. | Define and test a browser matrix and broader SSR/hydration contract before advertising support. |
| Package publication/versioning | **Release step pending:** package remains unpublished at `0.1.0`; GitHub installs build via `prepare`; no publish workflow/changelog or ownership/channel decision is recorded. | Decide package owner, npm tag/channel, changelog, and release workflow; publish only when intended. |

## Historical reports

- [`PROGRESS-REPORT.md`](./PROGRESS-REPORT.md) — implementation/fix log written before the latest package, E2E, and documentation work.
- [`UX-AUDIT-2026-11-26.md`](./UX-AUDIT-2026-11-26.md) — instrumented baseline before the 26 November fix waves.
- [`QA-RE-AUDIT-2026-11-26.md`](./QA-RE-AUDIT-2026-11-26.md) — browserless re-audit snapshot from its named historical branch.

Those reports remain useful for the original reproductions and fix rationale. Consult this status page
for current verification and remaining uncertainty; when a new finding is confirmed, add its current
file/route, reproduction, and automated assertion here and link to the test that guards it.
