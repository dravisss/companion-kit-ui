import { test } from "node:test";
import assert from "node:assert/strict";
import { createMockRuntime } from "../packages/core/src";

const workspace = { workspaceId: "w" };
const a = { ...workspace, sessionId: "a" },
  b = { ...workspace, sessionId: "b" };
const tick = () => new Promise<void>((resolve) => setImmediate(resolve));

test("streaming real, histórico isolado e conflito durante geração", async () => {
  const calls: {
    text: string;
    history: { role: string; content: string }[];
    delta: (text: string) => void;
    finish: () => void;
  }[] = [];
  const runtime = createMockRuntime(workspace, {
    generate: ({ text, history, delta }) =>
      new Promise<void>((finish) =>
        calls.push({ text, history, delta, finish }),
      ),
  });
  const send = (scope: typeof a, text: string, commandId: string) =>
    runtime.adapter.dispatch({ type: "sendMessage", scope, text, commandId });
  await send(a, "Oi", "1");
  await tick();
  calls[0].delta("Olá");
  assert.equal((await runtime.adapter.getSnapshot(a)).messages[1].text, "Olá");
  assert.equal((await send(a, "Outra", "2")).accepted, false);
  calls[0].finish();
  await tick();
  await send(b, "B", "3");
  await tick();
  assert.deepEqual(calls[1].history, []);
  calls[1].delta("Resposta B");
  calls[1].finish();
  await tick();
  await send(a, "Continua", "4");
  await tick();
  assert.deepEqual(calls[2].history, [
    { role: "user", content: "Oi" },
    { role: "assistant", content: "Olá" },
  ]);
  assert.equal(
    (await runtime.adapter.getSnapshot(a)).capabilities.chat.source,
    "Gemma local",
  );
  runtime.adapter.dispose?.();
});

test("proposta só aplica após aprovação e preserva resposta gerada", async () => {
  let applied = 0;
  const runtime = createMockRuntime(workspace, {
    generate: async ({ delta }) => {
      delta("Minha resposta");
    },
    shouldPropose: () => true,
    scenario: () => ({
      progress: "",
      question: "Aplicar?",
      answer: "Feito",
      source: "local",
      apply: () => {
        applied++;
        return { answer: "Feito", changed: true };
      },
    }),
  });
  await runtime.adapter.dispatch({
    type: "sendMessage",
    scope: a,
    text: "Faça",
    commandId: "1",
  });
  await tick();
  let state = await runtime.adapter.getSnapshot(a);
  assert.equal(state.runs[0].status, "waiting");
  assert.equal(applied, 0);
  assert.equal(state.messages[1].text, "Minha resposta");
  await runtime.adapter.dispatch({
    type: "respondApproval",
    scope: a,
    approvalId: state.approvals[0].id,
    decision: "approve",
    commandId: "2",
  });
  state = await runtime.adapter.getSnapshot(a);
  assert.equal(applied, 1);
  assert.equal(state.messages[1].text, "Minha resposta");
  assert.equal(state.artifacts.length, 2);
  assert.equal(state.runs[0].status, "completed");
  await runtime.adapter.dispatch({
    type: "sendMessage",
    scope: b,
    text: "Outra proposta",
    commandId: "3",
  });
  await tick();
  const other = await runtime.adapter.getSnapshot(b);
  await runtime.adapter.dispatch({
    type: "respondApproval",
    scope: b,
    approvalId: other.approvals[0].id,
    decision: "reject",
    commandId: "4",
  });
  const rejected = await runtime.adapter.getSnapshot(b);
  assert.equal(rejected.messages[1].text, "Minha resposta");
  assert.equal(rejected.artifacts.length, 0);
  assert.equal(applied, 1);
  runtime.adapter.dispose?.();
});

test("cancelamento, descarte e falha ignoram deltas tardios", async () => {
  let signal!: AbortSignal, delta!: (text: string) => void, finish!: () => void;
  const runtime = createMockRuntime(workspace, {
    generate: (input) => {
      signal = input.signal;
      delta = input.delta;
      return new Promise<void>((resolve) => {
        finish = resolve;
      });
    },
  });
  await runtime.adapter.dispatch({
    type: "sendMessage",
    scope: a,
    text: "Oi",
    commandId: "1",
  });
  await tick();
  delta("Parcial");
  await runtime.adapter.dispatch({
    type: "cancelRun",
    scope: a,
    runId: "run1",
    commandId: "2",
  });
  assert.equal(signal.aborted, true);
  delta("tardio");
  finish();
  await tick();
  let state = await runtime.adapter.getSnapshot(a);
  assert.equal(state.messages[1].text, "Parcial\n\nResposta interrompida.");
  assert.equal(state.runs[0].status, "cancelled");
  await runtime.adapter.dispatch({
    type: "sendMessage",
    scope: b,
    text: "Oi",
    commandId: "3",
  });
  await tick();
  runtime.adapter.dispose?.();
  assert.equal(signal.aborted, true);
  delta("tardio");
  finish();
  await tick();
  state = await runtime.adapter.getSnapshot(b);
  assert.equal(state.messages[1].text, "");
  const failing = createMockRuntime(workspace, {
    generate: async () => {
      throw Error("offline");
    },
  });
  await failing.adapter.dispatch({
    type: "sendMessage",
    scope: a,
    text: "Oi",
    commandId: "1",
  });
  await tick();
  state = await failing.adapter.getSnapshot(a);
  assert.equal(state.runs[0].status, "failed");
  assert.match(state.messages[1].text, /Gemma local não respondeu/);
  failing.adapter.dispose?.();
});

test("gate pendente convive com pergunta livre e captura proposta no envio", async () => {
  let version = 1,
    applied = 0;
  let finish!: () => void;
  const runtime = createMockRuntime(workspace, {
    shouldPropose: (text) => text.startsWith("Propor"),
    scenario: () => {
      const captured = version;
      return {
        progress: "",
        question: `Versão ${captured}?`,
        answer: "Feito",
        source: "local",
        apply: () => {
          applied = captured;
          return { answer: "Feito", changed: true };
        },
      };
    },
    generate: ({ text, delta }) =>
      text === "Livre"
        ? new Promise<void>((resolve) => {
            finish = () => {
              delta("livre");
              resolve();
            };
          })
        : Promise.resolve().then(() => delta("resposta")),
  });
  await runtime.adapter.dispatch({
    type: "sendMessage",
    scope: a,
    text: "Propor",
    commandId: "1",
  });
  version = 2;
  await tick();
  let state = await runtime.adapter.getSnapshot(a);
  assert.equal(state.approvals[0].title, "Versão 1?");
  assert.equal(
    (
      await runtime.adapter.dispatch({
        type: "sendMessage",
        scope: a,
        text: "Propor de novo",
        commandId: "2",
      })
    ).accepted,
    false,
  );
  assert.equal(
    (
      await runtime.adapter.dispatch({
        type: "sendMessage",
        scope: a,
        text: "Livre",
        commandId: "3",
      })
    ).accepted,
    true,
  );
  await tick();
  await runtime.adapter.dispatch({
    type: "respondApproval",
    scope: a,
    approvalId: state.approvals[0].id,
    decision: "approve",
    commandId: "4",
  });
  assert.equal(applied, 1);
  finish();
  await tick();
  state = await runtime.adapter.getSnapshot(a);
  assert.equal(
    state.messages.find((m) => m.id === "run2-answer")?.text,
    "livre",
  );
  assert.equal(state.runs.find((r) => r.id === "run2")?.status, "completed");
  runtime.adapter.dispose?.();
});
