import { useKitCopy } from "@companion-kit/react";
import { useRef, useState } from "react";
import { ArrowUpRight, Play, Pause, ListChecks } from "lucide-react";
import {
  BotCollaboration,
  BotIntervention,
  BotMemoryCapture,
  BotPermissionMatrix,
  BotRoutineTimeline,
  BotRoutines,
  ChoicePicker,
  type BotPermissionRow,
  type BotRoutine,
  type BotRoutineRun,
  type BotTaskAction,
  type PersistentBot,
} from "@companion-kit/react";
import type { TeamState } from "./team-demo";
import { conversationWork } from "./team-work";
import "./team-operations.css";

type Props = {
  s: TeamState;
  update: (patch: Partial<TeamState>) => void;
  launch: boolean;
  view:
    "collaboration" | "intervention" | "timeline" | "permissions" | "capture";
  presentation: "full" | "compact" | "focus";
  open: (id: string) => void;
  onRun: (routine: BotRoutine) => Promise<void>;
  jump: (origin: string, owner: string, message?: string) => void;
  onTaskAction: (
    origin: string,
    message: string,
    action: BotTaskAction,
  ) => Promise<void>;
};

function channelName(s: TeamState, launch: boolean, id: string) {
  return s.customChannels.find((c) => c.id === id)?.name;
}

function Contributions({ s, launch, presentation, open, jump }: Props) {
  const trUI = useKitCopy();
  const thread = s.shared ? s.channel : s.id;
  const origin =
    s.shared || s.msgs[thread]?.some((row) => row.task) ? thread : "room";
  const label = channelName(s, launch, origin);
  const name = (id: string) => s.bots.find((b) => b.id === id)?.name;
  const messages = s.msgs[origin];
  const published = new Set(messages.map((m) => m.id));
  const steps = messages.flatMap((row) => {
    const task = row.task;
    const result = [];
    if (name(row.authorId))
      result.push({
        botId: row.authorId,
        action: row.assignedTo
          ? "Atribuiu a " + (name(row.assignedTo) ?? "participante anterior")
          : (row.workLabel ??
            row.artifact?.title ??
            (row.replyTo ? "Respondeu na conversa" : "Enviou uma mensagem")),
        detail: row.text,
      });
    if (task) {
      result.push({
        botId: task.from,
        action:
          (task.mode === "consult" ? "Pediu parecer a " : "Transferiu para ") +
          (name(task.to) ?? "participante anterior"),
        detail: task.text,
      });
      if (
        task.status !== "done" ||
        (task.mode === "consult" &&
          task.result &&
          !published.has(task.id + "-opinion-" + task.to))
      )
        result.push({
          botId: task.to,
          action: {
            running: "Em andamento",
            failed: "A execução falhou",
            cancelled: "Tarefa cancelada",
            paused: "Tarefa pausada",
            done: "Entregou o parecer",
          }[task.status],
          detail: task.reason || task.result || task.text,
        });
    }
    return result;
  });
  return (
    <>
      <div className="team-op-line">
        <button type="button" onClick={() => jump(origin, s.id)}>
          {trUI.label(label ? "#" + label : "Conversa com " + name(origin))}{" "}
          <ArrowUpRight size={15} />
        </button>
      </div>
      {steps.length ? (
        <BotCollaboration
          bots={s.bots}
          presentation={presentation}
          steps={steps}
          onBotChange={open}
        />
      ) : (
        <p>{trUI("Nenhum bot respondeu neste canal ainda.")}</p>
      )}
    </>
  );
}

function Intervene({ s, presentation, update, onTaskAction, jump }: Props) {
  const trUI = useKitCopy();
  const [selection, select] = useState("");
  const [notice, announce] = useState("");
  const work = [...conversationWork(s.msgs, s.bots), ...s.tasks].filter(
    (t) =>
      !t.channelManaged &&
      ["active", "paused", "queued", "failed"].includes(t.status),
  );
  const row = work.find((t) => t.id === selection) ?? work[0];
  if (!row)
    return (
      <p role="status">
        {trUI.sample(notice || "Nenhuma tarefa em andamento.")}
      </p>
    );
  const [origin, id] = row.id.split("/");
  const owner = s.bots.find((b) => b.id === row.botId);
  if (!owner) return <p>{trUI("O responsável saiu da equipe.")}</p>;
  function change(action: "pause" | "stop" | "resume" | "redirect", text = "") {
    if (row.linked) {
      void onTaskAction(
        origin,
        id,
        action === "redirect"
          ? { type: "reassign", to: row.botId, text }
          : { type: action === "stop" ? "cancel" : action },
      );
    } else {
      update({
        tasks: s.tasks.map((t) =>
          t.id !== row.id
            ? t
            : {
                ...t,
                status:
                  action === "stop"
                    ? "cancelled"
                    : action === "pause"
                      ? "paused"
                      : "active",
                detail:
                  action === "redirect"
                    ? text
                    : action === "stop"
                      ? "Encerrada por você. " + t.detail
                      : t.detail,
              },
        ),
      });
    }
    announce(action === "stop" ? "Tarefa encerrada · " + row.title : "");
  }
  return (
    <>
      {notice && <p role="status">{trUI.sample(notice)}</p>}
      <div className="team-op-line">
        <ChoicePicker
          title={trUI("Selecionar tarefa")}
          glyph={ListChecks}
          value={row.id}
          fallback={work.map((t) => ({
            id: t.id,
            label: t.title,
            description: s.bots.find((b) => b.id === t.botId)?.name,
          }))}
          onSelect={(id) => {
            select(id);
            announce("");
          }}
        />
        <button
          type="button"
          onClick={() =>
            jump(
              origin,
              row.botId,
              row.linked ? id : s.msgs[origin]?.[id === "review" ? 1 : 0]?.id,
            )
          }
        >
          {trUI("Ver conversa")} <ArrowUpRight size={15} />
        </button>
      </div>
      {row.status === "active" ? (
        <BotIntervention
          key={row.id}
          bots={s.bots}
          botId={row.botId}
          task={row.title}
          presentation={presentation}
          onIntervene={change}
        />
      ) : (
        <div className="team-op-line">
          <strong role="status">
            {trUI.sample(owner.name)} ·{" "}
            {trUI.label(
              row.status === "failed"
                ? "Falhou"
                : row.status === "queued"
                  ? "Na fila"
                  : "Em pausa",
            )}
          </strong>
          <button type="button" onClick={() => change("resume")}>
            <Play size={15} />
            {trUI.label(
              row.status === "failed"
                ? "Tentar novamente"
                : row.status === "queued"
                  ? "Iniciar"
                  : "Retomar",
            )}
          </button>
        </div>
      )}
      {row.detail && row.detail !== row.title && (
        <details>
          <summary>{trUI("Detalhes da tarefa")}</summary>
          <p>{trUI.sample(row.detail)}</p>
        </details>
      )}
    </>
  );
}

function Timeline({ s, presentation, jump, update, onRun }: Props) {
  const trUI = useKitCopy();
  const [selected, choose] = useState("");
  const routine = s.routines.find((r) => r.id === selected);
  const detail = useRef<HTMLDivElement>(null);
  function showRoutine(id: string) {
    choose(id);
    requestAnimationFrame(() => {
      detail.current?.focus({ preventScroll: true });
      detail.current?.scrollIntoView({ block: "nearest" });
    });
  }
  const runs: (BotRoutineRun & { routine?: string; message?: string })[] = [
    ...s.notices
      .filter((n) => n.kind === "routine")
      .reverse()
      .map((n) => {
        const message = n.id.split("/")[1];
        return {
          botId: n.botId,
          time: s.msgs[n.botId]?.find((m) => m.id === message)?.time || n.time,
          title: n.title,
          result: n.detail,
          message,
        };
      }),
    ...s.routines
      .filter((r) => !r.paused)
      .map((r) => ({
        botId: r.botId,
        time: r.nextRun || r.trigger,
        title: r.title,
        result: r.instruction,
        upcoming: true,
        routine: r.id,
      })),
  ];
  return (
    <>
      <p>
        {trUI(
          "Os horários são simulados. Abra uma rotina para executá-la nesta demo.",
        )}
      </p>
      {runs.length > 0 && (
        <BotRoutineTimeline
          bots={s.bots}
          presentation={presentation}
          runs={runs}
          onOpenRun={(run) => {
            const item = runs.find((t) => t === run);
            if (item?.routine) showRoutine(item.routine);
            else jump(run.botId, run.botId, item?.message);
          }}
        />
      )}
      {s.routines
        .filter((r) => r.paused)
        .map((r) => (
          <div key={r.id} className="team-op-line">
            <button type="button" onClick={() => showRoutine(r.id)}>
              <Pause size={15} />
              {trUI.sample(r.title)} ·{" "}
              {s.bots.find((b) => b.id === r.botId)?.name} {trUI("· Pausada")}
            </button>
          </div>
        ))}
      {routine && (
        <div
          ref={detail}
          tabIndex={-1}
          role="region"
          aria-label={
            "Rotina de " + s.bots.find((b) => b.id === routine.botId)?.name
          }
        >
          <BotRoutines
            key={routine.id}
            bots={s.bots}
            botId={routine.botId}
            presentation={presentation}
            routines={[routine]}
            onRun={onRun}
            onRoutinesChange={([next]) =>
              update({
                routines: s.routines.map((r) => (r.id === next.id ? next : r)),
              })
            }
          />
        </div>
      )}
    </>
  );
}

function Permissions({ s, launch, presentation, update }: Props) {
  const trUI = useKitCopy();
  const bot = s.bots.find((b) => b.id === s.id)!;
  const ask = s.connections[bot.id] === false && s.askSource[bot.id];
  const rows: BotPermissionRow[] = [
    {
      tool: "Arquivos",
      detail: launch ? "Ler o relatório de testes" : "Ler o caderno de campo",
      mode: ask ? "ask" : s.connections[bot.id] === false ? "deny" : "allow",
    },
    {
      tool: "Entregas",
      detail: "Publicar em #" + channelName(s, launch, "room"),
      mode:
        bot.autonomy === "draft"
          ? "deny"
          : bot.autonomy === "auto"
            ? "allow"
            : "ask",
    },
  ];
  function apply([source, delivery]: BotPermissionRow[]) {
    const autonomy = { allow: "auto", deny: "draft", ask: "ask" } as const;
    update({
      askSource: { ...s.askSource, [bot.id]: source.mode === "ask" },
      connections: { ...s.connections, [bot.id]: source.mode === "allow" },
      bots: s.bots.map((b) =>
        b.id === bot.id ? { ...b, autonomy: autonomy[delivery.mode] } : b,
      ),
    });
  }
  return (
    <>
      <BotPermissionMatrix
        key={s.id}
        bots={s.bots}
        botId={bot.id}
        presentation={presentation}
        rows={rows}
        onRowsChange={apply}
      />
      {ask && (
        <div className="team-op-line">
          <span>
            {trUI("Reconectar a fonte para")} {trUI.sample(bot.name)}?
          </span>
          <button
            type="button"
            onClick={() => apply([{ ...rows[0], mode: "deny" }, rows[1]])}
          >
            {trUI("Manter bloqueada")}
          </button>
          <button
            type="button"
            onClick={() => apply([{ ...rows[0], mode: "allow" }, rows[1]])}
          >
            {trUI("Reconectar")}
          </button>
        </div>
      )}
      <p role="status">
        {trUI.sample(bot.name)}{" "}
        {trUI.label(
          rows[0].mode === "allow"
            ? "pode consultar a fonte."
            : "está sem acesso à fonte.",
        )}{" "}
        {trUI.label(
          bot.autonomy === "draft"
            ? "As entregas ficam como rascunhos privados."
            : bot.autonomy === "ask"
              ? "Cada entrega exige sua confirmação."
              : "As entregas podem ser publicadas sem confirmação.",
        )}
      </p>
    </>
  );
}

function Capture({ s, launch, presentation, update, jump }: Props) {
  const trUI = useKitCopy();
  const bot = s.bots.find((b) => b.id === s.id)!;
  const thread = s.shared ? s.channel : s.id;
  const label = channelName(s, launch, thread);
  const choices = s.msgs[thread]
    .filter((m) => m.text.trim() && !m.event)
    .reverse();
  const [selection, select] = useState("");
  const message = choices.find((m) => m.id === selection) ?? choices[0];
  if (!message)
    return (
      <p>
        {trUI("Envie uma mensagem para guardar uma memória desta conversa.")}
      </p>
    );
  const author = (id: string) =>
    id === "user" ? "Você" : (s.bots.find((b) => b.id === id)?.name ?? "Bot");
  const source = label ? "#" + label : "Conversa com " + bot.name;
  const onUpdateBot = (next: PersistentBot) =>
    update({ bots: s.bots.map((b) => (b.id === next.id ? next : b)) });
  return (
    <>
      <div className="team-op-line">
        {choices.length > 1 && (
          <ChoicePicker
            title={trUI("Mensagem de origem")}
            glyph={ListChecks}
            value={message.id}
            fallback={choices.map((m) => ({
              id: m.id,
              label: author(m.authorId) + (m.time ? " · " + m.time : ""),
              description: m.text.slice(0, 120),
            }))}
            onSelect={select}
          />
        )}
        <button type="button" onClick={() => jump(thread, s.id, message.id)}>
          {trUI("Ver mensagem")} <ArrowUpRight size={15} />
        </button>
      </div>
      <BotMemoryCapture
        key={message.id}
        bots={s.bots}
        botId={s.id}
        presentation={presentation}
        suggestion={message.text}
        source={source}
        onUpdateBot={onUpdateBot}
      />
    </>
  );
}

export function TeamOperations(props: Props) {
  const View = {
    collaboration: Contributions,
    intervention: Intervene,
    timeline: Timeline,
    permissions: Permissions,
    capture: Capture,
  }[props.view];
  return (
    <div className="team-operations">
      <View {...props} />
    </div>
  );
}
