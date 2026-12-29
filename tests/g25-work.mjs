const run = {
  id: "tide-run",
  label: "Rota Boreal",
  status: "running",
  progress: 0.42,
};
const agents = [
  {
    id: "helm",
    runId: run.id,
    name: "Leme Boreal",
    status: "running",
    activity: "Aferindo profundidade",
  },
  {
    id: "depth",
    runId: run.id,
    name: "Sonda Boreal",
    parentAgentId: "helm",
    parentAgentName: "Leme Boreal",
    status: "running",
    activity: "Conferindo o cais",
  },
];
const tasks = [
  {
    id: "sound",
    runId: run.id,
    title: "Sondar o cais",
    status: "running",
    agentId: "depth",
    agentName: "Sonda Boreal",
  },
  {
    id: "tide",
    runId: run.id,
    title: "Marcar a preamar",
    status: "queued",
    agentId: "helm",
  },
];
const events = [
  {
    eventId: "tide-read",
    streamId: "sonar",
    sequence: 1,
    agentId: "depth",
    label: "Profundidade aferida",
    timestamp: "08:43",
  },
];
const scope = { workspaceId: "boreal", sessionId: "cais" };
const artifact = {
  ...scope,
  id: "book",
  name: "diario-boreal.md",
  mediaType: "text/markdown",
  version: "9",
  content: "# Diário Boreal\n\nA proa está livre.",
};
const files = { ...scope, artifacts: [artifact] };
const decision = {
  runId: run.id,
  approvalId: "moor",
  title: "Atracar no cais?",
  status: "pending",
};
const goal = {
  id: "berth",
  runId: run.id,
  title: "Atracação Boreal",
  status: "running",
};
const context = {
  mode: "live",
  focus: "Cais Boreal",
  items: [{ id: "pier", label: "Cais Boreal", value: "Atracadouro Norte" }],
  onRemove() {},
  onModeChange() {},
};
export const emptyCases = {
  ContextControls: { ...context, items: [], focus: "" },
  ContextIndicator: { ...context, items: [], focus: "" },
};
export const cases = {
  AgentSelector: { agents },
  AgentRoster: { agents },
  SubagentCard: { agent: agents[1] },
  SubagentList: { agents: agents.slice(1) },
  AgentSwarm: { agents },
  DelegationTree: { agents },
  AgentTimeline: { events },
  ExecutionTimeline: { events },
  AgentCommunication: {
    messages: [
      {
        runId: run.id,
        id: "ping",
        from: "Sonda Boreal",
        to: "Leme Boreal",
        text: "Profundidade segura.",
        shareable: true,
      },
    ],
  },
  ParallelExecution: { agents },
  MissionCard: { run },
  TaskList: { tasks },
  ExecutionPlan: { tasks },
  TaskQueue: { tasks },
  ProgressTracker: { label: "Curso Boreal", progress: 0.42 },
  MissionBoard: { tasks },
  Checkpoint: { checkpointId: "berth", label: "Cais mapeado", onResume() {} },
  BackgroundJobs: {
    jobs: [{ ...run, sessionId: "cais", sessionTitle: "Cais Boreal" }],
    supported: true,
  },
  ScheduledTasks: {
    scheduled: [
      {
        id: "departure",
        title: "Desatracar o barco",
        local: "2027-04-11T11:00",
        timeZone: "Europe/Lisbon",
      },
    ],
  },
  ArtifactCard: { artifact },
  ArtifactViewer: { artifact },
  ArtifactPanel: files,
  ArtifactLibrary: files,
  FileTree: files,
  CodePreview: { language: "JavaScript", content: 'const cais = "Boreal";' },
  MarkdownViewer: { content: artifact.content },
  HTMLPreview: { content: "<p>Cais Boreal</p>" },
  GenerativeUIRenderer: {
    component: "pier",
    input: "Cais Boreal",
    registry: {
      pier: { validate: (v) => typeof v === "string", render: (v) => v },
    },
  },
  DiffViewer: {
    from: "Leme",
    to: "Proa",
    lines: [{ kind: "add", text: "Atracadouro Boreal" }],
  },
  SourcesPanel: {
    sources: [{ id: "tides", title: "Tábua Boreal", authorized: true }],
  },
  ApprovalCard: { ...decision, onDecision() {} },
  PermissionSelector: {
    options: [{ id: "radio", label: "Usar o rádio", allowed: true }],
  },
  HumanInTheLoop: { requests: [decision], onDecision() {} },
  ExecutionBudget: { used: 42, limit: 65, unit: "milhas" },
  CostTracker: {
    costs: [{ label: "Barco Boreal", amount: 42 }],
    unit: "milhas",
  },
  AuditTimeline: {
    events: [
      {
        commandId: "ping",
        stage: "event",
        time: "07:40",
        summary: "Cais confirmado",
      },
    ],
  },
  AgentMemory: {
    workspaceId: scope.workspaceId,
    items: [
      {
        id: "pin",
        workspaceId: scope.workspaceId,
        title: "Destino Boreal",
        content: "Cais 28",
      },
    ],
  },
  ContextInspector: {
    items: [{ id: "sound", label: "Sonda Boreal", allowed: true }],
  },
  GoalCard: { goal, tasks, agents },
  MissionMap: { goal, tasks, agents },
  ClarificationCard: {
    question: "Qual é o cais?",
    options: ["Cais Boreal", "Cais Sul"],
    onAnswer() {},
  },
  RecoveryCard: {
    title: "Falha no sonar",
    detail: "Boia fora de alcance.",
    onRetry() {},
  },
  UndoAction: {
    label: "Rota Boreal",
    before: "Cais sul",
    after: "Cais norte",
    onUndo() {},
  },
  DependencyMap: { tasks: [tasks[0], { ...tasks[1], dependsOn: ["sound"] }] },
  MessageRevision: {
    versions: [{ id: "north", text: "Siga para o cais norte." }],
    onResend() {},
  },
  ResponseComparison: {
    responses: [
      { id: "port", label: "Cais Boreal", text: "Atracar ao norte." },
      { id: "sea", label: "Mar aberto", text: "Aguardar em alto-mar." },
    ],
  },
  ContextIndicator: context,
  ContextControls: context,
  ContextMeter: {
    used: 42,
    limit: 600,
    label: "Rota Boreal",
    parts: [{ id: "pier", tokens: 42, label: "Cais Boreal" }],
  },
};
