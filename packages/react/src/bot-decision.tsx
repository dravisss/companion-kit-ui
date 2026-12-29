"use client";
import { useKitCopy } from "./locale";

import { useId, useRef, useState, type ReactNode } from "react";
import {
  Check,
  ChevronLeft,
  Clock3,
  Ellipsis,
  GitCompare,
  Pencil,
  RotateCcw,
  Undo2,
} from "lucide-react";
import { BotBoundary, type BotBaseProps } from "./bot-data";
import "./bot-decision.css";

export type ArtifactRevision = { name: string; content: string };
export interface ArtifactDiffProps {
  previous: ArtifactRevision;
  current: ArtifactRevision;
  compact?: boolean;
  onChange?: (text: string) => void;
  editing?: boolean;
}

// Highlight matching words in order. Fall back to the full pair for large documents.
function changes(a: string, b: string) {
  const split = (s: string) => s.match(/\S+\s*|\s+/gu) ?? [];
  const left = split(a),
    right = split(b);
  if ((left.length + 1) * (right.length + 1) > 80000) return;
  const grid = Array.from(
    { length: left.length + 1 },
    () => new Uint32Array(right.length + 1),
  );
  for (let i = left.length - 1; i >= 0; i--)
    for (let j = right.length - 1; j >= 0; j--)
      grid[i][j] =
        left[i] === right[j]
          ? 1 + grid[i + 1][j + 1]
          : Math.max(grid[i + 1][j], grid[i][j + 1]);
  const result: { kind: "old" | "new" | "both"; text: string }[] = [];
  let i = 0,
    j = 0;
  while (i < left.length || j < right.length) {
    const kind =
      left[i] === right[j]
        ? "both"
        : i < left.length &&
            (j === right.length || grid[i + 1][j] >= grid[i][j + 1])
          ? "old"
          : "new";
    const text = kind === "old" ? left[i++] : right[j++];
    if (kind === "both") i++;
    const last = result.at(-1);
    if (last?.kind === kind) last.text += text;
    else result.push({ kind, text });
  }
  return result;
}

export function ArtifactDiff({
  previous,
  current,
  compact,
  editing,
  onChange,
}: ArtifactDiffProps) {
  const trUI = useKitCopy();
  if (
    !previous ||
    !current ||
    (!previous.content && !current.content && !previous.name && !current.name)
  )
    return null;
  const parts = changes(
    trUI.sample(previous.content),
    trUI.sample(current.content),
  );
  const render = (side: "old" | "new" | "all") =>
    parts?.map(({ kind, text }, i) =>
      kind === "both"
        ? text
        : kind === "old"
          ? side !== "new" && <del key={i}>{text}</del>
          : side !== "old" && <ins key={i}>{text}</ins>,
    );
  const same = previous.content === current.content;
  return (
    <section className="ck-artdiff" aria-label={trUI("Comparação de versões")}>
      {same && !editing ? (
        <p>
          {trUI.sample(previous.name)} {trUI("e")} {trUI.sample(current.name)}{" "}
          {trUI("têm o mesmo texto.")}
        </p>
      ) : compact && parts && !editing ? (
        <div>
          <strong>
            {trUI.sample(previous.name)} → {trUI.sample(current.name)}
          </strong>
          <p>{render("all")}</p>
        </div>
      ) : (
        <div className="ck-artdiff-pair">
          <div>
            <strong>{trUI.sample(previous.name)}</strong>
            <p>{trUI.sample(render("old") ?? previous.content)}</p>
          </div>
          <div>
            <strong>{trUI.sample(current.name)}</strong>
            {editing && onChange ? (
              <textarea
                aria-label={trUI("Texto da nova versão")}
                value={current.content}
                onChange={(e) => onChange(e.target.value)}
              />
            ) : (
              <p>{trUI.sample(render("new") ?? current.content)}</p>
            )}
          </div>
        </div>
      )}
    </section>
  );
}

export interface BotDecisionProps {
  title: string;
  detail?: ReactNode;
  primaryLabel: string;
  onAccept: () => void;
  onCancel?: () => void;
  onRevise?: () => void;
  onEdit?: (text: string) => void;
  current?: ArtifactRevision;
  previous?: ArtifactRevision;
  disabledReason?: string;
  compareInitially?: boolean;
  deferred?: boolean;
  onDefer?: (value: boolean) => void;
}

export function RoundOptions({ onCancel }: { onCancel: () => void }) {
  const trUI = useKitCopy();
  const id = useId();
  const [confirm, setConfirm] = useState(false);
  const anchor = useRef<HTMLButtonElement>(null);
  const pop = useRef<HTMLDivElement>(null);
  function close() {
    pop.current?.hidePopover();
    anchor.current?.focus({ preventScroll: true });
  }
  return (
    <>
      <button
        className="ck-round-more"
        type="button"
        aria-label={trUI("Mais ações da rodada")}
        title={trUI("Mais ações da rodada")}
        ref={anchor}
        popoverTarget={id}
      >
        <Ellipsis size={17} />
      </button>
      <div
        popover="auto"
        id={id}
        ref={pop}
        className="ck-round-pop"
        role="group"
        aria-label={trUI("Ações da rodada")}
        onBeforeToggle={(e) => {
          if (e.newState === "closed") {
            setConfirm(false);
            return;
          }
          const r = anchor.current!.getBoundingClientRect(),
            style = e.currentTarget.style;
          const width = Math.min(278, innerWidth - 24);
          style.width = width + "px";
          style.left =
            Math.max(12, Math.min(r.right - width, innerWidth - width - 12)) +
            "px";
          const above = r.top > innerHeight - r.bottom;
          style.top = above ? "auto" : r.bottom + 6 + "px";
          style.bottom = above ? innerHeight - r.top + 6 + "px" : "auto";
          style.maxHeight =
            Math.max(80, (above ? r.top : innerHeight - r.bottom) - 18) + "px";
        }}
        onKeyDown={(e) => {
          if (e.key === "Escape") {
            e.stopPropagation();
            e.preventDefault();
            close();
          }
        }}
      >
        {confirm ? (
          <>
            <strong>{trUI("Cancelar esta rodada?")}</strong>
            <p>
              {trUI(
                "O trabalho será interrompido. As mensagens e as versões ficam no canal.",
              )}
            </p>
            <button type="button" autoFocus onClick={close}>
              {trUI("Continuar trabalhando")}
            </button>
            <button
              type="button"
              data-danger
              onClick={() => {
                close();
                onCancel();
              }}
            >
              {trUI("Confirmar cancelamento")}
            </button>
          </>
        ) : (
          <button data-danger type="button" onClick={() => setConfirm(true)}>
            {trUI("Cancelar coordenação")}
          </button>
        )}
      </div>
    </>
  );
}

export function BotDecision({
  title,
  detail,
  primaryLabel,
  onAccept,
  onCancel,
  onRevise,
  onEdit,
  current,
  previous,
  disabledReason,
  compareInitially,
  deferred,
  onDefer,
}: BotDecisionProps) {
  const trUI = useKitCopy();
  const [mode, show] = useState<"read" | "compare" | "edit">(
    compareInitially ? "compare" : "read",
  );
  const [postponed, defer] = useState(false);
  const hidden = deferred ?? postponed;
  const change = (value: boolean) => {
    defer(value);
    onDefer?.(value);
  };
  const [saved, setSaved] = useState("");
  const canApprove =
    !!onAccept && !disabledReason && (!current || !!current.content.trim());
  if (!title || !primaryLabel) return null;
  const editing = mode === "edit" && !!current && !!onEdit;
  const comparing = mode === "compare" && !!previous && !!current;
  return (
    <section
      className="ck-decision"
      aria-label={trUI.label(title)}
      data-deferred={hidden}
    >
      <div className="ck-decision-title">
        <strong>{trUI.sample(title)}</strong>
        {hidden ? (
          <button type="button" onClick={() => change(false)}>
            <Clock3 size={14} />
            {trUI("Retomar decisão")}
          </button>
        ) : editing ? (
          <button
            type="button"
            onClick={() => {
              onEdit(saved);
              show("read");
            }}
          >
            <Undo2 size={14} />
            {trUI("Desfazer edição")}
          </button>
        ) : (
          <>
            <button
              type="button"
              title={trUI("Resolver depois")}
              aria-label={trUI("Resolver depois")}
              onClick={() => change(true)}
            >
              <Clock3 size={15} />
              <span>{trUI("Depois")}</span>
            </button>
            {onCancel && <RoundOptions onCancel={onCancel} />}
          </>
        )}
      </div>
      {!hidden && (
        <>
          {disabledReason && <p role="alert">{trUI.sample(disabledReason)}</p>}
          {editing ? (
            <textarea
              className="ck-decision-editor"
              aria-label={trUI("Editar proposta")}
              autoFocus
              value={current.content}
              onChange={(e) => onEdit(e.target.value)}
            />
          ) : comparing ? (
            <ArtifactDiff previous={previous} current={current} />
          ) : (
            <p className="ck-decision-text">
              {trUI.sample(current?.content || detail)}
            </p>
          )}
          <div className="ck-decision-buttons">
            {editing ? (
              <>
                <small role="status">
                  {trUI.label(
                    canApprove
                      ? "Edição aplicada à proposta"
                      : "Escreva a proposta para continuar",
                  )}
                </small>
                <button
                  type="button"
                  disabled={!current.content.trim()}
                  onClick={() => show("read")}
                >
                  <Check size={15} />
                  {trUI("Concluir")}
                </button>
              </>
            ) : (
              <>
                {previous && current && (
                  <button
                    type="button"
                    aria-pressed={comparing}
                    onClick={() => show(comparing ? "read" : "compare")}
                  >
                    {comparing ? (
                      <ChevronLeft size={14} />
                    ) : (
                      <GitCompare size={14} />
                    )}
                    {trUI.label(comparing ? "Voltar" : "Comparar")}
                  </button>
                )}
                {onEdit && current && (
                  <button
                    type="button"
                    aria-label={trUI("Editar proposta")}
                    title={trUI("Editar proposta")}
                    onClick={() => {
                      setSaved(current.content);
                      show("edit");
                    }}
                  >
                    <Pencil size={14} />
                    <span>{trUI("Editar")}</span>
                  </button>
                )}
                <i />
                {onRevise && (
                  <button
                    type="button"
                    disabled={!!disabledReason}
                    onClick={onRevise}
                  >
                    {trUI("Revisar")}
                  </button>
                )}
                <button
                  type="button"
                  data-accept
                  disabled={!canApprove}
                  onClick={onAccept}
                >
                  {current && <Check size={14} />}
                  {trUI.sample(primaryLabel)}
                </button>
              </>
            )}
          </div>
        </>
      )}
    </section>
  );
}

const source = {
  name: "v1",
  content:
    "Às 6h40, quatro famílias partiram do cais de origem, na maré baixa.",
};
const draft = {
  name: "v2",
  content: "Às 6h40, quatro famílias partiram de barco, na maré baixa.",
};
export function ArtifactDiffDemo({
  presentation,
  state,
  onRetry,
}: BotBaseProps = {}) {
  const [text, edit] = useState(draft.content);
  return (
    <BotBoundary
      copy={{
        loading: "Carregando as versões…",
        error: "Não foi possível abrir as versões.",
        empty: "Não há versões para comparar.",
      }}
      state={state}
      onRetry={onRetry}
      empty={false}
    >
      <ArtifactDiff
        previous={source}
        current={{ ...draft, content: text }}
        compact={presentation === "compact"}
        editing={presentation === "focus"}
        onChange={edit}
      />
    </BotBoundary>
  );
}
export function BotDecisionDemo({
  presentation,
  state,
  onRetry,
}: BotBaseProps = {}) {
  const trUI = useKitCopy();
  const [versions, set] = useState(
    presentation === "compact" ? [] : [source, draft],
  );
  const [result, done] = useState("");
  const current = versions.at(-1);
  function append() {
    set((v) => [
      ...v,
      {
        name: "v" + (v.length + 1),
        content: !v.length
          ? draft.content
          : v.at(-1)?.content === draft.content
            ? "Quatro famílias partiram às 6h40."
            : draft.content,
      },
    ]);
  }
  return (
    <BotBoundary
      copy={{
        loading: "Carregando a proposta…",
        error: "Não foi possível abrir a proposta.",
        empty: "Nenhuma decisão pendente.",
      }}
      state={state}
      onRetry={onRetry}
      empty={false}
    >
      {result ? (
        <section className="ck-decision">
          <div className="ck-decision-title">
            <strong>{result}</strong>
            <button type="button" onClick={() => done("")}>
              <RotateCcw size={14} />
              {trUI("Reabrir")}
            </button>
          </div>
          {current && <p>{trUI.sample(current.content)}</p>}
        </section>
      ) : (
        <BotDecision
          key={versions.length}
          title={trUI.label(
            current
              ? "Abertura da matéria · " + current.name
              : "Preservar o anonimato",
          )}
          current={current}
          previous={versions.at(-2)}
          detail="Identificar o cais pode expor as famílias. Remover o local?"
          primaryLabel={current ? "Aprovar" : "Omitir local"}
          compareInitially={presentation === "focus"}
          onEdit={(text) =>
            set((v) => [...v.slice(0, -1), { ...v.at(-1)!, content: text }])
          }
          onRevise={current ? append : undefined}
          onCancel={() => done("Rodada cancelada")}
          onAccept={() =>
            current ? done("Aprovada · " + current.name) : append()
          }
        />
      )}
    </BotBoundary>
  );
}
