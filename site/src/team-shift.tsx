import { useKitCopy } from "@companion-kit/react";
import {
  launchBriefs,
  editorialBriefs,
  deskCase,
  deskConversation,
} from "./team-briefs";
import { useState } from "react";
import {
  ArrowUpRight,
  Clock3,
  FastForward,
  ListChecks,
  Play,
  UsersRound,
} from "lucide-react";
import {
  BotBriefing,
  BotIntervention,
  ChoicePicker,
  type BotDialogMessage,
  type BotTaskAction,
  type BotWorkItem,
  type PersistentBot,
} from "@companion-kit/react";
import type { TeamState } from "./team-demo";
import { conversationWork } from "./team-work";
import "./team-shift.css";

type Scale = 0 | 30 | 100;
type Props = {
  s: TeamState;
  launch: boolean;
  scale: Scale;
  onScale: (scale: Scale) => void;
  update: (patch: Partial<TeamState>) => void;
  jump: (origin: string, owner: string, mid?: string) => void;
  onTaskAction: (
    origin: string,
    mid: string,
    action: BotTaskAction,
  ) => Promise<void>;
  onOpen: (item: BotWorkItem) => void;
};

const names = [
  "Alba",
  "Brisa",
  "Caio",
  "Duna",
  "Eco",
  "Faro",
  "Gaia",
  "Íris",
  "Jade",
  "Lia",
  "Maia",
  "Noé",
  "Onda",
  "Pico",
  "Rosa",
  "Sol",
  "Tejo",
  "Una",
  "Vega",
  "Zênite",
  "Juno",
];
const portraits: PersistentBot["character"][] = [
  "pebble",
  "orb",
  "ghost",
  "bot",
  "mushroom",
  "sprout",
];
/** Only called when creating a fresh, separately persisted practice workspace. */
export function seedShift(
  s: TeamState,
  launch: boolean,
  size: 30 | 100,
): TeamState {
  const data = structuredClone(s);
  const briefs = (launch ? launchBriefs : editorialBriefs).slice(
    0,
    size === 30 ? 5 : 13,
  );
  const topics = briefs.map(([area]) => area);
  const members = topics.map(() => [] as string[]);
  const titles = launch
    ? [
        "Análise",
        "Testes",
        "Engenharia",
        "Suporte",
        "Documentação",
        "Operações",
        "Produto",
        "Coordenação",
      ]
    : [
        "Apuração",
        "Pesquisa",
        "Edição",
        "Texto",
        "Revisão",
        "Produção",
        "Acervo",
        "Coordenação",
      ];
  const add = size - data.bots.length;
  for (let i = 0; i < add; i++) {
    const id = "shift-bot-" + (i + 1);
    const k = i % topics.length;
    const topic = topics[k];
    const rank = Math.floor(i / topics.length);
    const role = titles[rank % titles.length];
    const name = names[i % names.length] + " · " + topic;
    const exchanges = deskConversation(briefs[k], rank);
    const messages = exchanges.map((text, j) => ({
      id: id + "-" + j,
      authorId: j % 2 === 0 ? "user" : id,
      text,
      time: "08:" + String(1 + ((i * 7) % 20) + j * 3).padStart(2, "0"),
    }));
    members[k].push(id);
    data.bots.push({
      id,
      name,
      role,
      character: portraits[i % portraits.length],
      description: role + " · " + topic + ". " + briefs[k][1],
      instructions:
        "Responda como especialista em " +
        topic +
        ". Identifique dados sem confirmação e proponha um próximo passo.",
      skills: [topic, role],
      memory: [],
      autonomy: "ask",
      status: "available",
      activity: messages.at(-1)!.text,
    });
    data.msgs[id] = messages;
    data.read[id] = messages.at(-1)!.id;
  }
  topics.forEach((topic, k) => {
    const memberIds = members[k];
    if (!memberIds.length) return;
    const id = "shift-channel-" + k;
    const slug = topic
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .toLowerCase();
    const name =
      slug === "fechamento"
        ? "provas"
        : slug === "entrevistas"
          ? "consentimento"
          : slug;
    data.customChannels.push({
      id,
      name,
      memberIds,
      description: briefs[k][5],
    });
    const { turns, task } = deskCase(briefs[k]);
    const messages: BotDialogMessage[] = turns.map(
      ([who, text, quote, assign], j) => ({
        id: id + "-" + j,
        authorId: who === "user" ? "user" : memberIds[who],
        text,
        ...(quote !== undefined ? { replyTo: id + "-" + quote } : {}),
        ...(assign !== undefined ? { assignedTo: memberIds[assign] } : {}),
        time:
          "09:" +
          String(k + Math.floor((j * 4) / (turns.length - 1))).padStart(2, "0"),
      }),
    );
    data.msgs[id] = messages;
    data.read[id] = messages.at(k % 3 === 0 ? -3 : -1)!.id;
    data.organization.groups.push({
      id: "shift-section-" + k,
      name: topic,
      botIds: [id, ...memberIds],
    });
    const row = messages.at(-1)!;
    data.tasks.push({
      id: id + "/" + row.id,
      botId: row.authorId,
      time: row.time!,
      title: task,
      detail: row.text,
      status: k % 2 ? "queued" : "active",
    });
  });
  const room = data.customChannels.find((c) => c.id === "room");
  if (room) room.memberIds = data.bots.map((b) => b.id);
  data.order = [
    ...new Set([
      ...data.order,
      ...topics.map((_, k) => "shift-channel-" + k).reverse(),
    ]),
  ];
  return data;
}

const scenarios = {
  atlas: [
    [
      "Roteiro de reprodução",
      "A captura da entrada sem rede não inclui o estado inicial. Falta confirmar a conexão antes de abrir o app.",
    ],
    [
      "Aviso para o suporte",
      "O acesso sem rede e a restauração de sessão falharam no Android 14. A versão 2.4 continua bloqueada.",
    ],
    [
      "Registro da execução 248",
      "Conferi o relatório. Dos 20 testes, 18 passaram e dois falharam.",
    ],
  ],
  deriva: [
    [
      "Créditos das imagens",
      "Ainda falta confirmar se a legenda identifica uma das famílias. Retome a conferência antes de publicar.",
    ],
    [
      "Proposta de chamada",
      "Quatro famílias saíram de barco às 6h40, na maré baixa.",
    ],
    [
      "Conferência das fontes",
      "O diário comprova a saída dos barcos. As duas entrevistas devem permanecer anônimas.",
    ],
  ],
};

// Simulated time creates independent events. It never confirms an approval,
// changes an in-flight model request or publishes a private draft to a channel.
export function advanceShift(
  s: TeamState,
  launch: boolean,
): Partial<TeamState> {
  const people = s.bots.filter((b) => s.connections[b.id] !== false);
  if (!people.length) return {};
  const msgs = { ...s.msgs };
  const notices = [...s.notices];
  const tasks = [...s.tasks];
  const statuses = ["paused", "review", "done"] as const;
  const order = new Set<string>();
  const count = s.tasks.filter((t) => t.id.includes("/shift-event-")).length;
  const batch = crypto.randomUUID();
  scenarios[launch ? "atlas" : "deriva"].forEach(([title, detail], i) => {
    const botId = people[(count + i) % people.length].id;
    const mid = "shift-event-" + batch + "-" + i;
    const id = botId + "/" + mid;
    const time =
      String((10 + Math.floor(count / 3) * 2 + i) % 24).padStart(2, "0") +
      ":" +
      ["05", "10", "00"][i];
    const status = statuses[i];
    const artifact = i === 0 ? undefined : { title, body: detail };
    const text =
      i === 1
        ? "Confira esta proposta antes de aprovar o texto. A aprovação fica na equipe."
        : detail;
    const message: BotDialogMessage = {
      id: mid,
      authorId: botId,
      text,
      time,
      artifact,
    };
    msgs[botId] = [...(msgs[botId] ?? []), message];
    order.delete(botId);
    order.add(botId);
    tasks.unshift({ id, botId, title, detail, time, status, artifact });
    notices.unshift({
      id,
      botId,
      title,
      detail,
      time,
      kind: i === 1 ? "approval" : "update",
    });
  });
  return {
    msgs,
    notices,
    tasks,
    order: [
      ...Array.from(order).reverse(),
      ...s.order.filter((id) => !order.has(id)),
    ],
  };
}

export function TeamShift({
  s,
  launch,
  scale,
  onScale,
  update,
  jump,
  onTaskAction,
  onOpen,
}: Props) {
  const trUI = useKitCopy();
  const [selection, pick] = useState("");
  const [notice, announce] = useState("");
  const [mode, choose] = useState<"summary" | "intervene">("summary");
  const live = new Set(s.bots.map((b) => b.id));
  const rows = [...conversationWork(s.msgs, s.bots), ...s.tasks].filter((t) =>
    live.has(t.botId),
  );
  const available = rows.filter(
    (t) =>
      !t.channelManaged &&
      ["active", "paused", "queued", "failed"].includes(t.status),
  );
  const row = available.find((t) => t.id === selection) ?? available[0];
  const owner = s.bots.find((b) => b.id === row?.botId);
  const enabled = s.bots.some((b) => s.connections[b.id] !== false);
  const advance = () => {
    update(advanceShift(s, launch));
    choose("summary");
    announce(
      "Duas horas depois · uma pausa, uma revisão e uma entrega. Confira as conversas e a Entrada.",
    );
  };
  function edit(updated: BotWorkItem[]) {
    const byId = new Map(updated.map((t) => [t.id, t]));
    const previous = new Map(rows.map((t) => [t.id, t.status]));
    const changed = new Set(
      updated.filter((t) => previous.get(t.id) !== t.status).map((t) => t.id),
    );
    update({
      tasks: s.tasks.map((t) => byId.get(t.id) ?? t),
      notices: s.notices.map((n) =>
        changed.has(n.id) ? { ...n, read: true } : n,
      ),
    });
    announce(
      updated.some((t) => changed.has(t.id) && t.status === "done")
        ? "Revisão concluída. Nenhum texto foi enviado."
        : "Fila atualizada.",
    );
  }
  function intervene(
    action: "pause" | "stop" | "resume" | "redirect",
    text = "",
  ) {
    if (!row) return;
    pick(row.id);
    if (row.linked) {
      const [origin, mid] = row.id.split("/");
      void onTaskAction(
        origin,
        mid,
        action === "redirect"
          ? { type: "reassign", to: row.botId, text }
          : { type: action === "stop" ? "cancel" : action },
      );
    } else {
      edit([
        {
          ...row,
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
                ? "Encerrada pela equipe. " + row.detail
                : row.detail,
        },
      ]);
    }
    announce(
      action === "stop"
        ? "Execução encerrada."
        : action === "pause"
          ? "Execução pausada."
          : action === "redirect"
            ? "Orientação atualizada."
            : "Retomada solicitada.",
    );
  }
  function open(item: BotWorkItem) {
    const [origin, id] = item.id.split("/");
    if (s.msgs[origin]?.some((m) => m.id === id)) jump(origin, item.botId, id);
    else onOpen(item);
  }
  return (
    <section className="team-shift" aria-label={trUI("Plantão")}>
      <header>
        <div>
          <h2>{trUI("Plantão")}</h2>
          <span>
            {s.bots.length} {trUI.label(s.bots.length === 1 ? "bot" : "bots")} ·{" "}
            {s.customChannels.length}{" "}
            {trUI.label(s.customChannels.length === 1 ? "canal" : "canais")}
          </span>
        </div>
        <ChoicePicker
          glyph={UsersRound}
          title={trUI("Equipe de demonstração")}
          value={String(scale)}
          searchable={false}
          fallback={[
            { id: "0", label: "Equipe original" },
            { id: "30", label: "30 bots" },
            { id: "100", label: "100 bots" },
          ]}
          onSelect={(id) => onScale(Number(id) as Scale)}
        />
      </header>
      <p className="shift-help">
        {trUI(
          "Cada equipe tem seu próprio histórico neste navegador. Você pode voltar à original quando quiser.",
        )}
      </p>
      <div className="shift-time">
        <Clock3 size={18} aria-hidden />
        <div>
          <strong>{trUI("Enquanto você estava fora")}</strong>
          <span>
            {trUI.label(
              enabled
                ? "Veja o que a equipe preparou em duas horas."
                : "Reconecte a fonte de ao menos um bot para simular.",
            )}
          </span>
        </div>
        <button type="button" disabled={!enabled} onClick={advance}>
          <FastForward size={15} />
          {trUI("Simular 2 h")}
        </button>
      </div>
      <div
        className="shift-modes"
        role="group"
        aria-label={trUI("Visão do plantão")}
      >
        <button
          type="button"
          aria-pressed={mode === "summary"}
          onClick={() => choose("summary")}
        >
          {trUI("Resumo")}
        </button>
        <button
          type="button"
          aria-pressed={mode === "intervene"}
          onClick={() => choose("intervene")}
        >
          {trUI("Intervir")} {trUI.sample(available.length || "")}
        </button>
      </div>
      {notice && (
        <p role="status" className="shift-status">
          {trUI.sample(notice)}
        </p>
      )}
      {mode === "summary" ? (
        <BotBriefing
          bots={s.bots}
          items={rows}
          onOpen={open}
          onItemsChange={edit}
        />
      ) : row && owner ? (
        <div className="shift-action">
          <div className="shift-select">
            <ChoicePicker
              glyph={ListChecks}
              title={trUI("Escolher execução")}
              value={row.id}
              fallback={available.map((t) => ({
                id: t.id,
                label: t.title,
                description: s.bots.find((b) => b.id === t.botId)?.name,
              }))}
              onSelect={(id) => {
                pick(id);
                announce("");
              }}
            />
            <button type="button" onClick={() => open(row)}>
              {trUI("Abrir conversa")} <ArrowUpRight size={15} />
            </button>
          </div>
          {row.status === "active" ? (
            <BotIntervention
              key={row.id}
              bots={s.bots}
              botId={row.botId}
              task={row.title}
              onIntervene={intervene}
            />
          ) : (
            <div className="shift-resume">
              <div>
                <strong>{trUI.sample(owner.name)}</strong>
                <span>
                  {trUI.label(
                    row.status === "failed"
                      ? "Falhou"
                      : row.status === "paused"
                        ? "Execução pausada"
                        : "Na fila",
                  )}
                </span>
              </div>
              <button type="button" onClick={() => intervene("resume")}>
                <Play size={15} />
                {trUI.label(
                  row.status === "failed"
                    ? "Tentar novamente"
                    : row.status === "paused"
                      ? "Retomar"
                      : "Iniciar",
                )}
              </button>
            </div>
          )}
          <p className="shift-help">{trUI.sample(row.detail)}</p>
        </div>
      ) : (
        <p role="status">{trUI("Nenhuma execução pendente.")}</p>
      )}
    </section>
  );
}

// Upgrade only untouched four-message examples. A reply, edit, delegation or
// membership change keeps the saved channel and its links exactly as they are.
export function refreshDeskSamples(
  state: TeamState,
  launch: boolean,
  size: 30 | 100,
  fresh: () => TeamState,
) {
  let sample: TeamState | undefined;
  for (const [k, brief] of (launch ? launchBriefs : editorialBriefs)
    .slice(0, size === 30 ? 5 : 13)
    .entries()) {
    const id = "shift-channel-" + k;
    const rows = state.msgs[id];
    if (
      rows?.length !== 4 ||
      !rows.every(
        (m, i) =>
          m.id === id + "-" + i &&
          m.text === brief[i + 1] &&
          !m.task &&
          !m.artifact &&
          !state.edits[m.id],
      )
    )
      continue;
    const old = state.tasks.find((t) => t.id === id + "/" + id + "-3");
    if (
      !old ||
      old.title !== "Conferir " + brief[0].toLowerCase() ||
      old.detail !== brief[4] ||
      old.status !== (k % 2 ? "queued" : "active")
    )
      continue;
    sample ??= fresh();
    const channel = state.customChannels.find((c) => c.id === id);
    const source = sample.customChannels.find((c) => c.id === id);
    if (
      !channel ||
      !source ||
      channel.name !== source.name ||
      channel.memberIds.join() !== source.memberIds.join() ||
      !source.memberIds.every((b) => state.bots.some((x) => x.id === b))
    )
      continue;
    const task = sample.tasks.find((t) => t.id.startsWith(id + "/"));
    if (!task) continue;
    const read = state.read[id] === rows[3].id;
    state.msgs[id] = sample.msgs[id];
    state.read[id] = read ? sample.msgs[id].at(-1)!.id : sample.read[id];
    Object.assign(old, task);
  }
}
