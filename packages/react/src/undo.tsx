"use client";
import { useKitCopy } from "./locale";
import { useLayoutEffect, useRef, useState, type ReactNode } from "react";
import {
  Check,
  History,
  Redo2,
  Undo2,
  TriangleAlert,
  ArrowRight,
  LoaderCircle,
} from "lucide-react";
import "./undo.css";

export type UndoOperation = () => void | boolean | Promise<boolean | void>;
export interface UndoActionProps {
  demo?: boolean;
  presentation?: "receipt" | "inline";
  /** Identifies this change, not the object being changed. */
  actionId?: string;
  label?: string;
  before?: ReactNode;
  after?: ReactNode;
  onUndo?: UndoOperation;
  onRedo?: UndoOperation;
  /** Set when a newer host edit prevents a safe reversal. */
  conflict?: boolean;
  onCompare?: () => void;
  /** State of the operation in the host, including after remount. */
  undone?: boolean;
  className?: string;
}
export function UndoAction(props: UndoActionProps = {}) {
  if (
    !props.demo &&
    !props.actionId &&
    !props.label &&
    props.before == null &&
    props.after == null &&
    !props.onUndo &&
    !props.onRedo &&
    !props.conflict &&
    props.undone === undefined
  )
    return null;
  return (
    <Change key={JSON.stringify([props.actionId, props.demo])} {...props} />
  );
}
function Change({
  demo: preview = false,
  presentation = "receipt",
  actionId,
  label,
  before,
  after,
  onUndo,
  onRedo,
  conflict,
  onCompare,
  undone: controlled,
  className = "",
}: UndoActionProps) {
  const trUI = useKitCopy();
  const demo =
    preview &&
    !actionId &&
    !label &&
    !onUndo &&
    !onRedo &&
    before === undefined &&
    after === undefined;
  const [local, undo] = useState(false),
    [pending, wait] = useState(false),
    [failed, fail] = useState(false);
  const lock = useRef(false);
  const undone = controlled ?? local;
  const receipt = useRef<HTMLElement>(null);
  const last = useRef(undone);
  // The host may reject or defer an undo. Respond to the committed value only.
  useLayoutEffect(() => {
    if (last.current !== undone && receipt.current)
      receipt.current.dataset.changed = "true";
    last.current = undone;
  }, [undone]);
  const operation = undone ? onRedo : onUndo;
  const name = label ?? (demo ? "Reunião de revisão" : "Alteração");
  const canAct = !!operation || demo;
  const current = undone
    ? demo
      ? "Quinta, 14h"
      : before
    : demo
      ? "Sexta, 10h"
      : after;
  const previous = undone
    ? demo
      ? "Sexta, 10h"
      : after
    : demo
      ? "Quinta, 14h"
      : before;
  const Icon = pending ? LoaderCircle : undone ? Redo2 : Undo2;
  async function run() {
    if (lock.current || conflict || !canAct) return;
    lock.current = true;
    wait(true);
    fail(false);
    try {
      if ((await operation?.()) === false) fail(true);
      else if (controlled === undefined) undo(!undone);
    } catch {
      fail(true);
    } finally {
      wait(false);
      lock.current = false;
    }
  }
  return (
    <section
      ref={receipt}
      className={"ck-undo " + className}
      data-presentation={presentation}
      aria-label={trUI.label(name)}
      data-undone={undone}
      data-conflict={!!conflict}
    >
      <div className="ck-undo-line">
        <div className="ck-undo-content" role="status">
          <span className="ck-undo-state">
            {conflict ? <TriangleAlert /> : undone ? <History /> : <Check />}
            {trUI.label(
              conflict
                ? "Há uma edição mais recente"
                : undone
                  ? "Alteração desfeita"
                  : presentation === "inline"
                    ? name
                    : "Alteração aplicada",
            )}
            {demo && <small>{trUI("Simulação")}</small>}
          </span>
          {presentation !== "inline" && <strong>{trUI.sample(name)}</strong>}
          {presentation === "receipt" && (
            <div className="ck-undo-delta">
              {previous != null && (
                <>
                  <del>{trUI.sample(previous)}</del>
                  <ArrowRight aria-label={trUI("para")} />
                </>
              )}
              <span>{trUI.sample(current)}</span>
            </div>
          )}
          {presentation === "inline" && demo && (
            <strong>{trUI.sample(current)}</strong>
          )}
        </div>
        {conflict && onCompare && (
          <button type="button" onClick={onCompare}>
            {trUI("Comparar versões")}
          </button>
        )}
        {canAct && !conflict && (
          <button type="button" aria-disabled={pending} onClick={run}>
            <Icon />
            {trUI.label(pending ? "Aguarde" : undone ? "Refazer" : "Desfazer")}
          </button>
        )}
      </div>
      {failed && (
        <p role="alert">
          {trUI(
            "A operação falhou. Confira o estado atual antes de tentar novamente.",
          )}
        </p>
      )}
    </section>
  );
}
