// Standalone host fixtures. None of these objects come from the gallery.
const noop = () => {};
const bots = ["Jade 25", "Cobalto 25"].map((name, index) => ({
  id: "host-25-" + index,
  name,
  character: index ? "ghost" : "bot",
  role: index ? "Compras" : "Logística",
  description: "Inspeciona a frota 25.",
  instructions: "Conferir as placas antes de liberar veículos.",
  status: "available",
  activity: "Organizou a rota 25",
  skills: ["Rotas 25"],
  memory: ["Garagem 25 fecha às 18h."],
  autonomy: "ask",
}));
const botId = bots[0].id;
const base = { bots, onBotChange: noop, onUpdateBot: noop, onOpenChat: noop };
const channels = [
  {
    id: "canal-25",
    name: "frota-25",
    description: "Frota local 25",
    memberIds: bots.map((b) => b.id),
  },
];
const nav = {
  ...base,
  channels,
  onOpen: noop,
  previews: { [botId]: "Veículo 25 liberado" },
  unread: { [botId]: 1 },
  times: { [botId]: "12:25" },
};
const message = [
  {
    id: "host-msg-25",
    authorId: botId,
    text: "A van 25 já está na garagem.",
    time: "12:25",
  },
];
const item = {
  id: "v25",
  botId,
  title: "Inspeção 25",
  detail: "Verificar os pneus da van 25",
  time: "12:25",
  status: "active",
  artifact: { title: "Laudo 25", body: "Inspeção da frota 25" },
};
const work = { ...base, items: [item], onItemsChange: noop, onOpen: noop };
const previous = { name: "Vistoria 24", content: "Havia 24 veículos." };
const current = { name: "Vistoria 25", content: "Há 25 veículos." };
const callbacks = {
  onClose: noop,
  onConfirm: noop,
  onRestore: noop,
  onDelete: noop,
};
export const cases = {
  BotDirectory: base,
  BotCreator: {
    ...base,
    template: bots[0],
    models: ["Motor 25"],
    onCreate: noop,
  },
  BotWorkspaceNav: nav,
  BotProfile: base,
  BotPresence: base,
  BotConversation: { ...base, messages: { [botId]: message }, onSend: noop },
  BotChannels: {
    ...base,
    channels,
    messages: { "canal-25": message },
    onSend: noop,
  },
  BotInbox: { ...work, items: [{ ...item, kind: "update" }] },
  BotHandoff: {
    ...base,
    channel: "frota-25",
    initialText: "Revise a rota 25",
    onHandoff: noop,
  },
  BotRoutines: {
    ...base,
    routines: [
      {
        ...item,
        trigger: "Às 12:25",
        instruction: "Monitorar saída da van 25.",
      },
    ],
    onRun: noop,
    onRoutinesChange: noop,
  },
  BotMemory: base,
  BotAutonomy: base,
  BotRail: nav,
  BotSwitcher: base,
  BotConversationList: nav,
  BotIdentityCard: base,
  BotConnections: {
    ...base,
    connections: [
      {
        id: "service25",
        name: "Logística 25",
        access: "read",
        scope: "Garagem 25",
        connected: true,
      },
    ],
    onConnectionChange: noop,
  },
  BotAssignment: work,
  BotActivityStream: work,
  BotWorkQueue: work,
  BotBriefing: work,
  BotDeliverables: work,
  BotCollaboration: {
    ...base,
    steps: [
      {
        botId,
        action: "Listou veículos 25",
        detail: "Conferiu a placa da van 25",
      },
    ],
  },
  BotMemoryCapture: {
    ...base,
    suggestion: "Revisar sempre a van 25.",
    source: "Oficina 25",
  },
  BotPermissionMatrix: {
    ...base,
    rows: [{ tool: "Garagem 25", detail: "Ler os horários 25", mode: "ask" }],
    onRowsChange: noop,
  },
  BotRoutineTimeline: {
    ...base,
    runs: [{ ...item, result: "Relatório 25 aprovado", outcome: "success" }],
    onOpenRun: noop,
  },
  BotIntervention: { ...base, task: "Reservar a van 25", onIntervene: noop },
  BotTakeover: {
    ...base,
    task: "Assumir a rota 25",
    reason: "Verificar pneus",
    preview: "Lista da rota 25",
    onReturn: noop,
  },
  BotTemplatePicker: { ...base, onChoose: noop },
  BotResumeStack: {
    ...base,
    tasks: [{ ...item, reason: "Pneu vazio", checkpoint: "Quarta parada 25" }],
    onResume: noop,
  },
  BotAdmin: {
    action: "edit",
    item: { kind: "channel", ...channels[0] },
    bots,
    archived: [],
    ...callbacks,
  },
  BotCoordination: {
    ...base,
    summary: "Rota 25",
    phase: "running",
    tracks: [{ botId, task: "Inspecionar van 25", status: "active" }],
    onAction: noop,
    onPolicy: noop,
  },
  WorkspaceSidebar: nav,
  BotDecision: {
    title: "Liberar a van 25?",
    primaryLabel: "Liberar",
    current,
    previous,
    onAccept: noop,
  },
  ArtifactDiff: { previous, current },
  WorkspacePanel: {
    groups: [{ label: "Documentação 25", files: [{ ...item, onOpen: noop }] }],
  },
  WorkspaceActions: {
    groups: [["Logística 25", [["garagem", () => null, "Abrir garagem 25"]]]],
    onSelect: noop,
  },
};
export const emptyCases = {
  ArtifactDiff: {
    previous: { name: "", content: "" },
    current: { name: "", content: "" },
  },
  BotDecision: {
    title: "",
    primaryLabel: "",
    onAccept: noop,
    disabledReason: "Indisponível",
  },
};
