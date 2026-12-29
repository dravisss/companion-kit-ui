"use client";
import { useKitCopy } from "./locale";
import { useState, type ReactNode } from "react";
import {
  ArrowRight,
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  CircleCheck,
  Clock3,
  FilePenLine,
  Folder,
  GitBranch,
  History,
  LockKeyhole,
  Mail,
  OctagonX,
  CircleAlert,
  Minus,
  Pause,
  Pencil,
  Play,
  RotateCcw,
  Save,
  Send,
  ShieldCheck,
  Square,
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
import "./bot-lifecycle.css";

function Frame({
  base,
  children,
  caption,
  icon,
  title,
  empty = false,
}: {
  base: BotBaseProps;
  children?: ReactNode;
  caption?: ReactNode;
  icon: ReactNode;
  title: string;
  empty?: boolean;
}) {
  const trUI = useKitCopy();
  return (
    <section
      className="ck-bot ck-life"
      data-presentation={base.presentation ?? "full"}
      aria-label={trUI.label(title)}
    >
      <BotBoundary
        state={base.state}
        onRetry={base.onRetry}
        empty={empty || !botTeam(base).length}
      >
        <header>
          {icon}
          <strong>{trUI.sample(title)}</strong>
          {caption && <small>{trUI.sample(caption)}</small>}
        </header>
        {children}
      </BotBoundary>
    </section>
  );
}
function Face({ bot, size = 30 }: { bot: PersistentBot; size?: number }) {
  return (
    <ProceduralMascot character={bot.character} size={size} decorative paused />
  );
}
function ownerOf(props: BotBaseProps) {
  const { bots = botTeam(props), botId } = props;
  return bots.find((b) => b.id === botId) ?? bots[0];
}
function Pages({
  count,
  current,
  choose,
}: {
  count: number;
  current: number;
  choose: (index: number) => void;
}) {
  const trUI = useKitCopy();
  if (count < 2) return null;
  return (
    <span className="ck-life-pages">
      <button
        type="button"
        aria-label={trUI("Anterior")}
        onClick={() => choose((current + count - 1) % count)}
      >
        <ChevronLeft />
      </button>
      <span>
        {current + 1} / {count}
      </span>
      <button
        type="button"
        aria-label={trUI("Próximo")}
        onClick={() => choose((current + 1) % count)}
      >
        <ChevronRight />
      </button>
    </span>
  );
}

export interface BotCollaborationProps extends BotBaseProps {
  steps?: { botId: string; action: string; detail: string }[];
}
const demoSteps = [
  {
    botId: "rele",
    action: "Selecionou duas entrevistas",
    detail:
      "O caderno de campo registra a partida às 6h40. Separei as duas falas sobre o horário.",
  },
  {
    botId: "nadir",
    action: "Conferiu o horário com o diário",
    detail:
      "As duas fontes confirmam o horário. As famílias não autorizaram a identificação.",
  },
  {
    botId: "vulto",
    action: "Preparou uma abertura sem nomes",
    detail: "Às 6h40, na maré baixa, quatro famílias partiram de barco.",
  },
];
export function BotCollaboration(props: BotCollaborationProps = {}) {
  const trUI = useKitCopy();
  const {
    bots = botTeam(props),
    steps = props.demo && bots === demoBots ? demoSteps : [],
    presentation,
    onBotChange,
  } = props;
  const [choice, choose] = useState<number>();
  const sequence = steps.flatMap((step, at) => {
    const bot = bots.find((b) => b.id === step.botId);
    return bot ? [{ ...step, bot, at }] : [];
  });
  const current =
    choice !== undefined &&
    ((choice === -1 && presentation !== "compact") || sequence[choice])
      ? choice
      : sequence.length - 1;
  const [who, setWho] = useState("");
  const team = bots.filter((bot) => sequence.some((s) => s.botId === bot.id));
  const active = team.find((b) => b.id === who) ?? team[0];
  const compact = presentation === "compact",
    focus = presentation === "focus";
  return (
    <Frame
      base={props}
      icon={<GitBranch />}
      title={trUI("Colaboração")}
      empty={!sequence.length}
      caption={
        compact ? (
          <Pages count={sequence.length} current={current} choose={choose} />
        ) : (
          team.length + (team.length === 1 ? " agente" : " agentes")
        )
      }
    >
      {focus && (
        <div
          className="ck-life-switch"
          role="group"
          aria-label={trUI("Contribuições por agente")}
        >
          {team.map((b) => (
            <button
              key={b.id}
              type="button"
              aria-pressed={active?.id === b.id}
              onClick={() => setWho(b.id)}
            >
              <Face bot={b} size={24} />
              {trUI.sample(b.name)}
            </button>
          ))}
        </div>
      )}
      {compact && (
        <div className="ck-life-rail">
          {sequence.map((s, i) => (
            <button
              key={s.at}
              type="button"
              aria-label={trUI.label(s.bot.name + " · etapa " + (i + 1))}
              aria-pressed={current === i}
              onClick={() => choose(i)}
            >
              <Face bot={s.bot} />
            </button>
          ))}
        </div>
      )}
      <div className="ck-life-chain">
        {sequence.map((s, i) => {
          if ((compact && i !== current) || (focus && active?.id !== s.botId))
            return null;
          const expanded = compact || focus || i === current;
          const head = (
            <>
              <Face bot={s.bot} size={34} />
              <span>
                <small>
                  {trUI.sample(s.bot.name)} · {trUI.sample(s.bot.role)}
                </small>
                <strong>{trUI.sample(s.action)}</strong>
              </span>
            </>
          );
          return (
            <article key={s.at}>
              {compact || focus ? (
                <div className="ck-life-lead">{head}</div>
              ) : (
                <button
                  className="ck-life-lead"
                  type="button"
                  aria-expanded={expanded}
                  onClick={() => choose(expanded ? -1 : i)}
                >
                  {head}
                  <ChevronDown />
                </button>
              )}
              {expanded && (
                <div className="ck-life-detail">
                  <p>{trUI.sample(s.detail)}</p>
                  {onBotChange && (
                    <button type="button" onClick={() => onBotChange(s.botId)}>
                      {trUI("Abrir")} {trUI.sample(s.bot.name)}
                      <ArrowRight />
                    </button>
                  )}
                </div>
              )}
            </article>
          );
        })}
      </div>
    </Frame>
  );
}
export interface BotMemoryCaptureProps extends BotBaseProps {
  suggestion?: string;
  source?: string;
}
export function BotMemoryCapture(props: BotMemoryCaptureProps = {}) {
  const trUI = useKitCopy();
  const bot = ownerOf(props);
  return (
    <Frame
      base={props}
      icon={<Save />}
      title={trUI("Guardar memória")}
      empty={!bot}
      caption={
        bot && (
          <>
            <Face bot={bot} size={23} />
            {trUI.sample(bot.name)}
          </>
        )
      }
    >
      {bot && (
        <Capture
          key={JSON.stringify([bot.id, props.suggestion, props.source])}
          bot={bot}
          {...props}
        />
      )}
    </Frame>
  );
}
function Capture({
  bot,
  presentation,
  demo,
  suggestion = demo
    ? "Revisar os horários com o diário antes de publicar."
    : "",
  source = demo ? "Revisão da abertura" : bot.name,
  onUpdateBot,
}: BotMemoryCaptureProps & { bot: PersistentBot }) {
  const trUI = useKitCopy();
  const [text, write] = useState(suggestion);
  const [editing, edit] = useState(!suggestion);
  const [outcome, finish] = useState<"saved" | "dismissed">();
  const [mode, replace] = useState(false);
  const compact = presentation === "compact",
    focus = presentation === "focus";
  const match = bot.memory.findIndex(
    (m) => m.trim().toLocaleLowerCase() === text.trim().toLocaleLowerCase(),
  );
  const existing = bot.memory[match < 0 ? 0 : match];
  const [initial, retain] = useState<string[]>([]);
  const [saved, setSaved] = useState<string[]>([]);
  const changed =
    onUpdateBot &&
    outcome === "saved" &&
    JSON.stringify(saved) !== JSON.stringify(bot.memory);
  if (outcome)
    return (
      <div className="ck-life-result">
        <strong role="status">
          {outcome === "saved" ? <Check /> : <X />}
          {trUI.label(
            outcome === "saved"
              ? onUpdateBot
                ? "Memória guardada"
                : "Guardada nesta simulação"
              : "Sugestão descartada",
          )}
        </strong>
        <p>{trUI.sample(text)}</p>
        {changed ? (
          <small>{trUI("A memória mudou desde que você salvou.")}</small>
        ) : (
          <button
            type="button"
            onClick={() => {
              if (outcome === "saved")
                onUpdateBot?.({ ...bot, memory: initial });
              finish(undefined);
            }}
          >
            <RotateCcw />
            {trUI("Desfazer")}
          </button>
        )}
      </div>
    );
  return (
    <div className="ck-life-capture">
      {focus && existing && (
        <div className="ck-life-before">
          <small>{trUI("Já na memória")}</small>
          <p>{trUI.sample(existing)}</p>
        </div>
      )}
      {!compact && (
        <small className="ck-life-source">
          <LockKeyhole />
          {trUI("Privada ·")} {trUI.sample(source)}
        </small>
      )}
      {editing ? (
        <textarea
          autoFocus
          aria-label={trUI("Editar sugestão")}
          rows={3}
          value={text}
          onChange={(e) => write(e.target.value)}
        />
      ) : (
        <p>{trUI.sample(text)}</p>
      )}
      {match >= 0 && (
        <small role="status">
          {trUI(
            "Essa preferência já está na memória. Edite o texto para ajustá-la.",
          )}
        </small>
      )}
      {focus && existing && (
        <label>
          <input
            type="checkbox"
            checked={mode}
            onChange={(e) => replace(e.target.checked)}
          />
          {trUI("Substituir a memória acima")}
        </label>
      )}
      <div className="ck-life-actions">
        <button type="button" onClick={() => finish("dismissed")}>
          {trUI("Descartar")}
        </button>
        <button
          type="button"
          aria-label={trUI.label(
            editing ? "Concluir edição" : "Editar sugestão",
          )}
          title={trUI.label(editing ? "Concluir edição" : "Editar sugestão")}
          onClick={() => edit(!editing)}
        >
          {editing ? <Check /> : <Pencil />}
        </button>
        <button
          type="button"
          className="ck-life-primary"
          disabled={(!demo && !onUpdateBot) || !text.trim() || match >= 0}
          onClick={() => {
            const memory =
              focus && mode && existing
                ? bot.memory.map((m, i) => (i === 0 ? text.trim() : m))
                : [text.trim(), ...bot.memory];
            retain(bot.memory.slice());
            setSaved(memory);
            onUpdateBot?.({ ...bot, memory });
            finish("saved");
          }}
        >
          {trUI.label(focus && mode && existing ? "Substituir" : "Guardar")}
        </button>
      </div>
    </div>
  );
}

export interface BotPermissionRow {
  tool: string;
  detail: string;
  mode: "ask" | "allow" | "deny";
}
export interface BotPermissionMatrixProps extends BotBaseProps {
  rows?: BotPermissionRow[];
  onRowsChange?: (rows: BotPermissionRow[]) => void;
}
const demoPermissions: BotPermissionRow[] = [
  { tool: "Arquivos", detail: "Ler a pasta da edição", mode: "allow" },
  { tool: "Documento", detail: "Alterar o texto da matéria", mode: "ask" },
  { tool: "E-mail", detail: "Enviar a terceiros", mode: "deny" },
];
const modes = [
  { id: "allow", label: "Permitir", icon: CircleCheck },
  { id: "ask", label: "Perguntar", icon: ShieldCheck },
  { id: "deny", label: "Bloquear", icon: OctagonX },
] as const;
function PolicyChoice({
  row,
  apply,
  disabled,
}: {
  disabled: boolean;
  row: BotPermissionRow;
  apply: (mode: BotPermissionRow["mode"]) => void;
}) {
  const trUI = useKitCopy();
  return (
    <span
      className="ck-life-choices"
      role="group"
      aria-label={trUI.label(row.tool)}
    >
      {modes.map((m) => (
        <button
          key={m.id}
          data-policy={m.id}
          disabled={disabled}
          type="button"
          aria-label={trUI.label(m.label)}
          title={trUI.label(m.label)}
          aria-pressed={m.id === row.mode}
          onClick={() => apply(m.id)}
        >
          <m.icon />
          <span>{trUI.sample(m.label)}</span>
        </button>
      ))}
    </span>
  );
}
export function BotPermissionMatrix(props: BotPermissionMatrixProps = {}) {
  const trUI = useKitCopy();
  const {
      rows = props.demo && !props.bots ? demoPermissions : [],
      presentation,
      onRowsChange,
    } = props,
    bot = ownerOf(props);
  const [edits, adjust] = useState<Record<string, BotPermissionRow["mode"]>>(
    {},
  );
  const [filter, show] = useState<BotPermissionRow["mode"]>("ask");
  const [index, select] = useState(0);
  const active = rows[index] ? index : 0;
  const key = (i: number) =>
    JSON.stringify([bot?.id, rows[i].tool, rows[i].detail]);
  const visible = rows.map((row, i) => ({
    ...row,
    mode: onRowsChange || !props.demo ? row.mode : (edits[key(i)] ?? row.mode),
  }));
  const compact = presentation === "compact",
    focus = presentation === "focus";
  const update = (i: number, mode: BotPermissionRow["mode"]) => {
    if (onRowsChange)
      onRowsChange(rows.map((r, j) => (j === i ? { ...r, mode } : r)));
    else adjust({ ...edits, [key(i)]: mode });
  };
  return (
    <Frame
      base={props}
      icon={<ShieldCheck />}
      empty={!rows.length}
      title={trUI("Acessos")}
      caption={
        focus ? (
          <Pages count={rows.length} current={active} choose={select} />
        ) : (
          bot && (
            <>
              <Face bot={bot} size={23} />
              {trUI.sample(bot.name)}
            </>
          )
        )
      }
    >
      {compact && (
        <div
          role="group"
          className="ck-life-switch ck-life-policy-filter"
          aria-label={trUI("Filtrar por acesso")}
        >
          {modes.map((m) => (
            <button
              type="button"
              key={m.id}
              aria-pressed={filter === m.id}
              onClick={() => show(m.id)}
            >
              {trUI.sample(m.label)}
              <span>{visible.filter((v) => v.mode === m.id).length}</span>
            </button>
          ))}
        </div>
      )}
      <div className="ck-life-matrix">
        {visible.map((row, i) => {
          if ((compact && row.mode !== filter) || (focus && i !== active))
            return null;
          const Icon =
            row.tool === "Arquivos"
              ? Folder
              : row.tool === "E-mail"
                ? Mail
                : FilePenLine;
          return (
            <div className="ck-life-rule" key={key(i)}>
              <span className="ck-life-rule-title">
                <Icon />
                <span>
                  <strong>{trUI.sample(row.tool)}</strong>
                  <small>{trUI.sample(row.detail)}</small>
                </span>
              </span>
              <PolicyChoice
                disabled={!props.demo && !onRowsChange}
                row={row}
                apply={(mode) => update(i, mode)}
              />
            </div>
          );
        })}
        {compact && !visible.some((v) => v.mode === filter) && (
          <small role="status">{trUI("Nenhuma ferramenta neste grupo.")}</small>
        )}
      </div>
      {props.demo && !onRowsChange && (
        <small className="ck-life-foot">
          {trUI("Simulação local · sem alterar permissões reais")}
        </small>
      )}
    </Frame>
  );
}
export interface BotRoutineRun {
  botId: string;
  time: string;
  title: string;
  result: string;
  upcoming?: boolean;
  outcome?: "success" | "failed" | "quiet" | "paused";
}
export interface BotRoutineTimelineProps extends BotBaseProps {
  runs?: BotRoutineRun[];
  onOpenRun?: (run: BotRoutineRun) => void;
}
const sampleRuns: BotRoutineRun[] = [
  {
    botId: "nadir",
    time: "Ontem, 17h",
    title: "Conferência de datas",
    outcome: "quiet",
    result:
      "Nenhuma entrevista nova. A rotina terminou sem enviar outra mensagem.",
  },
  {
    botId: "rele",
    time: "08:00",
    title: "Leitura da manhã",
    result: "Três relatos novos. Duas entrevistas aguardam verificação.",
  },
  {
    botId: "nadir",
    time: "10:12",
    title: "Conferência de datas",
    outcome: "failed",
    result: "A transcrição não abriu. A revisão foi retomada às 10h18.",
  },
  {
    botId: "nadir",
    time: "10:18",
    title: "Conferência de datas",
    result: "Enviei a Relé as duas datas divergentes.",
  },
  {
    botId: "vulto",
    time: "16:00",
    title: "Fechamento da edição",
    result: "Reunir os textos revisados e preparar a primeira prova.",
    upcoming: true,
  },
  {
    botId: "rele",
    time: "Amanhã, 8h",
    title: "Leitura da manhã",
    result: "Ler apenas as entrevistas adicionadas após o fechamento.",
    upcoming: true,
  },
];
export function BotRoutineTimeline(props: BotRoutineTimelineProps = {}) {
  const trUI = useKitCopy();
  const {
    bots = botTeam(props),
    presentation,
    runs = props.demo && bots === demoBots ? sampleRuns : [],
    onOpenRun,
  } = props;
  const [selected, select] = useState<number>();
  const [agent, filter] = useState<string>();
  const compact = presentation === "compact",
    focus = presentation === "focus";
  const items = runs.flatMap((run, i) => {
    const bot = bots.find((b) => b.id === run.botId);
    return bot ? [{ run, bot, i }] : [];
  });
  const owners = bots.filter((b) => items.some((x) => x.bot.id === b.id));
  const active = owners.find((b) => b.id === agent) ?? owners[0];
  const shown = focus ? items.filter((x) => active?.id === x.bot.id) : items;
  const upcoming = shown.filter((x) => x.run.upcoming).length;
  const first = shown.find((x) => x.run.upcoming) ?? shown.at(-1);
  const current = shown.find((x) => x.i === selected) ?? first;
  return (
    <Frame
      base={props}
      empty={!items.length}
      title={trUI("Execuções")}
      icon={<History />}
      caption={
        compact && current ? (
          <Pages
            count={shown.length}
            current={shown.indexOf(current)}
            choose={(i) => select(shown[i].i)}
          />
        ) : (
          upcoming + (upcoming === 1 ? " prevista" : " previstas")
        )
      }
    >
      {focus && (
        <div
          className="ck-life-switch"
          role="group"
          aria-label={trUI("Histórico por agente")}
        >
          {owners.map((b) => (
            <button
              key={b.id}
              type="button"
              onClick={() => {
                filter(b.id);
                select(undefined);
              }}
              aria-pressed={active === b}
            >
              <Face bot={b} size={23} />
              {trUI.sample(b.name)}
            </button>
          ))}
        </div>
      )}
      <div className="ck-life-times">
        {shown.map(({ bot, run, i }) => {
          if (compact && i !== current?.i) return null;
          const open = compact || (selected !== -1 && i === current?.i);
          const failed = run.outcome === "failed",
            quiet = run.outcome === "quiet",
            paused = run.outcome === "paused";
          const head = (
            <>
              <time>{trUI.sample(run.time)}</time>
              <span className="ck-life-milestone">
                {failed ? (
                  <CircleAlert />
                ) : paused ? (
                  <Pause />
                ) : quiet ? (
                  <Minus />
                ) : run.upcoming ? (
                  <Clock3 />
                ) : (
                  <CircleCheck />
                )}
              </span>
              <span>
                <strong>{trUI.sample(run.title)}</strong>
                <small>
                  {trUI.sample(bot.name)} ·{" "}
                  {trUI.label(
                    failed
                      ? "Falha"
                      : paused
                        ? "Pausada"
                        : quiet
                          ? "Sem novidades"
                          : run.upcoming
                            ? "Agendada"
                            : "Concluída",
                  )}
                </small>
              </span>
            </>
          );
          return (
            <article
              key={i}
              data-next={!!run.upcoming}
              data-outcome={run.outcome}
            >
              {compact ? (
                <div className="ck-life-time">{head}</div>
              ) : (
                <button
                  type="button"
                  className="ck-life-time"
                  aria-expanded={open}
                  onClick={() => select(open ? -1 : i)}
                >
                  {head}
                  <ChevronDown />
                </button>
              )}
              {open && (
                <div className="ck-life-output">
                  <p>{trUI.sample(run.result)}</p>
                  {onOpenRun && (
                    <button type="button" onClick={() => onOpenRun(run)}>
                      {trUI.label(
                        run.upcoming ? "Ver rotina" : "Ver resultado",
                      )}
                      <ArrowRight />
                    </button>
                  )}
                </div>
              )}
            </article>
          );
        })}
      </div>
    </Frame>
  );
}

type Intervention = "pause" | "resume" | "stop" | "redirect";
export interface BotInterventionProps extends BotBaseProps {
  task?: string;
  onIntervene?: (action: Intervention, text: string) => void;
}
export function BotIntervention(props: BotInterventionProps = {}) {
  const trUI = useKitCopy();
  const bot = ownerOf(props);
  return (
    <Frame
      base={props}
      icon={<Pause />}
      title={trUI("Intervenção")}
      caption={props.demo && !props.onIntervene && "Simulação local"}
    >
      {bot && (
        <Controls
          key={JSON.stringify([bot.id, props.task])}
          bot={bot}
          {...props}
        />
      )}
    </Frame>
  );
}
function Controls({
  bot,
  demo,
  task = demo ? "Conferir as fontes da matéria" : bot.activity,
  presentation,
  onIntervene,
}: BotInterventionProps & { bot: PersistentBot }) {
  const trUI = useKitCopy();
  const [paused, hold] = useState(false);
  const [stopped, stop] = useState(false);
  const [changing, change] = useState(presentation === "focus");
  const [draft, write] = useState("");
  const [instruction, revise] = useState("");
  const [confirmation, confirm] = useState(false);
  const [events, add] = useState<string[]>([]);
  function perform(action: Intervention) {
    const text = draft.trim();
    if (action === "redirect" && !text) return;
    onIntervene?.(action, action === "redirect" ? text : "");
    if (action === "stop") stop(true);
    if (action === "pause" || action === "resume") hold(action === "pause");
    if (action === "redirect") {
      revise(text);
      write("");
      change(false);
    }
    confirm(false);
    add((old) => [
      ...old,
      {
        pause: "Pausa",
        resume: "Retomada",
        stop: "Encerramento",
        redirect: "Instrução · " + text,
      }[action],
    ]);
  }
  const compact = presentation === "compact";
  return (
    <div className="ck-life-intervene">
      <div className="ck-life-lead">
        <Face bot={bot} size={compact ? 28 : 40} />
        <span>
          <small role="status">
            {trUI.sample(bot.name)} ·{" "}
            {trUI.label(
              !demo && !onIntervene
                ? "Somente leitura"
                : stopped
                  ? "Encerrada"
                  : paused
                    ? "Em pausa"
                    : "Em andamento",
            )}
          </small>
          <strong>{trUI.sample(task)}</strong>
        </span>
      </div>
      {instruction && <p>{trUI.sample(instruction)}</p>}
      {(demo || onIntervene) &&
        !stopped &&
        (confirmation ? (
          <div className="ck-life-confirm">
            <p>
              {trUI(
                "Encerrar esta execução? O que já foi produzido será mantido.",
              )}
            </p>
            <div className="ck-life-actions">
              <button type="button" onClick={() => confirm(false)}>
                {trUI("Cancelar")}
              </button>
              <button
                type="button"
                className="ck-life-danger"
                onClick={() => perform("stop")}
              >
                {trUI("Encerrar tarefa")}
              </button>
            </div>
          </div>
        ) : (
          <>
            {changing && (
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  perform("redirect");
                }}
              >
                <textarea
                  rows={3}
                  value={draft}
                  aria-label={trUI("Nova orientação")}
                  placeholder={trUI("O que deve mudar nesta tarefa?")}
                  onChange={(e) => write(e.target.value)}
                />
                <div className="ck-life-actions">
                  <button type="button" onClick={() => change(false)}>
                    {trUI("Cancelar")}
                  </button>
                  <button
                    className="ck-life-primary"
                    disabled={!draft.trim()}
                    type="submit"
                  >
                    <Send />
                    {trUI("Enviar orientação")}
                  </button>
                </div>
              </form>
            )}
            <div className="ck-life-actions">
              <button
                type="button"
                onClick={() => perform(paused ? "resume" : "pause")}
              >
                {paused ? <Play /> : <Pause />}
                {trUI.label(paused ? "Retomar" : "Pausar")}
              </button>
              {!changing && (
                <button
                  type="button"
                  aria-label={trUI("Redirecionar")}
                  title={trUI("Redirecionar")}
                  onClick={() => change(true)}
                >
                  <FilePenLine />
                  {trUI.sample(!compact && "Redirecionar")}
                </button>
              )}
              <button
                type="button"
                data-ui="end"
                aria-label={trUI("Encerrar")}
                title={trUI("Encerrar")}
                className="ck-life-danger"
                onClick={() => confirm(true)}
              >
                <Square />
                {!compact && <span>{trUI("Encerrar")}</span>}
              </button>
            </div>
          </>
        ))}
      {!!events.length && (
        <details>
          <summary>
            {trUI("Histórico ·")} {events.length}
          </summary>
          <ol>
            {events.map((event, i) => (
              <li key={i}>{trUI.sample(event)}</li>
            ))}
          </ol>
        </details>
      )}
    </div>
  );
}
