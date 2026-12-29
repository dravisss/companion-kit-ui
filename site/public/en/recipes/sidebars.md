# Navigate conversations and teams

Choose a sidebar layout based on how people find a conversation.

- Use history to return to a recent conversation.
- Group conversations by project when several threads belong to the same effort.
- Show priorities when people need to see which decisions are waiting for them.
- List bots and channels when people work with the same specialists over time.

```tsx
import { BotSidebar } from "@companion-kit/react"
import "@companion-kit/react/styles.css"

export function Team() {
  return <BotSidebar layout="channels" presentation="detail" />
}
```

In the workspace sidebar, pin a bot to keep its avatar available, create a channel for shared work and move entries into sections. Make each drag-and-drop action available from a menu so people can also use a keyboard or touchscreen.

Store the selected ID separately from order and grouping. Verify that filtering, collapsing a section and renaming a bot preserve the conversation and its draft.
