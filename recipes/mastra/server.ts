import { handleChatStream } from '@mastra/ai-sdk'
import type { Mastra } from '@mastra/core/mastra'
import { createUIMessageStreamResponse, type UIMessage } from 'ai'

/** Only call with the authenticated session, agent and validated history resolved by the host. */
export async function mastraResponse(
  mastra: Mastra,
  agentId: string,
  id: string,
  messages: UIMessage[],
  abortSignal?: AbortSignal,
) {
  const stream = await handleChatStream({
    mastra,
    agentId,
    version: 'v7',
    params: { id, messages, abortSignal },
    sendReasoning: false,
    onError: () => 'Falha ao executar o agente.',
  })
  return createUIMessageStreamResponse({ stream })
}
