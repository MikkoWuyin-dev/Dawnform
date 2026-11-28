# AGENTS.md — rules for AI coding agents

## What this repository is

Dawnform holds two things that share one `package.json`. First, a demo workspace app —
`src/pages/`, `src/App.tsx`, `src/main.tsx`, `src/data/`, `src/lib/*-store.ts` — deployed to
Vercel at `dawnform.vercel.app`. Second, a reusable component library whose public entry points are
`src/lib/index.ts` (primitives) and `src/lib/charts.ts` (the Recharts-backed chart suite), built by
`npm run build:lib` into `dist/library` and `dist/types`.
One build produces both, but only the library half is installed by outside consumers, so a
mistake reachable from those entries leaves the repository and lands in someone else's app.

## The boundary rule

Code reachable from either public entry (`src/lib/index.ts` or `src/lib/charts.ts`) must never
import from `src/pages/`, `src/data/`, `src/lib/*-store.ts`, `src/App.tsx`, `src/main.tsx`, or
`react-router-dom` — whatever is reachable from those entries is bundled for consumers, so such an
import ships demo screens, fixture data, demo routing, and demo-only dependencies into the
consumer's app. Chart datasets live in `src/components/charts/chart-data.ts` for this reason: the
demo imports them from the library, never the reverse.

Before changing the library, confirm reachability by following imports from both entries; nothing
outside `src/components/` and `src/lib/` should be reachable. Note also that `./charts` is the only
entry allowed to reach `recharts` — the main entry must stay free of it.

## Definition of done

All four commands pass and the PR's "Quality gates" check is green:

```bash
npm ci
npm run verify
npm run test:consumer
npm run test:e2e
```

`npm run test:e2e` needs the pinned browser: `npx playwright install chromium`
(`--with-deps` on Linux CI).

A local pass is not CI. If a command cannot run in your environment, name it and say why;
never record it as passed.

## Lockfile rule

Every `package.json` change ships the matching `package-lock.json` change in the same commit,
produced by `npm install` on Node 22. Prove the pair with `rm -rf node_modules && npm ci`. CI
starts with `npm ci`, which refuses to install when the two disagree, so a half-applied change
turns the whole pipeline red before a single test runs.

## Never weaken a check

Do not weaken, skip, delete, or relax a test, QA assertion, contrast threshold, or lint rule to
make something pass. If a check looks wrong, stop and explain; do not edit the check.

## Branches and pull requests

Never push to `main`. Never merge a pull request. One pull request per task, opened from the
branch you are working on.

## Provenance

No HeroUI Pro source, packages, templates, or assets, ever. `CONTRIBUTING.md` holds the licence
and attribution rules.

## Numbers in docs

Every size, count, or timing written into documentation must be measured in the session that
writes it. Delete a number you cannot verify rather than leaving it stale.

## Scope

Touch only what the task needs. Do not rename, reformat, or "improve" unrelated code. Report
unrelated findings in the pull request under "Noticed, not touched".
