"use client";
import { useKitCopy } from "./locale";
import { useState, type ReactNode } from "react";
import {
  LockKeyhole,
  History,
  CornerDownRight,
  ListFilter,
  X,
  ArrowUpRight,
  BookOpen,
  CalendarClock,
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  CircleAlert,
  Clock3,
  Forward,
  Inbox,
  Mail,
  MailOpen,
  Pause,
  Pencil,
  Play,
  Plus,
  Search,
  Trash2,
  Undo2,
  Zap,
} from "lucide-react";
import { ProceduralMascot } from "./characters";
import {
  botTeam,
  demoBots,
  type PersistentBot,
  type BotBaseProps,
  BotBoundary,
} from "./bot-data";
import "./bot-relations.css";
import {
  TaskTurn,
  simulateTask,
  type BotDialogTask,
  type BotTaskAction,
} from "./bot-task-turn";

export interface BotNotice {
  id: string;
  botId: string;
  title: string;
  detail: string;
  time: string;
  read?: boolean;
  decision?: "approved" | "rejected";
  kind?: "approval" | "handoff" | "routine" | "update";
}
export interface BotInboxProps extends BotBaseProps {
  items?: BotNotice[];
  onItemsChange?: (items: BotNotice[]) => void;
  onOpen?: (item: BotNotice) => void;
}
export interface BotHandoffProps extends BotBaseProps {
  initialText?: string;
  channel?: string;
  onHandoff?: (
    from: string,
    to: string,
    text: string,
    mode: "consult" | "transfer",
  ) => void | string | Promise<void | string>;
  onOpenResult?: (to: string) => void;
}
export interface BotRoutine {
  id: string;
  botId: string;
  title: string;
  trigger: string;
  instruction: string;
  paused?: boolean;
  lastRun?: string;
  event?: boolean;
  nextRun?: string;
}
export interface BotRoutinesProps extends BotBaseProps {
  routines?: BotRoutine[];
  onRoutinesChange?: (items: BotRoutine[]) => void;
  onRun?: (routine: BotRoutine) => void | Promise<void>;
}
export const demoBotNotices: BotNotice[] = [
  {
    id: "approval",
    botId: "vulto",
    kind: "approval",
    title: "Posso incluir a fala de Rosa?",
    detail:
      "O relato identifica a entrevistada. Posso usar apenas o trecho sobre as marés, sem o nome.",
    time: "10:42",
  },
  {
    id: "handoff",
    botId: "nadir",
    kind: "handoff",
    title: "Duas datas precisam de revisão",
    detail:
      "O diário cita a primeira saída em junho. A entrevista menciona julho. Devolvi a comparação a Relé.",
    time: "10:18",
  },
  {
    id: "round",
    botId: "rele",
    kind: "routine",
    title: "Três relatos novos no caderno",
    detail:
      "Separei os relatos por comunidade. Dois falam da mudança no horário de pesca.",
    time: "08:00",
    read: true,
  },
];
export const demoBotRoutines: BotRoutine[] = [
  {
    id: "brief",
    botId: "rele",
    title: "Leitura da manhã",
    trigger: "Segunda a sexta, 8h",
    nextRun: "Amanhã, 8h",
    instruction:
      "Compare os relatos novos com o caderno de campo. Avise se encontrar uma divergência ou se faltar uma fonte.",
    lastRun: "Hoje, 8h · 3 relatos novos",
  },
  {
    id: "match",
    botId: "nadir",
    title: "Conferir as datas",
    event: true,
    trigger: "Ao receber uma entrevista",
    nextRun: "Aguardando entrevista",
    instruction:
      "Verifique as datas no diário e devolva as diferenças a quem enviou a entrevista.",
    lastRun: "Hoje, 10h18 · 2 divergências",
  },
  {
    id: "week",
    botId: "vulto",
    title: "Fechamento da edição",
    trigger: "Sexta, 16h",
    instruction:
      "Reúna os textos revisados e prepare um rascunho para aprovação. Não publique.",
    paused: true,
    lastRun: "Sexta passada · 1 rascunho",
  },
];
function Portrait({ bot, size = 32 }: { bot: PersistentBot; size?: number }) {
  return (
    <ProceduralMascot character={bot.character} size={size} decorative paused />
  );
}
function Sheet({
  base,
  empty,
  emptyText,
  title,
  icon,
  actions,
  children,
}: {
  base: BotBaseProps;
  empty: boolean;
  emptyText: string;
  title: string;
  icon: ReactNode;
  actions?: ReactNode;
  children?: ReactNode;
}) {
  const trUI = useKitCopy();
  const blank = empty || base.state === "empty";
  return (
    <section
      className="ck-bot ck-rel"
      data-presentation={base.presentation ?? "full"}
      aria-label={trUI.label(title)}
    >
      <BotBoundary
        state={base.state === "empty" ? "ready" : base.state}
        onRetry={base.onRetry}
        empty={!botTeam(base).length}
      >
        <header className="ck-rel-head">
          {icon}
          <strong>{trUI.sample(title)}</strong>
          {trUI.sample(!blank && actions)}
        </header>
        {blank ? (
          <p className="ck-rel-empty" role="status">
            {trUI.sample(emptyText)}
          </p>
        ) : (
          children
        )}
      </BotBoundary>
    </section>
  );
}
function Pager({
  index,
  count,
  onChange,
}: {
  index: number;
  count: number;
  onChange: (value: number) => void;
}) {
  const trUI = useKitCopy();
  if (count < 2) return null;
  return (
    <span className="ck-rel-pager">
      <button
        type="button"
        title={trUI("Anterior")}
        aria-label={trUI("Anterior")}
        onClick={() => onChange((index + count - 1) % count)}
      >
        <ChevronLeft />
      </button>
      <span aria-live="polite">
        {index + 1} / {count}
      </span>
      <button
        type="button"
        title={trUI("Próximo")}
        aria-label={trUI("Próximo")}
        onClick={() => onChange((index + 1) % count)}
      >
        <ChevronRight />
      </button>
    </span>
  );
}
const labels = {
  approval: "Decisão",
  handoff: "Repasse",
  routine: "Rotina",
  update: "Atualização",
};
export function BotInbox(props: BotInboxProps = {}) {
  return <InboxView key={props.demo ? "demo" : "host"} {...props} />;
}
function InboxView(props: BotInboxProps) {
  const trUI = useKitCopy();
  const {
    bots = botTeam(props),
    items = props.demo && !props.bots ? demoBotNotices : [],
    onItemsChange,
    onOpen,
    onBotChange,
  } = props;
  const [changes, change] = useState<Record<string, boolean>>({});
  const [decisions, decide] = useState<Record<string, BotNotice["decision"]>>(
    {},
  );
  const [priority, setPriority] = useState(false);
  const focus = props.presentation === "focus";
  const [selected, select] = useState("");
  const [unread, filter] = useState(false);
  const compact = props.presentation === "compact";
  const visible = items.flatMap((item) => {
    const bot = bots.find((x) => x.id === item.botId);
    return bot
      ? [
          {
            ...item,
            bot,
            decision: onItemsChange || !props.demo
              ? item.decision
              : (decisions[item.id] ?? item.decision),
            read: onItemsChange ? item.read : (changes[item.id] ?? item.read),
          },
        ]
      : [];
  });
  const total = visible.filter((x) => !x.read).length;
  const needs = (x: BotNotice) => x.kind === "approval" && !x.decision;
  const rows = visible.filter(
    (x) =>
      (!unread || compact || !x.read || x.id === selected) &&
      (!priority || !focus || needs(x)),
  );
  if (focus) rows.sort((a, b) => Number(needs(b)) - Number(needs(a)));
  function resolve(id: string, decision: NonNullable<BotNotice["decision"]>) {
    if (onItemsChange)
      onItemsChange(
        items.map((x) => (x.id === id ? { ...x, read: true, decision } : x)),
      );
    else {
      decide((old) => ({ ...old, [id]: decision }));
      mark(id, true);
    }
    setPriority(false);
  }
  const current = Math.max(
    0,
    rows.findIndex((x) => x.id === selected),
  );
  function mark(id: string, read: boolean) {
    if (onItemsChange)
      onItemsChange(items.map((x) => (x.id === id ? { ...x, read } : x)));
    else change((old) => ({ ...old, [id]: read }));
  }
  return (
    <Sheet
      base={props}
      empty={!visible.length}
      title={trUI("Atualizações")}
      emptyText="Nenhuma atualização por enquanto."
      icon={<Inbox />}
      actions={
        compact ? (
          <Pager
            index={current}
            count={rows.length}
            onChange={(i) => select(rows[i].id)}
          />
        ) : (
          <button
            type="button"
            aria-pressed={unread}
            onClick={() => {
              select("");
              filter(!unread);
            }}
          >
            {trUI("Não lidas ·")} {total}
          </button>
        )
      }
    >
      {focus && (
        <div className="ck-rel-filter">
          <button
            type="button"
            aria-pressed={!priority}
            onClick={() => setPriority(false)}
          >
            {trUI("Tudo")}
          </button>
          <button
            type="button"
            aria-pressed={priority}
            onClick={() => setPriority(true)}
          >
            <ListFilter />
            {trUI("Decisões ·")} {visible.filter(needs).length}
          </button>
        </div>
      )}
      {!rows.length && (
        <p role="status" className="ck-rel-empty">
          {trUI.label(
            priority && focus
              ? "Nenhuma decisão com esse filtro."
              : "Todas as atualizações foram lidas.",
          )}
        </p>
      )}
      {rows.map((row, i) => {
        if (compact && i !== current) return null;
        const expanded = compact || focus || selected === row.id;
        const head = (
          <>
            <Portrait bot={row.bot} />
            <span className="ck-rel-copy">
              <span className="ck-rel-by">
                {trUI.sample(row.bot.name)}
                <span data-kind={row.kind}>
                  {trUI.label(
                    row.decision
                      ? row.decision === "approved"
                        ? "Aprovada"
                        : "Recusada"
                      : labels[row.kind ?? "update"],
                  )}
                </span>
                <time>{trUI.sample(row.time)}</time>
              </span>
              <strong>
                {!row.read && (
                  <span
                    className="ck-rel-dot"
                    aria-label={trUI("Não lida")}
                    role="img"
                  />
                )}
                {trUI.sample(row.title)}
              </strong>
              {!expanded && (
                <span className="ck-rel-preview">
                  {trUI.sample(row.detail)}
                </span>
              )}
            </span>
          </>
        );
        return (
          <article
            className="ck-rel-row"
            key={row.id}
            data-priority={needs(row)}
            data-read={!!row.read}
          >
            {compact || focus ? (
              <div className="ck-rel-issue">{head}</div>
            ) : (
              <button
                type="button"
                className="ck-rel-issue"
                aria-expanded={expanded}
                onClick={() => {
                  select(expanded ? "" : row.id);
                  if (!expanded && !row.read) mark(row.id, true);
                }}
              >
                {head}
                <ChevronDown />
              </button>
            )}
            {expanded && (
              <div className="ck-rel-detail">
                <p>{trUI.sample(row.detail)}</p>
                {needs(row) && (props.demo || onItemsChange) && (
                  <div className="ck-rel-choice">
                    {!onItemsChange && <small>{trUI("Decisão local")}</small>}
                    <button
                      type="button"
                      onClick={() => resolve(row.id, "rejected")}
                    >
                      <X />
                      {trUI("Recusar")}
                    </button>
                    <button
                      type="button"
                      className="ck-rel-go"
                      onClick={() => resolve(row.id, "approved")}
                    >
                      <Check />
                      {trUI("Aprovar")}
                    </button>
                  </div>
                )}
                {row.decision && (
                  <strong role="status">
                    {trUI.label(
                      row.decision === "approved"
                        ? "Aprovação registrada"
                        : "Proposta recusada",
                    )}
                  </strong>
                )}
                <div className="ck-rel-actions">
                  <button
                    type="button"
                    onClick={() => {
                      mark(row.id, !row.read);
                      if (unread) select("");
                    }}
                  >
                    {row.read ? <Mail /> : <MailOpen />}
                    {trUI.label(
                      row.read ? "Marcar como não lida" : "Marcar como lida",
                    )}
                  </button>
                  {(onOpen || onBotChange) && (
                    <button
                      type="button"
                      className="ck-rel-go"
                      onClick={() => {
                        if (!row.read) mark(row.id, true);
                        if (onOpen)
                          onOpen({
                            ...items.find((x) => x.id === row.id)!,
                            read: true,
                          });
                        else onBotChange?.(row.botId);
                      }}
                    >
                      {trUI("Abrir conversa")} <ArrowUpRight />
                    </button>
                  )}
                </div>
              </div>
            )}
          </article>
        );
      })}
    </Sheet>
  );
}
export function BotHandoff(props: BotHandoffProps = {}) {
  const trUI = useKitCopy();
  const { bots = botTeam(props), botId = bots[0]?.id } = props;
  const from = bots.find((x) => x.id === botId);
  return (
    <Sheet
      base={props}
      title={trUI.label(
        props.channel ??
          (props.demo ? "Revisão da abertura" : "Delegar"),
      )}
      emptyText="Escolha um bot de origem e pelo menos um colega para receber a tarefa."
      icon={<Forward />}
      empty={!from || bots.length < 2}
      actions={
        props.demo &&
        !props.onHandoff && (
          <span className="ck-rel-caption">{trUI("Simulação local")}</span>
        )
      }
    >
      {from && (
        <Transfer key={JSON.stringify([!!props.demo, from.id, props.presentation])} from={from} {...props} />
      )}
    </Sheet>
  );
}

function Transfer({
  from,
  demo,
  bots = botTeam({ demo }),
  presentation,
  initialText,
  onHandoff,
  onOpenResult,
}: BotHandoffProps & { from: PersistentBot }) {
  const trUI = useKitCopy();
  const text =
    initialText ??
    (demo ? "Confira a hora da saída das canoas nas duas entrevistas." : "");
  const agents =
    bots === demoBots && !onHandoff
      ? bots.map((b) =>
          b.status === "away" ? { ...b, status: "available" as const } : b,
        )
      : bots;
  const [sequence, restart] = useState(0);
  const [task, setTask] = useState<BotDialogTask | undefined>(() => {
    const peer = agents.find((b) => b.id !== from.id && b.status !== "away");
    return demo && !onHandoff && presentation === "focus" && peer
      ? {
          id: "sample",
          from: from.id,
          to: peer.id,
          mode: "consult",
          status: "paused",
          text,
          reason: "Falta confirmar o horário no diário de campo.",
        }
      : undefined;
  });
  const target = agents.find((b) => b.id === task?.to);
  const [pending, wait] = useState(false);
  async function act(action: BotTaskAction) {
    if (action.type === "open" && task) return onOpenResult?.(task.to);
    const next = simulateTask("sample", from.id, action, task);
    setTask(next);
    if (!onHandoff || !next || next.status !== "running") return;
    wait(true);
    try {
      const result = await onHandoff(from.id, next.to, next.text, next.mode);
      setTask({
        ...next,
        status: "done",
        result: typeof result === "string" ? result : undefined,
      });
    } catch {
      setTask({
        ...next,
        status: "failed",
        reason: "Não foi possível enviar o pedido.",
      });
    } finally {
      wait(false);
    }
  }
  return (
    <div className="ck-handoff-turn">
      <div className="ck-handoff-message">
        <Portrait bot={from} size={28} />
        <div>
          <strong>{trUI.sample(from.name)}</strong>
          <p>
            {trUI.label(
              !demo
                ? text || from.activity
                : onHandoff || initialText
                  ? "Vou pedir apoio para concluir a revisão."
                  : presentation === "compact"
                    ? "Minha parte está pronta. Quem assume a checagem final?"
                    : "Os relatos não deixam claro a que horas os barcos saíram.",
            )}
          </p>
        </div>
      </div>
      <TaskTurn
        key={sequence}
        bots={agents}
        from={from.id}
        text={text}
        task={task}
        initialMode={presentation === "compact" ? "transfer" : "consult"}
        showEditor={presentation !== "focus" || !!onHandoff || sequence > 0}
        onAction={act}
        locked={pending || (!demo && !onHandoff)}
        onDemoResult={
          demo && !onHandoff && task
            ? () =>
                setTask({
                  ...task,
                  status: "done",
                  result: "As duas entrevistas confirmam a saída às 6h40.",
                })
            : undefined
        }
        canOpen={!!onOpenResult}
      />
      {task?.status === "done" && (
        <div className="ck-handoff-message" role="status">
          {target && <Portrait bot={target} size={28} />}
          <div>
            <strong>{trUI.sample(target?.name)}</strong>
            <p>{trUI.sample(task.result || "Pedido recebido.")}</p>
          </div>
        </div>
      )}
      {(task?.status === "done" || task?.status === "cancelled") && (
        <button
          type="button"
          className="ck-handoff-reset"
          onClick={() => {
            setTask(undefined);
            restart((s) => s + 1);
          }}
        >
          <Plus />
          {trUI("Novo pedido")}
        </button>
      )}
    </div>
  );
}

export function BotRoutines(props: BotRoutinesProps = {}) {
  const trUI = useKitCopy();
  const {
    bots = botTeam(props),
    botId,
    routines = props.demo && !props.bots ? demoBotRoutines : [],
    onRoutinesChange,
    onRun,
  } = props;
  const [selection, select] = useState<string | null>(null);
  const [changes, patch] = useState<Record<string, Partial<BotRoutine>>>({});
  const [pending, wait] = useState<string>(),
    [failure, fail] = useState<string>();
  const focus = props.presentation === "focus";
  const [ownerId, setOwner] = useState("");
  const items = onRoutinesChange || !props.demo
    ? routines
    : routines.map((x) => ({ ...x, ...changes[x.id] }));
  const eligible = items.filter(
    (r) =>
      (botId === undefined || r.botId === botId) &&
      bots.some((x) => x.id === r.botId),
  );
  const owners = bots.filter((b) => eligible.some((r) => r.botId === b.id));
  const chosen = owners.find((o) => o.id === ownerId) ?? owners[0];
  const rows = focus
    ? eligible.filter((r) => r.botId === chosen?.id)
    : eligible;
  const compact = props.presentation === "compact";
  const current = Math.max(
    0,
    rows.findIndex((x) => x.id === selection),
  );
  function update(id: string, values: Partial<BotRoutine>) {
    if (onRoutinesChange)
      onRoutinesChange(
        items.map((x) => (x.id === id ? { ...x, ...values } : x)),
      );
    else patch((old) => ({ ...old, [id]: { ...old[id], ...values } }));
  }
  async function run(row: BotRoutine) {
    if (row.paused || pending) return;
    wait(row.id);
    fail(undefined);
    try {
      await onRun?.(row);
      update(row.id, {
        lastRun: onRun
          ? "Agora · Solicitação enviada"
          : "Agora · Execução simulada",
      });
    } catch {
      fail(row.id);
    } finally {
      wait(undefined);
    }
  }
  return (
    <Sheet
      base={props}
      icon={<CalendarClock />}
      title={trUI("Rotinas")}
      emptyText="Nenhuma rotina agendada."
      empty={!rows.length}
      actions={
        compact ? (
          <Pager
            index={current}
            count={rows.length}
            onChange={(i) => select(rows[i].id)}
          />
        ) : (
          <small>
            {rows.filter((x) => !x.paused).length} {trUI("de")} {rows.length}{" "}
            {trUI.label(rows.length === 1 ? "ativa" : "ativas")}
          </small>
        )
      }
    >
      {focus && (
        <div
          className="ck-rel-filter"
          role="group"
          aria-label={trUI("Responsável pela rotina")}
        >
          {owners.map((o) => (
            <button
              type="button"
              key={o.id}
              aria-pressed={chosen?.id === o.id}
              onClick={() => {
                setOwner(o.id);
                select(null);
              }}
            >
              <Portrait bot={o} size={23} />
              {trUI.sample(o.name)}
            </button>
          ))}
        </div>
      )}
      {rows.map((row, i) => {
        if (compact && i !== current) return null;
        const owner = bots.find((x) => x.id === row.botId)!;
        const expanded =
          compact ||
          focus ||
          (selection === null ? i === 0 : selection === row.id);
        const lead = (
          <>
            <span className="ck-rel-cycle" data-paused={!!row.paused}>
              {row.paused ? <Pause /> : row.event ? <Zap /> : <Clock3 />}
            </span>
            <span className="ck-rel-copy">
              <strong>{trUI.sample(row.title)}</strong>
              <small>
                {trUI.label(row.paused ? "Pausada · " : "")}
                {trUI.sample(row.trigger)}
              </small>
            </span>
          </>
        );
        return (
          <article
            className="ck-rel-row ck-rel-schedule"
            data-paused={!!row.paused}
            key={row.id}
          >
            {compact || focus ? (
              <div className="ck-rel-issue">{lead}</div>
            ) : (
              <button
                type="button"
                className="ck-rel-issue"
                aria-expanded={expanded}
                onClick={() => select(expanded ? "" : row.id)}
              >
                {lead}
                <ChevronDown />
              </button>
            )}
            {expanded && (
              <div className="ck-rel-detail">
                <div className="ck-rel-owner">
                  <Portrait bot={owner} size={24} />
                  {trUI.sample(owner.name)}
                  <small role="status">
                    {trUI.sample(row.lastRun ?? "Ainda não executada")}
                  </small>
                </div>
                {row.nextRun && !row.paused && (
                  <small className="ck-rel-next">
                    <CornerDownRight />
                    {trUI.sample(row.nextRun)}
                  </small>
                )}
                {!compact && <p>{trUI.sample(row.instruction)}</p>}
                {failure === row.id && (
                  <p role="alert">
                    <CircleAlert />
                    {trUI("Falha na execução. Tente novamente.")}
                  </p>
                )}
                <div className="ck-rel-actions">
                  <button
                    type="button"
                    disabled={!!pending || (!props.demo && !onRoutinesChange)}
                    onClick={() => {
                      fail(undefined);
                      update(row.id, { paused: !row.paused });
                    }}
                  >
                    {row.paused ? <Play /> : <Pause />}
                    {trUI.label(row.paused ? "Retomar" : "Pausar")}
                  </button>
                  {!row.paused && (props.demo || onRun) && (
                    <button
                      type="button"
                      className="ck-rel-go"
                      disabled={!!pending}
                      onClick={() => void run(row)}
                    >
                      <Play />
                      {trUI.label(
                        pending === row.id
                          ? "Executando…"
                          : onRun
                            ? "Executar agora"
                            : "Simular agora",
                      )}
                    </button>
                  )}
                </div>
              </div>
            )}
          </article>
        );
      })}
    </Sheet>
  );
}
const normalize = (s: string) =>
  s
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLocaleLowerCase("pt-BR")
    .trim();
export interface BotMemoryDetail {
  source: string;
  scope: string;
  used?: string;
  history?: string[];
}
export interface BotMemoryProps extends BotBaseProps {
  details?: Record<string, BotMemoryDetail>;
}
const demoDetails: Record<string, BotMemoryDetail> = Object.fromEntries(
  demoBots.flatMap((b) =>
    b.memory.map((text, index) => [
      text,
      {
        source: index ? "Entrevista no cais" : "Revisão da pauta",
        scope: "Privada",
        used: index ? "Ontem, 17h" : "Hoje, 9h12",
        history: [
          index
            ? "Você definiu esta regra na entrevista."
            : "Você confirmou a preferência na revisão.",
        ],
      },
    ]),
  ),
);
export function BotMemory(props: BotMemoryProps = {}) {
  const trUI = useKitCopy();
  const { bots = botTeam(props), botId = bots[0]?.id, onUpdateBot } = props;
  const [edits, patch] = useState<Record<string, string[]>>({});
  const bot = bots.find((x) => x.id === botId);
  const memory = bot && ((props.demo && !onUpdateBot && edits[bot.id]) || bot.memory);
  const compact = props.presentation === "compact";
  return (
    <Sheet
      base={props}
      title={trUI("Memória")}
      emptyText="Nenhuma memória para este bot."
      icon={<BookOpen />}
      empty={!bot}
      actions={
        bot && (
          <span className="ck-rel-caption">
            <Portrait bot={bot} size={24} />
            {trUI.sample(bot.name)}
          </span>
        )
      }
    >
      {bot && memory && (
        <Notes
          key={JSON.stringify([!!props.demo, bot.id])}
          memory={memory}
          editable={!!(props.demo || onUpdateBot)}
          compact={compact}
          focus={props.presentation === "focus"}
          details={
            props.details ?? (props.demo && !props.bots ? demoDetails : {})
          }
          save={(next) => {
            if (onUpdateBot) onUpdateBot({ ...bot, memory: next });
            else patch((old) => ({ ...old, [bot.id]: next }));
          }}
        />
      )}
    </Sheet>
  );
}
function Notes({
  editable,
  memory,
  compact,
  focus,
  details,
  save,
}: {
  editable: boolean;
  memory: string[];
  compact: boolean;
  focus: boolean;
  details: Record<string, BotMemoryDetail>;
  save: (next: string[]) => void;
}) {
  const trUI = useKitCopy();
  const [draft, edit] = useState<{
    index: number;
    text: string;
    original?: string;
  }>();
  const [overrides, refine] = useState<Record<string, BotMemoryDetail>>({});
  const describe = (text: string) =>
    (Object.hasOwn(overrides, text) ? overrides[text] : undefined) ??
    (Object.hasOwn(details, text) ? details[text] : undefined) ?? {
      source: "Origem não informada",
      scope: "Escopo não informado",
    };
  const [previous, retain] = useState<{ index: number; text: string }>();
  const [query, search] = useState("");
  const rows = memory
    .map((text, index) => ({ text, index }))
    .filter((x) => !compact || normalize(x.text).includes(normalize(query)));
  const duplicate =
    draft &&
    memory.some(
      (s, i) => i !== draft.index && normalize(s) === normalize(draft.text),
    );
  const conflict =
    draft && draft.index >= 0 && draft.original !== memory[draft.index];
  const editor = draft && (
    <form
      className="ck-rel-editor"
      onSubmit={(e) => {
        e.preventDefault();
        if (!draft.text.trim() || duplicate || conflict) return;
        const next = memory.slice();
        if (draft.index === -1) {
          next.unshift(draft.text.trim());
          search("");
        } else next[draft.index] = draft.text.trim();
        const old = draft.original ? describe(draft.original) : null;
        refine((prev) => ({
          ...prev,
          [draft.text.trim()]: {
            scope: old?.scope ?? "Privada",
            source: old?.source ?? "Adicionada por você",
            used: old?.used,
            history: draft.original
              ? [draft.original, ...(old?.history ?? [])]
              : ["Criada nesta sessão"],
          },
        }));
        save(next);
        edit(undefined);
        retain(undefined);
      }}
    >
      <textarea
        rows={2}
        autoFocus
        aria-label={trUI("Texto da memória")}
        value={draft.text}
        placeholder={trUI("O que este bot deve lembrar?")}
        onChange={(e) => edit({ ...draft, text: e.target.value })}
        onKeyDown={(e) => {
          if (e.key === "Escape") {
            e.stopPropagation();
            edit(undefined);
          }
        }}
      />
      {conflict ? (
        <small role="alert">
          {trUI("A memória mudou. Feche e abra a edição novamente.")}
        </small>
      ) : duplicate ? (
        <small role="status">
          {trUI("Este bot já guarda essa informação.")}
        </small>
      ) : null}
      <div className="ck-rel-actions">
        <button type="button" onClick={() => edit(undefined)}>
          {trUI("Cancelar")}
        </button>
        <button
          type="submit"
          className="ck-rel-go"
          disabled={!draft.text.trim() || duplicate || conflict}
        >
          <Check />
          {trUI("Salvar")}
        </button>
      </div>
    </form>
  );
  return (
    <div className="ck-rel-notes">
      {compact && (
        <label>
          <Search />
          <input
            type="search"
            aria-label={trUI("Buscar na memória")}
            placeholder={trUI("Buscar na memória")}
            disabled={!!draft}
            value={query}
            onChange={(e) => search(e.target.value)}
          />
        </label>
      )}
      {draft?.index === -1 && editor}
      {!rows.length && !draft && (
        <p className="ck-rel-empty" role="status">
          {trUI.label(
            memory.length
              ? "Nenhuma lembrança encontrada."
              : "Este bot ainda não guardou informações.",
          )}
        </p>
      )}
      {rows.map(({ text, index }) =>
        draft?.index === index ? (
          <div key={index}>{editor}</div>
        ) : (
          <div className="ck-rel-entry" key={index}>
            {focus && (
              <small className="ck-rel-origin">
                <History />
                {trUI.sample(describe(text).used ?? "Sem uso registrado")}
              </small>
            )}
            <div className="ck-rel-note">
              {!editable ? (
                <span>{trUI.sample(text)}</span>
              ) : (
                <>
                  <button
                    className="ck-rel-note-text"
                    type="button"
                    disabled={!!draft}
                    aria-label={trUI.label("Editar memória · " + text)}
                    onClick={() => edit({ index, text, original: text })}
                  >
                    {trUI.sample(text)}
                    <Pencil />
                  </button>
                  <button
                    type="button"
                    className="ck-rel-remove"
                    title={trUI("Esquecer")}
                    aria-label={trUI.label("Esquecer · " + text)}
                    disabled={!!draft}
                    onClick={() => {
                      retain({ index, text });
                      save(memory.filter((_, i) => i !== index));
                    }}
                  >
                    <Trash2 />
                  </button>
                </>
              )}
            </div>
            {!compact && (
              <details open={focus}>
                <summary>
                  <span>
                    <LockKeyhole />
                    {trUI.sample(describe(text).scope)}
                  </span>
                  <span>{trUI.sample(describe(text).source)}</span>
                  <ChevronDown />
                </summary>
                {!focus && (
                  <small>
                    {trUI("Último uso ·")}{" "}
                    {trUI.sample(describe(text).used ?? "Sem registro")}
                  </small>
                )}
                <ol>
                  {(describe(text).history ?? ["Sem histórico anterior"]).map(
                    (event, i) => (
                      <li key={i}>{trUI.sample(event)}</li>
                    ),
                  )}
                </ol>
              </details>
            )}
          </div>
        ),
      )}
      <div className="ck-rel-actions">
        {editable && !draft && (
          <button type="button" onClick={() => edit({ index: -1, text: "" })}>
            <Plus />
            {trUI("Guardar memória")}
          </button>
        )}
        {previous && !draft && !memory.includes(previous.text) && (
          <button
            type="button"
            onClick={() => {
              const next = memory.slice();
              next.splice(previous.index, 0, previous.text);
              save(next);
              retain(undefined);
              search("");
            }}
          >
            <Undo2 />
            {trUI("Desfazer")}
          </button>
        )}
      </div>
    </div>
  );
}
