# Persistent bots

Give each agent a stable ID. Keep its profile, availability and permissions separate from the channels it participates in. Use the workspace sidebar for pinned bots and sections, then use `BotChannels` to display the selected conversation.

## Controlled channel

```tsx
'use client'
import { useState } from 'react'
import { BotChannels, type BotDialogMessage, type PersistentBot } from '@companion-kit/react'
import '@companion-kit/react/styles.css'

type Send = (channelId: string, text: string, botId: string, replyTo?: string) =>
  Promise<BotDialogMessage[]>

export function Channel({ bots, send }: { bots: PersistentBot[], send: Send }) {
  const [history, setHistory] = useState<BotDialogMessage[]>([])
  const [draft, setDraft] = useState('')
  const channel = {
    id: 'editorial', name: 'editorial', description: 'Team review',
    memberIds: bots.map(bot => bot.id)
  }
  const post = async (...args: Parameters<Send>) => {
    const receipts = await send(...args)
    if (!receipts.length) return false
    setHistory(previous => [...previous, ...receipts])
    return true
  }
  return <BotChannels
    bots={bots} channels={[channel]} channelId={channel.id}
    messages={{ [channel.id]: history }}
    drafts={{ [channel.id]: draft }}
    onDraftChange={(_, value) => setDraft(value)}
    onSend={post} onReply={post}
  />
}
```

## Delegate a reply

To delegate work, reply to a message and type `@` to mention another bot. Keep the original message ID, recipient and instruction together. Before sending, check that the recipient can access the quoted material. Show who took the task and how it’s progressing in the original conversation. If the task fails, offer a retry there. Keep private messages out of shared transcripts.

Try the release review in Atlas or the newsroom in Deriva. Open the source inside the conversation, review the proposed change and approve or decline it.
