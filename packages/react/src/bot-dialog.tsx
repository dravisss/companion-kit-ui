"use client";
import { useKitCopy } from "./locale";
import { useLayoutEffect, useRef, useState } from "react";
import {
  AtSign,
  UsersRound,
  Forward,
  TextQuote,
  Paperclip,
  SquareSlash,
  Sparkles,
  Reply,
  FileText,
  ArrowRight,
  UserRound,
  Ellipsis,
  CircleCheck,
  ChevronRight,
  Bookmark,
  MessagesSquare,
  CircleDot,
  ArrowDown,
  ChevronDown,
  Hash,
  LockKeyhole,
  MessageCircle,
  Search,
  X,
} from "lucide-react";
import { AgentComposer, ContextAttachments } from "./conversation";
import { ProceduralMascot } from "./characters";
import { ChoicePicker, type Choice } from "./pickers";
import {
  BotBoundary,
  botTeam,
  demoBots,
  type BotBaseProps,
  type PersistentBot,
} from "./bot-data";
import { BotWorkspaceNav } from "./bot-navigation";
import {
  TaskTurn,
  simulateTask,
  type BotDialogTask,
  type BotTaskAction,
} from "./bot-task-turn";
export type { BotDialogTask, BotTaskAction } from "./bot-task-turn";
import "./bot-dialog.css";

/** "user" denotes the author using the composer. Every other author is a bot ID. */
export type BotDialogMessage = {
  id: string;
  authorId: string;
  text: string;
  time?: string;
  mentionId?: string;
  /** Contribution within a shared assignment, such as review or synthesis. */
  workLabel?: string;
  /** A reference is resolved against this conversation only. */
  replyTo?: string;
  assignedTo?: string;
  task?: BotDialogTask;
  event?: string;
  artifact?: { title: string; body: string; approved?: boolean };
  /** A host-provided record of inputs used for this reply. */
  contextSummary?: string;
  sourceFact?: string;
};
export type BotChannel = {
  id: string;
  name: string;
  description: string;
  memberIds: string[];
};
type Dialogs = Record<string, BotDialogMessage[]>;
export interface BotConversationProps extends BotBaseProps {
  /** Keep private and shared records in separate maps, keyed by bot or channel ID. */
  messages?: Dialogs;
  drafts?: Record<string, string>;
  onDraftChange?: (id: string, text: string) => void;
  /** Append both messages in the host when controlling messages. False preserves the draft. */
  onSend?: (
    id: string,
    text: string,
    botId: string,
  ) => Promise<boolean | void> | boolean | void;
  /** Controlled hosts accept the quoted message ID separately from the message body. */
  onReply?: (
    id: string,
    text: string,
    botId: string,
    replyTo: string,
  ) => Promise<boolean | void> | boolean | void;
  /** An explicit @recipient in a reply assigns that request, keeping the quoted row intact. */
  onDelegateReply?: (
    thread: string,
    text: string,
    to: string,
    replyTo: string,
    from: string,
  ) => boolean;
  pending?: Record<string, boolean>;
  beforeComposer?: import("react").ReactNode;
  /** The host describes exactly which context a delegated request shares. */
  delegationHint?: string;
  /** Import plain text into the draft and insert the selected bot's commands and skills. */
  richComposer?: boolean;
  /** Active members of the current round, separate from general availability. */
  workingIds?: string[];
  /** Host-owned excerpt already supplied to this recipient. */
  selectedSource?: { title: string; excerpt: string; onRemove: () => void };
  /** Shortcuts insert editable text into the current room's draft. */
  instructions?: { label: string; text: string }[];
  hideSwitcher?: boolean;
  /** Contextual controls that scroll with their message. */
  renderMessageFooter?: (row: BotDialogMessage) => import("react").ReactNode;
  /** Optional host preview. Return null to keep the built-in file disclosure. */
  renderArtifact?: (row: BotDialogMessage) => import("react").ReactNode;
  onOpenArtifact?: (row: BotDialogMessage) => void;
  onTaskAction?: (
    threadId: string,
    messageId: string,
    action: BotTaskAction,
  ) => void | Promise<void>;
  focusMessageId?: string;
  /** A mutable per-thread cache. Use a stable ref when the host unmounts the chat. */
  scrollPositions?: Record<string, number>;
}
export interface BotChannelsProps extends BotConversationProps {
  channels?: BotChannel[];
  channelId?: string;
  onChannelChange?: (id: string) => void;
}
export const demoBotChannels: BotChannel[] = [
  {
    id: "editorial",
    name: "editorial",
    description: "Revisão da matéria sobre a maré.",
    memberIds: ["vulto", "rele", "nadir"],
  },
  {
    id: "campo",
    name: "campo",
    description: "Entrevistas, horários e caderno de campo.",
    memberIds: ["rele", "nadir"],
  },
];
export const demoBotDialogs: Dialogs = {
  rele: [
    {
      id: "r1",
      authorId: "user",
      time: "Ontem",
      text: "O que define a hora da pesca?",
    },
    {
      id: "r2",
      authorId: "rele",
      time: "Ontem",
      text: "A maré, segundo Lia. Anotei no caderno de campo.",
      replyTo: "r1",
    },
    {
      id: "r3",
      authorId: "rele",
      time: "Hoje, 8h12",
      text: "Reli as entrevistas e separei as duas cenas, da saída dos barcos até a volta ao cais.",
      event: "Revisão das fontes concluída",
      artifact: {
        title: "Caderno de campo.md",
        body: "06h40 · Partida\nSegundo Lia, a maré define a hora da pesca. A primeira canoa sai antes de a luz tocar a água.\n\n13h10 · Retorno\nJoaquim descreve a divisão do trabalho entre as famílias. Confirmar a hora de chegada antes de fechar o texto.",
      },
    },
  ],
  nadir: [
    {
      id: "n1",
      authorId: "user",
      time: "Ontem",
      text: "Compare os dois relatos antes da reunião.",
    },
    {
      id: "n2",
      authorId: "nadir",
      time: "Hoje, 8h30",
      text: "Os relatos se completam. Lia descreve a partida e Joaquim conta como as famílias se revezam na volta.",
    },
  ],
  vulto: [
    {
      id: "v1",
      authorId: "user",
      time: "Ontem",
      text: "Abra o texto com uma imagem curta.",
    },
    {
      id: "v2",
      authorId: "vulto",
      time: "Hoje, 9h05",
      text: "O relógio da vila é a maré. A cada saída, alguém fica na areia para cuidar das redes.",
    },
  ],
};
export const demoChannelDialogs: Dialogs = {
  editorial: [
    {
      id: "e1",
      authorId: "vulto",
      time: "9h05",
      text: "“O relógio da vila é a maré.”",
    },
    {
      id: "e2",
      authorId: "user",
      mentionId: "rele",
      time: "9h07",
      text: "Essa frase é de alguém da vila?",
      assignedTo: "rele",
    },
    {
      id: "e3",
      authorId: "rele",
      time: "9h09",
      text: "É uma metáfora. A fala de Lia está na segunda entrevista.",
      replyTo: "e2",
    },
    {
      id: "e4",
      replyTo: "e3",
      workLabel: "Revisão",
      authorId: "vulto",
      time: "9h14",
      text: "Retirei as aspas e acrescentei a cena do cais.",
      artifact: {
        title: "Abertura · v2.md",
        body: "O relógio da vila é a maré. Às 6h40, quatro famílias deixam o cais. Na volta, o ritmo da pesca cede lugar ao trabalho de separar as redes.",
      },
    },
  ],
  campo: [
    {
      id: "c1",
      authorId: "rele",
      time: "8h12",
      text: "Separei os relatos de Lia e Joaquim no caderno.",
    },
    {
      id: "c2",
      authorId: "nadir",
      time: "8h30",
      text: "Lia descreve a saída das canoas. Joaquim conta o que acontece quando elas voltam.",
    },
  ],
};
const builtInMessages = new Set([
  ...Object.values(demoBotDialogs).flat(),
  ...Object.values(demoChannelDialogs).flat(),
]);
// The same person keeps their ink even if the host reorders the roster.
function tone(bot?: PersistentBot) {
  if (!bot) return -1;
  if (bot.character === "bot") return 0;
  if (bot.character === "orb") return 1;
  if (bot.character === "ghost") return 2;
  return (
    Array.from(bot.id).reduce((n, letter) => n + letter.charCodeAt(0), 0) % 3
  );
}

// Store text attachments in the host's existing per-room draft. The length
// makes a partial paste or an ordinary mention of a filename stay plain text.
function splitDraft(text: string) {
  const match = /(?:^|\n\n)📎 ([^\r\n]+) · (\d+) caracteres\n([\s\S]+)$/.exec(
    text,
  );
  if (!match || match[3].length !== Number(match[2]))
    return { body: text, files: [] as Choice[] };
  return {
    body: text.slice(0, match.index),
    files: [
      { id: match[1], label: match[1], description: match[3] },
    ] as Choice[],
  };
}
/** Summarize an attachment without echoing its contents in a sidebar. */
export function botMessagePreview(text: string) {
  const { body, files } = splitDraft(text);
  return body.trim() || files[0]?.label || text;
}
function joinDraft(text: string, files: Choice[]) {
  const [file] = files;
  if (!file?.description) return text;
  return (
    text +
    "\n\n📎 " +
    file.label +
    " · " +
    file.description.length +
    " caracteres\n" +
    file.description
  );
}
function portrait(bot: PersistentBot, size = 26) {
  return (
    <ProceduralMascot character={bot.character} decorative paused size={size} />
  );
}
function botOption(bot: PersistentBot): Choice {
  return {
    id: bot.id,
    label: bot.name,
    description: bot.role,
    keywords: bot.skills,
    icon: portrait(bot),
  };
}
const fold = (text: string) =>
  text
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLocaleLowerCase("pt-BR");
// Mentions in a shared message are purely descriptive. Only the composer
// changes the selected recipient. Preserve punctuation and unknown handles.
function inlineMentions(text: string, bots: PersistentBot[]) {
  if (!text.includes("@")) return text;
  const pieces: React.ReactNode[] = [];
  let cursor = 0;
  for (const match of text.matchAll(/(?:^|[\s(])@/gu)) {
    const at = match.index! + match[0].length - 1;
    const tail = text.slice(at + 1);
    const i = bots.findIndex(
      ({ name }) =>
        name.length &&
        tail.startsWith(name) &&
        !/^[\p{L}\p{N}_-]/u.test(tail.slice(name.length)),
    );
    if (i < 0) continue;
    const end = at + 1 + bots[i].name.length;
    pieces.push(
      text.slice(cursor, at),
      <b key={at} data-tone={tone(bots[i])}>
        {text.slice(at, end)}
      </b>,
    );
    cursor = end;
  }
  return pieces.length ? [...pieces, text.slice(cursor)] : text;
}

function Transcript({
  rows,
  bots,
  query,
  busy,
  recipient,
  focus,
  onQuote,
  onDelegate,
  threadId,
  agentId,
  taskBots,
  onTaskAction,
  onDemoResult,
  renderArtifact,
  renderMessageFooter,
  onOpenArtifact,
  focusMessageId,
  scrollPositions,
}: Pick<
  BotConversationProps,
  | "onTaskAction"
  | "focusMessageId"
  | "scrollPositions"
  | "renderArtifact"
  | "renderMessageFooter"
  | "onOpenArtifact"
> & {
  threadId: string;
  agentId?: string;
  taskBots: PersistentBot[];
  onDemoResult?: (messageId: string) => void;
  focus: boolean;
  onQuote?: (row: BotDialogMessage) => void;
  onDelegate: (row: BotDialogMessage, trigger: HTMLButtonElement) => void;
  rows: BotDialogMessage[];
  bots: PersistentBot[];
  query: string;
  busy: boolean;
  recipient: string;
}) {
  const trUI = useKitCopy();
  const scroller = useRef<HTMLDivElement>(null);
  const saved = useRef(scrollPositions?.[threadId]);
  const follow = useRef(saved.current === undefined);
  useLayoutEffect(() => {
    const el = scroller.current;
    if (!el) return;
    if (saved.current !== undefined) el.scrollTop = saved.current;
    return () => {
      if (!scrollPositions) return;
      if (follow.current) delete scrollPositions[threadId];
      else scrollPositions[threadId] = el.scrollTop;
    };
  }, [scrollPositions, threadId]);
  const [below, setBelow] = useState(false);
  const [actions, showActions] = useState<string>();
  const [highlights, filter] = useState(
    focus &&
      rows.some(
        (m) =>
          m.workLabel ||
          m.task ||
          m.artifact ||
          m.assignedTo ||
          m.event ||
          m.replyTo,
      ),
  );
  const highlightsOnly = focus && highlights && !query.trim();
  // A sent message must remain visible even when it has no linked file or quote.
  const count = useRef(rows.length);
  useLayoutEffect(() => {
    if (
      busy ||
      rows.slice(count.current).some((row) => row.authorId === "user")
    )
      filter(false);
    count.current = rows.length;
  }, [rows, busy]);
  const [marked, mark] = useState("");
  const [returnTo, saveReturn] = useState<string>();
  function visitOrigin(origin: string, response: string) {
    filter(false);
    saveReturn(response);
    mark(origin);
  }
  useLayoutEffect(() => {
    saveReturn(undefined);
  }, [query, focusMessageId]);
  const authors = new Map(bots.map((b) => [b.id, b]));
  const sources = new Map(rows.map((r) => [r.id, r]));
  const eligible = new Set(taskBots.map((b) => b.id));
  useLayoutEffect(() => {
    if (focusMessageId) {
      filter(false);
      mark(focusMessageId);
    }
  }, [focusMessageId]);
  const nodes = useRef(new Map<string, HTMLElement>());
  useLayoutEffect(() => {
    if (!marked) return;
    const target = nodes.current.get(marked);
    if (!target || !scroller.current) return;
    const file = target.querySelector<HTMLDetailsElement>(".ck-bd-file");
    // A queue jump targets the task itself. Its source may also carry a different file.
    if (
      file &&
      focusMessageId === marked &&
      !target.querySelector(".ck-turn-route")
    )
      file.open = true;
    follow.current = false;
    scroller.current.scrollTop +=
      target.getBoundingClientRect().top -
      scroller.current.getBoundingClientRect().top -
      10;
    target.focus({ preventScroll: true });
    const timer = setTimeout(() => mark(""), 1800);
    return () => clearTimeout(timer);
  }, [marked, highlightsOnly, focusMessageId]);
  const picks = rows.filter(
    (row) =>
      row.workLabel ||
      row.task ||
      row.event ||
      row.assignedTo ||
      row.artifact ||
      row.replyTo,
  );
  const needle = fold(query.trim());
  const visible = needle
    ? rows.filter((row) =>
        fold(
          [
            row.text,
            row.authorId === "user" && !builtInMessages.has(row)
              ? ""
              : trUI.sample(row.text),
            row.workLabel,
            authors.get(row.mentionId ?? "")?.name,
            row.artifact?.title,
            row.task?.text,
            row.task?.result,
            row.event,
            authors.get(row.authorId)?.name,
          ].join(" "),
        ).includes(needle),
      )
    : highlightsOnly
      ? picks
      : rows;
  function latest() {
    saveReturn(undefined);
    if (scroller.current)
      scroller.current.scrollTop = scroller.current.scrollHeight;
    setBelow(false);
    follow.current = true;
  }
  useLayoutEffect(() => {
    if (marked) return;
    if (needle) {
      if (scroller.current) scroller.current.scrollTop = 0;
      setBelow(false);
      return;
    }
    if (saved.current !== undefined) {
      saved.current = undefined;
      return;
    }
    if (follow.current || rows.at(-1)?.authorId === "user") latest();
    else setBelow(true);
  }, [
    rows.length,
    rows.at(-1)?.id,
    rows.at(-1)?.text,
    busy,
    needle,
    highlightsOnly,
  ]);
  useLayoutEffect(() => {
    const el = scroller.current;
    if (!el || needle || typeof ResizeObserver === "undefined") return;
    const observer = new ResizeObserver(() => {
      if (follow.current) el.scrollTop = el.scrollHeight;
    });
    observer.observe(el);
    // Reflowing between bubbles and a transcript can resize the content
    // without changing the height of its scroll container.
    for (const row of el.children) observer.observe(row);
    return () => observer.disconnect();
  }, [needle, rows.length]);
  return (
    <>
      {focus && !needle && (
        <div
          className="ck-bd-index"
          role="group"
          aria-label={trUI("Filtrar o histórico")}
        >
          <button
            type="button"
            aria-pressed={!highlightsOnly}
            onClick={() => filter(false)}
          >
            <MessagesSquare size={14} />
            {trUI("Tudo")} <small>{rows.length}</small>
          </button>
          <button
            type="button"
            aria-pressed={highlightsOnly}
            onClick={() => filter(true)}
          >
            <Bookmark size={14} />
            {trUI("Destaques")} <small>{picks.length}</small>
          </button>
        </div>
      )}
      <div className="ck-bd-log">
        <div
          ref={scroller}
          className="ck-bd-scroll"
          role="log"
          aria-label={trUI("Mensagens")}
          tabIndex={0}
          onScroll={(e) => {
            const el = e.currentTarget;

            if (needle) return;
            follow.current =
              el.scrollHeight - el.clientHeight - el.scrollTop < 36;
            if (follow.current) setBelow(false);
          }}
        >
          {visible.map((row, i) => {
            const bot = authors.get(row.authorId);
            const mine = row.authorId === "user";
            const sent = mine
              ? splitDraft(row.text)
              : { body: row.text, files: [] };
            const body =
              mine && !builtInMessages.has(row)
                ? sent.body
                : trUI.sample(sent.body);
            const file = sent.files[0];
            const addressed = authors.get(row.mentionId ?? "");
            const quoted = row.replyTo ? sources.get(row.replyTo) : undefined;
            const source = quoted && authors.get(quoted.authorId);
            const sourceName =
              quoted?.authorId === "user"
                ? "Você"
                : (source?.name ?? "Participante anterior");
            const inBody = !!(
              quoted &&
              source &&
              row.workLabel &&
              sent.body.startsWith("@" + source.name + ",")
            );
            const reference = quoted && row.workLabel && (
              <button
                className="ck-bd-reference"
                type="button"
                title={
                  quoted.authorId === "user" && !builtInMessages.has(quoted)
                    ? quoted.text
                    : trUI.sample(quoted.text)
                }
                aria-label={trUI.label(
                  trUI("Ver mensagem original de ") +
                    sourceName +
                    " · " +
                    botMessagePreview(
                      quoted.authorId === "user" && !builtInMessages.has(quoted)
                        ? quoted.text
                        : trUI.sample(quoted.text),
                    ).slice(0, 60),
                )}
                disabled={!!needle}
                onClick={() => {
                  visitOrigin(quoted.id, row.id);
                }}
                data-tone={tone(source)}
              >
                {inBody ? "@" : <Reply size={12} />}
                {trUI.sample(sourceName)}
              </button>
            );
            const owner = authors.get(row.assignedTo ?? "");
            const previous = visible[i - 1];
            const from =
              (mine
                ? (row.assignedTo ?? row.mentionId ?? agentId)
                : row.authorId) ?? "";
            const more =
              !row.task &&
              !!onTaskAction &&
              taskBots.length > 1 &&
              eligible.has(from);
            const expanded = more && actions === row.id;
            const grouped =
              previous?.authorId === row.authorId &&
              previous.time === row.time &&
              previous.workLabel === row.workLabel &&
              !row.event &&
              !row.replyTo &&
              !row.assignedTo &&
              !previous.assignedTo;
            return (
              <article
                key={row.id}
                tabIndex={-1}
                ref={(el) => {
                  if (el) nodes.current.set(row.id, el);
                  else nodes.current.delete(row.id);
                }}
                data-message-id={row.id}
                data-disclosure={
                  more ? (expanded ? "expanded" : "collapsed") : undefined
                }
                onKeyDown={
                  expanded
                    ? (e) => {
                        if (e.key === "Escape") {
                          e.preventDefault();
                          e.stopPropagation();
                          showActions(undefined);
                          e.currentTarget
                            .querySelector<HTMLButtonElement>(
                              matchMedia("(hover: none)").matches
                                ? ".ck-bd-more"
                                : ".ck-bd-options",
                            )
                            ?.focus();
                        }
                      }
                    : undefined
                }
                data-contribution={row.workLabel ? "true" : undefined}
                data-marked={marked === row.id}
                data-mine={mine}
                data-grouped={grouped}
                data-tone={tone(bot)}
              >
                {row.event && (
                  <div className="ck-bd-event">
                    <CircleDot size={13} />
                    {trUI.sample(row.event)}
                  </div>
                )}
                <div className="ck-bd-turn">
                  {mine && !grouped && (
                    <div className="ck-bd-person" aria-hidden="true">
                      <UserRound size={16} />
                    </div>
                  )}
                  {!mine && !grouped && (
                    <div
                      className="ck-bd-icon"
                      title={trUI.label(
                        bot ? bot.name + " · " + bot.role : undefined,
                      )}
                    >
                      {bot ? portrait(bot, 30) : <MessageCircle size={18} />}
                    </div>
                  )}
                  <div className="ck-bd-message">
                    {!grouped && (
                      <div
                        className="ck-bd-by"
                        title={trUI.label(row.workLabel)}
                      >
                        <strong>
                          {trUI.label(
                            mine
                              ? "Você"
                              : (bot?.name ?? "Participante anterior"),
                          )}
                        </strong>
                        {row.assignedTo && !row.task && (
                          <span
                            className="ck-bd-assignment"
                            data-tone={tone(owner)}
                            title={trUI.label(
                              "Tarefa atribuída a " +
                                (owner?.name ?? "Participante anterior"),
                            )}
                          >
                            <ArrowRight size={13} aria-hidden />
                            <span className="ck-bd-assignment-label">
                              {trUI("Tarefa atribuída a")}{" "}
                            </span>
                            {trUI.sample(
                              owner?.name ?? "Participante anterior",
                            )}
                          </span>
                        )}
                        {row.workLabel && (
                          <span className="ck-bd-role">
                            {trUI.sample(row.workLabel)}
                          </span>
                        )}
                        {trUI.sample(!inBody && reference)}
                        {row.time && <small>{trUI.sample(row.time)}</small>}
                      </div>
                    )}
                    {quoted && !row.workLabel && (
                      <button
                        type="button"
                        className="ck-bd-quote"
                        data-tone={tone(authors.get(quoted.authorId))}
                        disabled={!!needle}
                        onClick={() => {
                          visitOrigin(quoted.id, row.id);
                        }}
                      >
                        <strong>
                          {trUI.label(
                            quoted.authorId === "user"
                              ? "Você"
                              : (authors.get(quoted.authorId)?.name ??
                                  "Participante anterior"),
                          )}
                        </strong>
                        <span>
                          {botMessagePreview(
                            quoted.authorId === "user" &&
                              !builtInMessages.has(quoted)
                              ? quoted.text
                              : trUI.sample(quoted.text),
                          )}
                        </span>
                      </button>
                    )}
                    {row.sourceFact && (
                      <small className="ck-bd-fact">
                        {trUI.sample(row.sourceFact)}
                      </small>
                    )}
                    <p>
                      {row.mentionId &&
                        (row.task || row.assignedTo !== row.mentionId) &&
                        !(
                          addressed && row.text.startsWith("@" + addressed.name)
                        ) && (
                          <b data-tone={tone(addressed)}>
                            @
                            {trUI.sample(
                              addressed?.name ?? "Participante anterior",
                            )}{" "}
                          </b>
                        )}
                      {inBody ? (
                        <>
                          {trUI.sample(reference)}
                          {trUI.sample(
                            inlineMentions(
                              body.slice(sourceName.length + 1),
                              bots,
                            ),
                          )}
                        </>
                      ) : (
                        inlineMentions(body, bots)
                      )}
                    </p>
                    {file && (
                      <details className="ck-bd-file">
                        <summary>
                          <Paperclip size={14} />
                          <span>{trUI.sample(file.label)}</span>
                          <ChevronRight size={14} />
                        </summary>
                        <p>{trUI.sample(file.description)}</p>
                      </details>
                    )}
                    {row.contextSummary && (
                      <details className="ck-bd-context">
                        <summary>
                          <ChevronRight size={13} />
                          {trUI("Contexto da resposta")}
                        </summary>
                        <p>{trUI.sample(row.contextSummary)}</p>
                      </details>
                    )}
                    {row.artifact &&
                      (renderArtifact?.(row) ?? (
                        <details
                          className="ck-bd-file"
                          data-approved={row.artifact.approved}
                        >
                          <summary>
                            {row.artifact.approved ? (
                              <CircleCheck
                                aria-label={trUI("Aprovado")}
                                size={16}
                              />
                            ) : (
                              <FileText size={16} />
                            )}
                            <span>{trUI.sample(row.artifact.title)}</span>
                            <ChevronRight size={14} />
                          </summary>
                          <p>{trUI.sample(row.artifact.body)}</p>
                          {onOpenArtifact && (
                            <button
                              className="ck-bd-read"
                              type="button"
                              onClick={() => onOpenArtifact(row)}
                            >
                              {trUI("Abrir documento")}
                              <ChevronRight size={14} />
                            </button>
                          )}
                        </details>
                      ))}
                  </div>
                  {more && (
                    <button
                      type="button"
                      aria-expanded={expanded}
                      aria-label={trUI.label(
                        "Ações da mensagem " + body.slice(0, 50),
                      )}
                      className="ck-bd-more"
                      disabled={busy}
                      onClick={() => showActions(expanded ? undefined : row.id)}
                    >
                      <Ellipsis size={16} />
                    </button>
                  )}
                  {(more || onQuote) && (
                    <div className="ck-bd-actions">
                      {onQuote && (
                        <button
                          className="ck-bd-reply"
                          type="button"
                          title={trUI("Responder citando")}
                          aria-label={trUI.label(
                            "Responder citando " + body.slice(0, 50),
                          )}
                          onClick={() => onQuote(row)}
                        >
                          <Reply size={15} />
                        </button>
                      )}
                      {more && (
                        <button
                          type="button"
                          className="ck-bd-options"
                          aria-expanded={expanded}
                          aria-label={trUI.label(
                            "Mais opções · " + body.slice(0, 50),
                          )}
                          title={trUI("Mais opções")}
                          disabled={busy}
                          onClick={() =>
                            showActions(expanded ? undefined : row.id)
                          }
                        >
                          <Ellipsis size={16} />
                        </button>
                      )}
                    </div>
                  )}
                </div>
                {expanded && onQuote && (
                  <button
                    type="button"
                    className="ck-bd-touch-quote"
                    onClick={() => {
                      showActions(undefined);
                      onQuote(row);
                    }}
                  >
                    <Reply size={14} />
                    {trUI("Responder")}
                  </button>
                )}
                {expanded && (
                  <button
                    className="ck-bd-touch-quote ck-turn-start"
                    type="button"
                    onClick={(e) => {
                      const trigger = e.currentTarget
                        .closest("article")
                        ?.querySelector<HTMLButtonElement>(
                          matchMedia("(hover: none)").matches
                            ? ".ck-bd-more"
                            : ".ck-bd-options",
                        );
                      showActions(undefined);
                      onDelegate(row, trigger ?? e.currentTarget);
                    }}
                  >
                    <Forward size={15} /> {trUI("Delegar")}
                  </button>
                )}
                {row.task && (
                  <TaskTurn
                    bots={taskBots}
                    from={from}
                    text={row.text}
                    task={row.task}
                    onAction={
                      onTaskAction
                        ? (action) => onTaskAction(threadId, row.id, action)
                        : undefined
                    }
                    onDemoResult={
                      onDemoResult ? () => onDemoResult(row.id) : undefined
                    }
                  />
                )}
                {trUI.sample(renderMessageFooter?.(row))}
              </article>
            );
          })}
          {!visible.length && (
            <p className="ck-bd-note">
              {trUI.label(
                needle
                  ? "Nenhuma mensagem encontrada."
                  : highlightsOnly
                    ? "Citações, atribuições e entregas aparecerão aqui."
                    : "Envie a primeira mensagem.",
              )}
            </p>
          )}
          {busy && !needle && (
            <p className="ck-bd-note" role="status">
              <span className="ck-bd-typing" aria-hidden="true">
                <i />
                <i />
                <i />
              </span>
              {trUI.sample(recipient)} {trUI("está respondendo…")}
            </p>
          )}
        </div>
        {returnTo && !needle && sources.has(returnTo) ? (
          <button
            type="button"
            className="ck-bd-latest"
            onClick={() => {
              filter(false);
              mark(returnTo);
              saveReturn(undefined);
            }}
          >
            <ArrowDown size={14} /> {trUI("Voltar à resposta")}
          </button>
        ) : (
          below &&
          !needle && (
            <button type="button" className="ck-bd-latest" onClick={latest}>
              <ArrowDown size={14} />
              {trUI("Ver últimas")}
            </button>
          )
        )}
      </div>
    </>
  );
}
function DelegationComposer({
  hint,
  source,
  peers,
  options,
  row,
  onClose,
  onAction,
}: {
  hint?: string;
  source: PersistentBot;
  peers: PersistentBot[];
  options: Choice[];
  row: BotDialogMessage;
  onClose: () => void;
  onAction: (action: BotTaskAction) => void | Promise<void>;
}) {
  const trUI = useKitCopy();
  const [mode, setMode] = useState<BotDialogTask["mode"]>("consult");
  const [text, change] = useState(row.text);
  const [target, select] = useState(
    () => peers.find((b) => b.status !== "away")?.id ?? "",
  );
  // Don't silently redirect an edited request if its recipient goes away.
  const current = target
    ? peers.find((b) => b.id === target && b.status !== "away")
    : peers.find((b) => b.status !== "away");
  const away = new Set(
    peers.filter((b) => b.status === "away").map((b) => b.id),
  );
  const writer = useRef<HTMLDivElement>(null);
  const focus = () =>
    writer.current?.querySelector("textarea")?.focus({ preventScroll: true });
  const consult = mode === "consult";
  useLayoutEffect(() => {
    const input = writer.current?.querySelector("textarea");
    input?.focus({ preventScroll: true });
    input?.select();
  }, []);
  return (
    <div
      className="ck-bd-writer ck-bd-delegating"
      data-rich="true"
      ref={writer}
      onKeyDown={(e) => {
        if (
          e.key === "Escape" &&
          !e.defaultPrevented &&
          !e.nativeEvent.isComposing
        ) {
          e.preventDefault();
          e.stopPropagation();
          onClose();
        }
      }}
    >
      <div className="ck-bd-dispatch">
        <div className="ck-bd-mode">
          <div
            className="ck-bd-choice"
            role="group"
            aria-label={trUI("Como delegar")}
          >
            <button
              type="button"
              aria-pressed={consult}
              onClick={() => setMode("consult")}
            >
              {trUI("Pedir parecer")}
            </button>
            <button
              type="button"
              aria-pressed={!consult}
              onClick={() => setMode("transfer")}
            >
              {trUI("Transferir")}
            </button>
          </div>
          <span className="ck-bd-owner" role="status">
            {trUI.label(
              !current
                ? target
                  ? "Escolha outro destinatário"
                  : "Ninguém disponível"
                : consult
                  ? source.name + " responde"
                  : current.name + " assume",
            )}
            {hint && current && (
              <small className="ck-bd-scope">{trUI.sample(hint)}</small>
            )}
          </span>
          <button
            type="button"
            className="ck-bd-icon-button"
            aria-label={trUI("Fechar delegação")}
            onClick={onClose}
          >
            <X size={16} />
          </button>
        </div>
        <AgentComposer
          inputLabel="Texto compartilhado"
          sendLabel={consult ? "Consultar" : "Transferir tarefa"}
          value={text}
          onChange={change}
          disabled={!current}
          placeholder={trUI.label(
            consult
              ? "O que precisa ser revisado?"
              : "O que precisa ser feito?",
          )}
          onSend={async ({ text }) => {
            if (!current) return false;
            await onAction({ type: mode, to: current.id, text });
            onClose();
          }}
          leading={
            <ChoicePicker
              title={trUI("Escolher destinatário")}
              glyph={AtSign}
              side="top"
              value={current?.id}
              searchable={peers.length > 5}
              placeholder={trUI("Nome, função ou habilidade")}
              fallback={options
                .filter((o) => o.id !== source.id)
                .map((o) => ({
                  ...o,
                  group: o.group === "Destinatário" ? "No canal" : o.group,
                  disabled: away.has(o.id),
                  reason: away.has(o.id) ? "Ausente" : undefined,
                }))}
              onSelect={select}
              onReturnFocus={focus}
              renderTrigger={() =>
                current ? (
                  <>
                    {portrait(current, 22)}
                    <span>{trUI.sample(current.name)}</span>
                    <ChevronDown size={14} />
                  </>
                ) : (
                  "Indisponível"
                )
              }
            />
          }
        />
      </div>
    </div>
  );
}

function BotWritingTools({
  instructions,
  attach,
  hasFile,
  agent,
  disabled,
  write,
}: {
  instructions?: BotConversationProps["instructions"];
  attach: (file: Choice) => void;
  hasFile: boolean;
  agent: PersistentBot;
  disabled: boolean;
  write: (value: string) => void;
}) {
  const trUI = useKitCopy();
  const file = useRef<HTMLInputElement>(null);
  const [error, report] = useState("");
  const shortcuts: Choice[] = [
    ...(instructions ?? []).map((item, i) => ({
      id: "instruction:" + i,
      label: item.label,
      description: item.text,
      group: "Instruções",
      icon: <TextQuote size={16} />,
    })),
    ...(agent.commands ?? []).map((label) => ({
      id: "command:" + label,
      label,
      group: "Comandos",
      icon: <SquareSlash size={16} />,
    })),
    ...agent.skills
      .filter((label) => !agent.disabledSkills?.includes(label))
      .map((label) => ({
        id: "skill:" + label,
        label,
        group: "Habilidades",
        icon: <Sparkles size={16} />,
      })),
  ];
  const field = () => file.current?.form?.querySelector("textarea");
  async function importText(source: File) {
    report("");
    const input = field();
    if (!input) return;
    const original = input.value;
    if (!/\.(txt|md|csv|json)$/i.test(source.name) || source.size > 4096) {
      report("Escolha um arquivo TXT, MD, CSV ou JSON de até 4 KB.");
      return;
    }
    try {
      const text = new TextDecoder("utf-8", { fatal: true })
        .decode(await source.arrayBuffer())
        .trim();
      if (!text || text.includes("\0")) throw Error();
      // Never write into another room, or replace edits made during the read.
      if (field() !== input) return;
      if (input.value !== original || input.disabled || input.readOnly) {
        report("O rascunho mudou. Selecione o arquivo novamente.");
        return;
      }
      const label = source.name.replace(/[\r\n]/g, " ");
      attach({ id: label, label, description: text });
      requestAnimationFrame(() => field()?.focus({ preventScroll: true }));
    } catch {
      report("Use um arquivo com texto em UTF-8.");
    }
  }
  return (
    <>
      <input
        hidden
        type="file"
        accept=".txt,.md,.csv,.json"
        ref={file}
        onChange={(e) => {
          const selected = e.target.files?.[0];
          e.target.value = "";
          if (selected) void importText(selected);
        }}
      />
      <button
        type="button"
        disabled={disabled}
        aria-label={trUI("Inserir texto de arquivo")}
        title={trUI.label(
          hasFile
            ? "Substituir arquivo · até 4 KB"
            : "Anexar texto ao rascunho · até 4 KB",
        )}
        onClick={() => file.current?.click()}
      >
        <Paperclip size={17} />
      </button>
      {!!shortcuts.length && (
        <ChoicePicker
          title={trUI("Comandos e habilidades")}
          glyph={Sparkles}
          fallback={shortcuts}
          variant="icon"
          side="top"
          value=""
          disabled={disabled}
          onSelect={(key) => {
            const item = shortcuts.find((c) => c.id === key);
            const input = field();
            if (!item || !input) return;
            if (key.startsWith("instruction:")) {
              write([item.description, input.value].filter(Boolean).join("\n"));
              return;
            }
            const prefix = key.startsWith("skill:")
              ? "Use a habilidade " + item.label + ". "
              : item.label + " ";
            const [first] = input.value.split(/\s/);
            const text =
              key.startsWith("command:") && agent.commands?.includes(first)
                ? input.value.slice(first.length).trimStart()
                : input.value;
            write(prefix + text);
          }}
          onReturnFocus={() => field()?.focus({ preventScroll: true })}
        />
      )}
      {error && (
        <div className="ck-bd-import-error" role="alert">
          {trUI.sample(error)}
          <button
            type="button"
            aria-label={trUI("Dispensar aviso")}
            onClick={() => report("")}
          >
            <X size={14} />
          </button>
        </div>
      )}
    </>
  );
}
function Room({
  shared = false,
  demo,
  bots = botTeam({ demo }),
  channels = demo && bots === demoBots ? demoBotChannels : [],
  botId,
  onBotChange,
  channelId,
  onChannelChange,
  messages,
  drafts,
  onDraftChange,
  onSend,
  onReply,
  onDelegateReply,
  pending,
  beforeComposer,
  delegationHint,
  richComposer = true,
  workingIds = [],
  selectedSource,
  instructions = demo
    ? [
        {
          label: "Conferir fontes",
          text: "Confira a origem de cada afirmação e marque as dúvidas.",
        },
        {
          label: "Resumir",
          text: "Resuma a conversa e indique a próxima decisão.",
        },
      ]
    : [],
  hideSwitcher,
  onTaskAction,
  renderArtifact,
  renderMessageFooter,
  onOpenArtifact,
  focusMessageId,
  scrollPositions,
  presentation = "full",
  state,
  onRetry,
}: BotChannelsProps & { shared?: boolean }) {
  const trUI = useKitCopy();
  const localPositions = useRef<Record<string, number>>({});
  const [localBot, setLocalBot] = useState("");
  const [localRoom, setLocalRoom] = useState("");
  const [mentions, setMentions] = useState<Record<string, string>>({});
  const [history, setHistory] = useState<Dialogs>(() =>
    demo &&
    bots === demoBots &&
    !onSend &&
    (!shared || channels === demoBotChannels)
      ? shared
        ? demoChannelDialogs
        : demoBotDialogs
      : {},
  );
  const [buffers, setBuffers] = useState<Record<string, string>>({});
  const [pendingFor, setPendingFor] = useState<Record<string, string>>({});
  const [search, setSearch] = useState(false);
  const [query, setQuery] = useState("");
  const searchButton = useRef<HTMLButtonElement>(null);
  const sequence = useRef(0);
  const [showMembers, show] = useState(false);
  const writer = useRef<HTMLDivElement>(null);
  const channel = shared
    ? (channels.find((c) => c.id === (channelId ?? localRoom)) ?? channels[0])
    : undefined;
  const byId = new Map(bots.map((b) => [b.id, b]));
  const members = shared
    ? (channel?.memberIds ?? []).flatMap((id) => byId.get(id) ?? [])
    : bots;
  const agent =
    members.find(
      (b) =>
        b.id === (botId ?? (shared ? mentions[channel?.id ?? ""] : localBot)),
    ) ?? members[0];
  const id = shared ? (channel?.id ?? "") : (agent?.id ?? "");
  const compact = presentation === "compact";
  const choices = shared
    ? channels.map((c) => ({
        id: c.id,
        label: c.name,
        description: c.description,
        icon: <Hash size={17} />,
      }))
    : bots.map(botOption);
  const rows = (messages ?? history)[id] ?? [];
  const [delegation, delegate] = useState<{
    thread: string;
    message: string;
    from: string;
    trigger: HTMLButtonElement;
  }>();
  const delegating =
    delegation?.thread === id
      ? rows.find((row) => row.id === delegation.message && !row.task)
      : undefined;
  const sender = members.find((b) => b.id === delegation?.from);
  useLayoutEffect(() => {
    if (delegation && (!delegating || !sender)) delegate(undefined);
  }, [delegation, delegating, sender]);
  const [quotes, setQuotes] = useState<Record<string, string>>({});
  // A controlled host may also retry a quoted message outside the writer.
  const latest = rows.at(-2);
  useLayoutEffect(() => {
    if (
      latest?.authorId === "user" &&
      latest.replyTo &&
      latest.replyTo === quotes[id] &&
      !drafts?.[id]
    )
      setQuotes((prev) => ({ ...prev, [id]: "" }));
  }, [latest?.id, drafts?.[id]]);
  const quote = rows.find((row) => row.id === quotes[id]);
  function updateDemoTask(messageId: string, action?: BotTaskAction) {
    setHistory((prev) => ({
      ...prev,
      [id]: (prev[id] ?? []).map((row) => {
        if (row.id !== messageId) return row;
        const from =
          row.authorId === "user"
            ? (row.assignedTo ?? row.mentionId ?? agent.id)
            : row.authorId;
        if (!action && row.task)
          return {
            ...row,
            task: {
              ...row.task,
              status: "done" as const,
              result: "Conferi a entrevista. A saída das canoas foi às 6h40.",
            },
          };
        return action
          ? {
              ...row,
              task: simulateTask("task-" + messageId, from, action, row.task),
            }
          : row;
      }),
    }));
  }
  const localTasks = !!demo && !messages && !onSend && !onTaskAction;
  function selectQuote(row?: BotDialogMessage) {
    setQuotes((prev) => ({ ...prev, [id]: row?.id ?? "" }));
    if (row && shared && members.some((b) => b.id === row.authorId))
      chooseRecipient(row.authorId);
    writer.current?.querySelector("textarea")?.focus({ preventScroll: true });
  }
  const draft = (drafts ?? buffers)[id] ?? "";
  const { body, files } = splitDraft(draft);
  const sourceId =
    quote?.authorId === "user"
      ? (quote.assignedTo ?? quote.mentionId ?? agent?.id)
      : quote?.authorId;
  const canAssign =
    !!quote &&
    !!sourceId &&
    !!(onDelegateReply || localTasks) &&
    members.some((b) => b.id === sourceId) &&
    members.length > 1;
  const handle = canAssign ? body.match(/(^|\s)@(?=\S|$)/u) : null;
  const at = handle ? handle.index! + handle[1].length : -1;
  const tail = body.slice(at + 1);
  const matches = handle
    ? members
        .filter(
          (b) =>
            b.name &&
            fold(tail.slice(0, b.name.length)) === fold(b.name) &&
            !/^[\p{L}\p{N}_-]/u.test(tail.slice(b.name.length)),
        )
        .sort((a, b) => b.name.length - a.name.length)
    : [];
  const recipient =
    matches.length > 1 && matches[0].name.length === matches[1].name.length
      ? undefined
      : matches[0];
  const transfer =
    recipient && recipient.id !== sourceId ? recipient : undefined;
  const invalid = !!handle && (!recipient || transfer?.status === "away");
  function address(next: string) {
    if (!canAssign) {
      chooseRecipient(next);
      return;
    }
    const selected = members.find((b) => b.id === next);
    if (!selected) return;
    const end =
      at < 0
        ? 0
        : at +
          1 +
          (recipient?.name.length ??
            tail.match(/^[^\s,!?]+/)?.[0]?.length ??
            0);
    const rest = (body.slice(0, Math.max(at, 0)) + body.slice(end)).trim();
    write(joinDraft("@" + selected.name + " " + rest, files));
  }
  const waiting = pending?.[id] || !!pendingFor[id];
  function write(text: string) {
    if (!drafts) setBuffers((prev) => ({ ...prev, [id]: text }));
    onDraftChange?.(id, text);
  }
  function switchRoom(next: string) {
    setSearch(false);
    setQuery("");
    show(false);
    if (shared) {
      setLocalRoom(next);
      onChannelChange?.(next);
    } else {
      setLocalBot(next);
      onBotChange?.(next);
    }
  }
  function chooseRecipient(next: string) {
    setMentions((prev) => ({ ...prev, [id]: next }));
    onBotChange?.(next);
  }
  useLayoutEffect(() => {
    if (focusMessageId) {
      setSearch(false);
      setQuery("");
    }
  }, [focusMessageId]);
  function closeSearch() {
    setSearch(false);
    setQuery("");
    searchButton.current?.focus();
  }
  // AgentComposer clears its controlled input after onSend resolves. Keep the
  // file when editing the body down to zero, remove both only after success.
  let accepted = false;
  async function send({ text }: { text: string }) {
    if (!agent || waiting || invalid || (!demo && !onSend)) return false;
    text = joinDraft(text, files);
    const key = ++sequence.current;
    setPendingFor((prev) => ({ ...prev, [id]: agent.name }));
    setSearch(false);
    setQuery("");
    try {
      if (quote && transfer && sourceId && onDelegateReply) {
        if (!onDelegateReply(id, text, transfer.id, quote.id, sourceId))
          return false;
      } else if (onSend) {
        const result =
          quote && onReply
            ? await onReply(id, text, agent.id, quote.id)
            : await onSend(id, text, agent.id);
        if (result === false) return false;
      } else if (messages) return false;
      if (!messages) {
        const posted: BotDialogMessage = {
          id: "sent-" + key,
          replyTo: quote?.id,
          time: new Date().toLocaleTimeString(trUI.language, {
            hour: "2-digit",
            minute: "2-digit",
          }),
          authorId: "user",
          text,
          mentionId: transfer?.id ?? (shared ? agent.id : undefined),
          ...(localTasks && transfer && quote && sourceId
            ? {
                task: simulateTask("task-" + key, sourceId, {
                  type: "transfer",
                  to: transfer.id,
                  text: botMessagePreview(quote.text) + "\n" + text,
                }),
              }
            : {}),
        };
        setHistory((prev) => ({
          ...prev,
          [id]: [...(prev[id] ?? []), posted],
        }));
      }
      setQuotes((prev) => ({ ...prev, [id]: "" }));
      accepted = true;
      return true;
    } finally {
      setPendingFor((prev) => ({ ...prev, [id]: "" }));
    }
  }
  const compactPicker = (
    <ChoicePicker
      fallback={choices}
      title={trUI.label(shared ? "Trocar canal" : "Trocar bot")}
      glyph={shared ? Hash : MessageCircle}
      value={id}
      onSelect={switchRoom}
      variant="button"
      renderTrigger={() => (
        <>
          {shared ? <Hash size={16} /> : agent && portrait(agent)}
          <span>{trUI.sample(channel?.name ?? agent?.name)}</span>
          <ChevronDown size={14} />
        </>
      )}
    />
  );
  const showNav = shared && !hideSwitcher;
  function channelNav(small: boolean) {
    const last = (key: string) => (messages ?? history)[key]?.at(-1);
    return (
      <BotWorkspaceNav
        channelsOnly
        channels={channels}
        bots={bots}
        activeId={id}
        onOpen={switchRoom}
        previews={Object.fromEntries(
          channels.map((c) => [
            c.id,
            (drafts ?? buffers)[c.id]
              ? "Rascunho · " + botMessagePreview((drafts ?? buffers)[c.id])
              : botMessagePreview(last(c.id)?.text ?? c.description ?? ""),
          ]),
        )}
        times={Object.fromEntries(
          channels.map((c) => [c.id, last(c.id)?.time ?? ""]),
        )}
        presentation={small ? "compact" : "full"}
      />
    );
  }
  // Keep the addressee in sight. A long channel should never become a strip of tiny faces.
  const largeChannel = shared && members.length > 3;
  const recent = new Set<string>();
  const active = new Set(workingIds);
  const memberIds = new Set(members.map((b) => b.id));
  if (largeChannel)
    for (let i = rows.length - 1; i >= 0 && recent.size < 4; i--) {
      const author = rows[i].authorId;
      if (memberIds.has(author) && author !== agent?.id && !active.has(author))
        recent.add(author);
    }
  const participants = largeChannel
    ? [
        ...new Set([
          agent?.id,
          ...workingIds,
          ...recent,
          ...channel!.memberIds,
        ]),
      ].flatMap((id) => (id && memberIds.has(id) ? (byId.get(id) ?? []) : []))
    : members;
  const recipientOptions = participants.map((b) => ({
    ...botOption(b),
    group: !largeChannel
      ? undefined
      : b.id === agent?.id
        ? "Destinatário"
        : active.has(b.id)
          ? "Em atividade"
          : recent.has(b.id)
            ? "Falaram por último"
            : "Demais participantes",
    hint: !largeChannel
      ? undefined
      : b.status === "away"
        ? "Ausente"
        : active.has(b.id)
          ? "Trabalhando"
          : undefined,
  }));
  const memberButtons = (
    <div
      className="ck-bd-members"
      role="group"
      aria-label={trUI("Participantes do canal")}
    >
      {largeChannel ? (
        <ChoicePicker
          className="ck-bd-roster"
          title={"Participantes do canal · " + members.length}
          placeholder={trUI("Nome, função ou habilidade")}
          glyph={UsersRound}
          fallback={recipientOptions}
          align="end"
          value={agent?.id}
          disabled={
            waiting || !!delegating || (!onSend && (!demo || !!messages))
          }
          onSelect={chooseRecipient}
          onReturnFocus={() =>
            writer.current
              ?.querySelector("textarea")
              ?.focus({ preventScroll: true })
          }
          renderTrigger={() => (
            <>
              <span className="ck-bd-roster-faces" aria-hidden="true">
                {participants.slice(0, 3).map((b) => (
                  <span key={b.id}>{portrait(b, 23)}</span>
                ))}
              </span>
              <span className="ck-bd-roster-count">{members.length}</span>
              <ChevronDown size={12} />
            </>
          )}
        />
      ) : (
        members.map((b) => (
          <button
            key={b.id}
            type="button"
            aria-label={trUI.label("Mencionar " + b.name)}
            disabled={
              waiting || !!delegating || (!onSend && (!demo || !!messages))
            }
            title={trUI.label(
              b.name +
                " · " +
                b.role +
                " · " +
                (workingIds.includes(b.id)
                  ? "Trabalhando nesta rodada"
                  : b.activity),
            )}
            aria-description={trUI.label(
              workingIds.includes(b.id)
                ? "Trabalhando nesta rodada"
                : b.activity,
            )}
            data-presence={workingIds.includes(b.id) ? "busy" : b.status}
            data-tone={tone(b)}
            aria-pressed={agent?.id === b.id}
            onClick={() => chooseRecipient(b.id)}
          >
            {portrait(b, 24)}
          </button>
        ))
      )}
    </div>
  );
  const label = shared ? "Canais compartilhados" : "Conversas diretas";
  return (
    <section
      className="ck-bot ck-bd"
      data-presentation={presentation}
      data-shared={shared}
      data-embedded={!!hideSwitcher}
      aria-label={trUI.label(label)}
    >
      <BotBoundary
        state={state}
        onRetry={onRetry}
        empty={!bots.length || (shared && !channels.length)}
      >
        <div
          className={showNav ? "ck-bd-layout" : undefined}
          style={!showNav ? { display: "contents" } : undefined}
        >
          {showNav && (
            <aside className="ck-bd-rooms">{channelNav(false)}</aside>
          )}
          <div className="ck-bd-body">
            <header className="ck-bd-head">
              {showNav ? (
                <>
                  <div className="ck-bd-smallnav">{channelNav(true)}</div>
                  <strong className="ck-bd-current">
                    <Hash size={16} />
                    {trUI.sample(channel?.name)}
                  </strong>
                </>
              ) : hideSwitcher ? (
                <div className="ck-bd-subject">
                  {channel ? <Hash size={18} /> : agent && portrait(agent, 32)}
                  <div>
                    <strong>{trUI.sample(channel?.name ?? agent?.name)}</strong>
                    <small>
                      {channel ? (
                        trUI.sample(channel.description)
                      ) : (
                        <>
                          <LockKeyhole size={11} />
                          {trUI.sample(agent?.role)}{" "}
                          {trUI("· Conversa privada")}
                        </>
                      )}
                    </small>
                  </div>
                </div>
              ) : compact ? (
                compactPicker
              ) : (
                <div
                  className="ck-bd-nav"
                  role="group"
                  aria-label={trUI.label(label)}
                >
                  {choices.map((c) => (
                    <button
                      key={c.id}
                      type="button"
                      aria-pressed={id === c.id}
                      onClick={() => switchRoom(c.id)}
                      title={trUI.label(c.label)}
                    >
                      {trUI.sample(c.icon)}
                      <span>{trUI.sample(c.label)}</span>
                      {id !== c.id && (drafts ?? buffers)[c.id] && (
                        <i aria-label={trUI("Rascunho")} />
                      )}
                    </button>
                  ))}
                </div>
              )}
              {shared && hideSwitcher && memberButtons}
              <button
                className="ck-bd-icon-button"
                type="button"
                aria-label={trUI.label(
                  search ? "Fechar busca" : "Buscar no histórico",
                )}
                aria-expanded={search}
                ref={searchButton}
                title={trUI.label(
                  search ? "Fechar busca" : "Buscar no histórico",
                )}
                onClick={() => (search ? closeSearch() : setSearch(true))}
              >
                {search ? <X size={16} /> : <Search size={16} />}
              </button>
            </header>
            {search ? (
              <label className="ck-bd-find">
                <Search size={15} />
                <input
                  autoFocus
                  type="search"
                  aria-label={trUI("Buscar mensagens")}
                  placeholder={trUI("Buscar mensagens")}
                  value={query}
                  onChange={(e) => setQuery(e.currentTarget.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Escape") {
                      e.stopPropagation();
                      closeSearch();
                    }
                  }}
                />
              </label>
            ) : (
              <div className="ck-bd-about" hidden={hideSwitcher}>
                {shared && channel ? (
                  <>
                    <span>{trUI.sample(channel.description)}</span>
                    {!hideSwitcher && memberButtons}
                  </>
                ) : (
                  <>
                    <LockKeyhole size={13} />
                    <span>
                      {trUI.sample(agent?.role)} {trUI("· Conversa privada")}
                    </span>
                  </>
                )}
              </div>
            )}
            <Transcript
              key={"log-" + id}
              threadId={id}
              agentId={agent?.id}
              taskBots={members}
              onTaskAction={
                onTaskAction ??
                (localTasks
                  ? (_, message, action) => updateDemoTask(message, action)
                  : undefined)
              }
              onDemoResult={
                localTasks ? (message) => updateDemoTask(message) : undefined
              }
              renderMessageFooter={renderMessageFooter}
              renderArtifact={renderArtifact}
              onOpenArtifact={onOpenArtifact}
              focusMessageId={focusMessageId}
              scrollPositions={scrollPositions ?? localPositions.current}
              bots={bots}
              rows={rows}
              query={query}
              focus={presentation === "focus"}
              onDelegate={(row, trigger) => {
                if (!agent || waiting) return;
                delegate({
                  thread: id,
                  message: row.id,
                  from:
                    row.authorId === "user"
                      ? (row.assignedTo ?? row.mentionId ?? agent.id)
                      : row.authorId,
                  trigger,
                });
                show(false);
              }}
              onQuote={
                !delegating &&
                agent &&
                !waiting &&
                ((demo && !messages && !onSend) || onReply)
                  ? selectQuote
                  : undefined
              }
              busy={waiting}
              recipient={pendingFor[id] || agent?.name}
            />
            {delegation && delegating && sender ? (
              <DelegationComposer
                key={delegating.id}
                hint={trUI.label(delegationHint)}
                source={sender}
                peers={members.filter((b) => b.id !== sender.id)}
                options={recipientOptions}
                row={delegating}
                onAction={(action) =>
                  onTaskAction
                    ? onTaskAction(id, delegating.id, action)
                    : updateDemoTask(delegating.id, action)
                }
                onClose={() => {
                  delegate((prev) => (prev === delegation ? undefined : prev));
                  if (delegation.trigger.isConnected)
                    delegation.trigger.focus({ preventScroll: true });
                }}
              />
            ) : (
              <>
                {trUI.sample(beforeComposer)}
                {agent && ((demo && !messages) || onSend) ? (
                  <div
                    key={"draft-" + id}
                    ref={writer}
                    className="ck-bd-writer"
                    lang={trUI.language}
                    data-rich={richComposer}
                    data-empty={!draft}
                    onFocus={(e) => {
                      if (e.target instanceof HTMLTextAreaElement)
                        e.currentTarget.dataset.writing = "true";
                    }}
                    onBlur={(e) => {
                      const el = e.currentTarget;
                      if (el.contains(e.relatedTarget)) return;
                      const finish = () => {
                        if (!el.contains(document.activeElement))
                          delete el.dataset.writing;
                      };
                      // Shrinking on pointerdown moves the action above the writer before click.
                      if (
                        e.relatedTarget instanceof Element &&
                        e.relatedTarget.closest("button,summary") &&
                        e.relatedTarget.matches(":active")
                      ) {
                        const release = () => {
                          window.removeEventListener(
                            "pointerup",
                            release,
                            true,
                          );
                          window.removeEventListener(
                            "pointercancel",
                            release,
                            true,
                          );
                          requestAnimationFrame(finish);
                        };
                        window.addEventListener("pointerup", release, true);
                        window.addEventListener("pointercancel", release, true);
                      } else finish();
                    }}
                    onKeyDownCapture={(e) => {
                      if (
                        (shared || canAssign) &&
                        e.target instanceof HTMLTextAreaElement &&
                        e.key === "@" &&
                        !e.nativeEvent.isComposing &&
                        (e.target.selectionStart === 0 ||
                          /\s/.test(
                            e.target.value[e.target.selectionStart - 1],
                          ))
                      ) {
                        e.preventDefault();
                        show(true);
                      }
                    }}
                  >
                    {selectedSource && (
                      <div className="ck-bd-selection">
                        <details>
                          <summary>
                            <TextQuote size={15} />
                            <span>{trUI.sample(selectedSource.title)}</span>
                            <ChevronDown size={13} />
                          </summary>
                          <p>{trUI.sample(selectedSource.excerpt)}</p>
                        </details>
                        <button
                          type="button"
                          className="ck-bd-icon-button"
                          disabled={waiting}
                          onClick={selectedSource.onRemove}
                          aria-label={trUI("Remover trecho selecionado")}
                        >
                          <X size={15} />
                        </button>
                      </div>
                    )}
                    {quote && (
                      <div className="ck-bd-replying">
                        <Reply size={15} />
                        <span>
                          <strong>
                            {quote.authorId === "user"
                              ? "Você"
                              : (bots.find((b) => b.id === quote.authorId)
                                  ?.name ?? "Participante anterior")}
                            {trUI.sample(
                              transfer && !invalid && " → " + transfer.name,
                            )}
                          </strong>
                          {botMessagePreview(
                            quote.authorId === "user" &&
                              !builtInMessages.has(quote)
                              ? quote.text
                              : trUI.sample(quote.text),
                          )}
                        </span>
                        <button
                          disabled={waiting}
                          type="button"
                          className="ck-bd-icon-button"
                          aria-label={trUI("Remover citação")}
                          onClick={() => selectQuote()}
                        >
                          <X size={15} />
                        </button>
                      </div>
                    )}
                    {files.length > 0 && (
                      <ContextAttachments
                        items={files}
                        onChange={
                          waiting
                            ? undefined
                            : (items) => write(joinDraft(body, items))
                        }
                      />
                    )}
                    {(invalid || (transfer && !shared)) && (
                      <small className="ck-bd-assign-hint" role="status">
                        {trUI.label(
                          invalid
                            ? recipient
                              ? "Bot ausente. Escolha outro destinatário."
                              : "Escolha um bot pelo nome completo."
                            : "Só a citação e seu pedido serão enviados.",
                        )}
                      </small>
                    )}
                    <AgentComposer
                      sendLabel={
                        transfer ? "Delegar a " + transfer.name : undefined
                      }
                      density={richComposer ? "comfortable" : "compact"}
                      value={body}
                      disabled={waiting}
                      onChange={(value) =>
                        write(accepted ? "" : joinDraft(value, files))
                      }
                      onSend={send}
                      placeholder={trUI.label(
                        canAssign
                          ? "Responder ou delegar com @"
                          : channel
                            ? "Mensagem em #" + trUI.sample(channel.name)
                            : "Mensagem para " + agent.name,
                      )}
                      actions={
                        shared && !onSend && !richComposer ? (
                          <small>{trUI("Simulação local")}</small>
                        ) : undefined
                      }
                      leading={
                        <>
                          {richComposer && (
                            <BotWritingTools
                              key={id}
                              agent={agent}
                              disabled={waiting}
                              instructions={instructions}
                              hasFile={!!files.length}
                              attach={(file) => write(joinDraft(body, [file]))}
                              write={(value) => write(joinDraft(value, files))}
                            />
                          )}
                          {shared || canAssign ? (
                            <ChoicePicker
                              fallback={
                                canAssign
                                  ? recipientOptions.map((item) => ({
                                      ...item,
                                      disabled:
                                        item.id !== sourceId &&
                                        byId.get(item.id)?.status === "away",
                                      reason:
                                        byId.get(item.id)?.status === "away"
                                          ? "Ausente"
                                          : undefined,
                                    }))
                                  : recipientOptions
                              }
                              placeholder={trUI.label(
                                largeChannel
                                  ? "Nome, função ou habilidade"
                                  : undefined,
                              )}
                              glyph={AtSign}
                              title={trUI("Mencionar bot")}
                              disabled={waiting}
                              side="top"
                              open={showMembers}
                              onOpenChange={show}
                              value={recipient?.id ?? agent.id}
                              onSelect={address}
                              onReturnFocus={() =>
                                writer.current
                                  ?.querySelector("textarea")
                                  ?.focus({ preventScroll: true })
                              }
                              renderTrigger={() => (
                                <>
                                  <span className="ck-bd-target">
                                    {portrait(recipient ?? agent, 20)}
                                  </span>
                                  {!transfer && (
                                    <span>
                                      {trUI.sample(
                                        recipient?.name ?? agent.name,
                                      )}
                                    </span>
                                  )}
                                  <ChevronDown size={13} />
                                </>
                              )}
                            />
                          ) : !onSend && !richComposer ? (
                            <small>{trUI("Simulação local")}</small>
                          ) : undefined}
                        </>
                      }
                    />
                  </div>
                ) : (
                  <p className="ck-bd-note">
                    {trUI.label(
                      agent
                        ? "Somente leitura"
                        : "Este canal não tem bots disponíveis.",
                    )}
                  </p>
                )}
              </>
            )}
          </div>
        </div>
      </BotBoundary>
    </section>
  );
}
export function BotConversation(props: BotConversationProps = {}) {
  return <Room key={props.demo ? "example" : "host"} {...props} />;
}
export function BotChannels(props: BotChannelsProps = {}) {
  return <Room key={props.demo ? "example" : "host"} {...props} shared />;
}
