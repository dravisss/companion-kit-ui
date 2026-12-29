# From a character to a conversation

Use a positioned container to keep the character within the draggable area. Keep the session mounted as you switch between the character, HUD and workspace.

```tsx
'use client'
import { useState } from 'react'
import { Companion, PresenceDock } from '@companion-kit/react'
import type { Surface } from '@companion-kit/core'
import '@companion-kit/react/styles.css'

export function Research() {
  const [surface, set] = useState<Surface>('mascot')
  return <section style={{ position: 'relative', minHeight: 460 }}>
    {surface === 'mascot' && <PresenceDock character="bot"
      actions={[{ id: 'chat', icon: '↗', label: 'Open chat',
        onPress: () => set('workspace') }]}
      onOpen={() => set('hud')} />}
    <div hidden={surface === 'mascot'}>
      <Companion character="bot" appearance="minimal"
        surface={surface} onSurfaceChange={set} />
    </div>
  </section>
}
```

In your app, wrap these views in `CompanionProvider` and supply the adapter, scope, character and theme. Keep the voice adapter stable while switching views. End the connection when the session closes. The simulation does not record audio.

## Try the HUD

Open a conversation, scroll through a long reply and keep typing. The composer stays in place while the history moves. Make sure the character remains reachable at narrow widths.
