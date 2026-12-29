# Contributing to Companion Kit

Start with an issue that describes a task a person is trying to complete. A short reproduction using fictional data is more useful than a screenshot of a real conversation.

## Local setup

Use Node.js 22.13 or newer and the pnpm version pinned in package.json. Run `pnpm install --frozen-lockfile`, then `pnpm dev`. For scripted demos open `/?ai=mock#demos`. The static build uses simulation and requires no model service.

## A change is ready for review when

- A host app can control the component through typed props. App data, authorization and network calls belong to the host.
- Run `pnpm test:isolation` before release. It packs the current source and installs it outside the workspace. Add a host fixture to `tests/g25-*.mjs` for each new export and update the expected registry count. The report is in `research/g25/isolation.json`. Set `CK_FULL_HOST=1` to also check the typed integration examples against the same archives.
- You tried keyboard navigation, reduced motion, a narrow panel and long content. Include empty, working, failed and recovery states where relevant.
- The public export, registry entry, example and API agree. Edit the recipe sources, then run `pnpm registry` to refresh generated documentation.
- `pnpm typecheck`, `pnpm test`, `pnpm build` and `pnpm test:release` pass. The browser checks use Chrome locally and Playwright Chromium in CI. Run `pnpm test:host` to check archives in an isolated consumer. Add `--next` to the host script for App Router coverage.

Describe what changed and which paths you ran. Keep screenshots free of tokens and personal data. Please only submit code or artwork you can contribute under [0BSD](LICENSE). List third-party attributions separately.
