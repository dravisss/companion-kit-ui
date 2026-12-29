"use client";
import { useKitCopy } from "./locale";
import { MessageRevision } from "./revisions";
import * as Popover from "@radix-ui/react-popover";
import {
  createContext,
  useContext,
  useEffect,
  useState,
  useMemo,
  useLayoutEffect,
  useRef,
  useSyncExternalStore,
  type ReactNode,
} from "react";
import {
  createMockRuntime,
  createSession,
  empty,
  scopeKey,
  type RuntimeAdapter,
  type Scope,
  type ConversationDirectoryAdapter,
  type ArtifactLibraryAdapter,
  type VoiceAdapter,
  type Surface,
  type ConversationSummary,
  type ArtifactSummary,
  type CommandPayload,
  type Message,
} from "@companion-kit/core";
import {
  ScanEye,
  FolderOpen,
  FileText,
  Files as FilesIcon,
  Maximize2,
  PanelRight,
  AppWindow,
  PanelsTopLeft,
  Sparkles,
  MessageSquare,
  PanelLeft,
  PanelRightOpen,
  CircleCheck,
  LoaderCircle,
  ChevronDown,
  Ellipsis,
  ArrowLeft,
  ArrowDown,
  MessageCircle,
  Plus,
  Square,
  ListChecks,
  Minus,
  Minimize2,
} from "lucide-react";
import {
  ProceduralMascot,
  MascotLauncher,
  MascotArtProvider,
  resolveMascotState,
  type CharacterId,
  type CustomMascotConfig,
} from "./characters";
import {
  AgentComposer,
  demoAttachments,
  type ComposerSelection,
  type AgentComposerProps,
  ConversationSearch,
  MessageThread,
} from "./conversation";
import {
  ChoicePicker,
  demoAgents,
  demoSkills,
  demoModels,
  demoTools,
  type Choice,
} from "./pickers";
import { MissionMap } from "./mission-map";
import { RecoveryCard } from "./interruptions";
import { ApprovalCard, ArtifactViewer, type ResultArtifact } from "./results";
import { LiveVoicePanel } from "./realtime";
import { ResizableWindow, DockedSidebar, type WindowRect } from "./surfaces";
import "./companion.css";
import { companionThemes } from "./appearance";
import { useSessionAudio } from "./audio-session";
import { CompanionHUD, type CompanionHUDProps } from "./hud";
import { AudioLines } from "lucide-react";

export interface CompanionProviderProps {
  adapter: RuntimeAdapter;
  scope: Scope;
  directory?: ConversationDirectoryAdapter;
  library?: ArtifactLibraryAdapter;
  voice?: VoiceAdapter;
  /** Provide simulated voice for a gallery session without a voice adapter. */
  simulateVoice?: boolean;
  character?: CharacterId;
  mascot?: CustomMascotConfig;
  /** Inherit all presentation tokens from the host CSS. */
  theme?: keyof typeof companionThemes | "inherit";
  children?: ReactNode;
}
function useController(p: CompanionProviderProps) {
  const {
    adapter,
    directory,
    library,
    voice,
    theme = "organic",
    character = "sprout",
  } = p;
  const [scope, select] = useState(p.scope);
  const [drafts, write] = useState(new Map<string, string>());
  const [revisions, edit] = useState(new Map<string, Map<string, string>>());
  const [sendingRevisions, markSending] = useState(new Set<string>());
  const session = useMemo(
    () => createSession(adapter, scope),
    [adapter, scope],
  );
  const view = useSyncExternalStore(
    session.subscribe,
    session.getSnapshot,
    session.getSnapshot,
  );
  const [threads, list] = useState<ConversationSummary[]>([]);
  const [pageCount, pages] = useState(1);
  const [hasMore, moreAvailable] = useState(false);
  const [loadingThreads, fetching] = useState(false);
  const [error, warn] = useState("");
  const workspace = useMemo(
    () => ({ tenantId: scope.tenantId, workspaceId: scope.workspaceId }),
    [scope.workspaceId, scope.tenantId],
  );
  const ready = view.connection === "online";
  const supports = (k: keyof typeof view.snapshot.capabilities) =>
    ready && view.snapshot.capabilities[k].support === "supported";
  const audio = useSessionAudio(
    scope,
    voice,
    p.simulateVoice === true,
    supports("voice"),
  );
  const history = supports("conversationHistory");
  useEffect(() => {
    warn("");
    void session.connect();
    return session.disconnect;
  }, [session]);
  useEffect(() => {
    pages(1);
    list([]);
    moreAvailable(false);
  }, [directory, workspace]);
  useEffect(() => {
    if (!directory || !history) {
      fetching(false);
      moreAvailable(false);
      list([]);
      return;
    }
    let stopped = false,
      busy = false;
    const abort = new AbortController();
    async function refresh(showProgress = false) {
      if (busy || stopped) return;
      busy = true;
      if (showProgress) fetching(true);
      try {
        const found = new Map<string, ConversationSummary>();
        let cursor: string | undefined;
        const visited = new Set<string>();
        for (let i = 0; i < pageCount; i++) {
          const result = await directory!.list(workspace, {
            limit: 100,
            cursor,
            signal: abort.signal,
          });
          if (stopped) return;
          for (const x of result.items) {
            if (
              x.scope.workspaceId === workspace.workspaceId &&
              x.scope.tenantId === workspace.tenantId
            )
              found.set(x.scope.sessionId, x);
          }
          cursor = result.nextCursor ?? undefined;
          if (!cursor || visited.has(cursor)) {
            cursor = undefined;
            break;
          }
          visited.add(cursor);
        }
        list([...found.values()]);
        moreAvailable(!!cursor);
      } catch {
        if (!stopped) warn("Não foi possível atualizar o histórico.");
      } finally {
        busy = false;
        if (!stopped) fetching(false);
      }
    }
    void refresh(true);
    const timer = setInterval(refresh, 2000);
    return () => {
      stopped = true;
      abort.abort();
      clearInterval(timer);
    };
  }, [directory, workspace, history, view.snapshot.runs, pageCount]);
  const creating = useRef(false);
  async function create() {
    if (!directory || !supports("createConversation") || creating.current)
      return;
    creating.current = true;
    try {
      const next = await directory.create(workspace, {
        commandId: crypto.randomUUID(),
      });
      if (
        next.scope.workspaceId !== workspace.workspaceId ||
        next.scope.tenantId !== workspace.tenantId
      )
        throw Error();
      select(next.scope);
      return true;
    } catch {
      warn("Não foi possível criar a conversa.");
    } finally {
      creating.current = false;
    }
  }
  async function dispatch(payload: CommandPayload) {
    const receipt = await session.dispatch(payload);
    warn(receipt.accepted ? "" : receipt.message);
    return receipt.accepted;
  }
  const [plans, configure] = useState(new Map<string, ComposerSelection>());
  const [context, attach] = useState(new Map<string, Choice[]>());
  const id = scopeKey(scope);
  return {
    view,
    disconnected: adapter === disconnected,
    mascotName: p.mascot?.name,
    hostCharacter: p.character,
    scope,
    select,
    character,
    theme,
    directory,
    library,
    ...audio,
    threads,
    historyPages: {
      hasMore,
      loading: loadingThreads,
      onLoadMore: () => pages((n) => n + 1),
    },
    create,
    dispatch,
    supports,
    reconnect: () => session.connect(),
    error,
    selection: plans.get(id) ?? {},
    setSelection: (v: ComposerSelection) =>
      configure((old) => new Map(old).set(id, v)),
    attachments: context.get(id) ?? [],
    setAttachments: (v: Choice[]) => attach((old) => new Map(old).set(id, v)),
    isResending: (messageId: string) =>
      sendingRevisions.has(JSON.stringify([id, messageId])),
    async resend(
      messageId: string,
      payload: Extract<CommandPayload, { type: "sendMessage" }>,
    ) {
      const request = JSON.stringify([id, messageId]);
      if (sendingRevisions.has(request)) return false;
      markSending((old) => new Set(old).add(request));
      try {
        return await dispatch(payload);
      } finally {
        markSending((old) => {
          const next = new Set(old);
          next.delete(request);
          return next;
        });
      }
    },
    revisionDrafts: revisions.get(id) ?? new Map<string, string>(),
    editDraft: (messageId: string, text: string | undefined) =>
      edit((old) => {
        const next = new Map(old),
          byMessage = new Map(old.get(id));
        if (text === undefined) byMessage.delete(messageId);
        else byMessage.set(messageId, text);
        if (byMessage.size) next.set(id, byMessage);
        else next.delete(id);
        return next;
      }),
    draft: drafts.get(id) ?? "",
    setDraft: (text: string) => write((old) => new Map(old).set(id, text)),
  };
}
type Controller = ReturnType<typeof useController>;
const Context = createContext<Controller | null>(null);
function Session(p: CompanionProviderProps) {
  const trUI = useKitCopy();
  const value = useController(p);
  return (
    <MascotArtProvider mascot={p.mascot}>
      <Context.Provider value={value}>{trUI.sample(p.children)}</Context.Provider>
    </MascotArtProvider>
  );
}
export function CompanionProvider(p: CompanionProviderProps) {
  return (
    <Session key={JSON.stringify([p.adapter.id, scopeKey(p.scope)])} {...p} />
  );
}
export function useCompanion() {
  const value = useContext(Context);
  if (!value) throw Error("CompanionProvider ausente");
  return value;
}
function Demo({
  children,
  appearance,
  character,
  mode,
}: {
  character?: CharacterId;
  children: ReactNode;
  appearance?: CompanionProviderProps["theme"];
  mode?: Mode;
}) {
  const [mock] = useState(() => {
    const r = createMockRuntime({ workspaceId: "demo" });
    r.seedExamples();
    return r;
  });
  useEffect(() => () => mock.adapter.dispose?.(), [mock]);
  return (
    <CompanionProvider
      {...mock}
      simulateVoice
      theme={appearance}
      character={character}
      scope={{
        sessionId: mode === "history" ? "brief" : "first",
        workspaceId: "demo",
      }}
    >
      {children}
    </CompanionProvider>
  );
}
type Mode = "chat" | "tasks" | "voice" | "history" | "files";
export interface CompanionProps {
  /** Opt in to the gallery fixtures. Without a provider the default is disconnected. */
  demo?: boolean;
  floatingRect?: WindowRect;
  onFloatingRectChange?: (rect: WindowRect) => void;
  /** Current host location. The host supplies the same focus to its chat adapter. */
  pageFocus?: string;
  /** Optional interactive replacement for the focus line in panel headers. */
  contextIndicator?: ReactNode;
  character?: CharacterId;
  appearance?: CompanionProviderProps["theme"];
  hud?: Pick<
    CompanionHUDProps,
    | "variant"
    | "expanded"
    | "defaultExpanded"
    | "onExpandedChange"
    | "avoid"
    | "className"
    | "children"
    | "activity"
    | "title"
  >;
  emptyContent?: ReactNode;
  /** Additional host actions in the toolbar below the parked mascot. */
  mascotActions?: ReactNode;
  sidebarBreakpoint?: number;

  composer?: Pick<
    AgentComposerProps,
    | "onDictate"
    | "models"
    | "agents"
    | "skills"
    | "tools"
    | "attachmentOptions"
    | "onPreviewAttachment"
    | "resolvedModel"
    | "leading"
    | "placeholder"
    | "density"
  >;
  renderComposer?: (props: AgentComposerProps) => ReactNode;
  resolveLabel?: NonNullable<
    React.ComponentProps<typeof MessageThread>
  >["resolveLabel"];
  renderMessage?: NonNullable<
    React.ComponentProps<typeof MessageThread>
  >["renderMessage"];

  initialSurface?: Surface;
  initialMode?: Mode;
  host?: ReactNode;
  surface?: Surface;
  onSurfaceChange?: (s: Surface) => void;
}
const surfaces: Record<Surface, string> = {
  mascot: "Mascote",
  popover: "Compacto",
  floating: "Flutuante",
  sidebar: "Barra lateral",
  workspace: "Área de trabalho",
  fullscreen: "Tela cheia",
  hud: "HUD",
};
function Files({
  file,
  onFileChange,
}: {
  file?: ResultArtifact;
  onFileChange: (file?: ResultArtifact) => void;
}) {
  const trUI = useKitCopy();
  const { scope, library, supports, view } = useCompanion();
  const [files, set] = useState<ArtifactSummary[]>([]),
    [all, toggle] = useState(false),
    [query, search] = useState(""),
    [error, warn] = useState("");
  const root = useRef<HTMLElement>(null);
  const back = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    if (file) back.current?.focus({ preventScroll: true });
  }, [file]);
  const request = useRef<AbortController | null>(null);
  useEffect(() => {
    const abort = new AbortController();
    set([]);
    warn("");
    if (library && supports("artifactIndex"))
      void library
        .list(
          { workspaceId: scope.workspaceId, tenantId: scope.tenantId },
          {
            sessionId: all ? undefined : scope.sessionId,
            query,
            limit: 100,
            signal: abort.signal,
          },
        )
        .then((page) => {
          if (!abort.signal.aborted)
            set(
              page.items.filter(
                (x) =>
                  x.scope.workspaceId === scope.workspaceId &&
                  x.scope.tenantId === scope.tenantId &&
                  (all || x.scope.sessionId === scope.sessionId),
              ),
            );
        })
        .catch(() => {
          if (!abort.signal.aborted) warn("Arquivos indisponíveis.");
        });
    return () => {
      abort.abort();
      request.current?.abort();
    };
  }, [all, library, scope, query, view.snapshot.artifacts]);
  async function open(a: ArtifactSummary) {
    request.current?.abort();
    const own = (request.current = new AbortController());
    warn("");
    onFileChange(undefined);
    try {
      const result = await library!.get(a.scope, a.id, own.signal);
      if (own.signal.aborted) return;
      if (
        scopeKey(result.artifact.scope) !== scopeKey(a.scope) ||
        result.artifact.id !== a.id ||
        (a.version !== undefined && result.artifact.version !== a.version) ||
        result.content === undefined
      )
        throw Error();
      onFileChange({
        id: a.id,
        name: a.title,
        sessionId: a.scope.sessionId,
        sessionTitle:
          a.scope.sessionId === scope.sessionId ? "Deste chat" : "Outro chat",
        workspaceId: a.scope.workspaceId ?? "",
        version: a.version ?? "",
        mediaType: a.mediaType,
        content: result.content,
        canCopy: result.canCopy === true,
        canDownload: result.canDownload === true,
        expiresAt: result.expiresAt,
      });
    } catch {
      if (!own.signal.aborted) warn("Acesso indisponível. Atualize o arquivo.");
    }
  }
  return (
    <section className="ck-files" ref={root}>
      {file ? (
        <>
          <button
            type="button"
            className="ck-files-back"
            ref={back}
            onClick={() => {
              onFileChange(undefined);
              requestAnimationFrame(() => {
                const buttons =
                  root.current?.querySelectorAll<HTMLButtonElement>(
                    ".ck-file-item",
                  );
                if (buttons)
                  (
                    Array.from(buttons).find(
                      (b) =>
                        b.dataset.file ===
                        JSON.stringify([file.sessionId, file.id]),
                    ) ?? buttons[0]
                  )?.focus();
              });
            }}
          >
            <ArrowLeft size={16} /> {trUI("Voltar aos arquivos")}
          </button>
          <ArtifactViewer artifact={file} />
        </>
      ) : (
        <>
          <input
            aria-label={trUI("Buscar arquivos")}
            placeholder={trUI("Buscar arquivos")}
            value={query}
            onChange={(e) => search(e.target.value)}
          />
          <button
            type="button"
            className="ck-files-filter"
            onClick={() => toggle(!all)}
          >
            {trUI.label(all ? "Deste chat" : "Todos os chats")}
          </button>
          {files.map((a) => (
            <button
              className="ck-file-item"
              data-file={JSON.stringify([a.scope.sessionId, a.id])}
              aria-label={trUI.label(a.title)}
              key={scopeKey(a.scope) + a.id}
              onClick={() => open(a)}
            >
              <FileText size={17} />
              <span>
                {trUI.sample(a.title)}
                <small>
                  {trUI.label(
                    a.scope.sessionId === scope.sessionId
                      ? "Deste chat"
                      : a.scope.sessionId,
                  )}{" "}
                  {trUI("· v")}
                  {trUI.sample(a.version ?? "1")}
                </small>
              </span>
            </button>
          ))}
          {!files.length && !error && (
            <div className="ck-file-empty">
              <FilesIcon size={26} strokeWidth={1.45} />
              <strong>
                {trUI.label(
                  query ? "Nenhum resultado" : "Nenhum arquivo ainda",
                )}
              </strong>
              <p>
                {trUI.label(
                  query
                    ? "Ajuste o nome ou amplie a busca."
                    : "Os resultados da pesquisa aparecerão aqui.",
                )}
              </p>
            </div>
          )}
          {error && <p role="alert">{trUI.sample(error)}</p>}
        </>
      )}
    </section>
  );
}
function ComposerSlot({
  props,
  render,
}: {
  props: AgentComposerProps;
  render?: CompanionProps["renderComposer"];
}) {
  return render ? render(props) : <AgentComposer {...props} />;
}
function Experience({
  demo = false,
  floatingRect,
  onFloatingRectChange,
  pageFocus,
  contextIndicator,
  hud,
  emptyContent,
  mascotActions,
  sidebarBreakpoint,
  composer,
  renderComposer,
  renderMessage,
  resolveLabel,
  initialSurface = "workspace",
  initialMode = "chat",
  surface: external,
  onSurfaceChange,
  host,
}: CompanionProps) {
  const trUI = useKitCopy();
  const c = useCompanion(),
    { snapshot: s } = c.view;
  const themeStyle = c.theme === "inherit"
    ? undefined
    : (companionThemes[c.theme] as React.CSSProperties);
  const [local, set] = useState(initialSurface),
    surface = external ?? local;
  const [modes, setModes] = useState(new Map<string, Mode>());
  const key = scopeKey(c.scope);
  const mode = modes.get(key) ?? (modes.size === 0 ? initialMode : "chat");
  const tab = (m: Mode) => setModes((prev) => new Map(prev).set(key, m));
  const layout = useRef<HTMLDivElement>(null);
  const [wide, resize] = useState(false);
  const [left, showLeft] = useState(false),
    [right, showRight] = useState(false);
  const [openedArtifact, setOpenedArtifact] = useState<{
    scope: string;
    file: ResultArtifact;
  }>();
  useEffect(() => {
    const node = layout.current;
    if (!node) return;
    const observer = new ResizeObserver(([entry]) =>
      resize(entry.contentRect.width >= 900),
    );
    observer.observe(node);
    return () => observer.disconnect();
  }, [surface]);
  const expanded =
    wide && (surface === "workspace" || surface === "fullscreen");
  const selectedArtifact =
    openedArtifact?.scope === key ? openedArtifact.file : undefined;
  const readingArtifact =
    !!selectedArtifact &&
    ((expanded && right) || (!expanded && mode === "files"));
  const selectArtifact = (file?: ResultArtifact) =>
    setOpenedArtifact(file ? { scope: key, file } : undefined);
  const wasExpanded = useRef(expanded);
  useEffect(() => {
    if (wasExpanded.current && !expanded && right && selectedArtifact)
      tab("files");
    wasExpanded.current = expanded;
  }, [expanded, right, selectedArtifact]);
  useEffect(() => {
    if (expanded && (mode === "files" || mode === "history")) {
      if (mode === "files") showRight(true);
      else showLeft(true);
      tab("chat");
    }
  }, [expanded, mode]);

  const [rect, move] = useState<WindowRect>({
    x: 10,
    y: 10,
    width: 465,
    height: 550,
  });
  const prior = useRef<Surface>("workspace"),
    previousSurface = useRef<Surface>(surface);
  const full = useRef<HTMLDialogElement>(null),
    body = useRef<HTMLDivElement>(null);
  const pendingGates = s.approvals.filter((x) => x.status === "pending");
  const [viewingGate, viewGate] = useState<{ scope: string; id: string }>();
  const firstGate =
    pendingGates.find(
      (x) => viewingGate?.scope === key && viewingGate.id === x.id,
    ) ?? pendingGates[0];
  const active =
    s.runs.find(
      (x) =>
        x.id === firstGate?.runId &&
        ["running", "waiting", "queued"].includes(x.status),
    ) ??
    s.runs.find((x) => ["running", "waiting", "queued"].includes(x.status));
  const [selectedRun, pickRun] = useState<{ scope: string; id: string }>();
  const mission =
    (selectedRun?.scope === key
      ? s.runs.find((r) => r.id === selectedRun.id)
      : undefined) ??
    active ??
    s.runs.at(-1);
  const activeTasks = active
    ? s.tasks.filter((t) => t.runId === active.id)
    : [];
  const gate =
    mode === "tasks"
      ? s.approvals.find(
          (x) => x.status === "pending" && x.runId === mission?.id,
        )
      : firstGate;
  const generating = s.runs.find(
    (r) =>
      r.status === "running" &&
      s.messages.some(
        (m) => m.runId === r.id && m.role === "assistant" && !m.complete,
      ),
  );
  const cancellable =
    mode === "tasks"
      ? mission && ["running", "waiting", "queued"].includes(mission.status)
        ? mission
        : undefined
      : (generating ?? active);
  const other = c.threads.filter(
    (x) => x.scope.sessionId !== c.scope.sessionId && x.runStatus === "waiting",
  );
  const state = resolveMascotState({
    approval: !!firstGate || other.length > 0,
    activeRuns: active ? 1 : 0,
    error: !!c.error,
    done: s.runs.at(-1)?.status === "completed",
  });
  const hasMounted = useRef(false);
  const dock = useRef<HTMLDivElement>(null);
  const hudRoot = useRef<HTMLDivElement>(null);
  function change(next: Surface) {
    if (next === "fullscreen" && surface !== "fullscreen")
      prior.current = surface;
    set(next);
    onSurfaceChange?.(next);
  }
  useEffect(() => {
    const from = previousSurface.current;
    if (surface === "fullscreen" && from !== "fullscreen")
      prior.current = previousSurface.current;
    previousSurface.current = surface;
    if (surface === "fullscreen") full.current?.showModal();
    const panel = body.current?.closest(".ck-hub");
    if (from !== surface && surface === "mascot")
      dock.current?.querySelector<HTMLButtonElement>(".ck-char-trigger")
        ?.focus({ preventScroll: true });
    else if (from === "mascot" && surface === "popover")
      (layout.current?.querySelector<HTMLElement>("textarea:not(:disabled)") ??
        layout.current?.querySelector<HTMLElement>(".ck-surface-control"))
        ?.focus({ preventScroll: true });
    else if (from === "mascot" && surface === "hud")
      hudRoot.current?.querySelector<HTMLButtonElement>(".ck-hud-signal")
        ?.focus({ preventScroll: true });
    else if (hasMounted.current)
      panel
        ?.querySelector<HTMLButtonElement>(".ck-surface-control")
        ?.focus({ preventScroll: true });
    hasMounted.current = true;
  }, [surface]);
  const reading = useRef(false);
  const [updates, showUpdates] = useState(false);
  const last = s.messages.at(-1);
  const previous = useRef(last?.id);
  function jump() {
    const el = body.current;
    if (!el) return;
    el.scrollTop = el.scrollHeight;
    reading.current = false;
    showUpdates(false);
  }
  useLayoutEffect(() => {
    reading.current = false;
    showUpdates(false);
    if (body.current) body.current.scrollTop = 0;
  }, [mode, key, surface]);
  useLayoutEffect(() => {
    const el = body.current;
    if (mode !== "chat" || !el) return;
    const sent = last?.role === "user" && previous.current !== last.id;
    previous.current = last?.id;
    if (!s.messages.length) return;
    if (
      !sent &&
      (reading.current || el.querySelector(".ck-rev-editor:focus-within"))
    )
      showUpdates(true);
    else jump();
  }, [mode, key, last?.id, last?.text, s.approvals, s.artifacts, surface]);
  const history = !!c.directory && c.supports("conversationHistory");
  const files = !!c.library && c.supports("artifactIndex");
  const button = (
    label: string,
    icon: ReactNode,
    fn: () => void,
    pressed?: boolean,
  ) => (
    <button
      type="button"
      title={trUI.label(label)}
      aria-label={trUI.label(label)}
      data-rail={
        expanded && (label === "Histórico" || label === "Arquivos")
          ? "true"
          : undefined
      }
      aria-pressed={pressed}
      onClick={fn}
    >
      {icon}
      {pressed !== undefined && <span>{trUI.sample(label)}</span>}
    </button>
  );
  const title =
    c.threads.find((x) => x.scope.sessionId === c.scope.sessionId)?.title ??
    c.mascotName ?? "Companion";
  const [menu, setMenu] = useState<"history" | "views" | null>(null);
  const close = () => setMenu(null);
  const canCreate = !!c.directory && c.supports("createConversation");
  const canBrowse = history || canCreate;
  const views = {
    chat: "Conversa",
    history: "Histórico",
    voice: "Voz",
    tasks: "Missões",
    files: "Arquivos",
  };
  const panel = (
    kind: "views" | "history",
    label: string,
    trigger: ReactNode,
    children: ReactNode,
  ) => (
    <Popover.Root
      open={menu === kind}
      onOpenChange={(open) => setMenu(open ? kind : null)}
    >
      <Popover.Trigger
        className={"ck-" + kind + "-trigger"}
        title={trUI.label(label)}
        aria-label={trUI.label(label)}
      >
        {trigger}
      </Popover.Trigger>
      <Popover.Portal container={full.current ?? (c.theme === "inherit" ? layout.current : undefined)}>
        <Popover.Content
          className={"ck-hub-menu ck-menu-" + kind}
          style={themeStyle}
          data-ck-skin={c.theme}
          aria-label={trUI.label(label)}
          align={kind === "history" ? "start" : "end"}
          sideOffset={7}
          collisionPadding={10}
        >
          {children}
        </Popover.Content>
      </Popover.Portal>
    </Popover.Root>
  );
  const directory = (
    <ConversationSearch
      pageSize={menu === "history" ? 6 : 20}
      items={c.threads}
      {...c.historyPages}
      activeId={c.scope.sessionId}
      onSelect={(t) => {
        close();
        tab("chat");
        c.select(t.scope);
      }}
    />
  );
  const localMic = c.voice?.id === "companion-local-microphone";
  const entryProps: AgentComposerProps = {
    ...(demo
      ? {
          agents: c.supports("multiAgent") ? demoAgents : [],
          models: demoModels,
          skills: demoSkills,
          tools: c.supports("frontendTools") ? demoTools : [],
          attachmentOptions: c.supports("attachments") ? demoAttachments : [],
        }
      : {}),
    ...(surface === "popover" ? { density: "compact" as const } : {}),
    ...composer,
    voiceDemo:
      (demo || c.voice?.id === "companion-voice-fixture") &&
      !localMic &&
      c.supports("voice") &&
      c.audioState.status === "off",
    onLiveMode:
      c.supports("voice") && (c.voice || demo)
        ? () => {
            tab("voice");
            if (
              c.voice?.id === "companion-voice-fixture" &&
              c.audioState.status === "off"
            )
              void c.voice.connect(c.scope);
          }
        : undefined,
    selection: c.selection,
    onSelectionChange: c.setSelection,
    attachments: c.attachments,
    onAttachmentsChange: c.setAttachments,
    value: c.draft,
    onChange: c.setDraft,
    disabled: !c.supports("chat"),
    onSend: (payload) => c.dispatch({ type: "sendMessage", ...payload }),
  };
  // A revision appends a message with its own context. The composer's selections and draft stay intact.
  function canResend(message: Message) {
    const allowed = (options: Choice[] | undefined, id?: string) =>
      !id || !options || options.some((x) => x.id === id && !x.disabled);
    return (
      message.role === "user" &&
      message.complete &&
      c.supports("chat") &&
      (!message.agentId || c.supports("multiAgent")) &&
      (!message.toolIds?.length || c.supports("frontendTools")) &&
      (!message.contextRefs?.length || c.supports("attachments")) &&
      allowed(entryProps.agents, message.agentId) &&
      allowed(entryProps.models, message.modelId) &&
      allowed(entryProps.skills, message.skillId) &&
      (message.toolIds ?? []).every((id) => allowed(entryProps.tools, id)) &&
      (message.contextRefs ?? []).every((id) =>
        allowed(entryProps.attachmentOptions, id),
      )
    );
  }
  function resend(text: string, m: Message) {
    if (!canResend(m)) return false;
    const { agentId, modelId, skillId, toolIds, contextRefs } = m;
    return c.resend(m.id, {
      type: "sendMessage",
      text,
      agentId,
      modelId,
      skillId,
      toolIds,
      contextRefs,
    });
  }
  const hudFrame = (
    <CompanionHUD
      {...hud}
      pageFocus={pageFocus}
      simulatedChat={demo}
      title={hud?.title ?? c.mascotName}
      simulatedVoice={c.voice?.id === "companion-voice-fixture"}
      localMicrophone={localMic}
      subscribeLevel={c.voice?.subscribeLevel}
      host={host}
      snapshot={{ ...s, voice: c.audioState }}
      renderUserMessage={(m) => (
        <MessageRevision
          presentation="inline"
          versions={[m]}
          draft={c.revisionDrafts.get(m.id)}
          onDraftChange={(text) => c.editDraft(m.id, text)}
          disabled={!canResend(m)}
          pending={c.isResending(m.id)}
          onResend={(text) => resend(text, m)}
        />
      )}
      revisionDrafts={c.revisionDrafts}
      character={c.character}
      composer={{
        ...entryProps,
        voiceDemo: entryProps.voiceDemo && !!c.voice,
        onLiveMode: undefined,
      }}
      renderComposer={renderComposer}
      onDecision={
        c.supports("approvals")
          ? (approvalId, decision) =>
              c.dispatch({ type: "respondApproval", approvalId, decision })
          : undefined
      }
      onOpen={() => change("sidebar")}
      onMinimize={() => change("mascot")}
      onVoice={
        c.audioAllowed && c.voice
          ? async (action) => {
              const v = c.voice!;
              if (action === "connect") await v.connect(c.scope);
              else if (action === "disconnect") await v.disconnect();
              else if (action === "interrupt") await v.interrupt();
              else await v.setMuted(action === "mute");
            }
          : undefined
      }
    />
  );
  if (surface === "hud")
    return <div ref={hudRoot} className="ck-hud-frame">{hudFrame}</div>;
  const contents = (
    <div
      ref={layout}
      className="ck-hub-layout"
      data-reading-artifact={readingArtifact || undefined}
      data-ck-skin={c.theme}
      style={themeStyle}
      data-theme={c.theme}
    >
      {expanded && left && history && !readingArtifact && (
        <aside aria-label={trUI("Conversas")}>
          <strong>{trUI("Conversas")}</strong>
          {directory}
        </aside>
      )}

      <section
        className="ck-hub"
        data-mode={mode}
        data-theme={c.theme}
        aria-label={trUI("Companion")}
      >
        <div className="ck-hub-top">
          {mode === "chat" ? (
            <ProceduralMascot
              size={32}
              character={c.character}
              state={state}
              decorative
            />
          ) : (
            button("Conversa", <ArrowLeft />, () => tab("chat"))
          )}
          <div className="ck-hub-identity">
            {canBrowse ? (
              panel(
                "history",
                "Histórico · " + title,
                <>
                  <strong>{trUI.sample(title)}</strong>
                  <ChevronDown />
                </>,
                <>
                  {canCreate && (
                    <button
                      type="button"
                      onClick={async () => {
                        close();
                        if (await c.create()) tab("chat");
                      }}
                    >
                      <Plus />
                      {trUI("Novo chat")}
                    </button>
                  )}
                  {expanded && history && (
                    <button
                      type="button"
                      onClick={() => {
                        showLeft(!left);
                        close();
                      }}
                    >
                      <PanelLeft />
                      {trUI.label(
                        left ? "Recolher histórico" : "Fixar histórico",
                      )}
                    </button>
                  )}
                  {history && directory}
                </>,
              )
            ) : (
              <strong>{trUI.sample(title)}</strong>
            )}
            {contextIndicator && surface !== "fullscreen" ? (
              contextIndicator
            ) : pageFocus && surface !== "fullscreen" && mode === "chat" ? (
              <small
                className="ck-page-focus"
                role="status"
                aria-atomic="true"
                title={trUI.label("Em foco · " + pageFocus)}
              >
                <ScanEye size={14} aria-hidden="true" />
                <span>
                  <span className="ck-char-sr">{trUI("Em foco ·")} </span>
                  {trUI.sample(pageFocus)}
                </span>
              </small>
            ) : (
              <small role="status">
                {trUI.label(
                  mode !== "chat"
                    ? views[mode]
                    : gate
                      ? "Aguardando aprovação"
                      : active
                        ? "Em andamento"
                        : c.disconnected
                          ? "Indisponível"
                          : demo
                          ? "Simulação local"
                          : c.view.connection === "online"
                            ? s.capabilities.chat.source === "Gemma local"
                              ? "Gemma 3 · 1B"
                              : "Disponível"
                            : "Conectando",
                )}
              </small>
            )}
          </div>
          {c.voice &&
            c.audioState.status !== "off" &&
            mode !== "voice" &&
            button(
              "Desligar áudio",
              <AudioLines />,
              () => void c.voice?.disconnect(),
            )}
          {(c.supports("tasks") || files) &&
            panel(
              "views",
              "Opções da conversa",
              <Ellipsis />,
              <>
                {mode !== "chat" &&
                  button(
                    "Conversa",
                    <MessageCircle />,
                    () => {
                      close();
                      tab("chat");
                    },
                    false,
                  )}
                {c.supports("tasks") &&
                  button(
                    "Missões",
                    <ListChecks />,
                    () => {
                      close();
                      tab("tasks");
                    },
                    mode === "tasks",
                  )}
                {files &&
                  button(
                    "Arquivos",
                    <FolderOpen />,
                    () => {
                      close();
                      expanded ? showRight(!right) : tab("files");
                    },
                    expanded ? right : mode === "files",
                  )}
              </>,
            )}
          <ChoicePicker
            title={trUI("Superfície")}
            className="ck-surface-control"
            glyph={PanelsTopLeft}
            align="end"
            fallback={Object.entries(surfaces).map(([id, label], i) => {
              const Icon = [
                Sparkles,
                MessageSquare,
                AppWindow,
                PanelRight,
                PanelsTopLeft,
                Maximize2,
                AudioLines,
              ][i];
              return {
                id,
                label,
                icon: <Icon size={16} />,
                description: [
                  "Manter só a presença",
                  "Consulta junto ao mascote",
                  "Arrastar e redimensionar",
                  "Reservar espaço à direita",
                  "Explorar conversas e arquivos",
                  "Usar a janela inteira",
                  "Acompanhar sem cobrir o aplicativo",
                ][i],
              };
            })}
            value={surface}
            onSelect={(v) => change(v as Surface)}
            variant="icon"
          />
          {surface === "fullscreen"
            ? button("Sair da tela cheia", <Minimize2 />, () =>
                change(prior.current),
              )
            : surface !== "floating" &&
              surface !== "sidebar" &&
              button("Minimizar", <Minus />, () => change("mascot"))}
        </div>
        {other.length > 0 && (
          <div className="ck-other-approvals">
            {other.map((t) => (
              <button
                key={t.scope.sessionId}
                onClick={() => {
                  c.select(t.scope);
                  tab("chat");
                }}
              >
                {trUI("Aprovação pendente ·")} {trUI.sample(t.title)}
              </button>
            ))}
          </div>
        )}
        <div
          className="ck-hub-body"
          ref={body}
          onScroll={(e) => {
            const el = e.currentTarget;
            reading.current =
              el.scrollHeight - el.clientHeight - el.scrollTop > 28;
            if (!reading.current) showUpdates(false);
          }}
        >
          {c.view.connection === "syncing" && (
            <small role="status">{trUI("Atualizando conversa…")}</small>
          )}
          {active && !c.supports("background") && (
            <small>
              {trUI(
                "O trabalho em segundo plano não está confirmado. Mantenha esta sessão aberta.",
              )}
            </small>
          )}

          {mode === "history" && history && (
            <ConversationSearch
              items={c.threads}
              {...c.historyPages}
              activeId={c.scope.sessionId}
              onSelect={(t) => {
                tab("chat");
                c.select(t.scope);
              }}
            />
          )}
          {mode === "files" && !expanded && files && (
            <Files
              key={key}
              file={selectedArtifact}
              onFileChange={selectArtifact}
            />
          )}
          {mode === "voice" &&
            (!c.supports("voice") || (!demo && !c.voice)) && (
              <div className="ck-pending-nav">
                <span role="status">
                  {trUI("Voz indisponível nesta sessão.")}
                </span>
                <button type="button" onClick={() => tab("chat")}>
                  {trUI("Continuar por texto")}
                </button>
              </div>
            )}
          {mode === "voice" && c.supports("voice") && (demo || c.voice) && (
            <LiveVoicePanel
              demo={demo || c.voice?.id === "companion-voice-fixture"}
              scope={c.scope}
              adapter={c.voice}
              sessionOwned
              onText={() => tab("chat")}
            />
          )}
          {mode === "tasks" && mission && s.runs.length > 1 && (
            <ChoicePicker
              glyph={ListChecks}
              title={trUI("Missão")}
              fallback={s.runs
                .slice()
                .reverse()
                .map((r, i) => ({
                  id: r.id,
                  label: r.label || "Missão " + (s.runs.length - i),
                  description: pendingGates.some((g) => g.runId === r.id)
                    ? "Decisão pendente"
                    : ((
                        {
                          running: "Em curso",
                          queued: "Na fila",
                          waiting: "Aguardando",
                          completed: "Concluída",
                          failed: "Falhou",
                          cancelled: "Cancelada",
                        } as Record<string, string>
                      )[r.status] ?? r.status),
                  hint: "#" + (s.runs.length - i) + " · " + r.id.slice(-6),
                }))}
              value={mission.id}
              onSelect={(id) => pickRun({ scope: key, id })}
            />
          )}
          {mode === "tasks" && mission && (
            <MissionMap
              key={mission.id}
              goal={{
                id: mission.id,
                runId: mission.id,
                title: mission.label || "Missão",
                status: mission.status,
              }}
              tasks={s.tasks}
              agents={
                c.supports("multiAgent")
                  ? s.agents.map((agent, index) =>
                      demo
                        ? {
                            ...agent,
                            character: (
                              ["bot", "ghost", "sprout"] as CharacterId[]
                            )[index % 3],
                          }
                        : agent,
                    )
                  : []
              }
              defaultView={c.supports("multiAgent") ? "tree" : "list"}
            />
          )}
          {mode === "chat" &&
            active &&
            activeTasks.length > 0 &&
            c.supports("tasks") && (
              <button
                className="ck-strip"
                onClick={() => {
                  pickRun({ scope: key, id: active.id });
                  tab("tasks");
                }}
              >
                <span>
                  {gate ? (
                    <CircleCheck size={15} />
                  ) : (
                    <LoaderCircle size={15} />
                  )}
                  {trUI.sample(gate ? gate.title : (activeTasks.find((t) => t.status === "running")?.title ?? "Em andamento"))}
                </span>
                <small>
                  {activeTasks.filter((t) => t.status === "completed").length}{" "}
                  {trUI("de")} {activeTasks.length}
                </small>
              </button>
            )}
          {mode === "chat" && (
            <MessageThread
              key={key}
              canResend={canResend}
              isResending={c.isResending}
              revisionDrafts={c.revisionDrafts}
              onRevisionDraftChange={c.editDraft}
              onResend={resend}
              character={demo ? c.character : c.hostCharacter}
              messages={s.messages}
              renderMessage={renderMessage}
              resolveLabel={
                resolveLabel ??
                ((kind, id) => {
                  const choices = {
                    agent: entryProps.agents,
                    model: entryProps.models,
                    skill: entryProps.skills,
                    tool: entryProps.tools,
                    attachment: entryProps.attachmentOptions,
                  }[kind];
                  return choices?.find(
                    (item) => item.id === id && !item.disabled,
                  )?.label;
                })
              }
            />
          )}
          {(mode === "tasks" || mode === "chat") &&
            !s.runs.length &&
            !s.messages.length &&
            ((demo && surface !== "popover") || !!emptyContent) &&
            (emptyContent ?? (
              <div className="ck-hub-start">
                {mode === "tasks" ? (
                  <ol
                    className="ck-mission-preview"
                    aria-label={trUI("Etapas da pesquisa")}
                  >
                    {(["bot", "ghost", "sprout"] as const).map(
                      (character, i) => (
                        <li key={character}>
                          <ProceduralMascot
                            character={character}
                            size={44}
                            state="idle"
                            decorative
                          />
                          <span>
                            {trUI.sample(["Pesquisa", "Análise", "Redação"][i])}
                          </span>
                        </li>
                      ),
                    )}
                  </ol>
                ) : (
                  <ProceduralMascot
                    character={c.character}
                    size={92}
                    state="idle"
                    decorative
                  />
                )}
                <strong>
                  {trUI.label(
                    mode === "tasks"
                      ? "Acompanhe uma delegação"
                      : "Como as equipes trabalham?",
                  )}
                </strong>
                <p>
                  {trUI.label(
                    mode === "tasks"
                      ? "Três agentes vão preparar o relatório. Você decide se os depoimentos entram na versão final."
                      : "Compare relatos de duas equipes e confira as fontes antes de gerar o relatório.",
                  )}
                </p>
                <button
                  onClick={() => {
                    void c.dispatch({
                      type: "sendMessage",
                      text: "Comparar os relatos das equipes",
                    });
                  }}
                >
                  {trUI("Iniciar pesquisa")}
                </button>
              </div>
            ))}
          {mode === "chat" && pendingGates.length > 1 && (
            <nav
              className="ck-pending-nav"
              aria-label={trUI("Decisões pendentes")}
            >
              <span aria-live="polite">
                {trUI("Decisão")} {pendingGates.indexOf(firstGate) + 1}{" "}
                {trUI("de")} {pendingGates.length}
              </span>
              {[-1, 1].map((step) => (
                <button
                  type="button"
                  key={step}
                  onClick={() =>
                    viewGate({
                      scope: key,
                      id: pendingGates[
                        (pendingGates.indexOf(firstGate) +
                          step +
                          pendingGates.length) %
                          pendingGates.length
                      ].id,
                    })
                  }
                >
                  {trUI.label(step < 0 ? "Anterior" : "Próxima")}
                </button>
              ))}
            </nav>
          )}
          {gate &&
            (mode === "chat" ||
              (mode === "tasks" && gate.runId === mission?.id)) && (
              <ApprovalCard
                key={gate.id}
                approvalId={gate.id}
                runId={gate.runId}
                requester={
                  demo
                    ? "Simulação local"
                    : s.capabilities.chat.source === "Gemma local"
                      ? "Ação do aplicativo"
                      : undefined
                }
                title={trUI.label(gate.title)}
                description={trUI.label(gate.description ?? "")}
                status={gate.status}
                disabled={!c.supports("approvals")}
                onDecision={async (decision) => {
                  if (
                    !(await c.dispatch({
                      type: "respondApproval",
                      approvalId: gate.id,
                      decision,
                    }))
                  )
                    throw Error();
                }}
              />
            )}
          {mode === "chat" && s.artifacts.length > 0 && files && (
            <button onClick={() => (expanded ? showRight(true) : tab("files"))}>
              {trUI("Abrir arquivos (")}
              {s.artifacts.length})
            </button>
          )}
          {c.view.connection === "error" && (
            <RecoveryCard
              title={trUI("A conexão caiu")}
              detail="Reconecte para atualizar esta conversa."
              checkpoint=""
              retryLabel="Reconectar"
              successLabel="Conversa atualizada"
              onRetry={c.reconnect}
            />
          )}
          {c.error && <small role="alert">{trUI.sample(c.error)}</small>}
        </div>
        {updates && mode === "chat" && (
          <button type="button" className="ck-hub-updates" onClick={jump}>
            <ArrowDown size={14} />
            {trUI("Novas atualizações")}
          </button>
        )}
        {["chat", "tasks"].includes(mode) && (
          <ComposerSlot
            key={key}
            render={renderComposer}
            props={{
              ...entryProps,
              actions:
                cancellable &&
                c.supports("cancel") &&
                button(
                  "Cancelar execução",
                  <Square />,
                  () =>
                    void c.dispatch({
                      type: "cancelRun",
                      runId: cancellable.id,
                    }),
                ),
            }}
          />
        )}
      </section>
      {expanded && right && files && (
        <aside
          aria-label={trUI("Biblioteca de arquivos")}
          className="ck-hub-inspector"
        >
          {!readingArtifact && <strong>{trUI("Arquivos")}</strong>}
          <Files
            key={key}
            file={selectedArtifact}
            onFileChange={selectArtifact}
          />
        </aside>
      )}
    </div>
  );
  const launcher = (
    <MascotLauncher
      size={pageFocus ? 52 : 82}
      summary={trUI.label(
        firstGate?.title ??
          (other.length
            ? "Outra conversa aguarda uma decisão"
            : pageFocus || active?.label),
      )}
      character={c.character}
      state={state}
      label={trUI("Abrir Companion")}
      open={false}
      onClick={() => {
        tab("chat");
        change("popover");
      }}
    />
  );
  if (surface === "mascot")
    return (
      <div className="ck-mini-presence" ref={dock}>
        {launcher}
        {(mascotActions || (c.audioState.status !== "off" && c.voice)) && (
          <div className="ck-mini-actions" role="group" aria-label={trUI("Ações do Companion")}>
            {c.audioState.status !== "off" && c.voice && (
              <button type="button" onClick={() => void c.voice?.disconnect()}>
                {trUI("Desligar áudio")}
              </button>
            )}
            {mascotActions}
          </div>
        )}
      </div>
    );
  if (surface === "fullscreen")
    return (
      <dialog
        className="ck-hub-full"
        aria-label={trUI("Companion em tela cheia")}
        ref={full}
        onCancel={(e) => {
          e.preventDefault();
          change(prior.current);
        }}
      >
        {contents}
      </dialog>
    );
  if (surface === "floating")
    return (
      <ResizableWindow
        title={trUI("Companion")}
        host={host}
        demo={demo}
        containment={!demo && host == null ? "viewport" : "parent"}
        rect={floatingRect ?? rect}
        onRectChange={(next) => {
          move(next);
          onFloatingRectChange?.(next);
        }}
        onMinimizedChange={() => change("mascot")}
      >
        {contents}
      </ResizableWindow>
    );
  if (surface === "sidebar")
    return (
      <DockedSidebar
        breakpoint={sidebarBreakpoint}
        demo={demo}
        host={host}
        open
        onOpenChange={(v) => {
          if (!v) change("mascot");
        }}
      >
        {contents}
      </DockedSidebar>
    );
  if (surface === "popover")
    return (
      <div
        className="ck-hub-compact"
        data-empty={mode === "chat" && !s.messages.length && !s.runs.length &&
          !gate && !other.length && !emptyContent && !c.error || undefined}
        onKeyDown={(e) => {
          if (e.key === "Escape" && !menu && !e.defaultPrevented && !e.nativeEvent.isComposing) {
            e.stopPropagation();
            change("mascot");
          }
        }}
      >
        {contents}
      </div>
    );
  return contents;
}
const disconnected: RuntimeAdapter = {
  id: "disconnected",
  getSnapshot: async (scope) => empty(scope),
  subscribe: () => () => {},
  dispatch: async () => { throw Error("CompanionProvider ausente"); },
};
const disconnectedScope = { sessionId: "disconnected" };

export function Companion(p: CompanionProps = {}) {
  const ctx = useContext(Context);
  if (ctx) return <Experience {...p} />;
  if (!p.demo)
    return (
      <CompanionProvider adapter={disconnected} scope={disconnectedScope}
        theme={p.appearance} character={p.character}>
        <Experience {...p} />
      </CompanionProvider>
    );
  return (
    <Demo
      character={p.character}
      appearance={p.appearance}
      mode={p.initialMode}
    >
      <Experience {...p} />
    </Demo>
  );
}
export function FloatingCompanion(p: CompanionProps = {}) {
  return <Companion initialSurface="floating" {...p} />;
}
export function AgentWorkspace(p: CompanionProps = {}) {
  return <Companion initialSurface="workspace" {...p} />;
}
export function MissionControl(p: CompanionProps = {}) {
  return <Companion initialMode="tasks" {...p} />;
}
export function LiveCompanion(p: CompanionProps = {}) {
  return <Companion initialMode="voice" {...p} />;
}
export function ConversationNavigator(p: CompanionProps = {}) {
  return <Companion initialMode="history" {...p} />;
}
