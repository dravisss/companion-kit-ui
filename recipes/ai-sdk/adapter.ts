import type { Chat } from '@ai-sdk/react'
import { getToolName, isToolUIPart, type UIMessage } from 'ai/ui'
import type { Scope, Snapshot } from '../../packages/core/src/index'
import { bridge, type ExecutionHooks } from '../shared/bridge'

type Options = ExecutionHooks & {
  provider?: string
  /** Return a real run ID from trusted metadata. Never infer execution IDs from text. */
  runOf?: (message: UIMessage) => string | undefined
}
export function fromChat(chat: Chat<UIMessage>, scope: Scope, options: Options = {}) {
  const sessionId = scope.sessionId
  return bridge(
    scope,
    {
      id: options.provider ?? 'AI SDK 7',
      check: () => chat.id === sessionId,
      busy: () => chat.status === 'submitted' || chat.status === 'streaming',
      read() {
        const tools: Snapshot['tools'] = [],
          approvals: Snapshot['approvals'] = []
        const messages = chat.messages
          .filter((message) => message.role !== 'system')
          .map((message) => {
            const runId = options.runOf?.(message)
            let text = ''
            for (const part of message.parts) {
              if (part.type === 'text') text += part.text
              if (!isToolUIPart(part) || !runId) continue
              const name = getToolName(part)
              const state = part.state
              tools.push({
                id: part.toolCallId,
                runId,
                name,
                status:
                  state === 'output-available'
                    ? 'completed'
                    : state === 'output-error'
                      ? 'failed'
                      : state === 'output-denied'
                        ? 'cancelled'
                        : state === 'approval-requested' || state === 'approval-responded'
                          ? 'waiting'
                          : 'running',
              })
              if (part.approval && state === 'approval-requested')
                approvals.push({
                  id: part.approval.id,
                  runId,
                  toolCallId: part.toolCallId,
                  title: name,
                  status: 'pending',
                })
            }
            return {
              id: message.id,
              runId,
              role: message.role,
              text,
              complete:
                message.role !== 'assistant' ||
                message.id !== chat.messages.at(-1)?.id ||
                chat.status === 'ready',
            }
          })
        return { messages, tools, approvals }
      },
      subscribe(changed, failed) {
        // Version-bound React Chat observer API. This is the only file using these keys.
        const release = [
          chat['~registerMessagesCallback'](changed),
          chat['~registerStatusCallback'](changed),
          chat['~registerErrorCallback'](() => (chat.error ? failed() : changed())),
        ]
        return () => release.forEach((off) => off())
      },
      async send(text, commandId) {
        await chat.sendMessage({ text }, { body: { commandId } })
        if (chat.error) throw chat.error
      },
    },
    options,
  )
}
