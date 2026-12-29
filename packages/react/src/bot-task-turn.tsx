"use client";
import { useKitCopy } from "./locale";
import { useId, useLayoutEffect, useRef, useState } from "react";
import {
  ArrowRight,
  ArrowUpRight,
  Check,
  ChevronDown,
  Search,
  CircleAlert,
  CirclePause,
  CircleCheck,
  CircleDashed,
  Ban,
  Forward,
  MessageCircleQuestion,
  Pause,
  Play,
  X,
} from "lucide-react";
import type { PersistentBot } from "./bot-data";
import { ProceduralMascot } from "./characters";
import "./bot-task-turn.css";

export type BotDialogTask = {
  id: string;
  from: string;
  to: string;
  mode: "consult" | "transfer";
  status: "running" | "paused" | "done" | "cancelled" | "failed";
  text: string;
  reason?: string;
  result?: string;
};
export type BotTaskAction =
  | { type: "consult" | "transfer" | "reassign"; to: string; text: string }
  | { type: "pause" | "resume" | "cancel" | "open" };

const statusIcon = {
  running: CircleDashed,
  paused: CirclePause,
  done: CircleCheck,
  cancelled: Ban,
  failed: CircleAlert,
};
const statusText = {
  running: "Em andamento",
  paused: "Pausada",
  done: "Concluída",
  cancelled: "Cancelada",
  failed: "Falhou",
};

/** Local, deterministic state transitions for the uncontrolled examples only. */
export function simulateTask(
  id: string,
  from: string,
  action: BotTaskAction,
  task?: BotDialogTask,
): BotDialogTask | undefined {
  switch (action.type) {
    case "consult":
    case "transfer":
      return {
        id,
        from,
        to: action.to,
        text: action.text,
        mode: action.type,
        status: "running",
      };
    case "reassign":
      return (
        task && { ...task, status: "running", to: action.to, reason: undefined }
      );
    case "pause":
      return (
        task && {
          ...task,
          status: "paused",
          reason: "Progresso salvo nesta conversa.",
        }
      );
    case "resume":
      return task && { ...task, status: "running", reason: undefined };
    case "cancel":
      return task && { ...task, status: "cancelled", reason: undefined };
    default:
      return task;
  }
}

type Props = {
  bots: PersistentBot[];
  from: string;
  text: string;
  task?: BotDialogTask;
  onAction?: (action: BotTaskAction) => void | Promise<void>;
  onDemoResult?: () => void;
  initialMode?: BotDialogTask["mode"];
  showEditor?: boolean;
  onStart?: (trigger: HTMLButtonElement) => void;
  locked?: boolean;
  canOpen?: boolean;
};

/** The parent owns the job, its recipient and its output, even after a room switch. */
export function TaskTurn({
  bots,
  from,
  text,
  task,
  onAction,
  onDemoResult,
  initialMode = "consult",
  showEditor,
  onStart,
  locked,
  canOpen = true,
}: Props) {
  const trUI = useKitCopy();
  const [editing, edit] = useState(!!showEditor);
  const [mode, choose] = useState(initialMode);
  const [recipient, setRecipient] = useState("");
  const [draft, change] = useState(text);
  const [filter, search] = useState("");
  const detailId = useId();
  const [expanded, expand] = useState(!canOpen && task?.status === "paused");
  const [error, fail] = useState(false);
  const [saving, save] = useState(false);
  const anchor = useRef<HTMLDivElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const source = bots.find((b) => b.id === (task?.from ?? from));
  const target = bots.find((b) => b.id === task?.to);
  const peers = bots.filter(
    (b) => b.id !== (task?.from ?? from) && b.id !== task?.to,
  );
  const canAssign = peers.some((b) => b.status !== "away");
  const large = peers.length > 7;
  const fold = (value: string) =>
    value
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .toLocaleLowerCase("pt-BR");
  const words = fold(filter.trim()).split(/\s+/);
  const choices =
    large && filter.trim()
      ? peers.filter((b) =>
          words.every((w) => fold(b.name + " " + b.role).includes(w)),
        )
      : peers;
  const selected =
    choices.find((b) => b.id === recipient && b.status !== "away") ??
    choices.find((b) => b.status !== "away");
  const active = task?.status === "running";
  const stopped = task?.status === "paused" || task?.status === "failed";
  const editor = editing && (!task || stopped);
  const Status = task && statusIcon[task.status];
  const shownMode = task?.mode ?? mode;
  const sourceName = source?.name ?? "Agente anterior";
  const targetName = target?.name ?? "Agente anterior";
  const verb = shownMode === "consult" ? "consultou" : "transferiu para";
  const stateLabel =
    task && (active && task.result ? "Em revisão" : statusText[task.status]);
  const route =
    task && [sourceName, verb, targetName, "·", stateLabel].join(" ");
  const started = useRef(false);
  useLayoutEffect(() => {
    if (!started.current) {
      started.current = true;
      return;
    }
    const node = anchor.current;
    if (!node) return;
    if (editor)
      node
        .querySelector<HTMLElement>(
          large ? "form input" : "form button[aria-pressed=true]",
        )
        ?.focus({ preventScroll: true });
    const log = node.closest(".ck-bd-scroll");
    if (!log) return;
    const box = node.getBoundingClientRect(),
      bounds = log.getBoundingClientRect();
    // A background completion must not take the reader back to an old request.
    if (
      !editor &&
      !node.contains(document.activeElement) &&
      (box.bottom <= bounds.top || box.top >= bounds.bottom)
    )
      return;
    if (box.bottom > bounds.bottom || box.top < bounds.top)
      log.scrollTop += Math.min(
        box.top - bounds.top - 8,
        box.bottom - bounds.bottom + 12,
      );
  }, [editor, expanded, task?.status, error, large]);

  function close() {
    edit(false);
    search("");
    fail(false);
    requestAnimationFrame(() =>
      trigger.current?.focus({ preventScroll: true }),
    );
  }
  async function run(action: BotTaskAction) {
    if (!onAction || (saving && "to" in action) || locked) return;
    fail(false);
    save(true);
    // Hosts can keep a request pending while the running task remains interruptible.
    if ("to" in action) edit(false);
    try {
      await onAction(action);
    } catch {
      fail(true);
      if ("to" in action) edit(true);
    } finally {
      save(false);
    }
  }
  if (!task && (!onAction || !source || !peers.length)) return null;
  return (
    <div
      className="ck-turn"
      ref={anchor}
      data-active={!!task || editing}
      data-status={task?.status}
    >
      {!task && !editing && (
        <button
          ref={trigger}
          className="ck-turn-start"
          type="button"
          disabled={locked || saving}
          title={trUI("Pedir parecer ou transferir tarefa")}
          onClick={(event) =>
            onStart ? onStart(event.currentTarget) : edit(true)
          }
        >
          <Forward size={14} />
          {trUI("Delegar")}
        </button>
      )}
      {task && (
        <>
          <div className="ck-turn-line">
            <button
              type="button"
              className="ck-turn-route"
              aria-expanded={expanded || editor}
              aria-controls={expanded || editor ? detailId : undefined}
              aria-label={trUI.label(route)}
              title={trUI.label(route)}
              onClick={() => {
                if (editor) close();
                expand(!editor && !expanded);
              }}
            >
              <strong>{trUI.sample(sourceName)}</strong>
              <span className="ck-turn-verb">{trUI.sample(verb)}</span>
              {target && (
                <ProceduralMascot
                  character={target.character}
                  size={17}
                  decorative
                  paused
                />
              )}
              <strong>{trUI.sample(targetName)}</strong>
              <span className="ck-turn-state" role="status">
                {Status && (
                  <Status className="ck-turn-sign" size={13} aria-hidden />
                )}
                <span>{trUI.sample(stateLabel)}</span>
                <ChevronDown size={13} aria-hidden />
              </span>
            </button>
            {active && onAction && !locked && !editor && (
              <button
                type="button"
                className="ck-turn-pause"
                aria-label={trUI("Pausar")}
                title={trUI("Pausar")}
                onClick={() => run({ type: "pause" })}
              >
                <Pause size={14} />
              </button>
            )}
          </div>
          {task.status === "failed" && task.reason && !expanded && !editor && (
            <small className="ck-turn-wait">{trUI.sample(task.reason)}</small>
          )}
          {(expanded || editor) && (
            <div id={detailId} className="ck-turn-detail">
              <small className="ck-turn-full-route">
                {trUI.sample(stateLabel)}
              </small>
              <p>{trUI.sample(task.text)}</p>
              {!editor && (
                <small>
                  {trUI("Responsável pelo pedido ·")}{" "}
                  {trUI.sample(
                    (task.mode === "consult" ? source : target)?.name ??
                      "Agente anterior",
                  )}
                </small>
              )}
              {!editor && task.reason && <p>{trUI.sample(task.reason)}</p>}
              {expanded && task.result && canOpen && (
                <p>
                  <strong>
                    {trUI.sample(target?.name ?? "Participante anterior")}{" "}
                    ·{" "}
                  </strong>
                  {trUI.sample(task.result)}
                </p>
              )}
            </div>
          )}
          {!editor && onAction && (
            <div className="ck-turn-buttons">
              {stopped && (
                <>
                  <button
                    type="button"
                    title={trUI.label(
                      task.status === "failed"
                        ? "Tentar novamente a partir da última etapa"
                        : undefined,
                    )}
                    onClick={() => run({ type: "resume" })}
                  >
                    <Play size={13} />
                    {trUI("Retomar")}
                  </button>
                  {canAssign && (
                    <button
                      type="button"
                      ref={trigger}
                      onClick={() => {
                        search("");
                        setRecipient("");
                        edit(true);
                      }}
                    >
                      <Forward size={13} />
                      {trUI("Reatribuir")}
                    </button>
                  )}
                  <button
                    type="button"
                    className="ck-turn-cancel"
                    aria-label={trUI("Cancelar tarefa")}
                    title={trUI("Cancelar tarefa")}
                    onClick={() => run({ type: "cancel" })}
                  >
                    <X size={15} aria-hidden />
                    <span>{trUI("Cancelar tarefa")}</span>
                  </button>
                </>
              )}
              {active && onDemoResult && (
                <button type="button" onClick={onDemoResult}>
                  <Check size={13} />
                  {trUI("Simular conclusão")}
                </button>
              )}
              {task.status === "done" &&
                task.result &&
                canOpen &&
                (expanded || onDemoResult) && (
                  <button
                    type="button"
                    onClick={() =>
                      onDemoResult ? expand(true) : run({ type: "open" })
                    }
                  >
                    {trUI("Ver resultado")}
                    <ArrowUpRight size={13} />
                  </button>
                )}
            </div>
          )}
        </>
      )}
      {editor && (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            const content = task?.text ?? draft.trim();
            if (selected && content)
              void run({
                type: task ? "reassign" : mode,
                to: selected.id,
                text: content,
              });
          }}
          onKeyDown={(e) => {
            if (e.key === "Escape") {
              e.preventDefault();
              e.stopPropagation();
              close();
            }
          }}
        >
          <div className="ck-turn-buttons">
            {task ? (
              <strong>{trUI("Novo destino")}</strong>
            ) : (
              <>
                <button
                  type="button"
                  aria-pressed={mode === "consult"}
                  onClick={() => choose("consult")}
                >
                  <MessageCircleQuestion size={14} />
                  {trUI("Pedir parecer")}
                </button>
                <button
                  type="button"
                  aria-pressed={mode === "transfer"}
                  onClick={() => choose("transfer")}
                >
                  <Forward size={14} />
                  {trUI("Transferir")}
                </button>
              </>
            )}
            <button
              type="button"
              aria-label={trUI("Fechar delegação")}
              className="ck-turn-close"
              onClick={close}
            >
              <X size={15} />
            </button>
          </div>
          {large && (
            <label className="ck-turn-filter">
              <Search size={14} aria-hidden />
              <input
                type="search"
                aria-label={trUI("Buscar destinatário")}
                placeholder={trUI("Nome, função ou área")}
                value={filter}
                onChange={(event) => {
                  search(event.target.value);
                  setRecipient("");
                  const list = anchor.current?.querySelector(".ck-turn-people");
                  if (list) list.scrollTop = 0;
                }}
                onKeyDown={(event) => {
                  if (event.key === "Enter") {
                    event.preventDefault();
                    anchor.current
                      ?.querySelector<HTMLButtonElement>(
                        ".ck-turn-people button[aria-pressed=true]",
                      )
                      ?.focus();
                  }
                }}
              />
            </label>
          )}
          <div
            data-large={large || undefined}
            className="ck-turn-people"
            role="group"
            aria-label={trUI("Escolher destinatário")}
          >
            {choices.length === 0 && (
              <small role="status">
                {trUI("Nenhum destinatário encontrado.")}
              </small>
            )}
            {choices.map((b) => (
              <button
                key={b.id}
                type="button"
                aria-pressed={selected?.id === b.id}
                disabled={b.status === "away"}
                onClick={() => setRecipient(b.id)}
                title={trUI.label(large ? b.name + " · " + b.role : b.role)}
              >
                <ProceduralMascot
                  character={b.character}
                  decorative
                  paused
                  size={23}
                />
                <span>
                  {trUI.sample(b.name)}
                  <small>
                    {trUI.label(b.status === "away" ? "Ausente" : b.role)}
                  </small>
                </span>
                {large && selected?.id === b.id && (
                  <Check size={15} aria-hidden />
                )}
              </button>
            ))}
          </div>
          {selected && (
            <small>
              {trUI.label(
                shownMode === "consult"
                  ? sourceName + " continua responsável pelo pedido."
                  : selected.name + " assume a tarefa.",
              )}
            </small>
          )}
          {!task && (
            <textarea
              value={draft}
              onChange={(e) => change(e.target.value)}
              rows={3}
              aria-label={trUI("Texto compartilhado")}
              placeholder={trUI("O que deve ser feito?")}
            />
          )}
          <div className="ck-turn-send">
            <small>
              {trUI.label(
                selected
                  ? task
                    ? ""
                    : "O histórico fica nesta conversa."
                  : choices.length
                    ? "Nenhum colega disponível."
                    : "Tente outro nome.",
              )}
            </small>
            <button
              type="submit"
              disabled={
                saving || locked || !selected || !(task?.text ?? draft.trim())
              }
            >
              {trUI.label(
                task
                  ? "Reatribuir"
                  : mode === "consult"
                    ? "Consultar"
                    : "Transferir tarefa",
              )}
              <ArrowRight size={14} />
            </button>
          </div>
        </form>
      )}
      {error && (
        <p role="alert">
          {trUI("Não foi possível concluir a ação. Tente novamente.")}
        </p>
      )}
    </div>
  );
}
