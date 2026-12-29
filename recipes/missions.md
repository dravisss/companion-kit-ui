# Objetivo, tarefas e retomada

Use GoalCard para um resumo e MissionMap para explorar o trabalho. As três vistas preservam a seleção. Ao integrar dados, passe o mesmo runId no objetivo, nas tarefas e nos agentes. Um parentAgentId representa uma delegação explícita. A ordem de chegada dos eventos não informa quem delegou a tarefa.

```tsx
import { MissionMap, type MissionMapProps } from '@companion-kit/react'
import '@companion-kit/react/styles.css'

export function Plano({ tasks, agents, onMove }: MissionMapProps) {
  return <MissionMap
    goal={{ id: 'piloto', runId: 'r1', title: 'Escolher uma equipe para o piloto',
      criteria: ['Conferir a capacidade por turno', 'Fixar a data de revisão'] }}
    tasks={tasks} agents={agents} defaultView="board" onMove={onMove} />
}
```

Na amostra, o botão Concluir muda o estado local. Com dados externos, o aplicativo fornece onMove e atualiza a lista a partir do resultado do runtime. Omita onMove para consulta.

Use ClarificationCard para pedir uma informação em falta. Uma resposta à pergunta não autoriza uma ação. Use ApprovalCard para aprovações. Em RecoveryCard, só ofereça onRetry se o serviço puder repetir a operação com segurança. Informe o último ponto confirmado em checkpoint. Se a operação já puder ter sido aplicada, consulte o resultado antes de repeti-la.
