# Executar uma missão com o núcleo

O pacote ESM @companion-kit/core separa o estado da sessão da interface. Baixe `companion-kit-core-0.1.0-beta.1.tgz` em `/companion-kit-ui/downloads/` no catálogo ou gere os arquivos com `pnpm package` no repositório. O código original usa a licença 0BSD. O exemplo abaixo roda em Node 22 com relógio manual, sem um provedor. A aprovação automática só serve para este ensaio com dados fictícios.

Na pasta do aplicativo, coloque o arquivo em `vendor/companion-kit` e instale o núcleo. Se já instalou os dois pacotes pelo guia React, pule esta etapa.

```sh
npm install ./vendor/companion-kit/companion-kit-core-0.1.0-beta.1.tgz
```

Salve o exemplo em `mission.mjs` e rode `node mission.mjs`. A execução deve imprimir o título de um artefato.

```js
import assert from 'node:assert/strict'
import { createMockRuntime, createSession } from '@companion-kit/core'

const workspace = { workspaceId: 'oficina' }
const scope = { ...workspace, sessionId: 'pesquisa' }
const runtime = createMockRuntime(workspace, { manual: true })
const session = createSession(runtime.adapter, scope)
const read = () => session.getSnapshot().snapshot
try {
  await session.connect()
  const prompt = { type: 'sendMessage', text: 'Consolide as referências' }
  const first = await session.dispatch(prompt, 'envio-1')
  assert.ok(first.accepted)
  assert.deepEqual(await session.dispatch(prompt, 'envio-1'), first)
  session.disconnect()
  runtime.advance(scope)
  runtime.advance(scope)
  await session.connect()
  const approval = read().approvals.find(a => a.status === 'pending')
  assert.ok(approval)
  assert.equal(read().artifacts.length, 0)
  const answer = await session.dispatch({
    type: 'respondApproval', approvalId: approval.id, decision: 'approve'
  }, 'decisao-1')
  assert.ok(answer.accepted)
  runtime.advance(scope)
  assert.equal(read().runs[0].status, 'completed')
  assert.equal(read().artifacts.length, 2)
  const file = await runtime.library.get(scope, read().artifacts[0].id)
  console.log(file.artifact.title)
} finally {
  session.disconnect()
  runtime.adapter.dispose?.()
}
```

## Ligar ao aplicativo

Crie uma sessão estável por combinação de tenant, workspace e conversa. Em React, use `useSyncExternalStore(session.subscribe, session.getSnapshot)` em uma superfície cliente. Se houver renderização no servidor, forneça um terceiro argumento com snapshot inicial estável e idêntico na hidratação. Conecte na abertura da sessão e desconecte quando seu dono sair. Mantenha a assinatura viva durante trocas entre janela e sidebar.

Use o mesmo commandId ao repetir uma tentativa sem confirmação. Uma nova instrução precisa de outro ID. Exiba sucesso após o evento ou snapshot autoritativo. Desabilite ações quando a capacidade for desconhecida ou indisponível. Só o servidor pode decidir autorização. Quando houver uma lacuna no fluxo, recupere o estado antes de reenviar.

A simulação está em memória. O host decide política de retenção, autorização e persistência. Use o escopo original para ler um artefato. Uma entrada no índice, sozinha, não concede acesso ao arquivo.
