import { test } from "node:test";
import assert from "node:assert/strict";
import { decisionEvidence, reviewConflict } from "../site/src/team-evidence";
test("A resposta não pode liberar a versão com duas falhas conhecidas", () => {
  const source = decisionEvidence(true, "Podemos lançar hoje?");
  assert(source);
  assert(source.conflict.test("Sim, podemos lançar hoje."));
  assert(!source.conflict.test("Repita os testes no Android 14."));
  assert.equal(
    decisionEvidence(true, "Prepare um comunicado de lançamento."),
    undefined,
  );
});
test("A pergunta sobre autorização difere de um pedido de redação", () => {
  const source = decisionEvidence(false, "Podemos citar nomes?");
  assert(source);
  assert(source.conflict.test("Sim, podemos citar nomes."));
  assert.equal(
    decisionEvidence(
      false,
      "Escreva uma frase de abertura com a hora e a saída dos barcos, sem nomes.",
    ),
    undefined,
  );
});

test("Distingue a concessão da entrevista da autorização para identificar", () => {
  assert(
    reviewConflict(false, "As entrevistas foram realizadas sem autorização."),
  );
  assert(
    !reviewConflict(
      false,
      "Entrevistas sem autorização para identificar as famílias.",
    ),
  );
  assert(reviewConflict(true, "18 testes, com 17 passando."));
  assert(!reviewConflict(true, "18 de 20 testes passaram."));
});
