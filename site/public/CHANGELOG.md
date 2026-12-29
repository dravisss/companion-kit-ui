# Companion Kit

## 0.1.0-beta.2 · Exemplos explícitos

Os componentes usam os dados do aplicativo por padrão. Para manter o exemplo, troque `<TaskList />` por `<TaskList demo />`. Em produção, use `<TaskList tasks={tarefas} />` e forneça os callbacks das ações. O mascote abre a conversa compacta diretamente. O teste de isolamento cobre 138 entradas em um aplicativo React externo.

## 0.1.0-beta.1 · Beta pública

O código original, incluindo o dos mascotes, usa a licença 0BSD. As licenças de terceiros permanecem em vigor. A marca fica fora dessa concessão. Os pacotes @companion-kit/core e @companion-kit/react estão disponíveis no npm com a tag beta.

### Compor uma interface

- Pacotes ESM com declarações TypeScript, CSS do React e arquivos de integridade. O registry oferece os arquivos de cada componente ou bloco para incorporação em projetos shadcn.
- Personagens, janela flutuante, HUD, barra lateral e área de trabalho compartilham o estado quando usam o mesmo provedor. O composer distingue ditado, conversa ao vivo e envio de texto.
- O aplicativo pode indicar foco, suspender o contexto, pedir uma decisão e abrir documentos com histórico de versões.

### Coordenar uma equipe

- O Atlas e o Deriva demonstram canais, delegação, leitura de artefatos, revisão e aprovação. Os roteiros simulados começam pelo documento ou por um pedido no canal.
- Os componentes recebem mensagens, tarefas e permissões do aplicativo. O host decide se cada ação pode ser executada.

### Atualizar uma integração

Ao usar os pacotes, instale o núcleo e a interface na mesma versão e importe `@companion-kit/react/styles.css` uma vez. Para o registry, compare `meta.version`, `meta.sha256` e os caminhos compartilhados antes de substituir arquivos. Teste rascunhos, aprovação e retomada após a troca. A prévia não migra dados do protótipo HTML.
