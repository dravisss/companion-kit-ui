import assert from "node:assert/strict";
import { createRequire, registerHooks } from "node:module";
import { test } from "node:test";

import { createMockRuntime } from "../packages/core/src";

// The browser loads the component styles. Server-render assertions only need JSX.
registerHooks({
  load(url, context, nextLoad) {
    if (url.endsWith(".css"))
      return { format: "module", source: "export {};", shortCircuit: true };
    return nextLoad(url, context);
  },
});
const requireReact = createRequire(
  new URL("../packages/react/package.json", import.meta.url),
);
const { createElement: h } = requireReact("react") as typeof import("react");
const { renderToStaticMarkup: render } = requireReact(
  "react-dom/server",
) as typeof import("react-dom/server");
const {
  AgentComposer,
  ApprovalCard,
  ArtifactViewer,
  Companion,
  CompanionHUD,
  CompanionProvider,
  ConversationSearch,
  DockedSidebar,
  MascotArtProvider,
  MascotLauncher,
  MascotNotification,
  SpeechBubble,
  ActivityIndicator,
  ExpandablePanel,
  ConversationBranch,
  MiniPlayer,
  RecoveryCard,
  MessageThread,
  MissionMap,
  ProceduralMascot,
  ResizableWindow,
} = await import("../packages/react/src");
function el<P extends object>(
  component: (props: P) => import("react").ReactNode,
  props?: NoInfer<P>,
) {
  return h<P>(component, props);
}
type MascotArtProps = import("../packages/react/src").MascotArtProps;

test("Host surfaces only show demo content by explicit opt-in", () => {
  const sidebar = render(
    el(DockedSidebar, { open: true, children: "Painel do host" }),
  );
  assert.match(sidebar, /Painel do host/);
  assert.match(sidebar, /data-standalone="true"/);
  assert.doesNotMatch(sidebar, /Pesquisa · Produto|Recolher|três equipes/);
  assert.match(render(el(DockedSidebar, { demo: true })), /Pesquisa · Produto/);
  const window = render(el(ResizableWindow));
  assert.match(window, /data-overlay="true"/);
  assert.doesNotMatch(window, /Síntese da rodada|três equipes/);
  assert.match(
    render(el(ResizableWindow, { demo: true })),
    /Síntese da rodada/,
  );
});

test("Conversation previews require explicit demo mode and honor empty props", () => {
  const plain = render(el(AgentComposer, { value: "Rascunho do host" }));
  assert.match(plain, /data-action="send"[^>]* disabled/);
  assert.doesNotMatch(plain, /Anexar|Modo ao vivo/);
  const example = render(el(AgentComposer, { demo: true }));
  assert.match(example, /Anexar/);
  assert.doesNotMatch(
    render(
      el(AgentComposer, {
        demo: true,
        attachmentOptions: [],
        agents: [],
        models: [],
        skills: [],
        tools: [],
      }),
    ),
    /Anexar/,
  );
  assert.doesNotMatch(render(el(MessageThread)), /O que as equipes|<textarea/);
  assert.match(render(el(MessageThread, { demo: true })), /O que as equipes/);
  assert.doesNotMatch(
    render(el(MessageThread, { demo: true, messages: [] })),
    /O que as equipes|<textarea/,
  );
  const hostMessage = {
    id: "host",
    role: "user" as const,
    text: "Mensagem do host",
    complete: true,
  };
  assert.match(
    render(el(MessageThread, { messages: [hostMessage] })),
    /Mensagem do host/,
  );
  assert.match(render(el(ConversationSearch)), /Nenhuma conversa encontrada/);
  assert.match(
    render(el(ConversationSearch, { demo: true })),
    /Pesquisa organizacional/,
  );
  assert.doesNotMatch(
    render(el(ConversationSearch, { demo: true, items: [] })),
    /Pesquisa organizacional/,
  );
});

test("An empty mission, artifact, approval or HUD never introduces fixture content", () => {
  assert.match(render(el(MissionMap, { demo: true })), /Escolher onde testar/);
  for (const props of [{}, { tasks: [] }, { demo: true, tasks: [] }]) {
    const map = render(el(MissionMap, props));
    assert.match(map, /Nenhuma tarefa disponível/);
    assert.doesNotMatch(map, /Escolher onde testar/);
  }
  assert.doesNotMatch(
    render(el(ApprovalCard)),
    /Compartilhar o relatório|pesquisa.md/,
  );
  assert.match(
    render(el(ApprovalCard, { demo: true })),
    /Compartilhar o relatório/,
  );
  assert.match(render(el(ArtifactViewer)), /Conteúdo indisponível/);
  assert.match(render(el(ArtifactViewer, { demo: true })), /pesquisa.md/);
  assert.doesNotMatch(
    render(el(ArtifactViewer, { loading: true })),
    /pesquisa.md/,
  );
  assert.doesNotMatch(
    render(el(CompanionHUD, { variant: "pill" })),
    /Parecer do conselho/,
  );
  assert.match(
    render(el(CompanionHUD, { variant: "pill", demo: true })),
    /Parecer do conselho/,
  );
});

test("MascotArtProvider forwards art props and preserves independent accessible names", () => {
  const received: MascotArtProps[] = [];
  const custom = {
    name: "Cúpula",
    renderArt(props: MascotArtProps) {
      received.push(props);
      return h("path", { d: "M0 0h20v20z", "aria-hidden": true });
    },
  };
  const props = {
    character: "orb" as const,
    state: "idle" as const,
    size: 42,
    amplitude: 0.3,
  };
  const markup = render(
    h(
      "div",
      null,
      el(MascotArtProvider, {
        mascot: custom,
        children: el(ProceduralMascot, props),
      }),
      el(ProceduralMascot, props),
    ),
  );
  assert.deepEqual(received, [
    { id: "orb", state: "idle", size: 42, amplitude: 0.3 },
  ]);
  assert.match(markup, /aria-label="Cúpula ·/);
  assert.match(markup, /d="M0 0h20v20z"/);
  assert.match(markup, /data-character="custom"/);
  assert.match(markup, /data-character="orb"/);
});

test("CompanionProvider propagates custom mascot art to both surfaces and can inherit host tokens", () => {
  const scope = { workspaceId: "host", sessionId: "session" };
  const { adapter } = createMockRuntime(scope, { manual: true });
  const mascot = {
    name: "Cúpula",
    renderArt: () => h("path", { d: "M1 1h9v9z" }),
  };
  const preview = (
    surface: "mascot" | "hud" | "workspace",
    theme: "inherit" | "midnight",
  ) =>
    render(
      el(CompanionProvider, {
        adapter,
        scope,
        mascot,
        theme,
        children: el(Companion, { surface, hud: { variant: "pill" } }),
      }),
    );
  const parked = preview("mascot", "inherit");
  assert.match(parked, /data-character="custom"/);
  assert.doesNotMatch(parked, /Abrir HUD|ck-mini-actions/);
  assert.equal(parked.match(/<button/g)?.length, 1);
  assert.match(parked, /ck-char-trigger/);
  const hud = preview("hud", "inherit");
  assert.match(hud, /data-character="custom"/);
  assert.match(hud, /Voltar ao mascote/);
  assert.match(hud, /data-variant="pill"/);
  assert.doesNotMatch(preview("workspace", "inherit"), /--ck-panel:/);
  assert.match(preview("workspace", "midnight"), /--ck-panel:#1e2632/);
});

test("gallery fixtures require explicit opt-in on companion and mascot surfaces", () => {
  assert.match(render(el(Companion)), /Indisponível/);
  assert.doesNotMatch(render(el(Companion)), /Iniciar pesquisa|Simulação local/);
  assert.match(render(el(Companion, { demo: true })), /Iniciar pesquisa/);
  assert.doesNotMatch(render(el(ActivityIndicator)), /Simular conclusão/);
  assert.doesNotMatch(render(el(MascotLauncher)), /ck-proof|Simular/);
  assert.equal(render(el(SpeechBubble)), "");
  assert.equal(render(el(MascotNotification)), "");
  assert.match(render(el(SpeechBubble, { demo: true })), /Separei as referências/);
  assert.match(render(el(MascotNotification, { demo: true })), /Gerar o relatório/);
  assert.match(render(el(Companion, {
    initialSurface: "mascot",
    mascotActions: h("button", {}, "Host"),
  })), /ck-mini-actions.*Host/);
});

test("empty host panels and branches never invent work or a live microphone", () => {
  assert.doesNotMatch(render(el(ExpandablePanel)), /ck-s-chat/);
  assert.match(render(el(ExpandablePanel, { demo: true })), /ck-s-chat/);
  assert.doesNotMatch(render(el(MiniPlayer)), /Escutando|simulação/);
  assert.doesNotMatch(render(el(ConversationBranch)), /O que as equipes/);
  assert.match(render(el(ConversationBranch, { demo: true })), /O que as equipes/);
  assert.doesNotMatch(render(el(RecoveryCard)), /entrevistas/);
  assert.match(render(el(RecoveryCard, { demo: true })), /entrevistas/);
});
