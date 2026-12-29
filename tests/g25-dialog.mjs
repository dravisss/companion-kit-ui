// Deliberately independent of the library's example arrays and live services.
const noop = () => {};
const choice = (id, label) => ({ id, label });
const message = (id, text) => ({ id, text, role: "user", complete: true });
const picker = (id, label) => ({
  options: [choice(id, label)],
  variant: "inline",
  defaultValue: id,
  onSelect: noop,
});
const thread = (id, title) => ({
  scope: { sessionId: id },
  title,
  updatedAt: "2025-03-12T10:15:00Z",
});
const sidebar = (id, title) => ({
  items: [
    {
      id,
      title,
      project: "Cais do Oeste",
      bot: "Salina",
      channel: "atracacao",
      period: "Março",
      time: "10:15",
      status: "waiting",
      note: "Verificar cartas náuticas",
    },
  ],
  onSelect: noop,
});
const listeners = new Set();
const voiceState = (status) => {
  for (const listener of listeners) listener({ status });
};
const adapter = {
  id: "cais-voz",
  async capabilities() {
    return { voice: { support: "supported", source: "cais" } };
  },
  subscribe(listener) {
    listeners.add(listener);
    listener({ status: "off" });
    return () => listeners.delete(listener);
  },
  async connect() {
    voiceState("listening");
  },
  async setMuted(muted) {
    voiceState(muted ? "muted" : "listening");
  },
  async disconnect() {
    voiceState("off");
  },
  async interrupt() {
    voiceState("listening");
  },
};

export const cases = {
  AgentComposer: {
    value: "Renovar cartas do canal",
    onSend: noop,
    attachments: [choice("cais", "Atracação.txt")],
  },
  AgentMention: picker("escala", "Faroleira"),
  ToolPicker: picker("medidor", "Medir profundidade"),
  SkillPicker: picker("derrota", "Traçar percurso"),
  ModelSelector: picker("estuário", "Estuário 27"),
  ContextAttachments: { items: [choice("carta", "Mapa do cais.pdf")] },
  PromptQueue: { items: [choice("mare", "Calcular a próxima maré")] },
  MessageThread: {
    messages: [
      message("berco", "Liberar berço cinco"),
      { ...message("confirmacao", "Berço cinco liberado"), role: "assistant" },
    ],
  },
  ToolCallCard: {
    call: {
      id: "calado",
      runId: "porto",
      name: "ler_calado",
      status: "completed",
      output: { metros: 8 },
    },
  },
  ConversationBranch: { messages: [message("ramo", "Desviar pela enseada")] },
  ConversationList: {
    items: [thread("carta", "Cartas do porto")],
    onSelect: noop,
  },
  ConversationSearch: {
    items: [thread("mapa", "Mapa da enseada")],
    onSelect: noop,
  },
  NewChatAction: { onCreate: noop },
  LiveVoicePanel: {
    scope: { sessionId: "cais" },
    inputName: "Rádio da cabine",
    adapter,
  },
  VoiceOrb: { status: "speaking", level: 0.48 },
  AudioWaveform: {
    active: true,
    samples: [0.37, 0.81, 0.54],
    durationSeconds: 9,
  },
  MicrophoneControl: { status: "off", onStart: noop },
  LiveTranscript: {
    segments: [
      {
        id: "fala",
        speaker: "Farol",
        text: "Canal livre para entrada",
        final: true,
      },
    ],
  },
  ScreenSharing: {
    enabled: true,
    surfaceName: "Janela náutica",
    onStream: noop,
  },
  VoiceActivityIndicator: { status: "muted" },
  InterruptionControl: { speaking: true, onInterrupt: noop },
  HistorySidebar: sidebar("historico", "Manifesto de carga"),
  ProjectSidebar: sidebar("projeto", "Obras da ponte"),
  PrioritySidebar: sidebar("urgente", "Alerta de ondas"),
  BotSidebar: sidebar("bot", "Atendimento do farol"),
};

// Render the menu body too. A closed trigger can hide implicit choices.
export const emptyCases = {
  AgentMention: { variant: "inline" },
  ToolPicker: { variant: "inline" },
  SkillPicker: { variant: "inline" },
  ModelSelector: { variant: "inline" },
};
