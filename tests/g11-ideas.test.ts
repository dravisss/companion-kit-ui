import { test } from "node:test";
import assert from "node:assert/strict";
import {
  questionsFor,
  questionPrompt,
  guides,
} from "../site/src/question-ideas";
const data = (page: string, selection: string) => [
  { id: "page", label: "Página", value: page },
  { id: "selection", label: "Seleção", value: selection },
];
test("Sem fontes, nenhuma sugestão. Com uma seleção isolada, só ela orienta as perguntas", () => {
  for (const kind of Object.keys(guides) as (keyof typeof guides)[]) {
    assert.deepEqual(questionsFor(kind, []), []);
    const only = data("privado", "Trecho · Jangada").slice(1);
    assert.match(questionsFor(kind, only).join(" "), /Jangada/);
    assert.equal(questionPrompt(kind, guides[kind][1], only), undefined);
  }
});
test("A pergunta da agenda acompanha a saída e deixa de citar o compromisso em outro dia", () => {
  const page = "12 de junho\n08:00 · Café · Praça";
  const before = questionsFor("mobile", data(page, "Café"));
  const after = questionsFor("mobile", data(page + " · sair às 07:35", "Café"));
  assert.match(before.join(" "), /Onde acontece/);
  assert.match(after.join(" "), /horas sair/);
  assert.doesNotMatch(
    questionsFor("mobile", data("13 de junho", "")).join(" "),
    /Café|gravura/,
  );
});
test("O pedido dirigido ao modelo acompanha a etapa e exclui tarefas vizinhas", () => {
  for (const stage of ["A fazer", "Em curso", "Concluída"]) {
    const items = data(
      stage + ": Entrevistar, Desenhar",
      "Entrevistar · " + stage,
    );
    const prompt = questionPrompt(
      "projects",
      questionsFor("projects", items)[0]!,
      items,
    )!;
    assert(prompt.includes("Etapa: [" + stage + "]"));
    assert(!prompt.includes("Desenhar"));
  }
});
