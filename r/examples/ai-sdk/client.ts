import { Chat } from '@ai-sdk/react'
import { DefaultChatTransport, type UIMessage } from 'ai/ui'

/** Only for hosts without an existing Chat. Keep the returned instance per session. */
export function createHostChat(id: string, api: string, request?: typeof fetch) {
  return new Chat<UIMessage>({ id, transport: new DefaultChatTransport({ api, fetch: request }) })
}
