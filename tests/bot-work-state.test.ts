import assert from "node:assert/strict";
import { test } from "node:test";
import { localAdvance, stage } from "../packages/react/src/bot-work-state";

test("Falha e pausa oferecem recuperações distintas e exigem atenção", () => {
  assert.equal(stage.failed.group, "attention");
  assert.equal(stage.paused.group, "attention");
  assert.deepEqual(localAdvance({ status: "failed" }), {
    label: "Tentar novamente",
    next: "active",
  });
  assert.deepEqual(localAdvance({ status: "paused" }), {
    label: "Retomar",
    next: "active",
  });
});
test("Tarefa vinculada só avança pela execução da conversa", () => {
  for (const status of ["paused", "failed", "active", "done"] as const) {
    assert.equal(localAdvance({ status, linked: true }), undefined);
  }
});
test("Revisão pode concluir e reabrir, cancelamento fica apenas no histórico", () => {
  assert.equal(stage.queued.advance?.next, "active");
  assert.equal(stage.active.advance?.next, "review");
  assert.equal(stage.review.advance?.next, "done");
  assert.equal(stage.done.advance?.next, "queued");
  assert.equal(stage.cancelled.group, "closed");
  assert.equal(stage.done.group, "closed");
  assert.equal(localAdvance({ status: "cancelled" }), undefined);
});
