"use client";
import { useKitCopy } from "./locale";

import { useId, useRef, useState, type CSSProperties } from "react";
import * as Popover from "@radix-ui/react-popover";
import {
  ChevronDown,
  ChevronRight,
  Pause,
  Pin,
  RotateCcw,
  ScanEye,
  X,
} from "lucide-react";
import "./context-ui.css";

export type ContextMode = "live" | "pinned" | "paused";
export type ContextItem = { id: string; label: string; value: string };

/** The host supplies the effective context and owns all changes to it. */
export interface ContextUIProps {
  mode: ContextMode;
  items: readonly ContextItem[];
  focus: string;
  onModeChange: (mode: ContextMode) => void;
  onRemove: (id: string) => void;
  /** Supply only when the host can restore omitted items. */
  onRestore?: () => void;
  disabled?: boolean;
  /** Each reason disables only the corresponding action. */
  restrictions?: Partial<
    Record<"pin" | "pause" | "resume" | "restore", string>
  >;
}
export interface ContextIndicatorProps extends ContextUIProps {
  variant?: "inline" | "chip" | "icon";
  inspectorVariant?: ContextInspectorProps["variant"];
  controlsVariant?: ContextControlsProps["variant"];
}
export interface ContextInspectorProps extends ContextUIProps {
  variant?: "list" | "detail";
  controlsVariant?: ContextControlsProps["variant"];
}
export interface ContextControlsProps extends ContextUIProps {
  variant?: "icons" | "labels";
}

function display({ mode, items = [], focus }: ContextUIProps) {
  if (mode === "paused") return "Pausado";
  if (!items.length) return "Sem contexto";
  const name = focus || items[0].label;
  return mode === "pinned" ? "Fixado · " + name : name;
}

// Keep the same aperture in place as sharing changes. No page content enters the SVG.
function ContextLens({ mode, items = [] }: ContextUIProps) {
  const state = mode === "paused" || !items.length ? "closed" : mode;
  return (
    <svg
      className="ck-cui-lens"
      data-lens={state}
      width="16"
      height="16"
      viewBox="0 0 24 24"
      aria-hidden="true"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path
        className="ck-cui-frame"
        d="M3 8V5L5 3H8M16 3H19L21 5V8M21 16V19L19 21H16M8 21H5L3 19V16"
      />
      <g className="ck-cui-eye">
        <path d="M4.5 12Q12 2.5 19.5 12Q12 21.5 4.5 12Z" />
        <circle cx="12" cy="12" r="2.4" stroke="none" fill="currentColor" />
      </g>
      <path
        className="ck-cui-pin"
        d="M8 5H16L15 7V11L18 14H6L9 11V7ZM12 14V20"
      />
      <path className="ck-cui-shut" d="M5 12H19M5 5L19 19" />
    </svg>
  );
}

export function ContextControls({
  mode,
  items = [],
  onModeChange,
  onRestore,
  disabled,
  restrictions,
  variant = "labels",
}: ContextControlsProps) {
  const trUI = useKitCopy();
  const paused = mode === "paused";
  const reasonId = useId();
  const actions: {
    id: string;
    label: string;
    short: string;
    Icon: typeof Pin;
    run: () => void;
    unavailable?: boolean;
  }[] = [
    ...(paused
      ? []
      : [
          mode === "pinned"
            ? {
                id: "resume",
                label: "Acompanhar página",
                short: "Acompanhar",
                Icon: ScanEye,
                run: () => onModeChange("live"),
              }
            : {
                id: "pin",
                label: "Fixar contexto",
                short: "Fixar",
                Icon: Pin,
                run: () => onModeChange("pinned"),
                unavailable: !items.length,
              },
        ]),
    paused
      ? {
          id: "resume",
          label: "Acompanhar página",
          short: "Acompanhar página",
          Icon: ScanEye,
          run: () => onModeChange("live"),
        }
      : {
          id: "pause",
          label: "Pausar contexto",
          short: "Pausar",
          Icon: Pause,
          run: () => onModeChange("paused"),
        },
    ...(onRestore && !paused
      ? [
          {
            id: "restore",
            label: "Restaurar contexto",
            short: "Restaurar",
            Icon: RotateCcw,
            run: onRestore,
          },
        ]
      : []),
  ];
  const visible = actions.filter(
    ({ id }) =>
      id === "restore" ||
      (!!onModeChange && (id === "resume" || items.length > 0)),
  );
  if (!visible.length) return null;
  return (
    <div
      className="ck-cui ck-cui-controls"
      role="group"
      aria-label={trUI("Controles do contexto")}
      data-mode={mode}
      data-variant={variant}
    >
      {visible.map(({ id, label, short, Icon, run, unavailable }) => {
        const reason = restrictions?.[id as keyof typeof restrictions];
        return (
          <button
            key={id}
            type="button"
            aria-label={trUI.label(label)}
            title={trUI.label(reason || label)}
            aria-describedby={reason ? reasonId + id : undefined}
            onClick={run}
            disabled={disabled || unavailable || !!reason}
          >
            <Icon aria-hidden size={15} />
            {trUI.sample(variant === "labels" && short)}
          </button>
        );
      })}
      {visible.map(({ id }) => {
        const reason = restrictions?.[id as keyof typeof restrictions];
        return (
          reason && (
            <small key={id} id={reasonId + id} style={{ flexBasis: "100%" }}>
              {trUI.sample(reason)}
            </small>
          )
        );
      })}
    </div>
  );
}

export function ContextInspector({
  variant = "list",
  controlsVariant,
  ...props
}: ContextInspectorProps) {
  const trUI = useKitCopy();
  const { items = [], mode, disabled, onRemove } = props;
  const text = display(props);
  const title = useId();
  const header = useRef<HTMLHeadingElement>(null);
  const paused = mode === "paused";
  const detail = variant === "detail";
  return (
    <section
      className="ck-cui ck-cui-inspector"
      data-variant={variant}
      data-mode={mode}
      aria-labelledby={title}
    >
      <header>
        <h3 id={title} ref={header} tabIndex={-1}>
          {trUI("Contexto da página")}
        </h3>
        <div role="status" aria-atomic="true">
          <ContextLens {...props} />
          <span>{trUI.sample(text)}</span>
        </div>
      </header>
      {paused || !items.length ? (
        <p className="ck-cui-empty">
          {trUI.label(
            paused
              ? "O assistente não recebe dados da página enquanto o contexto está pausado."
              : "Nenhum item da página será compartilhado.",
          )}
        </p>
      ) : (
        <div className="ck-cui-list">
          {items.map((item) => (
            <div key={item.id} data-item-id={item.id} className="ck-cui-row">
              <details open={detail || undefined}>
                <summary>
                  <ChevronRight size={15} aria-hidden />
                  <span>{trUI.sample(item.label)}</span>
                </summary>
                <pre
                  tabIndex={0}
                  aria-label={trUI.label("Conteúdo de " + item.label)}
                >
                  {item.value}
                </pre>
              </details>
              <button
                type="button"
                title={trUI.label("Remover " + item.label)}
                aria-label={trUI.label("Remover " + item.label)}
                disabled={disabled || !onRemove}
                onClick={() => {
                  header.current?.focus({ preventScroll: true });
                  onRemove(item.id);
                }}
              >
                <X size={15} aria-hidden />
              </button>
            </div>
          ))}
        </div>
      )}
      <footer>
        <ContextControls {...props} variant={controlsVariant} />
        <p>
          {trUI.label(
            mode === "pinned" && items.length > 0
              ? "O conteúdo fixado não muda com a página. "
              : "",
          )}
          {trUI.label(
            paused || !items.length
              ? "As mensagens anteriores continuam na conversa."
              : "O app pode usar trechos dos itens. Remover a seleção mantém o texto original na página.",
          )}
        </p>
      </footer>
    </section>
  );
}

export function ContextIndicator({
  variant = "inline",
  inspectorVariant,
  controlsVariant,
  ...props
}: ContextIndicatorProps) {
  const trUI = useKitCopy();
  const text = display(props);
  const trigger = useRef<HTMLButtonElement>(null);
  const [skin, setSkin] = useState<CSSProperties>({});
  const label = "Contexto · " + text;
  return (
    <Popover.Root
      onOpenChange={(open) => {
        if (!open || !trigger.current) return;
        // A body portal sits outside the host theme, especially inside a dark HUD.
        const style = getComputedStyle(trigger.current);
        const vars: Record<string, string> = {};
        for (const name of [
          "ink",
          "muted",
          "panel",
          "line",
          "soft",
          "accent",
          "font",
          "radius",
          "control-radius",
          "dark",
          "success",
          "warning",
          "danger",
          "elevation",
          "fast",
          "settle",
          "ease-out",
          "overlay-index",
        ]) {
          const key = "--ck-" + name;
          const value = style.getPropertyValue(key);
          if (value) vars[key] = value;
        }
        setSkin(vars as CSSProperties);
      }}
    >
      <Popover.Trigger
        type="button"
        className="ck-cui ck-cui-trigger"
        ref={trigger}
        data-variant={variant}
        data-mode={props.mode}
        aria-label={trUI.label(label)}
        title={trUI.label(label)}
        disabled={props.disabled}
      >
        <ContextLens {...props} />
        {variant !== "icon" && <span>{trUI.sample(text)}</span>}
        {variant !== "icon" && <ChevronDown size={13} aria-hidden />}
      </Popover.Trigger>
      <Popover.Portal>
        <Popover.Content
          className="ck-cui ck-cui-popup"
          aria-label={trUI("Contexto da página")}
          sideOffset={7}
          align="start"
          collisionPadding={10}
          style={skin}
          onKeyDown={(e) => {
            if (e.key === "Escape") e.stopPropagation();
          }}
        >
          <Popover.Close
            aria-label={trUI("Fechar contexto")}
            className="ck-cui-close"
            type="button"
          >
            <X size={16} aria-hidden />
          </Popover.Close>
          <ContextInspector
            {...props}
            variant={inspectorVariant}
            controlsVariant={controlsVariant}
          />
        </Popover.Content>
      </Popover.Portal>
    </Popover.Root>
  );
}
