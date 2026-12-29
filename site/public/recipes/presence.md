# Do personagem à conversa

Importe o CSS uma vez. O contêiner delimita a área em que a pessoa pode arrastar o personagem. A sessão fica montada enquanto a superfície muda.

```tsx
'use client'
import { useState } from 'react'
import { Companion, PresenceDock } from '@companion-kit/react'
import type { Surface } from '@companion-kit/core'
import '@companion-kit/react/styles.css'

export function Pesquisa() {
  const [surface, set] = useState<Surface>('mascot')
  return <section style={{ position: 'relative', minHeight: 460 }}>
    {surface === 'mascot' && <PresenceDock character="bot"
      actions={[{ id: 'chat', icon: '↗', label: 'Abrir conversa',
        onPress: () => set('workspace') }]}
      onOpen={() => set('hud')} />}
    <div hidden={surface === 'mascot'}>
      <Companion character="bot" appearance="minimal"
        surface={surface} onSurfaceChange={set} />
    </div>
  </section>
}
```

A demonstração usa memória local. Para ligar ao aplicativo, mantenha um CompanionProvider acima de Pesquisa e passe a ele adapter, scope, character e theme. O provedor também recebe directory, library e voice quando disponíveis. Ele governa personagem e tema enquanto estiver montado. Conserve a instância de voz ao trocar de vista e encerre a conexão ao terminar a sessão. A simulação não abre o microfone.

No workspace, o título abre o histórico e a criação de conversa. Em telas largas, use Fixar histórico para comparar conversas. O botão de opções reúne missões e arquivos. O microfone dita para o rascunho. Com o campo vazio, o botão de ondas abre o modo ao vivo. Ao escrever, ele vira Enviar. Uma aprovação aparece na conversa e pode ser decidida pelo HUD expandido.

Escolha panel, pill ou orb em hud.variant. A barra do PresenceDock recebe placement com auto, top, bottom, left ou right. Indique em avoid as áreas do aplicativo que o visor deve preservar.

O AgentComposer aceita onDictate(signal) para obter uma transcrição e onLiveMode para abrir a conversa de voz. O aplicativo deve liberar o microfone ao concluir ou receber o sinal de cancelamento. No Companion, forneça onDictate em composer e um adaptador de voz no provedor para o modo ao vivo. O exemplo voiceDemo gera texto fictício, sem enviar a mensagem nem abrir o microfone.

No HUD, o cabeçalho e o campo de escrita ficam fora da rolagem das mensagens. Se fornecer renderComposer, limite a altura do conteúdo adicional e permita que o texto longo role no próprio campo. O ícone de seta no cabeçalho abre a conversa completa quando o aplicativo fornece onOpen.
