"use client";
import { useKitCopy } from "./locale";

import { useId, useRef, useState, type ReactNode } from "react";
import {
  ArrowUpRight,
  ArrowUp,
  ArrowDown,
  Check,
  ChevronDown,
  ChevronRight,
  CircleCheck,
  CircleDashed,
  CircleDot,
  CirclePause,
  CircleX,
  Clock3,
  Columns3,
  CornerDownRight,
  GitFork,
  List,
  Minus,
  Network,
  Pin,
  RotateCcw,
  Target,
  TriangleAlert,
  X,
  type LucideIcon,
} from "lucide-react";
import { ProceduralMascot, type CharacterId } from "./characters";
import type { WorkAgent, WorkTask, WorkStatus } from "./work";
import "./mission-map.css";

export type MissionView = "tree" | "board" | "list";
export type MissionTask = WorkTask & { priority?: "high" | "normal" | "low" };
export type MissionAgent = WorkAgent & { character?: CharacterId };
export interface MissionGoal {
  id: string;
  runId?: string;
  title: string;
  description?: string;
  criteria?: readonly (
    | string
    | {
        label: string;
        state: "pending" | "verified" | "failed";
        evidence?: ReactNode;
      }
  )[];
  status?: WorkStatus;
}
type Data = {
  goal?: MissionGoal;
  tasks?: readonly MissionTask[];
  agents?: readonly MissionAgent[];
  className?: string;
};
export interface GoalCardProps extends Data {
  demo?: boolean;
  onOpen?: (goal: MissionGoal) => void;
}
export interface MissionMapProps extends Data {
  demo?: boolean;
  view?: MissionView;
  defaultView?: MissionView;
  onViewChange?: (view: MissionView) => void;
  selectedId?: string | null;
  selectedRunId?: string;
  onSelect?: (task: MissionTask | null) => void;
  onMove?: (task: MissionTask, status: WorkStatus) => void | Promise<void>;
  renderDetail?: (task: MissionTask) => ReactNode;
}
const progressFormat = new Intl.NumberFormat("pt-BR", {
  style: "percent",
  maximumFractionDigits: 1,
});
const runId = "piloto";
const exampleGoal: MissionGoal = {
  id: "jornada",
  runId,
  title: "Escolher onde testar a semana de quatro dias",
  description:
    "Comparar duas equipes e propor um piloto de seis semanas sem reduzir a cobertura do atendimento.",
  criteria: [
    {
      label: "Comparar demanda e capacidade por turno.",
      state: "verified",
      evidence: "Escala de atendimento · semana 12",
    },
    {
      label: "Nomear uma equipe, um responsável e uma data de revisão.",
      state: "pending",
    },
  ],
};
const exampleAgents: MissionAgent[] = [
  {
    id: "lead",
    runId,
    name: "Lia",
    character: "sprout",
    status: "running",
    activity: "Coordenar o piloto",
  },
  {
    id: "field",
    runId,
    name: "Caio",
    character: "bot",
    parentAgentId: "lead",
    status: "running",
    activity: "Pesquisa de campo",
  },
  {
    id: "time",
    runId,
    name: "Noa",
    character: "mushroom",
    parentAgentId: "lead",
    status: "waiting",
    activity: "Escalas e capacidade",
  },
];
const examples: MissionTask[] = [
  {
    id: "brief",
    runId,
    agentId: "lead",
    title: "Definir critérios do piloto",
    status: "completed",
    result: "Cobertura diária de oito horas e uma revisão na sexta semana.",
  },
  {
    id: "proposal",
    runId,
    agentId: "lead",
    title: "Recomendar uma equipe",
    status: "queued",
    priority: "high",
    detail:
      "Comparar a cobertura das equipes Norte e Sul e justificar a escolha.",
  },
  {
    id: "collect",
    runId,
    agentId: "field",
    title: "Reunir entrevistas",
    status: "completed",
    result: "Oito relatos, quatro de cada equipe.",
  },
  {
    id: "compare",
    runId,
    agentId: "field",
    parentTaskId: "collect",
    title: "Cruzar os relatos por turno",
    status: "running",
    progress: 0.62,
    priority: "high",
    detail: "Separar conflitos de horário recorrentes de casos isolados.",
  },
  {
    id: "calendar",
    runId,
    agentId: "time",
    title: "Confirmar a escala de sexta",
    status: "waiting",
    priority: "high",
    detail:
      "Falta a escala da equipe Sul para calcular a cobertura das 16h às 18h.",
  },
  {
    id: "coverage",
    runId,
    agentId: "time",
    title: "Simular a cobertura semanal",
    status: "queued",
    priority: "normal",
    detail:
      "Cruzar os casos por hora com o número de pessoas disponíveis por turno.",
  },
];
const statusInfo: Record<WorkStatus, [string, LucideIcon]> = {
  queued: ["Na fila", Clock3],
  running: ["Em curso", CircleDot],
  waiting: ["Em espera", CirclePause],
  completed: ["Concluída", CircleCheck],
  failed: ["Falhou", TriangleAlert],
  cancelled: ["Cancelada", CircleX],
  unknown: ["Sem estado", CircleDashed],
};
const actions: Partial<Record<WorkStatus, [string, WorkStatus]>> = {
  queued: ["Iniciar", "running"],
  running: ["Concluir", "completed"],
  completed: ["Reabrir", "queued"],
  failed: ["Tentar de novo", "queued"],
  waiting: ["Retomar", "running"],
  cancelled: ["Reabrir", "queued"],
};
const views: [MissionView, string, LucideIcon][] = [
  ["tree", "Árvore", Network],
  ["board", "Quadro", Columns3],
  ["list", "Lista", List],
];
const priorities = {
  high: ["Alta", ArrowUp],
  normal: ["Normal", Minus],
  low: ["Baixa", ArrowDown],
} as const;
const uid = (item: { runId: string; id: string }) =>
  JSON.stringify([item.runId, item.id]);
const ownerOf = (task: MissionTask, agents: readonly MissionAgent[]) =>
  agents.find((a) => a.runId === task.runId && a.id === task.agentId);
function dataFor({ goal, tasks, agents }: Data, showDemo: boolean) {
  const demo =
    showDemo &&
    goal === undefined &&
    tasks === undefined &&
    agents === undefined;
  const scope = goal?.runId;
  return {
    demo,
    goal:
      goal ??
      (demo
        ? exampleGoal
        : ({ id: "overview", title: "Visão do trabalho" } as MissionGoal)),
    tasks: (tasks ?? (demo ? examples : [])).filter(
      (t) => scope === undefined || t.runId === scope,
    ),
    agents: (agents ?? (demo ? exampleAgents : [])).filter(
      (a) => scope === undefined || a.runId === scope,
    ),
  };
}
function State({ status }: { status: WorkStatus }) {
  const trUI = useKitCopy();
  const [label, Icon] = statusInfo[status];
  return (
    <span className="ck-mm-state" data-state={status}>
      <Icon size={14} aria-hidden />
      {trUI.sample(label)}
    </span>
  );
}
function Face({ agent }: { agent: MissionAgent }) {
  return (
    <span className="ck-mm-face" aria-hidden>
      {agent.character ? (
        <ProceduralMascot
          character={agent.character}
          size={28}
          decorative
          paused
          state="idle"
        />
      ) : (
        agent.name.trim().slice(0, 1).toUpperCase()
      )}
    </span>
  );
}
function Goal({
  goal,
  tasks,
  agents,
  onOpen,
  map,
}: Required<Pick<Data, "goal" | "tasks" | "agents">> &
  Pick<GoalCardProps, "onOpen"> & {
    map?: { expanded: boolean; toggle: () => void; controls: string };
  }) {
  const trUI = useKitCopy();
  const [open, set] = useState(false);
  const id = useId();
  const done = tasks.filter((t) => t.status === "completed").length;
  const needsAction = tasks.filter(
    (t) => t.status === "waiting" || t.status === "failed",
  );
  const held = needsAction.length;
  const unchecked =
    goal.criteria?.filter(
      (c) => typeof c !== "string" && c.state !== "verified",
    ).length ?? 0;
  const expandable = !!(
    goal.description ||
    goal.criteria?.length ||
    agents.length ||
    held
  );
  const detailsLabel = open ? "Recolher objetivo" : "Detalhar objetivo";
  const label = map
    ? map.expanded
      ? "Recolher mapa"
      : "Expandir mapa"
    : detailsLabel;
  return (
    <header className="ck-mm-goal">
      <div className="ck-mm-kicker" hidden={map?.expanded === false}>
        {map && expandable ? (
          <button
            type="button"
            aria-label={trUI.label(detailsLabel)}
            title={trUI.label(detailsLabel)}
            aria-expanded={open}
            aria-controls={id}
            onClick={() => set(!open)}
          >
            <Target size={16} aria-hidden /> {trUI("Objetivo")}{" "}
            <ChevronDown size={14} />
          </button>
        ) : (
          <>
            <Target size={16} aria-hidden /> {trUI("Objetivo")}
          </>
        )}
        {goal.status && <State status={goal.status} />}
      </div>
      <div className="ck-mm-title">
        <strong>{trUI.sample(goal.title)}</strong>
        {(map || expandable) && (
          <button
            type="button"
            aria-label={trUI.label(label)}
            title={trUI.label(label)}
            aria-expanded={map?.expanded ?? open}
            aria-controls={map?.controls ?? id}
            onClick={map?.toggle ?? (() => set(!open))}
          >
            <ChevronDown size={18} />
          </button>
        )}
      </div>
      <div
        id={id}
        hidden={!open || map?.expanded === false}
        className="ck-mm-brief"
      >
        {goal.description && <p>{trUI.sample(goal.description)}</p>}
        {!!goal.criteria?.length && (
          <>
            <strong>{trUI("Critérios de conclusão")}</strong>
            <ul>
              {goal.criteria.map((v, i) => (
                <li key={i}>
                  {typeof v === "string" ? (
                    v
                  ) : (
                    <>
                      {trUI.sample(v.label)}
                      <small className="ck-mm-criterion" data-state={v.state}>
                        {trUI.label(
                          v.state === "verified"
                            ? "Validado"
                            : v.state === "failed"
                              ? "Não atendido"
                              : "A validar",
                        )}
                        {v.evidence != null && (
                          <> · {trUI.sample(v.evidence)}</>
                        )}
                      </small>
                    </>
                  )}
                </li>
              ))}
            </ul>
          </>
        )}
        {held > 0 && (
          <div className="ck-mm-blocks">
            <strong>{trUI("Pendências")}</strong>
            {needsAction.map((t) => (
              <div key={uid(t)}>
                <b>{trUI.sample(t.title)}</b>
                <small>
                  {[
                    ownerOf(t, agents)?.name ?? t.agentName,
                    t.error ?? t.detail ?? statusInfo[t.status][0],
                  ]
                    .filter(Boolean)
                    .join(" · ")}
                </small>
              </div>
            ))}
          </div>
        )}
        {!!agents.length && (
          <div className="ck-mm-crew">
            {agents.map((a) => (
              <span key={uid(a)}>
                <Face agent={a} />
                {trUI.sample(a.name)}
              </span>
            ))}
          </div>
        )}
      </div>
      {tasks.length > 0 ? (
        <>
          <div className="ck-mm-strip" aria-hidden>
            {tasks.map((t) => (
              <i key={uid(t)} data-state={t.status} />
            ))}
          </div>
          <div className="ck-mm-metrics">
            <span>
              <b>
                {done} {trUI("de")} {tasks.length}
              </b>{" "}
              {trUI.label(
                tasks.length === 1 ? "tarefa concluída" : "tarefas concluídas",
              )}
            </span>
            {unchecked > 0 && (
              <span className="ck-mm-hold">
                {unchecked}{" "}
                {trUI.label(
                  unchecked === 1 ? "critério pendente" : "critérios pendentes",
                )}
              </span>
            )}
            {held > 0 && (
              <span className="ck-mm-hold">
                <CirclePause size={14} />
                {held} {trUI.label(held === 1 ? "pendência" : "pendências")}
              </span>
            )}
          </div>
        </>
      ) : (
        <p className="ck-mm-empty">{trUI("Nenhuma tarefa vinculada.")}</p>
      )}
      {onOpen && (
        <button
          className="ck-mm-link"
          type="button"
          onClick={() => onOpen(goal)}
        >
          {trUI("Abrir missão")} <ArrowUpRight size={15} />
        </button>
      )}
    </header>
  );
}
export function GoalCard(props: GoalCardProps = {}) {
  const trUI = useKitCopy();
  const data = dataFor(props, props.demo === true);
  if (data.demo) {
    data.tasks = data.tasks.map((t) => ({
      ...t,
      status: "completed",
      error: undefined,
      progress: 1,
    }));
    data.agents = data.agents.map((a) => ({
      ...a,
      status: "completed",
      error: undefined,
      activity: undefined,
    }));
  }
  return (
    <section
      aria-label={trUI("Objetivo")}
      className={"ck-mm ck-mm-card " + (props.className ?? "")}
    >
      <Goal {...data} key={data.goal.id} onOpen={props.onOpen} />
    </section>
  );
}

// Preserve siblings in source order. A detached or cyclic branch remains reachable.
function flatten<T extends { runId: string; id: string }>(
  rows: readonly T[],
  parent: (row: T) => string | undefined,
) {
  const all = new Set(rows.map(uid)),
    seen = new Set<string>(),
    ordered: { row: T; depth: number }[] = [];
  const children = new Map<string, T[]>(),
    roots: T[] = [];
  for (const row of rows) {
    const pid = parent(row),
      key = JSON.stringify([row.runId, pid]);
    if (!pid || !all.has(key)) roots.push(row);
    else {
      const group = children.get(key) ?? [];
      group.push(row);
      children.set(key, group);
    }
  }
  for (const row of [...roots, ...rows]) {
    const stack = [{ row, depth: 0 }];
    while (stack.length) {
      const entry = stack.pop()!,
        key = uid(entry.row);
      if (seen.has(key)) continue;
      seen.add(key);
      ordered.push(entry);
      const next = children.get(key) ?? [];
      for (let i = next.length - 1; i >= 0; i--)
        stack.push({ row: next[i], depth: entry.depth + 1 });
    }
  }
  return ordered;
}
const lanes: [string, WorkStatus[]][] = [
  ["A fazer", ["queued", "unknown"]],
  ["Em curso", ["running"]],
  ["Atenção", ["waiting", "failed"]],
  ["Concluídas", ["completed"]],
  ["Canceladas", ["cancelled"]],
];
function Mission({
  data,
  options,
}: {
  data: ReturnType<typeof dataFor>;
  options: MissionMapProps;
}) {
  const trUI = useKitCopy();
  const { goal, demo } = data;
  const [local, update] = useState(data.tasks);
  const tasks = demo ? local : data.tasks;
  const agents = demo
    ? data.agents.map((agent) => {
        const owned = tasks.filter((t) => t.agentId === agent.id);
        const status: WorkStatus = owned.every((t) => t.status === "completed")
          ? "completed"
          : owned.some((t) => t.status === "waiting")
            ? "waiting"
            : owned.some((t) => t.status === "running")
              ? "running"
              : "queued";
        return { ...agent, status };
      })
    : data.agents;
  const [mode, change] = useState(options.defaultView ?? "tree");
  const view = options.view ?? mode;
  const [active, select] = useState<string | null>(null);
  const candidates = tasks.filter(
    (t) =>
      t.id === options.selectedId &&
      (options.selectedRunId === undefined ||
        t.runId === options.selectedRunId),
  );
  const selected =
    options.selectedId === undefined
      ? active
      : candidates.length === 1
        ? uid(candidates[0]!)
        : candidates.some((t) => uid(t) === active)
          ? active
          : null;
  const [expanded, setExpanded] = useState(true);
  const [folded, fold] = useState<string[]>([]);
  const [attention, filter] = useState(false);
  const [pending, setPending] = useState<string>();
  const [failure, fail] = useState<string>();
  const focusView = useRef<HTMLDivElement>(null);
  const id = useId();
  const shown = tasks.filter(
    (t) =>
      !attention ||
      t.status === "failed" ||
      t.status === "waiting" ||
      (t.priority === "high" && !["cancelled", "completed"].includes(t.status)),
  );
  const selectedTask = shown.find((t) => uid(t) === selected);
  function choose(t: MissionTask | null) {
    select(t ? uid(t) : null);
    options.onSelect?.(t);
  }
  const tree = flatten(agents, (a) => a.parentAgentId);
  function visibleBranches() {
    // The flattened tree is in preorder. Skip descendants without changing their own folds.
    let hiddenBelow = Infinity;
    return tree.map(({ row, depth }) => {
      if (depth > hiddenBelow) return null;
      const node = branch(row, depth);
      hiddenBelow = node && folded.includes(uid(row)) ? depth : Infinity;
      return node;
    });
  }
  function switchTo(next: MissionView) {
    if (selectedTask) {
      const agent = ownerOf(selectedTask, agents);
      const path = new Set([agent ? uid(agent) : "unassigned"]);
      let index = tree.findIndex(({ row }) => path.has(uid(row)));
      let depth = tree[index]?.depth ?? 0;
      while (depth && index > 0) {
        const entry = tree[--index];
        if (entry.depth < depth) {
          path.add(uid(entry.row));
          depth = entry.depth;
        }
      }
      fold((v) => v.filter((k) => !path.has(k)));
    }
    change(next);
    options.onViewChange?.(next);
  }
  async function move(task: MissionTask, status: WorkStatus) {
    const key = uid(task);
    if (pending) return;
    fail(undefined);
    setPending(key);
    try {
      if (demo)
        update((old) =>
          old.map((t) =>
            uid(t) === key ? { ...t, status, progress: undefined } : t,
          ),
        );
      else await options.onMove?.(task, status);
    } catch {
      fail(key);
    } finally {
      setPending(undefined);
      requestAnimationFrame(() => {
        const toolbar = focusView.current;
        if (
          !toolbar ||
          toolbar.ownerDocument.activeElement !== toolbar.ownerDocument.body
        )
          return;
        const current = toolbar
          .closest(".ck-mm")
          ?.querySelector<HTMLButtonElement>(
            '.ck-mm-item[data-open="true"] .ck-mm-row',
          );
        const fallback = toolbar.querySelector<HTMLButtonElement>(
          "button[aria-pressed=true]",
        );
        (current ?? fallback)?.focus();
      });
    }
  }
  function item(t: MissionTask, depth = 0) {
    const key = uid(t),
      open = selected === key;
    const agent = ownerOf(t, agents),
      owner = agent?.name ?? t.agentName;
    const priority = t.priority ? priorities[t.priority] : undefined;
    const Icon = priority?.[1];
    const next = actions[t.status];
    const progress =
      t.status === "running" &&
      t.progress !== undefined &&
      Number.isFinite(t.progress) &&
      t.progress >= 0 &&
      t.progress <= 1
        ? t.progress
        : undefined;
    const progressLabel =
      progress === undefined
        ? ""
        : progress > 0.999 && progress < 1
          ? ">99,9%"
          : progress > 0 && progress < 0.001
            ? "<0,1%"
            : progressFormat.format(progress);
    const parent = tasks.find(
      (p) => p.runId === t.runId && p.id === t.parentTaskId,
    );
    const hasNotes = !!(
      t.detail ||
      (t.error && t.status === "failed") ||
      (t.result && t.status === "completed") ||
      parent ||
      agent?.model ||
      options.renderDetail ||
      progress !== undefined
    );
    return (
      <div
        key={key}
        className="ck-mm-item"
        data-open={open}
        data-state={t.status}
        style={
          depth ? { marginInlineStart: Math.min(depth, 3) * 13 } : undefined
        }
        onKeyDown={(e) => {
          if (e.key === "Escape" && open && !e.defaultPrevented) {
            e.preventDefault();
            e.stopPropagation();
            choose(null);
            e.currentTarget.querySelector("button")?.focus();
          }
        }}
      >
        <button
          type="button"
          className="ck-mm-row"
          aria-expanded={open}
          aria-controls={open ? id + "-detail" : undefined}
          onClick={() => choose(open ? null : t)}
        >
          <span className="ck-mm-name">
            {depth > 0 && <CornerDownRight size={14} aria-hidden />}
            <span>{trUI.sample(t.title)}</span>
          </span>
          <span className="ck-mm-meta">
            {view !== "tree" && (
              <span className="ck-mm-owner">
                {trUI.sample(owner ?? "Sem responsável")}
              </span>
            )}
            {priority && Icon && (
              <span className="ck-mm-priority" data-priority={t.priority}>
                <Icon size={13} strokeWidth={2.5} />
                {trUI.sample(priority[0])}
              </span>
            )}
            <State status={t.status} />
            {progress !== undefined && (
              <span className="ck-mm-percent">
                {trUI.sample(progressLabel)}
              </span>
            )}
          </span>
          <ChevronRight className="ck-mm-chevron" size={15} aria-hidden />
        </button>
        {open && (
          <div className="ck-mm-detail" id={id + "-detail"}>
            {parent && (
              <small>
                <GitFork size={13} />
                {trUI("Subtarefa de")} {trUI.sample(parent.title)}
              </small>
            )}
            {t.detail && <p>{trUI.sample(t.detail)}</p>}
            {t.status === "completed" && t.result && (
              <p>
                <b>{trUI("Resultado")}</b> · {trUI.sample(t.result)}
              </p>
            )}
            {t.error && t.status === "failed" && (
              <p className="ck-mm-hold">{trUI.sample(t.error)}</p>
            )}
            {progress !== undefined && (
              <progress
                max={1}
                value={progress}
                aria-valuetext={trUI.label(progressLabel)}
                aria-label={trUI.label("Progresso de " + t.title)}
              />
            )}
            {agent?.model && (
              <small>
                {trUI.sample(agent.name)} · {trUI.sample(agent.model)}
              </small>
            )}
            {view === "tree" && !agent && owner && hasNotes && (
              <small>{trUI.sample(owner)}</small>
            )}
            {!hasNotes && (
              <small>
                {trUI.sample(owner ?? "Sem responsável")} ·{" "}
                {trUI.sample(statusInfo[t.status][0])}
                {trUI.label(agent?.activity ? " · " + agent.activity : "")}
              </small>
            )}
            {trUI.sample(options.renderDetail?.(t))}
            {next && (demo || options.onMove) && (
              <div className="ck-mm-foot">
                <button
                  type="button"
                  className="ck-mm-action"
                  disabled={!!pending}
                  onClick={() => void move(t, next[1])}
                >
                  {next[1] === "completed" ? (
                    <Check size={14} />
                  ) : next[1] === "queued" ? (
                    <RotateCcw size={14} />
                  ) : (
                    <ArrowUpRight size={14} />
                  )}
                  {trUI.label(pending === key ? "Atualizando…" : next[0])}
                </button>
                {demo && <small>{trUI("Simulação local")}</small>}
              </div>
            )}
            {failure === key && (
              <small role="alert">
                {trUI("A tarefa não foi atualizada. Tente novamente.")}
              </small>
            )}
          </div>
        )}
      </div>
    );
  }
  function branch(agent?: MissionAgent, depth = 0) {
    const key = agent ? uid(agent) : "unassigned";
    const work = shown.filter((t) => {
      const found = ownerOf(t, agents);
      return agent ? found === agent : !found;
    });
    if (!work.length && (!agent || attention)) return null;
    const closed = folded.includes(key);
    const agentState =
      demo &&
      agent?.id === "lead" &&
      !tasks.every((t) => t.status === "completed")
        ? "running"
        : agent?.status;
    return (
      <div
        className="ck-mm-branch"
        key={key}
        data-indent={depth > 0}
        style={{ marginInlineStart: Math.min(depth, 3) * 16 }}
      >
        <button
          type="button"
          className="ck-mm-agent"
          aria-expanded={!closed}
          onClick={() =>
            fold((v) => (closed ? v.filter((k) => k !== key) : [...v, key]))
          }
        >
          {agent ? <Face agent={agent} /> : <Network size={20} />}
          <span className="ck-mm-identity">
            <b>{trUI.sample(agent?.name ?? "Sem agente vinculado")}</b>
            {!closed && agent?.activity && (
              <small>{trUI.sample(agent.activity)}</small>
            )}
          </span>
          {agentState && <State status={agentState} />}
          <span className="ck-mm-count">
            {work.filter((t) => t.status === "completed").length}/{work.length}
          </span>
          <ChevronDown size={15} aria-hidden />
        </button>
        {!closed && (
          <div className="ck-mm-leaves">
            {agent?.error && (
              <small className="ck-mm-hold">{trUI.sample(agent.error)}</small>
            )}
            {agent?.result && <small>{trUI.sample(agent.result)}</small>}
            {!work.length && <small>{trUI("Nenhuma tarefa vinculada.")}</small>}
            {work.map((t) => item(t))}
          </div>
        )}
      </div>
    );
  }
  return (
    <section
      className={"ck-mm " + (options.className ?? "")}
      aria-label={trUI("Mapa da missão")}
      data-expanded={expanded}
      data-view={view}
      data-example={demo}
    >
      <Goal
        goal={goal}
        tasks={tasks}
        agents={agents}
        map={{
          expanded,
          toggle: () => setExpanded(!expanded),
          controls: id + "-nav " + id + "-tasks",
        }}
      />
      {expanded && candidates.length > 1 && !selected && (
        <small role="status">{trUI("Selecione a execução da tarefa.")}</small>
      )}
      <div className="ck-mm-nav" hidden={!expanded} id={id + "-nav"}>
        <div
          className="ck-mm-views"
          role="group"
          aria-label={trUI("Organizar tarefas")}
          ref={focusView}
        >
          {views.map(([key, label, Icon]) => (
            <button
              type="button"
              key={key}
              title={trUI.label(label)}
              aria-label={trUI.label(label)}
              aria-pressed={view === key}
              onClick={() => switchTo(key)}
            >
              <Icon size={15} />
              <span>{trUI.sample(label)}</span>
            </button>
          ))}
        </div>
        <button
          type="button"
          className="ck-mm-filter"
          aria-pressed={attention}
          title={trUI("Pendências e tarefas de prioridade alta")}
          onClick={() => filter(!attention)}
        >
          <Pin size={14} />
          {trUI("Prioritárias")}
          {attention && <X size={13} />}
        </button>
      </div>
      <div
        className="ck-mm-content"
        aria-label={trUI("Tarefas")}
        hidden={!expanded}
        id={id + "-tasks"}
      >
        {!shown.length && (attention || !agents.length || view !== "tree") ? (
          <div className="ck-mm-empty">
            <p>
              {trUI.label(
                attention
                  ? "Nenhuma prioridade em aberto."
                  : "Nenhuma tarefa disponível.",
              )}
            </p>
            {attention && (
              <button
                type="button"
                className="ck-mm-link"
                onClick={() => filter(false)}
              >
                {trUI("Mostrar todas")}
              </button>
            )}
          </div>
        ) : view === "tree" ? (
          <div className="ck-mm-tree">
            {visibleBranches()}
            {branch()}
          </div>
        ) : view === "list" ? (
          <div className="ck-mm-list">
            {flatten(shown, (t) => t.parentTaskId).map(({ row, depth }) =>
              item(row, depth),
            )}
          </div>
        ) : (
          <div className="ck-mm-board">
            {lanes.map(([name, states]) => {
              const group = shown.filter((t) => states.includes(t.status));
              return group.length ? (
                <div key={name} className="ck-mm-col">
                  <div className="ck-mm-lane">
                    <strong>{trUI.sample(name)}</strong>
                    <span>{group.length}</span>
                  </div>
                  {group.map((t) => item(t))}
                </div>
              ) : null;
            })}
          </div>
        )}
      </div>
    </section>
  );
}
export function MissionMap(options: MissionMapProps = {}) {
  const data = dataFor(options, options.demo === true);
  return (
    <Mission
      key={JSON.stringify([data.goal.id, data.goal.runId, data.demo])}
      data={data}
      options={options}
    />
  );
}
