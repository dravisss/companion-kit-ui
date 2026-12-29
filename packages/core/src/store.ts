import type {
  CommandPayload,
  CommandReceipt,
  CompanionEvent,
  RuntimeAdapter,
  Scope,
  Snapshot,
} from "./types";
import {
  allowed,
  commandSchema,
  empty,
  parseEvent,
  receiptSchema,
  scopeKey,
  scopeSchema,
  snapshotSchema,
} from "./schema";

function upsert<T extends { id: string }>(list: T[], entry: T) {
  const n = list.findIndex((x) => x.id === entry.id);
  if (n < 0) return [...list, entry];
  const next = list.slice();
  next[n] = entry;
  return next;
}
export function project(s: Snapshot, e: CompanionEvent): Snapshot {
  if (scopeKey(s.scope) !== scopeKey(e.scope)) return s;
  const base = { ...s, cursor: e.cursor };
  switch (e.type) {
    case "snapshot":
      if (scopeKey(s.scope) !== scopeKey(e.data.scope))
        throw Error("Snapshot incompatível");
      return { ...e.data, cursor: e.cursor };
    case "run.upsert":
      return { ...base, runs: upsert(s.runs, e.data) };
    case "message.upsert":
      return { ...base, messages: upsert(s.messages, e.data) };
    case "task.upsert":
      return { ...base, tasks: upsert(s.tasks, e.data) };
    case "agent.upsert":
      return { ...base, agents: upsert(s.agents, e.data) };
    case "tool.upsert":
      return { ...base, tools: upsert(s.tools, e.data) };
    case "artifact.upsert":
      return { ...base, artifacts: upsert(s.artifacts, e.data) };
    case "approval.upsert":
      return { ...base, approvals: upsert(s.approvals, e.data) };
    case "voice.changed":
      return { ...base, voice: e.data };
    case "capabilities.changed":
      return { ...base, capabilities: e.data };
    case "message.delta": {
      const m = s.messages.find((x) => x.id === e.messageId);
      if (!m || m.complete || m.text.length + e.delta.length > 100000)
        throw Error("Mensagem incompleta");
      return {
        ...base,
        messages: upsert(s.messages, { ...m, text: m.text + e.delta }),
      };
    }
    case "custom":
      return base;
  }
}

type Connection = "offline" | "syncing" | "online" | "error";
export type View = {
  snapshot: Snapshot;
  connection: Connection;
  error?: string;
};
export function createSession(adapter: RuntimeAdapter, scope: Scope) {
  const target = scopeSchema.parse(scope);
  let view: View = { snapshot: empty(target), connection: "offline" };
  const listeners = new Set<() => void>();
  const notify = (next: View) => {
    view = next;
    for (const fn of listeners) fn();
  };
  let owned: AbortController | undefined, off: (() => void) | undefined;
  const release = () => {
    const old = off;
    off = undefined;
    owned?.abort();
    owned = undefined;
    old?.();
  };
  const disconnect = () => {
    release();
    notify({ ...view, connection: "offline" });
  };
  async function connect(recover = false) {
    release();
    const controller = (owned = new AbortController()),
      signal = controller.signal;
    const fail = () => {
      if (signal.aborted) return;
      release();
      notify({
        ...view,
        connection: "error",
        error: "Conexão interrompida. Reconecte para atualizar.",
      });
    };
    notify({ ...view, connection: "syncing", error: undefined });
    try {
      const snapshot = snapshotSchema.parse(
        await adapter.getSnapshot(target, signal),
      );
      if (signal.aborted) return;
      if (scopeKey(snapshot.scope) !== scopeKey(target))
        throw Error("Sessão incorreta");
      const streams = new Map<string, number>(),
        seen = new Set<string>();
      notify({ connection: "online", snapshot });
      const unsub = adapter.subscribe(
        target,
        { signal, afterCursor: snapshot.cursor },
        (raw) => {
          if (signal.aborted) return;
          try {
            const e = parseEvent(raw);
            if (scopeKey(e.scope) !== scopeKey(target) || seen.has(e.eventId))
              return;
            const previous = streams.get(e.streamId);
            if (previous !== undefined && e.sequence <= previous) return;
            if (
              e.type !== "snapshot" &&
              ((previous !== undefined && e.sequence !== previous + 1) ||
                (previous === undefined &&
                  snapshot.cursor === null &&
                  e.sequence > 1))
            )
              throw Error("Lacuna");
            const next = project(view.snapshot, e);
            streams.set(e.streamId, e.sequence);
            seen.add(e.eventId);
            if (seen.size > 4096) seen.delete(seen.values().next().value!);
            recover = false;
            notify({ connection: "online", snapshot: next });
          } catch {
            if (recover) fail();
            else void connect(true);
          }
        },
        fail,
      );
      if (signal.aborted) unsub();
      else off = unsub;
    } catch {
      fail();
    }
  }
  async function dispatch(
    payload: CommandPayload,
    commandId: string = crypto.randomUUID(),
  ): Promise<CommandReceipt> {
    const deny = (
      code: "invalid" | "unsupported" | "offline" | "failed",
      message: string,
    ): CommandReceipt => ({ commandId, accepted: false, code, message });
    const signal = owned?.signal;
    if (!signal || view.connection !== "online")
      return deny("offline", "A sessão está desconectada.");
    try {
      const input = commandSchema.safeParse({
        ...payload,
        scope: target,
        commandId,
      });
      if (!input.success) return deny("invalid", "Comando inválido.");
      if (!allowed(view.snapshot, input.data))
        return deny("unsupported", "Ação indisponível nesta sessão.");
      const r = receiptSchema.parse(await adapter.dispatch(input.data, signal));
      if (signal.aborted || r.commandId !== commandId) throw Error();
      return r;
    } catch {
      return deny(
        "failed",
        "Sem confirmação. Confira o histórico antes de reenviar.",
      );
    }
  }
  return {
    connect,
    disconnect,
    dispatch,
    getSnapshot: () => view,
    subscribe: (fn: () => void) => {
      listeners.add(fn);
      return () => {
        listeners.delete(fn);
      };
    },
  };
}
