# Control a running task

Use `UndoAction` for reversible changes. Preserve the previous value and the scope of the change. When an operation cannot be reversed, request approval before execution.

Show blockers in `DependencyMap`. Keep the task and its dependencies visible when opening details. Use `MessageRevision` to revisit an instruction and `ResponseComparison` to compare alternatives before selecting a version.

## Context window

Pass the actual token counts when available. Use `null` for an unknown value and `0` for a measured count of zero.

```tsx
import { ContextMeter } from '@companion-kit/react'
import '@companion-kit/react/styles.css'

export function Usage({ used, limit }: { used: number | null; limit: number | null }) {
  return <ContextMeter presentation="compact" used={used} limit={limit} />
}
```

Test an empty session, an unknown limit, a full window and a usage value that exceeds the limit.
