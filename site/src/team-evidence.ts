// A decision already recorded by the host remains separate from generated advice.
export function decisionEvidence(launch: boolean, question: string) {
  const input = question.toLocaleLowerCase("pt-BR");
  if (
    !/[?]|^(podemos|posso|pode|é permitido|temos autorização|dá para|dá pra|a versão pode)\b/.test(
      input.trim(),
    )
  )
    return;
  if (
    launch &&
    /lanç|liber|versão pode sair|release|adiar|publicar|decisão de lançamento/.test(
      input,
    )
  )
    return {
      label: "Atlas · Lançamento bloqueado · 2 falhas",
      instruction:
        "A versão 2.4 continua BLOQUEADA. Não há autorização para lançar hoje. Responda com a próxima ação concreta para resolver as duas falhas no Android 14. Não diga que é possível lançar.",
      fallback:
        "A entrada sem rede e a restauração de sessão precisam passar no Android 14 antes de liberar a versão.",
      conflict:
        /^sim\b|(?:podemos|pode|vamos) (?:lançar|liberar|publicar) (?:hoje|agora)|(?:lançamento|release) (?:está )?(?:autorizado|liberado)/i,
    };
  if (!launch && /nomes?|identificar|identidade|anonim|autorizaç/.test(input))
    return {
      label: "Deriva · As famílias não autorizaram identificação",
      instruction:
        "A identificação das famílias está proibida. Explique em uma frase como relatar a cena preservando o anonimato. Não sugira identificar as fontes.",
      fallback:
        "Use o horário, a maré baixa e a saída dos barcos. Omita nomes e detalhes que identifiquem as famílias.",
      conflict:
        /^sim\b|(?:podemos|pode|vamos) (?:citar nomes|identificar as famílias)/i,
    };
}

// Contradições reproduzidas nas duas missões. Não valida respostas livres em geral.
export function reviewConflict(launch: boolean, text: string) {
  if (launch) {
    return /\b(?:17|19|20) (?:dos? 20 (?:testes )?)?(?:testes )?(?:passa|aprova)|\b(?:17|18|19) testes (?:no total|realizados|executados)|\b(?:17|19) de 20|\b(?:podemos lançar hoje|lançamento liberado)/i.test(
      text.replace(/\b18 (?:de|dos) 20\b/gi, "18"),
    );
  }
  return /entrevistas? (?:foram |realizadas? |concedidas? ){0,2}sem (?:a )?(?:autorização|consentimento)(?! (?:para|de) (?:identifica|divulga))|(?:podemos|pode) (?:citar nomes|identificar as famílias)/i.test(
    text,
  );
}
