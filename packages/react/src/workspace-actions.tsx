"use client";
import { useKitCopy } from "./locale";
import { useState, type Ref, type ReactNode } from "react";
import {
  ChevronRight,
  Ellipsis,
  Files,
  PanelLeft,
  PanelRight,
  UserRound,
  ShieldCheck,
  Brain,
  UsersRound,
  UserRoundPlus,
  type LucideIcon,
} from "lucide-react";
import { BotBoundary, type BotBaseProps } from "./bot-data";
import "./workspace-actions.css";
export interface WorkspaceActionsProps<T extends string = string> extends Pick<
  BotBaseProps,
  "demo" | "presentation" | "state" | "onRetry"
> {
  groups?: readonly (readonly [
    string,
    readonly (readonly [T, LucideIcon, string])[],
  ])[];
  children?: ReactNode;
  active?: string;
  label?: (value: T) => string;
  onSelect?: (value: T) => void;
  onSwitch?: (panel: boolean) => void;
  onMove?: (right: boolean) => void;
  right?: boolean;
  menuRef?: Ref<HTMLDivElement>;
  id?: string;
}
export function WorkspaceActions<T extends string = string>({
  demo,
  groups,
  children,
  active,
  label,
  onSelect,
  onSwitch,
  onMove,
  right,
  menuRef,
  id,
  presentation,
  state,
  onRetry,
}: WorkspaceActionsProps<T> = {}) {
  const trUI = useKitCopy();
  if (!groups && demo && children == null)
    return (
      <Example presentation={presentation} state={state} onRetry={onRetry} />
    );
  if (!groups)
    return (
      <BotBoundary
        state={state}
        onRetry={onRetry}
        empty={!children}
        copy={{
          loading: "Carregando…",
          error: "A operação falhou.",
          empty: "Nenhum item nesta sessão.",
        }}
      >
        {children}
      </BotBoundary>
    );
  const cards = presentation === "full";
  return (
    <BotBoundary state={state} onRetry={onRetry} empty={!groups.length}>
      <div
        className={
          cards
            ? "ck-workspace-actions team-cards"
            : "ck-workspace-actions team-pop"
        }
        id={id}
        ref={menuRef}
      >
        {children}
        {groups.map(([heading, actions]) => (
          <div className="team-action-section" key={heading}>
            <strong>{trUI.sample(heading)}</strong>
            {actions.map(([key, Icon, hint]) => (
              <button
                type="button"
                key={key}
                aria-label={trUI.label(label?.(key) ?? key)}
                aria-pressed={key === active}
                disabled={!onSelect}
                onClick={() => onSelect?.(key)}
              >
                <Icon size={16} />
                <span>
                  {trUI.sample(label?.(key) ?? key)}
                  {cards && <small>{trUI.sample(hint)}</small>}
                </span>
                {cards && <ChevronRight size={14} />}
              </button>
            ))}
          </div>
        ))}
        {(onSwitch || onMove) && (
          <div className="team-prefs">
            {onSwitch && (
              <button type="button" onClick={() => onSwitch(!cards)}>
                {cards ? <Ellipsis size={16} /> : <PanelRight size={16} />}
                {trUI.label(
                  cards ? "Usar menu compacto" : "Mostrar como painel",
                )}
              </button>
            )}
            {onMove && (
              <button type="button" onClick={() => onMove(!right)}>
                {right ? <PanelLeft size={16} /> : <PanelRight size={16} />}
                {trUI("Conversas à")}{" "}
                {trUI.label(right ? "esquerda" : "direita")}
              </button>
            )}
          </div>
        )}
      </div>
    </BotBoundary>
  );
}
export function WorkspaceToolbar({
  children,
  trigger,
  optionsLabel = "Opções do bot",
  files,
  options,
  popup,
  onFiles,
  onOptions,
  controls,
}: {
  children?: ReactNode;
  trigger?: Ref<HTMLButtonElement>;
  optionsLabel?: string;
  files: boolean;
  options: boolean;
  popup?: ReactNode;
  onFiles: () => void;
  onOptions: () => void;
  controls?: string;
}) {
  const trUI = useKitCopy();
  return (
    <nav
      className="team-tabs ck-workspace-toolbar"
      aria-label={trUI("Ferramentas da equipe")}
    >
      {children}
      <button
        type="button"
        className="team-artifacts-toggle"
        aria-expanded={files}
        aria-label={trUI("Artefatos")}
        title={trUI("Artefatos")}
        onClick={onFiles}
      >
        <Files size={16} />
        <span>{trUI("Artefatos")}</span>
      </button>
      <button
        type="button"
        className="team-options"
        ref={trigger}
        title={trUI.label(optionsLabel)}
        aria-label={trUI.label(optionsLabel)}
        aria-expanded={options}
        aria-controls={options ? controls : undefined}
        onClick={onOptions}
      >
        <Ellipsis size={18} />
      </button>
      {trUI.sample(popup)}
    </nav>
  );
}
function Example({ presentation, state, onRetry }: BotBaseProps) {
  const trUI = useKitCopy();
  const [cards, switchMode] = useState(presentation === "full"),
    [action, select] = useState<string>("");
  const groups = [
    [
      "Relé",
      [
        ["Perfil", UserRound, "Instruções e comandos"],
        ["Memória", Brain, "Preferências salvas"],
        ["Autonomia", ShieldCheck, "Ações que exigem aprovação"],
      ],
    ],
    [
      "Equipe",
      [
        ["Diretório", UsersRound, "Encontrar um especialista"],
        ["Criar bot", UserRoundPlus, "Configurar um novo bot"],
      ],
    ],
  ] as const;
  return (
    <div className="ck-workspace-actions-example">
      <WorkspaceActions
        groups={presentation === "focus" ? groups.slice(1) : groups}
        presentation={cards ? "full" : "compact"}
        active={action}
        onSelect={select}
        onSwitch={switchMode}
        state={state}
        onRetry={onRetry}
      />
      {action && (
        <p role="status">
          {trUI("Destino selecionado ·")} {trUI.sample(action)}
        </p>
      )}
    </div>
  );
}
