---
name: companion-kit
description: Integrate Companion Kit in React 19 apps, from in-app companions to bot workspaces with an existing runtime.
---

# Integrate Companion Kit

Resolve the paths below against the catalog origin. In a checkout, use `site/public/` after `pnpm prepare-site`. The beta is available through npm, versioned archives and the shadcn registry. The original code uses 0BSD. Preserve third-party notices.

1. Identify who owns the conversation, the first user action and the expected result. Use `AgentComposer` if the app already has a thread. For a movable assistant, start with `FloatingCompanion`. For a team, combine `BotChannels` with the host's navigation and task state.
2. Search [the registry](/companion-kit-ui/r/registry.json) by title or category. Fetch `/companion-kit-ui/r/{name}.json`. Verify `meta.export`, version, props, dependencies and target paths. A block name starts with `bloco-`. Use the export name in code.
3. Follow [the React guide](/companion-kit-ui/en/recipes/react.md). Install both matching packages together and import the CSS once, or review the files before copying an item with shadcn. Preserve local changes. Check the installed declarations for callback arguments.
4. Use the [mock session](/companion-kit-ui/en/recipes/core.md) for a local exercise. For a real runtime, supply a stable `CompanionProvider` with a client-side adapter and a scoped session. Read [adapters](/companion-kit-ui/en/recipes/adapters.md) and [page context](/companion-kit-ui/en/recipes/context.md). Keep permissions and secrets on the server. Only send authorized context or start media capture when the host permits it.
5. Validate with a short draft, a rejected approval, a session switch and a reconnect. Check keyboard use, 320 px width, reduced motion and duplicate commands. Report the version, what worked and which actions still use sample data.

For HUD positioning and voice, see [presence](/companion-kit-ui/en/recipes/presence.md). For multiple bots, see [channels and delegation](/companion-kit-ui/en/recipes/bots.md). In the local catalog, try `#demos/lancamento/coordenar` and `#demos/redacao/coordenar`.
