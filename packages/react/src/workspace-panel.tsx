"use client";
import { useKitCopy } from "./locale";
import { useState, type ReactNode, type Ref } from "react";
import {
  ArrowLeft,
  ChevronRight,
  FilePenLine,
  FileText,
  X,
} from "lucide-react";
import { BotBoundary, type BotBaseProps } from "./bot-data";
import { ArtifactDiff } from "./bot-decision";
import "./workspace-panel.css";
export type WorkspaceFile = {
  id: string;
  title: string;
  detail: string;
  draft?: boolean;
  onOpen: () => void;
};
export interface WorkspacePanelProps extends Pick<
  BotBaseProps,
  "demo" | "state" | "onRetry" | "presentation"
> {
  groups?: { label: string; files: WorkspaceFile[] }[];
  label?: string;
  heading?: string;
  className?: string;
  panelRef?: Ref<HTMLElement>;
  onClose?: () => void;
  onBack?: () => void;
  hideHeader?: boolean;
  children?: ReactNode;
}
export function WorkspacePanel({
  demo,
  groups,
  label = "Painel de artefatos",
  heading = "Artefatos",
  panelRef,
  className = "",
  onClose,
  onBack,
  hideHeader,
  children,
  state,
  onRetry,
  presentation,
}: WorkspacePanelProps = {}) {
  const trUI = useKitCopy();
  if (demo && !groups && !children)
    return (
      <WorkspacePanelDemo
        presentation={presentation}
        state={state}
        onRetry={onRetry}
      />
    );
  return (
    <section
      ref={panelRef}
      tabIndex={-1}
      className={"ck-workspace-panel " + className}
      aria-label={trUI.label(label)}
    >
      {!hideHeader && (
        <header>
          {onBack ? (
            <button type="button" onClick={onBack}>
              <ArrowLeft size={15} />
              {trUI.sample(heading)}
            </button>
          ) : (
            <strong>{trUI.sample(heading)}</strong>
          )}
          {onClose && (
            <button
              type="button"
              title={trUI("Fechar painel")}
              aria-label={trUI.label(
                heading === "Opções do bot"
                  ? "Fechar opções"
                  : "Fechar painel de artefatos",
              )}
              onClick={onClose}
            >
              <X size={17} />
            </button>
          )}
        </header>
      )}
      <BotBoundary
        copy={{
          loading: "Carregando artefatos…",
          error: "Não foi possível abrir os artefatos.",
          empty: "Nenhum artefato compartilhado.",
        }}
        state={state}
        onRetry={onRetry}
        empty={!groups?.some((g) => g.files.length) && !children}
      >
        {groups && (
          <div className="ck-workspace-files team-files-list">
            {groups
              .filter((g) => g.files.length)
              .map((group) => (
                <div key={group.label}>
                  <h3>{trUI.sample(group.label)}</h3>
                  {group.files.map((file) => (
                    <button key={file.id} type="button" onClick={file.onOpen}>
                      {file.draft ? (
                        <FilePenLine size={18} />
                      ) : (
                        <FileText size={18} />
                      )}
                      <span>
                        {trUI.sample(file.title)}
                        <small>{trUI.sample(file.detail)}</small>
                      </span>
                      <ChevronRight size={15} />
                    </button>
                  ))}
                </div>
              ))}
          </div>
        )}
        {children}
      </BotBoundary>
    </section>
  );
}
function WorkspacePanelDemo({ presentation, state, onRetry }: BotBaseProps) {
  const trUI = useKitCopy();
  const [view, show] = useState(
    presentation === "focus"
      ? "compare"
      : presentation === "compact"
        ? "read"
        : "list",
  );
  const [value, edit] = useState(
    "Quatro famílias partiram às 6h40, na maré baixa.",
  );
  const groups = [
    {
      label: "Área de trabalho",
      files: [
        {
          id: "copy",
          title: "Antes que a maré suba",
          detail: "Abertura · v2",
          onOpen: () => show("read"),
        },
      ],
    },
    {
      label: "Da conversa em #fechamento",
      files: [
        {
          id: "diff",
          title: "Revisão da abertura",
          detail: "Vulto · v1 e v2",
          draft: true,
          onOpen: () => show("compare"),
        },
      ],
    },
  ];
  return (
    <WorkspacePanel
      state={state}
      onRetry={onRetry}
      groups={view === "list" ? groups : undefined}
      onBack={view === "list" ? undefined : () => show("list")}
    >
      {view !== "list" && (
        <div className="ck-workspace-paper">
          <h3>{trUI("Antes que a maré suba")}</h3>
          {view === "read" ? (
            <p>{value}</p>
          ) : (
            <ArtifactDiff
              previous={{
                name: "v1",
                content:
                  "Quatro famílias partiram do cais de origem às 6h40, na maré baixa.",
              }}
              current={{ name: "v2", content: value }}
              editing={view === "edit"}
              onChange={edit}
            />
          )}
          <button
            type="button"
            onClick={() =>
              show(
                view === "read"
                  ? "compare"
                  : view === "compare"
                    ? "edit"
                    : "read",
              )
            }
          >
            {trUI.label(
              view === "read"
                ? "Comparar versões"
                : view === "compare"
                  ? "Editar"
                  : "Concluir edição",
            )}
          </button>
        </div>
      )}
    </WorkspacePanel>
  );
}
