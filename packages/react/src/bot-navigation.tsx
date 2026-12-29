"use client";
import { useKitCopy } from "./locale";
import { useId, useState, useRef, type ReactNode, type DragEvent } from "react";
import {
  ChevronDown,
  Hash,
  Archive,
  Power,
  Copy,
  UserRound,
  FolderPlus,
  Ellipsis,
  ArrowUp,
  ArrowDown,
  Pencil,
  Bot,
  Pin,
  PinOff,
  Trash2,
  PanelLeftClose,
  PanelLeftOpen,
  Plus,
  List,
  Layers3,
  ChevronLeft,
  ChevronRight,
  Check,
  FileText,
  Folder,
  CalendarDays,
  Mail,
  MicVocal,
  Search,
  ShieldCheck,
  X,
  Link2,
  LockKeyhole,
  MessageCircle,
  type LucideIcon,
  UsersRound,
  ListChecks,
  SlidersHorizontal,
  MessagesSquare,
} from "lucide-react";
import {
  BotBoundary,
  botTeam,
  demoBots,
  type PersistentBot,
  type BotBaseProps,
} from "./bot-data";
import { ProceduralMascot } from "./characters";
import "./bot-navigation.css";
import "./bot-workspace-nav.css";
import "./workspace-sidebar.css";
import { BotAdmin, type BotAdminProps, type BotAdminItem } from "./bot-admin";
import { BotProfile, BotCreator } from "./bot-identity";

export interface BotConversationListProps extends BotBaseProps {
  previews?: Record<string, string>;
  unread?: Record<string, number>;
  /** Suppress the DM selection when another destination is active. */
  active?: boolean;
  times?: Record<string, string>;
}
export interface BotIdentityCardProps extends BotBaseProps {
  onOpenChat?: (id: string) => void;
}
const status = {
  available: "Disponível",
  busy: "Em atividade",
  away: "Ausente",
};
const modes = {
  ask: "Pede aprovação",
  draft: "Só rascunhos",
  auto: "Execução autorizada",
};
const fold = (x: string) =>
  x
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLocaleLowerCase("pt-BR");
const groupOrder = ["busy", "available", "away"] as const;
function useNav(props: BotConversationListProps) {
  const { bots = botTeam(props), botId, onBotChange } = props;
  const [chosen, set] = useState<string>();
  const bot = bots.find((b) => b.id === (botId ?? chosen)) ?? bots[0];
  function select(id: string) {
    if (botId === undefined) set(id);
    onBotChange?.(id);
  }
  const sample = !!props.demo && bots === demoBots;
  const previews: Record<string, string> =
    props.previews ??
    (sample
      ? {
          rele: "Encontrei mais dois relatos do cais.",
          nadir: "Há uma diferença de 20 minutos entre os registros.",
          vulto: "Você · O título pode ficar mais curto?",
        }
      : {});
  const times: Record<string, string> =
    props.times ??
    (sample ? { rele: "10:42", nadir: "10:18", vulto: "Ontem" } : {});
  const unread: Record<string, number> =
    props.unread ?? (sample ? { nadir: 2, vulto: 1 } : {});
  const [read, mark] = useState<string[]>([]);
  const count = (b: PersistentBot) =>
    !props.unread && read.includes(b.id) ? 0 : Math.max(0, unread[b.id] ?? 0);
  return {
    bot,
    bots,
    select,
    previews,
    times,
    count,
    visit: (id: string) => {
      select(id);
      if (!props.unread) mark((a) => (a.includes(id) ? a : [...a, id]));
    },
  };
}
function Frame({
  settings,
  kind,
  children,
}: {
  settings: BotBaseProps;
  kind: string;
  children: ReactNode;
}) {
  return (
    <section
      className={"ck-bot ck-bn ck-bn-" + kind}
      data-presentation={settings.presentation ?? "full"}
    >
      <BotBoundary
        state={settings.state}
        onRetry={settings.onRetry}
        empty={!botTeam(settings).length}
      >
        {children}
      </BotBoundary>
    </section>
  );
}
function Portrait({ bot, size = 36 }: { bot: PersistentBot; size?: number }) {
  return (
    <span className="bn-face" data-status={bot.status}>
      <ProceduralMascot
        size={size}
        character={bot.character}
        paused
        decorative
      />
      <i aria-hidden />
    </span>
  );
}
function SearchBox({
  value,
  change,
  title,
  placeholder,
}: {
  placeholder?: string;
  value: string;
  change: (s: string) => void;
  title: string;
}) {
  const trUI = useKitCopy();
  const input = useRef<HTMLInputElement>(null);
  return (
    <div className="bn-search">
      <Search size={15} />
      <input
        type="search"
        ref={input}
        aria-label={trUI.label(title)}
        placeholder={trUI.label(placeholder ?? title)}
        value={value}
        onChange={(e) => change(e.target.value)}
      />
      {value && (
        <button
          type="button"
          aria-label={trUI("Limpar busca")}
          onClick={() => {
            change("");
            input.current?.focus();
          }}
        >
          <X size={15} />
        </button>
      )}
    </div>
  );
}
function Badge({ count }: { count: number }) {
  const trUI = useKitCopy();
  return count > 0 ? (
    <span
      role="img"
      className="bn-badge"
      aria-label={trUI.label(count === 1 ? "1 não lida" : count + " não lidas")}
    >
      {trUI.label(count > 99 ? "99+" : count)}
    </span>
  ) : null;
}
function Stepper({
  bots,
  bot,
  select,
}: {
  bots: PersistentBot[];
  bot: PersistentBot;
  select: (id: string) => void;
}) {
  const trUI = useKitCopy();
  if (bots.length < 2) return null;
  const idx = bots.indexOf(bot);
  return (
    <span className="bn-stepper">
      <button
        type="button"
        aria-label={trUI("Bot anterior")}
        onClick={() => select(bots[(idx + bots.length - 1) % bots.length].id)}
      >
        <ChevronLeft size={15} />
      </button>
      <small>
        {idx + 1} / {bots.length}
      </small>
      <button
        type="button"
        aria-label={trUI("Próximo bot")}
        onClick={() => select(bots[(idx + 1) % bots.length].id)}
      >
        <ChevronRight size={15} />
      </button>
    </span>
  );
}

export function BotRail(props: BotConversationListProps = {}) {
  const trUI = useKitCopy();
  const { bot, bots, count, visit, previews, times } = useNav(props);
  const horizontal = props.presentation === "compact",
    grouped = props.presentation === "focus";
  function button(item: PersistentBot) {
    return (
      <button
        type="button"
        key={item.id}
        aria-label={trUI.label(
          grouped
            ? undefined
            : item.name +
                " · " +
                status[item.status] +
                (count(item)
                  ? " · " +
                    count(item) +
                    (count(item) === 1 ? " não lida" : " não lidas")
                  : ""),
        )}
        title={trUI.label(item.name + " · " + item.activity)}
        aria-pressed={props.active !== false && bot.id === item.id}
        onClick={() => visit(item.id)}
      >
        <Portrait bot={item} size={34} />
        {grouped && <span>{trUI.sample(item.name)}</span>}
        <Badge count={count(item)} />
      </button>
    );
  }
  return (
    <Frame kind="rail" settings={props}>
      {bot && (
        <div className="bn-rail">
          <nav aria-label={trUI("Barra de bots")}>
            {grouped
              ? groupOrder.map((key) => {
                  const rows = bots.filter((b) => b.status === key);
                  return rows.length ? (
                    <div key={key}>
                      <small>{trUI.sample(status[key])}</small>
                      {rows.map(button)}
                    </div>
                  ) : null;
                })
              : bots.map(button)}
          </nav>
          {!props.onBotChange && (
            <div className="bn-rail-detail" aria-live="polite">
              <div className="bn-line">
                <strong>{trUI.sample(bot.name)}</strong>
                <small>
                  {trUI.label(horizontal ? bot.role : status[bot.status])}
                </small>
              </div>
              <span className="bw-snippet">
                {trUI.sample(previews[bot.id] ?? bot.activity)}
              </span>
              {times[bot.id] && <small>{trUI.sample(times[bot.id])}</small>}
            </div>
          )}
        </div>
      )}
    </Frame>
  );
}
export function BotSwitcher(props: BotBaseProps = {}) {
  const trUI = useKitCopy();
  const { bot, bots, select } = useNav(props);
  const [expanded, toggle] = useState(false),
    [query, search] = useState("");
  const compact = props.presentation === "compact",
    shortcuts = props.presentation === "focus";
  const id = useId(),
    button = useRef<HTMLButtonElement>(null);
  const rows = bots.filter((b) =>
    fold([b.name, b.role, ...b.skills].join(" ")).includes(fold(query.trim())),
  );
  function close() {
    toggle(false);
    search("");
    button.current?.focus();
  }
  return (
    <Frame settings={props} kind="switcher">
      {bot && (
        <div
          className="bn-panel"
          onKeyDown={(e) => {
            if (e.key === "Escape" && compact && expanded) {
              e.stopPropagation();
              close();
              return;
            }
            if (
              e.key === "Enter" &&
              e.target instanceof HTMLInputElement &&
              rows[0]
            ) {
              e.preventDefault();
              select(rows[0].id);
              if (compact) close();
              return;
            }
            if (
              !["ArrowDown", "ArrowUp"].includes(e.key) ||
              (compact && !expanded)
            )
              return;
            const list = [
              ...e.currentTarget.querySelectorAll<HTMLButtonElement>(
                ".bn-choice",
              ),
            ];
            if (!list.length) return;
            e.preventDefault();
            const n = list.indexOf(e.target as HTMLButtonElement);
            list[
              n < 0
                ? e.key === "ArrowDown"
                  ? 0
                  : list.length - 1
                : (n + list.length + (e.key === "ArrowDown" ? 1 : -1)) %
                  list.length
            ].focus();
          }}
        >
          {compact ? (
            <button
              type="button"
              ref={button}
              aria-controls={id}
              aria-expanded={expanded}
              className="bn-trigger"
              onClick={() => toggle(!expanded)}
            >
              <Portrait bot={bot} size={26} />
              <strong>{trUI.sample(bot.name)}</strong>
              <small>{trUI.sample(bot.role)}</small>
              <ChevronDown size={16} />
            </button>
          ) : (
            <div className="bn-line">
              <strong>
                {trUI.label(shortcuts ? "Atalhos da equipe" : "Trocar de bot")}
              </strong>
              <small>
                {trUI.label(shortcuts ? bot.name : bots.length + " bots")}
              </small>
            </div>
          )}
          <div hidden={compact && !expanded} id={id}>
            {!shortcuts && (
              <SearchBox
                title={trUI("Nome ou habilidade")}
                value={query}
                change={search}
              />
            )}
            <div className="bn-choices">
              {rows.map((b) => (
                <button
                  type="button"
                  key={b.id}
                  className="bn-choice"
                  onClick={() => {
                    select(b.id);
                    if (compact) close();
                  }}
                  aria-pressed={b.id === bot.id}
                >
                  <Portrait bot={b} />
                  <span>
                    <strong>{trUI.sample(b.name)}</strong>
                    <small>
                      {trUI.label(
                        shortcuts ? b.role : b.skills.join(" · ") || b.role,
                      )}
                    </small>
                  </span>
                  {!shortcuts && bot.id === b.id && <Check size={16} />}
                </button>
              ))}
            </div>
            {!rows.length && (
              <p role="status">{trUI("Nenhum bot encontrado.")}</p>
            )}
            {shortcuts && (
              <p className="bn-note" aria-live="polite">
                {trUI.sample(bot.description)}
              </p>
            )}
          </div>
        </div>
      )}
    </Frame>
  );
}
export function BotConversationList(props: BotConversationListProps = {}) {
  const trUI = useKitCopy();
  const { bot, bots, visit, count, previews, times } = useNav(props);
  const [query, search] = useState(""),
    [unreadOnly, filter] = useState(false);
  const compact = props.presentation === "compact",
    focus = props.presentation === "focus";
  const rows = bots.filter((b) =>
    fold([b.name, b.role, previews[b.id] ?? b.activity].join(" ")).includes(
      fold(query.trim()),
    ),
  );
  const unread = rows.filter((b) => count(b));
  function entry(b: PersistentBot) {
    const text = previews[b.id] || b.activity;
    return (
      <button
        type="button"
        key={b.id}
        className="bn-entry"
        title={trUI.label(text)}
        aria-pressed={props.active !== false && bot.id === b.id}
        onClick={() => visit(b.id)}
      >
        <Portrait bot={b} size={compact ? 30 : 38} />
        <span className="bn-entry-body">
          <span className="bn-line">
            <strong>{trUI.sample(b.name)}</strong>
            {!compact && (
              <small className="bn-role">{trUI.sample(b.role)}</small>
            )}
            <small className="bn-time">{trUI.sample(times[b.id])}</small>
          </span>
          <span className="bn-preview">
            <span>{trUI.sample(text)}</span>
            <Badge count={count(b)} />
          </span>
        </span>
      </button>
    );
  }
  return (
    <Frame settings={props} kind="list">
      {bot && (
        <div className="bn-panel">
          {!compact && (
            <SearchBox
              title={trUI("Buscar conversas")}
              value={query}
              change={search}
            />
          )}
          {focus ? (
            <>
              {unread.length > 0 && (
                <>
                  <strong className="bn-label">
                    {trUI("Aguardam leitura ·")} {unread.length}
                  </strong>
                  {unread.map(entry)}
                </>
              )}
              {rows.length > unread.length && (
                <>
                  <strong className="bn-label">
                    {trUI("Demais conversas")}
                  </strong>
                  {rows.filter((b) => !count(b)).map(entry)}
                </>
              )}
            </>
          ) : (
            <>
              {!compact && (
                <div className="bn-filters">
                  <button
                    type="button"
                    aria-pressed={!unreadOnly}
                    onClick={() => filter(false)}
                  >
                    {trUI("Todas")}
                  </button>
                  <button
                    type="button"
                    aria-pressed={unreadOnly}
                    onClick={() => filter(true)}
                  >
                    {trUI("Não lidas")} <span>{unread.length}</span>
                  </button>
                </div>
              )}
              {(unreadOnly && !compact ? unread : rows).map(entry)}
            </>
          )}
          {(!rows.length ||
            (!focus && !compact && unreadOnly && !unread.length)) && (
            <p role="status" className="bn-note">
              {trUI.label(
                !rows.length
                  ? "Nenhuma conversa encontrada."
                  : "Você leu todas as conversas.",
              )}
            </p>
          )}
        </div>
      )}
    </Frame>
  );
}
export function BotIdentityCard(props: BotIdentityCardProps = {}) {
  const trUI = useKitCopy();
  const nav = useNav(props),
    { bot } = nav;
  const compact = props.presentation === "compact",
    badge = props.presentation === "focus";
  const [open, toggle] = useState(false);
  return (
    <Frame settings={props} kind="card">
      {bot && (
        <div className="bn-panel">
          {compact ? (
            <button
              type="button"
              className="bn-trigger"
              aria-expanded={open}
              onClick={() => toggle(!open)}
            >
              <Portrait bot={bot} size={30} />
              <strong>{trUI.sample(bot.name)}</strong>
              <small>{trUI.sample(bot.role)}</small>
              <ChevronDown size={15} />
            </button>
          ) : (
            <div className="bn-bio">
              <Portrait bot={bot} size={badge ? 78 : 56} />
              <div>
                <strong>{trUI.sample(bot.name)}</strong>
                <small>
                  {trUI.sample(bot.role)} · {trUI.sample(status[bot.status])}
                </small>
              </div>
            </div>
          )}
          {(!compact || open) && (
            <>
              <p>{trUI.label(badge ? bot.activity : bot.description)}</p>
              <div className="bn-rule">
                <ShieldCheck size={15} />
                {trUI.sample(modes[bot.autonomy])}
              </div>
              <div className="bn-line">
                {props.onOpenChat && (
                  <button
                    type="button"
                    onClick={() => props.onOpenChat?.(bot.id)}
                  >
                    <MessageCircle size={14} />
                    {trUI("Conversar")}
                  </button>
                )}
                {(!props.botId || props.onBotChange) && <Stepper {...nav} />}
              </div>
            </>
          )}
        </div>
      )}
    </Frame>
  );
}
export interface BotConnection {
  id: string;
  name: string;
  scope: string;
  access: "read" | "write";
  connected: boolean;
  kind?: "mail" | "calendar" | "folder" | "audio" | "document";
}
export interface BotConnectionsProps extends BotBaseProps {
  connections?: BotConnection[];
  onConnectionChange?: (
    botId: string,
    connection: BotConnection,
  ) => void | Promise<void>;
}
const links: BotConnection[] = [
  {
    id: "field",
    kind: "folder",
    name: "Drive",
    scope: "Pasta de campo",
    access: "read",
    connected: true,
  },
  {
    id: "docs",
    kind: "document",
    name: "Documentos",
    scope: "Rascunhos da equipe",
    access: "write",
    connected: true,
  },
  {
    id: "audio",
    kind: "audio",
    name: "Gravador",
    scope: "Áudios da pauta",
    access: "read",
    connected: false,
  },
  {
    id: "agenda",
    kind: "calendar",
    name: "Calendário",
    scope: "Agenda de entrevistas",
    access: "read",
    connected: false,
  },
  {
    id: "mail",
    kind: "mail",
    name: "Correio",
    scope: "Respostas em rascunho",
    access: "write",
    connected: false,
  },
];
const icons = {
  mail: Mail,
  calendar: CalendarDays,
  folder: Folder,
  audio: MicVocal,
  document: FileText,
};
export function BotConnections(props: BotConnectionsProps = {}) {
  const nav = useNav(props),
    { bot } = nav;
  return (
    <Frame settings={props} kind="connections">
      {bot && <Connections key={bot.id} {...props} bot={bot} />}
    </Frame>
  );
}
function Connections({
  demo,
  bot,
  presentation,
  connections,
  onConnectionChange,
}: BotConnectionsProps & { bot: PersistentBot }) {
  const trUI = useKitCopy();
  const [query, search] = useState(""),
    [extra, show] = useState(false);
  const [busy, wait] = useState(""),
    [error, fail] = useState(""),
    [review, ask] = useState("");
  const [overrides, change] = useState<Record<string, boolean>>({});
  const rows = (connections ?? (demo && !onConnectionChange ? links : [])).map(
    (item) => ({
      ...item,
      connected: onConnectionChange
        ? item.connected
        : (overrides[item.id] ?? item.connected),
    }),
  );
  const compact = presentation === "compact",
    focus = presentation === "focus";
  const matches = rows.filter(
    (row) =>
      fold(row.name + " " + row.scope).includes(fold(query.trim())) &&
      (!compact || extra || row.connected),
  );
  const total = rows.filter((row) => row.connected).length;
  function entry(item: BotConnection) {
    const Icon = icons[item.kind ?? "document"];
    return (
      <div key={item.id} className="bn-link-row">
        <span className="bn-icon" data-kind={item.kind}>
          <Icon size={19} />
        </span>
        <span>
          <strong>{trUI.sample(item.name)}</strong>
          <small>
            {trUI.sample(item.scope)} ·{" "}
            {trUI.label(item.access === "read" ? "Leitura" : "Edição")}
          </small>
        </span>
        <button
          type="button"
          className="bn-action"
          aria-expanded={review === item.id}
          disabled={!!busy || (!demo && !onConnectionChange)}
          onClick={() => {
            ask(review === item.id ? "" : item.id);
            fail("");
          }}
        >
          {item.connected ? (
            <>
              <Check size={14} />
              {trUI("Vinculado")}
            </>
          ) : (
            trUI("Conectar")
          )}
        </button>
        {review === item.id && (
          <div className="bn-consent">
            <p>
              {trUI.label(
                item.connected
                  ? "Remover o acesso de " + bot.name + " a " + item.scope + "?"
                  : bot.name +
                      (item.access === "write"
                        ? " poderá editar "
                        : " poderá ler ") +
                      item.scope +
                      ".",
              )}
            </p>
            {error && <small role="alert">{trUI.sample(error)}</small>}
            <div className="bn-line">
              <button type="button" disabled={!!busy} onClick={() => ask("")}>
                {trUI("Cancelar")}
              </button>
              <button
                type="button"
                disabled={!!busy}
                onClick={async () => {
                  wait(item.id);
                  fail("");
                  const next = { ...item, connected: !item.connected };
                  try {
                    if (onConnectionChange)
                      await onConnectionChange(bot.id, next);
                    else
                      change((old) => ({ ...old, [item.id]: next.connected }));
                    ask("");
                  } catch {
                    fail("Não foi possível alterar o acesso. Tente novamente.");
                  } finally {
                    wait("");
                  }
                }}
              >
                {trUI.label(
                  busy
                    ? "Aguarde…"
                    : item.connected
                      ? "Desvincular"
                      : "Confirmar",
                )}
              </button>
            </div>
          </div>
        )}
      </div>
    );
  }
  return (
    <div className="bn-panel">
      <div className="bn-line">
        <strong>
          {trUI("Conexões de")} {trUI.sample(bot.name)}
        </strong>
        <small>
          {total} {trUI("de")} {rows.length}
        </small>
      </div>
      {!compact && (
        <SearchBox
          title={trUI("Buscar aplicativos")}
          change={search}
          value={query}
        />
      )}
      {focus ? (
        (["read", "write"] as const).map((permission) => {
          const list = matches.filter((item) => item.access === permission);
          return list.length ? (
            <div key={permission}>
              <strong className="bn-label">
                {trUI.label(
                  permission === "read" ? "Só leitura" : "Pode editar",
                )}
              </strong>
              {list.map(entry)}
            </div>
          ) : null;
        })
      ) : (
        <div className="bn-links">{matches.map(entry)}</div>
      )}
      {!matches.length && (
        <p role="status">
          {trUI.label(
            !rows.length
              ? "Nenhum aplicativo disponível."
              : compact && !extra
                ? "Nenhum aplicativo vinculado."
                : "Nenhum aplicativo encontrado.",
          )}
        </p>
      )}
      {compact && total < rows.length && (
        <button type="button" onClick={() => show(!extra)}>
          <Link2 size={15} />
          {trUI.label(extra ? "Só vinculados" : "Ver outros aplicativos")}
        </button>
      )}
      {demo && !onConnectionChange && (
        <small className="bn-rule">
          <LockKeyhole size={13} />
          {trUI("Simulação local, sem acesso a contas.")}
        </small>
      )}
    </div>
  );
}

export interface BotWorkspaceOrganization {
  /** botIds preserves the order of both bots and channels in each section. */
  groups: { id: string; name: string; botIds: string[] }[];
  pinned: string[];
  directOrder?: string[];
  channelOrder?: string[];
}

/** Direct messages and rooms share one ID namespace. The host owns chronology,
 * drafts and read receipts. Display times need not be parseable timestamps. */
export type WorkspaceLayout =
  "groups" | "rail" | "recent" | "agents" | "attention" | "hybrid";
export interface BotWorkspaceNavProps extends Pick<
  BotBaseProps,
  "bots" | "demo" | "presentation" | "state" | "onRetry"
> {
  channels?: {
    id: string;
    name: string;
    memberIds: string[];
    description?: string;
  }[];
  channelsOnly?: boolean;
  organization?: BotWorkspaceOrganization;
  onOrganizationChange?: (value: BotWorkspaceOrganization) => void;
  onCreateChannel?: (name: string, memberIds: string[]) => void;
  onRenameBot?: (id: string, name: string) => void;
  /** The host handles permissions, confirmation, undo and dependent work. */
  onManage?: (
    id: string,
    action: "edit" | "duplicate" | "archive" | "disable" | "delete" | "profile",
  ) => void;
  disabledIds?: string[];
  onShowArchive?: () => void;
  activeId?: string;
  onOpen?: (id: string) => void;
  previews?: Record<string, string>;
  times?: Record<string, string>;
  unread?: Record<string, number>;
  activity?: Record<string, string>;
  order?: string[];
  onCreate?: () => void;
  collapsible?: boolean;
  initialLayout?: WorkspaceLayout;
  onLayoutChange?: (layout: WorkspaceLayout) => void;
  /** Keyed by channel or direct conversation. Read receipts are independent. */
  attention?: Record<string, "decision" | "working" | "">;
  onCollapsedChange?: (collapsed: boolean) => void;
}

const sampleRooms = [
  {
    id: "editorial",
    name: "Editorial",
    memberIds: ["vulto", "rele", "nadir"],
    description: "Vulto · A nova abertura está pronta.",
  },
  {
    id: "campo",
    name: "Campo",
    memberIds: ["rele", "nadir"],
    description: "Relé · Chegaram as notas da visita.",
  },
];
type NavDestination = {
  id: string;
  name: string;
  bot?: PersistentBot;
  members?: PersistentBot[];
  detail: string;
};

function RoomPortrait({ members = [] }: { members?: PersistentBot[] }) {
  return (
    <span className="bw-room" aria-hidden="true" data-size={members.length}>
      {members.length ? (
        members.map((member) => (
          <span key={member.id}>
            <ProceduralMascot
              character={member.character}
              size={members.length > 1 ? 19 : 28}
              paused
              decorative
            />
          </span>
        ))
      ) : (
        <Hash size={19} />
      )}
    </span>
  );
}

type NavGroup = BotWorkspaceOrganization["groups"][number];
type NavEditor =
  { kind: "channel" } | { kind: "group"; group?: NavGroup; adding?: boolean };

function WorkspaceOrganizer({
  bots,
  organization,
  onOrganizationChange: save,
  onCreateChannel,
  channels,
  onClose,
  editor,
}: Pick<BotWorkspaceNavProps, "onOrganizationChange" | "onCreateChannel"> & {
  bots: PersistentBot[];
  organization: BotWorkspaceOrganization;
  channels: { id: string; name: string }[];
  onClose: (createdChannel?: boolean) => void;
  editor: NavEditor;
}) {
  const trUI = useKitCopy();
  const { groups } = organization;
  const group = editor.kind === "group" ? editor.group : undefined;
  const [name, rename] = useState(group?.name ?? "");
  const [members, select] = useState<string[]>(group?.botIds ?? []);
  const [removing, remove] = useState(false);
  const isChannel = editor.kind === "channel";
  const adding = editor.kind === "group" && editor.adding && group;
  const [lookup, setLookup] = useState("");
  const options: { id: string; name: string; bot?: PersistentBot }[] = [
    ...bots.map((bot) => ({ id: bot.id, name: bot.name, bot })),
    ...(isChannel
      ? []
      : channels.map((c) => ({ id: c.id, name: "#" + c.name }))),
  ];
  const matches = options.filter((b) =>
    fold(b.name).includes(fold(lookup.trim())),
  );
  const title = adding
    ? "Adicionar a " + adding.name
    : isChannel
      ? "Criar canal"
      : group
        ? "Editar seção"
        : "Criar seção";
  const trimmed = name.trim().replace(/^#+/, "").trim();
  const taken =
    trimmed &&
    (isChannel
      ? channels.some((c) => fold(c.name) === fold(trimmed))
      : groups.some(
          (g) => g.id !== group?.id && fold(g.name) === fold(trimmed),
        ) ||
        ["diretas", "canais", "fixados", "recentes"].includes(fold(trimmed)));
  const participants = isChannel
    ? members.filter((id) => bots.some((b) => b.id === id))
    : [];
  const valid = trimmed && !taken && (!isChannel || participants.length > 0);
  return (
    <div
      className="bw-organizer"
      onKeyDown={(e) => {
        if (e.key === "Escape") {
          e.preventDefault();
          e.stopPropagation();
          if (removing) remove(false);
          else onClose();
        }
      }}
    >
      <div className="bw-head">
        <button
          type="button"
          aria-label={trUI("Voltar às conversas")}
          autoFocus={!!adding}
          onClick={() => onClose()}
        >
          <ChevronLeft size={17} />
        </button>
        <strong>{trUI.sample(title)}</strong>
      </div>
      <form
        className="bw-list"
        onSubmit={(e) => {
          e.preventDefault();
          if (!valid || removing) return;
          if (isChannel) {
            onCreateChannel?.(trimmed, participants);
            onClose(true);
          } else {
            const next = {
              id: group?.id ?? crypto.randomUUID(),
              name: trimmed,
              botIds: members,
            };
            const rows = groups.map((g) =>
              g.id === group?.id
                ? next
                : {
                    ...g,
                    botIds: g.botIds.filter((id) => !members.includes(id)),
                  },
            );
            save?.({ ...organization, groups: group ? rows : [...rows, next] });
            onClose();
          }
        }}
      >
        {!adding && (
          <label className="bn-search">
            {isChannel ? <Hash size={15} /> : <Folder size={15} />}
            <input
              autoFocus
              value={name}
              maxLength={48}
              onChange={(e) => rename(e.target.value)}
              placeholder={trUI.label(
                isChannel ? "Nome do canal" : "Nome da seção",
              )}
              aria-label={trUI.label(
                isChannel ? "Nome do canal" : "Nome da seção",
              )}
            />
          </label>
        )}
        {taken && (
          <small role="alert">{trUI("Esse nome já está em uso.")}</small>
        )}
        <small>
          {trUI.label(
            isChannel
              ? "Escolha quem participa da conversa compartilhada."
              : "Organize bots e canais sem alterar quem participa.",
          )}
        </small>
        {options.length > 8 && (
          <SearchBox
            value={lookup}
            change={setLookup}
            title={trUI.label(
              isChannel ? "Buscar participantes" : "Buscar bots e canais",
            )}
          />
        )}
        {!matches.length && (
          <small role="status">
            {trUI.label(
              isChannel && !bots.length
                ? "Ative ou crie um bot para participar do canal."
                : "Nenhum resultado.",
            )}
          </small>
        )}
        <div className="bw-members">
          {matches.map((b) => {
            const from = groups.find((g) => g.botIds.includes(b.id));
            const checked = members.includes(b.id);
            return (
              <label className="bw-person" key={b.id}>
                {b.bot ? (
                  <Portrait bot={b.bot} size={28} />
                ) : (
                  <span className="bw-hash">
                    <Hash size={16} />
                  </span>
                )}
                <span>
                  {trUI.label(b.bot ? b.name : b.name.slice(1))}
                  {!isChannel && from && from.id !== group?.id && (
                    <small>
                      {trUI.label(checked ? "Mover de " : "")}
                      {trUI.sample(from.name)}
                    </small>
                  )}
                </span>
                <input
                  type="checkbox"
                  checked={checked}
                  onChange={() =>
                    select(
                      checked
                        ? members.filter((id) => id !== b.id)
                        : [...members, b.id],
                    )
                  }
                />
              </label>
            );
          })}
        </div>
        {removing ? (
          <>
            <small>
              {trUI(
                "Remover a seção? Os bots e canais voltam às listas de origem.",
              )}
            </small>
            <button
              autoFocus
              type="button"
              onClick={() => {
                save?.({
                  ...organization,
                  groups: groups.filter((g) => g.id !== group?.id),
                });
                onClose();
              }}
            >
              {trUI("Confirmar remoção")}
            </button>
            <button type="button" onClick={() => remove(false)}>
              {trUI("Cancelar")}
            </button>
          </>
        ) : (
          <>
            <button type="submit" disabled={!valid}>
              <Check size={15} />
              {trUI.label(
                adding ? "Salvar seleção" : group ? "Salvar seção" : title,
              )}
            </button>
            {group && !adding && (
              <button type="button" onClick={() => remove(true)}>
                <Trash2 size={15} />
                {trUI("Remover seção")}
              </button>
            )}
          </>
        )}
      </form>
    </div>
  );
}

function WorkspaceMenu({
  label,
  add = false,
  settings = false,
  children,
}: {
  label: string;
  add?: boolean;
  settings?: boolean;
  children: ReactNode;
}) {
  const trUI = useKitCopy();
  const menu = useRef<HTMLDivElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const [open, setOpen] = useState(false);
  const id = useId();
  return (
    <>
      <button
        type="button"
        className={add ? "bw-add" : settings ? "bw-view" : "bw-more"}
        aria-expanded={open}
        aria-controls={id}
        aria-label={trUI.label(label)}
        title={trUI.label(label)}
        ref={trigger}
        popoverTarget={id}
      >
        {add ? (
          <Plus size={18} />
        ) : settings ? (
          <SlidersHorizontal size={15} />
        ) : (
          <Ellipsis size={16} />
        )}
      </button>
      <div
        id={id}
        ref={menu}
        popover="auto"
        role="group"
        aria-label={trUI.label(label)}
        className="bw-menu"
        onToggle={(event) => {
          const visible = event.currentTarget.matches(":popover-open");
          setOpen(visible);
          if (visible) {
            event.currentTarget.scrollTop = 0;
            requestAnimationFrame(() => {
              if (menu.current?.matches(":popover-open"))
                menu.current
                  .querySelector<HTMLButtonElement>("button:not(:disabled)")
                  ?.focus({ preventScroll: true });
            });
          }
        }}
        onBeforeToggle={(event) => {
          if (event.newState === "closed" || !trigger.current) return;
          const point = trigger.current.dataset.point;
          delete trigger.current.dataset.point;
          const [x, y] = point?.split(",").map(Number) ?? [];
          const box = point
            ? { right: x + 214, top: y, bottom: y }
            : trigger.current.getBoundingClientRect();
          const style = event.currentTarget.style;
          style.left =
            Math.max(8, Math.min(box.right - 214, window.innerWidth - 222)) +
            "px";
          const above =
            box.bottom + (add ? 128 : 440) > window.innerHeight &&
            box.top > window.innerHeight / 2;
          style.top = above ? "auto" : box.bottom + 4 + "px";
          style.bottom = above
            ? window.innerHeight - box.top + 4 + "px"
            : "auto";
          style.maxHeight =
            (above ? box.top : window.innerHeight - box.bottom) - 12 + "px";
        }}
        onKeyDown={(e) => {
          e.stopPropagation();
          if (e.key === "Escape") {
            e.preventDefault();
            menu.current?.hidePopover();
            trigger.current?.focus();
          }
          if (["ArrowUp", "ArrowDown", "Home", "End"].includes(e.key)) {
            e.preventDefault();
            const items = [
              ...e.currentTarget.querySelectorAll<HTMLButtonElement>(
                "button:not(:disabled)",
              ),
            ];
            items[
              e.key === "Home"
                ? 0
                : e.key === "End"
                  ? items.length - 1
                  : (items.indexOf(e.target as HTMLButtonElement) +
                      (e.key === "ArrowDown" ? 1 : -1) +
                      items.length) %
                    items.length
            ]?.focus();
          }
        }}
        onClick={(e) => {
          if ((e.target as Element).closest("button"))
            menu.current?.hidePopover();
        }}
      >
        {trUI.sample(open && children)}
      </div>
    </>
  );
}

function openContext(event: React.MouseEvent<HTMLElement>) {
  if ((event.target as HTMLElement).closest(".bw-menu")) return;
  const button =
    event.currentTarget.querySelector<HTMLButtonElement>(".bw-more");
  if (!button) return;
  event.preventDefault();
  if (button.getAttribute("aria-expanded") === "true") return;
  if (event.clientX || event.clientY)
    button.dataset.point = event.clientX + "," + event.clientY;
  button.click();
}

type NavDrag = {
  kind: "bot" | "room" | "pin" | "group";
  id: string;
  groupId?: string;
};
function ordered(rows: NavDestination[], ids?: string[]) {
  if (!ids) return rows;
  const position = new Map(ids.map((id, i) => [id, i]));
  return [...rows].sort(
    (a, b) =>
      (position.get(a.id) ?? ids.length) - (position.get(b.id) ?? ids.length),
  );
}
function put(
  ids: string[],
  id: string,
  target: string | undefined,
  after = false,
) {
  if (target === id) return ids;
  const list = ids.filter((x) => x !== id);
  const index = target ? list.indexOf(target) : -1;
  list.splice(index < 0 ? list.length : index + Number(after), 0, id);
  return list;
}

export function BotWorkspaceNav(props: BotWorkspaceNavProps = {}) {
  const trUI = useKitCopy();
  const {
    bots = botTeam(props),
    presentation = "full",
    channelsOnly = false,
  } = props;
  const sample =
    !!props.demo && bots === demoBots && props.channels === undefined;
  const channels = props.channels ?? (sample ? sampleRooms : []);
  const { previews, times, count, visit } = useNav({
    bots,
    demo: sample,
    previews: props.previews ?? (sample ? undefined : {}),
    times: props.times ?? (sample ? undefined : {}),
    unread: props.unread ?? (sample ? undefined : {}),
  });
  const [chosen, choose] = useState<string>();
  const [readRooms, markRoom] = useState<string[]>([]);
  const [query, search] = useState("");
  const [unreadOnly, filter] = useState(false);
  const [closed, setClosed] = useState<string[]>([]);
  const [expanded, expand] = useState(false);
  const [rail, collapse] = useState(props.initialLayout === "rail");
  const [layout, selectLayout] = useState<WorkspaceLayout>(
    () =>
      props.initialLayout ??
      (presentation === "focus" ||
      props.onOrganizationChange ||
      props.organization?.groups.length
        ? "groups"
        : "recent"),
  );
  const [activeAgent, focusAgent] = useState<string>();
  const [agentIndex, showAgents] = useState(false);
  const [onlyPinned, showPinned] = useState(false);
  const large = bots.length >= 15 || channels.length >= 12;
  const [roomy, setRoomy] = useState(false);
  const dense = large && !roomy;
  const compact = presentation === "compact";
  const organization = props.organization ?? { groups: [], pinned: [] };
  const [organizing, organize] = useState<NavEditor>();
  const [renaming, rename] = useState<string>();
  const edit = props.onOrganizationChange;
  const grouped =
    !channelsOnly && ["groups", "hybrid", "rail"].includes(layout);
  function setLayout(next: WorkspaceLayout) {
    selectLayout(next);
    props.onLayoutChange?.(next);
  }
  const showGroups = () => setLayout(layout === "hybrid" ? "hybrid" : "groups");
  const dragging = useRef<NavDrag | null>(null);
  const marked = useRef<HTMLElement | null>(null);
  const collapsed = !compact && !!props.collapsible && rail;
  const navigationId = useId();
  const trigger = useRef<HTMLButtonElement>(null);
  const panel = useRef<HTMLDivElement>(null);
  const rooms: NavDestination[] = channels.map((c) => ({
    id: c.id,
    name: c.name,
    detail: c.description || "Canal da equipe",
    members: bots.filter((b) => c.memberIds.includes(b.id)),
  }));
  const directs: NavDestination[] = channelsOnly
    ? []
    : bots.map((bot) => ({
        id: bot.id,
        name: bot.name,
        bot,
        detail: bot.activity || bot.role,
      }));
  const order =
    props.order ??
    (sample ? ["editorial", "rele", "nadir", "campo", "vulto"] : []);
  const positions = new Map(order.map((id, i) => [id, i]));
  const all = [...rooms, ...directs].sort(
    (a, b) =>
      (positions.get(a.id) ?? order.length) -
      (positions.get(b.id) ?? order.length),
  );
  const disabled = new Set(props.disabledIds);
  const pinned = new Set(organization.pinned);
  const groupedIds = new Set(organization.groups.flatMap((g) => g.botIds));
  const current =
    all.find((d) => d.id === (props.activeId ?? chosen)) ??
    (props.activeId === undefined ? all[0] : undefined);
  const unread = (d: NavDestination) =>
    d.bot
      ? count(d.bot)
      : Math.max(
          0,
          props.unread?.[d.id] ??
            (!props.unread &&
            sample &&
            d.id === "campo" &&
            !readRooms.includes(d.id)
              ? 2
              : 0),
        );
  const sum = (items: NavDestination[]) =>
    items.reduce((n, d) => n + unread(d), 0);
  const detail = (d: NavDestination) =>
    disabled.has(d.id)
      ? "Desativado"
      : props.activity?.[d.id] || previews[d.id] || d.detail;
  const text = query.trim();
  const q = fold(text.replace(large ? /^[#@]/ : /^#/, "")).trim();
  const words = q.split(/\s+/);
  const filtering = large && !!text;
  const filtered = all.filter(
    (d) =>
      (!unreadOnly || unread(d)) &&
      (!text.startsWith("#") || !d.bot) &&
      (!(large && text.startsWith("@")) || !!d.bot) &&
      (!onlyPinned || pinned.has(d.id)) &&
      (!agentIndex || !!d.bot) &&
      (!q ||
        ((searchable) => words.every((word) => searchable.includes(word)))(
          fold(
            [
              d.name,
              trUI.sample(d.name),
              trUI.sample(d.bot?.role),
              trUI.sample(detail(d)),
              ...(d.bot?.skills ?? []),
              d.bot?.role,
              organization.groups.find((g) => g.botIds.includes(d.id))?.name,
              detail(d),
              previews[d.id],
              ...(d.members?.map((m) => m.name) ?? []),
            ].join(" "),
          ),
        )),
  );
  if (filtering) {
    const rank = (d: NavDestination) => {
      const name = fold(d.name);
      return name === q
        ? 0
        : name.startsWith(q)
          ? 1
          : words.every((word) => name.includes(word))
            ? 2
            : d.bot
              ? 3
              : 4;
    };
    filtered.sort((a, b) => rank(a) - rank(b));
  }
  const fixed = filtered
    .filter((d) => pinned.has(d.id) && (large || layout !== "agents" || !d.bot))
    .sort(
      (a, b) =>
        organization.pinned.indexOf(a.id) - organization.pinned.indexOf(b.id),
    );
  const agent =
    directs.find((d) => d.id === activeAgent) ??
    directs.find((d) => d.id === current?.id) ??
    directs.find((d) => current?.members?.some((b) => b.id === d.id)) ??
    directs[0];
  const priority = (d: NavDestination) => {
    const importance = props.attention?.[d.id];
    if (importance) return importance;
    if (unread(d)) return "unread";
    return "other";
  };
  const groupFor = (id: string) =>
    organization.groups.find((g) => g.botIds.includes(id));
  const looseBots = ordered(
    all.filter((d) => d.bot && !groupedIds.has(d.id)),
    organization.directOrder,
  ).map((d) => d.id);
  const looseRooms = ordered(
    all.filter((d) => !d.bot && !groupedIds.has(d.id)),
    organization.channelOrder,
  ).map((d) => d.id);
  const groupRows = (groupId?: string, kind: NavDrag["kind"] = "bot") =>
    groupId
      ? (organization.groups.find((g) => g.id === groupId)?.botIds ?? [])
      : kind === "room"
        ? looseRooms
        : looseBots;
  const groupIds = organization.groups.map((g) => g.id);
  function save(next: Partial<BotWorkspaceOrganization>) {
    edit?.({ ...organization, ...next });
    if (!next.pinned) showGroups();
  }
  function move(source: NavDrag, target: NavDrag, after = false) {
    if (!edit) return;
    const to = target.id || undefined;
    if (target.kind === "pin")
      save({ pinned: put(organization.pinned, source.id, to, after) });
    else if (source.kind === "group") {
      const order = put(groupIds, source.id, to, after);
      save({
        groups: order.map((id) =>
          organization.groups.find((g) => g.id === id)!,
        ),
      });
    } else {
      const ids = put(
        groupRows(target.groupId, source.kind),
        source.id,
        to,
        after,
      );
      const groups = organization.groups.map((g) => ({
        ...g,
        botIds:
          g.id === target.groupId
            ? ids
            : g.botIds.filter((x) => x !== source.id),
      }));
      const order = target.groupId
        ? groupRows(undefined, source.kind).filter((x) => x !== source.id)
        : ids;
      setClosed((prev) =>
        prev.filter(
          (label) =>
            label !==
            (groups.find((g) => g.id === target.groupId)?.name ??
              (source.kind === "room" ? "Canais" : "Diretas")),
        ),
      );
      save({
        groups,
        ...(source.kind === "room"
          ? { channelOrder: order }
          : { directOrder: order }),
      });
    }
  }
  function clearDrag() {
    marked.current?.removeAttribute("data-drop");
    marked.current = null;
    dragging.current = null;
  }
  function drag(item: NavDrag) {
    if (!edit || (!grouped && item.kind !== "pin")) return {};
    return {
      draggable: true,
      onDragStart: (e: DragEvent<HTMLElement>) => {
        dragging.current = item;
        e.dataTransfer.effectAllowed = "move";
        e.dataTransfer.setData("text/plain", item.id);
      },
      onDragEnd: clearDrag,
    };
  }
  function drop(target: NavDrag) {
    if (!edit) return {};
    return {
      onDragOver: (e: DragEvent<HTMLElement>) => {
        const source = dragging.current;
        if (
          !source ||
          !(
            source.kind === target.kind ||
            ((source.kind === "bot" || source.kind === "room") &&
              (target.kind === "pin" ||
                (target.groupId &&
                  (target.kind === "bot" || target.kind === "room"))))
          )
        )
          return;
        e.preventDefault();
        e.stopPropagation();
        e.dataTransfer.dropEffect = "move";
        const el = e.currentTarget;
        const box = el.getBoundingClientRect();
        const horizontal = target.kind === "pin";
        const offset = horizontal
          ? e.clientX - box.left - box.width / 2
          : e.clientY - box.top - box.height / 2;
        const axis = horizontal
          ? organization.pinned
          : target.kind === "group"
            ? groupIds
            : groupRows(target.groupId, target.kind);
        const after =
          Math.abs(offset) < 3
            ? axis.indexOf(source.id) < axis.indexOf(target.id)
            : offset > 0;
        marked.current?.removeAttribute("data-drop");
        marked.current = el;
        el.dataset.drop = !target.id
          ? "inside"
          : horizontal
            ? after
              ? "right"
              : "left"
            : after
              ? "after"
              : "before";
      },
      onDragLeave: (e: DragEvent<HTMLElement>) => {
        if (
          !(e.relatedTarget instanceof Node) ||
          !e.currentTarget.contains(e.relatedTarget)
        )
          e.currentTarget.removeAttribute("data-drop");
      },
      onDrop: (e: DragEvent<HTMLElement>) => {
        if (!dragging.current || marked.current !== e.currentTarget) return;
        e.preventDefault();
        e.stopPropagation();
        move(
          dragging.current,
          target,
          ["after", "right"].includes(e.currentTarget.dataset.drop ?? ""),
        );
        clearDrag();
      },
    };
  }
  function arrows(item: NavDrag, ids: string[], description = "") {
    const i = ids.indexOf(item.id);
    return (
      <>
        {([-1, 1] as const).map((by) => (
          <button
            key={by}
            type="button"
            disabled={!ids[i + by]}
            onClick={() => move(item, { ...item, id: ids[i + by] }, by === 1)}
          >
            {by === 1 ? <ArrowDown size={15} /> : <ArrowUp size={15} />}
            {trUI("Mover")}
            {trUI.sample(description)} {trUI("para")}{" "}
            {trUI.label(by === 1 ? "baixo" : "cima")}
          </button>
        ))}
      </>
    );
  }
  function clearFilters() {
    filter(false);
    showPinned(false);
    showAgents(false);
    search("");
  }
  function jumpSection(name: string) {
    clearFilters();
    setLayout("groups");
    setClosed((old) => old.filter((x) => x !== name));
    requestAnimationFrame(() => {
      const section = Array.from(
        panel.current?.querySelectorAll<HTMLButtonElement>(
          ".bw-section-title",
        ) ?? [],
      ).find((el) => el.querySelector("span")?.title === name);
      section?.focus({ preventScroll: true });
      const list = section?.closest(".bw-list");
      if (section && list)
        list.scrollTop +=
          section.getBoundingClientRect().top -
          list.getBoundingClientRect().top -
          4;
    });
  }
  function closePicker() {
    clearFilters();
    organize(undefined);
    rename(undefined);
    expand(false);
    trigger.current?.focus();
  }
  function open(d: NavDestination) {
    if (disabled.has(d.id)) {
      if (compact) closePicker();
      // The host may offer reactivation without marking the conversation as read.
      props.onOpen?.(d.id);
      return;
    }
    if (d.bot && layout === "agents") {
      focusAgent(d.id);
      if (large) clearFilters();
    }
    if (props.activeId === undefined) choose(d.id);
    if (d.bot) visit(d.id);
    else if (!props.unread)
      markRoom((old) => (old.includes(d.id) ? old : [...old, d.id]));
    if (compact) closePicker();
    props.onOpen?.(d.id);
  }
  function avatar(d: NavDestination) {
    return d.bot ? (
      <Portrait bot={d.bot} size={dense && !collapsed ? 30 : 34} />
    ) : (
      <RoomPortrait members={d.members?.slice(0, 3)} />
    );
  }
  function entry(d: NavDestination) {
    const time =
      times[d.id] ??
      (sample
        ? d.id === "editorial"
          ? "10:48"
          : d.id === "campo"
            ? "09:36"
            : ""
        : "");
    const label = [
      d.bot ? d.name : "Canal " + d.name,
      d.bot && !disabled.has(d.id) && status[d.bot.status],
      detail(d),
      time,
      unread(d) && (unread(d) === 1 ? "1 não lida" : unread(d) + " não lidas"),
    ]
      .filter(Boolean)
      .join(" · ");
    const group = groupFor(d.id);
    const suffix = group && " · " + group.name;
    const short =
      dense &&
      grouped &&
      !collapsed &&
      !filtering &&
      !onlyPinned &&
      d.bot &&
      suffix &&
      d.name.endsWith(suffix)
        ? d.name.slice(0, -suffix.length)
        : undefined;
    const item: NavDrag = {
      kind: d.bot ? "bot" : "room",
      id: d.id,
      groupId: group?.id,
    };
    const isPinned = pinned.has(d.id);
    const canEdit =
      !!edit ||
      !!props.onManage ||
      !!(d.bot && !disabled.has(d.id) && props.onRenameBot);
    const manage = (
      action: Parameters<NonNullable<BotWorkspaceNavProps["onManage"]>>[1],
    ) => {
      if (compact) closePicker();
      props.onManage?.(d.id, action);
    };
    if (renaming === d.id && d.bot && !disabled.has(d.id))
      return (
        <form
          className="bw-rename"
          key={d.id}
          onSubmit={(e) => {
            e.preventDefault();
            const name = String(
              new FormData(e.currentTarget).get("name"),
            ).trim();
            if (!name) return;
            if (name !== d.name) props.onRenameBot?.(d.id, name);
            rename(undefined);
          }}
          onKeyDown={(e) => {
            e.stopPropagation();
            if (e.key === "Escape") {
              e.preventDefault();
              rename(undefined);
            }
          }}
        >
          <input
            key={d.id}
            autoFocus
            aria-label={trUI("Nome do bot")}
            name="name"
            required
            maxLength={48}
            defaultValue={d.name}
            onFocus={(e) => e.target.select()}
          />
          <button type="submit" aria-label={trUI("Salvar nome")}>
            <Check size={15} />
          </button>
          <button
            type="button"
            aria-label={trUI("Cancelar alteração")}
            onClick={() => rename(undefined)}
          >
            <X size={15} />
          </button>
        </form>
      );
    const row = (
      <button
        key={d.id}
        {...(!collapsed && drag(item))}
        {...(!collapsed && drop(item))}
        type="button"
        className="bn-entry bw-row"
        data-inactive={disabled.has(d.id)}
        aria-label={trUI.label(
          disabled.has(d.id)
            ? "Reativar " + d.name
            : collapsed
              ? label
              : undefined,
        )}
        title={trUI.label(label)}
        aria-pressed={current?.id === d.id}
        onClick={() => open(d)}
      >
        {collapsed && !d.bot ? (
          <span aria-hidden="true" className="bw-room-name">
            <Hash size={13} />
            {trUI.sample(
              Array.from(d.name)
                .slice(0, 2)
                .join("")
                .toLocaleUpperCase("pt-BR"),
            )}
          </span>
        ) : (
          avatar(d)
        )}
        {collapsed ? (
          <>
            <Badge count={unread(d)} />
          </>
        ) : (
          <span className="bn-entry-body">
            <span className="bn-line">
              {!d.bot && <Hash size={13} aria-hidden />}
              <strong>{trUI.sample(short || d.name)}</strong>
              {short && (
                <span className="bw-role">{trUI.sample(d.bot?.role)}</span>
              )}
              {!short && time && (!dense || d.name.length < 14) && (
                <small className="bn-time">{trUI.sample(time)}</small>
              )}
            </span>
            <span
              className="bn-preview"
              data-working={!!props.activity?.[d.id]}
            >
              <span>
                {trUI.label(
                  d.bot && (agentIndex || filtering) ? d.bot.role : detail(d),
                )}
              </span>
              {large && priority(d) === "decision" && (
                <span
                  className="bw-needs"
                  title={trUI("Precisa de você")}
                  aria-label={trUI("Precisa de você")}
                  role="img"
                />
              )}
              <Badge count={unread(d)} />
            </span>
          </span>
        )}
      </button>
    );
    if (collapsed || !canEdit) return row;
    return (
      <div
        key={d.id}
        className="bw-item"
        data-id={d.id}
        onContextMenu={openContext}
      >
        {row}
        <WorkspaceMenu label={trUI.label("Opções de " + d.name)}>
          {props.onManage && d.bot && disabled.has(d.id) && (
            <button type="button" onClick={() => manage("disable")}>
              <Power size={15} />
              {trUI("Reativar")}
            </button>
          )}
          {props.onManage && !disabled.has(d.id) && (
            <button
              type="button"
              onClick={() => manage(d.bot ? "profile" : "edit")}
            >
              {d.bot ? <UserRound size={15} /> : <Hash size={15} />}
              {trUI.label(d.bot ? "Ver perfil" : "Editar canal")}
            </button>
          )}
          {d.bot && !disabled.has(d.id) && props.onRenameBot && (
            <button type="button" onClick={() => rename(d.id)}>
              <Pencil size={15} />
              {trUI("Renomear")}
            </button>
          )}
          {d.bot && !disabled.has(d.id) && props.onManage && (
            <button type="button" onClick={() => manage("duplicate")}>
              <Copy size={15} />
              {trUI("Duplicar")}
            </button>
          )}
          {edit && (
            <button
              type="button"
              onClick={() =>
                save({
                  pinned: isPinned
                    ? organization.pinned.filter((x) => x !== d.id)
                    : [...organization.pinned, d.id],
                })
              }
            >
              {isPinned ? <PinOff size={15} /> : <Pin size={15} />}
              {trUI.label(isPinned ? "Desafixar" : "Fixar")}
            </button>
          )}
          {edit && grouped && arrows(item, groupRows(group?.id, item.kind))}
          {edit &&
            isPinned &&
            organization.pinned.length > 1 &&
            arrows({ kind: "pin", id: d.id }, organization.pinned, " atalho")}
          {edit && organization.groups.length > 0 && (
            <>
              <small>{trUI("Mover para")}</small>
              {[
                ...organization.groups,
                { id: "", name: d.bot ? "Diretas" : "Canais" },
              ]
                .filter((g) => g.id !== (group?.id ?? ""))
                .map((g) => (
                  <button
                    key={g.id}
                    type="button"
                    aria-label={trUI.label("Mover para " + g.name)}
                    onClick={() =>
                      move(item, {
                        kind: item.kind,
                        id: "",
                        groupId: g.id || undefined,
                      })
                    }
                  >
                    <Folder size={15} />
                    <span>{trUI.sample(g.name)}</span>
                  </button>
                ))}
            </>
          )}
          {props.onManage && (
            <div className="bw-maintenance">
              {d.bot && !disabled.has(d.id) && (
                <button type="button" onClick={() => manage("disable")}>
                  <Power size={15} />
                  {trUI("Desativar")}
                </button>
              )}
              <button type="button" onClick={() => manage("archive")}>
                <Archive size={15} />
                {trUI("Arquivar")}
              </button>
              <button
                type="button"
                className="bw-delete"
                onClick={() => manage("delete")}
              >
                <Trash2 size={15} />
                {trUI("Excluir")}
              </button>
            </div>
          )}
        </WorkspaceMenu>
      </div>
    );
  }
  function section(label: string, rows: NavDestination[], group?: NavGroup) {
    const emptyDrop =
      !!edit &&
      !!(
        group ||
        organization.groups.length ||
        (label === "Canais" && props.onCreateChannel)
      ) &&
      !query.trim() &&
      !unreadOnly;
    if (!rows.length && !emptyDrop) return null;
    const visible = !!query.trim() || !closed.includes(label);
    const item: NavDrag = { kind: "group", id: group?.id ?? "" };
    const destination: NavDrag = {
      kind: label === "Canais" ? "room" : "bot",
      id: "",
      groupId: group?.id,
    };
    return (
      <div className="bw-group" key={group?.id ?? label} {...drop(destination)}>
        {query.trim() ? (
          <small>{trUI.sample(label)}</small>
        ) : (
          <div
            className="bw-section-head"
            onContextMenu={group ? openContext : undefined}
          >
            <button
              className="bw-section-title"
              type="button"
              {...(group && drag(item))}
              {...(group && drop(item))}
              aria-expanded={visible}
              onClick={() =>
                setClosed((prev) =>
                  visible ? [...prev, label] : prev.filter((x) => x !== label),
                )
              }
            >
              <ChevronDown size={13} />
              <span title={trUI.label(label)}>{trUI.sample(label)}</span>
              {large && <small className="bw-count">{rows.length}</small>}
              {!visible && <Badge count={sum(rows)} />}
            </button>
            {(group
              ? edit
              : label === "Canais"
                ? props.onCreateChannel
                : props.onCreate) && (
              <button
                type="button"
                className="bw-section-add"
                aria-label={trUI.label(
                  group
                    ? "Adicionar a " + label
                    : label === "Canais"
                      ? "Criar novo canal"
                      : "Criar novo bot",
                )}
                title={trUI.label(
                  group
                    ? "Adicionar a " + label
                    : label === "Canais"
                      ? "Novo canal"
                      : "Novo bot",
                )}
                onClick={() => {
                  if (group) organize({ kind: "group", group, adding: true });
                  else if (label === "Canais") organize({ kind: "channel" });
                  else {
                    if (compact) closePicker();
                    props.onCreate?.();
                  }
                }}
              >
                <Plus size={15} />
              </button>
            )}
            {edit && group && (
              <WorkspaceMenu label={trUI.label("Opções da seção " + label)}>
                <button
                  type="button"
                  onClick={() => organize({ kind: "group", group })}
                >
                  <Pencil size={15} />
                  {trUI("Editar seção")}
                </button>
                {arrows(item, groupIds)}
              </WorkspaceMenu>
            )}
          </div>
        )}
        {visible && rows.map(entry)}
        {visible && !rows.length && (
          <div className="bw-drop-hint">
            {trUI.label(
              group
                ? "Arraste bots ou canais para cá"
                : label === "Canais"
                  ? "Arraste canais para cá"
                  : "Arraste bots para cá",
            )}
          </div>
        )}
      </div>
    );
  }
  function sortedSection(label: string, rows: NavDestination[]) {
    if (!rows.length) return null;
    return (
      <div className="bw-group bw-sort" key={label}>
        <small>{trUI.sample(label)}</small>
        {rows.map(entry)}
      </div>
    );
  }
  const changeRail = () => {
    rename(undefined);
    clearFilters();
    collapse(!collapsed);
    props.onCollapsedChange?.(!collapsed);
  };
  const toggleRail = props.collapsible && !compact && (
    <button
      type="button"
      aria-label={trUI.label(
        collapsed ? "Expandir conversas" : "Recolher conversas",
      )}
      title={trUI.label(
        collapsed ? "Expandir conversas" : "Recolher conversas",
      )}
      aria-expanded={!collapsed}
      onClick={changeRail}
    >
      {collapsed ? <PanelLeftOpen size={17} /> : <PanelLeftClose size={17} />}
    </button>
  );
  const archiveLink = props.onShowArchive && (
    <button
      className="bw-archive"
      type="button"
      onClick={() => {
        if (compact) closePicker();
        props.onShowArchive?.();
      }}
    >
      <Archive size={15} /> {trUI("Arquivados")}
    </button>
  );
  if (
    (!all.length || props.state === "empty") &&
    props.state !== "loading" &&
    props.state !== "error"
  ) {
    return (
      <div className="ck-bot ck-bn ck-workspace-nav">
        <div className="bw-empty ck-bot-fallback" role="status">
          {trUI.label(
            channelsOnly
              ? "Nenhum canal disponível."
              : "Ainda não há conversas.",
          )}
          {props.onCreate && !channelsOnly && (
            <button type="button" onClick={props.onCreate}>
              <Plus size={16} />
              {trUI("Criar bot")}
            </button>
          )}
          {archiveLink}
        </div>
      </div>
    );
  }
  return (
    <nav
      className="ck-bot ck-bn ck-workspace-nav"
      data-layout={collapsed ? "rail" : layout}
      data-large={large || undefined}
      data-dense={dense || undefined}
      data-collapsed={collapsed}
      data-presentation={presentation}
      aria-label={trUI.label(
        channelsOnly ? "Canais" : "Canais e conversas diretas",
      )}
      onKeyDown={(event) => {
        if (organizing) return;
        if (event.key === "Escape" && agentIndex && !query) {
          event.stopPropagation();
          showAgents(false);
          requestAnimationFrame(() =>
            panel.current
              ?.querySelector<HTMLButtonElement>(".bw-find-agent")
              ?.focus(),
          );
          return;
        }
        if (event.key === "Escape" && (query || (compact && expanded))) {
          event.stopPropagation();
          if (query) search("");
          else closePicker();
          return;
        }
        if (event.key === "Enter" && event.target instanceof HTMLInputElement) {
          event.preventDefault();
          panel.current?.querySelector<HTMLButtonElement>(".bw-row")?.click();
          return;
        }
        if (
          !["ArrowUp", "ArrowDown"].includes(event.key) ||
          (compact && !expanded)
        )
          return;
        const rows = Array.from(
          panel.current?.querySelectorAll<HTMLButtonElement>(".bw-row") ?? [],
        );
        if (!rows.length) return;
        event.preventDefault();
        const i = rows.indexOf(event.target as HTMLButtonElement);
        rows[
          event.key === "ArrowDown"
            ? (i + 1) % rows.length
            : i <= 0
              ? rows.length - 1
              : i - 1
        ]?.focus();
      }}
    >
      <BotBoundary
        state={props.state}
        onRetry={props.onRetry}
        empty={!all.length}
      >
        {compact && (
          <button
            type="button"
            ref={trigger}
            className="bn-trigger bw-trigger"
            aria-controls={navigationId}
            aria-expanded={expanded}
            onClick={() => {
              if (expanded) closePicker();
              else {
                expand(true);
                if (window.matchMedia("(pointer: fine)").matches)
                  requestAnimationFrame(() =>
                    panel.current?.querySelector("input")?.focus(),
                  );
              }
            }}
          >
            {current && avatar(current)}
            {current && !current.bot && <Hash className="bw-hash" size={14} />}
            <strong>
              {trUI.sample(
                current?.name ?? (channelsOnly ? "Canais" : "Conversas"),
              )}
            </strong>
            <Badge count={sum(all)} />
            <ChevronDown size={16} />
          </button>
        )}
        {compact && expanded && (
          <button
            type="button"
            tabIndex={-1}
            className="bw-backdrop"
            aria-label={trUI("Fechar navegação")}
            onClick={closePicker}
          />
        )}
        <div
          id={navigationId}
          ref={panel}
          hidden={compact && !expanded}
          className="bw-sheet"
        >
          {organizing ? (
            <WorkspaceOrganizer
              editor={organizing}
              bots={
                organizing.kind === "channel"
                  ? bots.filter((b) => !disabled.has(b.id))
                  : bots
              }
              channels={channels}
              organization={organization}
              onOrganizationChange={
                props.onOrganizationChange &&
                ((value) => {
                  if (value.groups !== organization.groups) {
                    setClosed((prev) =>
                      prev.filter(
                        (name) =>
                          !value.groups.some(
                            (g) =>
                              g.name === name &&
                              !organization.groups.includes(g),
                          ),
                      ),
                    );
                    showGroups();
                    filter(false);
                    search("");
                  }
                  props.onOrganizationChange?.(value);
                })
              }
              onCreateChannel={props.onCreateChannel}
              onClose={(created) => {
                organize(undefined);
                if (created) {
                  search("");
                  filter(false);
                  setClosed((prev) => prev.filter((x) => x !== "Canais"));
                  if (compact) closePicker();
                }
                if (!created || !compact)
                  requestAnimationFrame(() =>
                    panel.current
                      ?.querySelector<HTMLButtonElement>(".bw-add")
                      ?.focus(),
                  );
              }}
            />
          ) : (
            <>
              <div className="bw-head">
                {!compact && !collapsed && (
                  <strong>
                    {trUI.label(
                      channelsOnly
                        ? "Canais"
                        : layout === "agents"
                          ? "Equipe"
                          : layout === "attention"
                            ? "Prioridades"
                            : "Conversas",
                    )}
                  </strong>
                )}
                {compact && (
                  <SearchBox
                    title={trUI.label(
                      channelsOnly ? "Buscar canais" : "Buscar conversas",
                    )}
                    placeholder={trUI.label(
                      large && !channelsOnly
                        ? "Buscar @bot ou #canal"
                        : undefined,
                    )}
                    value={query}
                    change={search}
                  />
                )}
                {compact && (
                  <button
                    type="button"
                    aria-label={trUI("Fechar conversas")}
                    onClick={closePicker}
                  >
                    <X size={16} />
                  </button>
                )}
                {!collapsed &&
                !channelsOnly &&
                (edit || props.onCreateChannel) ? (
                  <WorkspaceMenu label={trUI("Adicionar")} add>
                    {props.onCreate && (
                      <button
                        type="button"
                        onClick={() => {
                          if (compact) closePicker();
                          props.onCreate?.();
                        }}
                      >
                        <Bot size={16} />
                        {trUI("Novo bot")}
                      </button>
                    )}
                    {props.onCreateChannel && (
                      <button
                        type="button"
                        onClick={() => organize({ kind: "channel" })}
                      >
                        <Hash size={16} />
                        {trUI("Novo canal")}
                      </button>
                    )}
                    {edit && (
                      <button
                        type="button"
                        onClick={() => organize({ kind: "group" })}
                      >
                        <FolderPlus size={16} />
                        {trUI("Nova seção")}
                      </button>
                    )}
                  </WorkspaceMenu>
                ) : (
                  props.onCreate &&
                  !collapsed && (
                    <button
                      type="button"
                      title={trUI("Criar bot")}
                      aria-label={trUI("Criar bot")}
                      onClick={() => {
                        if (compact) closePicker();
                        props.onCreate?.();
                      }}
                    >
                      <Plus size={17} />
                    </button>
                  )
                )}
                {toggleRail}
              </div>
              {!collapsed && !compact && (
                <SearchBox
                  title={trUI.label(
                    channelsOnly ? "Buscar canais" : "Buscar conversas",
                  )}
                  placeholder={trUI.label(
                    large && !channelsOnly
                      ? "Buscar @bot ou #canal"
                      : undefined,
                  )}
                  value={query}
                  change={search}
                />
              )}
              {!collapsed &&
                (!compact || large) &&
                (!channelsOnly || props.unread || sample) && (
                  <div className="bn-filters bw-tools">
                    <button
                      type="button"
                      aria-pressed={!unreadOnly && !onlyPinned && !agentIndex}
                      onClick={() => {
                        filter(false);
                        showPinned(false);
                        showAgents(false);
                      }}
                    >
                      {trUI.label(channelsOnly ? "Todos" : "Todas")}
                    </button>
                    <button
                      type="button"
                      aria-pressed={unreadOnly}
                      onClick={() => {
                        filter(true);
                        showPinned(false);
                        showAgents(false);
                      }}
                    >
                      {trUI.label(channelsOnly ? "Não lidos" : "Não lidas")}{" "}
                      <span>{sum(all)}</span>
                    </button>
                    {large && !channelsOnly ? (
                      <WorkspaceMenu
                        settings
                        label={trUI("Organizar visualização")}
                      >
                        {(
                          [
                            ["groups", "Seções", Layers3],
                            ["recent", "Recentes", List],
                            ["agents", "Por agente", Bot],
                            ["attention", "Pendências", ListChecks],
                            ["hybrid", "Fixados", Pin],
                          ] as const
                        ).map(([id, title, Icon]) => (
                          <button
                            key={id}
                            type="button"
                            aria-pressed={layout === id}
                            onClick={() => {
                              clearFilters();
                              setLayout(id);
                            }}
                          >
                            <Icon size={15} />
                            {trUI.sample(title)}
                          </button>
                        ))}
                        <small>{trUI("Espaçamento")}</small>
                        <button
                          type="button"
                          aria-pressed={dense}
                          onClick={() => setRoomy(!roomy)}
                        >
                          {dense ? <Check size={15} /> : <List size={15} />}
                          {trUI("Linhas compactas")}
                        </button>
                        {organization.groups.length > 0 && (
                          <>
                            {layout === "groups" && (
                              <button
                                type="button"
                                onClick={() =>
                                  setClosed(
                                    closed.length
                                      ? []
                                      : organization.groups.map((g) => g.name),
                                  )
                                }
                              >
                                <Folder size={15} />
                                {trUI.label(
                                  closed.length
                                    ? "Expandir seções"
                                    : "Recolher seções",
                                )}
                              </button>
                            )}
                            <small>{trUI("Ir para seção")}</small>
                            {organization.groups.map((g) => (
                              <button
                                type="button"
                                key={g.id}
                                onClick={() => jumpSection(g.name)}
                              >
                                <Folder size={14} />
                                {trUI.sample(g.name)}
                              </button>
                            ))}
                          </>
                        )}
                      </WorkspaceMenu>
                    ) : (
                      !channelsOnly && (
                        <button
                          type="button"
                          aria-label={trUI.label(
                            grouped
                              ? "Ordenar por atividade"
                              : "Agrupar por tipo",
                          )}
                          title={trUI.label(
                            grouped
                              ? "Ordenar por atividade"
                              : "Agrupar por tipo",
                          )}
                          onClick={() =>
                            setLayout(grouped ? "recent" : "groups")
                          }
                        >
                          {grouped ? <List size={15} /> : <Layers3 size={15} />}
                        </button>
                      )
                    )}
                  </div>
                )}
              {!collapsed &&
                layout === "hybrid" &&
                !fixed.length &&
                !!edit &&
                !!directs.length &&
                !query.trim() &&
                !unreadOnly && (
                  <div
                    className="bw-first-pin"
                    role="group"
                    aria-label={trUI("Fixar um bot")}
                  >
                    <span>
                      <Pin size={14} />
                      {trUI("Fixar")}
                    </span>
                    {directs
                      .filter((d) => !disabled.has(d.id))
                      .slice(0, 3)
                      .map((d) => (
                        <button
                          type="button"
                          aria-label={trUI.label("Fixar " + d.name)}
                          title={trUI.label("Fixar " + d.name)}
                          key={d.id}
                          onClick={() => save({ pinned: [d.id] })}
                        >
                          {avatar(d)}
                        </button>
                      ))}
                  </div>
                )}
              {(large || onlyPinned) &&
                !collapsed &&
                (onlyPinned || agentIndex || filtering) && (
                  <div className="bw-results" role="status">
                    <span>
                      {trUI.label(
                        agentIndex
                          ? "Agentes"
                          : onlyPinned
                            ? "Fixados"
                            : text.startsWith("#")
                              ? "Canais"
                              : text.startsWith("@")
                                ? "Bots"
                                : "Resultados",
                      )}{" "}
                      · {filtered.length}
                    </span>
                    <button type="button" onClick={clearFilters}>
                      {trUI("Limpar")}
                    </button>
                  </div>
                )}
              {!collapsed &&
                !onlyPinned &&
                !agentIndex &&
                !filtering &&
                fixed.length > 0 && (
                  <div
                    className="bw-pins"
                    aria-label={trUI("Conversas fixadas")}
                    role="group"
                    {...drop({ kind: "pin", id: "" })}
                  >
                    {fixed.slice(0, fixed.length > 4 ? 3 : 4).map((d) => {
                      const item: NavDrag = { id: d.id, kind: "pin" };
                      return (
                        <button
                          type="button"
                          key={d.id}
                          {...drag(item)}
                          {...drop(item)}
                          data-inactive={disabled.has(d.id)}
                          aria-label={trUI.label(
                            (disabled.has(d.id) ? "Reativar " : "Abrir ") +
                              d.name,
                          )}
                          title={trUI.label(
                            disabled.has(d.id) ? "Reativar " + d.name : d.name,
                          )}
                          aria-pressed={d.id === current?.id}
                          onClick={() => open(d)}
                        >
                          {avatar(d)}
                          <Badge count={unread(d)} />
                        </button>
                      );
                    })}
                    {fixed.length > 4 && (
                      <button
                        type="button"
                        className="bw-all-pins"
                        aria-label={trUI("Mostrar todas as conversas fixadas")}
                        onClick={() => {
                          showPinned(true);
                          filter(false);
                        }}
                      >
                        +{fixed.length - 3}
                      </button>
                    )}
                  </div>
                )}
              <div className="bw-list">
                {collapsed ? (
                  ordered(all, organization.pinned).map(entry)
                ) : onlyPinned ? (
                  ordered(filtered, organization.pinned).map(entry)
                ) : filtering || agentIndex ? (
                  filtered.map(entry)
                ) : layout === "agents" &&
                  agent &&
                  !query.trim() &&
                  !unreadOnly ? (
                  <>
                    {large ? (
                      <button
                        type="button"
                        className="bw-find-agent"
                        onClick={() => {
                          showAgents(true);
                          panel.current
                            ?.querySelector<HTMLInputElement>(
                              ".bn-search input",
                            )
                            ?.focus();
                        }}
                      >
                        <UsersRound size={15} />
                        {trUI("Escolher agente")} <span>{directs.length}</span>
                        <ChevronDown size={14} />
                      </button>
                    ) : (
                      <div
                        className="bw-agent-switch"
                        role="group"
                        aria-label={trUI("Explorar por bot")}
                      >
                        {ordered(directs, organization.pinned).map((d) => (
                          <button
                            key={d.id}
                            type="button"
                            aria-pressed={d.id === agent.id}
                            title={trUI.label(d.name)}
                            onClick={() => focusAgent(d.id)}
                          >
                            {avatar(d)}
                            <span>
                              {pinned.has(d.id) && (
                                <Pin size={10} aria-label={trUI("Fixado")} />
                              )}
                              {trUI.sample(d.name)}
                            </span>
                            <Badge count={unread(d)} />
                          </button>
                        ))}
                      </div>
                    )}
                    {sortedSection(agent.bot!.role, [agent])}
                    {sortedSection(
                      "Canais de " + agent.name,
                      rooms.filter((d) =>
                        d.members?.some((b) => b.id === agent.id),
                      ),
                    )}
                    {sortedSection(
                      "Outros canais",
                      rooms.filter(
                        (d) => !d.members?.some((b) => b.id === agent.id),
                      ),
                    )}
                  </>
                ) : layout === "attention" ? (
                  <>
                    {sortedSection(
                      "Precisa de você",
                      filtered.filter((d) => priority(d) === "decision"),
                    )}
                    {sortedSection(
                      "Em andamento",
                      filtered.filter((d) => priority(d) === "working"),
                    )}
                    {sortedSection(
                      "Não lidas",
                      filtered.filter((d) => priority(d) === "unread"),
                    )}
                    {sortedSection(
                      "Demais conversas",
                      filtered.filter((d) => priority(d) === "other"),
                    )}
                  </>
                ) : grouped ? (
                  <>
                    {layout !== "hybrid" &&
                      section(
                        "Canais",
                        ordered(
                          filtered.filter(
                            (d) => !d.bot && !groupedIds.has(d.id),
                          ),
                          organization.channelOrder,
                        ),
                      )}
                    {organization.groups.map((g) =>
                      section(
                        g.name,
                        ordered(
                          filtered.filter((d) => g.botIds.includes(d.id)),
                          g.botIds,
                        ),
                        g,
                      ),
                    )}
                    {layout === "hybrid"
                      ? sortedSection(
                          "Recentes",
                          filtered.filter((d) => !groupedIds.has(d.id)),
                        )
                      : section(
                          "Diretas",
                          ordered(
                            filtered.filter(
                              (d) => d.bot && !groupedIds.has(d.id),
                            ),
                            organization.directOrder,
                          ),
                        )}
                  </>
                ) : (
                  filtered.map(entry)
                )}
                {!collapsed && !filtered.length && (
                  <div className="bw-empty ck-bot-fallback" role="status">
                    {trUI.label(
                      query
                        ? channelsOnly
                          ? "Nenhum canal encontrado."
                          : "Nenhuma conversa encontrada."
                        : "Tudo lido.",
                    )}
                    <button
                      type="button"
                      onClick={() => {
                        clearFilters();
                      }}
                    >
                      {trUI.label(
                        channelsOnly ? "Mostrar todos" : "Mostrar todas",
                      )}
                    </button>
                  </div>
                )}
              </div>
              {!collapsed && archiveLink}
            </>
          )}
        </div>
      </BotBoundary>
    </nav>
  );
}

export interface WorkspaceSidebarProps<
  T extends string = string,
> extends BotWorkspaceNavProps {
  railItems?: readonly (readonly [T, LucideIcon, string])[];
  onNavigate?: (id: T) => void;
  currentArea?: string;
  /** Direct grid siblings for hosts with their own grid, otherwise self-contained. */
  embedded?: boolean;
  width?: number;
  right?: boolean;
  onResizeWidth?: (width?: number) => void;
  inert?: boolean;
  children?: ReactNode;
}

export function WorkspaceSidebar<T extends string = string>({
  railItems,
  onNavigate,
  currentArea,
  embedded,
  width,
  right,
  onResizeWidth,
  inert,
  children,
  ...nav
}: WorkspaceSidebarProps<T> = {}) {
  const trUI = useKitCopy();
  const [localWidth, resize] = useState<number>();
  const compact = nav.presentation === "compact";
  const value = localWidth ?? width ?? 270;
  const setWidth = (n?: number) => {
    const next =
      n === undefined ? undefined : Math.round(Math.min(400, Math.max(230, n)));
    if (!onResizeWidth) resize(next);
    onResizeWidth?.(next);
  };
  const parts = (
    <>
      {!!railItems?.length && !compact && (
        <nav
          className={embedded ? "team-spine ck-ws-spine" : "ck-ws-spine"}
          aria-label={trUI("Espaço da equipe")}
          inert={inert}
        >
          {railItems.map(([id, Icon, label]) => (
            <button
              key={id}
              type="button"
              title={trUI.label(label)}
              aria-label={trUI.label(label)}
              aria-pressed={id === currentArea}
              onClick={() => onNavigate?.(id)}
            >
              <Icon size={18} />
            </button>
          ))}
        </nav>
      )}
      <aside className="ck-ws-pane" inert={inert}>
        {!compact && (
          <div
            className={embedded ? "roster-handle ck-ws-handle" : "ck-ws-handle"}
            role="separator"
            aria-label={trUI("Largura das conversas")}
            title={trUI(
              "Arraste para ajustar. Clique duas vezes para restaurar.",
            )}
            aria-orientation="vertical"
            tabIndex={0}
            aria-valuemin={230}
            aria-valuemax={400}
            aria-valuenow={value}
            onPointerDown={(e) => {
              if (e.button === 0)
                e.currentTarget.setPointerCapture(e.pointerId);
            }}
            onPointerMove={(e) => {
              if (!e.currentTarget.hasPointerCapture(e.pointerId)) return;
              const box =
                e.currentTarget.parentElement!.getBoundingClientRect();
              setWidth(right ? box.right - e.clientX : e.clientX - box.left);
            }}
            onDoubleClick={() => setWidth()}
            onKeyDown={(e) => {
              if (e.key === "Home") {
                e.preventDefault();
                setWidth();
              }
              if (["ArrowLeft", "ArrowRight"].includes(e.key)) {
                e.preventDefault();
                setWidth(
                  (embedded
                    ? e.currentTarget.parentElement!.offsetWidth
                    : value) +
                    (e.key === "ArrowRight" ? 16 : -16) * (right ? -1 : 1),
                );
              }
            }}
          />
        )}
        <BotWorkspaceNav {...nav} collapsible={nav.collapsible ?? true} />
        {children}
      </aside>
    </>
  );
  if (embedded) return parts;
  return (
    <div
      className="ck-ws-frame ck-bn"
      data-right={!!right}
      data-compact={compact}
      style={{ width: compact ? "100%" : value + (railItems?.length ? 46 : 0) }}
    >
      {parts}
    </div>
  );
}

/** Local interactions for the catalog. The controlled component never writes to storage. */
export function WorkspaceSidebarDemo({
  layout = "groups",
  bots = demoBots,
  state,
  onRetry,
  presentation,
  onBotChange,
}: BotBaseProps & { layout?: WorkspaceLayout }) {
  const trUI = useKitCopy();
  const [team, setTeam] = useState(bots);
  const [channels, change] = useState(sampleRooms);
  const [selected, select] = useState("editorial");
  const [area, show] = useState("messages");
  const [creating, create] = useState(false);
  const [org, organize] = useState<BotWorkspaceOrganization>({
    pinned: layout === "hybrid" || layout === "rail" ? ["rele", "nadir"] : [],
    groups: [
      { id: "edition", name: "Edição 08", botIds: ["editorial", "vulto"] },
    ],
  });
  const [counts, read] = useState<Record<string, number>>({
    campo: 2,
    rele: 1,
  });
  const [order, sort] = useState([
    "editorial",
    "rele",
    "campo",
    "nadir",
    "vulto",
  ]);
  const open = (id: string) => {
    select(id);
    read((prev) => ({ ...prev, [id]: 0 }));
    show("messages");
    if (team.some((b) => b.id === id)) onBotChange?.(id);
  };
  const [archived, archive] = useState<string[]>([]);
  const [disabled, disable] = useState<string[]>([]);
  const [admin, manage] = useState<{
    id: string;
    action: BotAdminProps["action"] | "profile";
  }>();
  const visibleTeam = team.filter((b) => !archived.includes(b.id));
  const visibleRooms = channels.filter((b) => !archived.includes(b.id));
  const items: BotAdminItem[] = [
    ...team.map((b) => ({ id: b.id, name: b.name, kind: "bot" as const })),
    ...channels.map((c) => ({ ...c, kind: "channel" as const })),
  ];
  const id = admin?.id ?? "";
  const chosen = items.find((item) => item.id === id);
  const current =
    [...visibleRooms, ...visibleTeam].find((x) => x.id === selected) ??
    visibleRooms[0] ??
    visibleTeam[0];
  const person = visibleTeam.find((b) => b.id === current?.id);
  const channel = visibleRooms.find((b) => b.id === current?.id);
  const active =
    area === "agents"
      ? visibleTeam
      : area === "pending"
        ? [...visibleRooms, ...visibleTeam].filter((x) =>
            ["editorial", "nadir"].includes(x.id),
          )
        : [];
  const compact = presentation === "compact";
  const close = () => manage(undefined);
  function addBot(bot: PersistentBot) {
    setTeam([...team, bot]);
    sort([bot.id, ...order]);
    open(bot.id);
    create(false);
    close();
  }
  const confirm: BotAdminProps["onConfirm"] = (values) => {
    if (!admin || !chosen) return;
    if (admin.action === "duplicate") {
      const base = team.find((b) => b.id === id);
      if (base && values.name)
        addBot({
          ...base,
          id: crypto.randomUUID(),
          name: values.name,
          memory: [],
          activity: "Nova conversa",
          status: "available",
        });
    }
    if (admin.action === "archive") archive([...archived, id]);
    if (admin.action === "disable")
      disable(
        disabled.includes(id)
          ? disabled.filter((x) => x !== id)
          : [...disabled, id],
      );
    if (admin.action === "edit")
      change(channels.map((c) => (c.id === id ? { ...c, ...values } : c)));
    if (admin.action === "delete") {
      const without = (ids: string[]) => ids.filter((x) => x !== id);
      setTeam(team.filter((b) => b.id !== id));
      sort(without(order));
      archive(without(archived));
      disable(without(disabled));
      change(
        channels
          .filter((c) => c.id !== id)
          .map((c) => ({ ...c, memberIds: without(c.memberIds) })),
      );
      organize({
        ...org,
        pinned: without(org.pinned),
        groups: org.groups.map((g) => ({ ...g, botIds: without(g.botIds) })),
      });
    }
    close();
  };
  if (creating)
    return (
      <BotCreator
        bots={visibleTeam}
        onCancel={() => create(false)}
        onCreate={addBot}
      />
    );
  if (admin?.action === "profile")
    return (
      <div className="ck-ws-demo">
        <div className="ck-bn">
          <button type="button" onClick={close}>
            <ChevronLeft size={15} />
            {trUI("Conversas")}
          </button>
        </div>
        <BotProfile
          bots={visibleTeam}
          botId={id}
          onUpdateBot={(bot) =>
            setTeam(team.map((b) => (b.id === bot.id ? bot : b)))
          }
          onOpenChat={(botId) => {
            open(botId);
            close();
          }}
        />
      </div>
    );
  if (admin)
    return (
      <BotAdmin
        action={admin.action}
        bots={visibleTeam}
        archived={items.filter((item) => archived.includes(item.id))}
        disabled={disabled.includes(id)}
        item={chosen}
        onClose={close}
        onDelete={(target) => manage({ id: target, action: "delete" })}
        onRestore={(target) => {
          archive(archived.filter((x) => x !== target));
          open(target);
          close();
        }}
        onConfirm={confirm}
      />
    );
  return (
    <div className="ck-ws-demo">
      <WorkspaceSidebar
        key={layout}
        initialLayout={layout}
        presentation={compact ? "compact" : "focus"}
        state={state}
        onRetry={onRetry}
        railItems={[
          ["messages", MessagesSquare, "Conversas"],
          ["agents", UsersRound, "Equipe"],
          ["pending", ListChecks, "Pendências"],
        ]}
        currentArea={area}
        onNavigate={show}
        bots={visibleTeam}
        channels={visibleRooms}
        onManage={(id, action) => manage({ id, action })}
        onShowArchive={() => manage({ id: "", action: "archives" })}
        disabledIds={disabled}
        order={order}
        activeId={current?.id}
        onOpen={(target) =>
          disabled.includes(target)
            ? manage({ id: target, action: "disable" })
            : open(target)
        }
        previews={{
          editorial: "Vulto · A abertura está pronta",
          rele: "Encontrei mais dois relatos",
          nadir: "Conferindo os horários",
          campo: "Notas da visita",
          vulto: "Qual título você prefere?",
        }}
        times={{
          editorial: "10:48",
          rele: "10:42",
          campo: "09:36",
          nadir: "09:28",
          vulto: "Ontem",
        }}
        attention={{ editorial: "decision", nadir: "working" }}
        unread={counts}
        organization={org}
        onOrganizationChange={organize}
        onCreate={() => create(true)}
        onRenameBot={(id, name) =>
          setTeam(team.map((b) => (b.id === id ? { ...b, name } : b)))
        }
        onCreateChannel={(name, memberIds) => {
          const id = crypto.randomUUID();
          change([
            ...channels,
            { id, name, memberIds, description: "Novo canal" },
          ]);
          sort([id, ...order]);
          open(id);
        }}
      />
      {current && (!state || state === "ready") && (
        <div className="ck-ws-caption ck-bn" aria-live="polite">
          {area === "messages" ? (
            <>
              <strong>
                {trUI.sample(person?.name ?? "#" + channel?.name)}
              </strong>
              <span>
                {person?.role ??
                  visibleTeam
                    .filter((b) => channel?.memberIds.includes(b.id))
                    .map((b) => b.name)
                    .join(" · ")}
              </span>
            </>
          ) : (
            active.map((x) => (
              <button type="button" key={x.id} onClick={() => open(x.id)}>
                {trUI.sample(x.name)}
                {trUI.sample(
                  area === "pending" &&
                    (x.id === "editorial" ? " · Revisar" : " · Em andamento"),
                )}
              </button>
            ))
          )}
        </div>
      )}
    </div>
  );
}
