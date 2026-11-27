# Dawnform provenance

**Last reviewed:** 27 November 2026

Dawnform is an independent, open-source workspace kit built on the Apache-2.0
`@heroui/react` and `@heroui/styles` packages. It is not affiliated with, endorsed by, or
sponsored by HeroUI or NextUI Inc.

## What is not in this repository

- No `@heroui-pro/react` package, Pro CLI output, licence key, personal token or CI token.
- No decompiled, extracted or reconstructed Pro bundle, source map, Figma file or design asset.
- No gated download endpoint, scraped private payload or paywall bypass.
- No code or asset copied from a paid template.

## How the demo was produced

The component code was written against the public open-source HeroUI v3 API, React, Recharts and
TanStack. Publicly served template previews were studied for information architecture and layout
only. Demo content is original:

- people, companies, email addresses and domains are fictional; domains use the reserved
  `.example` TLD;
- order IDs, task copy, FAQ copy and marketing quotes were rewritten for this repo;
- real product names are not used as fake customers, employers or integrations.

This is **not a certified clean-room process**: the same team viewed the public previews while
writing the implementation. The claim here is narrower and factual — no Pro source or assets are
included, and the fixtures are original.

## Brand assets

The Dawnform sun mark is derived from artwork published by [SVG Repo](https://www.svgrepo.com) under
the [SVG Repo License](https://www.svgrepo.com/page/licensing): attribution is appreciated but not
required, remixing is allowed, and the material may be used inside a commercial project but not
resold as-is or redistributed as a competing icon library. The simplified monochrome variant in
`public/dawnform-mark-mono.svg` is an original redraw of the same idea.

## Contribution rules

Every contribution must be original or properly licensed. In particular, do not submit:

- Pro component source, snippets, theme files, Figma exports or template assets;
- anything produced by decompiling or extracting a paid bundle;
- a licence key, CI token, account cookie or other credential;
- code you cannot license under this repository's MIT licence.

By opening a pull request you attest to the statements in
[`CONTRIBUTING.md`](CONTRIBUTING.md#provenance-attestation). Maintainers may ask for the source of
a contribution and may revert anything that cannot be traced to an original implementation.

## Checks

Run these before a release to confirm the provenance claims still hold:

```bash
# no Pro dependency, token or gated reference in source or lockfile
# (documentation mentions are expected; this scopes to shipped inputs)
grep -RIn --exclude-dir=node_modules --exclude-dir=.git \
  -e '@heroui-pro' -e 'HEROUI_AUTH_TOKEN' -e 'heroui-pro install' \
  src scripts package.json package-lock.json

# no credentials committed
git ls-files | grep -Ei '\.env|token|credential' || true

# licence and notices present
ls LICENSE THIRD-PARTY-NOTICES.md
```

`npm run qa` also fails if a colour is painted outside the token cascade, which keeps the
contrast claim valid across all routes and skins.

## Trademarks

HeroUI is a trademark of its owners. The name is used descriptively to identify the open-source
library this demo builds on. All other product names in documentation are the property of their
respective owners; the in-app fixtures use fictional companies instead.

This document records engineering provenance. It is not legal advice and does not certify
freedom to operate in any jurisdiction. Consult counsel before commercial distribution.
