import type {
  BotAdminItem,
  BotAdminProps,
  PersistentBot,
  BotDialogMessage,
  BotNotice,
  BotRoutine,
  BotWorkItem,
} from "@companion-kit/react";
import type { TeamState } from "./team-demo";

export type Channel = {
  id: string;
  name: string;
  description: string;
  memberIds: string[];
};
export type Stored = {
  id: string;
  name: string;
  kind: "channel" | "bot";
  disabled: boolean;
  bot?: PersistentBot;
  channel?: Channel;
  messages: BotDialogMessage[];
  routines: BotRoutine[];
  tasks: BotWorkItem[];
  notices: BotNotice[];
  memberships: string[];
  section?: string;
  pin?: number;
};
export type Management = { action: BotAdminProps["action"]; id: string };
const normalize = (value: string) =>
  value
    .trim()
    .toLocaleLowerCase("pt-BR")
    .normalize("NFD")
    .replace(/\p{M}/gu, "");
export function target(s: TeamState, id: string): BotAdminItem | undefined {
  const b = s.bots.find((x) => x.id === id);
  const c = s.customChannels.find((x) => x.id === id);
  const v = s.vault.find((x) => x.id === id);
  return b
    ? { kind: "bot", id, name: b.name }
    : c
      ? { kind: "channel", ...c }
      : v && { id, kind: v.kind, name: v.name };
}
export function cannotRemove(s: TeamState, id: string) {
  if (id === "room")
    return "Este é o canal de entrega da missão. Você pode editar o nome e os participantes.";
  if (s.vault.some((x) => x.id === id)) return;
  const lonely = s.customChannels.find(
    (c) => c.memberIds.length === 1 && c.memberIds.includes(id),
  );
  if (lonely)
    return (
      "Adicione outro participante em #" +
      lonely.name +
      " antes de retirar este bot."
    );
  if (s.bots.length === 1 && s.bots[0].id === id)
    return "Adicione outro bot antes de retirar o último responsável.";
  for (const [origin, rows] of Object.entries(s.msgs)) {
    const task = rows.find(
      (m) =>
        m.task &&
        [m.task.from, m.task.to, origin].includes(id) &&
        ["running", "failed", "paused"].includes(m.task.status),
    );
    if (task)
      return (
        "Há uma delegação pendente em " +
        (target(s, origin)?.name ?? "uma conversa") +
        ". Conclua, transfira ou cancele a tarefa na origem."
      );
  }
}
export function manageTeam(
  state: TeamState,
  { id, action }: Management,
  data: Parameters<BotAdminProps["onConfirm"]>[0],
  restore = false,
): TeamState | string {
  const item = target(state, id);
  if (!item) return "Esta conversa não está disponível.";
  const s = structuredClone(state);
  const b = s.bots.find((x) => x.id === id);
  const c = s.customChannels.find((x) => x.id === id);
  const v = s.vault.find((x) => x.id === id);
  const name = data.name?.trim().replace(/^#+/, "").trim();
  if (action === "edit" || action === "duplicate") {
    if (!name) return "Informe um nome.";
    if (
      [...s.bots, ...s.customChannels, ...s.vault].some(
        (x) =>
          (action === "duplicate" || x.id !== id) &&
          normalize(x.name) === normalize(name),
      )
    )
      return "Esse nome já está em uso. Confira também os arquivados.";
    if (action === "duplicate" && b) {
      const key = crypto.randomUUID();
      s.bots.push({
        ...b,
        id: key,
        name,
        memory: [],
        status: "available",
        autonomy: "ask",
        activity: "Nova conversa",
      });
      s.connections[key] = false;
      s.msgs[key] = [];
      s.id = key;
      s.shared = false;
      s.order.unshift(key);
    } else if (c) {
      const members = s.bots
        .filter((x) => data.memberIds?.includes(x.id))
        .map((x) => x.id);
      if (!members.length) return "Escolha pelo menos um participante ativo.";
      if (
        s.msgs[id].some(
          (m) =>
            m.task &&
            ["running", "paused", "failed"].includes(m.task.status) &&
            [m.task.from, m.task.to].some((a) => !members.includes(a)),
        )
      )
        return "Resolva a delegação pendente antes de retirar seus participantes.";
      if (
        id === "room" &&
        s.mission &&
        !s.mission.outcome &&
        !members.includes(s.mission.owner ?? "rele")
      )
        return "Conclua a missão antes de retirar o responsável pelo roteiro.";
      c.name = name;
      c.description = data.description?.trim() || "Canal da equipe";
      c.memberIds = members;
      if (!members.includes(s.recipients[id])) s.recipients[id] = members[0];
      s.channel = id;
      s.shared = true;
      s.id = s.recipients[id];
    }
    return s;
  }
  if (restore && v) {
    if (v.bot) {
      s.bots.push(v.bot);
      s.id = id;
      s.shared = false;
      for (const ch of s.customChannels)
        if (v.memberships.includes(ch.id) && !ch.memberIds.includes(id))
          ch.memberIds.push(id);
    } else if (v.channel) {
      const members = v.channel.memberIds.filter((mid) =>
        s.bots.some((bot) => bot.id === mid),
      );
      if (!members.length)
        return "Restaure ou reative um participante deste canal primeiro.";
      s.customChannels.push({ ...v.channel, memberIds: members });
      s.channel = id;
      s.shared = true;
      s.id = members[0];
    }
    const group = s.organization.groups.find((g) => g.id === v.section);
    if (
      !v.disabled &&
      group &&
      !s.organization.groups.some((g) => g.botIds.includes(id))
    )
      group.botIds.push(id);
    if (
      !v.disabled &&
      v.pin != null &&
      v.pin >= 0 &&
      !s.organization.pinned.includes(id)
    )
      s.organization.pinned.splice(v.pin, 0, id);
    s.vault = s.vault.filter((x) => x.id !== id);
    s.msgs[id] = v.messages;
    s.routines.push(...v.routines);
    s.tasks.push(...v.tasks);
    s.notices.push(...v.notices);
    s.order.unshift(id);
    return s;
  }
  const reason = cannotRemove(s, id);
  if (reason) return reason;
  if (v && action === "archive") {
    v.disabled = false;
    v.section = s.organization.groups.find((g) => g.botIds.includes(id))?.id;
    v.pin = s.organization.pinned.indexOf(id);
  }
  if (!v) {
    const owns = (x: { id: string; botId: string }) =>
      x.id.startsWith(id + "/") || x.botId === id;
    const jobs = s.tasks.filter(owns);
    const transferable = jobs.filter(
      (t) =>
        !t.id.startsWith(id + "/") &&
        t.status !== "done" &&
        t.status !== "cancelled",
    );
    const successor = s.customChannels
      .find((x) => x.id === "room")!
      .memberIds.find((x) => x !== id)!;
    const suspended: Stored = {
      id,
      name: item.name,
      kind: item.kind,
      disabled: action === "disable",
      section: s.organization.groups.find((g) => g.botIds.includes(id))?.id,
      pin: s.organization.pinned.indexOf(id),
      bot: b,
      channel: c,
      messages: s.msgs[id],
      memberships: s.customChannels
        .filter((x) => x.memberIds.includes(id))
        .map((x) => x.id),
      tasks: jobs.filter((t) => !transferable.includes(t)),
      routines: s.routines
        .filter((r) => r.botId === id)
        .map((r) => ({ ...r, paused: true })),
      notices: s.notices.filter(owns),
    };
    if (action !== "delete") s.vault.push(suspended);
    s.tasks = s.tasks
      .filter((x) => !owns(x))
      .concat(
        transferable.map((t) => ({
          ...t,
          botId: successor,
          status: "paused" as const,
          detail: "Transferida de " + item.name + ". " + t.detail,
        })),
      );
    s.routines = s.routines.filter((x) => x.botId !== id);
    s.notices = s.notices.filter((x) => !owns(x));
    s.customChannels = s.customChannels
      .filter((x) => x.id !== id)
      .map((x) => ({ ...x, memberIds: x.memberIds.filter((m) => m !== id) }));
    s.bots = s.bots.filter((x) => x.id !== id);
    delete s.msgs[id];
    if (s.id === id || s.channel === id) {
      s.id = successor;
      s.shared = false;
      s.channel = "room";
    }
    if (s.shared) {
      const active = s.customChannels.find((x) => x.id === s.channel)!;
      if (!active.memberIds.includes(s.id)) s.id = active.memberIds[0];
    }
    if (
      b &&
      s.mission &&
      !s.mission.outcome &&
      (s.mission.owner ?? "rele") === id
    )
      s.mission = undefined;
    for (const key of Object.keys(s.recipients))
      if (s.recipients[key] === id || key === id) delete s.recipients[key];
  }
  s.order = s.order.filter((x) => x !== id);
  if (action !== "disable") {
    const org = s.organization;
    org.groups.forEach((g) => (g.botIds = g.botIds.filter((x) => x !== id)));
    org.pinned = org.pinned.filter((x) => x !== id);
    org.directOrder = org.directOrder?.filter((x) => x !== id);
    org.channelOrder = org.channelOrder?.filter((x) => x !== id);
  }
  if (action === "delete") {
    s.vault = s.vault.filter((x) => x.id !== id);
    for (const x of s.vault) {
      x.memberships = x.memberships.filter((k) => k !== id);
      if (x.channel)
        x.channel.memberIds = x.channel.memberIds.filter((k) => k !== id);
      x.notices = x.notices.filter(
        (n) => n.botId !== id && !n.id.startsWith(id + "/"),
      );
      x.tasks = x.tasks.filter(
        (t) => t.botId !== id && !t.id.startsWith(id + "/"),
      );
    }
    for (const m of v?.messages ?? state.msgs[id] ?? []) delete s.edits[m.id];
    for (const map of [
      s.drafts,
      s.deliveries,
      s.connections,
      s.askSource,
      s.read,
    ])
      delete map[id];
  }
  return s;
}
