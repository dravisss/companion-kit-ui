import { test } from "node:test";
import assert from "node:assert/strict";
import {
  createSession,
  createMockRuntime,
  empty,
  parseEvent,
  scopeKey,
  type RuntimeAdapter,
  type CompanionEvent,
  type EventPayload,
} from "../packages/core/src";
const workspace = { workspaceId: "w", tenantId: "a" },
  s = { ...workspace, sessionId: "A" },
  b = { ...workspace, sessionId: "B" };
function fixture() {
  const runtime = createMockRuntime(workspace, { manual: true });
  const session = createSession(runtime.adapter, s);
  return { ...runtime, session, read: () => session.getSnapshot().snapshot };
}
test("retry, instrução complementar, aprovação, arquivos e troca de sessão", async () => {
  const { session, read, advance, library, directory, adapter } = fixture();
  await session.connect();
  const payload = { type: "sendMessage", text: "Análise" } as const;
  const ok = await session.dispatch(payload, "send");
  assert.equal(ok.accepted, true);
  assert.deepEqual(await session.dispatch(payload, "send"), ok);
  assert.equal(read().messages.length, 2);
  await session.dispatch(payload, "amend");
  assert.equal(read().runs.length, 1);
  session.disconnect();
  advance(s);
  advance(s);
  assert.equal(read().runs[0].status, "running");
  await session.connect();
  assert.equal(read().runs[0].status, "waiting");
  const gate = {
    type: "respondApproval",
    approvalId: read().approvals[0].id,
    decision: "approve",
  } as const;
  assert.equal((await session.dispatch(gate)).accepted, true);
  assert.equal((await session.dispatch(gate)).accepted, false);
  assert.equal(read().artifacts.length, 0);
  advance(s);
  assert.equal(read().artifacts.length, 2);
  assert.equal(read().runs[0].status, "completed");
  const id = read().artifacts[0].id;
  assert.match((await library.get(s, id)).content!, /Pesquisa/);
  await assert.rejects(library.get(b, id));
  await assert.rejects(library.get({ ...s, tenantId: "other" }, id));
  await assert.rejects(adapter.getSnapshot({ ...s, workspaceId: "other" }));
  assert.equal(
    (await library.list(workspace, { limit: 5, sessionId: b.sessionId })).items
      .length,
    0,
  );
  const p = await library.list(workspace, { limit: 1 });
  assert.equal(
    (await library.list(workspace, { limit: 1, cursor: p.nextCursor! })).items
      .length,
    1,
  );
  const create = () => directory.create(workspace, { commandId: "new" });
  assert.deepEqual(await create(), await create());
  assert.equal(
    (await directory.list(workspace, { limit: 20, query: "Análise" })).items
      .length,
    1,
  );
});
test("recusar A mantém B em execução, cancelar B não cria arquivos", async () => {
  const { session, read, advance, adapter } = fixture(),
    other = createSession(adapter, b);
  for (const x of [session, other]) {
    await x.connect();
    await x.dispatch({ type: "sendMessage", text: "Mesmo nome" });
  }
  advance(s);
  advance(s);
  await session.dispatch({
    type: "respondApproval",
    approvalId: read().approvals[0].id,
    decision: "reject",
  });
  assert.equal(read().approvals[0].status, "rejected");
  assert.equal(other.getSnapshot().snapshot.runs[0].status, "running");
  await other.dispatch({ type: "cancelRun", runId: "run1" });
  advance(b);
  assert.equal(other.getSnapshot().snapshot.runs[0].status, "cancelled");
  assert.equal(other.getSnapshot().snapshot.artifacts.length, 0);
});
test("revogação e capacidades desconhecidas não chegam ao backend", async () => {
  const { adapter, setCapabilities, session } = fixture();
  let calls = 0;
  adapter.dispatch = async (c) => {
    calls++;
    return {
      commandId: c.commandId,
      accepted: false,
      code: "forbidden",
      message: "Recusado",
    };
  };
  await session.connect();
  await session.dispatch({ type: "resumeRun", runId: "x" });
  setCapabilities(s, []);
  await session.dispatch({ type: "sendMessage", text: "a" });
  assert.equal(calls, 0);
  setCapabilities(s, ["chat"]);
  const r = await session.dispatch({ type: "sendMessage", text: "a" });
  assert.ok(!r.accepted && r.code === "forbidden");
  assert.equal(session.getSnapshot().snapshot.runs.length, 0);
});
function stream() {
  let emit!: (e: CompanionEvent) => void,
    reads = 0,
    active = 0;
  const adapter: RuntimeAdapter = {
    id: "fake",
    async getSnapshot() {
      reads++;
      return empty(s);
    },
    subscribe(_, __, cb) {
      emit = cb;
      active++;
      return () => {
        active--;
      };
    },
    async dispatch() {
      throw Error();
    },
  };
  const session = createSession(adapter, s);
  return {
    session,
    read: () => session.getSnapshot().snapshot,
    get emit() {
      return emit;
    },
    get reads() {
      return reads;
    },
    get active() {
      return active;
    },
  };
}
const event = (sequence: number, payload: EventPayload): CompanionEvent => ({
  ...payload,
  sequence,
  cursor: String(sequence),
  schemaVersion: 1,
  scope: s,
  eventId: "e" + sequence,
  streamId: "main",
  timestamp: "2026-12-27T12:00:00Z",
});
const delta = { type: "message.delta", messageId: "m", delta: "A" } as const;
test("deduplicação, eventos atrasados, lacunas e isolamento após trocar de conexão", async () => {
  const x = stream();
  await x.session.connect();
  const old = x.emit;
  x.emit(
    event(1, {
      type: "message.upsert",
      data: { id: "m", text: "", role: "assistant", complete: false },
    }),
  );
  x.emit({ ...event(2, delta), scope: b });
  x.emit(event(2, delta));
  x.emit(event(2, delta));
  x.emit({ ...event(1, delta), eventId: "late" });
  assert.equal(x.read().messages[0].text, "A");
  x.emit(event(4, delta));
  await Promise.resolve();
  assert.equal(x.reads, 2);
  assert.equal(x.active, 1);
  assert.deepEqual(x.read().messages, []);
  old(event(3, delta));
  assert.equal(x.reads, 2);
  x.emit(event(1, delta));
  await Promise.resolve();
  assert.equal(x.reads, 2);
  assert.equal(x.session.getSnapshot().connection, "error");
  assert.equal(x.active, 0);
  await x.session.connect();
  assert.equal(x.session.getSnapshot().connection, "online");
  assert.equal(x.reads, 3);
  x.session.disconnect();
  assert.equal(x.active, 0);
});
test("fronteiras rejeitam versão, progresso, locator e escopo composto inválidos", () => {
  assert.throws(() => parseEvent({ ...event(1, delta), schemaVersion: 2 }));
  assert.throws(() =>
    parseEvent(
      event(1, {
        type: "task.upsert",
        data: {
          id: "t",
          runId: "r",
          status: "running",
          title: "x",
          progress: 2,
        },
      }),
    ),
  );
  assert.throws(() =>
    parseEvent(
      event(1, {
        type: "artifact.upsert",
        data: {
          id: "x",
          title: "x",
          runId: "r",
          mediaType: "text/html",
          locator: "javascript:alert(1)",
        },
      }),
    ),
  );
  assert.notEqual(scopeKey(s), scopeKey({ ...s, tenantId: "b" }));
});
