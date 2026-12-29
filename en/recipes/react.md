# Companion Kit for React 19

Use React 19, React DOM 19 and a bundler that supports ES modules and CSS. Run this in your project directory.

```sh
npm install @companion-kit/core@0.1.0-beta.2 @companion-kit/react@0.1.0-beta.2
```

Import the stylesheet once. Keep the two packages on the same version when you upgrade.

## Install from archives

If you prefer local files, use Bash, curl and shasum to download and verify the archives instead.

If you host your own catalog, set `CK_ORIGIN` to its base URL, including the scheme and any subdirectory. Omit the trailing slash.

```sh
CK_ORIGIN="${CK_ORIGIN:-https://dravisss.github.io/companion-kit-ui}"
mkdir -p vendor/companion-kit
(
  cd vendor/companion-kit || exit 1
  for item in companion-kit-core-0.1.0-beta.2.tgz companion-kit-react-0.1.0-beta.2.tgz SHA256SUMS
  do
    curl -fsSLO "$CK_ORIGIN/downloads/$item" || exit 1
  done
  shasum -a 256 -c SHA256SUMS
) && npm install ./vendor/companion-kit/companion-kit-core-0.1.0-beta.2.tgz ./vendor/companion-kit/companion-kit-react-0.1.0-beta.2.tgz
```

Commit the archives and your lockfile together so others can reproduce the installation. To build the packages from the [source repository](https://github.com/dravisss/companion-kit-ui), run `pnpm package` there and copy the files from `site/public/downloads` to your app’s `vendor/companion-kit` directory.

## Set the language

Wrap the components you want to translate in `CompanionLocale`. The example below sets the interface to English. The language applies only to descendants of that provider, so you can use different languages in separate parts of your app.

The default language is Brazilian Portuguese. To switch back, pass `language="pt-BR"` and `messages={{}}`. For another language, use the original Portuguese interface strings as keys in your messages object. Leave `examples` off in your app. It is reserved for the catalog’s sample data.

```tsx
'use client'
import { CompanionLocale, MascotPlayground, english } from '@companion-kit/react'
import '@companion-kit/react/styles.css'

export function Playground() {
  return <CompanionLocale language="en" messages={english}>
    <MascotPlayground />
  </CompanionLocale>
}
```

## Keep a draft when the assistant closes

Store the draft in the parent component. Hiding the editor keeps its contents available the next time the user opens it. Place this component inside the English provider from the previous example.

```tsx
'use client'
import { useState } from 'react'
import { MascotLauncher } from '@companion-kit/react'
import '@companion-kit/react/styles.css'

export function Assistant() {
  const [open, setOpen] = useState(false)
  const [draft, setDraft] = useState('')
  return (
    <section aria-label="Assistant">
      <MascotLauncher character="sprout" state="idle"
        open={open} onOpenChange={setOpen} controls="ck-editor" />
      <div hidden={!open} id="ck-editor">
        <label>Instruction
          <textarea value={draft} onChange={e => setDraft(e.target.value)} />
        </label>
      </div>
    </section>
  )
}
```

Inside `CompanionProvider`, use `<Companion initialSurface="mascot" />`. Click the mascot to open a compact chat. Escape closes it and keeps the draft. Choose HUD from the view menu. The toolbar appears only for `mascotActions` or an active audio session. If you control `surface`, handle `popover` in `onSurfaceChange`.

Without a provider, `Companion` is disconnected. Try `<FloatingCompanion demo />` for sample data. For a test session with your own provider, use `simulateVoice` on the provider to opt into simulated audio.

If you only need a character, import it from `@companion-kit/react/characters` and use `@companion-kit/react/characters.css` instead of the full stylesheet.

## Keep examples separate from app data

In the development version, pass your own data and omit `demo`. Use `<TaskList tasks={[]} />` for an empty list and `<TaskList demo />` for a sample. Some components, such as `SpeechBubble`, render nothing until they have content. `WorkspaceSidebarDemo`, `BotDecisionDemo` and `ArtifactDiffDemo` are interactive examples. Import the corresponding components without the `Demo` suffix for your app.

Provide callbacks for the actions your app allows. Change the component’s `key` when switching accounts or organizations to clear local drafts. Your service remains responsible for authorizing each operation.

## Copy source with shadcn

Start in a TypeScript app with shadcn configured. Review shared files before replacing local changes.

```sh
CK_ORIGIN="${CK_ORIGIN:-https://dravisss.github.io/companion-kit-ui}"
pnpm dlx shadcn add "$CK_ORIGIN/r/mascot-playground.json"
```

With the default alias, import MascotPlayground from `@/components/companion-kit/mascot-playground`. The copied code includes its own CSS. For a floating chat window, use `/companion-kit-ui/r/bloco-floating-companion.json`.

## Theme and accessibility

Set the color tokens on the container. Test focus visibility, keyboard navigation, contrast and reduced motion. Include menus rendered through portals in your checks.

```css
.my-assistant {
  --ck-ink: #263d34;
  --ck-panel: #fffefa;
  --ck-line: #cbd6cb;
  --ck-soft: #edf2e6;
  --ck-accent: #375e43;
}
```

Next, [start a session](https://dravisss.github.io/companion-kit-ui/en/recipes/core.md) or [connect your existing chat](https://dravisss.github.io/companion-kit-ui/en/recipes/adapters.md).
