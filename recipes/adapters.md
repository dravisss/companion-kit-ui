# Escolher uma integração

Comece pelo [núcleo](/companion-kit-ui/recipes/core.md). Confira as [três integrações locais com resposta fixa](/companion-kit-ui/r/examples/G3.md), o [adaptador compartilhado](/companion-kit-ui/r/examples/shared/bridge.ts) e a [receita opcional de voz](/companion-kit-ui/r/examples/livekit/README.md). Um ensaio com dados gravados não comprova autenticação, reconexão ou execução em um serviço real.

## Vercel AI SDK

Use a instância de Chat que o aplicativo já mantém. Converta as partes de texto e de ferramenta em atualizações com IDs estáveis. Se o host usa useChat, preserve o mesmo dono da conversa. Mapeie uma instrução para um envio. Verifique que montar duas superfícies não repete o comando. Exercite streaming, erro e saída de ferramenta no [contrato de useChat](https://ai-sdk.dev/docs/reference/ai-sdk-ui/use-chat).

## Mastra via AI SDK

Reaproveite a projeção de mensagens do caso anterior. No backend, escolha a [integração oficial de Mastra](https://mastra.ai/integrations/agentic-ui/ai-sdk-ui) compatível com o SDK instalado. Preserve o ID de workflow em uma suspensão e retomada. Compare snapshots antes e depois de um pedido de aprovação. Exiba subagentes apenas quando o evento trouxer a identidade correspondente.

## CopilotKit e AG-UI

Use o agente existente do [cliente headless](https://docs.copilotkit.ai/mastra/custom-look-and-feel/headless-ui). Normalize o início, o fim, a falha e o resultado de ferramenta, conservando runId e threadId. Desconecte após um evento e reproduza-o na volta. Confira a deduplicação. Instale essa receita separadamente quando a versão de AI SDK do runtime diferir da versão do aplicativo.

## Contrato mínimo de verificação

Implemente RuntimeAdapter do core com getSnapshot, subscribe e dispatch. Preserve os IDs da origem e vincule cada autorização ao escopo e à ação corretos. Verifique um envio aceito, um rejeitado, desconexão, retomada, perda de permissão e leitura de artefato em sessão alheia. Não inclua tokens de serviço no cliente. Separe o ciclo de vida de mídia do ciclo da missão. Captura local com medidor de nível não comprova transcrição ou síntese de voz.

## Conectar o composer a um chat existente

O próprio aplicativo pode cuidar do histórico e da resposta. Injete uma função que aceite o pedido e devolva uma confirmação. O exemplo usa apenas texto e deixa os seletores sem opções de demonstração.

```tsx
'use client'
import { useState } from 'react'
import { AgentComposer } from '@companion-kit/react'
import '@companion-kit/react/styles.css'

export function Escrever({ send }: { send: (text: string) => Promise<boolean> }) {
  const [draft, write] = useState('')
  return <AgentComposer
    value={draft} onChange={write}
    agents={[]} models={[]} tools={[]} skills={[]} attachmentOptions={[]}
    onSend={({ text }) => send(text)}
  />
}
```

Teste com uma função que retorne `false` e confirme que o pedido continua no campo. Em seguida, aceite o envio. O composer limpa o texto após a confirmação. Se o app habilitar ferramentas, encaminhe os identificadores autorizados de `ComposerInput` e valide o acesso novamente no serviço.
