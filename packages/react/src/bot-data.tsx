"use client";
import { useKitCopy } from "./locale";
import type { ReactNode } from "react";
import { Inbox, RotateCcw, Unplug } from "lucide-react";
import type { CharacterId } from "./characters";
import "./bot-data.css";
export interface PersistentBot {
  id: string;
  name: string;
  character: CharacterId;
  role: string;
  /** Public directory bio. Keep behavior and private memory out of this field. */
  description: string;
  instructions?: string;
  /** Optional identity document supplied by the host. */
  soul?: string;
  commands?: string[];
  disabledSkills?: string[];
  model?: string;
  status: "available" | "busy" | "away";
  activity: string;
  skills: string[];
  memory: string[];
  autonomy: "ask" | "draft" | "auto";
}
export interface BotBaseProps {
  /** Opt into the catalog fixtures. Host data always takes precedence. */
  demo?: boolean;
  bots?: PersistentBot[];
  botId?: string;
  onBotChange?: (id: string) => void;
  onUpdateBot?: (bot: PersistentBot) => void;
  presentation?: "full" | "compact" | "focus";
  state?: "ready" | "loading" | "empty" | "error";
  onRetry?: () => void;
}
const noBots: PersistentBot[] = [];
export function botTeam({ bots, demo }: Pick<BotBaseProps, "bots" | "demo">) {
  return bots ?? (demo ? demoBots : noBots);
}
export const demoBots: PersistentBot[] = [
  {
    id: "rele",
    name: "Relé",
    character: "bot",
    role: "Pesquisa",
    instructions:
      "Identifique a fonte de cada afirmação. Separe observações diretas de depoimentos e sinalize divergências antes de concluir.",
    commands: ["/fontes"],
    status: "available",
    activity: "Conferiu as entrevistas",
    description: "Organiza relatos de campo e indica a origem de cada citação.",
    skills: ["Entrevistas", "Fontes", "Síntese"],
    memory: [
      "Separar falas de observações de campo.",
      "Manter os nomes das famílias em sigilo.",
    ],
    autonomy: "ask",
  },
  {
    id: "nadir",
    name: "Nadir",
    character: "orb",
    role: "Análise",
    instructions:
      "Compare os relatos com os registros de campo. Mostre as lacunas e indique o grau de certeza de cada conclusão.",
    commands: ["/comparar"],
    status: "busy",
    activity: "Cruzando os registros de maré",
    description: "Compara as fontes e aponta onde ainda falta evidência.",
    skills: ["Indicadores", "Comparação", "Revisão"],
    memory: ["Comparar apenas períodos equivalentes."],
    autonomy: "draft",
  },
  {
    id: "vulto",
    name: "Vulto",
    character: "ghost",
    role: "Redação",
    instructions:
      "Escreva uma abertura curta. Preserve o sentido das falas e mantenha apenas citações confirmadas.",
    commands: ["/revisar"],
    status: "away",
    activity: "Última revisão às 14h",
    description: "Prepara aberturas e revisa o texto antes do fechamento.",
    skills: ["Edição", "Títulos", "Tom de voz"],
    memory: ["Abrir com uma cena curta.", "Evitar jargão técnico."],
    autonomy: "draft",
  },
];
export function BotBoundary({
  state,
  onRetry,
  empty,
  copy,
  children,
}: Pick<BotBaseProps, "state" | "onRetry"> & {
  empty: boolean;
  copy?: { loading: string; error: string; empty: string };
  children: ReactNode;
}) {
  const trUI = useKitCopy();
  if (state === "loading")
    return (
      <div className="ck-bot ck-bot-fallback" role="status" aria-busy="true">
        <span className="ck-bot-lines" />
        {trUI.sample(copy?.loading ?? "Carregando equipe…")}
      </div>
    );
  if (state === "error")
    return (
      <div className="ck-bot ck-bot-fallback" role="alert">
        <Unplug size={22} />
        {trUI.sample(copy?.error ?? "Não foi possível consultar a equipe.")}
        {onRetry && (
          <button type="button" onClick={onRetry}>
            <RotateCcw size={15} />
            {trUI("Tentar novamente")}
          </button>
        )}
      </div>
    );
  if (state === "empty" || empty)
    return (
      <div className="ck-bot ck-bot-fallback" role="status">
        <Inbox size={24} />
        {trUI.sample(copy?.empty ?? "Nenhum bot nesta equipe.")}
      </div>
    );
  return <>{children}</>;
}
