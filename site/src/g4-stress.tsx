import { useKitCopy } from "@companion-kit/react";
// Test-only Vite entry. No application router, real data, audio or network adapters.
import { useState, Component, type ReactNode } from "react";
import { createRoot } from "react-dom/client";
import {
  capabilities,
  empty,
  type RuntimeAdapter,
  type ToolCall,
  type CompanionEvent,
  type Message,
  type Snapshot,
} from "@companion-kit/core";
import {
  AgentComposer,
  ToolCallCard,
  UndoAction,
  RecoveryCard,
  AgentCommunication,
  AgentWorkspace,
  BotSidebar,
  CompanionProvider,
  CompanionTheme,
  DependencyMap,
  MissionMap,
  ParallelExecution,
  ProjectSidebar,
  type Choice,
  type SidebarItem,
  type WorkAgent,
  type MissionTask,
  type DependencyTask,
  type WorkStatus,
} from "@companion-kit/react";

const many = <T,>(n: number, fn: (i: number) => T) =>
  Array.from({ length: n }, (_, i) => fn(i));
const token = "RegistrosDeAcompanhamentoDasInterdependencias".repeat(4);
const paragraph =
  "A rodada de revisão envolve todas as equipes. Confira as decisões anteriores e preserve as ressalvas antes de consolidar a devolutiva. ";
const log: string[] = [];
const choices = (name: string, n: number): Choice[] =>
  many(n, (i) => ({
    id: name + i,
    label:
      name + " " + i + " · " + (i % 11 === 0 ? token : "Revisão de documentos"),
    description: paragraph,
  }));
const files = choices("arquivo", 42);
const agents = choices("participante", 48);
const tools = choices("ferramenta", 36);
const sessions: SidebarItem[] = many(360, (i) => ({
  id: "s" + i,
  title:
    "Pauta " + i + " · " + (i % 19 === 0 ? token : "Avaliação das equipes"),
  bot: "Bot " + (i % 48),
  project: "Projeto " + (i % 36) + (i % 36 === 0 ? " " + token : ""),
  channel: "canal-" + (i % 40) + (i % 40 === 0 ? "-" + token : ""),
  status: (["waiting", "running", "done", "idle"] as const)[i % 4],
  period: i < 50 ? "Hoje" : "Anterior",
  time: "11:35",
  note: i === 359 ? "Interseção exclusiva" : paragraph.repeat(3),
  pinned: i % 41 === 0,
}));
const states: WorkStatus[] = [
  "running",
  "failed",
  "waiting",
  "completed",
  "queued",
  "cancelled",
];
const crew: WorkAgent[] = many(48, (i) => ({
  id: "a" + (i % 8),
  runId: "r" + Math.floor(i / 8),
  name: "Especialista " + i + (i % 10 === 0 ? " " + token : ""),
  status: "running",
  progress: i / 49,
  activity: paragraph,
  parentAgentId: i % 8 ? "a" + ((i - 1) % 8) : undefined,
}));
const work: MissionTask[] = many(180, (i) => ({
  id: "t" + (i % 30),
  runId: "r" + Math.floor(i / 30),
  agentId: "a" + (i % 8),
  title:
    "Tarefa " + i + " · " + (i % 17 === 0 ? token : "Conferir as premissas"),
  priority: i % 5 === 0 ? "high" : "normal",
  status: states[i % 6],
  detail: "Dados da tarefa " + i + " · " + paragraph.repeat(3),
  progress: i === 0 ? 0.99995 : 0.52,
  parentTaskId: i % 30 ? "t" + ((i - 1) % 30) : undefined,
  error: i % 6 === 1 ? "A fonte ficou indisponível. " + token : undefined,
}));
const dependencies: DependencyTask[] = many(120, (i) => ({
  id: "d" + i,
  title:
    "Dependência " + i + " · " + (i % 15 === 0 ? token : "Revisar o plano"),
  status: i ? "queued" : "running",
  dependsOn:
    i === 119
      ? ["ausente"]
      : i === 118
        ? ["d117"]
        : i === 117
          ? ["d118"]
          : i
            ? ["d" + (i - 1)]
            : [],
}));
const messages: Message[] = many(360, (i) => ({
  id: "m" + i,
  role: i % 2 ? "assistant" : "user",
  complete: true,
  text:
    "Registro " +
    i +
    " · " +
    (i % 23 === 0 ? token + " " + paragraph.repeat(18) : paragraph),
  runId: "r" + (i % 6),
}));
const scope = { workspaceId: "local", sessionId: "carga" };
const snapshot: Snapshot = {
  ...empty(scope),
  capabilities: capabilities("fixture", [
    "chat",
    "tasks",
    "streaming",
    "approvals",
    "multiAgent",
    "cancel",
    "attachments",
  ]),
  messages,
  runs: many(6, (i) => ({
    id: "r" + i,
    label: "Missão " + i,
    status: i % 2 ? "waiting" : "running",
  })),
  agents: crew.map(({ id, runId, name, status, parentAgentId }) => ({
    id: runId + id,
    runId,
    name,
    status,
    parentAgentId: parentAgentId && runId + parentAgentId,
  })),
  tasks: work.map(
    ({ id, runId, agentId, parentTaskId, title, status, progress }) => ({
      id: runId + id,
      runId,
      agentId: runId + agentId,
      parentTaskId: parentTaskId && runId + parentTaskId,
      title,
      status,
      progress,
    }),
  ),
  approvals: [1, 3, 5].map((i) => ({
    id: "g" + i,
    runId: "r" + i,
    title: "Aprovar entrega da missão " + i,
    status: "pending",
  })),
};
let emit: ((event: CompanionEvent) => void) | undefined,
  seq = 0;
const adapter: RuntimeAdapter = {
  id: "fixture",
  getSnapshot: async () => snapshot,
  subscribe(_, __, next) {
    emit = next;
    return () => {
      emit = undefined;
    };
  },
  async dispatch(command) {
    log.push(command.type);
    if (command.type === "respondApproval")
      log.push("decision:" + command.approvalId);
    if (command.type === "cancelRun") log.push("cancel:" + command.runId);
    return {
      commandId: command.commandId,
      accepted: false,
      code: "offline",
      message: "Sem ligação com o serviço de teste.",
    };
  },
};
function deliver() {
  if (!emit) throw Error("Assinatura não conectada");
  seq++;
  emit({
    schemaVersion: 1,
    eventId: "e" + seq,
    sequence: seq,
    streamId: "fixture",
    cursor: String(seq),
    timestamp: new Date().toISOString(),
    scope,
    type: "message.upsert",
    data: {
      id: "new" + seq,
      role: "assistant",
      text: "Resultado concorrente " + seq,
      complete: true,
      runId: "r2",
    },
  });
}
Object.assign(window, { stress: { log, deliver } });
function Composer() {
  const [items, set] = useState(files);
  return (
    <AgentComposer
      attachments={items}
      attachmentOptions={files}
      onAttachmentsChange={set}
      agents={agents}
      models={choices("modelo", 30)}
      tools={tools}
      skills={choices("habilidade", 32)}
      onSend={async (input) => {
        log.push(
          "refs:" +
            input.contextRefs?.length +
            ":" +
            input.contextRefs?.includes("arquivo41"),
        );
        await new Promise((resolve) => setTimeout(resolve, 70));
        return false;
      }}
    />
  );
}
function Directory({ channels }: { channels: boolean }) {
  const [failed, fail] = useState(!channels);
  const C = channels ? BotSidebar : ProjectSidebar;
  return (
    <C
      layout={channels ? "channels" : "portfolio"}
      items={sessions}
      presentation="detail"
      state={failed ? "error" : "ready"}
      onRetry={() => fail(false)}
      onSelect={(item) => log.push("select:" + item.id)}
      onPin={(item, pinned) => log.push("pin:" + item.id + ":" + pinned)}
    />
  );
}
class ToolBoundary extends Component<
  { children: ReactNode },
  { failed: boolean }
> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  render() {
    return this.state.failed ? (
      <p role="alert">Falha ao renderizar ferramenta</p>
    ) : (
      this.props.children
    );
  }
}
function UntrustedTool() {
  // Invalid payloads can arrive from JS consumers even though the public TS type is Json.
  const input: Record<string, unknown> = {
    action: "rascunho",
    token: "secret-fixture-1",
    authorization: "Bearer secret-fixture-2",
    nested: { api_key: "secret-fixture-3", password: "secret-fixture-4" },
  };
  input.self = input;
  input.amount = BigInt("9007199254740993");
  const call = {
    id: "tc-adversarial",
    name: "buscar_notas",
    runId: "r3",
    status: "completed",
    input,
    output: {
      link: "resultado",
      items: many(1500, (i) => ({ id: i, detail: paragraph })),
    },
  } as unknown as ToolCall;
  return (
    <ToolBoundary>
      <ToolCallCard call={call} />
    </ToolBoundary>
  );
}
function ControlledUndo() {
  const trUI = useKitCopy();
  const [confirmed, confirm] = useState(true);
  const settings = { undone: confirmed };
  return (
    <>
      <UndoAction
        {...settings}
        actionId="host-1"
        label={trUI("Reagendar")}
        before="Quarta"
        after="Sexta"
        onUndo={() => {
          log.push("undo");
        }}
        onRedo={() => {
          log.push("redo");
        }}
      />
      <button type="button" onClick={() => confirm(false)}>
        {trUI("Confirmar no host")}
      </button>
    </>
  );
}
function Fixture({ scenario }: { scenario: string }) {
  const trUI = useKitCopy();
  switch (scenario) {
    case "tool":
      return <UntrustedTool />;
    case "undo":
      return <ControlledUndo />;
    case "recovery":
      return (
        <RecoveryCard title={trUI("Importação do formulário indisponível")} />
      );
    case "workspace":
      return (
        <CompanionProvider adapter={adapter} scope={scope} theme="minimal">
          <AgentWorkspace demo />
        </CompanionProvider>
      );
    case "composer":
      return <Composer />;
    case "projects":
    case "channels":
      return <Directory channels={scenario === "channels"} />;
    case "missions":
      return (
        <MissionMap
          tasks={work}
          agents={crew}
          onSelect={(item) => log.push("task:" + item?.runId + ":" + item?.id)}
          onMove={async (item) => {
            log.push("move:" + item.runId + ":" + item.id);
            throw Error("Ação recusada");
          }}
        />
      );
    case "parallel":
      return (
        <ParallelExecution
          agents={crew}
          onCancel={async (id, run) => {
            log.push("cancel:" + run + ":" + id);
            throw Error("Falha de transporte");
          }}
        />
      );
    case "links":
      return (
        <DependencyMap
          tasks={dependencies}
          defaultPresentation="list"
          onComplete={(item) => {
            log.push("complete:" + item.id);
          }}
        />
      );
    case "communication":
      return (
        <AgentCommunication
          messages={many(120, (i) => ({
            id: "m" + i,
            runId: "r" + (i % 6),
            from: "Agente " + (i % 48),
            to: "Agente " + ((i + 1) % 48),
            text:
              i % 3
                ? "Compartilhado " + i + " · " + (i === 1 ? token : paragraph)
                : "Reservado " + i,
            shareable: i % 3 !== 0,
          }))}
        />
      );
    default:
      throw Error("Cenário de teste desconhecido");
  }
}
const root = createRoot(document.getElementById("root")!);
function mount() {
  const scenario = location.hash.slice(1) || "workspace";
  log.length = 0;
  seq = 0;
  root.render(
    <div key={scenario} data-scenario={scenario}>
      <CompanionTheme theme="minimal">
        <Fixture scenario={scenario} />
      </CompanionTheme>
    </div>,
  );
}
window.addEventListener("hashchange", mount);
mount();
