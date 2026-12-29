# Run a mission with the core package

Download and verify the archives using the [installation guide](https://dravisss.github.io/companion-kit-ui/en/recipes/react.md). This example only needs the core package. If you installed both packages already, skip the install command.

```sh
npm install ./vendor/companion-kit/companion-kit-core-0.1.0-beta.1.tgz
```

## Run a session from start to finish

Save the example as `session.mjs` and run `node session.mjs`. The script sends the same command twice, reconnects and approves the pending action. You control the clock with `runtime.advance(scope)`, so you can check that the runtime waits for approval before creating either artifact. The mock runtime uses Brazilian Portuguese for its sample data.

```js
import assert from 'node:assert/strict'
import { createMockRuntime, createSession } from '@companion-kit/core'

const workspace = { workspaceId: 'studio' }
const scope = { ...workspace, sessionId: 'research' }
const runtime = createMockRuntime(workspace, { manual: true })
const session = createSession(runtime.adapter, scope)
const read = () => session.getSnapshot().snapshot
try {
  await session.connect()
  const prompt = { type: 'sendMessage', text: 'Combine the references into a single list.' }
  const first = await session.dispatch(prompt, 'send-1')
  assert.ok(first.accepted)
  assert.deepEqual(await session.dispatch(prompt, 'send-1'), first)
  session.disconnect()
  runtime.advance(scope)
  runtime.advance(scope)
  await session.connect()
  const approval = read().approvals.find(a => a.status === 'pending')
  assert.ok(approval)
  assert.equal(read().artifacts.length, 0)
  const answer = await session.dispatch({
    type: 'respondApproval', approvalId: approval.id, decision: 'approve'
  }, 'decision-1')
  assert.ok(answer.accepted)
  runtime.advance(scope)
  assert.equal(read().runs[0].status, 'completed')
  assert.equal(read().artifacts.length, 2)
  const file = await runtime.library.get(scope, read().artifacts[0].id)
  console.log(file.artifact.title)
} finally {
  session.disconnect()
  runtime.adapter.dispose?.()
}
```

## Connect your application

Provide a `RuntimeAdapter` scoped to the authenticated session. Keep event IDs stable across reconnects. Check pending operations against the latest snapshot before retrying them. Enforce permissions in your application and disconnect when the session ends.
