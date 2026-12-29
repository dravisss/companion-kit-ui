import { streamText, type LanguageModel, type ModelMessage } from 'ai'

/** Server-only primitive. Supply history from the authorized thread, never an unchecked request body. */
export function aiResponse(model: LanguageModel, messages: ModelMessage[], abortSignal?: AbortSignal) {
  return streamText({ model, messages, abortSignal }).toUIMessageStreamResponse({
    sendReasoning: false,
    onError: () => 'Falha ao executar a conversa.',
  })
}
