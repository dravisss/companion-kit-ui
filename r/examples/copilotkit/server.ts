import { MastraAgent } from '@ag-ui/mastra'
import type { Agent } from '@mastra/core/agent'

/** Server only. The user and thread must already be authorized. */
export function mastraForAGUI(agent: Agent, threadId: string, resourceId: string) {
  return new MastraAgent({
    agent,
    threadId,
    resourceId,
    agentId: agent.id,
    runGuidance: false,
    streamServerToolCalls: true,
  })
}
