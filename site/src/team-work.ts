import type {
  BotDialogMessage,
  BotWorkItem,
  PersistentBot,
} from "@companion-kit/react";
import { gemma } from "./local-ai";

export function identity(bot: PersistentBot) {
  return [
    `Você é ${bot.name}, da equipe de ${bot.role}. Responda em português, em até três frases, sem inventar fatos ou executar ações.`,
    bot.soul,
    bot.instructions ?? bot.description,
    "Habilidades habilitadas: " + bot.skills.join(", "),
    bot.commands?.length
      ? "Comandos disponíveis: " + bot.commands.join(", ")
      : "",
  ]
    .filter(Boolean)
    .join("\n");
}
export async function generate(
  prompt: string,
  simulation: string,
  signal: AbortSignal,
) {
  if (!gemma) return simulation;
  const res = await fetch("/api/local-ai", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "x-companion-question": "focused",
    },
    body: JSON.stringify({ messages: [{ role: "user", content: prompt }] }),
    signal: AbortSignal.any([signal, AbortSignal.timeout(60000)]),
  });
  if (!res.ok || res.headers.get("content-type")?.includes("text/html"))
    throw Error("Gemma indisponível");
  const value = (await res.text()).trim().replace(/\*\*([^*]+)\*\*/g, "$1");
  if (!value) throw Error("Resposta vazia");
  return value;
}

export function conversationWork(
  msgs: Record<string, BotDialogMessage[]>,
  bots: PersistentBot[],
): BotWorkItem[] {
  return Object.entries(msgs)
    .flatMap(([thread, rows]) =>
      rows.flatMap((row): BotWorkItem[] => {
        const task = row.task;
        if (!task) return [];
        const result = rows.find((m) => m.id === task.id);
        return [
          {
            id: thread + "/" + row.id,
            botId: result?.authorId ?? task.to,
            title: task.text,
            detail:
              task.reason ||
              (task.result && task.mode === "consult"
                ? "Parecer de " +
                  (bots.find((b) => b.id === task.to)?.name ??
                    "participante anterior") +
                  " · " +
                  task.result
                : task.result) ||
              (task.mode === "consult"
                ? "Parecer solicitado"
                : "Tarefa transferida"),
            time: result?.time ?? row.time ?? "Agora",
            artifact: result?.artifact,
            status: task.status === "running" ? "active" : task.status,
            linked: true,
          },
        ];
      }),
    )
    .reverse();
}

export function recoverInterrupted(msgs: Record<string, BotDialogMessage[]>) {
  for (const rows of Object.values(msgs))
    for (const row of rows)
      if (row.task?.status === "running") {
        row.task = {
          ...row.task,
          status: "paused",
          reason: "A página foi recarregada antes da resposta.",
        };
      }
}

// Only rows from the current conversation are eligible. Never serialize a bot's
// private memory, an attachment body or an unrelated direct message here.
export function threadContext(
  rows: BotDialogMessage[],
  bots: PersistentBot[],
  quote?: string,
) {
  const name = (id: string) =>
    id === "user"
      ? "Você"
      : (bots.find((b) => b.id === id)?.name ?? "Participante anterior");
  const recent = new Set(rows.slice(-6));
  // Retain the most recent decision even after ordinary messages push it out of view.
  const last = [...rows].reverse().find((m) => m.task?.status === "done");
  if (last) {
    recent.add(last);
    const summary = rows.find((m) => m.id === last.task?.id);
    if (summary) recent.add(summary);
  }
  const selected = rows.find((m) => m.id === quote);
  if (selected) recent.add(selected);
  const history = rows
    .filter((m) => recent.has(m))
    .map((m) => {
      const task = m.task;
      const result = task?.result;
      const lines = [name(m.authorId) + ": " + m.text.slice(0, 500)];
      if (task && task.status !== "cancelled") {
        if (task.text !== m.text)
          lines.push(
            "Pedido para " + name(task.to) + ": " + task.text.slice(0, 320),
          );
        // Also covers saved conversations written before replies became visible.
        if (
          result &&
          ![...recent].some((r) => r.authorId === task.to && r.text === result)
        )
          lines.push(name(task.to) + ": " + result.slice(0, 640));
      }
      return lines.join("\n");
    });
  return { text: history.join("\n"), count: history.length };
}

// Simulated work starts after the 09:17 opening exchange, regardless of the
// host clock. A single event may contain several messages in the same minute.
export function sceneTime(rows: BotDialogMessage[] | undefined) {
  const last = rows?.at(-1)?.time ?? "";
  const [hour, minute] = /^([01]\d|2[0-3]):[0-5]\d$/.test(last)
    ? last.split(":").map(Number)
    : [0, 0];
  const next = Math.min(1439, Math.max(560, hour * 60 + minute + 1));
  return (
    String(Math.floor(next / 60)).padStart(2, "0") +
    ":" +
    String(next % 60).padStart(2, "0")
  );
}
