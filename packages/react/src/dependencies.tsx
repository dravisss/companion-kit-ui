"use client";
import { useKitCopy } from "./locale";

import { useId, useRef, useState } from "react";
import {
  ArrowDown,
  ArrowRight,
  Check,
  ChevronLeft,
  ChevronRight,
  CircleCheck,
  CircleDashed,
  CircleDot,
  CirclePause,
  GitBranch,
  List,
  LockKeyhole,
  TriangleAlert,
  UnlockKeyhole,
} from "lucide-react";
import type { WorkStatus } from "./work";
import "./dependencies.css";

export type DependencyTask = {
  id: string;
  title: string;
  status: WorkStatus;
  dependsOn?: readonly string[];
  owner?: string;
  detail?: string;
};
export type DependencyPresentation = "graph" | "list";
export interface DependencyMapProps {
  demo?: boolean;
  tasks?: readonly DependencyTask[];
  presentation?: DependencyPresentation;
  defaultPresentation?: DependencyPresentation;
  onPresentationChange?: (mode: DependencyPresentation) => void;
  selectedId?: string;
  onSelect?: (task: DependencyTask) => void;
  onComplete?: (task: DependencyTask) => void | Promise<void>;
  className?: string;
}
export type DependencyState = {
  ready: boolean;
  blockedBy: string[];
  issue?: string;
  unlocks: string[];
};
const sample: DependencyTask[] = [
  {
    id: "interviews",
    title: "Conferir entrevistas",
    owner: "Lia",
    status: "completed",
  },
  {
    id: "cost",
    title: "Validar orçamento",
    owner: "Tomás",
    status: "running",
    detail: "Conferir a estimativa com o financeiro.",
  },
  {
    id: "pilot",
    title: "Preparar o piloto",
    owner: "Noa",
    status: "queued",
    dependsOn: ["interviews", "cost"],
    detail: "Reunir o plano, as pessoas e os custos em uma proposta.",
  },
  {
    id: "invite",
    title: "Convidar as equipes",
    owner: "Caio",
    status: "queued",
    dependsOn: ["pilot"],
  },
  {
    id: "calendar",
    title: "Reservar as salas",
    owner: "Lia",
    status: "queued",
    dependsOn: ["pilot"],
  },
];
const prerequisites = (task: DependencyTask) =>
  Array.from(
    new Set<string>(Array.isArray(task.dependsOn) ? task.dependsOn : []),
  );
const canFinish = (task: DependencyTask) =>
  task.status === "running" || task.status === "queued";
const newState = (): DependencyState => ({
  ready: false,
  blockedBy: [],
  unlocks: [],
});

// Topological traversal propagates broken and unfinished prerequisites. Cycles never recurse.
function analyse(tasks: readonly DependencyTask[]) {
  const byId = new Map<string, DependencyTask>(),
    states = new Map<string, DependencyState>();
  const followers = new Map<string, string[]>(),
    incoming = new Map<string, number>();
  const queue: string[] = [];
  for (const task of tasks) {
    const id = task.id;
    if (byId.has(id)) {
      states.get(id)!.issue = "Identificador repetido. Revise os vínculos.";
      continue;
    }
    byId.set(id, task);
    const state = newState();
    if (!id?.trim()) state.issue = "Identificador ausente.";
    else if (!task.title?.trim())
      state.issue = "O título desta tarefa está ausente.";
    else if (!Object.hasOwn(labels, task.status))
      state.issue = "Estado de tarefa ausente ou inválido.";
    else if (task.dependsOn !== undefined && !Array.isArray(task.dependsOn))
      state.issue = "Vínculos inválidos.";
    states.set(id, state);
  }
  for (const [id, task] of byId) {
    const state = states.get(id)!;
    let count = 0;
    for (const ref of prerequisites(task)) {
      if (!byId.has(ref)) {
        state.issue ??=
          "Dependência ausente: " + (ref || "sem identificador") + ".";
        state.blockedBy.push(ref);
        continue;
      }
      const rows = followers.get(ref) ?? [];
      rows.push(id);
      followers.set(ref, rows);
      count++;
    }
    incoming.set(id, count);
    if (count === 0) queue.push(id);
  }
  for (let i = 0; i < queue.length; i++) {
    const id = queue[i],
      state = states.get(id)!,
      task = byId.get(id)!;
    for (const ref of prerequisites(task)) {
      if (!byId.has(ref)) continue;
      const input = states.get(ref)!;
      if (input.issue) state.issue ??= "Há uma dependência inválida na cadeia.";
      if (
        input.issue ||
        input.blockedBy.length ||
        byId.get(ref)!.status !== "completed"
      )
        state.blockedBy.push(ref);
    }
    if (task.status === "completed" && state.blockedBy.length)
      state.issue ??= "Conclusão registrada com requisitos em aberto.";
    state.ready = canFinish(task) && !state.issue && !state.blockedBy.length;
    for (const next of followers.get(id) ?? []) {
      const left = incoming.get(next)! - 1;
      incoming.set(next, left);
      if (!left) queue.push(next);
    }
  }
  for (const [id, left] of incoming)
    if (left) {
      const state = states.get(id)!;
      state.issue ??= "Há um ciclo nesta cadeia. Revise os vínculos.";
      state.blockedBy = prerequisites(byId.get(id)!);
    }
  for (const [id, state] of states) {
    if (!state.ready) continue;
    state.unlocks = (followers.get(id) ?? []).filter((next) => {
      const other = states.get(next)!;
      return (
        !other.issue &&
        canFinish(byId.get(next)!) &&
        other.blockedBy.length === 1 &&
        other.blockedBy[0] === id
      );
    });
  }
  return { byId, states, followers };
}
export function dependencyState(
  tasks: readonly DependencyTask[],
  id: string,
): DependencyState {
  return (
    analyse(tasks).states.get(id) ?? { ...newState(), issue: "Tarefa ausente." }
  );
}
const labels: Record<WorkStatus, string> = {
  running: "Em curso",
  completed: "Concluída",
  queued: "Disponível",
  waiting: "Em espera",
  failed: "Falhou",
  cancelled: "Cancelada",
  unknown: "Sem estado",
};
function Badge({
  task,
  state,
}: {
  task: DependencyTask;
  state: DependencyState;
}) {
  const trUI = useKitCopy();
  const invalid = !!state.issue;
  const done = task.status === "completed" && !invalid;
  const blocked = !!state.blockedBy.length && !invalid;
  const Icon = invalid
    ? TriangleAlert
    : done
      ? CircleCheck
      : blocked
        ? LockKeyhole
        : task.status === "running"
          ? CircleDot
          : state.ready
            ? UnlockKeyhole
            : task.status === "waiting"
              ? CirclePause
              : CircleDashed;
  return (
    <span
      className="ck-deps-badge"
      data-tone={
        invalid
          ? "warning"
          : done
            ? "done"
            : blocked
              ? "held"
              : state.ready
                ? "ready"
                : "idle"
      }
    >
      <Icon size={14} aria-hidden />
      {trUI.label(
        invalid
          ? "Revisar"
          : done
            ? "Concluída"
            : blocked
              ? "Bloqueada"
              : (labels[task.status] ?? "Sem estado"),
      )}
    </span>
  );
}
export function DependencyMap(props: DependencyMapProps = {}) {
  const trUI = useKitCopy();
  const [demo, setDemo] = useState(sample);
  const simulated = props.demo === true && props.tasks === undefined;
  const tasks = props.tasks ?? (simulated ? demo : []);
  const { byId, states, followers } = analyse(tasks);
  const rows = [...byId.values()];
  const [view, setView] = useState<DependencyPresentation>(
    props.defaultPresentation ?? "graph",
  );
  const presentation = props.presentation ?? view;
  const [picked, pick] = useState<{ id: string; side: "before" | "after" }>();
  const [collapsed, collapse] = useState<string>();
  const fallback =
    rows.find((t) => states.get(t.id)!.issue) ??
    rows.find((t) => states.get(t.id)!.blockedBy.length) ??
    rows.find((t) => states.get(t.id)!.ready) ??
    rows[0];
  const current =
    byId.get(props.selectedId ?? picked?.id ?? (simulated ? "pilot" : "")) ??
    fallback;
  const [origin, remember] = useState<string>();
  const initial = origin ? byId.get(origin) : undefined;
  // One shortest path per blocker. Traversing the graph once also bounds cyclic data.
  const paths: string[][] = [];
  if (current && presentation === "graph") {
    const pending = [current.id];
    const parent = new Map<string, string | null>([[current.id, null]]);
    for (let i = 0; i < pending.length; i++) {
      const id = pending[i]!;
      const links = states.get(id)?.blockedBy ?? [];
      if (!links.length && id !== current.id) {
        const path: string[] = [];
        for (
          let cursor: string | null | undefined = id;
          cursor && cursor !== current.id;
          cursor = parent.get(cursor)
        )
          path.push(cursor);
        if (path.length > 1) paths.push(path.reverse());
      }
      for (const link of links)
        if (!parent.has(link)) {
          parent.set(link, id);
          pending.push(link);
        }
    }
  }
  const index = rows.indexOf(current);
  const [busy, setBusy] = useState<string>(),
    [error, fail] = useState<string>(),
    [announcement, announce] = useState("");
  const lock = useRef(false);
  const heading = useRef<HTMLDivElement>(null);
  const rootId = useId();
  function select(task: DependencyTask, restore = false) {
    collapse(undefined);
    const before =
      current &&
      (prerequisites(current).includes(task.id) ||
        (!prerequisites(task).includes(current.id) &&
          rows.indexOf(task) < index));
    pick({ id: task.id, side: before ? "before" : "after" });
    props.onSelect?.(task);
    if (restore || presentation === "list")
      requestAnimationFrame(() => {
        const panel = heading.current;
        if (restore) panel?.focus({ preventScroll: true });
        panel?.scrollIntoView({ block: "nearest", inline: "nearest" });
      });
  }
  async function complete(task: DependencyTask) {
    const info = states.get(task.id);
    if (!info?.ready || lock.current || (!simulated && !props.onComplete))
      return;
    lock.current = true;
    setBusy(task.id);
    fail(undefined);
    announce("");
    try {
      if (simulated) {
        setDemo((old) =>
          old.map((t) =>
            t.id === task.id ? { ...t, status: "completed" } : t,
          ),
        );
        announce(
          info.unlocks.length
            ? (info.unlocks.length === 1
                ? "Tarefa liberada · "
                : "Tarefas liberadas · ") +
                info.unlocks.map((id) => byId.get(id)?.title).join(", ") +
                "."
            : task.title + " foi concluída.",
        );
      } else await props.onComplete?.(task);
    } catch {
      fail(task.id);
    } finally {
      lock.current = false;
      setBusy(undefined);
      requestAnimationFrame(() => {
        if (
          heading.current &&
          heading.current.ownerDocument.activeElement ===
            heading.current.ownerDocument.body
        )
          heading.current.focus({ preventScroll: true });
      });
    }
  }
  function target(id: string) {
    const task = byId.get(id);
    if (!task)
      return (
        <span className="ck-deps-missing" key={id}>
          <TriangleAlert size={15} />
          {trUI.sample(id || "Sem identificador")}
        </span>
      );
    return (
      <button
        type="button"
        key={id}
        className="ck-deps-node"
        onClick={(e) => select(task, e.detail === 0)}
      >
        <span className="ck-deps-node-copy">
          <b>{trUI.sample(task.title || task.id || "Sem título")}</b>
          <Badge task={task} state={states.get(id)!} />
        </span>
        <ChevronRight size={15} />
      </button>
    );
  }
  function inspector(task: DependencyTask) {
    const state = states.get(task.id)!;
    const before = prerequisites(task),
      after = followers.get(task.id) ?? [];
    return (
      <div className="ck-deps-flow">
        <div className="ck-deps-group">
          <span className="ck-deps-label">
            {trUI("Depende de")} <b>{before.length}</b>
          </span>
          {before.length ? (
            before.map(target)
          ) : (
            <small>{trUI("Sem pré-requisitos.")}</small>
          )}
        </div>
        <ArrowRight className="ck-deps-arrow" size={16} aria-hidden />
        <ArrowDown className="ck-deps-down" size={16} aria-hidden />
        <div
          className="ck-deps-current"
          tabIndex={-1}
          ref={heading}
          role="group"
          aria-label={trUI.label(task.title || "Tarefa selecionada")}
        >
          <div className="ck-deps-owner">
            <Badge task={task} state={state} />
            {task.owner && <small>{trUI.sample(task.owner)}</small>}
          </div>
          <strong
            key={task.id}
            data-arrival={picked?.id === task.id ? picked.side : undefined}
          >
            {trUI.sample(task.title || task.id || "Sem título")}
          </strong>
          {task.detail && <p>{trUI.sample(task.detail)}</p>}
          {state.issue ? (
            <p className="ck-deps-problem">{trUI.sample(state.issue)}</p>
          ) : state.blockedBy.length ? (
            <small>
              {trUI("Falta concluir")} {state.blockedBy.length}{" "}
              {trUI.label(state.blockedBy.length === 1 ? "tarefa" : "tarefas")}.
            </small>
          ) : (
            state.unlocks.length > 0 && (
              <small>
                {trUI("Ao concluir, libera")} {state.unlocks.length}{" "}
                {trUI.label(state.unlocks.length === 1 ? "tarefa" : "tarefas")}.
              </small>
            )
          )}
          {state.ready && (simulated || props.onComplete) && (
            <button
              type="button"
              className="ck-deps-finish"
              disabled={busy !== undefined}
              onClick={() => void complete(task)}
            >
              <Check size={15} />
              {trUI.label(busy === task.id ? "Concluindo…" : "Concluir tarefa")}
            </button>
          )}
          {error === task.id && (
            <small role="alert">
              {trUI("Não foi possível concluir. Tente novamente.")}
            </small>
          )}
        </div>
        <ArrowRight className="ck-deps-arrow" size={16} aria-hidden />
        <ArrowDown className="ck-deps-down" size={16} aria-hidden />
        <div className="ck-deps-group">
          <span className="ck-deps-label">
            {trUI("Dependem desta")} <b>{after.length}</b>
          </span>
          {after.length ? (
            after.map(target)
          ) : (
            <small>{trUI("Fim deste caminho.")}</small>
          )}
        </div>
      </div>
    );
  }
  const available = rows.filter((t) => states.get(t.id)!.ready).length;
  const issues = rows.filter((t) => states.get(t.id)!.issue).length;
  return (
    <section
      className={"ck-deps " + (props.className ?? "")}
      aria-label={trUI("Dependências de tarefas")}
      data-presentation={presentation}
    >
      <header className="ck-deps-top">
        <div>
          <strong>{trUI("Dependências")}</strong>
          <small>
            {available}{" "}
            {trUI.label(available === 1 ? "disponível" : "disponíveis")} ·{" "}
            {rows.length} {trUI.label(rows.length === 1 ? "tarefa" : "tarefas")}
            {trUI.sample(simulated && " · Simulação")}
          </small>
        </div>
        <div
          role="group"
          aria-label={trUI("Apresentação")}
          className="ck-deps-toggle"
        >
          {(["graph", "list"] as const).map((key) => (
            <button
              type="button"
              key={key}
              aria-pressed={presentation === key}
              onClick={() => {
                collapse(undefined);
                setView(key);
                props.onPresentationChange?.(key);
              }}
            >
              {key === "graph" ? <GitBranch size={14} /> : <List size={14} />}{" "}
              {trUI.label(key === "graph" ? "Caminho" : "Lista")}
            </button>
          ))}
        </div>
      </header>
      {issues > 0 && (
        <div role="status" className="ck-deps-problem">
          {issues}{" "}
          {trUI.label(issues === 1 ? "tarefa precisa" : "tarefas precisam")}{" "}
          {trUI("de revisão.")}
        </div>
      )}
      {!current ? (
        <p>{trUI("Nenhuma tarefa para mostrar.")}</p>
      ) : presentation === "graph" ? (
        <>
          <div className="ck-deps-pager">
            <button
              type="button"
              title={trUI("Tarefa anterior")}
              aria-label={trUI("Tarefa anterior")}
              disabled={index <= 0}
              onClick={() => select(rows[index - 1])}
            >
              <ChevronLeft size={16} />
            </button>
            <span>
              {index + 1} / {rows.length}
            </span>
            <button
              type="button"
              title={trUI("Próxima tarefa")}
              aria-label={trUI("Próxima tarefa")}
              disabled={index >= rows.length - 1}
              onClick={() => select(rows[index + 1])}
            >
              <ChevronRight size={16} />
            </button>
          </div>
          {initial && initial.id !== current.id && (
            <button
              className="ck-deps-return"
              type="button"
              onClick={() => {
                remember(undefined);
                select(initial, true);
              }}
            >
              <ChevronLeft size={14} />
              {trUI("Voltar a")} {trUI.sample(initial.title)}
            </button>
          )}
          {paths.length > 0 && (
            <div className="ck-deps-paths">
              <small>{trUI("Origem dos bloqueios")}</small>
              {paths.map((path) => (
                <div key={path[path.length - 1]}>
                  {path.map((key, index) => {
                    const node = byId.get(key);
                    return (
                      <span key={key}>
                        {index > 0 && <ChevronRight size={13} aria-hidden />}
                        {node ? (
                          <button
                            type="button"
                            onClick={() => {
                              if (!initial || initial === current)
                                remember(current.id);
                              select(node, true);
                            }}
                          >
                            {trUI.sample(node.title)}
                          </button>
                        ) : (
                          <small>
                            {key} {trUI("ausente")}
                          </small>
                        )}
                      </span>
                    );
                  })}
                </div>
              ))}
            </div>
          )}
          {inspector(current)}
        </>
      ) : (
        <div className="ck-deps-list">
          {rows.map((task) => {
            const state = states.get(task.id)!,
              open = task === current && collapsed !== task.id;
            return (
              <div key={task.id} className="ck-deps-entry">
                <button
                  className="ck-deps-row"
                  type="button"
                  aria-expanded={open}
                  aria-controls={open ? rootId : undefined}
                  onClick={() => (open ? collapse(task.id) : select(task))}
                >
                  <span>
                    <b>{trUI.sample(task.title || task.id || "Sem título")}</b>
                    <small>
                      {state.issue ??
                        (state.blockedBy.length
                          ? "Aguarda " +
                            state.blockedBy
                              .map((id) => byId.get(id)?.title ?? id)
                              .join(", ")
                          : state.unlocks.length
                            ? "Libera " +
                              state.unlocks
                                .map((id) => byId.get(id)?.title)
                                .join(", ")
                            : task.owner)}
                    </small>
                  </span>
                  <Badge task={task} state={state} />
                  <ChevronRight size={15} />
                </button>
                {open && <div id={rootId}>{inspector(task)}</div>}
              </div>
            );
          })}
        </div>
      )}
      <div className="ck-deps-note" role="status">
        {trUI.sample(announcement)}
      </div>
    </section>
  );
}
