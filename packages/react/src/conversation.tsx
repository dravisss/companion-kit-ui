"use client";
import { useKitCopy } from "./locale";
import { MessageRevision } from "./revisions";
import { LiveVoicePanel } from "./realtime";
import {
  useEffect,
  useLayoutEffect,
  useState,
  useRef,
  type ReactNode,
} from "react";
import {
  PencilLine,
  Undo2,
  LoaderCircle,
  Mic,
  Copy,
  Check,
  GripVertical,
  Braces,
  CornerDownRight,
  Clock3,
  CircleAlert,
  CircleCheck,
  Activity,
  FileSpreadsheet,
  ChevronRight,
  FileText,
  GitBranch,
  Plus,
  Search,
  X,
  ChevronUp,
  ChevronDown,
  MessageSquare,
} from "lucide-react";
import type {
  ConversationSummary,
  Message,
  ToolCall,
} from "@companion-kit/core";
import {
  ProceduralMascot,
  useMascotName,
  type CharacterId,
} from "./characters";
import "./conversation.css";

import {
  ChoicePicker,
  type Choice,
  AgentMention,
  ModelSelector,
  ToolPicker,
  SkillPicker,
  demoAgents,
  demoModels,
  demoTools,
  demoSkills,
} from "./pickers";
const files: Choice[] = [
  { id: "f1", label: "Entrevistas.md" },
  { id: "f2", label: "Levantamento.csv" },
];
export interface AttachmentProps {
  demo?: boolean;
  items?: Choice[];
  onChange?: (items: Choice[]) => void;
  onPreview?: (item: Choice) => void;
}
export function ContextAttachments(props: AttachmentProps = {}) {
  return (
    <ContextAttachmentsContent
      key={props.demo && !props.items ? "demo" : "host"}
      {...props}
    />
  );
}
function ContextAttachmentsContent({
  demo = false,
  items,
  onChange,
  onPreview,
}: AttachmentProps = {}) {
  const trUI = useKitCopy();
  const [own, set] = useState(files),
    list = items ?? (demo ? own : []);
  const [preview, inspect] = useState("");
  const [removed, remember] = useState<{
    item: Choice;
    index: number;
    after: string;
  }>();
  const selected = list.find((x) => x.id === preview);
  const group = useRef<HTMLDivElement>(null);
  const focusIndex = useRef<number | null>(null);
  const key = JSON.stringify(list.map((x) => x.id));
  function change(next: Choice[], index: number) {
    focusIndex.current = index;
    set(next);
    onChange?.(next);
  }
  useLayoutEffect(() => {
    const index = focusIndex.current;
    if (index === null || !group.current) return;
    focusIndex.current = null;
    const doc = group.current.ownerDocument;
    if (
      doc.activeElement !== doc.body &&
      !group.current.contains(doc.activeElement)
    )
      return;
    const buttons =
      group.current.querySelectorAll<HTMLButtonElement>("[data-chip]");
    (
      buttons[index] ??
      buttons[buttons.length - 1] ??
      group.current.querySelector("button")
    )?.focus();
  }, [key]);
  const restore =
    (items || demo) && removed?.after === key ? removed : undefined;
  return (
    <div
      ref={group}
      className="ck-talk ck-inline ck-attachments"
      data-compact={list.length > 3 || undefined}
    >
      {list.map((o, index) => (
        <div className="ck-file-ref" key={o.id}>
          <button
            type="button"
            disabled={o.disabled}
            title={[o.label, o.description]
              .filter(Boolean)
              .map(trUI.sample)
              .join(" · ")}
            aria-label={trUI.label("Visualizar " + o.label)}
            aria-expanded={onPreview ? undefined : selected === o}
            onClick={() =>
              onPreview ? onPreview(o) : inspect(selected === o ? "" : o.id)
            }
          >
            {o.icon ??
              (o.label.endsWith(".csv") ? (
                <FileSpreadsheet size={16} />
              ) : (
                <FileText size={16} />
              ))}
            <span>{trUI.sample(o.label)}</span>
          </button>
          {(!items || onChange) && (
            <button
              type="button"
              title={trUI("Remover anexo")}
              aria-label={trUI.label("Remover " + o.label)}
              data-chip={"attachment:" + o.id}
              onClick={() => {
                const next = list.filter((v) => v.id !== o.id);
                inspect("");
                remember({
                  item: o,
                  index,
                  after: JSON.stringify(next.map((x) => x.id)),
                });
                change(next, index);
              }}
            >
              <X size={14} />
            </button>
          )}
        </div>
      ))}
      {selected && !onPreview && (
        <div className="ck-file-summary" role="status">
          <strong>{trUI.sample(selected.label)}</strong> ·{" "}
          {trUI.sample(
            selected.description ??
              (demo && files.includes(selected)
                ? selected.id === "f1"
                  ? "As duas equipes relataram atrasos na revisão."
                  : "Tempo médio de revisão · 4 dias"
                : "Prévia indisponível"),
          )}
        </div>
      )}
      {restore && (
        <button
          type="button"
          aria-label={trUI.label("Desfazer remoção de " + restore.item.label)}
          onClick={() => {
            const next = list.slice();
            next.splice(restore.index, 0, restore.item);
            remember(undefined);
            change(next, restore.index);
          }}
        >
          <Undo2 size={14} />
          {trUI("Desfazer")}
        </button>
      )}
      {!list.length && !restore && <small>{trUI("Sem anexos")}</small>}
      {demo && !list.length && !items && (
        <button
          type="button"
          onClick={() => {
            remember(undefined);
            change(files, 0);
          }}
        >
          {trUI("Restaurar anexos")}
        </button>
      )}
    </div>
  );
}
export const demoAttachments = files;
export type ComposerSelection = {
  agentId?: string;
  modelId?: string;
  skillId?: string;
  toolIds?: string[];
};
export type ComposerInput = ComposerSelection & {
  text: string;
  contextRefs?: string[];
};
export interface AgentComposerProps {
  /** Enables local fixtures and simulated submission in catalog previews. */
  demo?: boolean;
  /** Accessible names for contextual actions such as a request for review. */
  inputLabel?: string;
  sendLabel?: string;
  /** The host controls recording and returns text for review. Abort releases the microphone. */
  onDictate?: (signal: AbortSignal) => Promise<string>;
  onLiveMode?: () => void;
  voiceDemo?: boolean;
  value?: string;
  onChange?: (v: string) => void;
  onSend?: (v: ComposerInput) => Promise<boolean | void> | boolean | void;
  disabled?: boolean;
  placeholder?: string;
  agents?: Choice[];
  models?: Choice[];
  resolvedModel?: string;
  tools?: Choice[];
  skills?: Choice[];
  attachmentOptions?: Choice[];
  onPreviewAttachment?: (item: Choice) => void;
  attachments?: Choice[];
  onAttachmentsChange?: (v: Choice[]) => void;
  selection?: ComposerSelection;
  onSelectionChange?: (v: ComposerSelection) => void;
  actions?: ReactNode;
  leading?: ReactNode;
  className?: string;
  density?: "compact" | "comfortable";
  autoFocus?: boolean;
}
export function AgentComposer(props: AgentComposerProps = {}) {
  return <AgentComposerContent key={props.demo ? "demo" : "host"} {...props} />;
}
function AgentComposerContent({
  demo = false,
  inputLabel = "Instrução",
  sendLabel = "Enviar",
  onDictate,
  onLiveMode,
  voiceDemo,
  value,
  onChange,
  onSend,
  disabled,
  placeholder = "O que vamos fazer?",
  agents,
  models,
  resolvedModel,
  tools,
  skills,
  attachmentOptions,
  onPreviewAttachment,
  attachments,
  onAttachmentsChange,
  selection,
  onSelectionChange,
  actions,
  leading,
  className = "",
  density = "comfortable",
  autoFocus,
}: AgentComposerProps = {}) {
  const trUI = useKitCopy();
  const [draft, set] = useState(""),
    [busy, wait] = useState(false),
    [notice, say] = useState(""),
    [local, update] = useState<ComposerSelection>({}),
    [panel, open] = useState(""),
    [own, add] = useState<Choice[]>([]);
  const lock = useRef(false),
    input = useRef<HTMLTextAreaElement>(null),
    position = useRef(value?.length ?? 0),
    selectionEnd = useRef(position.current),
    text = value ?? draft;
  const [live, showVoice] = useState(false);
  const context = useRef<HTMLDivElement>(null);
  const previous = useRef<Set<string> | null>(null);
  // Reveal the new chip within its own scroll region, leaving the chat and page still.
  useLayoutEffect(() => {
    const panel = context.current;
    if (!panel) {
      previous.current = null;
      return;
    }
    const chips = Array.from(
      panel.querySelectorAll<HTMLButtonElement>("[data-chip]"),
    );
    const added =
      previous.current &&
      chips.find((node) => !previous.current!.has(node.dataset.chip!));
    previous.current = new Set(chips.map((node) => node.dataset.chip!));
    if (!added || panel.scrollHeight <= panel.clientHeight) return;
    const box = panel.getBoundingClientRect(),
      row = added.getBoundingClientRect();
    if (row.bottom > box.bottom) panel.scrollTop += row.bottom - box.bottom + 2;
    else if (row.top < box.top) panel.scrollTop += row.top - box.top - 2;
  }, [attachments, own, local, selection, live]);
  const canSend = demo || !!onSend;
  const simulate = voiceDemo ?? demo;

  const [dictating, record] = useState(false);
  const capture = useRef<AbortController | null>(null);
  useEffect(() => () => capture.current?.abort(), []);
  function cancelDictation() {
    capture.current?.abort();
    capture.current = null;
    record(false);
    focus();
  }
  function insertTranscript(transcript: string) {
    const words = transcript.trim();
    if (words) {
      const left = text.slice(0, position.current);
      const right = text.slice(
        Math.max(position.current, selectionEnd.current),
      );
      const gap = (a: string, b: string) =>
        a && b && !/[\s(“‘[]$/u.test(a) && !/^[\s.,;:!?%)”’\]]/u.test(b)
          ? " "
          : "";
      const prefix = left + gap(left, words) + words;
      position.current = selectionEnd.current = prefix.length;
      change(prefix + gap(words, right) + right);
    }
    record(false);
    capture.current = null;
    requestAnimationFrame(focus);
  }
  async function dictate() {
    if (capture.current) return;
    // Blur can precede React's selection event when the mic is pressed.
    if (input.current) {
      position.current = input.current.selectionStart;
      selectionEnd.current = input.current.selectionEnd;
    }
    say("");
    record(true);
    if (!onDictate) return;
    const controller = new AbortController();
    capture.current = controller;
    try {
      const words = await onDictate(controller.signal);
      if (!controller.signal.aborted) insertTranscript(words);
    } catch {
      if (!controller.signal.aborted) {
        say("O ditado foi interrompido. Seu texto foi preservado.");
        cancelDictation();
      }
    }
  }
  const offerLive = !text.trim() && !!(onLiveMode || simulate);
  const choices = agents ?? (demo ? demoAgents : []),
    available = models ?? (demo ? demoModels : []),
    toolsList = tools ?? (demo ? demoTools : []),
    skillsList = skills ?? (demo ? demoSkills : []);
  const options = selection ?? local;
  const active = (list: Choice[], key?: string) =>
    list.find((x) => !x.disabled && x.id === key);
  const agent = active(choices, options.agentId),
    skill = active(skillsList, options.skillId),
    model = active(available, options.modelId ?? available[0]?.id);
  const enabled = toolsList.filter(
    (o) => !o.disabled && options.toolIds?.includes(o.id),
  );
  const filesInUse = attachments ?? own,
    offered = attachmentOptions ?? (demo ? files : []);
  const contextCount =
    filesInUse.length + Number(!!agent) + Number(!!skill) + enabled.length;
  const [showContext, reveal] = useState(false);
  const [canUndoFile, undoFile] = useState(false);
  const summary = [
    filesInUse.length &&
      filesInUse.length + (filesInUse.length === 1 ? " anexo" : " anexos"),
    agent?.label,
    skill?.label,
    enabled.length &&
      enabled.length + (enabled.length === 1 ? " ferramenta" : " ferramentas"),
  ]
    .filter(Boolean)
    .join(" · ");
  const revoked = !!(
    (options.agentId && !agent) ||
    (options.skillId && !skill) ||
    (options.modelId && !model) ||
    enabled.length !== (options.toolIds?.length ?? 0)
  );
  function choose(patch: ComposerSelection) {
    const result = { ...options, ...patch };
    if (panel === "tools" && patch.toolIds?.length) reveal(true);
    update(result);
    onSelectionChange?.(result);
  }
  function change(v: string) {
    set(v);
    onChange?.(v);
  }
  function focus() {
    const el = input.current;
    if (!el) return;
    el.focus({ preventScroll: true });
    el.setSelectionRange(position.current, selectionEnd.current);
  }
  function bind(id: string) {
    return {
      open: panel === id,
      onOpenChange: (v: boolean) => open(v ? id : ""),
      side: "top" as const,
      onReturnFocus: focus,
    };
  }
  async function send() {
    if (
      !canSend ||
      dictating ||
      lock.current ||
      revoked ||
      disabled ||
      !text.trim()
    )
      return;
    lock.current = true;
    wait(true);
    say("");
    try {
      const refs = filesInUse.filter((o) => !o.disabled).map((o) => o.id);
      const ok = await onSend?.({
        text: text.trim(),
        ...(agent ? { agentId: agent.id } : {}),
        ...(skill ? { skillId: skill.id } : {}),
        ...(model ? { modelId: model.id } : {}),
        ...(enabled.length ? { toolIds: enabled.map((o) => o.id) } : {}),
        ...(refs.length ? { contextRefs: refs } : {}),
      });
      if (ok === false) {
        say("Envio recusado. Rascunho preservado.");
        return;
      }
      if (demo && !onSend)
        say(
          [
            agent?.label,
            model?.label,
            skill?.label,
            ...enabled.map((x) => x.label),
            text,
          ]
            .filter(Boolean)
            .join(" · "),
        );
      change("");
      choose({ agentId: undefined, skillId: undefined });
      open("");
      add([]);
      undoFile(false);
      reveal(false);
      onAttachmentsChange?.([]);
      position.current = selectionEnd.current = 0;
    } catch {
      say("Falha no envio. Tente novamente.");
    } finally {
      wait(false);
      lock.current = false;
      const el = input.current;
      const owner = el?.ownerDocument;
      if (
        el &&
        owner &&
        (owner.activeElement === owner.body ||
          owner.activeElement === el ||
          owner.activeElement === el.form?.querySelector(".ck-send"))
      )
        focus();
    }
  }
  if (live && simulate)
    return (
      <LiveVoicePanel
        demo
        onText={() => {
          showVoice(false);
          requestAnimationFrame(focus);
        }}
      />
    );
  return (
    <form
      className={"ck-talk ck-composer " + className}
      data-density={density}
      data-simple={
        !!offered.length &&
        !choices.length &&
        !skillsList.length &&
        !toolsList.length &&
        !available.length &&
        !leading &&
        !actions &&
        !dictating
      }
      onSubmit={(e) => {
        e.preventDefault();
        void send();
      }}
    >
      {contextCount > 2 && (
        <button
          className="ck-context-summary"
          type="button"
          aria-expanded={showContext}
          title={trUI.label(summary)}
          onClick={() => reveal(!showContext)}
        >
          {showContext ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
          <span>{trUI.sample(summary)}</span>
        </button>
      )}
      <div
        className="ck-composer-context"
        hidden={contextCount > 2 && !showContext}
        ref={context}
      >
        {(filesInUse.length > 0 || canUndoFile) && (
          <ContextAttachments
            demo={demo}
            items={filesInUse}
            onPreview={onPreviewAttachment}
            onChange={
              attachments && !onAttachmentsChange
                ? undefined
                : (items) => {
                    undoFile(!items.length);
                    add(items);
                    onAttachmentsChange?.(items);
                  }
            }
          />
        )}
        {(agent || skill || enabled.length > 0) && (
          <div className="ck-composer-chips">
            {[agent, skill, ...enabled].map(
              (o, index) =>
                o && (
                  <button
                    type="button"
                    key={
                      (index === 0
                        ? "agent:"
                        : index === 1
                          ? "skill:"
                          : "tool:") + o.id
                    }
                    data-chip={
                      (index === 0
                        ? "agent:"
                        : index === 1
                          ? "skill:"
                          : "tool:") + o.id
                    }
                    onClick={() => {
                      choose(
                        index === 0
                          ? { agentId: undefined }
                          : index === 1
                            ? { skillId: undefined }
                            : {
                                toolIds: enabled
                                  .filter((x) => x !== o)
                                  .map((x) => x.id),
                              },
                      );
                      focus();
                    }}
                    aria-label={trUI.label("Remover " + o.label)}
                  >
                    {trUI.sample(o.icon)}
                    <span title={trUI.label(o.label)}>
                      {trUI.sample(o.label)}
                    </span>
                    <X size={13} />
                  </button>
                ),
            )}
          </div>
        )}
      </div>
      <textarea
        aria-label={trUI.label(inputLabel)}
        ref={input}
        placeholder={trUI.label(placeholder)}
        value={text}
        readOnly={busy || dictating}
        disabled={disabled}
        autoFocus={autoFocus}
        rows={density === "compact" ? 1 : 2}
        onSelect={(e) => {
          position.current = e.currentTarget.selectionStart;
          selectionEnd.current = e.currentTarget.selectionEnd;
        }}
        onChange={(e) => {
          position.current = e.target.selectionStart;
          selectionEnd.current = e.target.selectionEnd;
          change(e.target.value);
        }}
        onKeyDown={(e) => {
          if (e.nativeEvent.isComposing) return;
          if (e.key === "Enter" && !e.shiftKey) {
            e.preventDefault();
            void send();
            return;
          }
          const cursor = e.currentTarget.selectionStart;
          if (
            (cursor === 0 || /\s/.test(text[cursor - 1])) &&
            ((e.key === "@" && choices.length) ||
              (e.key === "/" && skillsList.length))
          ) {
            e.preventDefault();
            position.current = cursor;
            open(e.key === "@" ? "agent" : "skill");
          }
        }}
      />
      {dictating ? (
        <div
          className="ck-dictation"
          onKeyDown={(e) => {
            if (e.key === "Escape") {
              e.stopPropagation();
              cancelDictation();
            }
          }}
        >
          <Mic size={16} />
          <span role="status">
            {trUI.label(onDictate ? "Ouvindo…" : "Ditado simulado")}
          </span>
          <button
            autoFocus
            type="button"
            title={trUI("Cancelar ditado")}
            aria-label={trUI("Cancelar ditado")}
            onClick={cancelDictation}
          >
            <X size={16} />
          </button>
          {!onDictate && (
            <button
              type="button"
              title={trUI("Inserir transcrição")}
              aria-label={trUI("Inserir transcrição")}
              onClick={() => insertTranscript("Quais são os próximos passos?")}
            >
              <Check size={17} />
            </button>
          )}
        </div>
      ) : (
        <div className="ck-composer-tools">
          {trUI.sample(leading)}
          {!!offered.length && (
            <ChoicePicker
              fallback={offered}
              title={trUI("Anexar")}
              glyph={Plus}
              variant="icon"
              {...bind("file")}
              options={offered.filter(
                (o) => !filesInUse.some((x) => x.id === o.id),
              )}
              value=""
              onSelect={(id) => {
                const next = offered.find((o) => o.id === id);
                if (next) {
                  const list = [...filesInUse, next];
                  add(list);
                  onAttachmentsChange?.(list);
                }
              }}
            />
          )}
          {!!choices.length && (
            <AgentMention
              {...bind("agent")}
              options={choices}
              variant="icon"
              value={agent?.id ?? ""}
              onSelect={(id) => choose({ agentId: id })}
            />
          )}
          {!!skillsList.length && (
            <SkillPicker
              {...bind("skill")}
              options={skillsList}
              variant="icon"
              value={skill?.id ?? ""}
              onSelect={(id) => choose({ skillId: id })}
            />
          )}
          {!!toolsList.length && (
            <ToolPicker
              {...bind("tools")}
              options={toolsList}
              variant="icon"
              multiple
              values={enabled.map((x) => x.id)}
              onValuesChange={(ids) => choose({ toolIds: ids })}
            />
          )}
          {!!available.length && (
            <ModelSelector
              demo={demo}
              {...bind("model")}
              align="start"
              variant="compact"
              options={available}
              {...(resolvedModel ? { resolvedModel } : {})}
              value={model?.id ?? ""}
              onSelect={(id) => choose({ modelId: id })}
            />
          )}
          <span className="ck-composer-space" />
          {actions}
          {(onDictate || simulate) && (
            <button
              type="button"
              className="ck-dictate"
              title={trUI.label(
                onDictate
                  ? "Ditar mensagem"
                  : "Ditar mensagem · simulação local",
              )}
              aria-label={trUI("Ditar mensagem")}
              disabled={busy || disabled}
              onClick={dictate}
            >
              <Mic size={17} />
            </button>
          )}
          <button
            type={offerLive ? "button" : "submit"}
            className="ck-send"
            data-action={offerLive ? "live" : "send"}
            title={trUI.label(offerLive ? "Modo ao vivo" : sendLabel)}
            aria-label={trUI.label(
              offerLive ? "Abrir modo ao vivo" : sendLabel,
            )}
            aria-busy={busy}
            disabled={
              busy ||
              disabled ||
              (!offerLive && (!canSend || !text.trim() || revoked))
            }
            onClick={
              offerLive
                ? (event) => {
                    event.preventDefault();
                    if (onLiveMode) onLiveMode();
                    else showVoice(true);
                  }
                : undefined
            }
          >
            {busy ? (
              <LoaderCircle size={17} />
            ) : (
              /* The centre stroke stays still as the two inner bars fold into an arrow. */
              <svg
                className="ck-action-glyph"
                aria-hidden="true"
                width="18"
                height="18"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2.25"
                strokeLinecap="round"
              >
                <path className="ck-action-edges" d="M3 10v4 M21 10v4" />
                <path className="ck-action-left" d="M7.5 6v8" />
                <path d="M12 4v16" />
                <path className="ck-action-right" d="M16.5 10v8" />
              </svg>
            )}
          </button>
        </div>
      )}
      {revoked && (
        <small role="alert">
          {trUI("Uma seleção perdeu acesso.")}{" "}
          <button
            type="button"
            onClick={() =>
              choose({
                agentId: agent?.id,
                modelId: model?.id,
                skillId: skill?.id,
                toolIds: enabled.map((o) => o.id),
              })
            }
          >
            {trUI("Remover indisponíveis")}
          </button>
        </small>
      )}
      {notice && <small role="status">{trUI.sample(notice)}</small>}
    </form>
  );
}
interface PromptQueueProps {
  demo?: boolean;
  items?: Choice[];
  supported?: boolean;
  onReorder?: (items: Choice[]) => void;
  onEdit?: (id: string, label: string) => void;
  onCancel?: (id: string) => void;
}
export function PromptQueue(props: PromptQueueProps = {}) {
  return (
    <PromptQueueContent
      key={props.demo && !props.items ? "demo" : "host"}
      {...props}
    />
  );
}
function PromptQueueContent({
  demo = false,
  items,
  supported = true,
  onReorder,
  onEdit,
  onCancel,
}: PromptQueueProps = {}) {
  const trUI = useKitCopy();
  const [own, set] = useState([
      { id: "a", label: "Comparar os relatos" },
      { id: "b", label: "Preparar relatório" },
      { id: "c", label: "Listar próximos passos" },
    ]),
    list = items ?? (demo ? own : []);
  const [edit, editing] = useState<{ id: string; text: string }>();
  const container = useRef<HTMLElement>(null);
  const restoreIndex = useRef<number | undefined>(undefined);
  useLayoutEffect(() => {
    if (restoreIndex.current === undefined) return;
    const rows =
      container.current?.querySelectorAll<HTMLElement>("[data-queue-row]");
    (
      rows?.[restoreIndex.current] ??
      rows?.[rows.length - 1] ??
      container.current
    )?.focus();
    restoreIndex.current = undefined;
  }, [list.length, edit?.id]);
  function save(index: number) {
    if (!edit?.text.trim() || edit.id !== list[index]?.id) return;
    const label = edit.text.trim();
    set(list.map((v) => (v.id === edit.id ? { ...v, label } : v)));
    onEdit?.(edit.id, label);
    announce("Instrução atualizada");
    restoreIndex.current = index;
    editing(undefined);
  }
  const canMove = supported && (!items || !!onReorder);
  const [grab, hold] = useState(""),
    [announcement, announce] = useState("");
  function move(i: number, j: number) {
    if (!canMove || i === j || !list[i] || !list[j]) return;
    const next = list.slice();
    next.splice(j, 0, ...next.splice(i, 1));
    announce(list[i].label + " · posição " + (j + 1));
    set(next);
    onReorder?.(next);
  }
  return (
    <section className="ck-talk ck-queue" ref={container} tabIndex={-1}>
      <header>
        <strong>{trUI("Próximas instruções")}</strong>
        <small>
          {list.length} {trUI("na fila")}
        </small>
      </header>
      <small role="status" className="ck-announce">
        {trUI.sample(announcement)}
      </small>
      {!list.length && supported && <small>{trUI("A fila está vazia.")}</small>}
      {!supported && <small>{trUI("Fila indisponível nesta sessão")}</small>}
      {list.map((x, i) => (
        <div
          className="ck-inline"
          key={x.id}
          draggable={canMove && !edit}
          data-queue-row=""
          tabIndex={-1}
          data-grabbed={grab === x.id}
          onDragStart={(e) => {
            hold(x.id);
            e.dataTransfer.setData("text/plain", x.id);
          }}
          onDragEnd={() => hold("")}
          onDragOver={(e) => {
            if (grab) e.preventDefault();
          }}
          onDrop={(e) => {
            e.preventDefault();
            if (grab)
              move(
                list.findIndex((v) => v.id === grab),
                i,
              );
            hold("");
          }}
        >
          {canMove && <GripVertical size={15} aria-hidden />}
          <small>{trUI.sample(String(i + 1).padStart(2, "0"))}</small>
          {edit?.id === x.id && supported ? (
            <>
              <input
                autoFocus
                aria-label={trUI("Editar instrução")}
                value={edit.text}
                onChange={(e) => editing({ ...edit, text: e.target.value })}
                onKeyDown={(e) => {
                  if (e.nativeEvent.isComposing) return;
                  if (e.key === "Escape") {
                    e.stopPropagation();
                    restoreIndex.current = i;
                    editing(undefined);
                  }
                  if (e.key === "Enter") {
                    e.preventDefault();
                    save(i);
                  }
                }}
              />
              <button
                type="button"
                disabled={!edit.text.trim()}
                aria-label={trUI("Salvar instrução")}
                onClick={() => save(i)}
              >
                <Check size={15} />
              </button>
              <button
                type="button"
                aria-label={trUI("Cancelar edição")}
                onClick={() => {
                  restoreIndex.current = i;
                  editing(undefined);
                }}
              >
                <X size={15} />
              </button>
            </>
          ) : (
            <>
              <span>{trUI.sample(x.label)}</span>
              {supported && (!items || onEdit) && (
                <button
                  type="button"
                  aria-label={trUI.label("Editar " + x.label)}
                  title={trUI("Editar")}
                  disabled={!!edit}
                  onClick={() => editing({ id: x.id, text: x.label })}
                >
                  <PencilLine size={15} />
                </button>
              )}
              {[-1, 1].map((d) => (
                <button
                  key={d}
                  type="button"
                  disabled={
                    !!edit ||
                    !supported ||
                    !list[i + d] ||
                    (!!items && !onReorder)
                  }
                  aria-label={trUI.label(
                    (d < 0 ? "Adiantar " : "Adiar ") + x.label,
                  )}
                  onClick={() => move(i, i + d)}
                >
                  {d < 0 ? <ChevronUp size={15} /> : <ChevronDown size={15} />}
                </button>
              ))}
              {supported && (!items || onCancel) && (
                <button
                  type="button"
                  aria-label={trUI.label("Retirar " + x.label)}
                  title={trUI("Retirar da fila")}
                  disabled={!!edit}
                  onClick={() => {
                    restoreIndex.current = i;
                    set(list.filter((v) => v.id !== x.id));
                    onCancel?.(x.id);
                    announce(x.label + " · retirada da fila");
                  }}
                >
                  <X size={15} />
                </button>
              )}
            </>
          )}
        </div>
      ))}
    </section>
  );
}
const samples: Message[] = [
  {
    id: "a",
    role: "user",
    text: "O que as equipes têm em comum?",
    complete: true,
  },
  {
    id: "b",
    role: "assistant",
    text: "As duas equipes relatam atrasos na revisão. Quer comparar os registros?",
    complete: true,
  },
];
export function MessageThread({
  demo = false,
  messages,
  character = demo && messages === undefined ? "bot" : undefined,
  renderMessage,
  resolveLabel,
  renderActions,
  renderContent,
  onResend,
  canResend,
  isResending,
  revisionDrafts,
  onRevisionDraftChange,
}: {
  demo?: boolean;
  messages?: Message[];
  onResend?: (
    text: string,
    source: Message,
  ) => void | boolean | Promise<void | boolean>;
  canResend?: (message: Message) => boolean;
  isResending?: (id: string) => boolean;
  revisionDrafts?: ReadonlyMap<string, string>;
  onRevisionDraftChange?: (id: string, text: string | undefined) => void;
  character?: CharacterId;
  resolveLabel?: (
    kind: "agent" | "model" | "skill" | "tool" | "attachment",
    id: string,
  ) => string | undefined;
  renderMessage?: (m: Message) => ReactNode;
  renderActions?: (m: Message) => ReactNode;
  renderContent?: (m: Message) => ReactNode;
} = {}) {
  const trUI = useKitCopy();
  const mascotName = useMascotName(character);
  const [copied, note] = useState("");
  const copyTimer = useRef<ReturnType<typeof setTimeout> | undefined>(
    undefined,
  );
  useEffect(() => () => clearTimeout(copyTimer.current), []);
  const [local, set] = useState(samples);
  const sample = demo && messages === undefined;
  const describe = (
    type: Parameters<NonNullable<typeof resolveLabel>>[0],
    id?: string,
  ) => {
    if (!id) return;
    if (resolveLabel)
      return resolveLabel(type, id) || "Referência indisponível";
    if (!sample) return "Referência indisponível";
    return (
      {
        agent: demoAgents,
        model: demoModels,
        skill: demoSkills,
        tool: demoTools,
        attachment: files,
      }[type].find((x) => x.id === id)?.label ?? "Referência indisponível"
    );
  };
  return (
    <div className="ck-talk ck-thread" role="log" aria-label={trUI("Conversa")}>
      {(messages ?? (sample ? local : [])).map((m) => (
        <div key={m.id} data-role={m.role}>
          {renderMessage ? (
            renderMessage(m)
          ) : (
            <>
              <div className="ck-message-head">
                {m.role === "assistant" && (
                  <ProceduralMascot
                    decorative
                    state={m.complete ? "idle" : "thinking"}
                    character={character}
                    size={26}
                  />
                )}
                <strong>
                  {trUI.sample(
                    {
                      user: "Você",
                      assistant: mascotName ?? trUI("Assistente"),
                      system: "Sistema",
                      tool: "Ferramenta",
                    }[m.role],
                  )}
                </strong>
                {renderActions
                  ? renderActions(m)
                  : m.role === "assistant" &&
                    m.complete &&
                    m.text && (
                      <button
                        type="button"
                        title={trUI.label(
                          copied === m.id ? "Copiado" : "Copiar resposta",
                        )}
                        data-copied={copied === m.id}
                        aria-label={trUI.label(
                          copied === m.id ? "Copiado" : "Copiar resposta",
                        )}
                        onClick={async (e) => {
                          const p = e.currentTarget
                            .closest("[data-role]")
                            ?.querySelector("p");
                          try {
                            await navigator.clipboard.writeText(m.text);
                            note(m.id);
                            clearTimeout(copyTimer.current);
                            copyTimer.current = setTimeout(
                              () => note(""),
                              1800,
                            );
                          } catch {
                            if (p) getSelection()?.selectAllChildren(p);
                          }
                        }}
                      >
                        {copied === m.id ? (
                          <Check size={14} />
                        ) : (
                          <Copy size={14} />
                        )}
                      </button>
                    )}
              </div>
              {m.role === "user" && (
                <small>
                  {[
                    describe("agent", m.agentId),
                    describe("model", m.modelId),
                    describe("skill", m.skillId),
                    ...(m.toolIds ?? []).map((id) => describe("tool", id)),
                    ...(m.contextRefs ?? []).map((id) =>
                      describe("attachment", id),
                    ),
                  ]
                    .filter(Boolean)
                    .join(" · ")}
                </small>
              )}
              {m.role === "user" && m.complete && (onResend || sample) ? (
                <MessageRevision
                  presentation="inline"
                  versions={[m]}
                  disabled={canResend ? !canResend(m) : false}
                  pending={isResending?.(m.id)}
                  {...(revisionDrafts
                    ? { draft: revisionDrafts.get(m.id) }
                    : {})}
                  onDraftChange={(text) => onRevisionDraftChange?.(m.id, text)}
                  onResend={(text) => {
                    if (onResend) return onResend(text, m);
                    set((old) => [
                      ...old,
                      { ...m, id: crypto.randomUUID(), text },
                    ]);
                  }}
                >
                  {trUI.sample(renderContent?.(m))}
                </MessageRevision>
              ) : renderContent ? (
                renderContent(m)
              ) : (
                <p>
                  {m.role === "user" && !samples.includes(m)
                    ? m.text
                    : trUI.sample(m.text || (!m.complete ? "Escrevendo…" : ""))}
                  {!m.complete && <i className="ck-writing" aria-hidden />}
                </p>
              )}
            </>
          )}
        </div>
      ))}
      {sample && (
        <AgentComposer
          demo
          onSend={({ text }) =>
            set((v) => [
              ...v,
              { id: crypto.randomUUID(), role: "user", complete: true, text },
            ])
          }
        />
      )}
    </div>
  );
}
// The host must still sanitize payloads. Avoid invoking getters or toJSON when inspecting a call.
function inspectCall(value: unknown): string {
  const seen = new WeakSet<object>();
  let remaining = 160;
  function visit(v: unknown, depth: number): unknown {
    if (typeof v === "string")
      return v.length > 1024 ? v.slice(0, 1024) + "…" : v;
    if (typeof v === "bigint") return String(v);
    if (typeof v === "function" || typeof v === "symbol")
      return "[indisponível]";
    if (!v || typeof v !== "object") return v;
    if (seen.has(v)) return "[circular]";
    if (depth > 5) return "…";
    seen.add(v);
    const result: Record<string, unknown> = Object.create(null);
    const array = Array.isArray(v);
    for (const key in v) {
      if (!Object.hasOwn(v, key)) continue;
      if (--remaining < 0) {
        result["…"] = "Visualização limitada";
        break;
      }
      const field = Object.getOwnPropertyDescriptor(v, key);
      result[key] =
        /secret|password|senha|token|authorization|cookie|api[_-]?key|private[_-]?key|credential/i.test(
          key,
        )
          ? "[oculto]"
          : field && "value" in field
            ? visit(field.value, depth + 1)
            : "[indisponível]";
    }
    seen.delete(v);
    return array ? Object.values(result) : result;
  }
  try {
    const text = JSON.stringify(visit(value, 0), null, 2) ?? "Sem dados";
    return text.length > 8192
      ? text.slice(0, 8192) + "\n… Visualização limitada"
      : text;
  } catch {
    return "Não foi possível exibir estes dados.";
  }
}

export function ToolCallCard({
  demo = false,
  call: provided,
  title,
  summary,
  failure,
}: {
  demo?: boolean;
  call?: ToolCall;
  title?: string;
  summary?: string;
  failure?: string;
} = {}) {
  const trUI = useKitCopy();
  if (!demo && !provided) return null;
  const call: ToolCall = provided ?? {
    id: "tool1",
    runId: "r1",
    name: "consultar_fontes",
    status: "completed",
    input: { query: "Revisões" },
    output: { total: 2 },
  };
  const label = {
    queued: "Na fila",
    running: "Consultando",
    waiting: "Aguardando",
    completed: "Concluída",
    failed: "Falhou",
    cancelled: "Cancelada",
    unknown: "Sem status",
  }[call.status];
  return (
    <details className="ck-talk ck-call" data-status={call.status}>
      <summary>
        <Braces size={19} />
        <span>
          {trUI.sample(title ?? (provided ? call.name : "Consulta de fontes"))}
          <small>
            {trUI.label(
              call.status === "failed"
                ? failure
                : (summary ?? (!provided ? "2 fontes encontradas" : null)),
            )}
          </small>
        </span>
        <small>{trUI.sample(label)}</small>
        <ChevronRight size={15} />
      </summary>
      <div>
        <small>
          {trUI.sample(call.name)} · {trUI.sample(call.runId)} /{" "}
          {trUI.sample(call.id)}
        </small>
        {(
          [
            ["Entrada", call.input],
            ["Resultado", call.output],
          ] as const
        ).map(([name, data]) =>
          data === undefined ? null : (
            <section key={name}>
              <strong>{trUI.sample(name)}</strong>
              <pre>{inspectCall(data)}</pre>
            </section>
          ),
        )}
        {call.input === undefined && call.output === undefined && (
          <small>{trUI("Sem dados disponíveis.")}</small>
        )}
      </div>
    </details>
  );
}
export type ConversationPath = {
  id: string;
  title: string;
  messages: Message[];
  draft?: string;
};
interface ConversationBranchProps {
  demo?: boolean;
  messages?: Message[];
  onBranch?: (history: Message[]) => void;
  branches?: readonly ConversationPath[];
  activeId?: string;
  onNavigate?: (id: string) => void;
  onDraftChange?: (id: string, text: string) => void;
  onContinue?: (
    id: string,
    text: string,
  ) => boolean | void | Promise<boolean | void>;
}
export function ConversationBranch(props: ConversationBranchProps = {}) {
  return (
    <ConversationBranchContent
      key={props.demo && !props.messages && !props.branches ? "demo" : "host"}
      {...props}
    />
  );
}
function ConversationBranchContent({
  demo: preview = false,
  messages: supplied,
  onBranch,
  branches,
  activeId,
  onNavigate,
  onDraftChange,
  onContinue,
}: ConversationBranchProps = {}) {
  const trUI = useKitCopy();
  const [paths, update] = useState<ConversationPath[]>([]);
  const [local, choose] = useState("origin");
  const [drafts, write] = useState(new Map<string, string>());
  const list = branches ?? paths;
  const path = list.find((b) => b.id === (activeId ?? local));
  const id = path?.id ?? "origin";
  const navigate = (key: string) => {
    choose(key);
    onNavigate?.(key);
  };
  const demo = preview && supplied === undefined && !branches && !onBranch;
  const messages = supplied ?? (demo ? samples : []);
  return (
    <div className="ck-talk ck-branch">
      {!!list.length && (
        <div
          className="ck-inline"
          role="group"
          aria-label={trUI("Caminhos da conversa")}
        >
          <button
            type="button"
            aria-pressed={!path}
            onClick={() => navigate("origin")}
          >
            {trUI("Origem")}
          </button>
          {list.map((b) => (
            <button
              type="button"
              key={b.id}
              aria-pressed={b === path}
              onClick={() => navigate(b.id)}
            >
              <CornerDownRight size={15} />
              {trUI.sample(b.title)}
            </button>
          ))}
        </div>
      )}
      <MessageThread
        key={id}
        messages={path?.messages ?? messages}
        renderActions={(m) =>
          !path && (!branches || onBranch) ? (
            <button
              type="button"
              title={trUI("Criar ramificação")}
              aria-label={trUI.label(
                "Ramificar após mensagem " + (messages.indexOf(m) + 1),
              )}
              onClick={() => {
                const history = messages.slice(0, messages.indexOf(m) + 1);
                onBranch?.(history);
                if (branches) return;
                const key = crypto.randomUUID();
                update([
                  ...paths,
                  {
                    id: key,
                    title: "Ramo " + (paths.length + 1),
                    messages: history,
                  },
                ]);
                navigate(key);
              }}
            >
              <GitBranch size={15} />
              {trUI("Ramificar")}
            </button>
          ) : null
        }
      />
      {path && (
        <div className="ck-inline">
          <button type="button" onClick={() => navigate("origin")}>
            {trUI("Voltar à origem")}
          </button>
          {demo && <small>{trUI("Simulação local")}</small>}
        </div>
      )}
      {((demo && path) || onContinue) && (
        <AgentComposer
          key={id}
          placeholder={trUI("Continuar neste caminho…")}
          value={path?.draft ?? drafts.get(id) ?? ""}
          onChange={(text) => {
            write((old) => new Map(old).set(id, text));
            onDraftChange?.(id, text);
          }}
          onSend={({ text }) => {
            if (onContinue) return onContinue(id, text);
            update((old) =>
              old.map((b) =>
                b.id === id
                  ? {
                      ...b,
                      messages: [
                        ...b.messages,
                        {
                          id: crypto.randomUUID(),
                          role: "user",
                          text,
                          complete: true,
                        },
                        {
                          id: crypto.randomUUID(),
                          role: "assistant",
                          text: "Neste caminho, vamos separar os atrasos por etapa antes de comparar as equipes.",
                          complete: true,
                        },
                      ],
                    }
                  : b,
              ),
            );
          }}
        />
      )}
    </div>
  );
}
const threads: ConversationSummary[] = [
  "Pesquisa organizacional",
  "Referências de design",
  "Revisão do relatório",
].map((title, i) => ({
  title,
  scope: { sessionId: "s" + i },
  updatedAt: new Date(2026, 11, 27 - i).toISOString(),
  artifactCount: i,
  runStatus: i === 0 ? "waiting" : i === 1 ? "failed" : "completed",
}));
export interface ConversationListProps {
  demo?: boolean;
  items?: ConversationSummary[];
  excerpt?: (item: ConversationSummary) => string | undefined;
  activeId?: string;
  onSelect?: (item: ConversationSummary) => void;
}
export function ConversationList({
  demo = false,
  items = demo ? threads : [],
  activeId,
  excerpt,
  onSelect,
}: ConversationListProps = {}) {
  const trUI = useKitCopy();
  const [selected, set] = useState("");
  return (
    <div className="ck-talk ck-conversations">
      {!items.length && <small>{trUI("Nenhuma conversa encontrada.")}</small>}
      {items.map((x) => (
        <button
          key={x.scope.sessionId}
          data-progress={x.runStatus}
          aria-pressed={(activeId ?? selected) === x.scope.sessionId}
          onClick={() => {
            set(x.scope.sessionId);
            onSelect?.(x);
          }}
        >
          {x.runStatus === "waiting" ? (
            <Clock3 size={16} />
          ) : x.runStatus === "failed" ? (
            <CircleAlert size={16} />
          ) : x.runStatus === "completed" ? (
            <CircleCheck size={16} />
          ) : x.runStatus === "running" ? (
            <Activity size={16} />
          ) : (
            <MessageSquare size={16} />
          )}
          <span>
            {trUI.sample(x.title)}
            <small>
              {trUI.sample(
                x.runStatus &&
                  {
                    waiting: "Aguardando decisão",
                    running: "Em andamento",
                    queued: "Na fila",
                    completed: "Concluída",
                    failed: "Falhou",
                    cancelled: "Cancelada",
                    unknown: "Sem status",
                  }[x.runStatus] + " · ",
              )}
              <time dateTime={x.updatedAt}>
                {trUI.sample(new Date(x.updatedAt).toLocaleDateString("pt-BR"))}
              </time>
              {trUI.label(
                x.artifactCount
                  ? " · " +
                      x.artifactCount +
                      (x.artifactCount === 1 ? " arquivo" : " arquivos")
                  : "",
              )}
            </small>
            {excerpt && <small>{trUI.sample(excerpt(x))}</small>}
          </span>
        </button>
      ))}
    </div>
  );
}
export function ConversationSearch({
  demo = false,
  items = demo ? threads : [],
  pageSize = 2,
  query: controlled,
  onQueryChange,
  loading,
  hasMore,
  onLoadMore,
  ...props
}: ConversationListProps & {
  pageSize?: number;
  query?: string;
  onQueryChange?: (text: string) => void;
  loading?: boolean;
  hasMore?: boolean;
  onLoadMore?: () => void;
} = {}) {
  const trUI = useKitCopy();
  const [local, set] = useState(""),
    [limit, more] = useState(pageSize);
  const query = controlled ?? local;
  const normalize = (s: string) =>
    s
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .toLocaleLowerCase();
  const matches =
    controlled !== undefined
      ? items
      : items.filter((x) =>
          normalize(x.title + " " + (props.excerpt?.(x) ?? "")).includes(
            normalize(query.trim()),
          ),
        );
  return (
    <div className="ck-talk">
      <label className="ck-inline ck-search-talk">
        <Search size={16} />
        <input
          type="search"
          aria-label={trUI("Buscar conversas")}
          placeholder={trUI("Buscar conversas")}
          value={query}
          onChange={(e) => {
            set(e.target.value);
            onQueryChange?.(e.target.value);
            more(pageSize);
          }}
        />
      </label>
      {(!loading || matches.length > 0) && (
        <ConversationList {...props} items={matches.slice(0, limit)} />
      )}
      <div className="ck-talk-results">
        <small role="status">
          {Math.min(matches.length, limit)} {trUI("de")} {matches.length}{" "}
          {trUI.label(matches.length === 1 ? "conversa" : "conversas")}
          {trUI.label(
            loading
              ? " · Buscando…"
              : hasMore
                ? " · Lista parcial"
                : matches.length <= limit
                  ? " · Fim da lista"
                  : "",
          )}
        </small>
        {hasMore && onLoadMore && matches.length <= limit && (
          <button
            type="button"
            disabled={loading}
            onClick={() => {
              more(limit + pageSize);
              onLoadMore();
            }}
          >
            {trUI("Buscar mais conversas")}
          </button>
        )}
        {matches.length > limit && (
          <button type="button" onClick={() => more(limit + pageSize)}>
            {trUI("Carregar mais")}
          </button>
        )}
      </div>
    </div>
  );
}
export function NewChatAction({
  demo = false,
  onCreate,
  disabled,
}: { demo?: boolean; onCreate?: () => void; disabled?: boolean } = {}) {
  const trUI = useKitCopy();
  const [count, set] = useState(0);
  const [active, select] = useState(0);
  const [drafts, write] = useState(new Map<number, string>());
  const sample = demo && !onCreate;
  const title = (n: number) => (n ? "Conversa " + n : threads[0].title);
  return (
    <div className="ck-talk">
      <div className={sample ? "ck-talk-session" : undefined}>
        {sample && (
          <div>
            <small>
              {trUI.label(count ? "Simulação local" : "Conversa atual")}
            </small>
            <strong>{trUI.sample(title(active))}</strong>
          </div>
        )}
        <button
          disabled={disabled || (!onCreate && !sample)}
          type="button"
          onClick={() => {
            if (onCreate) onCreate();
            else if (sample) {
              select(count + 1);
              set(count + 1);
            }
          }}
        >
          <Plus size={16} />
          {trUI("Nova conversa")}
        </button>
      </div>
      {sample && (
        <>
          {count > 0 && (
            <div
              className="ck-inline ck-draft-list"
              role="group"
              aria-label={trUI("Conversas locais")}
            >
              {Array.from({ length: count + 1 }, (_, i) => (
                <button
                  type="button"
                  key={i}
                  aria-pressed={active === i}
                  onClick={() => select(i)}
                >
                  {trUI.sample(title(i))}
                  {trUI.label(drafts.get(i)?.trim() ? " · Rascunho" : "")}
                </button>
              ))}
            </div>
          )}
          <AgentComposer
            demo
            key={active}
            autoFocus={count > 0}
            value={drafts.get(active) ?? ""}
            onChange={(text) => write((old) => new Map(old).set(active, text))}
          />
        </>
      )}
    </div>
  );
}
