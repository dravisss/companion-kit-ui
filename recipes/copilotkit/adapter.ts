import type { AbstractAgent } from '@ag-ui/client'
import type { CopilotKitCore } from '@copilotkit/core'
import type { Message, Scope, Run, ToolCall } from '../../packages/core/src/index'
import { bridge, type ExecutionHooks } from '../shared/bridge'

export function fromCopilotKit(
  core: Pick<CopilotKitCore, 'runAgent'>,
  agent: AbstractAgent,
  scope: Scope,
  host: ExecutionHooks = {},
) {
  const sessionId = scope.sessionId
  const runs = new Map<string, Run>()
  const tools = new Map<string, ToolCall>()
  function invalidateBusy() {
    for (const [id, run] of runs) if (run.status === 'running') runs.set(id, { id, status: 'unknown' })
  }
  return bridge(
    scope,
    {
      id: 'CopilotKit · AG-UI',
      check: () => agent.threadId === sessionId,
      busy: () => agent.isRunning,
      read() {
        const messages: Message[] = []
        for (const m of agent.messages) {
          // No traces, reasoning, hidden instructions or media URLs.
          if (m.role !== 'assistant' && m.role !== 'user') continue
          const text =
            typeof m.content === 'string'
              ? m.content
              : (m.content ?? []).map((part) => (part.type === 'text' ? part.text : '')).join('')
          messages.push({
            id: m.id,
            role: m.role,
            text,
            complete: m.role === 'user' || !agent.isRunning || agent.messages.at(-1)?.id !== m.id,
          })
        }
        return { messages, runs: [...runs.values()], tools: [...tools.values()] }
      },
      subscribe(changed, failed) {
        const sub = agent.subscribe({
          onMessagesChanged: changed,
          onStateChanged: changed,
          onRunFinalized: changed,
          onRunStartedEvent({ event }) {
            runs.set(event.runId, { id: event.runId, status: 'running' })
            changed()
          },
          onRunFinishedEvent({ event, outcome }) {
            runs.set(event.runId, {
              id: event.runId,
              status:
                outcome === 'interrupt'
                  ? 'waiting'
                  : outcome === 'cancelled'
                    ? 'cancelled'
                    : 'completed',
            })
            changed()
          },
          onRunErrorEvent({ input }) {
            runs.set(input.runId, { id: input.runId, status: 'failed', error: 'Falha do agente.' })
            changed()
          },
          onRunFailed({ input }) {
            runs.set(input.runId, { id: input.runId, status: 'failed', error: 'Falha de comunicação.' })
            changed()
            failed()
          },
          onToolCallStartEvent({ input, event }) {
            tools.set(event.toolCallId, {
              id: event.toolCallId,
              runId: input.runId,
              name: event.toolCallName,
              status: 'running',
            })
            changed()
          },
          onToolCallResultEvent({ input, event }) {
            const call = tools.get(event.toolCallId)
            if (call?.runId === input.runId) tools.set(call.id, { ...call, status: 'completed' })
            changed()
          },
        })
        return () => {
          sub.unsubscribe()
          invalidateBusy()
        }
      },
      async send(text, key) {
        agent.addMessage({ id: key, role: 'user', content: text })
        await core.runAgent({ agent, runId: key })
      },
    },
    host,
  )
}
