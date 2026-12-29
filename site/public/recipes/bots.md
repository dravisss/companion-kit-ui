# Bots persistentes

Use o mesmo identificador em BotDirectory, BotProfile, BotPresence, BotMemory e BotAutonomy. O app guarda instruções, permissões e memórias por agente. Passe bots, botId, onBotChange e onUpdateBot. Cada peça aceita presentation (full, compact ou focus), state (ready, loading, empty ou error) e onRetry.

Em BotConversation e BotChannels, separe os mapas de mensagens e rascunhos por conversa e canal, usando identificadores distintos. O host implementa onSend(id, texto, botId), acrescenta as duas mensagens ao histórico e sinaliza pending por destino. Retornar false preserva o rascunho. Passe somente conteúdo público ao modelo em um canal.

BotHandoff envia texto explicitamente revisado. BotRoutines pede uma execução ao app e BotInbox permite abrir a conversa de origem. O app valida permissões no servidor, implementa persistência e agendamento e decide quais eventos são privados. A biblioteca não agenda processos ou envia mensagens externas.

Veja a integração em site/src/team-demo.tsx. As demos usam dados do navegador e inferência local quando disponível.

## Trabalho contínuo

BotConversationList recebe previews, unread e times indexados por bot. Atualize a leitura só quando a conversa correspondente estiver visível. BotConversation e BotChannels aceitam replyTo, assignedTo, event e artifact nas mensagens. Em modo controlado, trate onReply separadamente para manter a referência citada.

BotAssignment, BotWorkQueue, BotActivityStream, BotBriefing e BotDeliverables compartilham BotWorkItem. Passe items com tarefas e resultados reais. Use onItemsChange para gravar alterações e onOpen para voltar à origem. Separe o identificador da conversa do identificador do responsável.

BotTakeover recebe preview e onReturn. O aplicativo deve realizar a ação humana fora da conversa e validar a devolução de controle. BotResumeStack recebe tasks e onResume. Em uma reatribuição, encaminhe apenas os dados necessários. BotTemplatePicker permite o uso de modelos via onChoose. Os exemplos não criam contas nem dão acesso a sistemas externos.

## Canal controlado pela aplicação

Este exemplo recebe a lista de bots autorizados e uma função de envio do aplicativo. O servidor devolve as mensagens confirmadas, com identificadores únicos e a referência da citação quando houver. Devolva uma lista vazia se o pedido não puder ser aceito. O exemplo mantém o histórico no componente enquanto ele estiver montado.

```tsx
'use client'
import { useState } from 'react'
import { BotChannels, type BotDialogMessage, type PersistentBot } from '@companion-kit/react'
import '@companion-kit/react/styles.css'

type Send = (channelId: string, text: string, botId: string, replyTo?: string) =>
  Promise<BotDialogMessage[]>

export function Canal({ bots, send }: { bots: PersistentBot[], send: Send }) {
  const [history, setHistory] = useState<BotDialogMessage[]>([])
  const [draft, setDraft] = useState('')
  const channel = {
    id: 'editorial', name: 'editorial', description: 'Revisão coletiva',
    memberIds: bots.map(bot => bot.id)
  }
  const post = async (...args: Parameters<Send>) => {
    const receipts = await send(...args)
    if (!receipts.length) return false
    setHistory(previous => [...previous, ...receipts])
    return true
  }
  return <BotChannels
    bots={bots} channels={[channel]} channelId={channel.id}
    messages={{ [channel.id]: history }}
    drafts={{ [channel.id]: draft }}
    onDraftChange={(_, value) => setDraft(value)}
    onSend={post} onReply={post}
  />
}
```

Em um aplicativo com vários canais, indexe histórico e rascunho por canal. Se o servidor transmitir as mesmas mensagens ao vivo, reconcilie por ID antes de exibi-las. Mantenha instruções privadas e memória sensível fora do conjunto entregue ao navegador.

## Delegar uma resposta

Em uma resposta citada, `onDelegateReply(thread, text, to, replyTo, from)` recebe o canal, o texto, o destinatário, a mensagem original e o bot de origem. O retorno é síncrono. Devolva `false` para preservar o rascunho ou `true` quando o aplicativo aceitar o pedido na fila local. Registre o pedido com status pendente e reconcilie com a resposta do servidor. Uma entrada na fila, por si só, ainda não indica entrega ao bot.

O canal deve mostrar quem assumiu o trabalho e permitir retomar a mensagem original. Em conversas privadas, envie apenas a citação e o pedido autorizados. Para mudanças posteriores de responsável ou pausa, trate `onTaskAction` e atualize a tarefa associada à mensagem.

No catálogo, abra `#demos/lancamento/coordenar`. Sem citação, envie `@Relé investigue as falhas` para iniciar o roteiro. Para delegar uma mensagem específica, clique em Responder e mencione outro bot. No Deriva, abra `#demos/redacao/coordenar` e escolha Preparar matéria nas anotações do cais. As ações de início desses roteiros pertencem às demos.
