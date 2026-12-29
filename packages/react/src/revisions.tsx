"use client";
import { useKitCopy } from "./locale";
import { useRef, useState, type ReactNode } from "react";
import {
  ArrowUpRight,
  Check,
  ChevronRight,
  ChevronLeft,
  GitCompareArrows,
  History,
  RotateCcw,
  SendHorizontal,
} from "lucide-react";
import "./revisions.css";

export interface MessageVersion {
  id: string;
  text: string;
}
export interface MessageRevisionProps {
  demo?: boolean;
  versions?: readonly MessageVersion[];
  presentation?: "panel" | "inline";
  /** When supplied with onDraftChange, undefined closes the editor and an empty string keeps it open. */
  draft?: string;
  onDraftChange?: (text: string | undefined) => void;
  onResend?: (
    text: string,
    source: MessageVersion,
  ) => void | boolean | Promise<void | boolean>;
  disabled?: boolean;
  pending?: boolean;
  children?: ReactNode;
}
const comparisonSample = (change: string) =>
  [
    "Compare o tempo de revisão das duas equipes.",
    "Considere os pedidos enviados em maio.",
    change,
    "Mostre onde a espera foi maior.",
    "Cite a fonte de cada conclusão.",
  ].join("\n\n");
const exampleVersions: MessageVersion[] = [
  { id: "original", text: comparisonSample("Calcule a média por equipe.") },
  {
    id: "segunda",
    text: comparisonSample("Calcule a mediana por equipe."),
  },
];

export function MessageRevision(props: MessageRevisionProps = {}) {
  // Never carry a draft from the gallery into the host's resend callback.
  return (
    <RevisionView
      key={props.demo && !props.versions ? "demo" : "host"}
      {...props}
    />
  );
}
function RevisionView(props: MessageRevisionProps) {
  const trUI = useKitCopy();
  const {
    presentation = "panel",
    versions = props.demo ? undefined : [],
    onResend,
    disabled,
    children,
  } = props;
  const [local, set] = useState(exampleVersions),
    [selected, pick] = useState<string>();
  const [own, write] = useState<string>(),
    [submitting, wait] = useState(false),
    [error, fail] = useState(false);
  const busy = submitting || props.pending;
  const lock = useRef(false),
    edit = useRef<HTMLButtonElement>(null);
  const list = versions ?? local;
  const source = list.find((v) => v.id === selected) ?? list.at(-1);
  const draft = "draft" in props ? props.draft : own;
  const editable = !!onResend || !versions;
  function change(text?: string) {
    write(text);
    props.onDraftChange?.(text);
    fail(false);
  }
  function finish() {
    change();
    requestAnimationFrame(() => edit.current?.focus({ preventScroll: true }));
  }
  async function resend() {
    if (
      !source ||
      !editable ||
      disabled ||
      busy ||
      lock.current ||
      !draft?.trim()
    )
      return;
    const text = draft.trim();
    lock.current = true;
    wait(true);
    fail(false);
    try {
      if ((await onResend?.(text, source)) === false) {
        fail(true);
        return;
      }
      if (!versions)
        set((old) => [...old, { id: "local-" + old.length, text }]);
      pick(undefined);
      finish();
    } catch {
      fail(true);
    } finally {
      lock.current = false;
      wait(false);
    }
  }
  const index = source ? list.indexOf(source) : -1;
  return (
    <div className="ck-revise" data-layout={presentation}>
      {presentation === "panel" && (
        <div className="ck-rev-head">
          <History size={17} aria-hidden />
          <strong>{trUI("Versões da mensagem")}</strong>
          {!versions && <small>{trUI("Simulação")}</small>}
        </div>
      )}
      {!source ? (
        <span>{trUI("Nenhuma mensagem.")}</span>
      ) : (
        <>
          {list.length > 1 && (
            <div className="ck-rev-history">
              <button
                type="button"
                aria-label={trUI("Versão anterior")}
                disabled={index <= 0 || draft !== undefined}
                onClick={() => pick(list[index - 1].id)}
              >
                <ChevronLeft size={16} />
              </button>
              <span aria-live="polite">
                {trUI("Versão")} {index + 1} {trUI("de")} {list.length}
              </span>
              <button
                type="button"
                aria-label={trUI("Próxima versão")}
                disabled={index >= list.length - 1 || draft !== undefined}
                onClick={() => pick(list[index + 1].id)}
              >
                <ChevronRight size={16} />
              </button>
            </div>
          )}
          {draft === undefined ? (
            <>
              {index > 0 && (
                <details className="ck-rev-delta" key={source.id}>
                  <summary>
                    {trUI("Comparar com a versão")} {index}
                  </summary>
                  <RevisionDelta
                    before={list[index - 1].text}
                    after={source.text}
                  />
                </details>
              )}
              {children ?? <p>{trUI.sample(source.text)}</p>}
              {editable && (
                <button
                  type="button"
                  className="ck-rev-edit"
                  aria-label={trUI("Editar")}
                  title={trUI("Editar mensagem")}
                  ref={edit}
                  onClick={() => change(source.text)}
                  disabled={disabled}
                >
                  <svg
                    width="16"
                    height="16"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.9"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    aria-hidden="true"
                  >
                    <path className="ck-rev-ink" d="M10 21H21" />
                    <path
                      className="ck-rev-nib"
                      d="M3 20l1.5-5L16 3.5a2 2 0 0 1 3 0l1 1a2 2 0 0 1 0 3L8.5 19 3 20ZM14.5 5l4 4"
                    />
                  </svg>
                </button>
              )}
            </>
          ) : (
            <div className="ck-rev-editor">
              <textarea
                autoFocus
                aria-label={trUI("Editar mensagem")}
                rows={3}
                readOnly={busy}
                value={draft}
                onChange={(e) => change(e.target.value)}
                onKeyDown={(e) => {
                  if (e.nativeEvent.isComposing) return;
                  if (e.key === "Escape") {
                    e.stopPropagation();
                    e.preventDefault();
                    if (!busy) finish();
                  }
                  if (e.key === "Enter" && (e.metaKey || e.ctrlKey)) {
                    e.preventDefault();
                    void resend();
                  }
                }}
              />
              <span>{trUI("O original permanece na conversa.")}</span>
              {error && (
                <span role="alert">
                  {trUI("Falha no envio. A edição foi preservada.")}
                </span>
              )}
              {disabled && (
                <span role="status">
                  {trUI("Reenvio indisponível nesta sessão.")}
                </span>
              )}
              <div className="ck-rev-actions">
                <button type="button" onClick={finish} disabled={busy}>
                  {trUI("Cancelar")}
                </button>
                <button
                  type="button"
                  className="ck-rev-submit"
                  onClick={() => void resend()}
                  disabled={disabled || busy || !draft.trim() || !editable}
                >
                  <SendHorizontal size={15} />
                  {trUI.label(busy ? "Enviando…" : "Reenviar")}
                </button>
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
}

function RevisionDelta({ before, after }: { before: string; after: string }) {
  const trUI = useKitCopy();
  const left = before.split("\n"),
    right = after.split("\n");
  let start = 0,
    end = 0;
  while (start < left.length && left[start] === right[start]) start++;
  if (start === left.length && start === right.length)
    return <small>{trUI("Textos idênticos.")}</small>;
  while (
    end < Math.min(left.length, right.length) - start &&
    left.at(-1 - end) === right.at(-1 - end)
  )
    end++;
  return (
    <div>
      <small>{trUI("Antes")}</small>
      <p>
        <del>
          {trUI.sample(left.slice(start, left.length - end).join("\n") || "—")}
        </del>
      </p>
      <small>{trUI("Agora")}</small>
      <p>
        <ins>
          {trUI.sample(
            right.slice(start, right.length - end).join("\n") || "—",
          )}
        </ins>
      </p>
    </div>
  );
}
export type ResponseOption = {
  id: string;
  label: string;
  text: string;
  detail?: string;
  criteria?: Readonly<Record<string, ReactNode>>;
  sources?: readonly ReactNode[];
};
export interface ResponseComparisonProps {
  demo?: boolean;
  responses?: readonly ResponseOption[];
  presentation?: "columns" | "stacked";
  value?: string;
  onChoose?: (id: string) => void;
  disabled?: boolean;
}
const alternatives: ResponseOption[] = [
  {
    id: "cause",
    label: "Diagnóstico",
    detail: "Foco no problema",
    criteria: {
      Justificativa: "A fila cresce antes da sexta-feira.",
      "Como verificar": "Medir dias até a primeira leitura.",
    },
    sources: ["Relato da equipe A · 6 de maio"],
    text: "A revisão se concentra na sexta-feira. Um pedido enviado na segunda pode esperar quatro dias pela primeira leitura.",
  },
  {
    id: "action",
    label: "Proposta",
    detail: "Foco na próxima ação",
    criteria: {
      Justificativa: "Uma segunda janela reduz a espera.",
      "Como verificar": "Comparar as medianas antes e depois.",
    },
    sources: ["Agenda de revisões · maio"],
    text: "Teste uma segunda rodada de revisão na quarta-feira. Compare o tempo de espera das duas equipes ao fim de um mês.",
  },
];
export function ResponseComparison(props: ResponseComparisonProps = {}) {
  const trUI = useKitCopy();
  const {
    responses = props.demo ? alternatives : [],
    presentation = "columns",
    disabled,
    onChoose,
  } = props;
  const [local, select] = useState<string>();
  const selected = responses.find(
    (r) => r.id === ("value" in props ? props.value : local),
  );
  const criteria = [
    ...new Set(responses.flatMap((r) => Object.keys(r.criteria ?? {}))),
  ];
  const canChoose = (!("value" in props) || !!onChoose) && !disabled;
  return (
    <section
      className="ck-revise"
      data-layout={presentation}
      aria-label={trUI("Comparar respostas")}
    >
      <div className="ck-rev-head">
        <GitCompareArrows size={18} aria-hidden />
        <strong>{trUI("Comparar respostas")}</strong>
        {props.demo && !props.responses && <small>{trUI("Simulação")}</small>}
      </div>
      {!responses.length ? (
        <span>{trUI("Nenhuma resposta disponível.")}</span>
      ) : (
        <div className="ck-rev-options">
          {responses.map((r, i) => (
            <article key={r.id} data-chosen={r === selected}>
              <header>
                <span aria-hidden>
                  {trUI.sample(String(i + 1).padStart(2, "0"))}
                </span>
                <strong>{trUI.sample(r.label)}</strong>
              </header>
              {r.detail && <small>{trUI.sample(r.detail)}</small>}
              <p>{trUI.sample(r.text)}</p>
              {criteria.map((key) => (
                <div className="ck-rev-criterion" key={key}>
                  <small>{trUI.sample(key)}</small>
                  {trUI.label(
                    r.criteria && Object.hasOwn(r.criteria, key)
                      ? r.criteria[key]
                      : "Sem informação",
                  )}
                </div>
              ))}
              {r.sources?.length ? (
                <div className="ck-rev-criterion">
                  <small>{trUI("Fontes")}</small>
                  {r.sources.map((source, n) => (
                    <div key={n}>{trUI.sample(source)}</div>
                  ))}
                </div>
              ) : null}
              <button
                type="button"
                aria-pressed={r === selected}
                aria-label={trUI.label(
                  (r === selected ? "Escolhida · " : "Escolher ") + r.label,
                )}
                disabled={!canChoose}
                onClick={() => {
                  if (r !== selected) {
                    select(r.id);
                    onChoose?.(r.id);
                  }
                }}
              >
                {r === selected ? (
                  <>
                    <Check size={16} />
                    {trUI("Escolhida")}
                  </>
                ) : (
                  <>
                    {trUI("Escolher")}
                    <ArrowUpRight size={15} />
                  </>
                )}
              </button>
            </article>
          ))}
        </div>
      )}
      {selected && (
        <div className="ck-rev-outcome" role="status">
          <Check size={15} />
          {trUI("Resposta escolhida ·")} {trUI.sample(selected.label)}
          {!onChoose && !("value" in props) && !disabled && (
            <button
              type="button"
              aria-label={trUI("Desfazer escolha")}
              onClick={() => select(undefined)}
            >
              <RotateCcw size={15} />
            </button>
          )}
        </div>
      )}
    </section>
  );
}
