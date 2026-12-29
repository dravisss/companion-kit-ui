import test from 'node:test'
import assert from 'node:assert/strict'
import { Chat } from '@ai-sdk/react'
import { DefaultChatTransport, type UIMessage } from 'ai'
import { createSession } from '../../packages/core/src/index'
import { exercise, localModel, scope, waitFor } from '../shared/offline'
import { fromChat } from './adapter'
import { aiResponse } from './server'
test('AI SDK • transporte real, modelo local e uma instância de Chat', async () => {
  let calls = 0
  const transport = new DefaultChatTransport({
    fetch: async (_, init) => {
      calls++
      const { messages } = JSON.parse(String(init?.body))
      return aiResponse(localModel, [{ role: 'user', content: messages.at(-1).parts[0].text }])
    },
  })
  const chat = new Chat<UIMessage>({ id: scope.sessionId, transport })
  await exercise(fromChat(chat, scope))
  assert.equal(calls, 1)
})
test('falha de transporte não vira conclusão', async () => {
  const chat = new Chat<UIMessage>({
    id: scope.sessionId,
    transport: new DefaultChatTransport({
      fetch: async () => new Response('Unavailable', { status: 503 }),
    }),
  })
  const adapter = fromChat(chat, scope),
    session = createSession(adapter, scope)
  await session.connect()
  await session.dispatch({ type: 'sendMessage', text: 'Oi' })
  await waitFor(() => session.getSnapshot().connection === 'error')
  assert.equal(session.getSnapshot().snapshot.runs.length, 0)
  session.disconnect()
  adapter.dispose?.()
})
test('aprovação ligada à ferramenta, recusa, cancelamento e confirmação posterior', async () => {
  const chat = new Chat<UIMessage>({
    id: scope.sessionId,
    messages: [
      { id: 'internal', role: 'system', parts: [{ type: 'text', text: 'Reservado' }] },
      {
        id: 'm1',
        role: 'assistant',
        parts: [
          {
            type: 'dynamic-tool',
            toolName: 'publicar',
            toolCallId: 'tc1',
            state: 'approval-requested',
            approval: { id: 'p1' },
            input: {},
          },
        ],
      },
    ],
  })
  let status: 'waiting' | 'cancelled' = 'waiting'
  let publish = () => {}
  let approvals = 0,
    cancels = 0
  const adapter = fromChat(chat, scope, {
    runOf: (m) => (m.id === 'm1' ? 'r1' : undefined),
    read: () => ({ runs: [{ id: 'r1', status }] }),
    subscribe: (fn) => {
      publish = fn
      return () => {
        publish = () => {}
      }
    },
    decide: async (c) => {
      approvals++
      return { commandId: c.commandId, accepted: false, code: 'forbidden', message: 'Sem permissão.' }
    },
    cancel: async (c) => {
      cancels++
      return { commandId: c.commandId, accepted: true }
    },
  })
  const s = createSession(adapter, scope)
  await s.connect()
  const data = () => s.getSnapshot().snapshot
  assert.equal(data().messages.length, 1)
  assert.equal(data().approvals[0].toolCallId, 'tc1')
  assert.equal(data().tools[0].name, 'publicar')
  assert.equal(
    (await s.dispatch({ type: 'respondApproval', approvalId: 'errado', decision: 'approve' })).accepted,
    false,
  )
  assert.equal(
    (await s.dispatch({ type: 'respondApproval', approvalId: 'p1', decision: 'approve' })).accepted,
    false,
  )
  assert.equal(approvals, 1)
  assert.equal(data().approvals[0].status, 'pending')
  assert.equal((await s.dispatch({ type: 'cancelRun', runId: 'errado' })).accepted, false)
  assert.equal((await s.dispatch({ type: 'cancelRun', runId: 'r1' })).accepted, true)
  assert.equal(cancels, 1)
  assert.equal(data().runs[0].status, 'waiting')
  status = 'cancelled'
  chat.messages = []
  publish()
  assert.equal(data().runs[0].status, 'cancelled')
  assert.equal(data().approvals.length, 0)
  s.disconnect()
  adapter.dispose?.()
})
