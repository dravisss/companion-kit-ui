"use client";
import { useKitCopy } from "./locale";

import {
  useState,
  useRef,
  useEffect,
  useLayoutEffect,
  type ReactNode,
} from "react";
import {
  AlertCircle,
  CircleDashed,
  CircleX,
  CirclePause,
  LoaderCircle,
  CheckCheck,
  ArrowUpRight,
  GripVertical,
  ListFilter,
  Network,
  FileText,
  Layers3,
  ArrowDown,
  ArrowRight,
  ArrowUp,
  Bot,
  CalendarClock,
  Check,
  CheckCircle2,
  ChevronRight,
  CircleHelp,
  Clock3,
  CornerDownRight,
  GitBranch,
  Layers,
  ListChecks,
  Play,
  RotateCcw,
  Square,
  type LucideIcon,
} from "lucide-react";
import { ChoicePicker } from "./pickers";
import "./work.css";

export type WorkStatus =
  | "unknown"
  | "waiting"
  | "running"
  | "completed"
  | "cancelled"
  | "failed"
  | "queued";
type Unit = { id: string; runId: string; status: WorkStatus; error?: string };
export type WorkAgent = Unit & {
  name: string;
  parentAgentId?: string;
  parentAgentName?: string;
  model?: string;
  activity?: string;
  result?: string;
  progress?: number;
};
export type WorkTask = Unit & {
  title: string;
  progress?: number;
  detail?: string;
  agentId?: string;
  parentTaskId?: string;
  agentName?: string;
  result?: string;
};
export type WorkRun = {
  id: string;
  label?: string;
  status: WorkStatus;
  summary?: string;
  output?: string;
  error?: string;
  progress?: number;
};
export type WorkEvent = {
  kind?: "failure" | "decision" | "event";
  eventId: string;
  streamId: string;
  sequence: number;
  label: string;
  detail?: string;
  agentId?: string;
  timestamp?: string;
};
export type WorkMessage = {
  id: string;
  runId: string;
  from: string;
  to: string;
  text: string;
  shareable: boolean;
};
type Command = void | Promise<void>;
type Agents = {
  demo?: boolean;
  agents?: readonly WorkAgent[];
  sessionId?: string;
  value?: string;
  selectedRunId?: string;
  onSelect?: (id: string, runId: string) => void;
  onCancel?: (id: string, runId: string) => Command;
};
type Tasks = {
  demo?: boolean;
  tasks?: readonly WorkTask[];
  previousTasks?: readonly WorkTask[];
  onMove?: (task: WorkTask, status: WorkStatus) => Command;
  onRetry?: (task: WorkTask) => Command;
  onInspect?: (task: WorkTask) => void;
  onReorder?: (tasks: WorkTask[]) => Command;
};

const sampleAgents: WorkAgent[] = [
  {
    id: "coord",
    runId: "R24",
    name: "Coordenação",
    status: "running",
    activity: "Consolidando o parecer sobre as decisões do conselho",
  },
  {
    id: "research",
    runId: "R24",
    parentAgentId: "coord",
    parentAgentName: "Coordenação",
    name: "Pesquisa",
    status: "running",
    activity: "Cruzando os votos das últimas três reuniões",
    progress: 0.65,
  },
  {
    id: "analysis",
    runId: "R24",
    parentAgentId: "coord",
    parentAgentName: "Coordenação",
    name: "Análise",
    status: "failed",
    activity: "Conferindo a entrevista com a diretoria",
    error: "O acesso à gravação expirou. Solicite um novo link à diretoria.",
  },
  {
    id: "review",
    runId: "R24",
    parentAgentId: "research",
    parentAgentName: "Pesquisa",
    name: "Revisão",
    status: "completed",
    activity: "Conferiu as atas de março a maio",
    result: "Todas as atas têm data, pauta e lista de participantes.",
  },
];
const sampleTasks: WorkTask[] = [
  {
    id: "t1",
    runId: "R24",
    title: "Reunir as atas do conselho",
    status: "completed",
    agentId: "research",
    agentName: "Pesquisa",
    detail: "Atas de março, abril e maio.",
    result: "3 documentos indexados.",
  },
  {
    id: "t2",
    runId: "R24",
    title: "Conferir as referências",
    status: "completed",
    agentId: "review",
    agentName: "Revisão",
    detail: "Conferir datas e participantes das três reuniões.",
    result: "12 referências válidas.",
  },
  {
    id: "t3",
    runId: "R24",
    title: "Mapear as decisões",
    status: "running",
    progress: 0.65,
    agentId: "research",
    agentName: "Pesquisa",
    detail: "Cruzando os votos com as propostas registradas em ata.",
  },
  {
    id: "t4",
    runId: "R24",
    title: "Transcrever a entrevista",
    status: "failed",
    agentId: "analysis",
    agentName: "Análise",
    detail: "Entrevista com a diretoria de operações.",
    error:
      "O acesso ao áudio expirou. Solicite um novo link antes de tentar de novo.",
  },
  {
    id: "t5",
    runId: "R24",
    title: "Incluir os depoimentos",
    status: "waiting",
    agentId: "coord",
    agentName: "Coordenação",
    detail: "Aguardando autorização das pessoas entrevistadas.",
  },
  {
    id: "t6",
    runId: "R24",
    title: "Preparar o parecer",
    status: "queued",
    agentId: "coord",
    agentName: "Coordenação",
    detail: "Combinar os registros das atas e entrevistas autorizadas.",
  },
];
const statuses: Record<WorkStatus, [string, LucideIcon]> = {
  completed: ["Concluído", CheckCircle2],
  waiting: ["Bloqueado", CirclePause],
  cancelled: ["Cancelado", CircleX],
  running: ["Em curso", LoaderCircle],
  failed: ["Falha", AlertCircle],
  unknown: ["Sem informação", CircleHelp],
  queued: ["Na fila", CircleDashed],
};
const valid = (value?: number): value is number =>
  typeof value === "number" &&
  Number.isFinite(value) &&
  value >= 0 &&
  value <= 1;
const percentage = new Intl.NumberFormat("pt-BR", {
  maximumFractionDigits: 1,
  style: "percent",
});
function percent(value: number) {
  if (value > 0 && value < 0.001) return "<0,1%";
  if (value > 0.999 && value < 1) return ">99,9%";
  return percentage.format(value);
}
function StatusGlyph({
  status,
  progress,
}: {
  status: WorkStatus;
  progress?: number;
}) {
  const [, Icon] = statuses[status] ?? statuses.unknown;
  return (
    <span aria-hidden className="ck-w-glyph" data-state={status}>
      {status === "running" && valid(progress) ? (
        <svg
          viewBox="0 0 20 20"
          width={18}
          height={18}
          fill="none"
          stroke="currentColor"
          strokeWidth="2.3"
        >
          <circle cx={10} cy={10} r={7.3} opacity=".19" />
          <circle
            cx={10}
            cy={10}
            r={7.3}
            pathLength="100"
            strokeDasharray={String(progress * 100) + " 100"}
            strokeLinecap="round"
            transform="rotate(-90 10 10)"
          />
        </svg>
      ) : (
        <Icon
          size={17}
          strokeWidth={status === "completed" ? 2.2 : 1.9}
          className={status === "running" ? "ck-w-spinner" : undefined}
        />
      )}
    </span>
  );
}
// Each mark is cut from a 32-unit square. The counters stay open against host surfaces.
const marks = new Map<string, string>([
  [
    "coord",
    "M16 0 20 11 32 16 20 20 16 32 12 20 0 16 12 11ZM16 9 13 16 16 23 19 16Z M4 5 12 8 8 12ZM28 27 20 24 24 20Z",
  ],
  [
    "research",
    "M0 17Q14 -5 32 14Q18 37 0 17ZM7 16A9 9 0 1 0 25 16A9 9 0 1 0 7 16ZM11 16A5 5 0 1 0 21 16A5 5 0 1 0 11 16ZM2 10 8 1 11 4ZM21 28 30 21 24 31Z",
  ],
  [
    "analysis",
    "M1 25 9 7 15 5 7 23ZM10 27 20 4 27 1 17 24ZM19 30 26 13 32 11 25 27Z",
  ],
  [
    "review",
    "M0 14 16 3 32 14 16 25ZM9 14 16 19 23 14 16 9ZM0 19 16 28 32 19 16 32Z",
  ],
]);
function Avatar({ agent }: { agent: WorkAgent }) {
  const trUI = useKitCopy();
  const path = sampleAgents.includes(agent) ? marks.get(agent.id) : undefined;
  return (
    <span className="ck-w-avatar" aria-hidden>
      {path ? (
        <svg
          width="29"
          height="29"
          viewBox="0 0 32 32"
          fill="currentColor"
          fillRule="evenodd"
        >
          <path d={path} />
        </svg>
      ) : (
        <span>
          {trUI.sample(agent.name.trim().slice(0, 1).toLocaleUpperCase())}
        </span>
      )}
    </span>
  );
}
const identity = (item: Pick<Unit, "runId" | "id">) =>
  JSON.stringify([item.runId, item.id]);
function unique<T extends Pick<Unit, "id" | "runId">>(data: readonly T[]) {
  return [...new Map(data.map((item) => [identity(item), item])).values()];
}
function Badge({ status }: { status: WorkStatus }) {
  const trUI = useKitCopy();
  const [text] = statuses[status] ?? statuses.unknown;
  return (
    <span className="ck-w-status" data-state={status}>
      <StatusGlyph status={status} />
      {trUI.sample(text)}
    </span>
  );
}
function Panel({
  title,
  icon: Icon = Layers,
  children,
  demo,
  tools,
  count,
}: {
  title: string;
  icon?: LucideIcon;
  children: ReactNode;
  demo: boolean;
  tools?: ReactNode;
  count?: ReactNode;
}) {
  const trUI = useKitCopy();
  return (
    <section className="ck-work" aria-label={trUI.label(title)}>
      <header className="ck-w-top">
        <Icon size={17} aria-hidden />
        <strong>{trUI.sample(title)}</strong>
        {count !== undefined && <span className="ck-w-count">{count}</span>}
        {demo && <small>{trUI("Simulação")}</small>}
        {trUI.sample(tools)}
      </header>
      {children}
    </section>
  );
}
function Empty({
  children = "Nenhum item nesta sessão.",
}: {
  children?: ReactNode;
}) {
  return <p className="ck-w-empty">{children}</p>;
}
function AgentLine({ agent: a }: { agent: WorkAgent }) {
  const trUI = useKitCopy();
  return (
    <span className="ck-w-person">
      <Avatar agent={a} />
      <span className="ck-w-name">
        <strong>{trUI.sample(a.name)}</strong>
        <Badge status={a.status} />
      </span>
      {a.activity && <small>{trUI.sample(a.activity)}</small>}
      {a.status === "running" && valid(a.progress) && (
        <span className="ck-w-inline-progress">
          <progress
            value={a.progress}
            max={1}
            aria-label={trUI.label("Progresso de " + a.name)}
          />
          <span>{trUI.sample(percent(a.progress))}</span>
        </span>
      )}
    </span>
  );
}
function Provenance({ unit, children }: { unit: Unit; children?: ReactNode }) {
  const trUI = useKitCopy();
  return (
    <div className="ck-w-source">
      {children}
      <small>
        {trUI("Execução")} <code>{unit.runId}</code>
      </small>
      <small>
        ID <code>{unit.id}</code>
      </small>
    </div>
  );
}
function useSelection({
  demo = false,
  agents = demo ? sampleAgents : [],
  value,
  selectedRunId,
  sessionId = "",
  onSelect,
}: Agents) {
  const list = unique(agents);
  const [choices, setChoices] = useState(new Map<string, string>());
  const matches = list.filter(
    (a) =>
      a.id === value &&
      (selectedRunId === undefined || a.runId === selectedRunId),
  );
  const choice =
    value === undefined
      ? choices.has(sessionId)
        ? list.find((a) => identity(a) === choices.get(sessionId))
        : list[0]
      : matches.length === 1
        ? matches[0]
        : undefined;
  function choose(agent: WorkAgent) {
    setChoices((prev) => new Map(prev).set(sessionId, identity(agent)));
    if (agents !== sampleAgents) onSelect?.(agent.id, agent.runId);
  }
  return { list, choice, choose };
}
export function AgentSelector(props: Agents = {}) {
  const trUI = useKitCopy();
  const { list, choice, choose } = useSelection(props);
  return (
    <Panel
      icon={Bot}
      title={trUI("Agente da conversa")}
      demo={!!props.demo && props.agents === undefined}
    >
      <div className="ck-w-selector">
        <ChoicePicker
          title={trUI.label(
            list.length
              ? choice
                ? "Agente da conversa"
                : "Escolher outro agente"
              : "Nenhum agente disponível",
          )}
          glyph={Bot}
          placeholder={trUI("Buscar por nome ou atividade…")}
          disabled={!list.length}
          value={choice ? encodeURIComponent(identity(choice)) : ""}
          fallback={list.map((a) => ({
            id: encodeURIComponent(identity(a)),
            label: a.name,
            description: a.activity ?? a.model,
            hint: a.runId,
            keywords: [a.id, a.runId],
            icon: <Avatar agent={a} />,
          }))}
          onSelect={(key) => {
            const picked = list.find(
              (a) => encodeURIComponent(identity(a)) === key,
            );
            if (picked) choose(picked);
          }}
        />
        {choice && <Badge status={choice.status} />}
      </div>
      {choice && (
        <div aria-live="polite" className="ck-w-selection">
          {choice.activity && <p>{trUI.sample(choice.activity)}</p>}
          {choice.model && <small>{trUI.sample(choice.model)}</small>}
          {choice.error && (
            <small className="ck-w-warn">{trUI.sample(choice.error)}</small>
          )}
          {choice.status === "running" && valid(choice.progress) && (
            <Progress label={trUI("Progresso")} progress={choice.progress} />
          )}
        </div>
      )}
    </Panel>
  );
}
export function AgentRoster(props: Agents = {}) {
  const trUI = useKitCopy();
  const { list, choice, choose } = useSelection(props);
  return (
    <Panel
      title={trUI("Agentes disponíveis")}
      count={list.length}
      icon={Bot}
      demo={!!props.demo && props.agents === undefined}
    >
      {list.map((a) => (
        <button
          type="button"
          className="ck-w-choice"
          key={identity(a)}
          aria-pressed={a === choice}
          onClick={() => choose(a)}
        >
          <Avatar agent={a} />
          <span className="ck-w-grow">
            {trUI.sample(a.name)}
            <small>
              {trUI.sample(a.activity ?? a.model ?? a.runId)}
              {list.some((other) => other !== a && other.name === a.name) && (
                <>
                  {" "}
                  · {trUI.sample(a.runId)} / {trUI.sample(a.id)}
                </>
              )}
            </small>
          </span>
          <Badge status={a.status} />
          <Check
            size={16}
            aria-hidden
            style={{ visibility: a === choice ? "visible" : "hidden" }}
          />
        </button>
      ))}
      {!list.length && <Empty />}
    </Panel>
  );
}
function AgentInfo({ agent: a }: { agent: WorkAgent }) {
  const trUI = useKitCopy();
  return (
    <>
      {a.error && (
        <div className="ck-w-warn">
          <AlertCircle size={15} />
          <span>{trUI.sample(a.error)}</span>
        </div>
      )}
      {a.result && (
        <div className="ck-w-result">
          <CheckCheck size={16} />
          <span>{trUI.sample(a.result)}</span>
        </div>
      )}
      <Provenance unit={a}>
        {a.parentAgentId && (
          <small>
            {trUI("Origem")}{" "}
            {a.parentAgentName && <>{trUI.sample(a.parentAgentName)} · </>}
            <code>{a.parentAgentId}</code>
          </small>
        )}
        {a.model && <small>{trUI.sample(a.model)}</small>}
      </Provenance>
    </>
  );
}
export function SubagentCard({
  demo = false,
  agent,
  onOpen,
}: { demo?: boolean; agent?: WorkAgent; onOpen?: Agents["onSelect"] } = {}) {
  const trUI = useKitCopy();
  if (!demo && !agent) return null;
  const a = agent ?? sampleAgents[2]!;
  return (
    <Panel title={trUI("Subagente")} icon={GitBranch} demo={!agent}>
      {a.parentAgentId && (
        <div className="ck-w-route">
          {trUI.sample(a.parentAgentName ?? a.parentAgentId)}{" "}
          <ArrowRight size={16} aria-label={trUI("delegou a")} />{" "}
          {trUI.sample(a.name)}
        </div>
      )}
      <AgentLine agent={a} />
      {a.error && (
        <div className="ck-w-warn">
          <AlertCircle size={15} />
          <span>{trUI.sample(a.error)}</span>
        </div>
      )}
      {a.result && (
        <div className="ck-w-result">
          <CheckCheck size={16} />
          {trUI.sample(a.result)}
        </div>
      )}
      {agent && onOpen && (
        <button type="button" onClick={() => onOpen(a.id, a.runId)}>
          {trUI("Abrir execução")} <ArrowUpRight size={14} />
        </button>
      )}
      <details className="ck-w-origin">
        <summary>{trUI("Ver origem")}</summary>
        <AgentInfo agent={{ ...a, error: undefined, result: undefined }} />
      </details>
    </Panel>
  );
}
function AgentDetail({
  agent,
  onSelect,
}: {
  agent: WorkAgent;
  onSelect?: Agents["onSelect"];
}) {
  const trUI = useKitCopy();
  return (
    <details className="ck-w-agent">
      <summary>
        <AgentLine
          agent={agent.error ? { ...agent, activity: undefined } : agent}
        />
        <ChevronRight className="ck-w-chevron" size={15} aria-hidden />
        {agent.error && (
          <small className="ck-w-diagnosis">{trUI.sample(agent.error)}</small>
        )}
      </summary>
      <div className="ck-w-about">
        <AgentInfo agent={agent} />
        {onSelect && (
          <button type="button" onClick={() => onSelect(agent.id, agent.runId)}>
            {trUI("Abrir conversa")} <ArrowUpRight size={14} />
          </button>
        )}
      </div>
    </details>
  );
}
export function SubagentList({
  demo = false,
  agents = demo ? undefined : [],
  onSelect,
}: Agents = {}) {
  const trUI = useKitCopy();
  const list = unique(agents ?? sampleAgents.slice(1));
  const [onlyAttention, filter] = useState(false);
  const attention = list.filter(
    (a) => a.status === "failed" || a.status === "waiting",
  );
  const rows = onlyAttention ? attention : list;
  return (
    <Panel
      title={trUI("Subagentes")}
      count={list.length}
      icon={GitBranch}
      demo={!agents}
      tools={
        (attention.length > 0 || onlyAttention) && (
          <button
            type="button"
            aria-pressed={onlyAttention}
            onClick={() => filter(!onlyAttention)}
          >
            {trUI("Atenção ·")} {attention.length}
          </button>
        )
      }
    >
      {list.length > 0 && !rows.length && (
        <Empty>{trUI("Nenhum agente requer atenção.")}</Empty>
      )}
      <div className="ck-w-stack">
        {rows.map((a) => (
          <AgentDetail
            key={identity(a)}
            agent={a}
            onSelect={agents ? onSelect : undefined}
          />
        ))}
      </div>
      {!list.length && <Empty />}
    </Panel>
  );
}
export function AgentSwarm({
  demo = false,
  agents = demo ? undefined : [],
  onSelect,
}: Agents = {}) {
  const trUI = useKitCopy();
  const list = unique(agents ?? sampleAgents.slice(0, 3));
  const [errors, setErrors] = useState(false);
  const roots = list.filter((a) => !a.parentAgentId);
  const head =
    roots.length === 1 &&
    list.length > 1 &&
    list.every(
      (a) =>
        a === roots[0] ||
        (a.runId === roots[0].runId && a.parentAgentId === roots[0].id),
    )
      ? roots[0]
      : undefined;
  const rows = list.filter(
    (a) => a !== head && (!errors || a.status === "failed"),
  );
  return (
    <Panel
      title={trUI("Delegações")}
      icon={Network}
      demo={!agents}
      tools={
        <button
          type="button"
          aria-pressed={errors}
          onClick={() => setErrors(!errors)}
        >
          <ListFilter size={14} /> {trUI("Só falhas")}
        </button>
      }
    >
      {head && (
        <div key={identity(head)}>
          <div className="ck-w-lead">
            <Avatar agent={head} />
            <strong>{trUI.sample(head.name)}</strong>
            <Badge status={head.status} />
            {onSelect && agents && (
              <button
                type="button"
                onClick={() => onSelect(head.id, head.runId)}
              >
                {trUI("Abrir coordenação")} <ArrowUpRight size={14} />
              </button>
            )}
          </div>
          {head.error && (
            <small className="ck-w-warn">{trUI.sample(head.error)}</small>
          )}
          {head.result && <small>{trUI.sample(head.result)}</small>}
        </div>
      )}
      <div className="ck-w-branches" data-pair={!!head && rows.length === 2}>
        {rows.map((a) => (
          <article
            className="ck-w-branch"
            key={identity(a)}
            data-state={a.status}
          >
            {(!head || rows.length !== 2) && a.parentAgentId && (
              <small>
                <CornerDownRight size={13} />{" "}
                {a.parentAgentName ??
                  list.find(
                    (item) =>
                      item.runId === a.runId && item.id === a.parentAgentId,
                  )?.name ??
                  a.parentAgentId}{" "}
                · {trUI.sample(a.runId)}
              </small>
            )}
            <div className="ck-w-line">
              <Avatar agent={a} />
              <strong>{trUI.sample(a.name)}</strong>
            </div>
            <Badge status={a.status} />
            {a.activity && <span>{trUI.sample(a.activity)}</span>}
            {a.status === "running" && valid(a.progress) && (
              <Progress progress={a.progress} label={trUI("Progresso")} />
            )}
            {a.error && (
              <small className="ck-w-warn">{trUI.sample(a.error)}</small>
            )}
            {a.result && <small>{trUI.sample(a.result)}</small>}
            <details className="ck-w-origin">
              <summary>{trUI("Ver origem")}</summary>
              <AgentInfo
                agent={{ ...a, error: undefined, result: undefined }}
              />
            </details>
            {onSelect && agents && (
              <button type="button" onClick={() => onSelect(a.id, a.runId)}>
                {trUI("Abrir")} <ArrowUpRight size={14} />
              </button>
            )}
          </article>
        ))}
      </div>
      {!rows.length && (
        <Empty>
          {trUI.label(
            errors
              ? head?.status === "failed"
                ? "Falha apenas na coordenação."
                : "Nenhuma delegação com falha."
              : "Nenhuma delegação publicada.",
          )}
        </Empty>
      )}
    </Panel>
  );
}
export function DelegationTree({
  demo = false,
  agents = demo ? undefined : [],
}: Agents = {}) {
  const trUI = useKitCopy();
  const list = unique(agents ?? sampleAgents),
    known = new Map(list.map((a) => [identity(a), a])),
    seen = new Set<string>();
  const alerts = new Map<string, number>();
  const childrenOf = new Map<string, WorkAgent[]>();
  for (const item of list) {
    if (item.parentAgentId) {
      const parentKey = identity({ id: item.parentAgentId, runId: item.runId });
      const items = childrenOf.get(parentKey) ?? [];
      items.push(item);
      childrenOf.set(parentKey, items);
    }
    if (item.status !== "failed" && item.status !== "waiting") continue;
    let parent = item.parentAgentId;
    const path = new Set([item.id]);
    while (parent && !path.has(parent)) {
      path.add(parent);
      const key = identity({ id: parent, runId: item.runId });
      alerts.set(key, (alerts.get(key) ?? 0) + 1);
      parent = known.get(key)?.parentAgentId;
    }
  }
  const tree = useRef<HTMLUListElement>(null);
  function reveal() {
    tree.current
      ?.querySelectorAll<HTMLDetailsElement>("details[data-alert=true]")
      .forEach((el) => (el.open = true));
    tree.current
      ?.querySelector<HTMLElement>("details[data-self=true] > summary")
      ?.focus();
  }
  function visit(a: WorkAgent): ReactNode {
    const key = identity(a);
    if (seen.has(key)) return null;
    seen.add(key);
    const children = childrenOf.get(key) ?? [];
    return (
      <li key={key}>
        <details
          open
          data-alert={
            alerts.has(key) || a.status === "failed" || a.status === "waiting"
          }
          data-self={a.status === "failed" || a.status === "waiting"}
        >
          <summary>
            <Avatar agent={a} />
            <strong>{trUI.sample(a.name)}</strong> <Badge status={a.status} />
            {children.length > 0 && (
              <span className="ck-w-count">
                {children.length}{" "}
                {trUI.label(children.length === 1 ? "ramo" : "ramos")}
                {alerts.has(key) && (
                  <span className="ck-w-alert-count">
                    {" "}
                    · {alerts.get(key)} {trUI("em atenção")}
                  </span>
                )}
              </span>
            )}
          </summary>
          {a.status === "failed" && a.error ? (
            <small className="ck-w-tree-error">{trUI.sample(a.error)}</small>
          ) : (
            a.activity && <small>{trUI.sample(a.activity)}</small>
          )}
          {a.parentAgentId &&
            !known.has(identity({ id: a.parentAgentId, runId: a.runId })) && (
              <small>
                {trUI("Origem ausente ·")} {trUI.sample(a.parentAgentId)}
              </small>
            )}
          {children.length > 0 && <ul>{children.map(visit)}</ul>}
        </details>
      </li>
    );
  }
  const roots = list
    .filter(
      (a) =>
        !a.parentAgentId ||
        !known.has(identity({ id: a.parentAgentId, runId: a.runId })),
    )
    .map(visit);
  const invalid = list.filter((a) => !seen.has(identity(a)));
  return (
    <Panel
      title={trUI("Árvore de delegação")}
      icon={GitBranch}
      demo={!agents}
      tools={
        Array.from(alerts.keys()).some((k) => seen.has(k)) && (
          <button type="button" onClick={reveal}>
            {trUI("Revelar pendências")}
          </button>
        )
      }
    >
      <ul ref={tree} className="ck-w-tree">
        {roots}
      </ul>
      {invalid.length > 0 && (
        <>
          <small>{trUI("Relação circular. Confira os IDs de origem.")}</small>
          {invalid.map((a) => (
            <AgentDetail key={identity(a)} agent={a} />
          ))}
        </>
      )}
      {!list.length && <Empty />}
    </Panel>
  );
}
const sampleEvents: WorkEvent[] = [
  {
    eventId: "ev2",
    streamId: "R1",
    sequence: 2,
    label: "Referências disponíveis",
    agentId: "Pesquisadora",
    detail: "Foram conferidas três fontes.",
  },
  {
    eventId: "ev1",
    streamId: "R1",
    sequence: 1,
    label: "Pesquisa iniciada",
    agentId: "Coordenador",
    detail: "Escopo restrito ao projeto.",
  },
  {
    eventId: "ev4",
    streamId: "R1",
    sequence: 4,
    label: "Revisão solicitada",
    kind: "decision",
    agentId: "Analista",
    detail: "Aguardando acesso às entrevistas.",
  },
];
function Timeline({
  events,
  byAgent,
}: {
  events?: readonly WorkEvent[];
  byAgent: boolean;
}) {
  const trUI = useKitCopy();
  const [actor, setActor] = useState("");
  const [issue, mark] = useState("");
  const timeline = useRef<HTMLDivElement>(null);
  function jump(delta: number) {
    const rows = Array.from(
      timeline.current?.querySelectorAll<HTMLElement>("[data-issue]") ?? [],
    );
    if (!rows.length) return;
    const pos = rows.findIndex((row) => row.dataset.issue === issue);
    const target =
      rows[
        pos < 0
          ? delta > 0
            ? 0
            : rows.length - 1
          : (pos + delta + rows.length) % rows.length
      ]!;
    mark(target.dataset.issue!);
    const details = target.querySelector("details");
    if (details) details.open = true;
    target.querySelector("summary")?.focus();
  }
  const streams = new Map<string, WorkEvent[]>(),
    ids = new Set<string>();
  for (const event of events ?? sampleEvents) {
    const key = JSON.stringify([event.streamId, event.eventId]);
    if (ids.has(key)) continue;
    ids.add(key);
    const entries = streams.get(event.streamId) ?? [];
    entries.push(event);
    streams.set(event.streamId, entries);
  }
  let issues = 0;
  for (const stream of streams.values()) {
    stream.sort((a, b) => a.sequence - b.sequence);
    issues += stream.filter(
      (e, i) =>
        e.kind === "failure" ||
        e.kind === "decision" ||
        (i > 0 && e.sequence !== stream[i - 1]!.sequence + 1),
    ).length;
  }
  const actors = Array.from(
    new Set(
      [...streams.values()].flatMap((events) =>
        events.flatMap((event) => (event.agentId ? [event.agentId] : [])),
      ),
    ),
  );
  const filter =
    byAgent && actors.includes(actor) && actors.length > 1 ? actor : "";
  return (
    <Panel
      title={trUI.label(
        byAgent ? "Atividade dos agentes" : "Histórico da execução",
      )}
      icon={Clock3}
      demo={!events}
    >
      {byAgent && actors.length > 1 && (
        <ChoicePicker
          title={trUI("Filtrar agente")}
          glyph={ListFilter}
          placeholder={trUI("Buscar agente…")}
          variant="compact"
          value={filter ? "actor-" + filter : "all"}
          fallback={[
            { id: "all", label: "Todos os agentes" },
            ...actors.map((label) => ({ id: "actor-" + label, label })),
          ]}
          onSelect={(key) => setActor(key === "all" ? "" : key.slice(6))}
        />
      )}
      {!byAgent && issues > 0 && (
        <div className="ck-w-line">
          <small className="ck-w-grow">
            {trUI("Pontos de atenção ·")} {issues}
          </small>
          <button
            type="button"
            aria-label={trUI("Ponto de atenção anterior")}
            onClick={() => jump(-1)}
          >
            <ArrowUp size={14} />
          </button>
          <button
            type="button"
            aria-label={trUI("Próximo ponto de atenção")}
            onClick={() => jump(1)}
          >
            <ArrowDown size={14} />
          </button>
        </div>
      )}
      <div ref={timeline}>
        {[...streams].map(([streamId, entries]) => {
          const sorted = entries.filter((e) => !filter || e.agentId === filter);
          const gaps = entries.filter(
            (e, i) => i > 0 && e.sequence !== entries[i - 1]!.sequence + 1,
          );
          if (!sorted.length) return null;
          return (
            <div key={streamId}>
              <small className="ck-w-stream">
                {trUI("Fluxo")} {trUI.sample(streamId)} · {sorted.length}{" "}
                {trUI.label(sorted.length === 1 ? "evento" : "eventos")}
              </small>
              {filter && gaps.length > 0 && (
                <small className="ck-w-warn">
                  {trUI(
                    "Sequência incompleta ou repetida no fluxo · confira antes de atribuir eventos ao agente.",
                  )}
                </small>
              )}
              <ol className="ck-w-time">
                {sorted.map((event, index) => {
                  const prev = filter ? undefined : sorted[index - 1];
                  const issueId = JSON.stringify([
                    event.streamId,
                    event.eventId,
                  ]);
                  const flagged =
                    event.kind === "failure" ||
                    event.kind === "decision" ||
                    (prev && event.sequence !== prev.sequence + 1);
                  return (
                    <li
                      data-issue={flagged ? issueId : undefined}
                      aria-current={
                        flagged && issue === issueId ? "step" : undefined
                      }
                      key={event.eventId}
                      data-gap={!!prev && event.sequence > prev.sequence + 1}
                    >
                      {prev && event.sequence === prev.sequence && (
                        <div className="ck-w-warn">
                          {trUI(
                            "Sequência repetida · confira a ordem na origem",
                          )}
                        </div>
                      )}
                      {prev && event.sequence > prev.sequence + 1 && (
                        <div className="ck-w-warn">
                          {trUI.label(
                            event.sequence - prev.sequence === 2
                              ? "Falta um evento"
                              : "Faltam " +
                                  (event.sequence - prev.sequence - 1) +
                                  " eventos",
                          )}{" "}
                          {trUI("· sincronização pendente")}
                        </div>
                      )}
                      <details>
                        <summary>
                          <code>#{event.sequence}</code>
                          <span>
                            {byAgent && event.agentId && (
                              <strong>{trUI.sample(event.agentId)} </strong>
                            )}
                            {trUI.label(
                              event.kind === "failure"
                                ? "Falha · "
                                : event.kind === "decision"
                                  ? "Decisão · "
                                  : "",
                            )}
                            {trUI.sample(event.label)}
                          </span>
                          {event.timestamp && (
                            <time>{trUI.sample(event.timestamp)}</time>
                          )}
                          <ChevronRight
                            className="ck-w-chevron"
                            size={14}
                            aria-hidden
                          />
                        </summary>
                        <small>
                          {trUI.sample(event.eventId)}
                          {!byAgent && event.agentId && (
                            <> · {trUI.sample(event.agentId)}</>
                          )}
                        </small>
                        {trUI.sample(event.detail)}
                      </details>
                    </li>
                  );
                })}
              </ol>
            </div>
          );
        })}
      </div>
      {!streams.size && <Empty />}
    </Panel>
  );
}
export function AgentTimeline({
  demo = false,
  events = demo ? undefined : [],
}: { demo?: boolean; events?: readonly WorkEvent[] } = {}) {
  return <Timeline events={events} byAgent />;
}
export function ExecutionTimeline({
  demo = false,
  events = demo ? undefined : [],
}: { demo?: boolean; events?: readonly WorkEvent[] } = {}) {
  return <Timeline events={events} byAgent={false} />;
}
const sampleMessages: WorkMessage[] = [
  {
    id: "m1",
    runId: "R1",
    from: "Coordenador",
    to: "Pesquisadora",
    text: "Quais atas mencionam a mudança de papéis?",
    shareable: true,
  },
  {
    id: "m2",
    runId: "R1",
    from: "Pesquisadora",
    to: "Coordenador",
    text: "Duas atas. Enviei as referências para revisão.",
    shareable: true,
  },
];
export function AgentCommunication({
  demo = false,
  messages = demo ? undefined : [],
}: { demo?: boolean; messages?: readonly WorkMessage[] } = {}) {
  const trUI = useKitCopy();
  const [from, setFrom] = useState("");
  const rows = unique(messages ?? sampleMessages).filter(
    (m) => m.shareable === true && m.from && m.to,
  );
  const senders = Array.from(new Set(rows.map((m) => m.from)));
  const pairId = (m: WorkMessage) =>
    encodeURIComponent(JSON.stringify([m.runId, ...[m.from, m.to].sort()]));
  const pairs = new Map(rows.map((m) => [pairId(m), m]));
  const visible = rows.filter((m) =>
    pairs.has(from)
      ? pairId(m) === from
      : !senders.includes(from) || m.from === from,
  );
  const sharedRun =
    visible.length > 1 && visible.every((m) => m.runId === visible[0]?.runId)
      ? visible[0]?.runId
      : undefined;
  return (
    <Panel
      title={trUI("Comunicação compartilhada")}
      icon={CornerDownRight}
      demo={!messages}
    >
      <div className="ck-w-line">
        <ChoicePicker
          title={trUI("Filtrar conversa ou remetente")}
          placeholder={trUI("Buscar agentes ou execução…")}
          glyph={ListFilter}
          variant="compact"
          value={
            pairs.has(from)
              ? from
              : senders.includes(from)
                ? "sender-" + encodeURIComponent(from)
                : "all"
          }
          fallback={[
            { id: "all", label: "Todos os remetentes" },
            ...Array.from(pairs, ([id, m]) => ({
              id,
              label: m.from + " ↔ " + m.to,
              description: "Execução " + m.runId,
            })),
            ...senders.map((sender) => ({
              id: "sender-" + encodeURIComponent(sender),
              label: sender,
            })),
          ]}
          onSelect={(key) =>
            setFrom(
              pairs.has(key)
                ? key
                : (senders.find(
                    (sender) => "sender-" + encodeURIComponent(sender) === key,
                  ) ?? ""),
            )
          }
        />
        {sharedRun && (
          <small>
            {trUI("Execução")} {trUI.sample(sharedRun)}
          </small>
        )}
      </div>
      {visible.map((m) => (
        <article key={identity(m)} className="ck-w-note">
          <div className="ck-w-route">
            <strong>{trUI.sample(m.from)}</strong>
            <ArrowRight size={17} aria-label={trUI("para")} />
            {trUI.sample(m.to)}
            {!sharedRun && <code>{m.runId}</code>}
          </div>
          {trUI.sample(m.text)}
        </article>
      ))}
      {!visible.length && (
        <Empty>{trUI("Nenhuma mensagem compartilhada.")}</Empty>
      )}
    </Panel>
  );
}

// A command receipt is not a state transition. Host-owned rows stay as supplied.
function useRequest(
  confirmation = "Pedido enviado. Confira o estado informado pelo serviço.",
) {
  const trUI = useKitCopy();
  const busy = useRef(false);
  const [state, set] = useState({ pending: false, note: "" });
  async function send(action: () => Command) {
    if (busy.current) return;
    busy.current = true;
    set({ pending: true, note: "Enviando pedido…" });
    try {
      await action();
      set({ pending: false, note: confirmation });
    } catch {
      set({
        pending: false,
        note: "Pedido não confirmado. Confira o estado antes de tentar de novo.",
      });
    } finally {
      busy.current = false;
    }
  }
  return {
    send,
    pending: state.pending,
    notice: (
      <span className="ck-w-feedback" role="status">
        {trUI.sample(state.note)}
      </span>
    ),
  };
}
function ParallelBranch({
  agent,
  onCancel,
}: {
  agent: WorkAgent;
  onCancel?: Agents["onCancel"];
}) {
  const trUI = useKitCopy();
  const { send, pending, notice } = useRequest();
  return (
    <div className="ck-w-pad ck-w-parallel">
      <AgentLine agent={agent} />
      {agent.status === "running" && onCancel && (
        <>
          <button
            type="button"
            disabled={pending}
            onClick={() => void send(() => onCancel(agent.id, agent.runId))}
          >
            <Square size={12} aria-hidden /> {trUI("Interromper")}{" "}
            {trUI.sample(agent.name)}
          </button>
          {notice}
        </>
      )}
    </div>
  );
}
export function ParallelExecution({
  demo = false,
  agents = demo ? undefined : [],
  onCancel,
}: Agents = {}) {
  const trUI = useKitCopy();
  const [sample, set] = useState<WorkAgent[]>(() =>
    sampleAgents
      .slice(1, 3)
      .map((a) => ({ ...a, status: "running", error: undefined })),
  );
  const rows = unique(agents ?? sample);
  return (
    <Panel
      title={trUI("Execução paralela")}
      icon={GitBranch}
      demo={!agents}
      count={
        <span role="status">
          {rows.filter((a) => a.status === "running").length} {trUI("em curso")}
        </span>
      }
    >
      {rows.map((a) => (
        <ParallelBranch
          key={identity(a)}
          agent={a}
          onCancel={
            agents
              ? onCancel
              : () =>
                  set((old) =>
                    old.map((row) =>
                      identity(row) === identity(a)
                        ? {
                            ...row,
                            status: "cancelled",
                            activity: "Interrompido nesta demonstração",
                          }
                        : row,
                    ),
                  )
          }
        />
      ))}
      {!rows.length && <Empty />}
    </Panel>
  );
}
function Progress({
  progress,
  label,
  milestones,
}: {
  progress?: number;
  label?: string;
  milestones?: readonly number[];
}) {
  const trUI = useKitCopy();
  const value =
    typeof progress === "number" &&
    Number.isFinite(progress) &&
    progress >= 0 &&
    progress <= 1
      ? progress
      : undefined;
  return (
    <div className="ck-w-progress">
      <div className="ck-w-line">
        {label && <span className="ck-w-grow">{trUI.sample(label)}</span>}
        <strong>
          {trUI.label(value === undefined ? "Sem estimativa" : percent(value))}
        </strong>
      </div>
      <div className="ck-w-ruler">
        <progress
          max={1}
          value={value}
          aria-label={trUI.label(label ?? "Progresso")}
        />
        {Array.from(new Set(milestones))
          .filter((n) => n > 0 && n < 1)
          .map((n) => (
            <i key={n} aria-hidden style={{ left: n * 100 + "%" }} />
          ))}
      </div>
    </div>
  );
}
export function ProgressTracker(
  props: {
    demo?: boolean;
    progress?: number;
    label?: string;
    milestones?: readonly number[];
  } = {},
) {
  const trUI = useKitCopy();
  const preview = !!props.demo && !("progress" in props) && !props.label;
  const [show, set] = useState(true);
  return (
    <Panel title={trUI("Progresso")} icon={ListChecks} demo={preview}>
      <Progress
        milestones={props.milestones}
        label={trUI.label(props.label ?? (preview ? "Análise" : undefined))}
        progress={preview && show ? 0.65 : props.progress}
      />
      {preview && (
        <button type="button" onClick={() => set(!show)}>
          {trUI.label(show ? "Omitir medição" : "Restaurar medição")}
        </button>
      )}
    </Panel>
  );
}
const demoRun: WorkRun = {
  id: "R1",
  status: "completed",
  label: "Como as decisões foram tomadas?",
  summary: "Três decisões por consentimento. Uma revisão pendente.",
  output:
    "Três decisões foram tomadas por consentimento. Uma delas será revista no próximo trimestre.",
};
export function MissionCard({
  demo = false,
  run,
  onOpen,
}: { demo?: boolean; run?: WorkRun; onOpen?: (id: string) => void } = {}) {
  const trUI = useKitCopy();
  if (!demo && !run) return null;
  const item = run ?? demoRun;
  return (
    <Panel title={trUI("Missão")} icon={Layers} demo={!run}>
      <div className="ck-w-line ck-w-mission">
        <small className="ck-w-grow">
          {trUI("Execução")} <code>{item.id}</code>
        </small>
        <Badge status={item.status} />
      </div>
      <strong className="ck-w-title">
        {trUI.sample(item.label ?? "Objetivo não informado")}
      </strong>
      {item.error && <p className="ck-w-warn">{trUI.sample(item.error)}</p>}
      {item.progress !== undefined && (
        <Progress progress={item.progress} label={trUI("Progresso")} />
      )}
      {(item.summary || (item.output && item.output.length <= 120)) && (
        <p>{trUI.sample(item.summary || item.output)}</p>
      )}
      {item.output && (item.summary || item.output.length > 120) && (
        <details className="ck-w-note">
          <summary>
            <FileText size={15} /> {trUI("Ver resultado")}
          </summary>
          <p>{trUI.sample(item.output)}</p>
        </details>
      )}
      {onOpen && run && (
        <button type="button" onClick={() => onOpen(item.id)}>
          {trUI("Abrir missão")} <ChevronRight size={14} />
        </button>
      )}
    </Panel>
  );
}
function TaskRow({
  task: t,
  index,
  revision,
  hidden,
  onRetry,
  onInspect,
}: {
  task: WorkTask;
  index?: number;
  revision?: string;
  hidden?: boolean;
  onRetry?: Tasks["onRetry"];
  onInspect?: Tasks["onInspect"];
}) {
  const trUI = useKitCopy();
  const { send, pending, notice } = useRequest();
  const isPlan = index !== undefined;
  const known = t.status === "running" && valid(t.progress);
  const focused = t.status === "failed" || t.status === "waiting";
  const [state] = statuses[t.status] ?? statuses.unknown;
  const context =
    t.status === "failed"
      ? t.error
      : t.status === "waiting"
        ? t.detail
        : undefined;
  return (
    <details
      className="ck-w-task"
      hidden={hidden}
      data-state={t.status}
      data-step={isPlan}
    >
      <summary>
        <StatusGlyph status={t.status} progress={t.progress} />
        <span className="ck-w-task-title">
          {trUI.sample(t.title)}
          {revision && (
            <small className="ck-w-added">{trUI.sample(revision)}</small>
          )}
        </span>
        <span className="ck-w-task-state">
          {trUI.sample(state)}
          {known && <> · {trUI.sample(percent(t.progress!))}</>}
        </span>
        <ChevronRight size={15} aria-hidden className="ck-w-chevron" />
        {known && (
          <span className="ck-w-meter">
            <progress
              value={t.progress}
              max={1}
              aria-label={trUI.label("Progresso de " + t.title)}
            />
          </span>
        )}
        {focused && context && (
          <small className="ck-w-context">{trUI.sample(context)}</small>
        )}
      </summary>
      <div className="ck-w-more">
        {t.detail && context !== t.detail && <p>{trUI.sample(t.detail)}</p>}
        {t.error && context !== t.error && (
          <p className="ck-w-warn">{trUI.sample(t.error)}</p>
        )}
        {t.result && (
          <div className="ck-w-result">
            <CheckCheck size={15} />
            <span>{trUI.sample(t.result)}</span>
          </div>
        )}
        <Provenance unit={t}>
          {(t.agentName || t.agentId) && (
            <small>{trUI.sample(t.agentName ?? t.agentId)}</small>
          )}
          {t.parentTaskId && (
            <small>
              {trUI("Tarefa de origem")} <code>{t.parentTaskId}</code>
            </small>
          )}
        </Provenance>
        {t.status === "failed" && onRetry && (
          <button
            type="button"
            disabled={pending}
            onClick={() => void send(() => onRetry(t))}
          >
            <RotateCcw size={14} />
            {trUI("Tentar novamente")}
          </button>
        )}
        {onInspect && (
          <button type="button" onClick={() => onInspect(t)}>
            {trUI("Ver execução")} <ArrowUpRight size={14} />
          </button>
        )}
        {t.status === "failed" && notice}
      </div>
    </details>
  );
}
const needsHelp = (t: WorkTask) =>
  t.status === "waiting" || t.status === "failed";
const unfinished = (t: WorkTask) =>
  t.status !== "completed" && t.status !== "cancelled";
function Count({ rows }: { rows: WorkTask[] }) {
  const trUI = useKitCopy();
  const done = rows.filter((t) => t.status === "completed").length;
  const cancelled = rows.filter((t) => t.status === "cancelled").length;
  return (
    <span className="ck-w-completion" role="status">
      {done}
      {!cancelled && trUI(" de ") + rows.length}{" "}
      {trUI.label(done === 1 ? "concluída" : "concluídas")}
      {cancelled > 0 && (
        <>
          {" "}
          · {cancelled}{" "}
          {trUI.label(cancelled === 1 ? "cancelada" : "canceladas")} ·{" "}
          {rows.length - done - cancelled} {trUI("em aberto")}
        </>
      )}
    </span>
  );
}
export function TaskList({
  demo = false,
  tasks = demo ? undefined : [],
  onRetry,
  onInspect,
}: Tasks = {}) {
  const trUI = useKitCopy();
  const [sample, set] = useState(sampleTasks);
  const rows = unique(tasks ?? sample);
  const [filter, setFilter] = useState<"all" | "open" | "help">("all");
  const filterGroup = useRef<HTMLDivElement>(null);
  // Measure relative to the group: filtering may move the whole panel in its host.
  const origin = useRef<{ x: number; y: number; width: number } | null>(null);
  function position() {
    const group = filterGroup.current;
    const line = group?.querySelector<HTMLElement>(".ck-w-ink");
    if (!group || !line) return null;
    const box = group.getBoundingClientRect(),
      mark = line.getBoundingClientRect();
    return {
      x: mark.left - box.left,
      y: mark.top - box.top,
      width: mark.width,
    };
  }
  useLayoutEffect(() => {
    const from = origin.current;
    origin.current = null;
    if (!from) return;
    const to = position();
    const line = filterGroup.current?.querySelector<HTMLElement>(".ck-w-ink");
    if (!line || !to?.width || !from.width) return;
    // Never draw across a wrapped label. Restart the stroke locally on another line.
    if (Math.abs(from.y - to.y) < 2) {
      line.style.setProperty("--ink-x", from.x - to.x + "px");
      line.style.setProperty("--ink-scale", String(from.width / to.width));
    }
    line.dataset.follow = "true";
  }, [filter]);
  const filters = [
    { key: "all", text: "Todas", rows },
    { key: "open", text: "Em aberto", rows: rows.filter(unfinished) },
    { key: "help", text: "Atenção", rows: rows.filter(needsHelp) },
  ] as const;
  const visible = filters.find((x) => x.key === filter)!.rows;
  function retry(t: WorkTask) {
    if (tasks) return onRetry?.(t);
    if (filter === "help")
      filterGroup.current
        ?.querySelector<HTMLButtonElement>("button[aria-pressed=true]")
        ?.focus({ preventScroll: true });
    set((old) =>
      old.map((row) =>
        identity(row) === identity(t)
          ? {
              ...row,
              status: "running",
              detail: "Reabrindo o arquivo com o novo link da diretoria.",
              error: undefined,
            }
          : row,
      ),
    );
  }
  return (
    <Panel
      title={trUI("Tarefas")}
      icon={ListChecks}
      demo={!tasks}
      count={rows.length ? <Count rows={rows} /> : undefined}
    >
      {rows.length > 0 && (
        <>
          <div
            ref={filterGroup}
            className="ck-w-filters"
            role="group"
            aria-label={trUI("Filtrar tarefas")}
          >
            {filters.map((f) => (
              <button
                key={f.key}
                type="button"
                aria-pressed={filter === f.key}
                onClick={(event) => {
                  if (filter === f.key) return;
                  origin.current = event.detail ? position() : null;
                  setFilter(f.key);
                }}
              >
                {trUI.sample(f.text)}
                <span>{f.rows.length}</span>
                {filter === f.key && <i className="ck-w-ink" aria-hidden />}
              </button>
            ))}
          </div>
          <div
            className="ck-w-stack"
            role="group"
            aria-label={trUI("Lista de tarefas")}
          >
            {rows.map((t) => (
              <TaskRow
                key={identity(t)}
                task={t}
                hidden={!visible.includes(t)}
                onRetry={!tasks || onRetry ? retry : undefined}
                onInspect={tasks ? onInspect : undefined}
              />
            ))}
          </div>
        </>
      )}
      {!visible.length && (
        <Empty>
          {trUI.label(
            filter === "help"
              ? "Nenhuma tarefa requer atenção."
              : filter === "open"
                ? "Todas as tarefas foram encerradas."
                : "Nenhuma tarefa nesta sessão.",
          )}
        </Empty>
      )}
    </Panel>
  );
}
export function ExecutionPlan({
  demo = false,
  tasks = demo ? undefined : [],
  previousTasks,
  onInspect,
  onRetry,
}: Tasks = {}) {
  const trUI = useKitCopy();
  const [revised, set] = useState(false);
  const rows = unique<WorkTask>(
    tasks ??
      (revised
        ? [
            ...sampleTasks.slice(0, 3),
            {
              id: "t7",
              runId: "R24",
              title: "Renovar o acesso à gravação",
              status: "queued",
              detail: "Solicitar um link à diretoria de operações.",
            },
            ...sampleTasks.slice(3),
          ]
        : sampleTasks),
  );
  const previous = tasks ? previousTasks : revised ? sampleTasks : undefined;
  const currentIds = new Set(rows.map(identity));
  const oldIds = new Map(
    previous?.map((t, index) => [
      identity(t),
      { title: t.title, position: index + 1 },
    ]),
  );
  const removed = previous?.filter((t) => !currentIds.has(identity(t)));
  const kept = new Map(
    rows
      .map(identity)
      .filter((id) => oldIds.has(id))
      .map((id, index) => [id, index]),
  );
  const prior = new Map(
    previous
      ?.map(identity)
      .filter((id) => currentIds.has(id))
      .map((id, index) => [id, index]),
  );
  function revision(t: WorkTask) {
    if (!previous) return;
    const key = identity(t);
    const old = oldIds.get(key);
    if (!old) return "Nova etapa";
    if (kept.get(key) !== prior.get(key))
      return "Reordenada · antes na posição " + old.position;
    if (old.title !== t.title) return "Título alterado";
  }
  return (
    <Panel
      title={trUI("Plano de execução")}
      icon={Layers3}
      demo={!tasks}
      count={rows.length ? <Count rows={rows} /> : undefined}
    >
      {rows.length > 0 && (
        <div className="ck-w-track" aria-hidden>
          {rows.map((t) => (
            <span key={identity(t)} data-state={t.status}>
              {t.status === "running" && valid(t.progress) && (
                <i style={{ width: t.progress * 100 + "%" }} />
              )}
            </span>
          ))}
        </div>
      )}
      <div className="ck-w-plan">
        {rows.map((t, index) => (
          <TaskRow
            task={t}
            key={identity(t)}
            index={index}
            revision={revision(t)}
            onInspect={tasks ? onInspect : undefined}
            onRetry={tasks ? onRetry : undefined}
          />
        ))}
      </div>
      {!rows.length && <Empty />}
      {removed?.map((t) => (
        <small key={identity(t)}>
          {trUI("Removida ·")} <del>{trUI.sample(t.title)}</del>
        </small>
      ))}
      {!tasks && (
        <button
          type="button"
          className="ck-w-change"
          onClick={() => set(!revised)}
        >
          <RotateCcw size={14} />
          {trUI.label(revised ? "Restaurar plano" : "Simular revisão do plano")}
        </button>
      )}
    </Panel>
  );
}
export function TaskQueue({
  demo = false,
  tasks = demo ? undefined : [],
  onReorder,
}: Tasks = {}) {
  const trUI = useKitCopy();
  const [sample, set] = useState<WorkTask[]>(() =>
    [
      "Revisar o roteiro",
      "Organizar os áudios",
      "Conferir as autorizações",
      "Preparar o parecer",
    ].map((title, i) => ({
      id: "q" + i,
      runId: "R25",
      title,
      status: "queued",
      agentName: ["Pesquisa", "Análise", "Coordenação", "Coordenação"][i],
    })),
  );
  const { send, pending, notice } = useRequest();
  const rows = unique(tasks ?? sample).filter((t) => t.status === "queued");
  const [drag, setDrag] = useState<string | null>(null);
  const [over, setOver] = useState<string | null>(null);
  const [announcement, announce] = useState("");
  const requested = useRef<{ id: string; from: number } | undefined>(undefined);
  const [confirmed, confirm] = useState(false);
  useEffect(() => {
    const req = requested.current;
    if (!req || !tasks) return;
    const pos = rows.findIndex((x) => identity(x) === req.id);
    if (pos < 0) {
      requested.current = undefined;
      return;
    }
    if (pos !== req.from) {
      announce(
        rows[pos]!.title + " · posição " + (pos + 1) + " de " + rows.length,
      );
      confirm(true);
      requested.current = undefined;
    }
  }, [tasks, rows]);
  const reorder = !tasks || !!onReorder;
  function move(index: number, delta: number) {
    if (
      !reorder ||
      pending ||
      index < 0 ||
      index + delta < 0 ||
      index + delta >= rows.length ||
      !delta
    )
      return;
    const next = rows.slice();
    const [task] = next.splice(index, 1);
    next.splice(index + delta, 0, task!);
    if (!tasks) {
      set(next);
      announce(
        task!.title +
          " · posição " +
          (index + delta + 1) +
          " de " +
          next.length,
      );
    } else if (onReorder) {
      confirm(false);
      announce("");
      requested.current = { id: identity(task!), from: index };
      void send(async () => {
        try {
          await onReorder(next);
        } catch (error) {
          requested.current = undefined;
          throw error;
        }
      });
    }
  }
  return (
    <Panel title={trUI("Fila de tarefas")} icon={ListChecks} demo={!tasks}>
      {rows.map((item, i) => (
        <div
          className="ck-w-line ck-w-queue"
          key={identity(item)}
          data-target={over === identity(item)}
          draggable={reorder && !pending}
          onDragStart={(e) => {
            e.dataTransfer.effectAllowed = "move";
            e.dataTransfer.setData("text/plain", item.title);
            setDrag(identity(item));
          }}
          onDragOver={(e) => {
            if (drag) {
              e.preventDefault();
              setOver(identity(item));
            }
          }}
          onDragEnd={() => {
            setDrag(null);
            setOver(null);
          }}
          onDrop={(e) => {
            if (!drag) return;
            e.preventDefault();
            const index = rows.findIndex((t) => identity(t) === drag);
            move(index, i - index);
            setDrag(null);
            setOver(null);
          }}
        >
          {reorder && <GripVertical size={15} aria-hidden />}
          <span className="ck-w-number">{i + 1}</span>
          <span className="ck-w-grow">
            {trUI.sample(item.title)}
            <small>
              {[trUI.sample(item.agentName), trUI(statuses[item.status][0])]
                .filter(Boolean)
                .join(" · ")}
            </small>
          </span>
          {(!tasks || onReorder) && (
            <span className="ck-w-actions">
              <button
                type="button"
                disabled={pending || i === 0}
                aria-label={trUI.label("Subir " + item.title)}
                onClick={() => move(i, -1)}
              >
                <ArrowUp size={15} />
              </button>
              <button
                type="button"
                disabled={pending || i === rows.length - 1}
                aria-label={trUI.label("Descer " + item.title)}
                onClick={() => move(i, 1)}
              >
                <ArrowDown size={15} />
              </button>
            </span>
          )}
        </div>
      ))}
      {!rows.length && <Empty>{trUI("Fila vazia.")}</Empty>}
      <span className={tasks ? "ck-w-feedback" : "ck-w-announce"} role="status">
        {trUI.sample(announcement)}
      </span>
      {!confirmed && notice}
    </Panel>
  );
}
const columns: [string, WorkStatus[]][] = [
  ["A fazer", ["queued", "unknown"]],
  ["Em curso", ["running"]],
  ["Intervenção", ["waiting", "failed"]],
  ["Encerradas", ["completed", "cancelled"]],
];
export function MissionBoard({
  demo = false,
  tasks = demo ? undefined : [],
  onMove,
}: Tasks = {}) {
  const trUI = useKitCopy();
  const [sample, set] = useState(sampleTasks);
  const rows = unique(tasks ?? sample);
  const { send, pending, notice } = useRequest();
  const drag = useRef<string | null>(null);
  const [over, setOver] = useState<string | null>(null);
  const [drop, ask] = useState<{
    key: string;
    title: string;
    source: WorkStatus;
  }>();
  const dropped = rows.find(
    (t) => identity(t) === drop?.key && t.status === drop.source,
  );
  const editable = !tasks || !!onMove;
  function change(t: WorkTask, status: WorkStatus) {
    ask(undefined);
    if (!editable || pending || status === t.status) return;
    if (tasks && onMove) void send(() => onMove(t, status));
    else if (!tasks)
      set((prev) =>
        prev.map((row) =>
          identity(row) === identity(t)
            ? {
                ...row,
                status,
                error: undefined,
                detail: undefined,
                progress: undefined,
                result: undefined,
              }
            : row,
        ),
      );
  }
  return (
    <Panel
      title={trUI("Quadro de tarefas")}
      demo={!tasks}
      count={<Count rows={rows} />}
    >
      {!tasks && (
        <strong className="ck-w-title">{trUI.sample(demoRun.label)}</strong>
      )}
      <div className="ck-w-grid">
        {columns.map(([title, states]) => {
          const group = rows.filter((t) => states.includes(t.status));
          return (
            <section
              className="ck-w-col"
              key={title}
              data-target={over === title}
              onDragOver={(e) => {
                if (drag.current) {
                  e.preventDefault();
                  e.dataTransfer.dropEffect = "move";
                  setOver(title);
                }
              }}
              onDrop={(e) => {
                if (!drag.current) return;
                e.preventDefault();
                const t = rows.find((x) => identity(x) === drag.current);
                if (t && !states.includes(t.status)) {
                  const allowed = states.filter((state) => state !== "unknown");
                  if (allowed.length > 1)
                    ask({ key: identity(t), title, source: t.status });
                  else change(t, allowed[0]!);
                }
                drag.current = null;
                setOver(null);
              }}
            >
              <strong className="ck-w-line">
                <StatusGlyph status={states[0]!} />
                {trUI.sample(title)}
                <span className="ck-w-count">{group.length}</span>
              </strong>
              {editable && dropped && drop?.title === title && (
                <div
                  className="ck-w-choose"
                  role="group"
                  aria-label={trUI.label(
                    "Escolher destino de " + dropped.title,
                  )}
                  onKeyDown={(e) => {
                    if (e.key === "Escape") {
                      e.stopPropagation();
                      ask(undefined);
                    }
                  }}
                >
                  <small>{trUI.sample(dropped.title)}</small>
                  {states
                    .filter((status) => status !== "unknown")
                    .map((status) => (
                      <button
                        type="button"
                        key={status}
                        disabled={pending}
                        onClick={() => change(dropped, status)}
                      >
                        {trUI.sample(statuses[status][0])}
                      </button>
                    ))}
                  <button type="button" onClick={() => ask(undefined)}>
                    {trUI("Manter como está")}
                  </button>
                </div>
              )}
              {group.map((t) => (
                <article
                  key={identity(t)}
                  className="ck-w-tile"
                  draggable={editable && !pending}
                  onDragStart={(e) => {
                    e.dataTransfer.effectAllowed = "move";
                    e.dataTransfer.setData("text/plain", t.title);
                    ask(undefined);
                    drag.current = identity(t);
                  }}
                  onDragEnd={() => {
                    drag.current = null;
                    setOver(null);
                  }}
                >
                  <div className="ck-w-grow">
                    <strong>{trUI.sample(t.title)}</strong>
                    {t.agentName && <small>{trUI.sample(t.agentName)}</small>}
                  </div>
                  {t.status === "running" && valid(t.progress) && (
                    <div className="ck-w-inline-progress">
                      <progress
                        max={1}
                        value={t.progress}
                        aria-label={trUI.label(t.title)}
                      />
                      <span>{trUI.sample(percent(t.progress))}</span>
                    </div>
                  )}
                  {!editable && <Badge status={t.status} />}
                  {(!tasks || onMove) && (
                    <ChoicePicker
                      disabled={pending}
                      title={trUI.label("Mover " + t.title)}
                      placeholder={trUI("Buscar estado…")}
                      glyph={statuses[t.status]?.[1] ?? CircleHelp}
                      value={t.status}
                      variant="compact"
                      fallback={(Object.keys(statuses) as WorkStatus[])
                        .filter(
                          (status) =>
                            status !== "unknown" || status === t.status,
                        )
                        .map((status) => {
                          const [label, Icon] = statuses[status];
                          return {
                            id: status,
                            label,
                            icon: (
                              <span className="ck-p-mark" aria-hidden>
                                <Icon size={16} />
                              </span>
                            ),
                          };
                        })}
                      onSelect={(id) => {
                        if (id !== t.status) change(t, id as WorkStatus);
                      }}
                    />
                  )}
                </article>
              ))}
            </section>
          );
        })}
      </div>
      {notice}
    </Panel>
  );
}
type CheckpointProps = {
  demo?: boolean;
  checkpointId?: string;
  version?: string;
  applied?: string;
  next?: string;
  label?: string;
  onResume?: (id: string, version?: string) => Command;
};
export function Checkpoint(props: CheckpointProps = {}) {
  return (
    <CheckpointView
      key={JSON.stringify([props.checkpointId, props.version])}
      {...props}
    />
  );
}
function CheckpointView({
  demo: preview = false,
  checkpointId,
  label,
  applied,
  next,
  version,
  onResume,
}: CheckpointProps) {
  const trUI = useKitCopy();
  const demo = preview && checkpointId === undefined && !onResume;
  const id = demo ? "R1·03" : checkpointId;
  const [done, set] = useState(new Set<string>());
  const { send, pending, notice } = useRequest();
  if (!id && !label && !applied && !next) return null;
  return (
    <Panel title={trUI("Ponto de retomada")} icon={RotateCcw} demo={demo}>
      <div className="ck-w-anchor">
        <span aria-hidden />
        <div>
          <strong>
            {trUI.sample(
              label ?? (demo ? "Referências consolidadas" : "Etapa salva"),
            )}
          </strong>
          <small>
            {trUI.label(demo ? "Execução R1 · Etapa 3" : id)}
            {trUI.sample(version && " · versão " + version)}
          </small>
          {(applied || demo) && (
            <small>
              {trUI("Aplicado ·")}{" "}
              {trUI.sample(applied ?? "Três atas indexadas.")}
            </small>
          )}
          {(next || demo) && (
            <small>
              {trUI("Próximo passo ·")}{" "}
              {trUI.sample(next ?? "Comparar os votos.")}
            </small>
          )}
        </div>
      </div>
      {id && done.has(id) ? (
        <span role="status">
          {trUI.label(demo ? "Retomado na simulação" : "Retomada solicitada")}
        </span>
      ) : (
        id &&
        (demo || onResume) && (
          <button
            type="button"
            disabled={pending}
            onClick={() =>
              void send(async () => {
                if (onResume) await onResume(id, version);
                set((prev) => new Set(prev).add(id));
              })
            }
          >
            <Play size={14} /> {trUI("Retomar desta etapa")}
          </button>
        )
      )}
      {!demo && notice}
    </Panel>
  );
}
export type BackgroundJob = WorkRun & {
  sessionId: string;
  sessionTitle?: string;
};
const examples: BackgroundJob[] = [
  {
    id: "R1",
    label: "Pesquisa de governança",
    sessionId: "A",
    sessionTitle: "Conselho",
    status: "running",
    progress: 0.42,
  },
  {
    id: "R2",
    label: "Conferência de fontes",
    sessionId: "B",
    sessionTitle: "Referências",
    status: "waiting",
  },
];
export function BackgroundJobs({
  demo: preview = false,
  jobs,
  activeSessionId,
  supported,
  onOpen,
}: {
  demo?: boolean;
  jobs?: readonly BackgroundJob[];
  activeSessionId?: string;
  supported?: boolean;
  onOpen?: (sessionId: string) => void;
} = {}) {
  const trUI = useKitCopy();
  const demo = preview && !jobs && supported === undefined && !onOpen;
  const [active, set] = useState("A");
  const rows = demo ? examples : (jobs ?? []);
  if (!demo && supported !== true) return null;
  return (
    <Panel title={trUI("Em segundo plano")} icon={Layers} demo={demo}>
      {rows.map((job) => (
        <div className="ck-w-pad" key={JSON.stringify([job.sessionId, job.id])}>
          <div className="ck-w-line">
            <strong className="ck-w-grow">
              {trUI.sample(job.label ?? job.id)}
            </strong>
            <Badge status={job.status} />
          </div>
          {job.status === "running" && valid(job.progress) && (
            <div className="ck-w-inline-progress">
              <progress
                max={1}
                value={job.progress}
                aria-label={trUI.label(job.label ?? job.id)}
              />
              <span>{trUI.sample(percent(job.progress))}</span>
            </div>
          )}
          {job.error && (
            <small className="ck-w-warn">{trUI.sample(job.error)}</small>
          )}
          {(demo ? active : activeSessionId) === job.sessionId ? (
            <small className="ck-w-current" role="status">
              <Check size={14} /> {trUI("Conversa aberta ·")}{" "}
              {trUI.sample(job.sessionTitle ?? job.sessionId)}
            </small>
          ) : (
            (onOpen || demo) && (
              <button
                type="button"
                onClick={() =>
                  demo ? set(job.sessionId) : onOpen?.(job.sessionId)
                }
              >
                {trUI("Abrir conversa ·")}{" "}
                {trUI.sample(job.sessionTitle ?? job.sessionId)}
                <ChevronRight size={13} />
              </button>
            )
          )}
        </div>
      ))}
      {!rows.length && <Empty />}
    </Panel>
  );
}
export type ScheduledWork = {
  id: string;
  title: string;
  local: string;
  timeZone: string;
  paused?: boolean;
};
const calendar: ScheduledWork[] = [
  {
    id: "s1",
    title: "Revisar metas",
    local: "2027-01-11T09:00",
    timeZone: "America/Sao_Paulo",
  },
];
type ScheduleTarget = Pick<ScheduledWork, "id" | "title">;
const demoTargets = [
  { id: "goals", title: "Revisar metas" },
  { id: "references", title: "Conferir referências" },
];
export function ScheduledTasks({
  demo: preview = false,
  targets,
  scheduled,
  confirmation,
  onSchedule,
  onPauseChange,
}: {
  confirmation?: string;
  targets?: readonly ScheduleTarget[];
  demo?: boolean;
  scheduled?: readonly ScheduledWork[];
  onPauseChange?: (id: string, paused: boolean) => Command;
  onSchedule?: (
    local: string,
    timeZone: string,
    target: ScheduleTarget,
  ) => Command;
} = {}) {
  const trUI = useKitCopy();
  const demo =
    preview && !scheduled && !onSchedule && !onPauseChange && !targets;
  const choices = demo ? demoTargets : (targets ?? []);
  const [picked, pick] = useState<string>();
  const target =
    choices.find((t) => t.id === picked) ??
    (picked === undefined && (demo || choices.length === 1)
      ? choices[0]
      : undefined);
  const [sample, set] = useState(calendar);
  const [local, setLocal] = useState("");
  const [zone, setZone] = useState(() =>
    demo
      ? "America/Sao_Paulo"
      : Intl.DateTimeFormat().resolvedOptions().timeZone,
  );
  const [error, setError] = useState("");
  const { send, pending, notice } = useRequest(confirmation);
  const rows = demo ? sample : (scheduled ?? []);
  return (
    <Panel title={trUI("Tarefas agendadas")} icon={CalendarClock} demo={demo}>
      {rows.map((row) => (
        <div className="ck-w-pad ck-w-date" key={row.id}>
          <time dateTime={row.local}>
            {trUI.sample(row.local.split("T")[1] ?? row.local)}
          </time>
          <div>
            <strong>{trUI.sample(row.title)}</strong>
            <small>
              {trUI.sample(row.paused && "Em pausa · ")}
              {trUI.sample(
                row.local.split("T")[0]?.split("-").reverse().join("/"),
              )}{" "}
              ·{" "}
              <span title={trUI.label(row.timeZone)}>
                {trUI.label(
                  row.timeZone === "America/Sao_Paulo"
                    ? "São Paulo"
                    : row.timeZone.replaceAll("_", " "),
                )}
              </span>
            </small>
          </div>
          {(demo || onPauseChange) && (
            <button
              type="button"
              disabled={pending}
              aria-label={trUI.label(
                trUI(row.paused ? "Retomar " : "Pausar ") +
                  trUI.sample(row.title) +
                  " · " +
                  row.local,
              )}
              onClick={() => {
                if (demo)
                  set((old) =>
                    old.map((item) =>
                      item.id === row.id
                        ? { ...item, paused: !item.paused }
                        : item,
                    ),
                  );
                else if (onPauseChange)
                  void send(() => onPauseChange(row.id, !row.paused));
              }}
            >
              {row.paused ? (
                <CheckCircle2 size={15} />
              ) : (
                <CirclePause size={15} />
              )}
              {trUI.label(row.paused ? "Retomar" : "Pausar")}
            </button>
          )}
        </div>
      ))}
      {!rows.length && <Empty>{trUI("Nenhum horário confirmado.")}</Empty>}
      {(demo || onSchedule) && (
        <form
          className="ck-w-form"
          onInvalid={(e) => {
            e.preventDefault();
            const field = e.target;
            if (!(field instanceof HTMLInputElement)) return;
            field.focus();
            setError(
              field.type === "datetime-local"
                ? "Preencha a data e a hora do agendamento."
                : "Informe o fuso horário.",
            );
          }}
          onChange={() => setError("")}
          onSubmit={(e) => {
            e.preventDefault();
            if (!target) {
              setError("Escolha uma tarefa para agendar.");
              return;
            }
            const timeZone = zone.trim();
            try {
              if (
                !local ||
                !Number.isFinite(Date.parse(local + "Z")) ||
                !timeZone
              )
                throw Error();
              new Intl.DateTimeFormat("pt-BR", { timeZone });
            } catch {
              setError("Informe uma data, hora e fuso válidos.");
              return;
            }
            setError("");
            if (demo) {
              set((rows) => [
                ...rows,
                {
                  id: "s" + (rows.length + 1),
                  title: target.title,
                  local,
                  timeZone,
                },
              ]);
              setLocal("");
            } else if (onSchedule)
              void send(() => onSchedule(local, timeZone, target));
          }}
        >
          {choices.length > 0 ? (
            <div className="ck-w-target">
              <small>{trUI("Tarefa a agendar")}</small>
              {choices.length === 1 && target ? (
                <strong>{trUI.sample(target.title)}</strong>
              ) : (
                <ChoicePicker
                  title={trUI("Escolher tarefa")}
                  glyph={ListChecks}
                  placeholder={trUI("Buscar tarefa…")}
                  value={target?.id ?? ""}
                  fallback={choices.map((t) => ({
                    id: t.id,
                    label: t.title,
                    hint: t.id,
                  }))}
                  onSelect={(id) => {
                    pick(id);
                    setError("");
                  }}
                  disabled={pending}
                />
              )}
            </div>
          ) : (
            <small>{trUI("Nenhuma tarefa disponível para agendar.")}</small>
          )}
          <label>
            {trUI("Novo horário local")}
            <input
              type="datetime-local"
              value={local}
              required
              onChange={(e) => setLocal(e.target.value)}
            />
          </label>
          <label>
            {trUI("Fuso horário")}
            <input
              value={zone}
              required
              placeholder={trUI("America/Sao_Paulo")}
              onChange={(e) => setZone(e.target.value)}
            />
          </label>
          {error && (
            <span className="ck-w-warn" role="alert">
              {trUI.sample(error)}
            </span>
          )}
          <button type="submit" disabled={pending || !target}>
            {trUI.label(demo ? "Simular agendamento" : "Solicitar agendamento")}
          </button>
        </form>
      )}
      {notice}
    </Panel>
  );
}
