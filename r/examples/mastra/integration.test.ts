import test from 'node:test'
import { Mastra } from '@mastra/core/mastra'
import { Agent } from '@mastra/core/agent'
import { createHostChat } from '../ai-sdk/client'
import { exercise, localModel, scope } from '../shared/offline'
import { fromChat } from '../ai-sdk/adapter'
import { mastraResponse } from './server'
test('Mastra • Agent.stream → handleChatStream v7 → Chat', async () => {
  const research = new Agent({
    id: 'research',
    name: 'Pesquisa',
    instructions: 'Responda apenas sobre as atas.',
    model: localModel,
  })
  const mastra = new Mastra({ agents: { research }, logger: false })
  const chat = createHostChat(scope.sessionId, '/api/research', async (_, init) => {
    const { messages } = JSON.parse(String(init?.body))
    return mastraResponse(mastra, 'research', scope.sessionId, messages, init?.signal ?? undefined)
  })
  await exercise(fromChat(chat, scope, { provider: 'Mastra · AI SDK 7' }))
})
