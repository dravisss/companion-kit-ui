import { LanguageSwitch } from "./language";
import { useKitCopy } from "@companion-kit/react";
import { deskAdvice, deskPrompts } from "./team-briefs";
import {
  WorkspaceActions,
  ChannelLeader,
  WorkspaceToolbar,
  BotAdmin,
  type BotAdminProps,
  type BotWorkspaceOrganization,
} from "@companion-kit/react";
import { TeamShift, seedShift, refreshDeskSamples } from "./team-shift";
import {
  manageTeam,
  cannotRemove,
  target,
  type Management,
  type Stored,
  type Channel,
} from "./team-admin";
import { decisionEvidence, reviewConflict } from "./team-evidence";
import { useState, useEffect, useRef, type ReactNode } from "react";
import {
  ArrowLeft,
  UsersRound,
  MessagesSquare,
  Play,
  CalendarClock,
  Briefcase,
  FilePenLine,
  ChevronRight,
  ListChecks,
  UserRound,
  UserRoundPlus,
  Brain,
  ShieldCheck,
  Radio,
  Activity,
  Package,
  Plug,
  Network,
  LayoutTemplate,
  NotebookText,
  RotateCcw,
  X,
  Inbox,
  ArrowRight,
} from "lucide-react";
import {
  TidePrint,
  TeamContext,
  checks,
  findings,
  notes,
} from "./team-context";
import {
  generate,
  sceneTime,
  identity,
  conversationWork,
  threadContext,
  recoverInterrupted,
} from "./team-work";
import {
  Coordination,
  eligible,
  initial as initialRound,
  progress,
  useChannelClock,
  useProposalEdit,
  type Round,
} from "./team-round";
import { gemma } from "./local-ai";
import {
  CompanionTheme,
  ArtifactViewer,
  ApprovalCard,
  UndoAction,
  WorkspaceSidebar,
  WorkspacePanel,
  ChoicePicker,
  BotHandoff,
  BotCreator,
  type BotDialogTask,
  type BotTaskAction,
  BotTakeover,
  BotResumeStack,
  BotTemplatePicker,
  BotConnections,
  BotAssignment,
  BotBriefing,
  type BotConnection,
  BotActivityStream,
  BotDeliverables,
  BotWorkQueue,
  type BotWorkItem,
  BotProfile,
  BotPresence,
  BotAutonomy,
  BotConversation,
  botMessagePreview,
  BotChannels,
  BotRoutines,
  BotMemory,
  BotInbox,
  demoBots,
  type PersistentBot,
  type BotNotice,
  type BotRoutine,
  type BotDialogMessage,
} from "@companion-kit/react";
import "./team-demo.css";
import { TeamPeople } from "./team-people";
import { TeamOperations } from "./team-operations";
import { SetupGuide, Guide, caseStatus, type CaseProgress } from "./team-guide";
import "./team-guide.css";
import "./team-shell.css";
import { useTeamLab } from "./team-lab-context";
const people = {
  directory: "directory",
  "identity-card": "identity",
  switcher: "switcher",
  rail: "rail",
  "conversation-list": "recent",
} as const;
const operations = [
  "capture",
  "permissions",
  "collaboration",
  "intervention",
  "timeline",
] as const;
const tabs = [
  ...operations,
  ...(Object.keys(people) as (keyof typeof people)[]),
  "handoff",
  "resume-stack",
  "takeover",
  "Conversa",
  "Perfil",
  "Memória",
  "Autonomia",
  "Criar bot",
  "Rotinas",
  "Presença",
  "Entrada",
  "Atividade",
  "Entregas",
  "Fila",
  "Conexões",
  "Distribuir",
  "Modelos",
  "Resumo",
  "Plantão",
] as const;
type Tab = (typeof tabs)[number];
const uid = () => crypto.randomUUID();
function initial(launch: boolean) {
  const bots: PersistentBot[] = launch
    ? demoBots.map((b, i) => ({
        ...b,
        role: ["Qualidade", "Engenharia", "Produto"][i],
        status: "available",
        instructions: [
          "Informe os resultados por plataforma e destaque os bloqueios.",
          "Diferencie evidência de hipótese e indique como repetir os testes.",
          "Explique a decisão de lançamento e os próximos passos.",
        ][i],
        commands: [["/testes"], ["/diagnostico"], ["/aviso"]][i],
        soul: "",
        skills: [
          ["Testes", "Android"],
          ["Diagnóstico", "Risco"],
          ["Comunicação", "Versões"],
        ][i],
        activity: [
          "Conferiu 20 testes",
          "Revisou o relatório",
          "Preparou o aviso",
        ][i],
        description: [
          "Resume os testes por plataforma.",
          "Separa os riscos confirmados das hipóteses.",
          "Comunica decisões em linguagem simples.",
        ][i],
        memory: [
          [
            "Não tratar falhas como resolvidas sem novo teste.",
            "Distinguir versões de Android.",
          ],
          ["Não presumir causa sem logs."],
          ["Explicar o impacto primeiro."],
        ][i],
      }))
    : demoBots.map((b) => ({ ...b, status: "available" as const }));
  const brief = launch
    ? "18 de 20 testes passaram. No Android 14, entrar sem rede e restaurar a sessão falharam. A versão 2.4 está prevista para hoje, mas só pode sair após os dois testes passarem."
    : "Às 6h40, quatro famílias saíram de barco na maré baixa. Duas concederam entrevistas. Ambas pediram anonimato. A matéria fecha sexta.";
  const draft = launch
    ? "Vamos adiar a versão 2.4 até repetir os dois testes que falharam no Android 14."
    : "Às 6h40, na maré baixa, quatro famílias partiram de barco.";
  const question = launch
    ? "Quais testes precisamos repetir antes de lançar?"
    : "Escreva uma frase de abertura com a hora e a saída dos barcos, sem nomes.";
  const msgs: Record<string, BotDialogMessage[]> = {};
  bots.forEach(
    (b, i) =>
      (msgs[b.id] = [
        {
          id: uid(),
          authorId: b.id,
          text: (launch
            ? [
                "Dois cenários ficaram em vermelho na execução 248. Deixei o relatório aqui.",
                "As duas falhas são no Android 14. Vou precisar dos logs para isolar a causa.",
                "Deixei o aviso da 2.4 em aberto. A equipe de campo já pode instalar?",
              ]
            : [
                "Separei as anotações do cais. As duas entrevistas são anônimas.",
                "Cruzei os horários. A saída dos barcos está no diário de campo.",
                "Pensei em “Antes que a maré suba” para o título. O que acha?",
              ])[i],
        },
      ]),
  );
  msgs.rele[0].time = "09:12";
  msgs.rele[0].artifact = {
    title: launch ? "Execução 248" : "Diário de bordo",
    body: brief,
  };
  msgs.room = [
    {
      id: uid(),
      authorId: "vulto",
      time: "09:10",
      text: launch
        ? "A equipe de campo está esperando o aviso da 2.4. Já posso mandar?"
        : "Quero abrir a matéria de sexta com a saída dos barcos. Temos essa cena no diário?",
    },
  ];
  const requestId = uid();
  msgs.room.push(
    {
      id: requestId,
      authorId: "rele",
      time: "09:14",
      replyTo: msgs.room[0].id,
      assignedTo: "nadir",
      text: launch
        ? "Espera um pouco. Quais testes falharam na última execução?"
        : "Temos. Confere o horário e o que veio das entrevistas?",
    },
    {
      id: uid(),
      authorId: "nadir",
      time: "09:17",
      replyTo: requestId,
      workLabel: launch ? "Testes" : "Diário",
      text: launch
        ? "Entrada sem rede e restauração de sessão. As duas no Android 14."
        : "A saída está no diário. Eram 6h40, na maré baixa. Esse detalhe é nosso.",
      artifact: {
        title: launch ? "Relatório de testes" : "Anotações do cais",
        body: brief,
      },
    },
  );
  msgs.field = [
    {
      id: uid(),
      authorId: "vulto",
      time: "08:50",
      text: launch
        ? "Se a equipe atualizar antes de sair, o que acontece quando o sinal cair?"
        : "O que podemos citar das entrevistas sem identificar as famílias?",
    },
  ];
  const routines: BotRoutine[] = bots.map((b) => ({
    botId: b.id,
    id: b.id + "-review",
    title: launch ? "Revisão de lançamento" : "Revisão da pauta",
    instruction: question,
    trigger: "Segunda a sexta, 9h",
  }));
  return {
    bots,
    brief,
    draft,
    question,
    msgs,
    routines,
    id: "rele",
    shared: launch,
    askSource: {} as Record<string, boolean>,
    sidebarRight: false,
    sidebarLayout: undefined as
      import("@companion-kit/react").WorkspaceLayout | undefined,
    rosterWidth: undefined as number | undefined,
    trainingBot: undefined as string | undefined,
    cards: false,
    organization: { groups: [], pinned: [] } as BotWorkspaceOrganization,
    vault: [] as Stored[],
    customChannels: [
      {
        id: "room",
        name: launch ? "versão-2-4" : "fechamento",
        description: "Só as mensagens do canal são compartilhadas.",
        memberIds: bots.map((b) => b.id),
      },
      {
        id: "field",
        name: launch ? "comunicados" : "entrevistas",
        description: launch
          ? "Prepare o aviso de versão."
          : "Confira o consentimento das fontes.",
        memberIds: bots.map((b) => b.id),
      },
    ] as Channel[],
    channel: "room",
    recipients: {} as Record<string, string>,
    order: [] as string[],
    connections: {} as Record<string, boolean>,
    tasks: [
      {
        id: "rele/notes",
        botId: "rele",
        title: launch ? "Conferir testes com falha" : "Conferir o diário",
        time: "09:12",
        detail: brief,
        status: "done",
        artifact: {
          title: launch ? "Execução 248" : "Diário de bordo",
          body: brief,
        },
      },
      {
        id: "room/review",
        botId: "nadir",
        title: launch
          ? "Reproduzir falhas no Android 14"
          : "Revisar autorizações",
        time: "09:10",
        detail: launch ? findings.slice(0, 2).join(" ") : notes[1],
        status: "active",
      },
      {
        id: "room/write",
        botId: "vulto",
        title: launch ? "Preparar aviso de versão" : "Revisar abertura",
        time: "09:05",
        detail: draft,
        status: "queued",
      },
    ] as BotWorkItem[],
    edits: {} as Record<string, string>,
    drafts: {} as Record<string, string>,
    mission: undefined as CaseProgress | undefined,
    selection: -1,
    lead: draft,
    sent: "",
    read: {} as Record<string, string>,
    notices: [] as BotNotice[],
    deliveries: {} as Record<string, string>,
    rounds: {} as Record<string, Round>,
  };
}
export type TeamState = ReturnType<typeof initial>;
type Scale = 0 | 30 | 100;
type DemoProps = {
  guided: boolean;
  launch: boolean;
  shift?: boolean;
  size?: Scale;
  setup?: boolean;
  coordinated?: boolean;
  scene?: (state: TeamState) => TeamState;
  playground?: ReactNode;
};
export default function TeamDemo(props: DemoProps) {
  const key = "ck-team-scale-" + (props.launch ? "atlas" : "deriva");
  const [scale, changeScale] = useState<Scale>(() => {
    if (props.size) return props.size;
    try {
      const n = Number(sessionStorage.getItem(key));
      return !props.scene &&
        !props.coordinated &&
        !props.guided &&
        !props.setup &&
        (n === 30 || n === 100)
        ? n
        : 0;
    } catch {
      return 0;
    }
  });
  const [plantao, setPlantao] = useState(
    !!props.shift || (!!scale && !props.coordinated && !props.scene),
  );
  return (
    <Workspace
      {...props}
      key={String(props.launch) + scale}
      scale={scale}
      shift={plantao}
      onScale={(n) => {
        if (!props.scene)
          try {
            sessionStorage.setItem(key, String(n));
          } catch {}
        setPlantao(true);
        changeScale(n);
      }}
    />
  );
}
function Workspace({
  playground,
  scene,
  coordinated,
  setup,
  shift,
  guided,
  launch,
  scale,
  size: requestedSize,
  onScale,
}: DemoProps & { scale: Scale; onScale: (v: Scale) => void }) {
  const trUI = useKitCopy();
  const { navigation, preset, dispatch } = useTeamLab();
  const storage =
    "ck-team-v1-" +
    (launch ? "atlas" : "deriva") +
    (scale ? (requestedSize && !shift ? "-roster-" : "-scale-") + scale : "");
  const title = launch ? "Lançamento do Atlas" : "Redação Deriva";
  const fresh = () =>
    scale ? seedShift(initial(launch), launch, scale) : initial(launch);
  const [s, set] = useState(() => {
    if (scene) return scene(fresh());
    try {
      const saved = localStorage.getItem(storage);
      if (saved) {
        const value = JSON.parse(saved) as ReturnType<typeof initial>;
        const seed = initial(launch);
        const state = {
          ...seed,
          ...value,
          msgs: value.vault ? value.msgs : { ...seed.msgs, ...value.msgs },
          customChannels: value.vault
            ? value.customChannels
            : [
                ...seed.customChannels.map((c) => ({
                  ...c,
                  memberIds: value.bots.map((b) => b.id),
                })),
                ...(value.customChannels ?? []),
              ],
        };
        // Before the editor, the public bio also stored the private instructions.
        if (!value.recipients)
          state.bots = value.bots.map((b) => {
            const original = seed.bots.find((x) => x.id === b.id);
            if (!original || b.instructions !== undefined) return b;
            return {
              ...original,
              ...b,
              description: original.description,
              instructions:
                b.description === original.description
                  ? original.instructions
                  : b.description,
            };
          });
        if (scale) refreshDeskSamples(state, launch, scale, fresh);
        recoverInterrupted(state.msgs);
        return state;
      }
    } catch {}
    const s = fresh();
    if (coordinated) s.shared = true;
    return s;
  });
  const channels = s.customChannels;
  const primary = channels.find((c) => c.id === "room")!;
  const room = primary.name;
  const owner = primary.memberIds.includes(s.mission?.owner ?? "rele")
    ? (s.mission?.owner ?? "rele")
    : primary.memberIds[0];
  const [admin, chooseAdmin] = useState<Management>({
    action: "archives",
    id: "",
  });
  const [adminError, reportError] = useState("");
  const [feedback, announce] = useState<{ label: string; undo?: string }>();
  useEffect(() => {
    if (feedback) {
      const t = setTimeout(() => announce(undefined), 6500);
      return () => clearTimeout(t);
    }
  }, [feedback]);
  useEffect(() => {
    if (!feedback) return;
    const dismiss = (e: Event) => {
      if (e.target instanceof Element && !e.target.closest(".team-feedback"))
        announce(undefined);
    };
    document.addEventListener("pointerdown", dismiss);
    return () => document.removeEventListener("pointerdown", dismiss);
  }, [feedback]);
  const [small, resize] = useState(
    () => matchMedia("(max-width:1000px)").matches,
  );
  useEffect(() => {
    const query = matchMedia("(max-width:1000px)");
    function sync() {
      resize(query.matches);
    }
    query.addEventListener("change", sync);
    return () => query.removeEventListener("change", sync);
  }, []);
  const [documentRow, readDocument] = useState<BotDialogMessage>();
  const [template, chooseTemplate] = useState<PersistentBot>();
  const [focusMessageId, focusMessage] = useState<string>();
  const scrollPositions = useRef<Record<string, number>>({});
  const [panel, showPanel] = useState<
    "admin" | "list" | "source" | "reader" | "draft" | "settings" | null
  >(null);
  const [documentThread, documentIn] = useState("");
  const panelRef = useRef<HTMLElement>(null);
  const opener = useRef<HTMLElement | null>(null);
  function inspect(
    view: NonNullable<typeof panel>,
    row?: BotDialogMessage,
    origin = thread,
  ) {
    if (!panel) opener.current = document.activeElement as HTMLElement;
    if (
      guiding &&
      view === "reader" &&
      row &&
      s.mission &&
      row.id === status.report?.id
    )
      update({ mission: { ...s.mission, reviewed: row.id } });
    if (row) {
      readDocument(row);
      documentIn(origin);
    }
    expand(false);
    approve("");
    showPanel(view);
  }
  function closePanel() {
    showPanel(null);
    approve("");
    requestAnimationFrame(
      () =>
        opener.current?.isConnected &&
        opener.current.focus({ preventScroll: true }),
    );
  }
  useEffect(() => {
    if (!panel) return;
    panelRef.current?.scrollTo(0, 0);
    if (small || panel === "admin") panelRef.current?.focus();
    function escape(e: KeyboardEvent) {
      if (e.key === "Escape" && !e.defaultPrevented) closePanel();
    }
    document.addEventListener("keydown", escape);
    return () => document.removeEventListener("keydown", escape);
  }, [panel, small, documentRow?.id, admin.id, admin.action]);
  useChannelClock(s, set, launch);
  useEffect(() => {
    if (scene)
      window.parent.postMessage(
        { type: "ck-round-progress", round: s.rounds.room },
        location.origin,
      );
  }, [scene, s.rounds.room]);
  const [tab, selectTab] = useState<Tab>(shift ? "Plantão" : "Conversa");
  const originId = launch ? "room" : owner;
  const [building, build] = useState(!!setup && !shift);
  const [guiding, guide] = useState(guided && !shift);
  const presentation = "full" as const;
  useEffect(() => {
    if (scene) return;
    if (coordinated && !shift)
      open(
        primary.memberIds.includes(s.rounds.room?.policy.lead)
          ? s.rounds.room.policy.lead
          : owner,
        true,
        primary.id,
      );
    else if (guided && !shift) startGuide();
  }, [guided, coordinated]);
  const [expanded, expand] = useState(false);
  const trigger = useRef<HTMLButtonElement>(null);
  const menu = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!expanded) return;
    const dismiss = (event: Event) => {
      if (
        event.target instanceof Node &&
        !menu.current?.contains(event.target) &&
        !trigger.current?.contains(event.target)
      )
        expand(false);
    };
    const escape = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        expand(false);
        trigger.current?.focus();
      }
    };
    document.addEventListener("pointerdown", dismiss);
    document.addEventListener("focusin", dismiss);
    document.addEventListener("keydown", escape, true);
    return () => {
      document.removeEventListener("pointerdown", dismiss);
      document.removeEventListener("focusin", dismiss);
      document.removeEventListener("keydown", escape, true);
    };
  }, [expanded]);
  function go(t: Tab) {
    focusMessage(undefined);
    showPanel(null);
    selectTab(t);
    expand(false);
    approve("");
  }
  function startGuide(restart = false) {
    if (!s.mission || restart)
      update({ mission: { owner, start: s.msgs[originId].length } });
    guide(true);
    open(owner, launch);
  }
  function exitGuide() {
    guide(false);
  }
  const sections = [
    [
      "Bot",
      [
        ["Perfil", UserRound, "Instruções, habilidades e comandos"],
        ["Memória", Brain, "Preferências e fatos salvos"],
        ["Autonomia", ShieldCheck, "Ações que exigem aprovação"],
        ["Presença", Radio, "Disponibilidade e status"],
        ["Conexões", Plug, "Acesso aos dados do app"],
      ],
    ],
    [
      "Trabalho",
      [
        ["Plantão", Radio, "Pendências, intervenções e tamanho da equipe"],
        ["Resumo", NotebookText, "Visão geral da equipe"],
        ["Atividade", Activity, "Eventos recentes"],
        ["Entregas", Package, "Resultados das tarefas"],
        ["Distribuir", Network, "Atribuir trabalho aos bots"],
      ],
    ],
    [
      "Equipe",
      [
        ["directory", UsersRound, "Explorar os bots da equipe"],
        ["Criar bot", UserRoundPlus, "Configurar um novo bot"],
        ["Modelos", LayoutTemplate, "Começar com um perfil pronto"],
      ],
    ],
  ] as const;
  const [reset, confirmReset] = useState(false);
  const [lost, offline] = useState(false);
  const [pending, wait] = useState<Record<string, boolean>>({});
  const [errors, fail] = useState<
    Record<string, { who: string; replyTo?: string } | undefined>
  >({});
  const [approval, approve] = useState("");
  const running = useRef(new Map<string, AbortController>());
  useEffect(() => {
    document.title = trUI(title) + " · Companion Kit";
  }, [trUI, title]);
  useEffect(() => {
    const tasks = running.current;
    return () => {
      tasks.forEach((c) => c.abort());
      tasks.clear();
    };
  }, [title]);
  useEffect(() => {
    if (scene) return;
    try {
      localStorage.setItem(storage, JSON.stringify(s));
    } catch {
      offline(true);
    }
  }, [s, storage, scene]);
  const bot = s.bots.find((b) => b.id === s.id)!;
  const disabled = s.vault.filter((x) => x.disabled);
  const disabledIds = disabled.map((x) => x.id);
  function manage(id: string, action: Management["action"] | "profile") {
    announce(undefined);
    if (action === "profile") {
      open(id);
      go("Perfil");
      return;
    }
    chooseAdmin({ action, id });
    reportError("");
    inspect("admin");
  }
  const stored = s.vault.find((x) => x.id === admin.id);
  const reactivating = admin.action === "disable" && !!stored?.disabled;
  const lock =
    running.current.size > 0
      ? "Aguarde a resposta em andamento ou interrompa a execução antes de alterar a equipe."
      : undefined;
  const blocked =
    admin.action === "archives"
      ? undefined
      : (lock ??
        (["disable", "archive", "delete"].includes(admin.action) &&
        !reactivating
          ? cannotRemove(s, admin.id)
          : undefined));
  function applyAdmin(
    data: Parameters<BotAdminProps["onConfirm"]>[0],
    restore?: string,
  ) {
    if (running.current.size) {
      reportError("Aguarde o fim da execução.");
      return;
    }
    const change = restore
      ? { id: restore, action: "archives" as const }
      : admin;
    const next = manageTeam(s, change, data, !!restore || reactivating);
    if (typeof next === "string") {
      reportError(next);
      return;
    }
    const name = target(s, change.id)?.name;
    const label =
      restore || reactivating
        ? name + " voltou à equipe"
        : change.action === "archive"
          ? name + " foi arquivado"
          : change.action === "disable"
            ? name + " foi desativado"
            : change.action === "delete"
              ? name + " foi excluído"
              : change.action === "edit"
                ? "Canal atualizado"
                : "Perfil duplicado";
    if (building && change.action === "duplicate") next.trainingBot = next.id;
    set(next);
    preview(undefined);
    readDocument(undefined);
    fail({});
    go("Conversa");
    if (s.mission && !next.mission) exitGuide();
    announce({
      label,
      undo:
        change.action === "archive" ||
        (change.action === "disable" && !reactivating)
          ? change.id
          : undefined,
    });
  }
  const transfers = s.tasks.filter(
    (t) =>
      t.botId === admin.id &&
      !t.id.startsWith(admin.id + "/") &&
      t.status !== "done" &&
      t.status !== "cancelled",
  );
  const successor = primary.memberIds.find((id) => id !== admin.id);
  const impact =
    transfers.length &&
    successor &&
    !blocked &&
    ["delete", "disable", "archive"].includes(admin.action)
      ? (transfers.length === 1
          ? "Uma tarefa ficará pausada com "
          : transfers.length + " tarefas ficarão pausadas com ") +
        s.bots.find((b) => b.id === successor)?.name +
        "."
      : undefined;
  const isRoom = (id: string) => channels.some((c) => c.id === id);
  const channel = channels.find((c) => c.id === s.channel) ?? channels[0];
  const thread = s.shared ? channel.id : s.id;
  const lastId = s.msgs[thread].at(-1)?.id;
  useEffect(() => {
    if (tab === "Conversa" && (!small || !panel) && lastId)
      set((prev) =>
        prev.read[thread] === lastId
          ? prev
          : { ...prev, read: { ...prev.read, [thread]: lastId } },
      );
  }, [lastId, thread, tab, panel, small]);
  const [insert, preview] = useState<{ thread: string; question: string }>();
  const destination = s.shared ? "#" + channel.name : bot.name;
  const connected = s.connections[bot.id] !== false;
  const [reviewSource, askAccess] = useState("");
  useEffect(() => askAccess(""), [thread, bot.id, tab, connected]);
  const sourceLabel = launch ? "relatório de testes" : "caderno de campo";

  function update(p: Partial<typeof s>) {
    set((prev) => {
      if (!p.tasks && !p.notices) return { ...prev, ...p };
      const tasks = p.tasks ?? prev.tasks;
      const notices = p.notices ?? prev.notices;
      const decisions = new Map(
        notices
          .filter((n) => n.kind === "approval")
          .map((n) => [n.id, n.decision]),
      );
      const completed = new Set(
        tasks.filter((t) => t.status === "done").map((t) => t.id),
      );
      return {
        ...prev,
        ...p,
        tasks: tasks.map((t) =>
          t.status === "review" && decisions.get(t.id)
            ? {
                ...t,
                status:
                  decisions.get(t.id) === "approved"
                    ? ("done" as const)
                    : ("paused" as const),
                detail:
                  decisions.get(t.id) === "rejected"
                    ? "Revisão solicitada. " + t.detail
                    : t.detail,
              }
            : t,
        ),
        notices: notices.map((n) =>
          n.kind === "approval" && !n.decision && completed.has(n.id)
            ? { ...n, read: true, decision: "approved" as const }
            : n,
        ),
      };
    });
  }
  function open(
    id: string,
    shared = false,
    channelId = "room",
    messageId?: string,
  ) {
    if (shared) {
      const ids = channels.find((c) => c.id === channelId)?.memberIds;
      if (ids?.length && !ids.includes(id)) id = ids[0];
    }
    if (!s.bots.some((b) => b.id === id)) return;
    update({
      id,
      shared,
      channel: channelId,
    });
    go("Conversa");
    focusMessage(messageId);
    approve("");
  }
  function jump(origin: string, owner: string, message?: string) {
    const members = channels.find((c) => c.id === origin)?.memberIds;
    const target = message ? owner : (s.recipients[origin] ?? owner);
    open(
      members ? (members.includes(target) ? target : members[0]) : origin,
      isRoom(origin),
      origin,
      message,
    );
  }
  function draft(id: string, value: string) {
    if (errors[id]) fail((p) => ({ ...p, [id]: undefined }));
    set((prev) => ({ ...prev, drafts: { ...prev.drafts, [id]: value } }));
  }
  const shiftAttention = new Map<string, "decision" | "working">();
  for (const task of s.tasks) {
    if (
      !task.id.startsWith("shift-channel-") &&
      !task.id.includes("/shift-event-")
    )
      continue;
    const origin = task.id.split("/")[0];
    if (["review", "paused", "failed"].includes(task.status))
      shiftAttention.set(origin, "decision");
    if (task.status === "active" && !shiftAttention.has(origin))
      shiftAttention.set(origin, "working");
  }
  const activity = new Map<string, string>();
  for (const [id, rows] of Object.entries(s.msgs)) {
    for (const { task } of rows) {
      if (task?.status !== "running") continue;
      if (task.mode === "consult" && task.result)
        activity.set(task.from, "Conferindo o parecer…");
      else
        activity.set(
          task.to,
          task.mode === "consult"
            ? "Preparando parecer…"
            : "Assumindo a tarefa…",
        );
    }
    if (pending[id])
      activity.set(
        s.recipients[id] ?? (id === thread ? s.id : id),
        "Preparando resposta…",
      );
  }
  const base = {
    presentation,
    bots: s.bots.map((b) =>
      activity.has(b.id)
        ? { ...b, status: "busy" as const, activity: activity.get(b.id)! }
        : b,
    ),
    botId: s.id,
    onBotChange: (id: string) => {
      update({
        id,
        ...(s.shared ? { recipients: { ...s.recipients, [thread]: id } } : {}),
      });
      approve("");
    },
    onUpdateBot: (b: PersistentBot) =>
      set((prev) => ({
        ...prev,
        bots: prev.bots.map((x) =>
          x.id === b.id ? { ...b, status: x.status, activity: x.activity } : x,
        ),
      })),
  };
  function post(id: string, rows: BotDialogMessage[], notice?: BotNotice) {
    set((prev) => ({
      ...prev,
      bots: prev.bots.map((b) =>
        b.id === rows.at(-1)?.authorId
          ? {
              ...b,
              activity: isRoom(id)
                ? "Escreveu em #" + channels.find((c) => c.id === id)?.name
                : notice?.kind === "handoff"
                  ? "Delegou uma tarefa"
                  : notice?.kind === "routine"
                    ? "Concluiu a revisão"
                    : "Respondeu em privado",
            }
          : b,
      ),
      order: [id, ...prev.order.filter((x) => x !== id)],
      msgs: { ...prev.msgs, [id]: [...prev.msgs[id], ...rows] },
      tasks:
        notice && rows.at(-1)?.artifact
          ? [
              {
                id: id + "/" + rows.at(-1)!.id,
                botId: notice.botId,
                title: rows.at(-1)!.artifact!.title,
                detail: rows.at(-1)!.artifact!.body,
                time: notice.time,
                status: "done",
                artifact: rows.at(-1)!.artifact,
              },
              ...prev.tasks,
            ]
          : prev.tasks,
      notices: notice
        ? [{ ...notice, id: id + "/" + rows.at(-1)!.id }, ...prev.notices]
        : prev.notices,
    }));
  }
  const team = eligible(s, thread);
  const round = s.rounds[thread] ?? initialRound(team[0]?.id ?? "", launch);
  const featured =
    !!coordinated && s.shared && !thread.startsWith("shift-channel-");
  const ready = featured && round.phase === "idle";
  const finished =
    featured && (round.phase === "done" || round.phase === "cancelled");
  const source =
    ready && thread === "room"
      ? s.msgs[thread].find(
          (m) =>
            m.artifact?.title ===
            (launch ? "Relatório de testes" : "Anotações do cais"),
        )
      : undefined;
  const readingSource =
    source &&
    tab === "Conversa" &&
    (panel === "source" ||
      (panel === "reader" && documentRow?.id === source.id));
  const startLabel = launch ? "Investigar falhas" : "Preparar matéria";
  const coordinator = team.find((b) => b.id === round.policy.lead);
  const startReason =
    team.length < 3
      ? "São necessários três bots com acesso à fonte."
      : !coordinator
        ? "Escolha um coordenador nas opções do canal."
        : undefined;
  const example = launch
    ? "Investigue as falhas da versão 2.4"
    : "Prepare a matéria sobre a saída dos barcos";
  function begin(request?: { text: string; lead: string; replyTo?: string }) {
    if (
      !ready ||
      team.length < 3 ||
      !team.some((b) => b.id === (request?.lead ?? round.policy.lead))
    )
      return false;
    if (thread === "room" && dispatch) dispatch("start");
    else {
      const stamp = uid(),
        time = sceneTime(s.msgs[thread]);
      set((prev) =>
        progress(prev, thread, launch, "start", round, stamp, time, request),
      );
    }
    expand(false);
    if (panel === "settings" || readingSource) closePanel();
    return true;
  }
  const roundAction = (
    <div className="team-round-action">
      <button type="button" disabled={!!startReason} onClick={() => begin()}>
        {trUI.sample(startLabel)}
        <ArrowRight size={14} />
      </button>
      {startReason && <small>{trUI.sample(startReason)}</small>}
    </div>
  );
  const instructions = launch
    ? [
        {
          label: "Conferir falhas",
          text: "Quais testes bloqueiam a versão 2.4? Separe os sintomas das causas confirmadas.",
        },
        {
          label: "Preparar aviso",
          text: "Prepare um aviso curto para a equipe de campo com o impacto e a próxima verificação.",
        },
      ]
    : [
        {
          label: "Checar anonimato",
          text: "Confira quais detalhes identificam as famílias e proponha cortes.",
        },
        {
          label: "Editar abertura",
          text: "Reescreva a abertura em uma frase com o horário e a maré, sem identificar o local.",
        },
      ];
  const scriptedDemo = !!(scene || coordinated);
  async function send(
    id: string,
    text: string,
    who: string,
    routine?: BotRoutine,
    replyTo?: string,
  ) {
    if (running.current.has(id)) return false;
    const agent = s.bots.find((b) => b.id === who);
    if (
      !agent ||
      (isRoom(id) &&
        !channels.find((c) => c.id === id)?.memberIds.includes(who))
    )
      return false;
    if (source && id === thread && !routine && !text.includes("\n")) {
      const normalize = (v: string) =>
        v.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase();
      const command = normalize(text.trim());
      const named = team.find(
        (b) =>
          command.startsWith("@" + normalize(b.name) + " ") ||
          command.startsWith("@" + normalize(b.name) + ","),
      );
      const body = named
        ? command.slice(named.name.length + 1).replace(/^[, ]+/, "")
        : command;
      const intent = launch
        ? /^(investigue|investigar|analise|verifique|cheque)\b.*\b(falhas?|erros?|testes?)\b/
        : /^(prepare|preparar|escreva|redija|monte)\b.*\b(materia|abertura|reportagem)\b/;
      if (
        intent.test(body) &&
        !body.includes("?") &&
        begin({ text, lead: named?.id ?? who, replyTo })
      ) {
        draft(id, "");
        return true;
      }
    }
    const controller = new AbortController();
    running.current.set(id, controller);
    wait((p) => ({ ...p, [id]: true }));
    if (!routine) fail((p) => ({ ...p, [id]: undefined }));

    try {
      const scripted =
        coordinated && !routine && s.connections[who] !== false
          ? deskPrompts(id, launch, scale)?.find(
              (item) => item.question === text.trim(),
            )
          : undefined;
      const evidence =
        !scripted && s.connections[who] !== false
          ? decisionEvidence(launch, text)
          : undefined;
      const history = threadContext(s.msgs[id], s.bots, replyTo);
      const prompt = [
        identity(agent),
        s.connections[who] === false
          ? "Sem acesso à fonte do app. Peça dados se necessário."
          : launch
            ? "O lançamento do Atlas 2.4 está bloqueado. Repetir os dois testes no Android 14 antes de liberar."
            : "Ao sugerir um título ou abertura, use apenas a hora, o número de famílias e a cena no barco. Não cite nomes de lugares ou pessoas.",
        s.connections[who] === false ? "" : s.brief,
        isRoom(id)
          ? "Canal público da equipe."
          : "Preferências privadas: " + agent.memory.join(" "),
        history.text,
        replyTo
          ? "Em resposta a " + s.msgs[id].find((m) => m.id === replyTo)?.text
          : "",
        s.connections[who] !== false && !routine && s.selection >= 0
          ? "Referência selecionada: " +
            (launch
              ? checks[s.selection] + " " + findings[s.selection]
              : notes[s.selection])
          : "",
        text,
        evidence?.instruction ?? "",
      ].join("\n");
      const quick =
        scriptedDemo && s.connections[who] !== false
          ? instructions.findIndex((item) => item.text === text.trim())
          : -1;
      const guidedReply = (
        launch
          ? [
              "A entrada sem rede trava e a sessão salva não volta. O relatório não identifica a causa. Precisamos dos registros da execução 248.",
              "Equipe de campo, aguardem para instalar a 2.4. Vamos repetir os dois testes de acesso no Android 14 antes de liberar.",
            ]
          : [
              "Retire o nome do cais e corte a placa e a inscrição no casco. A hora e a maré situam a cena sem expor as famílias.",
              "Às 6h40, na maré baixa, quatro famílias partiram de barco.",
            ]
      )[quick];
      const generated =
        guidedReply ??
        scripted?.answer ??
        (await generate(
          prompt,
          s.connections[who] === false
            ? "Compartilhe o trecho que devo analisar ou permita a leitura da fonte."
            : (evidence?.fallback ?? s.draft),
          controller.signal,
        ));
      const conflict = evidence?.conflict.test(generated.trim());
      const answer = conflict && evidence ? evidence.fallback : generated;
      if (running.current.get(id) !== controller) return false;
      const time = coordinated
        ? sceneTime(s.msgs[id])
        : new Date().toLocaleTimeString("pt-BR", {
            hour: "2-digit",
            minute: "2-digit",
          });
      post(
        id,
        [
          {
            id: uid(),
            authorId: "user",
            replyTo,
            time,
            text: routine ? "Rotina · " + routine.title : text,
            mentionId: isRoom(id) ? who : undefined,
          },
          {
            id: uid(),
            authorId: who,
            text: answer,
            sourceFact: evidence?.label,
            contextSummary: [
              conflict
                ? "Resposta substituída pelos dados da fonte por conflito com o modelo"
                : gemma && !scripted && !guidedReply
                  ? "Gemma local"
                  : "Resposta simulada",
              s.connections[who] === false
                ? "Sem fonte do app"
                : launch
                  ? "Relatório de testes"
                  : "Caderno de campo",
              isRoom(id)
                ? "Sem memória privada"
                : agent.memory.length + " preferências privadas",
              history.count + " mensagens anteriores",
              replyTo ? "Resposta com citação" : "",
              s.connections[who] !== false && !routine && s.selection >= 0
                ? launch
                  ? checks[s.selection]
                  : "Trecho selecionado"
                : "",
            ]
              .filter(Boolean)
              .join(" · "),
            time,
            ...(routine
              ? { artifact: { title: routine.title, body: answer } }
              : {}),
          },
        ],
        routine
          ? {
              id: uid(),
              botId: who,
              title: routine.title,
              detail: answer,
              time: "Agora",
              kind: "routine",
            }
          : undefined,
      );
      if (!routine)
        set((prev) =>
          prev.drafts[id] === text || prev.drafts[id]?.trim() === text
            ? { ...prev, drafts: { ...prev.drafts, [id]: "" } }
            : prev,
        );
      return true;
    } catch {
      if (!routine && running.current.get(id) === controller)
        fail((p) => ({
          ...p,
          [id]: { who, replyTo },
        }));
      return false;
    } finally {
      if (running.current.get(id) === controller) {
        running.current.delete(id);
        wait((p) => ({ ...p, [id]: false }));
      }
    }
  }
  async function taskAction(
    origin: string,
    mid: string,
    action: BotTaskAction,
    seed?: BotDialogMessage,
    complete?: (result: string) => void,
    delegatedFrom?: string,
  ) {
    const row = seed ?? s.msgs[origin]?.find((m) => m.id === mid);
    if (!row) return;
    const existing = row.task;
    const key = "task/" + mid;
    if (action.type === "open") {
      focusMessage(undefined);
      requestAnimationFrame(() => focusMessage(existing?.id));
      return;
    }
    if (existing?.status === "done" || existing?.status === "cancelled") return;
    function change(task: BotDialogTask, turn?: BotDialogMessage) {
      set((prev) => {
        if (!prev.msgs[origin]?.some((m) => m.id === mid)) return prev;
        const rows = prev.msgs[origin].map((m) =>
          m.id === mid ? { ...m, task } : m,
        );
        if (turn && !rows.some((m) => m.id === turn.id)) rows.push(turn);
        return { ...prev, msgs: { ...prev.msgs, [origin]: rows } };
      });
    }
    const stop = () => {
      running.current.get(key)?.abort();
      running.current.delete(key);
    };
    if (action.type === "pause" || action.type === "cancel") {
      if (!existing) return;
      stop();
      change({
        ...existing,
        status: action.type === "pause" ? "paused" : "cancelled",
        reason:
          action.type === "pause" ? "Pausada por você." : "Cancelada por você.",
      });
      return;
    }
    const target = "to" in action ? action.to : existing?.to;
    const agent = s.bots.find((b) => b.id === target);
    if (
      !agent ||
      (isRoom(origin) &&
        !channels.find((c) => c.id === origin)?.memberIds.includes(agent.id))
    )
      return;
    const from =
      existing?.from ??
      delegatedFrom ??
      (row.authorId === "user"
        ? (row.assignedTo ?? row.mentionId ?? s.id)
        : row.authorId);
    const lead = s.bots.find((b) => b.id === from);
    if (!lead) return;
    const task: BotDialogTask = {
      id: existing?.id ?? uid(),
      from,
      to: agent.id,
      mode:
        action.type === "consult" || action.type === "transfer"
          ? action.type
          : (existing?.mode ?? "transfer"),
      text: "text" in action ? action.text : (existing?.text ?? row.text),
      status: "running",
    };
    if (
      existing?.to === agent.id &&
      existing.text === task.text &&
      existing.result
    )
      task.result = existing.result;
    stop();
    change({ ...task });
    const controller = new AbortController();
    running.current.set(key, controller);
    const current = () => running.current.get(key) === controller;
    try {
      const consult = task.mode === "consult" && from !== agent.id;
      const briefFor = (b: PersistentBot) =>
        s.connections[b.id] === false ? "Sem acesso à fonte do app." : s.brief;
      const instruction = (b: PersistentBot) =>
        s.connections[b.id] === false
          ? "Use somente informações compartilhadas. Se necessário, peça o trecho relevante."
          : launch
            ? "Responda ao pedido. Quando tratar das falhas, explique o próximo passo sem inventar resultados."
            : "Responda ao pedido. Se propuser uma abertura, mantenha o anonimato das famílias. As entrevistas foram autorizadas, a identificação não.";
      const history = isRoom(origin)
        ? threadContext(s.msgs[origin], s.bots, mid).text
        : "";
      const desk = deskAdvice(origin, launch, scale);
      const expert = deskAdvice(agent.id, launch, scale);
      const handoff =
        deskPrompts(origin, launch, scale)?.find(
          (d) => d.question === task.text,
        )?.answer ??
        desk?.recommendation ??
        (consult ? expert?.summary : undefined);
      const observation = launch
        ? agent.id === "vulto"
          ? "Quem já está em campo pode ficar sem acesso ao abrir o app longe da rede."
          : "Dos 20 testes, dois falharam no Android 14. Os registros não permitem concluir que a sessão expirou."
        : agent.id === "vulto"
          ? "A hora e a maré ajudam a descrever a saída. Eu tiraria o nome do cais."
          : "As duas entrevistas foram anônimas. A contagem das quatro famílias veio do diário.";
      const decision = launch
        ? "Vou manter a 2.4 em espera e pedir uma nova execução dos dois testes antes de avisar a equipe."
        : "Vou usar só o que o diário confirma. Às 6h40, na maré baixa, quatro famílias saíram de barco.";
      const respond = async (
        prompt: string,
        fallback: string,
        signal: AbortSignal,
      ) => {
        if (!scriptedDemo) return generate(prompt, fallback, signal);
        await new Promise((resolve) => setTimeout(resolve, 1100));
        return fallback;
      };
      const advice =
        task.result ||
        (await respond(
          [
            identity(agent),
            briefFor(agent),
            history,
            consult
              ? "Dê um parecer para " + lead.name + "."
              : "Conclua o trabalho recebido.",
            task.text,
            instruction(agent),
            "Em até 40 palavras, diga qual é o risco e qual evidência falta. Não presuma a causa.",
          ].join("\n"),
          s.connections[agent.id] === false
            ? "Preciso do trecho da fonte para avaliar o pedido."
            : scriptedDemo
              ? (handoff ?? (consult ? observation : decision))
              : launch
                ? "Ainda faltam os resultados de dois testes no Android 14."
                : "As famílias autorizaram as entrevistas, mas pediram anonimato.",
          controller.signal,
        ));
      if (!current()) return;
      let answer = advice;
      if (consult) {
        task.result = advice;
        change(
          { ...task, reason: lead.name + " está conferindo o parecer." },
          {
            id: task.id + "-opinion-" + agent.id,
            authorId: agent.id,
            time: coordinated
              ? sceneTime(s.msgs[origin])
              : new Date().toLocaleTimeString("pt-BR", {
                  hour: "2-digit",
                  minute: "2-digit",
                }),
            text: advice,
            workLabel: "Parecer",
            mentionId: lead.id,
            contextSummary: [
              gemma && !scriptedDemo ? "Gemma local" : "Resposta simulada",
              isRoom(origin)
                ? "Conversa do canal"
                : "Somente o pedido compartilhado",
              s.connections[agent.id] === false
                ? "Sem fonte do app"
                : sourceLabel,
            ].join(" · "),
          },
        );
        answer = await respond(
          [
            identity(lead),
            briefFor(lead),
            history,
            "Sem repetir a análise, recomende uma decisão com base no parecer de " +
              agent.name +
              ".",
            task.text,
            advice,
            instruction(lead),
            "Escreva apenas a decisão e o próximo passo em duas frases curtas. Não repita o parecer.",
          ].join("\n"),
          s.connections[lead.id] === false
            ? "Vou aguardar a validação da fonte antes de decidir."
            : scriptedDemo
              ? s.connections[agent.id] === false
                ? "Faltou acesso à fonte. Vou aguardar o trecho antes de fechar o parecer."
                : (desk?.summary ?? decision)
              : s.draft,
          controller.signal,
        );
      }
      if (!current()) return;
      const author = consult ? lead : agent;
      const time = coordinated
        ? sceneTime(s.msgs[origin])
        : new Date().toLocaleTimeString("pt-BR", {
            hour: "2-digit",
            minute: "2-digit",
          });
      const title = launch ? "Parecer de lançamento" : "Revisão da matéria";
      const conflict =
        s.connections[author.id] !== false && reviewConflict(launch, answer);
      const response: BotDialogMessage = {
        id: task.id,
        authorId: author.id,
        workLabel: consult ? "Síntese" : "Entrega",
        time,
        text: conflict
          ? "A sugestão diverge da fonte. Confira os dados antes de enviar. " +
            s.draft
          : answer,
        ...(consult ? {} : { mentionId: lead.id }),
        contextSummary: [
          gemma && !scriptedDemo ? "Gemma local" : "Resposta simulada",
          consult
            ? "Parecer de " + agent.name + " revisado por " + lead.name
            : "Transferência de " + lead.name + " para " + agent.name,
          "Pedido compartilhado sem memória privada",
          ...[agent, ...(consult ? [lead] : [])].map(
            (b) =>
              b.name +
              (s.connections[b.id] === false
                ? " sem acesso à fonte"
                : " com acesso à fonte"),
          ),
        ].join(" · "),
        artifact: {
          title,
          body:
            s.connections[author.id] === false
              ? answer
              : (launch ? "Relatório de testes" : "Caderno de campo") +
                "\n\n" +
                s.brief +
                (conflict
                  ? "\n\nO parecer divergiu da fonte. Confira a sugestão original da equipe antes de enviar.\n\n" +
                    s.draft
                  : "\n\nParecer de " + author.name + "\n\n" + answer),
        },
      };
      const notice: BotNotice = {
        id: origin + "/" + task.id,
        botId: author.id,
        title,
        detail: response.text,
        time,
        kind: "handoff",
      };
      set((prev) => {
        const rows = prev.msgs[origin];
        if (!rows || rows.some((m) => m.id === task.id)) return prev;
        return {
          ...prev,
          order: [origin, ...prev.order.filter((x) => x !== origin)],
          msgs: {
            ...prev.msgs,
            [origin]: [
              ...rows.map((m) =>
                m.id === mid
                  ? {
                      ...m,
                      task: {
                        ...task,
                        status: "done" as const,
                        result: advice,
                      },
                    }
                  : m,
              ),
              response,
            ],
          },
          notices: [notice, ...prev.notices],
        };
      });
      complete?.(response.text);
    } catch {
      if (current())
        change({
          ...task,
          status: "failed",
          reason: "Gemma indisponível. Retome quando a conexão voltar.",
        });
    } finally {
      if (current()) running.current.delete(key);
    }
  }
  const paused = s.msgs[thread].flatMap((m) =>
    m.task && (m.task.status === "paused" || m.task.status === "failed")
      ? [
          {
            id: m.id,
            title: m.task.text,
            checkpoint: m.task.text,
            reason: m.task.reason ?? "Aguardando retomada",
            botId: m.task.to,
          },
        ]
      : [],
  );
  const latestTask = s.msgs[thread].find((m) => m.task?.id === lastId)?.task;
  const questions =
    coordinated && s.selection < 0
      ? deskPrompts(thread, launch, scale)
      : undefined;
  const followUp =
    questions?.find(
      (q) =>
        !s.msgs[thread].some(
          (m) => m.authorId === "user" && m.text === q.question,
        ),
    ) ?? questions?.[0];
  const suggestion = !connected
    ? "Que informação ainda preciso fornecer?"
    : followUp
      ? followUp.question
      : latestTask?.status === "done"
        ? launch
          ? "Que risco ainda precisa ser verificado depois dessa análise?"
          : "Como a revisão muda a abertura da matéria?"
        : s.selection >= 0
          ? launch
            ? "Como validar “" + checks[s.selection] + "”?"
            : s.selection
              ? "O que podemos publicar com esta autorização?"
              : "Proponha uma abertura com os fatos do diário."
          : thread === "field"
            ? launch
              ? "Como avisar quem está sem rede sobre o adiamento?"
              : "O que as famílias autorizaram publicar nas entrevistas?"
            : s.shared
              ? launch
                ? "Que decisão devemos registrar no canal?"
                : "Que título factual descreve a saída dos barcos na maré baixa?"
              : s.id === "nadir"
                ? launch
                  ? "Que riscos ainda estão em aberto?"
                  : "O que ainda precisamos checar com as fontes?"
                : s.id === "vulto"
                  ? "Escreva um resumo de uma frase."
                  : s.question;
  const isReport = (row: BotDialogMessage) =>
    launch &&
    (row.artifact?.title === "Relatório de testes" ||
      row.artifact?.title === "Execução 248");
  const currentRound = s.rounds[thread];
  const dialog = {
    ...base,
    workingIds:
      currentRound?.phase === "running"
        ? currentRound.step >= 2
          ? [currentRound.policy.lead]
          : currentRound.agents.slice(
              1 + currentRound.step,
              currentRound.policy.parallel ? 3 : 2 + currentRound.step,
            )
        : [],
    delegationHint: s.shared
      ? "Pedido e contexto recente do canal"
      : "Só o pedido, sem o histórico privado",
    hideSwitcher: true,
    richComposer: true,
    selectedSource:
      connected && s.selection >= 0
        ? {
            title: launch ? checks[s.selection] : "Trecho do caderno de campo",
            excerpt: launch ? findings[s.selection] : notes[s.selection],
            onRemove: () => update({ selection: -1 }),
          }
        : undefined,
    instructions: source
      ? [{ label: startLabel, text: example }, ...instructions]
      : instructions,
    renderMessageFooter: (row: BotDialogMessage) =>
      finished && row.id === round.lastId ? (
        <Coordination
          s={s}
          set={set}
          thread={thread}
          launch={launch}
          featured={featured}
          footer
        />
      ) : null,
    renderArtifact: (row: BotDialogMessage) =>
      isReport(row) ? (
        <div
          className={source?.id === row.id ? "team-round-source" : undefined}
        >
          <button
            className="atlas-report"
            onClick={() => {
              inspect("source", row);
            }}
          >
            <span>
              <ListChecks size={17} /> {trUI("Testes da versão 2.4")}{" "}
              <ChevronRight size={16} />
            </span>
            <span className="tc-bars" aria-hidden>
              {Array.from({ length: 20 }, (_, i) => (
                <i key={i} />
              ))}
            </span>
            <span>
              <b>{trUI("18 passaram")}</b>
              <em>{trUI("2 falharam")}</em>
            </span>
          </button>
          {source?.id === row.id && !readingSource && roundAction}
        </div>
      ) : !launch && row.id === source?.id ? (
        <div className="team-round-source">
          <button
            className="team-notebook"
            type="button"
            onClick={() => inspect("reader", row)}
          >
            <FilePenLine size={16} />{" "}
            <span>{trUI.sample(row.artifact?.title)}</span>
            <ChevronRight size={15} />
          </button>
          {!readingSource && roundAction}
        </div>
      ) : !launch && row.artifact?.title === "Diário de bordo" ? (
        <button className="deriva-story" onClick={() => inspect("source", row)}>
          <TidePrint />
          <span>
            <b>{trUI("Antes que a maré suba")}</b>
            <small>{trUI("Matéria · Editar abertura")}</small>
          </span>
          <ChevronRight size={16} />
        </button>
      ) : null,
    onOpenArtifact: (row: BotDialogMessage) => {
      inspect("reader", row);
    },
    focusMessageId,
    scrollPositions: scrollPositions.current,
    onTaskAction: taskAction,
    beforeComposer: (
      <Coordination
        s={s}
        set={set}
        launch={launch}
        thread={thread}
        featured={featured}
      >
        {errors[thread] && s.drafts[thread] && !pending[thread] ? (
          <div className="team-retry" role="alert">
            {trUI("Gemma não respondeu. Reenviar para")}{" "}
            {s.bots.find((b) => b.id === errors[thread]?.who)?.name}?
            <button
              onClick={() =>
                send(
                  thread,
                  s.drafts[thread],
                  errors[thread]!.who,
                  undefined,
                  errors[thread]?.replyTo,
                )
              }
            >
              {trUI("Tentar novamente")}
            </button>
          </div>
        ) : paused.length === 1 ? (
          <button
            className="team-idea team-stopped"
            onClick={() => {
              focusMessage(undefined);
              requestAnimationFrame(() => focusMessage(paused[0].id));
            }}
          >
            <MessagesSquare size={14} /> {trUI("Ver pedido original")}
          </button>
        ) : paused.length ? (
          <BotResumeStack
            presentation="compact"
            bots={s.bots}
            tasks={paused}
            onResume={(t, to) =>
              taskAction(thread, t.id, {
                type: "reassign",
                to,
                text: t.checkpoint,
              })
            }
          />
        ) : !connected ? (
          reviewSource === bot.id ? (
            <ApprovalCard
              variant="compact"
              status="pending"
              approvalId={bot.id}
              title={trUI.label(
                "Permitir que " + bot.name + " leia o " + sourceLabel + "?",
              )}
              description={trUI(
                "O acesso vale para os próximos pedidos neste navegador.",
              )}
              approveLabel="Permitir leitura"
              rejectLabel="Manter bloqueado"
              onDecision={(decision) => {
                askAccess("");
                if (decision === "approve")
                  update({
                    askSource: { ...s.askSource, [bot.id]: false },
                    connections: { ...s.connections, [bot.id]: true },
                  });
              }}
            />
          ) : (
            <button className="team-idea" onClick={() => askAccess(bot.id)}>
              <ShieldCheck size={15} />
              {trUI("Sem acesso ao")} {trUI.sample(sourceLabel)}{" "}
              {trUI("· Revisar acesso")}
            </button>
          )
        ) : insert?.thread === thread ? (
          <div className="team-insert">
            <strong>
              {trUI("Incluir na mensagem para")} {trUI.sample(destination)}?
            </strong>
            <p>{trUI.sample(insert.question)}</p>
            <button onClick={() => preview(undefined)}>
              {trUI("Cancelar")}
            </button>
            <button
              onClick={() => {
                draft(
                  thread,
                  [s.drafts[thread], insert.question]
                    .filter(Boolean)
                    .join("\n"),
                );
                preview(undefined);
                document
                  .querySelector<HTMLTextAreaElement>(".ck-bd-writer textarea")
                  ?.focus();
              }}
            >
              {trUI.label(
                s.drafts[thread] ? "Acrescentar ao rascunho" : "Incluir",
              )}
            </button>
          </div>
        ) : s.drafts[thread]?.startsWith("/") &&
          bot.commands?.some((c) => c.startsWith(s.drafts[thread])) ? (
          <div className="team-commands">
            {bot.commands
              .filter((c) => c.startsWith(s.drafts[thread]))
              .map((c) => (
                <button
                  key={c}
                  onClick={() => {
                    draft(thread, c + " ");
                    document
                      .querySelector<HTMLTextAreaElement>(
                        ".ck-bd-writer textarea",
                      )
                      ?.focus();
                  }}
                >
                  {c}
                </button>
              ))}
          </div>
        ) : featured && !s.drafts[thread] ? null : (
          <button
            className="team-idea"
            disabled={!!s.drafts[thread] || pending[thread]}
            onClick={() => {
              draft(thread, suggestion);
              document
                .querySelector<HTMLTextAreaElement>(".team-stage textarea")
                ?.focus();
            }}
          >
            {trUI.label(
              pending[thread]
                ? "Consultando " + bot.name + "…"
                : s.drafts[thread]
                  ? lost || scene
                    ? "Rascunho temporário"
                    : "Rascunho salvo neste navegador"
                  : suggestion,
            )}
            {!pending[thread] && !s.drafts[thread] && <ArrowRight size={15} />}
          </button>
        )}
      </Coordination>
    ),
    messages: {
      ...s.msgs,
      [thread]: (s.msgs[thread] ?? []).map((m) =>
        m.artifact && !m.artifact.approved && s.edits[m.id] !== undefined
          ? { ...m, artifact: { ...m.artifact, body: s.edits[m.id] } }
          : m,
      ),
    },
    drafts: s.drafts,
    onDraftChange: draft,
    onSend: send,
    onDelegateReply: (
      origin: string,
      text: string,
      to: string,
      replyTo: string,
      from: string,
    ) => {
      const source = s.msgs[origin]?.find((m) => m.id === replyTo);
      if (
        !source ||
        !s.bots.some((b) => b.id === to && b.status !== "away") ||
        !s.bots.some((b) => b.id === from) ||
        (isRoom(origin) &&
          !channels.find((c) => c.id === origin)?.memberIds.includes(to))
      )
        return false;
      const row: BotDialogMessage = {
        id: uid(),
        authorId: "user",
        replyTo,
        mentionId: to,
        text,
        time: sceneTime(s.msgs[origin]),
      };
      post(origin, [row]);
      void taskAction(
        origin,
        row.id,
        {
          type: "transfer",
          to,
          text: text + "\n\nMensagem citada: " + source.text,
        },
        row,
        undefined,
        from,
      );
      return true;
    },
    onReply: (id: string, text: string, who: string, reply: string) =>
      send(id, text, who, undefined, reply),
    pending,
  };
  const approvedRound =
    coordinated && s.shared ? s.rounds[thread]?.approved : undefined;
  const delivery = s.deliveries[s.id] ?? s.lead;
  const editProposal = useProposalEdit(set);
  const latestDocument =
    documentRow && s.msgs[documentThread]?.find((m) => m.id === documentRow.id);
  const approvedSnapshot = latestDocument?.artifact?.approved
    ? latestDocument.artifact.body
    : undefined;
  function deliver() {
    if (bot.autonomy !== "draft" && !primary.memberIds.includes(bot.id)) return;
    if (
      guiding &&
      s.mission &&
      status.step === 4 &&
      (bot.autonomy !== "ask" || approval === delivery)
    ) {
      update({
        mission: {
          ...s.mission,
          outcome: bot.autonomy === "draft" ? "private" : "published",
        },
      });
    }
    if (bot.autonomy === "draft") {
      draft(bot.id, delivery);
      open(bot.id);
      return;
    }
    if (bot.autonomy === "ask" && approval !== delivery) {
      approve(delivery);
      return;
    }
    update({ sent: delivery });
    post(
      "room",
      [
        {
          id: uid(),
          authorId: bot.id,
          text: delivery,
          artifact: {
            title: launch ? "Decisão da versão" : "Abertura revista",
            body: delivery,
          },
        },
      ],
      {
        id: uid(),
        botId: bot.id,
        title: "Entrega em #" + room,
        detail: delivery,
        time: "Agora",
        kind: "update",
      },
    );
    open(bot.id, true);
  }
  const items = [...conversationWork(s.msgs, s.bots), ...s.tasks];
  const work = {
    presentation,
    bots: base.bots,
    items,
    onItemsChange: (tasks: BotWorkItem[]) => {
      for (const item of tasks.filter((t) => t.linked)) {
        const [origin, mid] = item.id.split("/");
        const task = s.msgs[origin]?.find((m) => m.id === mid)?.task;
        if (
          task &&
          task.status !== "done" &&
          task.status !== "cancelled" &&
          items.find((t) => t.id === item.id)?.botId !== item.botId
        )
          void taskAction(origin, mid, {
            type: "reassign",
            to: item.botId,
            text: task.text,
          });
      }
      update({ tasks: tasks.filter((t) => !t.linked) });
    },
    onOpen: (item: BotWorkItem) => {
      const [origin, mid] = item.id.split("/");
      jump(
        origin,
        item.botId,
        mid === "notes"
          ? s.msgs.rele[0].id
          : mid === "review"
            ? s.msgs.room[1].id
            : mid === "write"
              ? s.msgs.room[0].id
              : mid,
      );
    },
  };
  const connection: BotConnection = {
    id: "source",
    name: launch ? "Relatório de testes" : "Caderno de campo",
    kind: "document",
    scope: launch ? "os resultados da versão 2.4" : "as notas da edição 08",
    access: "read",
    connected,
  };
  const threadInfo = <T,>(fn: (id: string) => T) =>
    Object.fromEntries(Object.keys(s.msgs).map((id) => [id, fn(id)]));
  const models = [gemma ? "Gemma local" : "Simulação"];
  const onTest = (b: PersistentBot, q: string) =>
    generate(
      [
        identity(b),
        "Teste isolado. Não há histórico nem dados do app.",
        q,
      ].join("\n"),
      "Simulação de " + b.name + " · " + b.description,
      AbortSignal.timeout(60000),
    );
  const artifacts = Object.entries(s.msgs)
    .flatMap(([origin, rows]) =>
      rows
        .filter(
          (m) =>
            m.artifact &&
            !isReport(m) &&
            m.artifact.title !== "Diário de bordo",
        )
        .map((row) => ({ origin, row })),
    )
    .reverse();
  const originLabel = (id: string) =>
    channels.find((c) => c.id === id)?.name
      ? "#" + channels.find((c) => c.id === id)!.name
      : s.bots.find((b) => b.id === id)?.name;
  const options = (cards: boolean) => (
    <WorkspaceActions
      id="team-more"
      menuRef={menu}
      groups={sections.map(
        ([heading, items]) =>
          [heading === "Bot" ? bot.name : heading, items] as const,
      )}
      presentation={cards ? "full" : "compact"}
      active={tab}
      label={(name) => (name === "directory" ? "Diretório" : name)}
      onSelect={(name) => {
        if (name === "Criar bot") chooseTemplate(undefined);
        go(name);
      }}
      onSwitch={(next) => {
        update({ cards: next });
        if (next) {
          trigger.current?.focus();
          inspect("settings");
        } else {
          closePanel();
          expand(true);
        }
      }}
      right={s.sidebarRight}
      onMove={
        small
          ? undefined
          : (right) => {
              update({ sidebarRight: right });
              expand(false);
              trigger.current?.focus();
            }
      }
    >
      {(ready || finished) && (
        <div className="team-action-section">
          <strong>
            {trUI("Canal · #")}
            {trUI.sample(channel.name)}
          </strong>
          <div className="ck-coord team-channel-policy">
            <ChannelLeader
              bots={team}
              policy={round.policy}
              onChange={(policy) => {
                if (thread === "room" && dispatch) dispatch(policy);
                else
                  set((prev) => ({
                    ...prev,
                    id: policy.lead,
                    recipients: { ...prev.recipients, [thread]: policy.lead },
                    rounds: { ...prev.rounds, [thread]: { ...round, policy } },
                  }));
              }}
            />
          </div>
          {ready && !source && roundAction}
        </div>
      )}
    </WorkspaceActions>
  );
  const runRoutine = async (r: BotRoutine) => {
    if (!(await send(r.botId, r.instruction, r.botId, r))) throw Error();
  };
  const overview = Object.entries(s.msgs).flatMap(([origin, rows]) =>
    rows.flatMap((m) =>
      m.task && ["failed", "paused"].includes(m.task.status)
        ? [
            {
              id: origin + "/" + m.id,
              botId: m.task.to,
              title: m.task.text,
              checkpoint: m.task.text,
              reason: m.task.reason ?? "Pausada",
            },
          ]
        : [],
    ),
  );
  const stopped = [
    ...overview,
    ...s.tasks
      .filter((t) => t.status === "paused")
      .map((t) => ({ ...t, checkpoint: t.title, reason: t.detail })),
  ];
  function seedPause() {
    const text = launch
      ? "Revalidar entrada sem rede no Android 14"
      : "Conferir autorização das entrevistas";
    post("room", [
      {
        id: uid(),
        authorId: owner,
        text,
        task: {
          id: uid(),
          from: owner,
          to: primary.memberIds.find((x) => x !== owner) ?? owner,
          text,
          mode: "transfer",
          status: "paused",
          reason: "Pausa de demonstração",
        },
      },
    ]);
  }
  const peopleView = Object.hasOwn(people, tab)
    ? people[tab as keyof typeof people]
    : null;
  const operation = operations.find((x) => x === tab);
  const teamPreviews = threadInfo((id) =>
    s.drafts[id]
      ? "Rascunho · " + botMessagePreview(s.drafts[id])
      : botMessagePreview(s.msgs[id].at(-1)?.text ?? ""),
  );
  const teamUnread = threadInfo((id) => {
    const rows = s.msgs[id],
      seen = rows.findIndex((r) => r.id === s.read[id]);
    return !rows.length || (id === thread && tab === "Conversa")
      ? 0
      : seen < 0
        ? Number(s.order.includes(id))
        : rows.length - seen - 1;
  });
  const tools: [Tab, string][][] = [
    [
      ["directory", "Equipe"],
      ["identity-card", "Ficha"],
      ["switcher", "Trocar bot"],
      ["rail", "Barra de bots"],
      ["conversation-list", "Recentes"],
      ["Presença", "Disponibilidade"],
    ],
    [
      ["Memória", "Memória"],
      ["capture", "Guardar mensagem"],
    ],
    [
      ["Autonomia", "Autonomia"],
      ["permissions", "Permissões"],
      ["Conexões", "Conexões"],
      ["takeover", "Assumir controle"],
    ],
    [
      ["Rotinas", "Rotinas"],
      ["timeline", "Execuções"],
    ],
    [
      ["Fila", "Fila"],
      ["Distribuir", "Distribuir"],
      ["intervention", "Intervir"],
      ["resume-stack", "Retomar"],
    ],
    [
      ["Atividade", "Atividade"],
      ["collaboration", "Colaboração"],
      ["handoff", "Delegar em #" + channel.name],
      ["Entregas", "Entregas"],
      ["Resumo", "Resumo"],
    ],
  ];
  const related = tools.find((group) => group.some(([t]) => t === tab));
  const status = caseStatus(
    s.mission ?? { owner, start: s.msgs[originId].length },
    s.msgs[originId],
  );
  const inOrigin = thread === originId && tab === "Conversa" && !panel;
  const reviewer = s.bots.find((b) => b.id === owner)!;
  const targetName = launch ? "#" + room : reviewer.name;
  const returnToCase = (mid?: string) => open(owner, launch, "room", mid);
  const question = launch
    ? "Quais falhas bloqueiam a versão 2.4 e o que precisamos repetir no Android 14?"
    : "Revise a abertura sem identificar as famílias. " + s.lead;
  type Prompt = [string, string, string?, (() => void)?];
  function nextAction(): Prompt {
    const { step, reply, task, report } = status;
    if (step === 0)
      return [
        launch
          ? "Decida se a versão 2.4 pode sair"
          : "Feche a matéria sobre a maré baixa",
        launch
          ? "Abra o relatório e examine uma falha. Depois, pergunte à equipe o que impede a liberação."
          : "Abra a matéria de " +
            reviewer.name +
            " e confira as fontes antes de editar a abertura.",
        panel === "source"
          ? undefined
          : launch
            ? "Ver testes"
            : "Abrir matéria",
        () => {
          returnToCase();
          inspect("source");
        },
      ];
    if (step === 1) {
      const asking = pending[originId];
      const hasDraft = !!s.drafts[originId]?.trim();
      return [
        asking
          ? "Aguardando a análise"
          : launch
            ? "Confira o impacto com a equipe"
            : "Peça uma leitura a " + reviewer.name,
        asking
          ? "A resposta vai aparecer em " + targetName + "."
          : hasDraft
            ? "Confira o rascunho em " + targetName + " e envie a mensagem."
            : launch
              ? "Pergunte em " +
                targetName +
                " o que precisa passar antes da liberação."
              : "Envie a abertura em privado e peça uma revisão de anonimato.",
        asking ? undefined : hasDraft ? "Ver rascunho" : "Preparar pergunta",
        () => {
          returnToCase();
          preview(undefined);
          if (!hasDraft) draft(originId, question);
          requestAnimationFrame(() =>
            document
              .querySelector<HTMLTextAreaElement>(".ck-bd-writer textarea")
              ?.focus(),
          );
        },
      ];
    }
    if (step === 2 && primary.memberIds.length < 2 && launch)
      return [
        "Convide um colega",
        "Para delegar, inclua mais um bot no canal de lançamento.",
        "Editar canal",
        () => manage("room", "edit"),
      ];
    if (step === 2 && s.bots.length < 2)
      return [
        "Amplie a equipe",
        "Crie um bot para receber a segunda opinião.",
        "Criar bot",
        () => {
          chooseTemplate(undefined);
          go("Criar bot");
        },
      ];
    if (step === 2) {
      const running = task?.task?.status === "running";
      const paused =
        task?.task && ["failed", "paused"].includes(task.task.status);
      return [
        running
          ? "Parecer em andamento"
          : paused
            ? "Retome o parecer"
            : "Peça uma segunda opinião",
        running
          ? "O resultado ficará na conversa de origem e na entrada."
          : paused
            ? "Retome a tarefa na mensagem de origem ou escolha outro responsável."
            : "Na resposta, use Delegar. Escolha outro bot e confira o texto antes de consultar.",
        running
          ? "Acompanhar na fila"
          : inOrigin
            ? "Localizar mensagem"
            : "Voltar à conversa",
        () =>
          running
            ? go("Fila")
            : jump(originId, reviewer.id, paused ? task?.id : reply?.id),
      ];
    }
    if (step === 3)
      return [
        "Leia o parecer",
        launch
          ? "Confira se o parecer considera as duas falhas antes de decidir."
          : "Verifique se o texto protege as famílias. Você pode editar uma cópia.",
        "Abrir parecer",
        () => inspect("reader", report, originId),
      ];
    if (step === 4)
      return [
        launch ? "Comunique a decisão" : "Feche a abertura",
        bot.autonomy === "draft" && panel === "draft"
          ? "Este bot só pode guardar um rascunho privado."
          : approval
            ? "Revise o destino e confirme o envio local."
            : "Revise o texto para #" +
              room +
              ". Só o que você aprovar será compartilhado.",
        panel === "draft"
          ? undefined
          : launch
            ? "Preparar decisão"
            : "Preparar abertura",
        () => {
          returnToCase();
          inspect("draft");
        },
      ];
    return [
      s.mission?.outcome === "private"
        ? "Rascunho privado salvo"
        : "Entrega registrada em #" + room,
      "A conversa e os documentos ficam disponíveis neste navegador.",
      "Concluir",
      exitGuide,
    ];
  }
  const guideStep = nextAction();
  const simulated = !!(scene || coordinated || !gemma);
  const pendingCount = s.notices.filter((n) => !n.read).length;
  const showDraft = !!approvedRound || !(coordinated || scene) || !!guiding;
  const shortcuts = (["Conversa", "Fila", "Rotinas"] as const).map((t) => {
    const Icon = {
      Conversa: MessagesSquare,
      Fila: ListChecks,
      Rotinas: CalendarClock,
    }[t];
    return (
      <button
        key={t}
        title={trUI(t)}
        aria-label={trUI(t)}
        aria-pressed={tab === t}
        onClick={() => go(t)}
      >
        {small && <Icon size={18} />}
        <span>{trUI(t)}</span>
      </button>
    );
  });

  const context = (
    <TeamContext
      launch={launch}
      selection={s.selection}
      select={(selection) =>
        update({
          selection,
          ...(guiding &&
          s.mission &&
          selection >= 0 &&
          (!launch || selection < 2)
            ? { mission: { ...s.mission, source: true } }
            : {}),
        })
      }
      destination={destination}
      copy={s.lead}
      edit={(lead) => {
        approve("");
        update({
          lead,
          ...(guiding && s.mission && lead.trim()
            ? { mission: { ...s.mission, source: true } }
            : {}),
        });
      }}
      sent={s.sent}
      ask={(q) => {
        preview({ thread, question: q });
        go("Conversa");
      }}
    />
  );
  return (
    <>
      <main
        className={"team-app " + (launch ? "atlas" : "deriva")}
        data-simulated={simulated}
        data-channel={s.shared}
        data-scene={!!scene}
      >
        <div className="team-top">
          <a
            href="#demos"
            aria-label={trUI("Voltar às demos")}
            title={trUI("Voltar às demos")}
          >
            <ArrowLeft size={16} />
            <span>{trUI("Demos")}</span>
          </a>
          <h1>{trUI.label(launch ? "Atlas" : "Deriva")}</h1>
          <span className="team-edition">
            {trUI.label(launch ? "Versão 2.4" : "Redação")}
          </span>
          <span className="team-engine">
            {scale ? (
              <>
                {scale} {trUI("bots")}
                <span className="team-engine-divider"> · </span>
              </>
            ) : null}
            {trUI.label(simulated ? "Simulação" : "Gemma local")}
            {trUI.label(
              lost
                ? " · Sem persistência"
                : !small && !scene && !scale && " · Dados neste navegador",
            )}
          </span>
          {!guiding && !building && !coordinated && !scene && !shift && (
            <button
              className="tg-launch"
              onClick={() => startGuide(!!s.mission?.outcome)}
            >
              <Play size={14} />
              {trUI.label(
                s.mission && !s.mission.outcome
                  ? "Retomar missão"
                  : "Iniciar missão",
              )}
            </button>
          )}
          <LanguageSwitch /> {playground}
          <button
            aria-label={trUI("Reiniciar demo")}
            title={trUI("Reiniciar demo")}
            onClick={() => confirmReset(!reset)}
          >
            <RotateCcw size={16} />
          </button>
        </div>
        {reset && (
          <div className="team-strip">
            {trUI("Apagar o histórico desta demo?")}
            <button onClick={() => confirmReset(false)}>
              {trUI("Cancelar")}
            </button>
            <button
              onClick={() => {
                running.current.forEach((c) => c.abort());
                running.current.clear();
                wait({});
                fail({});
                preview(undefined);
                scrollPositions.current = {};
                readDocument(undefined);
                chooseTemplate(undefined);
                exitGuide();
                const resetState = scene ? scene(fresh()) : fresh();
                if (coordinated) resetState.shared = true;
                set(resetState);
                confirmReset(false);
                approve("");
                go("Conversa");
              }}
            >
              {trUI("Apagar")}
            </button>
          </div>
        )}
        {building && (
          <SetupGuide
            s={s}
            small={small}
            exit={() => build(false)}
            create={() => {
              chooseTemplate(undefined);
              go("Criar bot");
            }}
            open={(id) => {
              document
                .querySelector<HTMLButtonElement>(
                  ".bw-trigger[aria-expanded=true]",
                )
                ?.click();
              jump(id, s.id);
              if (s.connections[s.recipients[id] ?? s.id] === false) return;
              requestAnimationFrame(() =>
                document
                  .querySelector<HTMLTextAreaElement>(".ck-bd-writer textarea")
                  ?.focus(),
              );
            }}
          />
        )}
        {guiding && (
          <Guide
            step={status.step}
            title={trUI.label(guideStep[0])}
            detail={guideStep[1]}
            action={guideStep[2]}
            onAction={guideStep[3] ?? exitGuide}
            exit={exitGuide}
          />
        )}
        <CompanionTheme
          tokens={
            s.rosterWidth
              ? { "--ck-user-roster": s.rosterWidth + "px" }
              : undefined
          }
          theme={launch ? "midnight" : "organic"}
          className={
            "team-layout team-harness" +
            (s.sidebarRight ? " roster-right" : "") +
            (panel ? " with-artifacts" : "")
          }
        >
          <WorkspaceSidebar
            railItems={
              [
                ["Conversa", MessagesSquare, "Conversa"],
                ["directory", UsersRound, "Equipe"],
                ["Plantão", Radio, "Plantão"],
                ["Fila", ListChecks, "Fila"],
                ["Rotinas", CalendarClock, "Rotinas"],
                ["Atividade", Activity, "Atividade"],
                ["Entregas", Briefcase, "Entregas"],
              ] as const
            }
            onNavigate={go}
            currentArea={tab}
            embedded
            inert={!!panel && small}
            width={s.rosterWidth}
            right={s.sidebarRight}
            onResizeWidth={(rosterWidth) => update({ rosterWidth })}
            attention={threadInfo((id) => {
              const phase = s.rounds[id]?.phase;
              if (shiftAttention.get(id) === "decision")
                return "decision" as const;
              if (
                phase === "blocked" ||
                phase === "review" ||
                s.msgs[id].some(
                  (m) =>
                    m.task?.status === "failed" || m.task?.status === "paused",
                )
              )
                return "decision" as const;
              if (
                phase === "running" ||
                shiftAttention.get(id) === "working" ||
                pending[id] ||
                s.msgs[id].some((m) => m.task?.status === "running")
              )
                return "working" as const;
              return "" as const;
            })}
            key={navigation}
            initialLayout={
              scene || preset ? navigation : (s.sidebarLayout ?? navigation)
            }
            onLayoutChange={
              scene || preset
                ? undefined
                : (sidebarLayout) => update({ sidebarLayout })
            }
            bots={[
              ...base.bots,
              ...disabled.flatMap((x) =>
                x.bot
                  ? [
                      {
                        ...x.bot,
                        status: "away" as const,
                        activity: "Desativado",
                      },
                    ]
                  : [],
              ),
            ]}
            disabledIds={disabledIds}
            onManage={manage}
            onShowArchive={() => manage("", "archives")}
            channels={channels}
            organization={s.organization}
            onRenameBot={(id, name) =>
              set((prev) => ({
                ...prev,
                bots: prev.bots.map((b) => (b.id === id ? { ...b, name } : b)),
              }))
            }
            onOrganizationChange={(organization) => update({ organization })}
            onCreateChannel={(name, memberIds) => {
              if (!memberIds.length) return;
              const id = uid();
              const recipient = memberIds[0];
              set((prev) => ({
                ...prev,
                customChannels: [
                  ...prev.customChannels,
                  { id, name, memberIds, description: "Canal da equipe" },
                ],
                msgs: { ...prev.msgs, [id]: [] },
                recipients: { ...prev.recipients, [id]: recipient },
                order: [id, ...prev.order],
              }));
              open(recipient, true, id);
            }}
            activeId={thread}
            order={[
              ...s.order,
              ...["room", "rele", "field", "nadir", "vulto"].filter(
                (id) => !s.order.includes(id),
              ),
            ]}
            presentation={small ? "compact" : "focus"}
            collapsible={!small}
            onOpen={(id) => {
              if (disabledIds.includes(id)) {
                manage(id, "disable");
                return;
              }
              jump(id, s.id);
              if (!small && (panel === "source" || panel === "list"))
                showPanel(panel);
            }}
            onCreate={() => {
              chooseTemplate(undefined);
              go("Criar bot");
            }}
            previews={teamPreviews}
            times={threadInfo((id) => s.msgs[id].at(-1)?.time ?? "")}
            activity={threadInfo((id) =>
              pending[id]
                ? "Respondendo…"
                : s.msgs[id].some((m) => m.task?.status === "running")
                  ? "Em andamento"
                  : s.msgs[id].some((m) => m.task?.status === "failed")
                    ? "Falhou"
                    : s.msgs[id].some((m) => m.task?.status === "paused")
                      ? "Pausada"
                      : "",
            )}
            unread={teamUnread}
          >
            <nav className="team-nav" aria-label={trUI("Navegação da equipe")}>
              <button
                className="team-inbox-link"
                title={trUI("Entrada")}
                aria-pressed={tab === "Entrada"}
                onClick={() => go("Entrada")}
              >
                <Inbox size={18} />
                <span>{trUI("Entrada")}</span>
                {pendingCount > 0 && <b>{pendingCount}</b>}
              </button>
              {small && shortcuts}
              {showDraft && (
                <button
                  className="team-prepare-link"
                  aria-label={trUI.label(
                    approvedRound
                      ? "Ver aprovação"
                      : launch
                        ? "Preparar decisão"
                        : "Preparar abertura",
                  )}
                  onClick={() => {
                    const approved =
                      approvedRound &&
                      [...s.msgs[thread]]
                        .reverse()
                        .find((m) => m.id === s.rounds[thread].approvedId);
                    if (approved) inspect("reader", approved);
                    else inspect("draft");
                    approve("");
                  }}
                  title={trUI.label(
                    approvedRound
                      ? "Ver aprovação"
                      : launch
                        ? "Preparar decisão"
                        : "Preparar abertura",
                  )}
                  aria-pressed={panel === "draft"}
                >
                  <FilePenLine size={18} />
                  <span>
                    {trUI.label(
                      approvedRound
                        ? small
                          ? "Aprovada"
                          : "Ver aprovação"
                        : small
                          ? "Preparar"
                          : launch
                            ? "Preparar decisão"
                            : "Preparar abertura",
                    )}
                  </span>
                </button>
              )}
            </nav>
          </WorkspaceSidebar>
          <section
            className="team-stage"
            inert={!!panel && small}
            data-screen={tab}
          >
            <WorkspaceToolbar
              optionsLabel={featured ? "Opções do canal" : undefined}
              trigger={trigger}
              files={!!panel && panel !== "settings" && panel !== "admin"}
              options={expanded || panel === "settings"}
              controls="team-more"
              onFiles={() =>
                panel && panel !== "settings" && panel !== "admin"
                  ? closePanel()
                  : inspect("list")
              }
              onOptions={() =>
                s.cards
                  ? panel === "settings"
                    ? closePanel()
                    : inspect("settings")
                  : expand(!expanded)
              }
              popup={expanded && options(false)}
            >
              {!small && shortcuts}
            </WorkspaceToolbar>
            {related && (
              <div className="tg-context">
                <ChoicePicker
                  glyph={ListChecks}
                  title={trUI("Mudar visualização")}
                  value={tab}
                  searchable={false}
                  fallback={related.map(([id, label]) => ({ id, label }))}
                  onSelect={(id) => {
                    if (id === "handoff") open(s.id, true, channel.id);
                    go(id as Tab);
                  }}
                />
                {tab === "permissions" && (
                  <ChoicePicker
                    title={trUI("Configurar acessos de")}
                    glyph={UserRound}
                    value={s.id}
                    fallback={s.bots.map((b) => ({
                      id: b.id,
                      label: b.name,
                      description: b.role,
                    }))}
                    onSelect={(id) => update({ id, shared: false })}
                  />
                )}
              </div>
            )}
            {tab === "Plantão" && (
              <TeamShift
                s={s}
                launch={launch}
                update={update}
                jump={jump}
                onTaskAction={taskAction}
                onOpen={work.onOpen}
                scale={scale}
                onScale={(n) => {
                  if (running.current.size) {
                    announce({
                      label:
                        "Aguarde a resposta ou interrompa a execução antes de trocar de equipe.",
                    });
                    return;
                  }
                  onScale(n);
                }}
              />
            )}
            {peopleView && (
              <TeamPeople
                view={peopleView}
                {...base}
                bots={
                  peopleView === "recent"
                    ? [...base.bots].sort(
                        (a, b) =>
                          (s.order.indexOf(a.id) < 0
                            ? Infinity
                            : s.order.indexOf(a.id)) -
                          (s.order.indexOf(b.id) < 0
                            ? Infinity
                            : s.order.indexOf(b.id)),
                      )
                    : base.bots
                }
                onBotChange={(id) => update({ id, shared: false })}
                onOpenChat={(id) => open(id)}
                onProfile={(id) => {
                  update({ id, shared: false });
                  go("Perfil");
                }}
                previews={teamPreviews}
                unread={teamUnread}
              />
            )}
            {operation && (
              <TeamOperations
                s={s}
                update={update}
                launch={launch}
                view={operation}
                presentation={presentation}
                open={(id) => open(id)}
                jump={jump}
                onRun={runRoutine}
                onTaskAction={taskAction}
              />
            )}
            {tab === "handoff" && (
              <BotHandoff
                key={bot.id + presentation}
                {...base}
                bots={base.bots.filter((b) => channel.memberIds.includes(b.id))}
                channel={"#" + channel.name}
                initialText={
                  launch
                    ? "Qual o impacto das falhas no Android 14?"
                    : "Podemos citar o horário da saída sem identificar as famílias?"
                }
                onHandoff={async (from, to, text, mode) => {
                  const row = {
                    id: uid(),
                    authorId: from,
                    mentionId: to,
                    text,
                  };
                  post(channel.id, [row]);
                  let result = "";
                  await taskAction(
                    channel.id,
                    row.id,
                    { type: mode, text, to },
                    row,
                    (answer) => {
                      result = answer;
                    },
                  );
                  if (!result) throw Error();
                  return result;
                }}
                onOpenResult={() => jump(channel.id, s.id)}
              />
            )}
            {tab === "takeover" && (
              <BotTakeover
                {...base}
                key={bot.id}
                task={
                  launch
                    ? "Revisar a fonte de testes"
                    : "Conferir o diário de campo"
                }
                reason={
                  "Permitir que " +
                  bot.name +
                  " consulte esta fonte nas próximas mensagens?"
                }
                preview={<blockquote>{trUI.sample(s.brief)}</blockquote>}
                onReturn={(action) =>
                  update({
                    connections: {
                      ...s.connections,
                      [bot.id]: action === "resume",
                    },
                    askSource: { ...s.askSource, [bot.id]: false },
                  })
                }
              />
            )}
            {tab === "resume-stack" && (
              <>
                <BotResumeStack
                  {...base}
                  tasks={stopped}
                  onResume={async (t, to) => {
                    if (s.tasks.some((x) => x.id === t.id))
                      update({
                        tasks: s.tasks.map((x) =>
                          x.id === t.id
                            ? { ...x, status: "active", botId: to }
                            : x,
                        ),
                      });
                    else {
                      const [origin, id] = t.id.split("/");
                      await taskAction(origin, id, {
                        type: "reassign",
                        to,
                        text: t.checkpoint,
                      });
                    }
                  }}
                />
                {!stopped.length && (
                  <button className="team-idea" onClick={seedPause}>
                    {trUI("Criar exemplo de pausa em #")}
                    {trUI.sample(room)}
                  </button>
                )}
              </>
            )}
            {tab === "Conversa" && (
              <>
                {s.shared ? (
                  <BotChannels
                    {...dialog}
                    channels={[channel]}
                    channelId={channel.id}
                  />
                ) : (
                  <BotConversation {...dialog} />
                )}
              </>
            )}
            {tab === "Modelos" && (
              <BotTemplatePicker
                presentation={presentation}
                bots={s.bots}
                onChoose={(b) => {
                  chooseTemplate(b);
                  go("Criar bot");
                }}
              />
            )}
            {tab === "Conexões" && (
              <BotConnections
                {...base}
                connections={[connection]}
                onConnectionChange={(id, c) =>
                  update({
                    askSource: { ...s.askSource, [id]: false },
                    connections: { ...s.connections, [id]: c.connected },
                  })
                }
              />
            )}
            {tab === "Distribuir" && <BotAssignment {...work} />}
            {tab === "Resumo" && <BotBriefing {...work} />}
            {tab === "Atividade" && <BotActivityStream {...work} />}
            {tab === "Entregas" && (
              <BotDeliverables
                {...work}
                items={items.filter((i) => i.artifact)}
              />
            )}
            {tab === "Fila" && <BotWorkQueue {...work} />}
            {tab === "Perfil" && (
              <BotProfile
                {...base}
                onTest={onTest}
                models={models}
                onOpenChat={(id) => open(id)}
              />
            )}
            {tab === "Memória" && (
              <BotMemory
                {...base}
                details={Object.fromEntries(
                  bot.memory.map((t) => [
                    t,
                    {
                      scope: "Privada",
                      source: initial(launch)
                        .bots.find((b) => b.id === bot.id)
                        ?.memory.includes(t)
                        ? launch
                          ? "Plano de testes"
                          : "Pauta da edição"
                        : "Editada por você",
                    },
                  ]),
                )}
              />
            )}
            {tab === "Autonomia" && <BotAutonomy {...base} />}
            {tab === "Presença" && (
              <BotPresence {...base} onOpenChat={(id) => open(id)} />
            )}
            {tab === "Criar bot" && (
              <BotCreator
                presentation={presentation}
                key={template?.id ?? "new"}
                bots={s.bots}
                template={template}
                onTest={onTest}
                models={models}
                onCancel={() => go(template ? "Modelos" : "Conversa")}
                onCreate={(b) => {
                  set((prev) => ({
                    ...prev,
                    connections: { ...prev.connections, [b.id]: false },
                    trainingBot: building ? b.id : prev.trainingBot,
                    bots: [...prev.bots, b],
                    msgs: {
                      ...prev.msgs,
                      [b.id]: [
                        {
                          id: uid(),
                          authorId: b.id,
                          text: b.description || b.role,
                        },
                      ],
                    },
                    order: [b.id, ...prev.order],
                  }));
                  update({ id: b.id, shared: false, channel: "room" });
                  go("Conversa");
                }}
              />
            )}
            {tab === "Rotinas" && (
              <>
                <p>
                  {trUI(
                    "Simule o horário da rotina para receber o resultado na conversa privada.",
                  )}
                </p>
                <BotRoutines
                  {...base}
                  routines={s.routines}
                  onRoutinesChange={(routines) => update({ routines })}
                  onRun={runRoutine}
                />
              </>
            )}
            {tab === "Entrada" && (
              <BotInbox
                {...base}
                items={s.notices}
                onItemsChange={(notices) => update({ notices })}
                onOpen={(n) => {
                  const [origin, mid] = n.id.split("/");
                  jump(
                    mid ? origin : n.kind === "update" ? "room" : n.botId,
                    n.botId,
                    mid,
                  );
                }}
              />
            )}
          </section>
          {panel && (
            <WorkspacePanel
              className="team-files"
              panelRef={panelRef}
              label={trUI.label(
                panel === "admin"
                  ? "Administrar equipe"
                  : panel === "settings"
                    ? "Opções do bot"
                    : "Painel de artefatos",
              )}
              heading={trUI.label(
                panel === "settings" ? "Opções do bot" : "Artefatos",
              )}
              hideHeader={panel === "admin"}
              onClose={closePanel}
              onBack={
                panel === "list" || panel === "settings"
                  ? undefined
                  : () => inspect("list")
              }
              groups={
                panel === "list"
                  ? [
                      {
                        label: "Área de trabalho",
                        files: [
                          {
                            id: "source",
                            title: launch
                              ? "Validação da versão 2.4"
                              : "Antes que a maré suba",
                            detail: launch
                              ? "Execução 248 · 2 falhas"
                              : "Matéria e fontes",
                            onOpen: () => inspect("source"),
                          },
                          {
                            id: "draft",
                            title: launch
                              ? "Decisão de lançamento"
                              : "Abertura da matéria",
                            detail: "Rascunho de " + bot.name,
                            draft: true,
                            onOpen: () => inspect("draft"),
                          },
                        ],
                      },
                      {
                        label: "Das conversas",
                        files: artifacts.map(({ origin, row }) => ({
                          id: row.id,
                          title: row.artifact!.title,
                          detail:
                            originLabel(origin) +
                            " · " +
                            (s.edits[row.id] !== undefined
                              ? "Cópia local"
                              : (row.time ?? "Hoje")),
                          onOpen: () => inspect("reader", row, origin),
                        })),
                      },
                    ]
                  : undefined
              }
            >
              {panel === "admin" && (
                <BotAdmin
                  key={admin.action + admin.id}
                  action={admin.action}
                  item={target(s, admin.id)}
                  bots={s.bots}
                  disabled={!!stored?.disabled}
                  archived={s.vault.filter((x) => !x.disabled)}
                  error={adminError}
                  blocked={blocked}
                  impact={impact}
                  onClose={closePanel}
                  onConfirm={applyAdmin}
                  onRestore={(id: string) => applyAdmin({}, id)}
                  onDelete={(id: string) => manage(id, "delete")}
                />
              )}
              {panel === "settings" && options(true)}
              {readingSource && (
                <div className="team-source-guide">
                  {roundAction}
                  {!startReason && (
                    <small>
                      {trUI("Ou escreva no canal “@")}
                      {trUI.sample(coordinator?.name)}{" "}
                      {trUI.sample(example.toLocaleLowerCase("pt-BR"))}”.
                    </small>
                  )}
                </div>
              )}
              {panel === "source" && context}
              {panel === "reader" && documentRow?.artifact && (
                <ArtifactViewer
                  onContentChange={
                    approvedSnapshot
                      ? undefined
                      : (_, content) =>
                          editProposal(
                            documentThread,
                            documentRow.id,
                            content,
                            Number(
                              documentRow.artifact?.title.match(
                                / · v(\d+)$/,
                              )?.[1],
                            ),
                          )
                  }
                  onDiscuss={(a) => {
                    jump(documentThread, documentRow.authorId, documentRow.id);
                    preview({
                      thread: documentThread,
                      question:
                        "Revise este documento e sugira melhorias.\n\n" +
                        a.name +
                        "\n" +
                        a.content,
                    });
                  }}
                  artifact={{
                    id: documentRow.id,
                    name: documentRow.artifact.title + ".md",
                    sessionId: documentThread,
                    sessionTitle:
                      originLabel(documentThread) +
                      (approvedSnapshot
                        ? " · Aprovado"
                        : s.edits[documentRow.id] !== undefined
                          ? " · Cópia local"
                          : ""),
                    workspaceId: storage,
                    version:
                      documentRow.artifact.title.match(/ · v(\d+)$/)?.[1] ??
                      "1",
                    content:
                      approvedSnapshot ??
                      s.edits[documentRow.id] ??
                      documentRow.artifact.body,
                    mediaType: "text/markdown",
                    canCopy: true,
                    canDownload: true,
                  }}
                />
              )}
              {panel === "draft" && (
                <div className="team-output">
                  <h2>
                    {trUI.label(
                      launch ? "Decisão de lançamento" : "Abertura da matéria",
                    )}
                  </h2>
                  <p>
                    {trUI.sample(bot.name)} ·{" "}
                    {trUI.label(
                      bot.autonomy === "draft"
                        ? "Só rascunhos privados"
                        : "Destino local em #" + room,
                    )}
                  </p>
                  <small>
                    {trUI.label(
                      launch
                        ? "Confira antes de enviar · 18 passaram, 2 falharam. O lançamento ainda está em análise."
                        : "Confira antes de enviar · 6h40, quatro famílias. Preserve o anonimato e não atribua falas.",
                    )}
                  </small>
                  <textarea
                    aria-label={trUI("Texto da entrega")}
                    value={delivery}
                    onChange={(e) => {
                      approve("");
                      update({
                        deliveries: {
                          ...s.deliveries,
                          [bot.id]: e.target.value,
                        },
                      });
                    }}
                  />
                  {!launch && delivery !== s.lead && (
                    <button
                      onClick={() => {
                        approve("");
                        update({
                          deliveries: { ...s.deliveries, [bot.id]: s.lead },
                        });
                      }}
                    >
                      {trUI("Usar abertura do editor")}
                    </button>
                  )}
                  {!s.shared && s.msgs[bot.id].length > 1 && (
                    <button
                      onClick={() => {
                        approve("");
                        update({
                          deliveries: {
                            ...s.deliveries,
                            [bot.id]:
                              s.msgs[bot.id].at(-1)!.artifact?.body ??
                              s.msgs[bot.id].at(-1)!.text,
                          },
                        });
                      }}
                    >
                      {trUI("Usar última mensagem privada")}
                    </button>
                  )}
                  {approval && (
                    <p role="status">
                      {trUI(
                        "Aprovar o envio apenas do texto acima para a equipe?",
                      )}
                    </p>
                  )}
                  {bot.autonomy !== "draft" &&
                    !primary.memberIds.includes(bot.id) && (
                      <p>
                        {trUI("Adicione")} {trUI.sample(bot.name)} {trUI("a #")}
                        {trUI.sample(room)} {trUI("antes de enviar.")}{" "}
                        <button onClick={() => manage("room", "edit")}>
                          {trUI("Editar canal")}
                        </button>
                      </p>
                    )}
                  <button
                    disabled={
                      (bot.autonomy !== "draft" &&
                        !primary.memberIds.includes(bot.id)) ||
                      !delivery.trim() ||
                      pending[bot.id] ||
                      pending.room ||
                      !!(bot.autonomy === "draft" && s.drafts[bot.id])
                    }
                    onClick={deliver}
                  >
                    {trUI.label(
                      bot.autonomy === "draft"
                        ? s.drafts[bot.id]
                          ? "Já existe um rascunho privado"
                          : "Salvar rascunho privado"
                        : bot.autonomy === "auto"
                          ? "Enviar ao canal"
                          : approval
                            ? "Aprovar e enviar"
                            : "Revisar envio",
                    )}
                  </button>
                </div>
              )}
            </WorkspacePanel>
          )}
          {feedback && !panel && (
            <div className="team-feedback" role="status">
              {feedback.undo ? (
                <UndoAction
                  actionId={feedback.undo}
                  presentation="inline"
                  label={trUI.label(feedback.label)}
                  onUndo={() => {
                    const id = feedback.undo!;
                    if (running.current.size) return false;
                    applyAdmin({}, id);
                  }}
                />
              ) : (
                feedback.label
              )}
              <button
                aria-label={trUI("Dispensar aviso")}
                onClick={() => announce(undefined)}
              >
                <X size={15} />
              </button>
            </div>
          )}
        </CompanionTheme>
      </main>
    </>
  );
}
