const panel = { title: "Painel Boreal", children: "Anotações do cais" };
const character = { character: "orb", state: "idle", size: 52 };
export const emptyCases = {
  FullscreenWorkspace: { open: true },
  DockedSidebar: { open: true },
  CommandPalette: { open: true },
  ContextualPopover: { open: true },
  CompactCompanionPopover: { open: true },
  CompanionHUD: { expanded: true },
  PresenceDock: { actions: [], onOpen() {} },
};
export const cases = {
  ProceduralMascot: { ...character, label: "Boreal" },
  MascotAvatar: { ...character, name: "Boreal" },
  MascotLauncher: { ...character, open: true, children: "Notas Boreal" },
  ExpressionController: {
    ...character,
    showPreview: false,
    onStateChange() {},
  },
  SpeechBubble: { ...character, children: "O barco já chegou." },
  ActivityIndicator: { state: "working", count: 7, label: "Catalogando boias" },
  MascotNotification: { ...character, children: "Chegada às 7h" },
  MascotPlayground: { ...character, onCharacterChange() {} },
  FloatingWindow: panel,
  ResizableWindow: panel,
  DockedSidebar: { ...panel, open: true },
  ExpandablePanel: panel,
  FullscreenWorkspace: { ...panel, open: true },
  MiniPlayer: {
    title: "Rádio Boreal",
    playback: { playing: false, onToggle() {} },
  },
  CommandPalette: {
    open: true,
    actions: [{ id: "port", label: "Marcar porto" }],
    onSelect() {},
  },
  ContextualPopover: {
    open: true,
    selection: "Capítulo Boreal",
    onAttach() {},
  },
  CompactCompanionPopover: { open: true, ...panel },
  CompanionHUD: {
    title: "Farol Boreal",
    expanded: true,
    activity: "Lendo coordenadas",
  },
  PresenceDock: {
    actions: [{ id: "port", label: "Cais", icon: "B", onPress() {} }],
    onOpen() {},
    cue: { id: "port", text: "Porto Boreal", action: "Ver", onPress() {} },
  },
  FloatingCompanion: { pageFocus: "Mapa Boreal" },
  LiveCompanion: { pageFocus: "Mapa Boreal" },
  MissionControl: { pageFocus: "Mapa Boreal" },
  AgentWorkspace: { pageFocus: "Mapa Boreal" },
  ConversationNavigator: { pageFocus: "Mapa Boreal" },
};
