import assert from 'node:assert/strict'
import { createSession, type RuntimeAdapter, type Scope } from '../../packages/core/src/index'
export const scope: Scope = { tenantId: 'local', workspaceId: 'demo', sessionId: 'ensaio-1' }
export const answer = 'Três atas revisadas.'

/** Deterministic provider at the model boundary, not a replacement for the SDK. */
export const localModel = {
  specificationVersion: 'v3' as const,
  modelId: 'local-test',
  provider: 'local',
  supportedUrls: {},
  async doGenerate(): Promise<never> {
    throw Error('Only streaming is expected.')
  },
  async doStream() {
    const stream = new ReadableStream({
      async start(controller) {
        controller.enqueue({ type: 'stream-start', warnings: [] })
        controller.enqueue({ type: 'text-start', id: 'p1' })
        for (const delta of ['Três atas ', 'revisadas.']) {
          controller.enqueue({ type: 'text-delta', id: 'p1', delta })
          await new Promise((resolve) => setTimeout(resolve, 8))
        }
        controller.enqueue({ type: 'text-end', id: 'p1' })
        controller.enqueue({
          type: 'finish',
          finishReason: { unified: 'stop', raw: 'stop' },
          usage: {
            inputTokens: { total: 1, noCache: 1, cacheRead: 0, cacheWrite: 0 },
            outputTokens: { total: 3, text: 3, reasoning: 0 },
          },
        })
        controller.close()
      },
    })
    return { stream }
  },
}
export async function waitFor(check: () => boolean, ms = 6500) {
  const before = Date.now()
  while (!check()) {
    if (Date.now() - before > ms) throw Error('Tempo limite do ensaio.')
    await new Promise((resolve) => setTimeout(resolve, 8))
  }
}
export async function exercise(adapter: RuntimeAdapter) {
  const a = createSession(adapter, scope),
    b = createSession(adapter, scope)
  const history: string[] = []
  a.subscribe(() => {
    const s = a.getSnapshot()
    if (s.connection === 'error') history.push('ERROR')
    else history.push(s.snapshot.messages.find((m) => m.role === 'assistant')?.text ?? '')
  })
  try {
    await Promise.all([a.connect(), b.connect()])
    assert.equal(a.getSnapshot().connection, 'online')
    await assert.rejects(adapter.getSnapshot({ ...scope, workspaceId: 'outro' }))
    const cmd = { type: 'sendMessage' as const, text: 'Quais fontes?' }
    const key = crypto.randomUUID()
    const [r1, r2] = await Promise.all([a.dispatch(cmd, key), b.dispatch(cmd, key)])
    assert.equal(r1.accepted, true)
    assert.deepEqual(r1, r2)
    assert.equal((await b.dispatch({ ...cmd, text: 'Outra pergunta' }, key)).accepted, false)
    await waitFor(
      () =>
        b.getSnapshot().snapshot.messages.some((m) => m.text === answer && m.complete) ||
        history.includes('ERROR'),
    )
    assert.equal(history.includes('ERROR'), false)
    assert.equal(history.includes('Três atas '), true, 'expected a partial response')
    const state = a.getSnapshot().snapshot
    assert.equal(state.messages.filter((m) => m.role === 'user').length, 1)
    assert.equal(state.messages.filter((m) => m.role === 'assistant').length, 1)
    assert.equal((await a.dispatch({ type: 'cancelRun', runId: 'unknown' })).accepted, false)
    assert.equal(
      (await a.dispatch({ type: 'respondApproval', approvalId: 'missing', decision: 'approve' }))
        .accepted,
      false,
    )
    a.disconnect()
    await a.connect()
    assert.deepEqual(a.getSnapshot().snapshot.messages, b.getSnapshot().snapshot.messages)
    return state
  } finally {
    a.disconnect()
    b.disconnect()
    adapter.dispose?.()
  }
}
