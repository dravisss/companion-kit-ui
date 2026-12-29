import {
  Ban,
  Circle,
  CircleAlert,
  CircleCheck,
  CircleDashed,
  CircleDot,
  CirclePause,
  type LucideIcon,
} from "lucide-react";

export type WorkStatus =
  | "blocked"
  | "failed"
  | "paused"
  | "review"
  | "active"
  | "queued"
  | "done"
  | "cancelled";

type Stage = {
  name: string;
  icon: LucideIcon;
  group: "attention" | "pending" | "closed";
  advance?: { label: string; next: WorkStatus };
};

export const stage: Record<WorkStatus, Stage> = {
  blocked: { name: "Bloqueada", icon: CirclePause, group: "attention" },
  failed: {
    name: "Falhou",
    icon: CircleAlert,
    group: "attention",
    advance: { label: "Tentar novamente", next: "active" },
  },
  paused: {
    name: "Pausada",
    icon: CirclePause,
    group: "attention",
    advance: { label: "Retomar", next: "active" },
  },
  review: {
    name: "Em revisão",
    icon: CircleDot,
    group: "attention",
    advance: { label: "Aprovar", next: "done" },
  },
  active: {
    name: "Em andamento",
    icon: CircleDashed,
    group: "pending",
    advance: { label: "Pedir revisão", next: "review" },
  },
  queued: {
    name: "Na fila",
    icon: Circle,
    group: "pending",
    advance: { label: "Iniciar", next: "active" },
  },
  done: {
    name: "Concluída",
    icon: CircleCheck,
    group: "closed",
    advance: { label: "Reabrir", next: "queued" },
  },
  cancelled: { name: "Cancelada", icon: Ban, group: "closed" },
};

// A conversation owns the execution of a linked task, including retry.
export function localAdvance(item: {
  status: WorkStatus;
  linked?: boolean;
  channelManaged?: boolean;
}) {
  return item.linked || item.channelManaged
    ? undefined
    : stage[item.status].advance;
}
