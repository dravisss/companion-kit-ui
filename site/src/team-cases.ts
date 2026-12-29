// A new round pursues a different question about the same source. Keep the
// original decision and earlier versions available in the channel.
const atlas = [
  {
    request:
      "O suporte quer sugerir uma reinstalação. É seguro mandar essa orientação?",
    first: "o teste cobriu reinstalação?",
    second: "o que o suporte pode recomendar?",
    finding:
      "Nenhum dos 20 testes mede o que acontece com os dados locais depois de reinstalar.",
    handover: "com esse limite, como você responderia ao suporte?",
    draft: "Pensei em pedir que saiam da conta e entrem de novo.",
    objection:
      "e quem estiver sem sinal? A entrada sem rede é justamente uma das duas falhas.",
    decision: "Vou tirar essa instrução. Podemos orientar a equipe a aguardar?",
    title: "Orientação ao suporte",
    detail: "Sair da conta pode deixar a equipe de campo sem acesso.",
    action: "Orientar a espera",
    resolve: "Sim. Sem pedir que saiam da conta.",
    result:
      "Retirei a troca de conta e a reinstalação. O aviso agora diz quando vamos atualizar a equipe.",
    summary:
      "O suporte pode encaminhar este texto sem recomendar uma solução que ninguém testou.",
    body: "Aguardem para instalar a versão 2.4. Vamos avisar quando os dois testes de acesso no Android 14 passarem.",
    revision: "Digam também o que evitar.",
    revised:
      "Não reinstalem o app nem saiam da conta em campo. Aguardem a validação da entrada sem rede e da restauração da sessão no Android 14.",
    change: "Incluí os dois cuidados para quem já está em campo.",
    tasks: ["Cobertura", "Orientação"],
    done: "Guardei a resposta para o suporte.",
  },
  {
    request:
      "Preciso atualizar o quadro da versão. O que falta para retirar o bloqueio?",
    first: "temos o resultado por aparelho?",
    second: "como você descreveria o alcance da falha?",
    finding:
      "A execução 248 identifica o Android 14. Não informa o modelo do aparelho.",
    handover: "como você colocaria esse limite no quadro?",
    draft: "Eu marcaria a versão como incompatível com Android 14.",
    objection:
      "isso generaliza demais. Temos dois fluxos com falha em uma execução.",
    decision: "Que tal registrar os dois fluxos e deixar o modelo em aberto?",
    title: "Escopo do bloqueio",
    detail: "O relatório identifica o sistema, mas omite o aparelho.",
    action: "Limitar ao teste",
    resolve: "Registrem só o que a execução 248 mostra.",
    result: "Separei a identificação do aparelho como dado pendente.",
    summary:
      "O quadro já distingue o que falhou do que ainda precisamos descobrir.",
    body: "Versão 2.4 bloqueada. Na execução 248, falharam a entrada sem rede e a restauração da sessão no Android 14. Modelo do aparelho a confirmar.",
    revision: "Incluam o critério de liberação.",
    revised:
      "A versão 2.4 aguarda nova execução no Android 14. Liberar somente quando a entrada sem rede e a restauração da sessão passarem. Registrar o aparelho utilizado.",
    change: "Acrescentei o que precisa passar para liberar.",
    tasks: ["Aparelho", "Alcance"],
    done: "O critério ficou registrado com a versão.",
  },
];
const deriva = [
  {
    request:
      "A foto dos barcos pode acompanhar a abertura? Confiram a imagem e a legenda juntas.",
    first: "que pistas aparecem na foto?",
    second: "que legenda você usaria?",
    finding:
      "Dá para ler uma inscrição no casco. Atrás dele, aparece a placa do cais.",
    handover: "a legenda ainda funciona se cortarmos essas duas pistas?",
    draft:
      "“Quatro famílias saem de barco às 6h40.” Com um corte no casco, acho que funciona.",
    objection:
      "a placa fica no canto oposto. Mesmo com a legenda neutra, o cais continuaria visível.",
    decision:
      "Podemos fechar a legenda e segurar a foto até conferir o novo corte?",
    title: "Foto em revisão",
    detail: "A inscrição e a placa podem identificar o local.",
    action: "Segurar foto",
    resolve: "Aprovem só o texto por enquanto.",
    result: "A foto fica de fora até a conferência dos dois cantos.",
    summary: "Deixei a legenda pronta para revisão, separada da imagem.",
    body: "Quatro famílias partem de barco às 6h40, na maré baixa.",
    revision: "Tirem a hora exata da legenda.",
    revised: "Quatro famílias partem de barco na maré baixa.",
    change: "Mantive a maré para situar a cena.",
    tasks: ["Imagem", "Legenda"],
    done: "Legenda guardada. A foto continua pendente.",
  },
  {
    request:
      "O texto diz que as quatro famílias contaram a mesma história. Essa atribuição se sustenta?",
    first: "quantas entrevistas temos?",
    second: "como separar relato e observação?",
    finding:
      "Duas entrevistas. A equipe viu quatro famílias embarcarem, incluindo as duas entrevistadas.",
    handover: "como deixar essa diferença clara no texto?",
    draft: "Eu escreveria que quatro famílias costumam sair às 6h40.",
    objection: "“costumam” sugere uma rotina. O diário cobre uma única manhã.",
    decision: "Fechamos a passagem como observação daquele dia?",
    title: "Uma manhã registrada",
    detail:
      "O diário permite descrever uma saída. A frequência é desconhecida.",
    action: "Usar o diário",
    resolve: "Sim, com a fonte explícita.",
    result:
      "Troquei o hábito pela cena observada e atribuí a contagem ao diário.",
    summary: "As entrevistas ficam fora da contagem. Confira a passagem.",
    body: "Naquela manhã, a equipe registrou no diário a saída de quatro famílias de barco às 6h40.",
    revision: "Incluam a maré e encurtem a frase.",
    revised:
      "Segundo o diário, quatro famílias embarcaram às 6h40, na maré baixa.",
    change: "A fonte agora abre a frase.",
    tasks: ["Entrevistas", "Atribuição"],
    done: "A passagem aprovada ficou vinculada ao diário.",
  },
];
export function roundCase(launch: boolean, index = 0) {
  return (launch ? atlas : deriva)[index - 1];
}
