# Contexto da página

Use `ContextIndicator` perto do nome do companion. A apresentação `inline` cabe em uma segunda linha de texto. `chip` destaca o contexto em uma barra e `icon` conserva a ação em espaços estreitos. O indicador abre um inspetor. Para deixar os dados à vista, coloque `ContextInspector` no painel com `list` ou `detail`. A variante `detail` abre os trechos por padrão. `ContextControls` reúne as ações com texto em `labels` e só ícones em `icons`.

No indicador, configure a abertura da lista com `inspectorVariant`. No indicador e no inspetor, `controlsVariant` escolhe o formato das ações.

O aplicativo fornece `focus` e `items`. Cada item tem um identificador estável, um nome e o conteúdo disponível para a próxima mensagem. Passe ao indicador apenas referências autorizadas. Quem remove um trecho deve poder conferir o resultado na lista e no próximo pedido.

- Em `live`, atualize os dados ao trocar de arquivo, ficha ou seleção.
- Em `pinned`, preserve uma cópia dos dados no instante da fixação. Revise permissões novamente antes de enviá-los.
- Em `paused`, forneça uma lista vazia e omita o contexto da página do pedido. Mensagens anteriores e texto digitado continuam presentes.
- Em `onRemove`, exclua o item do conjunto efetivo e de representações redundantes quando necessário. Se for possível recuperar as referências omitidas, forneça `onRestore`.

Mantenha as escolhas no aplicativo, isoladas por usuário e espaço de trabalho. Invalide dados fixados se o acesso mudar. Os componentes exibem as propriedades recebidas e comunicam ações. Captura, persistência e integração com o modelo ficam a cargo do aplicativo.

O contrato anterior de `ContextInspector`, sem `mode`, continua disponível para confirmar uma seleção manual de referências permitidas.
