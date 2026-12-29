"use client";
import { useKitCopy } from "./locale";
import { useId, useState, useRef } from "react";
import {
  ArrowUp,
  Check,
  CornerDownRight,
  RefreshCw,
  Unplug,
  LoaderCircle,
  MessageCircleQuestion,
} from "lucide-react";
import "./interruptions.css";

type Result = void | boolean | Promise<void | boolean>;
function useAction() {
  const lock = useRef(false);
  const [state, set] = useState<"ready" | "waiting" | "done" | "error">(
    "ready",
  );
  async function run(action: () => Result) {
    if (lock.current) return;
    lock.current = true;
    set("waiting");
    try {
      set((await action()) === false ? "error" : "done");
    } catch {
      set("error");
    } finally {
      lock.current = false;
    }
  }
  return { state, run, reset: () => set("ready") };
}
export interface ClarificationCardProps {
  demo?: boolean;
  questionId?: string;
  question?: string;
  options?: readonly string[];
  onAnswer?: (answer: string) => Result;
}
export function ClarificationCard(props: ClarificationCardProps = {}) {
  return (
    <ClarificationBody
      key={JSON.stringify([
        !!props.demo,
        props.questionId,
        props.question,
        props.options,
      ])}
      {...props}
    />
  );
}
function ClarificationBody({
  demo = false,
  question = demo ? "Quais períodos devo comparar?" : undefined,
  options = demo ? ["Este mês e o anterior", "Os dois últimos trimestres"] : [],
  onAnswer,
}: ClarificationCardProps = {}) {
  const trUI = useKitCopy();
  const id = useId(),
    [answer, change] = useState(""),
    { state, run, reset } = useAction();
  if (!question && !options.length) return null;
  const waiting = state === "waiting";
  const locked = waiting || (!onAnswer && !demo);
  function submit(value: string) {
    if (!value.trim() || locked) return;
    change(value.trim());
    void run(() => onAnswer?.(value.trim()));
  }
  return (
    <section className="ck-pause" aria-labelledby={id}>
      <div className="ck-pause-meta">
        <MessageCircleQuestion size={16} />
        {trUI("Antes de continuar")}
      </div>
      <h3 id={id}>{trUI.sample(question)}</h3>
      {state === "done" ? (
        <div className="ck-pause-answer" role="status">
          <Check size={16} />
          {answer}
          {!onAnswer && (
            <button
              onClick={() => {
                reset();
                change("");
              }}
              type="button"
            >
              {trUI("Refazer")}
            </button>
          )}
        </div>
      ) : (
        <>
          <div className="ck-pause-choices">
            {options.map((label, i) => (
              <button
                type="button"
                disabled={locked}
                key={i}
                onClick={() => submit(label)}
              >
                <CornerDownRight size={15} />
                {trUI.sample(label)}
              </button>
            ))}
          </div>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              submit(answer);
            }}
          >
            <input
              aria-label={trUI("Outra resposta")}
              placeholder={trUI("Escrever outra resposta…")}
              value={answer}
              disabled={locked}
              onChange={(e) => change(e.target.value)}
            />
            <button
              type="submit"
              disabled={locked || !answer.trim()}
              aria-label={trUI("Responder")}
            >
              <ArrowUp size={17} />
            </button>
          </form>
        </>
      )}
      {waiting && <small role="status">{trUI("Enviando resposta…")}</small>}
      {state === "error" && (
        <small role="alert">
          {trUI(
            "Não foi possível enviar. Revise sua resposta e tente de novo.",
          )}
        </small>
      )}
    </section>
  );
}
export interface RecoveryCardProps {
  demo?: boolean;
  title?: string;
  detail?: string;
  checkpoint?: string;
  retryLabel?: string;
  retryError?: string;
  alternative?: { label: string; onSelect: () => void };
  successLabel?: string;
  onRetry?: () => Result;
  onCancel?: () => void;
}
export function RecoveryCard(props: RecoveryCardProps = {}) {
  return (
    <RecoveryView
      key={props.demo && !props.onRetry ? "demo" : "host"}
      {...props}
    />
  );
}
function RecoveryView(props: RecoveryCardProps) {
  const trUI = useKitCopy();
  const sample = props.demo === true && !props.onRetry;
  const {
    title = sample ? "Consulta às entrevistas" : "Operação interrompida",
    detail = sample ? "A fonte de dados ficou indisponível." : "",
    checkpoint = sample ? "12 de 18 entrevistas analisadas" : "",
    retryLabel = "Retomar consulta",
    successLabel = sample
      ? "18 de 18 entrevistas analisadas"
      : "Retomada solicitada",
    onRetry,
    onCancel,
  } = props;
  const id = useId(),
    { state, run, reset } = useAction();
  if (
    !sample &&
    !props.title &&
    !detail &&
    !checkpoint &&
    !onRetry &&
    !onCancel &&
    !props.alternative
  )
    return null;
  const ready = state === "done",
    waiting = state === "waiting";
  return (
    <section className="ck-pause" aria-labelledby={id} data-recovery={state}>
      <div className="ck-pause-meta" role="status">
        {ready ? <Check size={16} /> : <Unplug size={16} />}
        {trUI.label(
          ready
            ? onRetry
              ? "Solicitação aceita"
              : "Simulação concluída"
            : waiting
              ? "Tentando novamente…"
              : "Execução interrompida",
        )}
      </div>
      <h3 id={id}>{trUI.label(ready ? successLabel : title)}</h3>
      {!ready && (
        <>
          <p>{trUI.sample(detail)}</p>
          {checkpoint && (
            <div className="ck-pause-saved">
              <Check size={14} />
              {trUI.sample(checkpoint)}
            </div>
          )}
        </>
      )}
      {state === "error" && (
        <small role="alert">
          {trUI.sample(
            props.retryError ??
              "A nova tentativa falhou. Confira os detalhes da operação.",
          )}
        </small>
      )}
      <div className="ck-pause-actions">
        {ready ? (
          !onRetry && (
            <button type="button" onClick={reset}>
              {trUI("Simular interrupção")}
            </button>
          )
        ) : (
          <>
            {props.alternative && (
              <button
                type="button"
                disabled={waiting}
                onClick={props.alternative.onSelect}
              >
                {trUI.sample(props.alternative.label)}
              </button>
            )}
            {onCancel && (
              <button type="button" onClick={onCancel} disabled={waiting}>
                {trUI("Cancelar")}
              </button>
            )}
            <button
              className="ck-pause-primary"
              type="button"
              disabled={waiting || (!sample && !onRetry)}
              onClick={() =>
                void run(
                  onRetry ??
                    (() => new Promise<void>((r) => setTimeout(r, 650))),
                )
              }
            >
              {waiting ? <LoaderCircle size={15} /> : <RefreshCw size={15} />}
              {trUI.sample(retryLabel)}
            </button>
          </>
        )}
      </div>
    </section>
  );
}
