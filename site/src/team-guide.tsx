import { useKitCopy } from "@companion-kit/react";
import type { TeamState } from "./team-demo";
import { ArrowRight, Check, X } from "lucide-react";
import type { BotDialogMessage } from "@companion-kit/react";

export type CaseProgress = {
  start: number;
  owner?: string;
  source?: boolean;
  reviewed?: string;
  outcome?: "private" | "published";
};

// Read the actual thread. Opening a page or changing views cannot complete work.
export function caseStatus(progress: CaseProgress, rows: BotDialogMessage[]) {
  const recent = rows.slice(progress.start);
  const reply = [...recent]
    .reverse()
    .find((m) => m.authorId !== "user" && m.contextSummary && !m.artifact);
  const assignments = recent.filter((m) => m.task);
  const task =
    assignments.find((m) => m.task?.status === "done") ?? assignments.at(-1);
  const report =
    task?.task?.status === "done"
      ? recent.find((m) => m.id === task.task?.id)
      : undefined;
  const step = progress.outcome
    ? 5
    : !progress.source
      ? 0
      : !reply
        ? 1
        : !report
          ? 2
          : report.id !== progress.reviewed
            ? 3
            : 4;
  return { step, task, report, reply };
}

export function Guide({
  step,
  title,
  detail,
  action,
  onAction,
  exit,
}: {
  step: number;
  title: string;
  detail: string;
  action?: string;
  onAction: () => void;
  exit: () => void;
}) {
  const trUI = useKitCopy();
  return (
    <section
      className="team-guide"
      aria-label={trUI("Missão guiada")}
      data-step={step + 1}
    >
      <div
        className="case-progress"
        aria-label={trUI.label(
          step === 5 ? "Concluída" : `Etapa ${step + 1} de 5`,
        )}
      >
        {step === 5 ? <Check size={16} /> : <>{step + 1} / 5</>}
      </div>
      <div className="tg-copy" aria-live="polite">
        <strong>{trUI.sample(title)}</strong>
        <span>{trUI.sample(detail)}</span>
      </div>
      {action && (
        <button className="tg-next" onClick={onAction}>
          {trUI.sample(action)}
          <ArrowRight size={14} />
        </button>
      )}
      <button
        className="case-close"
        onClick={exit}
        aria-label={trUI("Fechar roteiro")}
        title={trUI("Fechar roteiro")}
      >
        <X size={16} />
      </button>
    </section>
  );
}

export function SetupGuide({
  s,
  small,
  exit,
  create,
  open,
}: {
  s: TeamState;
  small: boolean;
  exit: () => void;
  create: () => void;
  open: (id: string) => void;
}) {
  const trUI = useKitCopy();
  const bot = s.bots.find((b) => b.id === s.trainingBot);
  const pinned = bot && s.organization.pinned.includes(bot.id);
  const rooms = s.customChannels.filter(
    (c) =>
      c.id !== "room" &&
      c.id !== "field" &&
      c.memberIds.includes(bot?.id ?? "") &&
      c.memberIds.length > 1,
  );
  const grouped = rooms.find((c) =>
    s.organization.groups.some(
      (g) => g.botIds.includes(c.id) && g.botIds.includes(bot?.id ?? ""),
    ),
  );
  const room = grouped ?? rooms[0];
  const done =
    grouped && s.msgs[grouped.id]?.some((m) => m.authorId === "user");
  const step = !bot
    ? 0
    : !pinned
      ? 1
      : !room
        ? 2
        : !grouped
          ? 3
          : !done
            ? 4
            : 5;
  const sidebar = small ? "Abra o seletor de conversas. " : "";
  const [title, detail, action] = [
    [
      "Monte sua equipe",
      "Use + para criar um bot ou abra … em um perfil e escolha Duplicar.",
      "Criar bot",
    ],
    [
      "Fixe " + bot?.name,
      sidebar +
        "Escolha … e Fixar na linha do bot. O avatar vira um atalho no topo.",
    ],
    [
      "Crie um canal de trabalho",
      sidebar +
        "Em +, escolha Novo canal. Inclua " +
        bot?.name +
        " e mais um colega.",
    ],
    [
      "Organize a equipe",
      sidebar +
        "Use + e Nova seção. Marque " +
        bot?.name +
        " e #" +
        room?.name +
        " juntos ou mova os dois para a mesma seção.",
    ],
    [
      "Escreva em #" + room?.name,
      "Combine quem faz o quê em uma mensagem.",
      "Abrir canal",
    ],
    [
      "Equipe montada",
      "A conversa, a seção e o atalho ficam salvos neste navegador.",
      "Concluir",
    ],
  ][step];
  return (
    <Guide
      step={step}
      title={trUI.label(title)}
      detail={detail}
      action={action}
      onAction={step === 0 ? create : step === 4 ? () => open(room.id) : exit}
      exit={exit}
    />
  );
}
