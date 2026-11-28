# Contributing to Dawnform

## Setup

```bash
npm ci            # clean, lockfile-exact dependency install
npm run dev       # http://localhost:5173
```

Node `^20.19.0` or `>=22.12.0` (Vite 8's engine requirement).

## Before opening a pull request

```bash
npm run verify       # build app + library, lint, browserless QA
npm run test:consumer # pack library and build a clean consumer fixture
npx playwright install chromium # one-time browser download
npm run test:e2e     # real-browser regressions
```

`npm run verify` must exit 0: build succeeds, lint has 0 errors (warnings are currently reported),
and QA passes with 0 failures across 21 routes, 38 behavior outcomes, and axe checks. Run the consumer
package smoke test and E2E suite too; E2E needs the Playwright-pinned Chromium browser. On Ubuntu CI, install it with
`npx playwright install --with-deps chromium`. GitHub Actions runs these gates on pull requests and
pushes to `main`.
If you add or change a route, add it to `src/qa-entry.tsx` and to the route table in `README.md`.
Shared interactive components must follow [`docs/ACCESSIBILITY.md`](docs/ACCESSIBILITY.md), including
keyboard parity, accessible naming, semantic state, and focus-management regressions.
If you change fixture content, update the assertions in `scripts/*.mjs` that encode it rather than
leaving stale strings behind.

## Style

- TypeScript, function components, no `any` unless there is a comment explaining why.
- Colours come from the token cascade (`var(--accent)`, `var(--chart-*)`), never literal hex
  values in components — the QA gate rejects colours painted outside the cascade.
- Every interactive control must do something; no visual-only affordances without a label saying
  so.
- Empty states name the cause and offer a way back.
- Prefer the shared primitives (`Sheet`, `EmptyState`, `ChartTooltip`, `csv.ts`) over new bespoke
  versions.

## Provenance attestation

This project deliberately contains no HeroUI Pro source or assets. The demo is built on the
open-source Apache-2.0 packages and original fixtures. By submitting a contribution, you certify
that:

1. You created the contribution, or have the right to submit it under Dawnform's MIT licence.
2. It contains **no** code, snippets, theme files, Figma exports, images or other assets from the
   commercial HeroUI Pro templates or any other paid product.
3. It was not produced by decompiling, extracting or otherwise circumventing a paid bundle,
   licence check or download gate.
4. It contains no licence key, personal token, CI token, cookie or other credential.
5. Any company, person or domain in fixture content is fictional, and any real product name is
   used only for factual, nominative reference — not as a fake customer or integration.

If you cannot make these statements for a change, do not submit it. Maintainers may ask for the
source of a contribution and may revert anything that cannot be traced to an original
implementation. See [`PROVENANCE.md`](PROVENANCE.md) and
[`THIRD-PARTY-NOTICES.md`](THIRD-PARTY-NOTICES.md).

## Pull requests

Keep each PR focused. Include:

- what changed and why;
- the command output for `npm run qa` (or the relevant subset);
- screenshots for visual changes, added under `docs/shots/` if they are worth keeping;
- a note on any fixture or route additions.

For anything touching licensing, branding or third-party content, open an issue first so the
provenance review happens before the code review.
