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
| Token checks | **Pass:** strict QA reports 80/80 normative contrast pairs passing across four skins × light/dark. The border/hairline pairs printed as `FAIL` are informational, non-normative checks; the strict summary remains 0 failures. | `scripts/qaaudit.mjs` |
| Production app + package builds | **Pass:** `npm run build` builds both the Vite app and reusable ESM/types/CSS package. Git-based installation invokes `prepare` to create library artifacts. | `package.json`, `vite.lib.config.ts`, `tsconfig.lib.json` |
| Lint | **Pass with existing warnings:** 0 errors; `oxlint` reports 8 warnings. | `npm run lint` |
| Dashboard Invite behavior | **Verified in DOM QA:** it opens a sheet, validates the email, creates a demo link, and discloses no email is sent. The invite is intentionally local/mock, not an email integration. | `scripts/qadom.mjs`; `src/components/app-shell.tsx` |
| Shared component accessibility guidance | **Documented:** contracts and API expectations are in `ACCESSIBILITY.md` and `COMPONENTS.md`. | `docs/ACCESSIBILITY.md`, `docs/COMPONENTS.md` |

## Open verification items

| Item | Status / why it remains open | Next evidence needed |
| --- | --- | --- |
| Real-browser E2E suite | **Pass locally:** Chromium was installed from the npm-distributed `@sparticuz/chromium` package with its AL2023 libraries; `LD_LIBRARY_PATH=/tmp/al2023/lib npm run test:e2e` passed. The standard Playwright CDN download remains blocked here, and the GitHub Actions run has not yet been observed. | CI is configured to install the Playwright-pinned browser. Review its first `Quality gates` run; use `npx playwright install chromium` on networks that can reach the Playwright CDN. |
| Historical B3: dashboard overflow at 360 px | **Still unverified:** the E2E suite checks `/`, `/analytics`, and `/employees` at 390 px, not the historical 360 px reproduction. | Add/execute a 360 px check in browser and confirm the dashboard tab strip stays within the viewport. |
| Historical B6 / C2 / P1 / P3–P5: mobile clipping, chart-card scoping, alignment, rendered control sizes | **Still unverified:** these require rendered geometry; source/DOM assertions do not close them. | Browser run at reported viewports; compare element bounds, clipping, control heights, and chart boundaries. |
| Focus-ring visibility, hit-target size, and 200% reflow | **Still unverified visually:** DOM QA confirms semantics and focus behavior but cannot inspect painted focus rings or zoom layout. | Manual browser check at keyboard-only and 200% zoom, including reduced-motion preference. |
| Theme storage access when browser storage is blocked | **Open risk found in code review:** `ThemeProvider` reads and writes `localStorage` without a `try/catch`; privacy settings can throw and interrupt startup or a theme effect. `settings-store.ts` already guards this case. | Add a storage-safe wrapper and a test with access throwing; fall back to in-memory/default theme. |
| Historical W7 loading/error/retry states | **Deferred, not a confirmed defect:** all data is synchronous local fixture content, so adding pretend loading UI would be misleading. | Revisit when a real asynchronous data boundary is introduced; then specify and test loading, failure, retry, and empty states. |
| Package publication | **Release step pending:** direct GitHub installs now build the library using `prepare`, but the package is not published on npm. | Decide package name/ownership and publish only when intended. |

## Historical reports

- [`PROGRESS-REPORT.md`](./PROGRESS-REPORT.md) — implementation/fix log written before the latest package, E2E, and documentation work.
- [`UX-AUDIT-2026-11-26.md`](./UX-AUDIT-2026-11-26.md) — instrumented baseline before the 26 November fix waves.
- [`QA-RE-AUDIT-2026-11-26.md`](./QA-RE-AUDIT-2026-11-26.md) — browserless re-audit snapshot from its named historical branch.

Those reports remain useful for the original reproductions and fix rationale. Consult this status page
for current verification and remaining uncertainty; when a new finding is confirmed, add its current
file/route, reproduction, and automated assertion here and link to the test that guards it.
