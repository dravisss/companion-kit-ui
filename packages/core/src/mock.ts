import type {
  RuntimeAdapter,
  Scope,
  CompanionEvent,
  EventPayload,
  Snapshot,
  CommandReceipt,
  ConversationDirectoryAdapter,
  ArtifactLibraryAdapter,
  WorkspaceScope,
  Capability,
  Status,
} from "./types";
import {
  empty,
  capabilities,
  scopeKey,
  commandSchema,
  allowed,
  scopeSchema,
} from "./schema";
import { project } from "./store";

type Room = {
  state: Snapshot;
  title: string;
  updatedAt: string;
  log: CompanionEvent[];
  subs: Set<(e: CompanionEvent) => void>;
  receipts: Map<string, CommandReceipt>;
  files: Map<string, string>;
};
const supported: Capability[] = [
  "chat",
  "streaming",
  "tasks",
  "approvals",
  "artifacts",
  "cancel",
  "background",
  "multiAgent",
  "conversationHistory",
  "createConversation",
  "artifactIndex",
  "voice",
  "attachments",
  "frontendTools",
];
const date = (n: number) =>
  new Date(Date.UTC(2026, 11, 27, 12, 0, n)).toISOString();
export function createMockRuntime(
  workspace: WorkspaceScope = {},
  options: {
    scenario?: (text: string) => {
      progress: string;
      question: string;
      answer: string;
      source: string;
      description?: string;
      steps?: [string, string, string];
      file?: string;
      apply?: () => { answer: string; content?: string; changed: boolean };
    };
    generate?: (input: {
      text: string;
      history: { role: "user" | "assistant"; content: string }[];
      scope: Scope;
      signal: AbortSignal;
      delta: (text: string) => void;
    }) => Promise<void>;
    shouldPropose?: (text: string) => boolean;
    delay?: number;
    manual?: boolean;
    disabled?: Capability[];
  } = {},
) {
  type Scenario = ReturnType<NonNullable<typeof options.scenario>>;
  const proposals = new WeakMap<Room, Scenario>();
  const generations = new Map<
    Room,
    { id: string; controller: AbortController }
  >();
  const histories = new WeakMap<
    Room,
    { role: "user" | "assistant"; content: string }[]
  >();
  let disposed = false;
  function runtimeCapabilities(disabled: Capability[]) {
    const data = capabilities(
      "simulação local",
      supported.filter((k) => !disabled.includes(k)),
    );
    if (options.generate) {
      data.chat = { ...data.chat, source: "Gemma local" };
      data.streaming = { ...data.streaming, source: "Gemma local" };
      data.voice = {
        ...data.voice,
        reason: "Voz simulada; não usa o modelo local.",
      };
    }
    return data;
  }
  const rooms = new Map<string, Room>(),
    created = new Map<string, Scope>(),
    timers = new Set<ReturnType<typeof setTimeout>>();
  let clock = 0;
  function authorize(w: WorkspaceScope) {
    if (
      w.tenantId !== workspace.tenantId ||
      w.workspaceId !== workspace.workspaceId
    )
      throw Error("Espaço indisponível");
  }
  function room(scope: Scope, title = "Nova conversa") {
    authorize(scope);
    const key = scopeKey(scopeSchema.parse(scope));
    if (!rooms.has(key))
      rooms.set(key, {
        state: {
          ...empty({ ...scope }),
          capabilities: runtimeCapabilities(options.disabled ?? []),
        },
        title,
        updatedAt: date(++clock),
        log: [],
        subs: new Set(),
        receipts: new Map(),
        files: new Map(),
      });
    return rooms.get(key)!;
  }
  function emit(r: Room, payload: EventPayload) {
    const sequence = r.log.length + 1;
    const e: CompanionEvent = {
      ...payload,
      schemaVersion: 1,
      scope: r.state.scope,
      streamId: "mock",
      sequence,
      eventId: "e" + sequence,
      cursor: String(sequence),
      timestamp: date(++clock),
    };
    r.state = project(r.state, e);
    r.updatedAt = e.timestamp;
    r.log.push(e);
    for (const sub of [...r.subs]) sub(structuredClone(e));
  }
  const roles = ["Pesquisador", "Analista", "Redator"],
    tasks = [
      "Localizar referências",
      "Comparar evidências",
      "Preparar relatório",
    ];
  function step(r: Room, id: string, n: number, status: Status) {
    const agentId = id + "-a" + n;
    emit(r, {
      type: "agent.upsert",
      data: { id: agentId, name: roles[n], runId: id, status },
    });
    emit(r, {
      type: "task.upsert",
      data: {
        id: id + "-t" + n,
        title: proposals.get(r)?.steps?.[n] ?? tasks[n],
        runId: id,
        status,
        agentId,
        progress: status === "completed" ? 1 : undefined,
      },
    });
  }
  function schedule(r: Room, id: string) {
    if (options.manual) return;
    const handle = setTimeout(() => {
      timers.delete(handle);
      advance(r.state.scope, id);
    }, options.delay ?? 1400);
    timers.add(handle);
  }
  function advance(scope: Scope, runId?: string) {
    const r = room(scope),
      run = r.state.runs.find(
        (x) => x.status === "running" && (!runId || x.id === runId),
      );
    if (!run || (options.generate && generations.get(r)?.id === run.id)) return;
    const id = run.id,
      n = r.state.tasks.filter(
        (t) => t.runId === id && t.status === "completed",
      ).length;
    const messageId = id + (options.generate ? "-delivery" : "-answer");
    const scenario = proposals.get(r);
    if (n === 0) {
      step(r, id, 0, "completed");
      step(r, id, 1, "running");
      emit(r, {
        type: "message.delta",
        messageId,
        delta:
          scenario?.progress ??
          "Encontrei duas fontes de exemplo. Estou comparando os relatos.",
      });
      schedule(r, id);
    } else if (n === 1) {
      step(r, id, 1, "completed");
      if (r.state.capabilities.approvals.support !== "supported") {
        step(r, id, 2, "running");
        schedule(r, id);
        return;
      }
      step(r, id, 2, "waiting");
      emit(r, { type: "run.upsert", data: { ...run, status: "waiting" } });
      emit(r, {
        type: "approval.upsert",
        data: {
          id: id + "-gate",
          runId: id,
          title: scenario?.question ?? "Gerar o relatório?",
          description:
            scenario?.description ??
            "Salvar a análise e as fontes nesta conversa de demonstração.",
          status: "pending",
        },
      });
    } else {
      let delivery;
      if (scenario?.apply) {
        if (
          !r.state.approvals.some(
            (a) => a.runId === id && a.status === "approved",
          )
        ) {
          stop(r, id);
          return;
        }
        delivery = scenario.apply();
        scenario.answer = delivery.answer;
        if (!delivery.changed) {
          step(r, id, 2, "cancelled");
          emit(r, {
            type: "message.upsert",
            data: {
              id: messageId,
              role: "assistant",
              runId: id,
              text: delivery.answer,
              complete: true,
            },
          });
          emit(r, {
            type: "run.upsert",
            data: { ...run, status: "cancelled" },
          });
          return;
        }
      }
      step(r, id, 2, "completed");
      const outputs = r.state.capabilities.artifacts.support === "supported";
      if (outputs)
        for (const [key, title, content] of [
          [
            "report",
            scenario?.file ?? "Relatório.md",
            scenario
              ? (delivery?.content ?? "# Análise local\n\n" + scenario.answer)
              : "# Pesquisa organizacional\n\nDados fictícios. As duas equipes relataram atrasos na passagem de trabalho. Apenas uma registrou o tempo de espera.\n\n## Próxima pergunta\nQuanto tempo uma solicitação passa aguardando revisão?",
          ],
          [
            "sources",
            "Referências.md",
            scenario
              ? "# Contexto da demonstração\n\n" + scenario.source
              : "# Fontes simuladas\n\n- Entrevista com a equipe Norte, 04/12\n- Diário da equipe Sul, 07/12",
          ],
        ]) {
          const fileId = id + "-" + key;
          r.files.set(fileId, content);
          emit(r, {
            type: "artifact.upsert",
            data: {
              id: fileId,
              runId: id,
              title,
              locator: fileId,
              mediaType: "text/markdown",
              version: "1",
            },
          });
        }
      emit(r, {
        type: "message.upsert",
        data: {
          id: messageId,
          role: "assistant",
          runId: id,
          text:
            scenario?.answer ??
            (outputs
              ? "As duas equipes relataram atrasos na passagem de trabalho. O relatório e as fontes estão disponíveis."
              : "As duas equipes relataram atrasos na passagem de trabalho."),
          complete: true,
        },
      });
      emit(r, { type: "run.upsert", data: { ...run, status: "completed" } });
    }
  }
  function stop(r: Room, id: string) {
    const run = r.state.runs.find((x) => x.id === id)!;
    const generation = generations.get(r);
    if (generation?.id === id) {
      generation.controller.abort();
      generations.delete(r);
    }
    for (const a of r.state.approvals)
      if (a.runId === id && a.status === "pending")
        emit(r, { type: "approval.upsert", data: { ...a, status: "expired" } });
    for (let n = 0; n < 3; n++)
      if (
        r.state.tasks.some((x) => x.id === id + "-t" + n) &&
        r.state.tasks.find((x) => x.id === id + "-t" + n)?.status !==
          "completed"
      )
        step(r, id, n, "cancelled");
    const answer = r.state.messages.find((m) => m.id === id + "-answer");
    if (!options.generate || (answer && !answer.complete))
      emit(r, {
        type: "message.upsert",
        data: {
          id: id + "-answer",
          runId: id,
          role: "assistant",
          text: options.generate
            ? answer?.text
              ? answer.text + "\n\nResposta interrompida."
              : "Resposta interrompida."
            : "Execução interrompida. Nenhum arquivo foi gerado.",
          complete: true,
        },
      });
    emit(r, { type: "run.upsert", data: { ...run, status: "cancelled" } });
  }
  const adapter: RuntimeAdapter = {
    id: "fixture",
    async getSnapshot(scope, signal) {
      signal?.throwIfAborted();
      return structuredClone(room(scope).state);
    },
    subscribe(scope, { signal, afterCursor }, sub) {
      const r = room(scope);
      signal.throwIfAborted();
      const off = () => {
        r.subs.delete(sub);
        signal.removeEventListener("abort", off);
      };
      r.subs.add(sub);
      signal.addEventListener("abort", off, { once: true });
      for (const e of r.log.slice(Number(afterCursor)))
        if (!signal.aborted) sub(structuredClone(e));
      return off;
    },
    async dispatch(raw, signal) {
      signal?.throwIfAborted();
      const c = commandSchema.parse(raw),
        commandId = c.commandId;
      let r: Room;
      try {
        r = room(c.scope);
      } catch {
        return {
          commandId,
          accepted: false,
          code: "forbidden",
          message: "Espaço não autorizado.",
        };
      }
      const past = r.receipts.get(commandId);
      if (past) return past;
      if (!allowed(r.state, c))
        return {
          commandId,
          accepted: false,
          code: "unsupported",
          message: "Ação indisponível.",
        };
      const accept = (runId: string) => {
        const receipt = { commandId, accepted: true, runId } as const;
        r.receipts.set(commandId, receipt);
        return receipt;
      };
      const conflict = {
        commandId,
        accepted: false,
        code: "conflict",
        message: "O estado mudou. Confira a conversa.",
      } as const;
      if (c.type === "sendMessage" || c.type === "startRun") {
        if (
          c.type === "sendMessage" &&
          ((c.agentId &&
            r.state.capabilities.multiAgent.support !== "supported") ||
            (c.toolIds?.length &&
              r.state.capabilities.frontendTools.support !== "supported"))
        )
          return {
            commandId,
            accepted: false,
            code: "forbidden",
            message: "Recurso indisponível.",
          };
        const active = r.state.runs.find((x) =>
          ["running", "waiting"].includes(x.status),
        );
        const text =
          c.type === "sendMessage" ? c.text : JSON.stringify(c.input);
        let wantsProposal = false;
        let capturedScenario: Scenario | undefined;
        if (options.generate) {
          if (text.length > 6000)
            return {
              commandId,
              accepted: false,
              code: "unsupported",
              message:
                "Envie até 6.000 caracteres por mensagem. O rascunho foi preservado.",
            };
          if (generations.has(r)) return conflict;
          try {
            wantsProposal = options.shouldPropose?.(text) ?? false;
            if (
              wantsProposal &&
              r.state.approvals.some((a) => a.status === "pending")
            )
              return conflict;
            if (wantsProposal && options.scenario)
              capturedScenario = { ...options.scenario(text) };
          } catch {
            return {
              commandId,
              accepted: false,
              code: "failed",
              message: "Não foi possível preparar a proposta.",
            };
          }
        } else if (active && (c.type === "startRun" || proposals.get(r)?.apply))
          return conflict;
        const id =
          (!options.generate && active?.id) ||
          "run" + (r.state.runs.length + 1);
        const receipt = accept(id);
        if (!r.state.messages.length) r.title = text.slice(0, 60);
        emit(r, {
          type: "message.upsert",
          data: {
            id: "m" + r.log.length,
            runId: id,
            role: "user",
            ...(c.type === "sendMessage"
              ? {
                  agentId: c.agentId,
                  modelId: c.modelId,
                  skillId: c.skillId,
                  toolIds: c.toolIds,
                  contextRefs: c.contextRefs,
                }
              : {}),
            text,
            complete: true,
          },
        });
        if (active && !options.generate) return receipt;
        if (!options.generate && options.scenario)
          proposals.set(r, { ...options.scenario(text) });
        emit(r, {
          type: "run.upsert",
          data: { id, status: "running", label: text.slice(0, 100) },
        });
        emit(r, {
          type: "message.upsert",
          data: {
            id: id + "-answer",
            runId: id,
            role: "assistant",
            text: "",
            complete: false,
          },
        });
        if (options.generate) {
          const controller = new AbortController();
          generations.set(r, { id, controller });
          const history = (histories.get(r) ?? []).map((entry) => ({
            ...entry,
          }));
          const alive = () =>
            !disposed &&
            !controller.signal.aborted &&
            generations.get(r)?.controller === controller;
          void Promise.resolve()
            .then(() =>
              !alive()
                ? undefined
                : options.generate!({
                    text,
                    history,
                    scope: { ...r.state.scope },
                    signal: controller.signal,
                    delta: (delta) => {
                      if (alive())
                        emit(r, {
                          type: "message.delta",
                          messageId: id + "-answer",
                          delta,
                        });
                    },
                  }),
            )
            .then(() => {
              if (!alive()) return;
              const answer = r.state.messages.find(
                (m) => m.id === id + "-answer",
              )!;
              emit(r, {
                type: "message.upsert",
                data: { ...answer, complete: true },
              });
              histories.set(r, [
                ...history,
                { role: "user", content: text },
                { role: "assistant", content: answer.text },
              ]);
              if (wantsProposal) {
                if (
                  !capturedScenario ||
                  r.state.capabilities.approvals.support !== "supported"
                )
                  throw Error("Proposta ou aprovação indisponível.");
                proposals.set(r, capturedScenario);
                step(r, id, 0, "completed");
                step(r, id, 1, "completed");
                step(r, id, 2, "waiting");
                const run = r.state.runs.find((x) => x.id === id)!;
                emit(r, {
                  type: "run.upsert",
                  data: { ...run, status: "waiting" },
                });
                const scenario = proposals.get(r)!;
                emit(r, {
                  type: "approval.upsert",
                  data: {
                    id: id + "-gate",
                    runId: id,
                    title: scenario.question,
                    description:
                      scenario.description ??
                      "Salvar a análise e as fontes nesta conversa de demonstração.",
                    status: "pending",
                  },
                });
              } else {
                emit(r, {
                  type: "run.upsert",
                  data: {
                    ...r.state.runs.find((x) => x.id === id)!,
                    status: "completed",
                  },
                });
              }
              generations.delete(r);
            })
            .catch(() => {
              if (!alive()) return;
              const answer = r.state.messages.find(
                (m) => m.id === id + "-answer",
              )!;
              if (!answer.complete)
                emit(r, {
                  type: "message.upsert",
                  data: {
                    ...answer,
                    text:
                      (answer.text ? answer.text + "\n\n" : "") +
                      "O Gemma local não respondeu. Verifique a conexão com o Ollama e tente novamente.",
                    complete: true,
                  },
                });
              emit(r, {
                type: "run.upsert",
                data: {
                  ...r.state.runs.find((x) => x.id === id)!,
                  status: "failed",
                  error: "Não foi possível gerar a resposta.",
                },
              });
              generations.delete(r);
            });
        } else {
          for (let i = 0; i < 3; i++) step(r, id, i, i ? "queued" : "running");
          schedule(r, id);
        }
        return receipt;
      }
      if (c.type === "cancelRun") {
        if (
          !r.state.runs.some(
            (x) =>
              x.id === c.runId && ["waiting", "running"].includes(x.status),
          )
        )
          return conflict;
        const receipt = accept(c.runId);
        stop(r, c.runId);
        return receipt;
      }
      if (c.type === "respondApproval") {
        const a = r.state.approvals.find(
          (x) => x.id === c.approvalId && x.status === "pending",
        );
        if (!a) return conflict;
        const id = a.runId,
          receipt = accept(id);
        emit(r, {
          type: "approval.upsert",
          data: {
            ...a,
            status: c.decision === "approve" ? "approved" : "rejected",
          },
        });
        if (c.decision === "reject") stop(r, id);
        else {
          step(r, id, 2, "running");
          emit(r, {
            type: "run.upsert",
            data: {
              ...r.state.runs.find((x) => x.id === id)!,
              status: "running",
            },
          });
          if (options.generate) advance(r.state.scope, id);
          else schedule(r, id);
        }
        return receipt;
      }
      return conflict;
    },
    dispose() {
      disposed = true;
      for (const generation of generations.values())
        generation.controller.abort();
      generations.clear();
      for (const h of timers) clearTimeout(h);
      timers.clear();
      for (const r of rooms.values()) r.subs.clear();
    },
  };
  const summary = (r: Room) => ({
    scope: { ...r.state.scope },
    updatedAt: r.updatedAt,
    title: r.title,
    artifactCount: r.state.artifacts.length,
    runStatus: r.state.runs.at(-1)?.status,
  });
  function page<T>(
    list: T[],
    { cursor, limit }: { cursor?: string; limit: number },
  ) {
    const start = Number(cursor) || 0,
      end = start + Math.max(1, Math.min(limit, 100));
    return {
      items: list.slice(start, end),
      nextCursor: end < list.length ? String(end) : null,
    };
  }
  const directory: ConversationDirectoryAdapter = {
    async list(w, o) {
      authorize(w);
      o.signal?.throwIfAborted();
      return page(
        [...rooms.values()]
          .map(summary)
          .filter((x) =>
            x.title.toLowerCase().includes(o.query?.toLowerCase() ?? ""),
          )
          .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt)),
        o,
      );
    },
    async create(w, o) {
      authorize(w);
      o.signal?.throwIfAborted();
      let s = created.get(o.commandId);
      if (!s) {
        let n = rooms.size + 1;
        do {
          s = {
            tenantId: w.tenantId,
            workspaceId: w.workspaceId,
            sessionId: "chat" + n++,
          };
        } while (rooms.has(scopeKey(s)));
        created.set(o.commandId, s);
      }
      return summary(room(s, o.title));
    },
  };
  const library: ArtifactLibraryAdapter = {
    async list(w, o) {
      authorize(w);
      o.signal?.throwIfAborted();
      return page(
        [...rooms.values()]
          .filter(
            (r) => !o.sessionId || r.state.scope.sessionId === o.sessionId,
          )
          .flatMap((r) =>
            r.state.artifacts.map((a) => ({
              ...a,
              scope: { ...r.state.scope },
              createdAt: r.log.find(
                (e) => e.type === "artifact.upsert" && e.data.id === a.id,
              )!.timestamp,
            })),
          )
          .filter((a) =>
            a.title.toLowerCase().includes(o.query?.toLowerCase() ?? ""),
          ),
        o,
      );
    },
    async get(s, id, signal) {
      authorize(s);
      signal?.throwIfAborted();
      const r = room(s),
        a = r.state.artifacts.find((a) => a.id === id);
      if (!a) throw Error("Arquivo indisponível");
      return {
        artifact: {
          ...a,
          scope: { ...s },
          createdAt: r.log.find(
            (e) => e.type === "artifact.upsert" && e.data.id === id,
          )!.timestamp,
        },
        canCopy: true,
        canDownload: true,
        content: r.files.get(id),
      };
    },
  };
  return {
    adapter,
    directory,
    library,
    advance,
    seedExamples(
      examples?: readonly (readonly [string, string, string, string])[],
    ) {
      for (const [sessionId, title, prompt, answer] of examples ?? [
        [
          "notes",
          "Entrevistas de campo",
          "Qual gargalo apareceu nas entrevistas?",
          "A revisão depende de uma única pessoa. O time Norte começou a registrar os pedidos na semana passada.",
        ],
        [
          "brief",
          "Roteiro de pesquisa",
          "O que precisamos perguntar às equipes?",
          "Pergunte o que acontece entre o fim da análise e a aprovação. Peça um exemplo recente antes de comparar os tempos.",
        ],
      ]) {
        const r = room({ ...workspace, sessionId }, title);
        if (r.state.messages.length) continue;
        emit(r, {
          type: "message.upsert",
          data: { id: "q", role: "user", text: prompt, complete: true },
        });
        emit(r, {
          type: "message.upsert",
          data: { id: "a", role: "assistant", text: answer, complete: true },
        });
      }
    },
    configure(disabled: Capability[]) {
      options.disabled = [...disabled];
      const data = runtimeCapabilities(disabled);
      for (const r of rooms.values())
        emit(r, { type: "capabilities.changed", data });
    },
    setCapabilities: (s: Scope, keys: Capability[]) =>
      emit(room(s), {
        type: "capabilities.changed",
        data: capabilities("mock", keys),
      }),
  };
}
