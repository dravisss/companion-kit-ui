// Each desk owns one finding, a question, a response and a concrete next step.
// Names and channel ids stay stable when the sample grows from 30 to 100.
type Brief = readonly [
  area: keyof typeof cases,
  finding: string,
  question: string,
  answer: string,
  next: string,
  summary: string,
];
export const launchBriefs: Brief[] = [
  [
    "Android",
    "A entrada sem rede falhou no Android 14.",
    "O aparelho já tinha uma sessão salva?",
    "A captura começa na tela de entrada. Não dá para ver o estado anterior.",
    "Vou repetir com o armazenamento limpo e gravar desde a abertura.",
    "A gravação do Android 14 começa tarde demais para sabermos se havia uma sessão salva.",
  ],
  [
    "Sessão",
    "A restauração volta para o login.",
    "O token expirou ou o app perdeu a sessão?",
    "Não vimos a validade do token. O vídeo só mostra o retorno ao login.",
    "Vou pedir um registro da transição, sem dados da conta.",
    "O app voltou ao login. Precisamos do registro de sessão para saber por quê.",
  ],
  [
    "Acessibilidade",
    "O vídeo da falha termina no aviso de conexão.",
    "O leitor de tela anuncia esse aviso?",
    "A gravação está sem áudio. Não dá para confirmar.",
    "Vou testar o aviso com o TalkBack ativo.",
    "Falta uma gravação com áudio para conferir se o aviso foi anunciado.",
  ],
  [
    "Suporte",
    "Tenho um rascunho para quem usa o app em campo.",
    "Dá para recomendar que reinstalem?",
    "Melhor evitar. Ainda não sabemos o que acontece com as sessões locais.",
    "Vou orientar a equipe a aguardar a nova validação.",
    "A reinstalação pode afetar dados locais. Vou deixar essa orientação fora do aviso.",
  ],
  [
    "Qualidade",
    "A execução 248 fechou com 18 de 20 testes aprovados.",
    "Os dois vermelhos são do mesmo fluxo?",
    "Um é de entrada sem rede. O outro é de restauração de sessão.",
    "Vou registrar os casos separadamente antes de repetir.",
    "A execução 248 teve duas falhas distintas, na entrada e na recuperação da sessão.",
  ],
  [
    "Lançamento",
    "A versão 2.4 segue bloqueada.",
    "Temos data para liberar?",
    "Ainda não. A janela depende dos dois testes no Android 14.",
    "Vou tirar a previsão do comunicado.",
    "A data da 2.4 depende de os dois testes passarem no Android 14.",
  ],
  [
    "Autenticação",
    "O segundo teste pede uma nova entrada.",
    "Chegou a aparecer algum erro do servidor?",
    "O material não inclui a resposta da API. Só temos a tela final.",
    "Vou cruzar o horário da tentativa com os eventos de autenticação.",
    "O pedido de login por si só não comprova um erro no servidor.",
  ],
  [
    "Dispositivos",
    "O relatório só identifica a versão do Android.",
    "Sabemos em qual modelo a falha ocorreu?",
    "O modelo não consta na execução 248.",
    "Vou solicitar o modelo e repetir em outro aparelho.",
    "Temos a versão do Android. Falta identificar o modelo do aparelho.",
  ],
  [
    "Desempenho",
    "A gravação para antes da tentativa de reconexão.",
    "Pode ter sido só uma espera longa?",
    "Não temos duração nem marca de tempo para afirmar isso.",
    "Vou medir desde o toque até o retorno da rede.",
    "Sem o tempo de reconexão, ainda não dá para distinguir lentidão de travamento.",
  ],
  [
    "Integração",
    "Os dois casos falharam na mesma execução.",
    "Há alguma dependência comum?",
    "Ambos usam dados de sessão, mas não sabemos se chegaram a ler o cache.",
    "Vou separar a leitura local da chamada de rede no próximo teste.",
    "Os dois testes usam a sessão. Uma causa comum ainda é hipótese.",
  ],
  [
    "Operações",
    "A distribuição da 2.4 está em espera.",
    "A equipe de campo recebeu o aviso?",
    "Só encontrei o rascunho. Ninguém confirmou o envio.",
    "Vou deixar o aviso pronto para a aprovação.",
    "A distribuição parou, mas o aviso à equipe de campo ainda está sem confirmação.",
  ],
  [
    "Documentação",
    "O guia ainda orienta a retomar a sessão automaticamente.",
    "Essa instrução vale para a 2.4?",
    "A restauração falhou no teste. Prefiro deixar a ressalva no rascunho.",
    "Vou revisar o trecho assim que o teste passar.",
    "O guia precisa avisar que a sessão pode não voltar sozinha na 2.4.",
  ],
  [
    "Telemetria",
    "O relatório tem o resultado, mas não traz os eventos do aparelho.",
    "Dá para separar perda de rede e expiração?",
    "Com o que recebemos, não. Precisamos da ordem dos eventos.",
    "Vou listar as marcas de tempo necessárias para o diagnóstico.",
    "Faltam os eventos do aparelho para distinguir perda de rede de expiração.",
  ],
];
export const editorialBriefs: Brief[] = [
  [
    "Campo",
    "Anotei a saída às 6h40, na maré baixa.",
    "Esse horário veio de uma entrevista?",
    "Está no diário de campo. Eu estava lá quando os barcos saíram.",
    "Vou marcar a passagem como observação direta.",
    "O diário confirma a saída às 6h40, na maré baixa. O horário veio da observação em campo.",
  ],
  [
    "Fotografia",
    "A foto de abertura mostra uma inscrição no casco.",
    "Um corte resolve?",
    "Resolve a inscrição. A placa do cais também aparece no canto.",
    "Vou preparar um recorte sem o barco identificado nem a placa.",
    "Há duas pistas na foto. O corte precisa esconder tanto o casco quanto a placa.",
  ],
  [
    "Apuração",
    "Quatro famílias embarcaram. Só duas deram entrevista.",
    "Podemos atribuir a fala ao grupo?",
    "Não. As duas conversaram sob anonimato e não falaram pelas demais.",
    "Vou separar depoimento e observação no texto.",
    "Das quatro famílias observadas, duas aceitaram falar sob condição de anonimato.",
  ],
  [
    "Edição",
    "A abertura ainda cita o cais.",
    "Se tirarmos o local, o leitor perde a cena?",
    "A hora e a maré já situam a saída dos barcos.",
    "Vou cortar o nome do cais e manter a hora.",
    "Podemos manter a hora e a maré e retirar o nome do cais.",
  ],
  [
    "Acervo",
    "Encontrei duas legendas para a mesma imagem.",
    "Qual delas veio do campo?",
    "A primeira acompanha o diário. A outra foi escrita na redação.",
    "Vou guardar a original junto às notas e revisar a cópia.",
    "A legenda que acompanha o diário é a que veio do campo.",
  ],
  [
    "Entrevistas",
    "As duas famílias pediram anonimato.",
    "A autorização inclui o áudio?",
    "As notas confirmam a conversa, não a publicação da gravação.",
    "Vou manter o áudio fora da edição.",
    "A autorização para conversar não cobre a publicação do áudio.",
  ],
  [
    "Marés",
    "O diário descreve maré baixa na saída.",
    "Temos a altura da água?",
    "Não há medição no caderno. É uma descrição de quem observou.",
    "Vou retirar o número que estava na legenda.",
    "A maré estava baixa. O diário não traz uma medida da altura da água.",
  ],
  [
    "Reportagem",
    "O primeiro parágrafo mistura uma fala e uma observação.",
    "Quem contou que eram quatro famílias?",
    "A contagem é do diário, anterior às entrevistas.",
    "Vou abrir com a cena e deixar a fala para o segundo parágrafo.",
    "A contagem das famílias veio da observação direta, sem atribuição a uma fonte.",
  ],
  [
    "Pesquisa",
    "A pauta menciona uma rota habitual.",
    "As anotações cobrem mais de um dia?",
    "Só temos o registro desta saída. Não dá para generalizar.",
    "Vou limitar o relato àquela manhã.",
    "Só acompanhamos uma saída. Seria precipitado chamar a rota de habitual.",
  ],
  [
    "Pauta",
    "A pergunta central ainda pressupõe que todos saem no mesmo horário.",
    "O que conseguimos sustentar?",
    "Quatro famílias embarcaram às 6h40 no dia observado.",
    "Vou reformular a pergunta para aquela saída.",
    "Podemos descrever a saída daquele dia sem generalizar o horário.",
  ],
  [
    "Dados",
    "A planilha mistura famílias observadas e entrevistadas.",
    "São seis famílias ao todo?",
    "São quatro. As duas entrevistadas já estão na contagem do diário.",
    "Vou corrigir a soma e separar as duas colunas.",
    "As duas entrevistas fazem parte do grupo de quatro famílias. Somar as colunas duplica a contagem.",
  ],
  [
    "Fechamento",
    "O texto fecha na sexta. A legenda ainda indica a origem.",
    "O corte da abertura já foi aplicado à foto?",
    "Ainda não. A legenda está na versão anterior.",
    "Vou devolver a legenda para a revisão de anonimato.",
    "A abertura foi revista. A legenda ainda pode revelar a origem das famílias.",
  ],
  [
    "Direitos",
    "O pedido de anonimato inclui pistas de localização.",
    "Uma referência à comunidade seria suficiente para identificar alguém?",
    "Com a hora e a foto, pode ser. Vamos evitar essa combinação.",
    "Vou conferir o texto e a imagem juntos antes da aprovação.",
    "O anonimato exige revisar a combinação de horário, lugar e imagem.",
  ],
];

// Cast members are the first five specialists present at both team sizes.
// A quote anchors a correction or a handoff, not every adjacent message.
type Slot = 0 | 1 | 2 | 3 | 4;
type Turn = [who: Slot | "user", text: string, quote?: number, assign?: Slot];
type DeskCase = {
  task: string;
  prompt: string;
  recommendation: string;
  turns: Turn[];
};
const cases = {
  Android: {
    task: "Gravar a entrada desde a abertura",
    prompt: "Como reproduzir a falha sem perder o estado inicial?",
    recommendation:
      "Grave antes de abrir o app. Faça uma tentativa com os dados limpos e outra com uma sessão salva, ambas sem rede.",
    turns: [
      [
        "user",
        "Preciso do trecho logo antes da falha no Android 14. Dá para recuperar?",
        undefined,
        1,
      ],
      [1, "O vídeo já começa na tela de entrada. Tem outra gravação?", 0],
      [0, "Só essa. O relatório também não diz se havia uma sessão salva."],
      [
        2,
        "Então vamos guardar dois vídeos. Um com os dados limpos e outro com a sessão salva.",
      ],
      [1, "Faço os dois sem rede e começo a gravar antes de abrir o app.", 3],
    ],
  },
  Sessão: {
    task: "Isolar a volta ao login",
    prompt: "O que pedir no registro de sessão?",
    recommendation:
      "Peça a hora da restauração, o resultado da leitura local e o instante em que o login reapareceu. Deixe os dados da conta de fora.",
    turns: [
      [3, "Posso escrever que a sessão expirou?"],
      [
        2,
        "Eu escreveria “o app voltou ao login”. Ainda não vimos a validade do token.",
        0,
      ],
      [1, "Consigo repetir com uma sessão recém-criada."],
      [
        2,
        "Vou registrar a leitura local nessa tentativa, sem guardar dados da conta.",
      ],
    ],
  },
  Acessibilidade: {
    task: "Ouvir o aviso com TalkBack",
    prompt: "Como saber se o aviso é acessível?",
    recommendation:
      "Ative o TalkBack, tente entrar sem rede e ouça o que ele anuncia antes de tocar na tela outra vez.",
    turns: [
      [1, "Parei no último quadro. O aviso de conexão aparece."],
      [4, "Tem como ouvir a locução?"],
      [1, "A captura veio muda."],
      [
        0,
        "Então o que temos é o texto visível. A leitura em voz alta fica em aberto.",
        0,
      ],
      [1, "Refaço com TalkBack e áudio. Vou anotar também onde o foco parou."],
    ],
  },
  Suporte: {
    task: "Reescrever a orientação para o campo",
    prompt: "Que orientação cabe no aviso de suporte?",
    recommendation:
      "“Se você usa o Atlas em campo, aguarde a confirmação da equipe antes de instalar a versão 2.4.”",
    turns: [
      [3, "Rascunhei “se a entrada falhar, reinstale o aplicativo”."],
      [
        2,
        "E a sessão que ficou no aparelho? Ainda não sabemos se sobrevive à reinstalação.",
        0,
      ],
      [3, "Retiro essa parte. Vou pedir que aguardem a validação da 2.4."],
    ],
  },
  Qualidade: {
    task: "Repetir os dois casos da execução 248",
    prompt: "Quais casos precisam de uma nova execução?",
    recommendation:
      "Teste primeiro a entrada sem rede e depois a recuperação de uma sessão salva. Registre o resultado de cada um no Android 14.",
    turns: [
      [0, "18 de 20 na execução 248."],
      [0, "Os dois que sobraram aparecem como falha de acesso."],
      [
        1,
        "Separei aqui. Um nem entra sem rede. O outro entra, mas não recupera a sessão.",
        1,
      ],
      [
        3,
        "Para o suporte faz diferença. No segundo caso a pessoa já tinha usado o app.",
      ],
      [2, "Pode manter os dois resultados separados na próxima rodada?", 2, 1],
      [1, "Sim. Vou anexar uma gravação a cada caso."],
    ],
  },
  Lançamento: {
    task: "Retirar a data de liberação",
    prompt: "Quando podemos anunciar a 2.4?",
    recommendation:
      "Aguarde os dois resultados do Android 14 e a decisão de liberação antes de oferecer uma data.",
    turns: [
      ["user", "A janela de hoje ainda vale?"],
      [0, "A 2.4 está bloqueada. Ainda faltam dois testes no Android 14."],
      [4, "A previsão ficou no título do comunicado.", 0],
      [3, "Vou trocar o título por “Atualização 2.4 em validação”."],
    ],
  },
  Autenticação: {
    task: "Correlacionar a tentativa com a API",
    prompt: "Há sinal de erro no servidor?",
    recommendation:
      "O vídeo termina no login. Para verificar o servidor, compare o horário da tentativa com a resposta da API.",
    turns: [
      [2, "Alguém viu o retorno da API na segunda tentativa?"],
      [1, "Só recebi a imagem do login."],
      [
        2,
        "Passem a hora do teste. Vou procurar o evento de autenticação correspondente.",
        1,
      ],
    ],
  },
  Dispositivos: {
    task: "Conferir o modelo usado no teste",
    prompt: "Como testar se a falha depende do aparelho?",
    recommendation:
      "Identifique o modelo da execução 248 e repita o roteiro em outro modelo com a mesma versão do Android.",
    turns: [
      [3, "Estão perguntando quais aparelhos evitar."],
      [
        0,
        "A execução 248 só identifica o Android 14. Não dá para apontar um modelo.",
      ],
      [1, "Tenho outro Android 14 na bancada."],
      [
        0,
        "Boa. Confere primeiro qual aparelho foi usado na execução 248?",
        2,
        1,
      ],
      [1, "Peço o modelo e repito o roteiro no segundo aparelho."],
    ],
  },
  Desempenho: {
    task: "Medir o tempo de reconexão",
    prompt: "O vídeo comprova um travamento?",
    recommendation:
      "A imagem termina cedo demais. Cronometre a tentativa até a rede voltar e registre quando a tela volta a responder.",
    turns: [
      [1, "Achei que tivesse travado, mas o vídeo acaba bem aí."],
      [2, "A rede chegou a voltar?"],
      [1, "O trecho da reconexão ficou de fora.", 1],
      [
        0,
        "Vou cronometrar do toque até a volta da rede e marcar a primeira resposta da tela.",
      ],
    ],
  },
  Integração: {
    task: "Distinguir leitura local de chamada de rede",
    prompt: "As duas falhas podem ter a mesma causa?",
    recommendation:
      "É uma hipótese. Compare quando cada fluxo lê a sessão e quando tenta acessar a rede.",
    turns: [
      [2, "Os dois caminhos passam por dados de sessão."],
      [1, "Então abro um defeito só?"],
      [2, "Espera. Ainda não sabemos se algum deles chegou a ler o cache.", 1],
      [1, "Vou manter os dois casos."],
      [2, "E eu separo a leitura local da chamada de rede no registro."],
    ],
  },
  Operações: {
    task: "Pedir aprovação do aviso de campo",
    prompt: "O aviso já chegou à equipe de campo?",
    recommendation:
      "Há um rascunho. Falta confirmar a aprovação e, depois, o recebimento pela equipe.",
    turns: [
      [
        "user",
        "A distribuição foi suspensa. Quem avisou o campo?",
        undefined,
        3,
      ],
      [
        3,
        "Achei o texto na pasta de rascunhos. Não encontrei confirmação de envio.",
        0,
      ],
      [4, "A data ainda aparece nesse texto?"],
      [3, "Vou conferir e passar o aviso para aprovação antes de enviar."],
    ],
  },
  Documentação: {
    task: "Rever o trecho de retomada automática",
    prompt: "O que muda no guia da 2.4?",
    recommendation:
      "Marque a recuperação automática como pendente de validação e só restaure a orientação depois de um teste bem-sucedido.",
    turns: [
      [4, "“A sessão volta automaticamente.” Posso manter essa frase no guia?"],
      [1, "A restauração falhou no Android 14.", 0],
      [4, "Marco o trecho como pendente e volto a ele depois do teste."],
    ],
  },
  Telemetria: {
    task: "Ordenar os eventos do aparelho",
    prompt: "Quais eventos precisam de horário?",
    recommendation:
      "Marque a perda de rede, a leitura da sessão, a reconexão e a volta ao login. Compare a ordem antes de atribuir uma causa.",
    turns: [
      [
        0,
        "O relatório tem o resultado final. Onde está a sequência de eventos?",
      ],
      [2, "O aparelho não veio com o registro."],
      [1, "Vou repetir o caso. O que vocês querem capturar?", 1],
      [0, "Perda de rede e leitura da sessão, com horário."],
      [2, "Vou acrescentar reconexão e volta ao login à lista de captura."],
    ],
  },
  Campo: {
    task: "Identificar a fonte do horário",
    prompt: "Como atribuir a saída das 6h40?",
    recommendation:
      "Use a observação do diário para descrever a cena. Reserve as aspas para o que foi dito nas entrevistas.",
    turns: [
      [3, "Estou com a cena dos barcos. De quem é a frase “saíram às 6h40”?"],
      [0, "É uma anotação minha, feita na hora. Não veio das entrevistas.", 0],
      [1, "Achei a linha no diário. “6h40, maré baixa, quatro famílias.”"],
      [
        3,
        "Então tiro as aspas. Abro com o que foi visto e deixo os depoimentos para depois.",
      ],
    ],
  },
  Fotografia: {
    task: "Remover as duas pistas da foto",
    prompt: "O que conferir antes de aprovar o corte?",
    recommendation:
      "Amplie a foto no tamanho de publicação. Confira a inscrição no casco e a placa no canto e compare o recorte com a legenda.",
    turns: [
      [2, "Se cortar a ponta do barco, a inscrição sai."],
      [4, "Amplia o canto direito."],
      [2, "Ah, a placa do cais."],
      [4, "Mesmo com o casco fora, ainda dá para localizar a cena.", 0],
      [2, "Vou preparar outro recorte, sem a placa e sem a inscrição."],
    ],
  },
  Apuração: {
    task: "Separar observação de depoimento",
    prompt: "Podemos atribuir a fala às quatro famílias?",
    recommendation:
      "Atribua as falas apenas às duas famílias entrevistadas. A presença das quatro é uma observação de campo.",
    turns: [
      ["user", "Confiram a frase “as quatro famílias contaram”.", undefined, 0],
      [
        0,
        "Só duas deram entrevista. As outras duas aparecem na contagem do diário.",
        0,
      ],
      [3, "Vou separar em duas frases e manter as entrevistadas anônimas."],
    ],
  },
  Edição: {
    task: "Trocar o local pela maré",
    prompt: "Qual abertura preserva a cena e o anonimato?",
    recommendation:
      "“Às 6h40, na maré baixa, quatro famílias saíram de barco.”",
    turns: [
      [3, "Se o cais sair do texto, como a gente situa a cena?"],
      [0, "Pela hora. O diário marca 6h40."],
      [2, "E pela maré baixa.", 0],
      [3, "“Na maré baixa, quatro famílias saíram de barco às 6h40.”"],
      [
        4,
        "Funciona. Vou conferir se o nome do cais também saiu da legenda.",
        3,
      ],
    ],
  },
  Acervo: {
    task: "Guardar a legenda de campo com o diário",
    prompt: "Qual legenda devemos preservar no acervo?",
    recommendation:
      "Guarde a legenda de campo com o diário e faça os cortes de anonimato somente na cópia de publicação.",
    turns: [
      [1, "Tenho duas legendas para a mesma imagem. Uma delas cita a origem."],
      [0, "A primeira veio junto com o diário. A segunda foi escrita aqui."],
      [
        2,
        "Preserva a primeira inteira, por favor. A gente edita só a cópia.",
        1,
        1,
      ],
      [
        1,
        "Vou vincular o original ao diário e deixar a outra na pasta de edição.",
      ],
    ],
  },
  Entrevistas: {
    task: "Retirar a gravação da edição",
    prompt: "Podemos usar a voz das entrevistadas?",
    recommendation:
      "Não há autorização registrada para divulgar as vozes. Mantenha apenas o texto autorizado e preserve o anonimato.",
    turns: [
      [2, "Cabe um trecho de áudio na abertura?"],
      [0, "As famílias pediram anonimato."],
      [0, "E nas notas só consta autorização para conversar."],
      [2, "Vou fechar esta versão sem áudio.", 2],
    ],
  },
  Marés: {
    task: "Retirar a medida sem fonte",
    prompt: "Qual medida da maré temos no caderno?",
    recommendation:
      "O diário diz “maré baixa”. Retire a medida numérica até existir uma fonte para ela.",
    turns: [
      [4, "De onde veio a altura da água na legenda?"],
      [1, "Acabo de conferir o caderno. Só diz “maré baixa”.", 0],
      [3, "Vou manter essa expressão e retirar a medida."],
    ],
  },
  Reportagem: {
    task: "Abrir com a cena observada",
    prompt: "Em que ponto entram as entrevistas?",
    recommendation:
      "Primeiro descreva as quatro famílias saindo de barco. Introduza os depoimentos anônimos no parágrafo seguinte.",
    turns: [
      [
        3,
        "A fala e a contagem estão no mesmo parágrafo. Parece que uma família falou pelas quatro.",
      ],
      [0, "Eu contei os grupos antes de começar as entrevistas."],
      [2, "Dá para abrir pelo diário e só depois ouvir as famílias?", 0, 3],
      [3, "Sim. Vou passar o depoimento para o segundo parágrafo."],
    ],
  },
  Pesquisa: {
    task: "Delimitar o relato à manhã observada",
    prompt: "É seguro chamar a rota de habitual?",
    recommendation:
      "O material cobre uma manhã. Descreva a saída observada e deixe a frequência para uma nova apuração.",
    turns: [
      [1, "Alguém tem anotações de outras saídas?"],
      [0, "Só acompanhamos aquela manhã. Por quê?"],
      [
        1,
        "A pauta chama o trajeto de habitual. Uma saída é pouco para afirmar isso.",
        1,
      ],
      [
        3,
        "Vou recortar o relato para aquele dia. A frequência fica para uma próxima visita.",
      ],
    ],
  },
  Pauta: {
    task: "Reformular a pergunta da pauta",
    prompt: "Como perguntar sem pressupor uma rotina?",
    recommendation:
      "“O que aconteceu na manhã em que as quatro famílias saíram de barco?” Evite inferir um horário diário a partir de uma visita.",
    turns: [
      ["user", "“Por que todos saem às 6h40?” Essa pergunta se sustenta?"],
      [
        0,
        "Vimos quatro famílias naquele horário. Não sabemos se saem juntas todo dia.",
        0,
      ],
      [2, "Eu começaria por “Como foi aquela manhã?”"],
      [
        3,
        "Vou usar essa pergunta na pauta e deixar o horário na descrição da cena.",
      ],
    ],
  },
  Dados: {
    task: "Corrigir a contagem de famílias",
    prompt: "Como mostrar as entrevistas na planilha?",
    recommendation:
      "Use uma linha por família observada e marque quais deram entrevista. O total permanece quatro.",
    turns: [
      [1, "A soma da planilha deu seis. O diário fala em quatro."],
      [0, "Você somou as entrevistas?"],
      [1, "Somei. As duas já estavam na primeira coluna?", 1],
      [0, "Sim. Foram duas das quatro."],
      [
        4,
        "Vou marcar as entrevistas nas linhas que já existem e corrigir o total para quatro.",
      ],
    ],
  },
  Fechamento: {
    task: "Mandar a legenda para a revisão final",
    prompt: "O que ainda impede o fechamento de sexta?",
    recommendation:
      "A legenda ainda contém a origem. Revise a cópia da foto junto com a versão aprovada do texto.",
    turns: [
      [2, "Texto pronto para sexta. Podemos fechar?"],
      [
        4,
        "Segura. A legenda da foto está na versão antiga e ainda entrega a origem.",
        0,
      ],
      [2, "Vou devolver a legenda e aguardar a nova prova."],
    ],
  },
  Direitos: {
    task: "Checar a identificação pelo conjunto",
    prompt: "O que pode identificar alguém sem citar nomes?",
    recommendation:
      "Leia a legenda vendo a foto e o horário ao mesmo tempo. A combinação de pistas pode revelar a comunidade.",
    turns: [
      [4, "O texto já está sem nomes. Ainda vamos mencionar a comunidade?"],
      [0, "O pedido de anonimato cobre as pistas de localização também."],
      [3, "Nesse caso tiro a referência e mantenho só a hora.", 0],
      [
        4,
        "Vou ler a prova ao lado da foto antes de liberar. Juntas elas podem revelar mais.",
      ],
    ],
  },
} satisfies Record<string, DeskCase>;

export function deskCase(brief: Brief): DeskCase {
  return cases[brief[0]];
}

export function deskConversation(brief: Brief, index: number) {
  const [area, finding, question, answer, next, summary] = brief;
  const { prompt, recommendation, task } = deskCase(brief);
  const fact = ["O que chegou de " + area + "?", finding];
  const doubt = ["Qual pergunta ficou em aberto?", question];
  const evidence = [question, answer];
  const plan = ["O que você assume daqui?", next];
  const advice = [prompt, recommendation];
  const report = ["Como explico isso na reunião?", summary];
  const label = ["Me passa o título para a fila.", task];
  // Private exchanges end on the person's contribution rather than a common
  // sign-off. Their length and point of entry vary with the specialist.
  return [
    [fact, evidence, plan, report],
    [evidence, ["De onde veio essa dúvida?", finding], report, advice, label],
    [doubt, ["O que responderam?", answer], report, label, plan, advice],
    [report, doubt, ["E temos uma resposta?", answer], advice, plan],
    [fact, advice, plan, report, doubt],
    [label, fact, advice, plan, evidence],
    [
      plan,
      ["O que motivou o pedido?", summary],
      label,
      doubt,
      ["E até agora?", answer],
      fact,
    ],
    [advice, report, plan, ["O que levo para a ata?", task + ". " + summary]],
  ][index % 8].flat();
}

// Stable demo ids keep renamed desks and bots attached to the original case.
function briefForDesk(id: string, launch: boolean, size: 0 | 30 | 100) {
  if (!size) return;
  const hit = /^shift-(channel|bot)-(\d+)$/.exec(id);
  if (!hit) return;
  const index = Number(hit[2]);
  const k = hit[1] === "channel" ? index : (index - 1) % (size === 30 ? 5 : 13);
  return (launch ? launchBriefs : editorialBriefs)[k];
}
export function deskAdvice(id: string, launch: boolean, size: 0 | 30 | 100) {
  const brief = briefForDesk(id, launch, size);
  if (brief)
    return {
      summary: brief[5],
      recommendation: deskCase(brief).recommendation,
    };
}
export function deskPrompts(id: string, launch: boolean, size: 0 | 30 | 100) {
  const brief = briefForDesk(id, launch, size);
  if (!brief) return;
  const [area, , question, answer, next, summary] = brief;
  const { prompt, recommendation } = deskCase(brief);
  const recap = {
    question: "Qual é o resumo da equipe de " + area + "?",
    answer: summary,
  };
  const unresolved = {
    question: "Qual foi a dúvida da equipe?",
    answer: question + " " + answer,
  };
  const decision = { question: prompt, answer: recommendation };
  const action = { question: "Como vamos dar sequência?", answer: next };
  if ((launch ? launchBriefs : editorialBriefs).indexOf(brief) < 2)
    return [recap, unresolved, decision, action];
  return id.startsWith("shift-channel-")
    ? [decision, recap, action, unresolved]
    : [decision, unresolved, action, recap];
}
