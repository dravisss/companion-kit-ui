# LiveKit · voz opcional

Esta receita usa `livekit-client@2.26.3` (Apache-2.0) e o contrato `VoiceAdapter` de [Companion Core](../../packages/core/src/types.ts). O import da receita é opcional. Para manter o SDK fora do carregamento inicial, importe o módulo dinamicamente apenas na experiência de voz.

## Ensaio sem dispositivos ou rede de mídia

Com as dependências da raiz instaladas, rode na raiz do checkout.

```sh
npm --prefix recipes/livekit ci --ignore-scripts --no-audit --no-fund
npm --prefix recipes/livekit run check
npm --prefix recipes/livekit test
```

A suíte usa os tipos e eventos do SDK, uma sala simulada, permissões falsas e áudio simulado. Ela verifica consentimento, isolamento de sessão, escopo da assinatura remota, segmentos de texto, confirmação de mute, reconexão, revogação, descarte e cancelamento enquanto a permissão está pendente. Não houve acesso ao microfone, reprodução de áudio real, autenticação ou conexão WebRTC. O teste real de G4 continua pendente.

## Conectar no aplicativo

Obtenha do host as quatro funções abaixo. A de interrupção é opcional. Mantenha uma instância do adaptador por experiência de voz ativa. A UI compartilha a instância ao mudar de superfície.

```ts
import type { LiveKitVoiceOptions } from "./adapter"

export async function prepareVoice(host: LiveKitVoiceOptions) {
  const { createLiveKitVoice } = await import("./adapter")
  return createLiveKitVoice({
    support: scope => host.support(scope),
    consent: (scope, signal) => host.consent(scope, signal),
    grant: (scope, signal) => host.grant(scope, signal),
    interrupt: host.interrupt?.bind(host)
  })
}
```

1. Consulte `await voice.capabilities(scope)`. O host deve responder `unknown` ou `unsupported` se a permissão, a configuração ou o contexto não permitirem a sessão. Somente `voice` aparece aqui. O suporte a tela, memória, tarefas e execução em segundo plano vem de outros contratos.
2. Após um gesto explícito, chame `await voice.connect(scope, abort.signal)`. A função `consent` do host confirma o uso de microfone para aquele escopo. Somente após `true` o adaptador solicita a credencial por `grant`.
3. O servidor autenticado do host valida conta, tenant, workspace e sessão. Deve fornecer sala isolada, token de participante de curta duração restrito àquela sala e identidade do agente autorizado. Retorne `{ serverUrl, token, agentIdentity }` por HTTPS ao cliente. O endereço da sala usa `wss://` sem credenciais, query ou fragmento. Não inclua chave de API, segredo de assinatura ou token permanente no cliente. Desative o registro de credenciais. Respeite o `AbortSignal` nos callbacks.
4. Use `const unsubscribe = voice.subscribe(render)` e mostre os estados reais da conexão. `await voice.setMuted(true)` silencia o microfone. O estado `muted` tem precedência sobre fala remota durante a conexão. Não equivale a encerrar a captura. A ação `interrupt()` só está disponível quando o host fornece uma rota autorizada para interromper a fala. Não cancela trabalho do agente e não antecipa a confirmação por evento.
5. Para encerrar, trocar sessão, sair da conta ou responder à revogação de permissão, chame `await voice.disconnect()` e remova a inscrição com `unsubscribe()`. O sinal de cancelamento também encerra a sala. Uma solicitação de microfone já aberta pelo navegador pode terminar depois do encerramento. A receita bloqueia outra conexão até a resposta e interrompe a publicação atrasada.

A sala pertence ao adaptador. O SDK recebe `autoSubscribe: false` e só assina áudio da identidade configurada, inclusive publicações anteriores à entrada. O [guia de assinatura seletiva](https://docs.livekit.io/transport/media/subscribe/) explica o modelo de assinatura. O isolamento da sala pelo servidor também protege a publicação do microfone local.

O campo `transcript` representa apenas o segmento atual em texto simples, limitado aos últimos 8.192 caracteres. A receita usa o tópico [`lk.transcription`](https://docs.livekit.io/agents/multimodality/text/) e exige o atributo `lk.transcribed_track_id`. Apenas as identidades do participante local e do agente escolhido são aceitas. Uma conexão de mídia não garante que o agente esteja configurado para emitir texto.

## Prova com serviço autorizado

Em ambiente seguro e com consentimento, valide entrada, permissão negada, fala e escuta, transcrição, mute e retomada. Simule perda e recuperação da conexão. Se o navegador bloquear o áudio, a receita encerra a sessão com erro. Ofereça um novo gesto de conexão. Teste a interrupção somente se a rota do host existir. Troque a sessão e confirme que o navegador liberou o microfone, que não há reprodução da sessão anterior e que a missão continua quando o runtime aceita execução independente. Registre navegador, versões e resultados com dados fictícios. Não armazene tokens ou falas reais na evidência.

Consulte as APIs oficiais de [Room](https://docs.livekit.io/reference/client-sdk-js/classes/Room.html), [RoomEvent](https://docs.livekit.io/reference/client-sdk-js/enums/RoomEvent.html) e [LocalParticipant](https://docs.livekit.io/reference/client-sdk-js/classes/LocalParticipant.html).
