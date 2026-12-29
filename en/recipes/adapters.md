# Connect an existing application

Start with the framework your app already uses for chat. The examples in the repository run locally and return scripted responses.

- AI SDK translates streamed messages and tool results into session events.
- Mastra can serve the same client through the AI SDK adapter.
- CopilotKit uses AG-UI events and a locally registered agent.
- LiveKit is optional. Load the client on demand and request a short-lived token from your server. Stop tracks when leaving the session.

## A controlled composer

```tsx
'use client'
import { useState } from 'react'
import { AgentComposer } from '@companion-kit/react'
import '@companion-kit/react/styles.css'

export function Write({ send }: { send: (text: string) => Promise<boolean> }) {
  const [draft, write] = useState('')
  return <AgentComposer
    value={draft} onChange={write}
    agents={[]} models={[]} tools={[]} skills={[]} attachmentOptions={[]}
    onSend={({ text }) => send(text)}
  />
}
```

Keep the draft if sending fails. Before enabling actions that change real data, test disconnects, retries, duplicate deliveries, cancellations and changes to the session scope. Run the integration checks from the repository using the [setup guide](../setup.md).
