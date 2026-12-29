import test from 'node:test'
import assert from 'node:assert/strict'
import { Agent } from '@mastra/core/agent'
import { CopilotKitCore } from '@copilotkit/core'
import { exercise, localModel, scope } from '../shared/offline'
import { fromCopilotKit } from './adapter'
import { mastraForAGUI } from './server'
test('CopilotKit headless • Mastra local → AG-UI → Companion', async () => {
  const model = new Agent({
    id: 'research',
    name: 'Pesquisa',
    instructions: 'Consulte as atas.',
    model: localModel,
  })
  const agent = mastraForAGUI(model, scope.sessionId, 'authorized-local-user')
  const core = new CopilotKitCore({
    agents__unsafe_dev_only: { research: agent },
    deferInitialConnection: true,
  })
  const initial = agent.subscribers.length
  const state = await exercise(fromCopilotKit(core, agent, scope))
  assert.equal(state.runs.at(-1)?.status, 'completed')
  assert.equal(agent.subscribers.length, initial)
})
