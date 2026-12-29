"use client";
import { useKitCopy } from "./locale";
import { useState, type ReactNode } from "react";
import {
  ArrowUpRight,
  BookOpen,
  ChevronDown,
  ChevronRight,
  ChevronLeft,
  Check,
  type LucideIcon,
  FileText,
  FolderOpen,
  ListFilter,
  ListTodo,
  Radio,
  UserRoundCheck,
  X,
} from "lucide-react";
import {
  BotBoundary,
  botTeam,
  demoBots,
  type BotBaseProps,
  type PersistentBot,
} from "./bot-data";
import { ProceduralMascot } from "./characters";
import { ChoicePicker } from "./pickers";
import { localAdvance, stage, type WorkStatus } from "./bot-work-state";
import "./bot-work.css";

export type BotWorkItem = {
  id: string;
  botId: string;
  title: string;
  detail: string;
  time: string;
  linked?: boolean;
  /** The host owns transitions in the source channel. */
  channelManaged?: boolean;
  status: WorkStatus;
  artifact?: { title: string; body: string };
};
export interface BotWorkProps extends BotBaseProps {
  /** Most recent first. Supply only the records visible in the current context. */
  items?: BotWorkItem[];
  onItemsChange?: (next: BotWorkItem[]) => void;
  onOpen?: (item: BotWorkItem) => void;
}
export const demoBotWork: BotWorkItem[] = [
  {
    id: "lead",
    botId: "vulto",
    title: "Abertura da matéria",
    detail: "A frase de abertura é uma metáfora. Aprovar a versão sem aspas?",
    time: "10h42",
    status: "review",
    artifact: {
      title: "Abertura · v2.md",
      body: "O relógio da vila é a maré. Às 6h40, quatro famílias deixam o cais. Na volta, o ritmo da pesca cede lugar ao trabalho de separar as redes.\n\nA cena foi reconstituída a partir do diário de campo. As famílias pediram que seus nomes fossem preservados.",
    },
  },
  {
    id: "tides",
    botId: "nadir",
    title: "Conferência da maré",
    detail:
      "Cruzando os horários do caderno com a tábua de marés de sexta-feira.",
    time: "10h18",
    status: "active",
  },
  {
    id: "notes",
    botId: "rele",
    title: "Três relatos do cais",
    detail:
      "Separei os horários de saída e chegada. O terceiro relato ainda precisa de autorização.",
    time: "9h54",
    status: "done",
    artifact: {
      title: "Caderno de campo.md",
      body: "06h40 · Saída\nQuatro famílias embarcam antes de o sol tocar a água.\n\n13h10 · Chegada\nDois barcos atracam juntos. As famílias se revezam para separar a pesca.\n\nA conferir\nAutorização do terceiro depoimento.",
    },
  },
  {
    id: "images",
    botId: "rele",
    title: "Legendas das fotografias",
    detail: "Identificar a hora e o local de cada foto, sem publicar nomes.",
    time: "9h20",
    status: "queued",
  },
  {
    id: "fact",
    botId: "nadir",
    title: "Mapa das fontes",
    detail: "Duas entrevistas e um diário de campo. Atribuições conferidas.",
    time: "Ontem",
    status: "done",
    artifact: {
      title: "Mapa das fontes.txt",
      body: "Diário de campo\nObservação direta da saída dos barcos às 6h40.\n\nEntrevista 01\nComo a maré determina a hora de embarque.\n\nEntrevista 02\nDivisão do trabalho na volta.",
    },
  },
];
const stages = Object.keys(stage) as WorkStatus[];
function avatar(bot: PersistentBot, size = 26) {
  return (
    <ProceduralMascot character={bot.character} size={size} decorative paused />
  );
}
function StatusMark({ item }: { item: BotWorkItem }) {
  const trUI = useKitCopy();
  const { icon: Icon, name } = stage[item.status];
  return (
    <span className="ck-bw-mark" data-step={item.status}>
      <Icon size={14} />
      {trUI.sample(name)}
    </span>
  );
}
function useWork(p: BotWorkProps) {
  const { bots = botTeam(p), presentation = "full" } = p;
  const [local, setLocal] = useState<BotWorkItem[]>();
  const [chosen, select] = useState("");
  const [expanded, expand] = useState("");
  const all =
    p.items ?? (p.demo && bots === demoBots ? (local ?? demoBotWork) : []);
  const people = new Map(bots.map((b) => [b.id, b]));
  const rows = all.filter(
    (r) => people.has(r.botId) && (!p.botId || p.botId === r.botId),
  );
  const bot = (r: BotWorkItem) => people.get(r.botId)!;
  const canEdit = !!p.onItemsChange || !p.items;
  function change(row: BotWorkItem, patch: Partial<BotWorkItem>) {
    if (!canEdit || row.channelManaged) return;
    const next = all.map((r) => (r.id === row.id ? { ...r, ...patch } : r));
    if (!p.items) setLocal(next);
    p.onItemsChange?.(next);
  }
  function current(list: BotWorkItem[]) {
    return list.find((r) => r.id === chosen) ?? list[0];
  }
  return {
    bots,
    presentation,
    all,
    rows,
    bot,
    change,
    canEdit,
    current,
    select,
    expanded,
    expand,
    onOpen: p.onOpen,
  };
}
type Work = ReturnType<typeof useWork>;
function Pane({
  p,
  title,
  icon: Icon,
  children,
  tools,
  empty,
  emptyLabel,
}: {
  p: BotWorkProps;
  title: string;
  icon: LucideIcon;
  children?: ReactNode;
  tools?: ReactNode;
  empty: boolean;
  emptyLabel: string;
}) {
  const trUI = useKitCopy();
  return (
    <section
      className="ck-bot ck-bw"
      data-presentation={p.presentation ?? "full"}
      aria-label={trUI.label(title)}
    >
      <BotBoundary
        state={p.state}
        empty={!botTeam(p).length}
        onRetry={p.onRetry}
      >
        <div className="ck-bw-panel">
          <header>
            <span>
              <Icon size={17} />
              {trUI.sample(title)}
            </span>
            {trUI.sample(!empty && tools)}
          </header>
          {empty ? (
            <p role="status" className="ck-bw-blank">
              {trUI.sample(emptyLabel)}
            </p>
          ) : (
            children
          )}
        </div>
      </BotBoundary>
    </section>
  );
}
function Pager({ w, list }: { w: Work; list: BotWorkItem[] }) {
  const trUI = useKitCopy();
  if (list.length < 2) return null;
  const i = list.indexOf(w.current(list));
  return (
    <div className="ck-bw-pager">
      <button
        type="button"
        aria-label={trUI("Anterior")}
        onClick={() => w.select(list[(i + list.length - 1) % list.length].id)}
      >
        <ChevronLeft size={16} />
      </button>
      <span aria-live="polite">
        {i + 1} / {list.length}
      </span>
      <button
        type="button"
        aria-label={trUI("Próximo")}
        onClick={() => w.select(list[(i + 1) % list.length].id)}
      >
        <ChevronRight size={16} />
      </button>
    </div>
  );
}
function Owner({ bot }: { bot: PersistentBot }) {
  const trUI = useKitCopy();
  return (
    <span className="ck-bw-owner">
      {avatar(bot, 21)}
      {trUI.sample(bot.name)}
    </span>
  );
}
function Open({ w, item }: { w: Work; item: BotWorkItem }) {
  const trUI = useKitCopy();
  return w.onOpen ? (
    <button
      type="button"
      className="ck-bw-link"
      onClick={() => w.onOpen?.(item)}
    >
      {trUI("Abrir conversa")} <ArrowUpRight size={14} />
    </button>
  ) : null;
}
function Choices({ w, item }: { w: Work; item: BotWorkItem }) {
  const trUI = useKitCopy();
  if (!w.canEdit || item.channelManaged) return <Owner bot={w.bot(item)} />;
  return (
    <ChoicePicker
      title={trUI("Atribuir a")}
      glyph={UserRoundCheck}
      value={item.botId}
      fallback={w.bots.map((b) => ({
        id: b.id,
        label: b.name,
        description: b.role,
        icon: avatar(b),
      }))}
      onSelect={(botId) => w.change(item, { botId })}
      renderTrigger={() => (
        <>
          <Owner bot={w.bot(item)} />
          <ChevronDown size={14} />
        </>
      )}
    />
  );
}
function Group({
  label,
  count,
  children,
}: {
  label: ReactNode;
  count: number;
  children: ReactNode;
}) {
  const trUI = useKitCopy();
  return (
    <div className="ck-bw-group">
      <div className="ck-bw-group-name">
        {trUI.sample(label)}
        <small>{count}</small>
      </div>
      {children}
    </div>
  );
}
export function BotAssignment(p: BotWorkProps = {}) {
  const trUI = useKitCopy();
  const w = useWork({ ...p, botId: undefined }),
    rows = w.rows.filter((r) => stage[r.status].group !== "closed");
  const chosen = rows.find((r) => r.botId === p.botId) ?? rows[0];
  const list = chosen ? [chosen, ...rows.filter((r) => r !== chosen)] : [];
  const item = w.current(list);
  return (
    <Pane
      p={p}
      title={trUI("Responsáveis")}
      icon={UserRoundCheck}
      tools={
        w.presentation === "focus" ? (
          <small>
            {rows.length} {trUI("tarefas")}
          </small>
        ) : (
          <Pager w={w} list={list} />
        )
      }
      empty={!item}
      emptyLabel="Nenhuma tarefa para distribuir."
    >
      {w.presentation === "focus"
        ? w.bots.map((b) => {
            const group = rows.filter((i) => i.botId === b.id);
            return (
              <Group key={b.id} label={<Owner bot={b} />} count={group.length}>
                {group.length ? (
                  group.map((r) => (
                    <div className="ck-bw-assigned" key={r.id}>
                      <strong>{trUI.sample(r.title)}</strong>
                      <Choices w={w} item={r} />
                    </div>
                  ))
                ) : (
                  <small>{trUI("Sem tarefas abertas")}</small>
                )}
              </Group>
            );
          })
        : item && (
            <>
              <div className="ck-bw-task">
                <StatusMark item={item} />
                <strong>{trUI.sample(item.title)}</strong>
                <p>{trUI.sample(item.detail)}</p>
              </div>
              {w.presentation === "compact" ? (
                <div className="ck-bw-assigned">
                  <small>{trUI("Responsável")}</small>
                  <Choices item={item} w={w} />
                </div>
              ) : (
                <div
                  role="group"
                  aria-label={trUI("Escolher responsável")}
                  className="ck-bw-people"
                >
                  {w.bots.map((b) => {
                    const count = rows.filter((r) => r.botId === b.id).length;
                    const active = b.id === item.botId;
                    return (
                      <button
                        type="button"
                        key={b.id}
                        disabled={!w.canEdit || item.channelManaged}
                        aria-pressed={active}
                        onClick={() => w.change(item, { botId: b.id })}
                      >
                        {avatar(b, 32)}
                        <span>
                          <strong>{trUI.sample(b.name)}</strong>
                          <small>{trUI.sample(b.role)}</small>
                        </span>
                        <span className="ck-bw-load">
                          <span aria-hidden="true">
                            {[0, 1, 2].map((i) => (
                              <i key={i} data-on={i < count} />
                            ))}
                          </span>
                          {trUI.label(
                            count === 1 ? "1 tarefa" : count + " tarefas",
                          )}
                        </span>
                        {active ? <Check size={16} /> : <span />}
                      </button>
                    );
                  })}
                </div>
              )}
              <footer>
                <span role="status">
                  {trUI("Com")} {trUI.sample(w.bot(item).name)}
                </span>
                <Open w={w} item={item} />
              </footer>
            </>
          )}
    </Pane>
  );
}
function Detail({
  w,
  item,
  action = false,
}: {
  w: Work;
  item: BotWorkItem;
  action?: boolean;
}) {
  const trUI = useKitCopy();
  const advance = localAdvance(item);
  return (
    <div className="ck-bw-detail">
      <p>{trUI.sample(item.detail)}</p>
      {item.artifact && (
        <details>
          <summary>
            <FileText size={15} />
            {trUI.sample(item.artifact.title)}
            <ChevronRight size={14} />
          </summary>
          <div className="ck-bw-paper">{trUI.sample(item.artifact.body)}</div>
        </details>
      )}
      <div className="ck-bw-actions">
        <Open w={w} item={item} />
        {action && advance && w.canEdit && (
          <button
            type="button"
            className="ck-bw-act"
            onClick={() => w.change(item, { status: advance.next })}
          >
            {trUI.sample(advance.label)}
            <ChevronRight size={15} />
          </button>
        )}
      </div>
    </div>
  );
}
function Line({
  w,
  item,
  timeline = false,
  action = false,
  owner = true,
}: {
  w: Work;
  item: BotWorkItem;
  timeline?: boolean;
  action?: boolean;
  owner?: boolean;
}) {
  const trUI = useKitCopy();
  const open = w.expanded === item.id;
  return (
    <div className="ck-bw-line" data-open={open} data-timeline={timeline}>
      <button
        type="button"
        aria-expanded={open}
        onClick={() => w.expand(open ? "" : item.id)}
      >
        {timeline ? (
          <time>{trUI.sample(item.time)}</time>
        ) : (
          owner && avatar(w.bot(item), 26)
        )}
        <span className="ck-bw-copy">
          <strong>{trUI.sample(item.title)}</strong>
          <span>
            {owner && <span>{trUI.sample(w.bot(item).name)}</span>}
            <StatusMark item={item} />
            {!timeline && <time>{trUI.sample(item.time)}</time>}
          </span>
        </span>
        {item.artifact && <FileText size={14} />}
        <ChevronDown size={15} />
      </button>
      {open && <Detail item={item} w={w} action={action} />}
    </div>
  );
}
function People({
  w,
  list,
  action = false,
}: {
  w: Work;
  list: BotWorkItem[];
  action?: boolean;
}) {
  return w.bots.map((b) => {
    const rows = list.filter((r) => r.botId === b.id);
    return rows.length ? (
      <Group key={b.id} count={rows.length} label={<Owner bot={b} />}>
        {rows.map((r) => (
          <Line key={r.id} w={w} item={r} action={action} owner={false} />
        ))}
      </Group>
    ) : null;
  });
}
export function BotActivityStream(p: BotWorkProps = {}) {
  const trUI = useKitCopy();
  const w = useWork(p);
  const [files, onlyFiles] = useState(false);
  const rows = files ? w.rows.filter((r) => r.artifact) : w.rows;
  const item = w.current(rows);
  return (
    <Pane
      p={p}
      title={trUI("Atividade")}
      icon={Radio}
      empty={!w.rows.length}
      emptyLabel="Nenhum evento registrado."
      tools={
        <button
          type="button"
          className="ck-bw-filter"
          aria-pressed={files}
          onClick={() => onlyFiles(!files)}
        >
          <ListFilter size={14} />
          {trUI("Com arquivo")}
        </button>
      }
    >
      {!item ? (
        <p className="ck-bw-blank" role="status">
          {trUI("Nenhum arquivo neste período.")}
        </p>
      ) : w.presentation === "focus" ? (
        <People w={w} list={rows} />
      ) : w.presentation === "compact" ? (
        <>
          <div className="ck-bw-single">
            <Owner bot={w.bot(item)} />
            <time>{trUI.sample(item.time)}</time>
          </div>
          <strong>{trUI.sample(item.title)}</strong>
          <Detail w={w} item={item} />
          <footer>
            <StatusMark item={item} />
            <Pager w={w} list={rows} />
          </footer>
        </>
      ) : (
        rows.map((r) => <Line w={w} key={r.id} item={r} timeline />)
      )}
    </Pane>
  );
}
export function BotWorkQueue(p: BotWorkProps = {}) {
  const trUI = useKitCopy();
  const w = useWork(p);
  const [complete, show] = useState(false);
  const rows = w.rows.filter(
    (r) => complete || stage[r.status].group !== "closed",
  );
  const item = w.current(rows);
  return (
    <Pane
      p={p}
      title={trUI("Fila de trabalho")}
      icon={ListTodo}
      empty={!w.rows.length}
      emptyLabel="Nenhuma tarefa atribuída."
      tools={
        <button
          className="ck-bw-filter"
          type="button"
          aria-pressed={complete}
          onClick={() => show(!complete)}
        >
          <Check size={14} />
          {trUI("Incluir encerradas")}
        </button>
      }
    >
      {!item ? (
        <p role="status" className="ck-bw-blank">
          {trUI("Tudo em dia. Inclua as encerradas para ver o histórico.")}
        </p>
      ) : w.presentation === "compact" ? (
        <>
          <div className="ck-bw-single">
            <Owner bot={w.bot(item)} />
            <StatusMark item={item} />
          </div>
          <strong>{trUI.sample(item.title)}</strong>
          <Detail w={w} item={item} action />
          <footer>
            <time>{trUI.sample(item.time)}</time>
            <Pager w={w} list={rows} />
          </footer>
        </>
      ) : w.presentation === "focus" ? (
        <div className="ck-bw-lanes">
          {stages.map((key) => {
            const lane = rows.filter((r) => r.status === key);
            if (!lane.length) return null;
            return (
              <Group
                key={key}
                label={trUI.label(stage[key].name)}
                count={lane.length}
              >
                {lane.map((r) => (
                  <div key={r.id} className="ck-bw-ticket">
                    <button
                      type="button"
                      aria-expanded={w.expanded === r.id}
                      onClick={() => w.expand(w.expanded === r.id ? "" : r.id)}
                    >
                      <strong>{trUI.sample(r.title)}</strong>
                      <Owner bot={w.bot(r)} />
                    </button>
                    {w.expanded === r.id && <Detail w={w} item={r} action />}
                  </div>
                ))}
              </Group>
            );
          })}
        </div>
      ) : (
        rows.map((r) => <Line item={r} key={r.id} w={w} action />)
      )}
    </Pane>
  );
}
export function BotBriefing(p: BotWorkProps = {}) {
  const trUI = useKitCopy();
  const w = useWork(p);
  const open = w.rows.filter((r) => stage[r.status].group === "attention");
  const completed = w.rows.filter((r) => stage[r.status].group === "closed");
  const pending = w.rows.filter((r) => stage[r.status].group === "pending");
  const priority = [...open, ...pending, ...completed];
  const item = w.current(priority);
  return (
    <Pane
      p={p}
      title={trUI("Desde a última visita")}
      icon={BookOpen}
      empty={!w.rows.length}
      emptyLabel="Nada novo por enquanto."
      tools={
        w.presentation === "compact" ? (
          <Pager list={priority} w={w} />
        ) : (
          <small>
            {w.rows.length} {trUI("registros")}
          </small>
        )
      }
    >
      {w.presentation === "focus" ? (
        <People w={w} list={w.rows} action />
      ) : w.presentation === "compact" ? (
        item ? (
          <>
            <StatusMark item={item} />
            <div className="ck-bw-single">
              <strong>{trUI.sample(item.title)}</strong>
              <Owner bot={w.bot(item)} />
            </div>
            <Detail w={w} item={item} action />
          </>
        ) : (
          <p className="ck-bw-blank">{trUI("Nenhuma pendência.")}</p>
        )
      ) : (
        <>
          <div className="ck-bw-counts">
            {[
              [open.length, "Para revisar"],
              [pending.length, "Em curso"],
              [completed.length, "Encerradas"],
            ].map(([count, title]) => (
              <div key={title}>
                <strong>{count}</strong>
                <small>{trUI.sample(title)}</small>
              </div>
            ))}
          </div>
          {open.map((r) => (
            <div key={r.id} className="ck-bw-feature">
              <StatusMark item={r} />
              <div className="ck-bw-single">
                <strong>{trUI.sample(r.title)}</strong>
                <Owner bot={w.bot(r)} />
              </div>
              <Detail w={w} item={r} action />
            </div>
          ))}
          {pending.map((r) => (
            <Line key={r.id} w={w} item={r} action />
          ))}
          {completed.map((r) => (
            <Line key={r.id} item={r} w={w} />
          ))}
        </>
      )}
    </Pane>
  );
}
export function BotDeliverables(p: BotWorkProps = {}) {
  const trUI = useKitCopy();
  const w = useWork(p);
  const list = w.rows.filter((r) => r.artifact);
  const item = w.current(list);
  const [reading, read] = useState(false);
  function reader(row: BotWorkItem) {
    return (
      <div className="ck-bw-reader">
        <div className="ck-bw-single">
          <Owner bot={w.bot(row)} />
          <time>{trUI.sample(row.time)}</time>
        </div>
        <strong>{trUI.sample(row.artifact?.title)}</strong>
        <div
          className="ck-bw-paper"
          role="region"
          aria-label={trUI.label("Conteúdo de " + row.title)}
          tabIndex={0}
        >
          {trUI.sample(row.artifact?.body)}
        </div>
        <footer>
          <StatusMark item={row} />
          <Open w={w} item={row} />
        </footer>
      </div>
    );
  }
  return (
    <Pane
      p={p}
      title={trUI("Entregas")}
      icon={FolderOpen}
      empty={!item}
      emptyLabel="Nenhuma entrega disponível."
      tools={
        reading && w.presentation !== "compact" ? (
          <button
            type="button"
            aria-label={trUI("Voltar aos arquivos")}
            onClick={() => read(false)}
          >
            <X size={16} />
          </button>
        ) : (
          <Pager list={list} w={w} />
        )
      }
    >
      {item &&
        (w.presentation === "compact" || reading ? (
          reader(item)
        ) : w.presentation === "focus" ? (
          <div className="ck-bw-shelf">
            {list.map((r, i) => (
              <button
                type="button"
                key={r.id}
                onClick={() => {
                  w.select(r.id);
                  read(true);
                }}
              >
                <span className="ck-bw-sheet" data-color={i % 3}>
                  <FileText size={16} />
                  <span>{trUI.sample(r.artifact?.body)}</span>
                </span>
                <strong>{trUI.sample(r.artifact?.title)}</strong>
                <Owner bot={w.bot(r)} />
              </button>
            ))}
          </div>
        ) : (
          <>
            <div className="ck-bw-files">
              {list.map((r) => (
                <button
                  key={r.id}
                  type="button"
                  aria-pressed={item === r}
                  onClick={() => w.select(r.id)}
                >
                  <FileText size={15} />
                  {trUI.sample(r.title)}
                </button>
              ))}
            </div>
            {reader(item)}
          </>
        ))}
    </Pane>
  );
}
