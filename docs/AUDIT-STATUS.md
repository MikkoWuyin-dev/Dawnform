# Current audit status

**Status date:** 27 November 2026
**Codebase:** current working tree on `arena/202f5389-dawnform` (reviewed against the repository's
current scripts and docs, not the older audit branches named in the historical reports).

> This is the current issue/status index. The dated UX and QA reports below are historical snapshots:
> their measurements and branch references describe the code as it existed on 26 November, not this
> working tree. Do not treat their old finding lists or scores as today's open backlog.

## Verified in the current working tree

| Area | Current result | Evidence |
| --- | --- | --- |
| Route-level DOM/accessibility checks | **Pass:** 21 routes, axe reports 21/21 clean, and 38 behavior assertions pass. | `npm run qa`; `scripts/qadom.mjs` |
| Official Playwright setup in CI | **Pass on merged commit `527724f`:** GitHub Actions completed both `npx playwright install --with-deps chromium` and the browser suite. The follow-up changes in this working tree have passed locally but are not yet part of that CI run. | [Quality gates run](https://github.com/MikkoWuyin-dev/Dawnform/actions/runs/46044945593); `.github/workflows/quality.yml` |
| Token checks | **Pass:** strict QA reports 80/80 normative contrast pairs passing across four skins × light/dark. The border/hairline pairs printed as `FAIL` are informational, non-normative checks; the strict summary remains 0 failures. | `scripts/qaaudit.mjs` |
| Production app + package builds | **Pass:** `npm run build` builds both the Vite app and reusable ESM/types/CSS package. Git-based installation invokes `prepare` to create library artifacts. | `package.json`, `vite.lib.config.ts`, `tsconfig.lib.json` |
| Lint | **Pass with existing warnings:** 0 errors; `oxlint` reports 8 warnings. | `npm run lint` |
| Dashboard Invite behavior | **Verified in DOM QA:** it opens a sheet, validates the email, creates a demo link, and discloses no email is sent. The invite is intentionally local/mock, not an email integration. | `scripts/qadom.mjs`; `src/components/app-shell.tsx` |
| Responsive overflow smoke checks | **Pass:** `/`, `/analytics`, and `/employees` have no page-level horizontal overflow at 360, 390, 720 (200%-zoom-equivalent CSS width from 1440), and 1440 px. Dashboard tab buttons are also bounded by the viewport. | `npm run test:e2e`; `scripts/e2e.mjs` |
| Keyboard focus indicator smoke check | **Pass:** Chromium reports a non-empty outline or shadow for the first keyboard-focused stop. This does not replace a cross-skin visual review. | `npm run test:e2e`; `scripts/e2e.mjs` |
| Restricted-storage theme behavior | **Pass:** theme initializes with defaults and toggles in-session when localStorage methods throw; persistence failure is safely ignored. | `npm run test:e2e`; `src/lib/theme.tsx` |
| Shared component accessibility guidance | **Documented:** contracts and API expectations are in `ACCESSIBILITY.md` and `COMPONENTS.md`. | `docs/ACCESSIBILITY.md`, `docs/COMPONENTS.md` |

## Open verification items

| Item | Status / why it remains open | Next evidence needed |
| --- | --- | --- |
| Historical B3: dashboard overflow at 360 px | **Closed for the reported route-level reproduction:** the E2E suite now checks `/`, `/analytics`, and `/employees` at 360 px; dashboard tab buttons are explicitly checked against the viewport. | `npm run test:e2e`; `scripts/e2e.mjs` |
| Historical B6 / C2 / P1 / P3–P5: mobile clipping, chart-card scoping, alignment, rendered control sizes | **Partially verified:** at 360 × 640, `/employees` places a 978 px virtualized grid in a 326 px `overflow-auto` viewport; `/orders` places a 720 px table in a 318 px horizontal scroller. Both require horizontal scrolling to reach columns outside the initial viewport; no clear scroll cue was apparent in the screenshots. Inbox Compose and mobile-drawer Log out are visible at this size. Other historical chart/card alignment and control-size findings remain unmeasured. | Consider a visible horizontal-scroll affordance or mobile-specific table presentation, then verify at 360/390 px. Continue targeted review for historical chart/card alignment and control heights. |
| Focus-ring visibility, hit-target size, and 200% reflow | **Partially verified:** computed focus outline/shadow exists; a 720 px CSS viewport stands in for 200% zoom from 1440 px. Neither proves painted contrast/visibility nor actual browser zoom and reflow behavior. Hit-target sizing is not comprehensively measured. | Manual keyboard/zoom review, plus targeted hit-area assertions for the historical controls. |
| Theme storage access when browser storage is blocked | **Closed for storage-method failures:** theme loads defaults and toggles in-session when localStorage get/set/remove operations throw. Writes fail softly; state remains usable. | `npm run test:e2e`; `src/lib/theme.tsx` |
| Historical W7 loading/error/retry states | **Deferred, not a confirmed defect:** all data is synchronous local fixture content, so adding pretend loading UI would be misleading. | Revisit when a real asynchronous data boundary is introduced; then specify and test loading, failure, retry, and empty states. |
| Package publication | **Release step pending:** direct GitHub installs now build the library using `prepare`, but the package is not published on npm. | Decide package name/ownership and publish only when intended. |

## Historical reports

- [`PROGRESS-REPORT.md`](./PROGRESS-REPORT.md) — implementation/fix log written before the latest package, E2E, and documentation work.
- [`UX-AUDIT-2026-11-26.md`](./UX-AUDIT-2026-11-26.md) — instrumented baseline before the 26 November fix waves.
- [`QA-RE-AUDIT-2026-11-26.md`](./QA-RE-AUDIT-2026-11-26.md) — browserless re-audit snapshot from its named historical branch.

Those reports remain useful for the original reproductions and fix rationale. Consult this status page
for current verification and remaining uncertainty; when a new finding is confirmed, add its current
file/route, reproduction, and automated assertion here and link to the test that guards it.
