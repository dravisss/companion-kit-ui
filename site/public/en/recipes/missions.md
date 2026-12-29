# Goals, tasks and recovery

Give the mission a concrete outcome. Assign stable identifiers to tasks and agents. Track dependencies by ID so changing the display order in the tree, board or list never changes which tasks depend on each other.

```tsx
import { MissionMap, type MissionMapProps } from '@companion-kit/react'
import '@companion-kit/react/styles.css'

export function Plan({ tasks, agents, onMove }: MissionMapProps) {
  return <MissionMap
    goal={{ id: 'pilot', runId: 'r1', title: 'Choose a team for the pilot',
      criteria: ['Check capacity for each shift', 'Set the review date'] }}
    tasks={tasks} agents={agents} defaultView="board" onMove={onMove} />
}
```

When a task is blocked, show the reason and an action to resolve it. Preserve completed work across retries. Reopen a task after a reviewer declines it and check that the map, list and progress summary agree.
