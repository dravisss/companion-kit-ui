# Companion Kit

**React components for assistants that stay with you as you work.** Start with a message composer, put a companion next to a document, or build a shared workspace where specialists review one another’s work.

[Português](#português) · [React guide](site/public/en/recipes/react.md) · [Runtime](site/public/en/recipes/core.md) · [Agent instructions](site/public/SKILL.md) · [Changes](site/public/en/CHANGELOG.md)

![Companion Kit](site/public/companion-kit.jpg)

**[Try the live beta](https://dravisss.github.io/companion-kit-ui/?lang=en)** · [Explore the demos](https://dravisss.github.io/companion-kit-ui/?lang=en#demos) · [Download 0.1.0-beta.2](https://github.com/dravisss/companion-kit-ui/releases/tag/v0.1.0-beta.2)

Switch between English and Brazilian Portuguese in the header, or open `/?lang=en#biblioteca`. The URL takes priority over your saved preference. See the [English integration guide](site/public/en/recipes/react.md) for the locale provider.

## Try it locally

Use Node.js 22.13+ and pnpm 11. From the repository root, run

```sh
pnpm install --frozen-lockfile
pnpm dev
```

Open the URL printed by Vite. Append one of these routes to try a complete workflow.

| Route | What to try |
| --- | --- |
| `#biblioteca` | Preview components, switch states and inspect their TypeScript props. |
| `#demos/ide` | Select a file, change lines and watch the assistant follow your focus. |
| `#demos/lancamento/coordenar` | Open the failed tests, ask the team to investigate, then review the release decision. |
| `#demos/redacao/coordenar` | Ask a specialist to prepare an article and decide what can be shared. |
| `#guia` | Choose versioned packages or source files from the shadcn registry. |

The coordinated demos use scripted interactions and save work in the browser. You can try them without an AI account. Use sample data when exploring.

## Add a companion to React 19

Install [core](https://www.npmjs.com/package/@companion-kit/core) and [React](https://www.npmjs.com/package/@companion-kit/react) together in a React 19 project. Pin both to the same beta.

```sh
npm install @companion-kit/core@0.1.0-beta.2 @companion-kit/react@0.1.0-beta.2
```

For offline installation, follow the [archive instructions](site/public/en/recipes/react.md#install-from-archives).

Render this client component and import the stylesheet once. Write a draft, minimize the companion and reopen it to check continuity.

```tsx
'use client'
import { CompanionLocale, FloatingCompanion, english } from '@companion-kit/react'
import '@companion-kit/react/styles.css'

export default function App() {
  return (
    <CompanionLocale language="en" messages={english} examples>
      <FloatingCompanion character="orb" appearance="midnight" />
    </CompanionLocale>
  )
}
```

The `examples` flag translates the built-in simulation’s sample data. Omit it when you connect your own adapter so the kit preserves user content. Keep the provider mounted between interactions. The host owns authentication, permissions, storage and model calls. The kit renders state and forwards user actions.

```tsx
'use client'
import { CompanionLocale, CompanionProvider, FloatingCompanion, english } from '@companion-kit/react'
import type { RuntimeAdapter, Scope } from '@companion-kit/core'
import '@companion-kit/react/styles.css'

export function Assistant({ adapter, scope }: {
  adapter: RuntimeAdapter
  scope: Scope
}) {
  return (
    <CompanionLocale language="en" messages={english}>
      <CompanionProvider adapter={adapter} scope={scope} theme="midnight" character="orb">
        <FloatingCompanion pageFocus="Release notes" />
      </CompanionProvider>
    </CompanionLocale>
  )
}
```

Create the adapter on the client. Start with the [runnable mock session](site/public/en/recipes/core.md), then implement `getSnapshot`, `subscribe` and `dispatch`. The `pageFocus` label describes the current view. Your app decides which context is authorized to leave the page.

For a host-styled mascot, set `theme="inherit"` on `CompanionProvider` and use `<Companion initialSurface="mascot" hud={{ variant: "pill" }} />`. Define `--ck-panel`, `--ck-ink`, `--ck-line` and the other presentation tokens on a host ancestor. Pass `mascot={{ name, renderArt }}` to the provider for custom SVG artwork, and supply `mascotActions` only if you want a toolbar. Clicking the mascot opens a compact chat (`popover`). Escape minimizes it without losing the draft. The view menu includes the HUD. If you control `surface`, update it in `onSurfaceChange`.

Without a provider, `Companion` is disconnected. Use `<Companion demo />` to try sample conversations and tools. A host adapter alone never opts into gallery examples.

**Using your own data in beta.2.** Gallery data requires an explicit `demo` prop or a dedicated example export such as `WorkspaceSidebarDemo`. Use `<TaskList tasks={tasks} />` in your app and `<TaskList demo />` for a preview. Missing content may render an empty state or nothing. Supply callbacks for actions that change app data. The [isolation check](scripts/check-isolation.sh) installs the local packages outside the workspace and tests all 138 registry entries.

For an independent window, use `containment="viewport"`, or put the default parent-contained window inside a positioned ancestor with measurable dimensions. A controlled `DockedSidebar` without a `host` renders as a standalone panel controlled by the app.

## Português

**Seus dados na beta.2.** Os exemplos exigem `demo` ou uma exportação dedicada, como `WorkspaceSidebarDemo`. Use `<TaskList tasks={tarefas} />` no app e `<TaskList demo />` na prévia. Sem conteúdo, o componente pode mostrar um estado vazio ou não renderizar nada. Forneça callbacks para ações que alteram os dados. Rode `pnpm test:isolation` para conferir as 138 entradas fora da galeria.

[Abrir a biblioteca em português](https://dravisss.github.io/companion-kit-ui/?lang=pt-BR)

Em um projeto com React 19, instale os dois pacotes na mesma versão.

```sh
npm install @companion-kit/core@0.1.0-beta.2 @companion-kit/react@0.1.0-beta.2
```

Use EN e PT no cabeçalho ou compartilhe `/?lang=pt-BR#biblioteca`. A preferência fica neste navegador. O aplicativo pode definir o idioma por área com `CompanionLocale`.

**Interfaces React para assistentes dentro do aplicativo e equipes de bots persistentes.** Rode os comandos de instalação acima e abra o endereço indicado pelo Vite. Em `#demos`, experimente o Atlas ou o Deriva. No canal principal, peça `@Relé investigue as falhas` ou `@Nadir prepare a matéria`, respectivamente. São simulações com dados salvos no navegador.

| Quero… | Por onde começar |
| --- | --- |
| Usar uma peça no meu app | [Pacotes, registry e estilos](site/public/recipes/react.md) |
| Alternar entre personagem, HUD e conversa | [Presença e voz](site/public/recipes/presence.md) |
| Mostrar o que o assistente sabe da página | [Contexto e permissões](site/public/recipes/context.md) |
| Organizar conversas e delegar trabalho | [Sidebars](site/public/recipes/sidebars.md) e [bots persistentes](site/public/recipes/bots.md) |
| Acompanhar uma tarefa e pedir aprovação | [Missões](site/public/recipes/missions.md) e [controles](site/public/recipes/controls.md) |
| Integrar meu agente | [Sessão de exemplo](site/public/recipes/core.md) e [adaptadores](site/public/recipes/adapters.md) |

## Verification

Run `pnpm typecheck`, `pnpm test` and `pnpm build`. With the development site and Chrome available, run `pnpm test:site` and `pnpm test:a11y` to check the catalog.

## License · Licença

The original code, including the mascot code, is licensed under [0BSD](LICENSE). The license does not grant trademark rights. O código original, incluindo o dos mascotes, usa a licença [0BSD](LICENSE). A marca fica fora dessa concessão. [Third-party notices · Créditos de terceiros](site/public/THIRD_PARTY_NOTICES.txt).
