# Sidebars

Escolha a organização em layout e a densidade em presentation. As duas decisões são independentes. No catálogo, use “Comparar as 3” para abrir as alternativas interativas. Clique no título de uma delas para usá-la sozinha. Nos exemplos de aplicativo, abra Variações e use os três botões logo acima da barra.

| Componente | Primeira opção | Segunda opção | Terceira opção |
| --- | --- | --- | --- |
| BotSidebar | team escolhe um bot pelo retrato | channels abre o diretório de canais | inbox intercala conversas de toda a equipe |
| HistorySidebar | periods agrupa por período | timeline alinha horários e autores | favorites destaca as conversas fixadas |
| ProjectSidebar | folders abre pastas | portfolio compara progresso | matrix cruza projeto e estado |
| PrioritySidebar | stages separa estados | queue promove itens para o início | focus percorre uma conversa por vez |

```tsx
import { BotSidebar } from "@companion-kit/react"
import "@companion-kit/react/styles.css"

export function Equipe() {
  return <BotSidebar layout="channels" presentation="detail" />
}
```

Passe a mesma lista de SidebarItem em items, na ordem de exibição. Com NavigationSidebar, troque view entre history, projects, priorities e bots sem remontar o componente. Use presentation="detail" para incluir prévias ou use "compact" para omiti-las. O aplicativo fornece períodos, horários, estados e a ordem cronológica.

Controle a conversa ativa com value e onSelect. Forneça onCreate para iniciar uma sessão e onPin para salvar as escolhas. A busca opera sobre os itens fornecidos. Use state para simular empty, loading ou error e onRetry para atualizar a fonte.

A promoção de itens na fila é local e também altera a ordem de Foco. No modo de comparação, cada coluna tem seu próprio estado de interação. Em Experiências, as conversas, canais e o progresso usam dados de demonstração.
