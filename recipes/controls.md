# Controle durante a execução

Cada peça abre com dados fictícios na ausência de propriedades. Para ligar ao aplicativo, passe os dados do runtime. Importe o CSS uma vez no ponto de entrada.

## Desfazer e refazer

Em UndoAction, forneça um actionId por mudança e mude esse ID ao substituir a operação. Guarde os valores anteriores das propriedades alteradas e compare a versão atual com a esperada antes de gravar. Marque conflict quando houver uma alteração posterior incompatível. onUndo e onRedo devem devolver false ou rejeitar a promessa se a mudança falhar. O botão só confirma a ação após o retorno. No Estúdio, desfazer restaura paleta e geometria, mantendo o título digitado depois. No Documento, a abertura volta ao texto anterior.

## Pré-requisitos

DependencyMap recebe tasks com id, title, status e uma lista de IDs em dependsOn. Use dependencyState(tasks, id) para consultar ready, blockedBy, issue e unlocks. O host deve validar a transição no serviço, atualizar a lista após confirmação e impedir mudanças incompatíveis por outros caminhos. O quadro de Projetos e o plano de Código usam a mesma regra. A demonstração do plano não executa testes reais.

## Mensagens e alternativas

MessageRevision recebe versions em ordem cronológica. onResend(text, source) deve acrescentar uma mensagem e pode recusar o envio com false. No HUD e na conversa, o histórico conserva o original. A revisão não sobrescreve o rascunho da próxima instrução. ResponseComparison aceita responses com id, label e text. Use value e onChoose para controlar a escolha. O Documento separa escolha e aplicação. Conhecimento usa a pergunta escolhida na próxima instrução.

## Janela de contexto

```tsx
import { ContextMeter } from '@companion-kit/react'
import '@companion-kit/react/styles.css'

export function Uso({ used, limit }: { used: number | null; limit: number | null }) {
  return <ContextMeter presentation="compact" used={used} limit={limit} />
}
```

Passe null para métricas desconhecidas. parts é uma decomposição opcional por categoria. Use estimated para aproximações. As experiências calculam uma estimativa do texto da conversa e do rascunho, dividindo o tamanho UTF-8 de cada mensagem por três e arredondando para cima. A janela de 4.096 tokens é ilustrativa. A contagem não inclui arquivos, ferramentas ou instruções invisíveis. Para limites reais, use a medição do provedor.
