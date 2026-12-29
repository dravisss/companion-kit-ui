"use client";
import { useKitCopy } from "./locale";
import {
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";
import {
  History,
  ChevronLeft,
  ArrowRight,
  ArrowUpToLine,
  Folder,
  ChevronDown,
  ChevronRight,
  Search,
  X,
  Pin,
  SquarePen,
  Hash,
  ArrowUpRight,
  CircleCheck,
  Inbox,
  MessageCircle,
  Clock3,
  ListFilter,
  RotateCw,
  CircleAlert,
} from "lucide-react";
import { ProceduralMascot } from "./characters";
import "./sidebars.css";
export type SidebarView = "history" | "projects" | "priorities" | "bots";
export type SidebarItem = {
  id: string;
  title: string;
  project: string;
  projectId?: string;
  projectPath?: string;
  botId?: string;
  botAvatar?: ReactNode;
  /** Unix time in milliseconds. The host supplies the localized period and time. */
  timestamp?: number;
  bot: string;
  channel: string;
  period: string;
  time: string;
  status: "waiting" | "running" | "done" | "idle";
  note: string;
  pinned?: boolean;
};
export const sidebarLayouts = {
  bots: { team: "Equipe", channels: "Canais", inbox: "Entrada" },
  history: {
    periods: "Períodos",
    timeline: "Cronologia",
    favorites: "Fixadas",
  },
  projects: { folders: "Pastas", portfolio: "Portfólio", matrix: "Matriz" },
  priorities: { stages: "Estados", queue: "Fila", focus: "Foco" },
} as const;
export type SidebarLayout = {
  [V in SidebarView]: keyof (typeof sidebarLayouts)[V];
}[SidebarView];
function Avatar({ item, size = 26 }: { item: SidebarItem; size?: number }) {
  const trUI = useKitCopy();
  const name = item.bot;
  if (item.botAvatar)
    return (
      <span
        className="ck-index-portrait"
        style={{ width: size, height: size }}
        aria-hidden
      >
        {trUI.sample(item.botAvatar)}
      </span>
    );

  const character =
    item.botId || !sidebarExamples.includes(item)
      ? undefined
      : name === "Nadir"
        ? "orb"
        : name === "Lume"
          ? "bot"
          : name === "Vega"
            ? "ghost"
            : undefined;
  return character ? (
    <ProceduralMascot decorative paused size={size} character={character} />
  ) : (
    <span className="ck-index-initial" aria-hidden>
      {trUI.sample(name.slice(0, 2).toLocaleUpperCase())}
    </span>
  );
}
export type SidebarProps = {
  demo?: boolean;
  layout?: SidebarLayout;
  items?: readonly SidebarItem[];
  value?: string;
  onSelect?: (item: SidebarItem) => void;
  onCreate?: () => void;
  presentation?: "compact" | "detail";
  state?: "ready" | "empty" | "loading" | "error";
  onRetry?: () => void;
  onPin?: (item: SidebarItem, pinned: boolean) => void;
  order?: readonly string[];
  onOrderChange?: (order: string[]) => void;
};
export const sidebarExamples: SidebarItem[] = [
  {
    id: "briefing",
    title: "Revisar a abertura",
    project: "Caderno de campo",
    bot: "Nadir",
    channel: "editorial",
    period: "Hoje",
    time: "14:26",
    status: "waiting",
    note: "Duas versões aguardam sua escolha.",
    pinned: true,
  },
  {
    id: "interviews",
    title: "Cruzar entrevistas",
    project: "Pesquisa",
    bot: "Lume",
    channel: "pesquisa",
    period: "Hoje",
    time: "13:51",
    status: "running",
    note: "Conferindo as fontes do segundo relato.",
  },
  {
    id: "figure",
    title: "Cores do cartaz",
    project: "Exposição",
    bot: "Vega",
    channel: "estúdio",
    period: "Hoje",
    time: "11:04",
    status: "done",
    note: "Três paletas disponíveis para comparar.",
  },
  {
    id: "coast",
    title: "Notas do litoral",
    project: "Caderno de campo",
    bot: "Nadir",
    channel: "campo",
    period: "Ontem",
    time: "18:20",
    status: "done",
    note: "Os trechos foram ordenados por data.",
  },
  {
    id: "terms",
    title: "Autorizar a transcrição",
    project: "Pesquisa",
    bot: "Lume",
    channel: "campo",
    period: "Ontem",
    time: "15:16",
    status: "waiting",
    note: "Falta confirmar o uso do áudio.",
  },
  {
    id: "gallery",
    title: "Imagens da mostra",
    project: "Exposição",
    bot: "Vega",
    channel: "curadoria",
    period: "Últimos 7 dias",
    time: "seg.",
    status: "running",
    note: "Preparando uma folha de contato.",
  },
  {
    id: "summary",
    title: "Resumo da visita",
    project: "Pesquisa",
    bot: "Nadir",
    channel: "pesquisa",
    period: "Últimos 7 dias",
    time: "seg.",
    status: "done",
    note: "Cinco observações reunidas em uma página.",
  },
];
const views = {
  history: "Conversas",
  projects: "Projetos",
  priorities: "Prioridades",
  bots: "Bots e canais",
};
const labels = {
  waiting: "Precisa de você",
  running: "Em andamento",
  done: "Concluídas",
  idle: "Sem atividade",
};
const clean = (s: string) =>
  s
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase();
export function NavigationSidebar({
  view,
  layout: requested,
  demo = false,
  items = demo ? sidebarExamples : [],
  value,
  onSelect,
  onCreate,
  presentation = "compact",
  state = "ready",
  onRetry,
  onPin,
  order,
  onOrderChange,
}: SidebarProps & { view: SidebarView }) {
  const trUI = useKitCopy();
  const [query, search] = useState(""),
    [closed, toggle] = useState<Record<string, boolean>>({}),
    [pins, pin] = useState<Record<string, boolean>>({}),
    [active, pick] = useState(""),
    [pending, filter] = useState(false),
    [local, add] = useState<SidebarItem[]>([]),
    [recovered, retry] = useState(false);
  const layout =
    requested && Object.hasOwn(sidebarLayouts[view], requested)
      ? requested
      : Object.keys(sidebarLayouts[view])[0];
  const searchBox = useRef<HTMLInputElement>(null);
  const viewport = useRef<HTMLDivElement>(null);
  const restore = useRef<{
    pin?: string;
    group?: string;
    first?: boolean;
  } | null>(null);
  function clearSearch() {
    search("");
    searchBox.current?.focus({ preventScroll: true });
  }
  function openGroup(name: string) {
    restore.current = name ? { first: true } : { group: subset };
    choose(name);
  }
  useLayoutEffect(() => {
    const root = viewport.current,
      target = restore.current;
    if (!root || !target) return;
    restore.current = null;
    const doc = root.ownerDocument;
    if (doc.activeElement !== doc.body && !root.contains(doc.activeElement))
      return;
    const button = target.first
      ? root.querySelector<HTMLButtonElement>(".ck-index-row > button")
      : target.group
        ? Array.from(
            root.querySelectorAll<HTMLButtonElement>(".ck-ix-directory button"),
          ).find((b) => b.dataset.group === target.group)
        : Array.from(
            root.querySelectorAll<HTMLButtonElement>(".ck-index-pin"),
          ).find((b) => b.dataset.item === target.pin);
    (button ?? searchBox.current)?.focus({ preventScroll: true });
    if (button) {
      const box = root.getBoundingClientRect(),
        item = button.getBoundingClientRect();
      if (item.top < box.top) root.scrollTop += item.top - box.top;
      else if (item.bottom > box.bottom)
        root.scrollTop += item.bottom - box.bottom;
    }
  });
  const positions = useRef(new Map<string, number>());
  useLayoutEffect(() => {
    const el = viewport.current;
    if (!el) return;
    el.scrollTop = positions.current.get(layout) ?? 0;
    return () => {
      positions.current.set(layout, el.scrollTop);
    };
  }, [layout]);
  const [localOrder, prioritize] = useState<string[]>([]);
  const promoted = order ?? localOrder;
  const [subset, choose] = useState(""),
    [step, seek] = useState("");
  useEffect(() => {
    choose("");
  }, [layout]);

  useEffect(() => {
    retry(false);
    if (state === "empty") {
      add([]);
      reset();
    }
  }, [state]);
  const example = demo && items === sidebarExamples;
  const all = [...(example ? local : []), ...(state === "empty" ? [] : items)];
  const pinned = (i: SidebarItem) =>
    (onPin ? i.pinned : (pins[i.id] ?? i.pinned)) ?? false;
  const matches = all.filter(
    (i) =>
      (!pending || i.status === "waiting") &&
      clean(
        [
          i.title,
          i.project,
          i.projectPath,
          i.bot,
          "#" + i.channel,
          i.note,
        ].join(" "),
      ).includes(clean(query.trim())),
  );
  if (view === "history" && matches.some((i) => Number.isFinite(i.timestamp)))
    matches.sort(
      (a, b) => (b.timestamp ?? -Infinity) - (a.timestamp ?? -Infinity),
    );
  const selected = value ?? active;
  const projectKey = (i: SidebarItem) =>
    JSON.stringify([
      i.projectId ?? null,
      i.projectId ? null : [i.project, i.projectPath],
    ]);
  const botKey = (i: SidebarItem) =>
    JSON.stringify([i.botId ?? null, i.botId ? null : i.bot]);
  function groupTitle(key: string) {
    const item = groups.get(key)?.[0];
    if (!item) return key;
    if (view === "projects") {
      const duplicate = all.some(
        (i) => i.project === item.project && projectKey(i) !== key,
      );
      return [
        item.project,
        item.projectPath || (duplicate ? item.projectId : null),
      ]
        .filter(Boolean)
        .join(" · ");
    }
    if (layout === "team") return item.bot;
    return key;
  }
  const groups = new Map<string, SidebarItem[]>();
  const statuses = Object.keys(labels) as SidebarItem["status"][];
  if (view === "priorities")
    for (const status of statuses) groups.set(labels[status], []);
  for (const i of matches) {
    const name =
      view === "projects"
        ? projectKey(i)
        : view === "priorities"
          ? labels[i.status]
          : view === "bots"
            ? layout === "channels"
              ? i.channel
              : botKey(i)
            : layout === "periods" && pinned(i)
              ? "Fixadas"
              : i.period;
    if (!groups.has(name)) groups.set(name, []);
    groups.get(name)!.push(i);
  }
  const sections = [...groups]
    .filter(([, rows]) => rows.length)
    .sort(([a], [b]) =>
      layout === "periods"
        ? Number(b === "Fixadas") - Number(a === "Fixadas")
        : 0,
    );
  const sorted = (rows: SidebarItem[]) =>
    rows.slice().sort((a, b) => Number(pinned(b)) - Number(pinned(a)));
  const rank = sections
    .flatMap(([, rows]) => sorted(rows))
    .sort((a, b) => {
      const position = (i: SidebarItem) =>
        promoted.includes(i.id) ? promoted.indexOf(i.id) : Infinity;
      return position(a) - position(b);
    });
  const focus = rank.find((i) => i.id === step) ?? rank[0];
  const index = rank.indexOf(focus);
  function select(i: SidebarItem) {
    pick(i.id);
    seek(i.id);
    onSelect?.(i);
  }
  function pinButton(i: SidebarItem) {
    return (
      <button
        type="button"
        className="ck-index-pin"
        data-item={i.id}
        aria-label={trUI.label((pinned(i) ? "Desafixar " : "Fixar ") + i.title)}
        aria-pressed={pinned(i)}
        onClick={() => {
          restore.current = { pin: i.id };
          if (!onPin) pin({ ...pins, [i.id]: !pinned(i) });
          onPin?.(i, !pinned(i));
        }}
      >
        <Pin fill={pinned(i) ? "currentColor" : "none"} />
      </button>
    );
  }
  function row(i: SidebarItem, meta?: string, number?: number) {
    return (
      <div className="ck-index-row" key={i.id} data-active={selected === i.id}>
        <button
          type="button"
          aria-current={selected === i.id ? "page" : undefined}
          onClick={() => select(i)}
          title={trUI.label(i.title + " · " + i.note)}
        >
          {layout === "timeline" ? (
            <span className="ck-ix-hour">{trUI.sample(i.time)}</span>
          ) : layout === "inbox" || layout === "channels" ? (
            <Avatar item={i} size={30} />
          ) : number !== undefined ? (
            <span className="ck-ix-number">
              {trUI.sample(String(number + 1).padStart(2, "0"))}
            </span>
          ) : null}
          <span
            className="ck-index-signal"
            data-status={i.status}
            role="img"
            aria-label={trUI.label(labels[i.status])}
          />
          <span className="ck-ix-copy">
            <b>{trUI.sample(i.title)}</b>
            {meta && <small>{trUI.sample(meta)}</small>}
            {layout === "periods" && (
              <small className="ck-ix-stamp">{trUI.sample(i.time)}</small>
            )}
            {presentation === "detail" && <em>{trUI.sample(i.note)}</em>}
          </span>
          {layout !== "timeline" && <time>{trUI.sample(i.time)}</time>}
        </button>
        {pinButton(i)}
      </div>
    );
  }
  function heading(title: string, n?: number) {
    return (
      <div className="ck-ix-heading">
        {trUI.sample(title)}
        {n !== undefined && <small>{n}</small>}
      </div>
    );
  }
  function content() {
    if (layout === "team") {
      const bot =
        sections.find(([name]) => name === subset) ??
        sections.find(([, rows]) => rows.some((i) => i.id === selected)) ??
        sections[0];
      const [name, rows] = bot;
      return (
        <>
          <div
            className="ck-ix-team"
            role="group"
            aria-label={trUI("Escolher bot")}
          >
            {sections.map(([id, list]) => (
              <button
                key={id}
                type="button"
                aria-pressed={name === id}
                onClick={() => choose(id)}
                title={trUI.label(groupTitle(id))}
              >
                <span className="ck-ix-target">
                  <Avatar item={list[0]} size={36} />
                </span>
                <b>{trUI.sample(groupTitle(id))}</b>
                <small>
                  {trUI.label(
                    list.length === 1
                      ? "1 conversa"
                      : list.length + " conversas",
                  )}
                </small>
              </button>
            ))}
          </div>
          {heading("Conversas de " + groupTitle(name))}
          {sorted(rows).map((i) => row(i, "#" + i.channel))}
        </>
      );
    }
    if (layout === "channels" || layout === "portfolio") {
      const channels = layout === "channels";
      const rows = groups.get(subset);
      if (rows?.length)
        return (
          <>
            <button
              className="ck-ix-back"
              type="button"
              onClick={() => openGroup("")}
            >
              <ChevronLeft />
              {trUI.label(channels ? "Todos os canais" : "Todos os projetos")}
            </button>
            {heading((channels ? "#" : "") + groupTitle(subset), rows.length)}
            {sorted(rows).map((i) =>
              row(i, channels ? i.bot : i.bot + " · " + labels[i.status]),
            )}
          </>
        );
      return (
        <div className="ck-ix-directory">
          {sections.map(([name, list]) => {
            const bots = [...new Map(list.map((i) => [botKey(i), i])).values()],
              done = list.filter((i) => i.status === "done").length;
            return (
              <button
                key={name}
                type="button"
                aria-label={trUI.label(groupTitle(name))}
                data-group={name}
                aria-current={list.some((i) => i.id === selected) || undefined}
                onClick={() => openGroup(name)}
              >
                {channels ? <Hash /> : <Folder />}
                <span>
                  <b>{trUI.sample(groupTitle(name))}</b>
                  <small>
                    {trUI.label(
                      channels
                        ? list.length === 1
                          ? "1 conversa"
                          : list.length + " conversas"
                        : done + " de " + list.length + " concluídas",
                    )}
                  </small>
                  {!channels && (
                    <span className="ck-ix-track">
                      {list.map((i) => (
                        <i key={i.id} data-status={i.status} />
                      ))}
                    </span>
                  )}
                  {presentation === "detail" && (
                    <em>{trUI.sample(list[0].title)}</em>
                  )}
                </span>
                <span className="ck-ix-faces">
                  {bots.slice(0, 3).map((bot) => (
                    <Avatar key={botKey(bot)} item={bot} size={22} />
                  ))}
                </span>
                <ChevronRight />
              </button>
            );
          })}
        </div>
      );
    }
    if (layout === "inbox")
      return matches.map((i) => row(i, i.bot + " · #" + i.channel));
    if (layout === "matrix") {
      const columns = statuses.filter((st) =>
        matches.some((i) => i.status === st),
      );
      const titles = {
        waiting: "Decidir",
        running: "Ativas",
        done: "Feitas",
        idle: "Novas",
      };
      const cells = sections.flatMap(([name, rows]) =>
        columns.map((status) => ({
          name,
          status,
          rows: rows.filter((i) => i.status === status),
          key: JSON.stringify([name, status]),
        })),
      );
      const cell =
        cells.find((c) => c.key === subset && c.rows.length) ??
        cells.find((c) => c.rows.some((i) => i.id === selected)) ??
        cells.find((c) => c.rows.length)!;
      return (
        <>
          <table className="ck-ix-matrix">
            <thead>
              <tr>
                <th>{trUI("Projeto")}</th>
                {columns.map((st) => (
                  <th key={st}>{trUI.sample(titles[st])}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {sections.map(([name]) => (
                <tr key={name}>
                  <th scope="row">{trUI.sample(groupTitle(name))}</th>
                  {cells
                    .filter((c) => c.name === name)
                    .map((c) => (
                      <td key={c.key}>
                        {c.rows.length ? (
                          <button
                            type="button"
                            aria-label={trUI.label(
                              groupTitle(name) + " · " + labels[c.status],
                            )}
                            aria-pressed={cell.key === c.key}
                            onClick={() => choose(c.key)}
                          >
                            {c.rows.length}
                          </button>
                        ) : (
                          "–"
                        )}
                      </td>
                    ))}
                </tr>
              ))}
            </tbody>
          </table>
          {heading(
            groupTitle(cell.name) + " · " + titles[cell.status],
            cell.rows.length,
          )}
          {sorted(cell.rows).map((i) => row(i, i.bot))}
        </>
      );
    }
    if (layout === "favorites") {
      const pins = matches.filter(pinned),
        rest = matches.filter((i) => !pinned(i));
      return (
        <>
          {heading("Fixadas", pins.length)}
          <div className="ck-ix-pins">{pins.map((i) => row(i, i.project))}</div>
          {!pins.length && (
            <p className="ck-ix-tip">
              {trUI("Use o alfinete para guardar uma conversa aqui.")}
            </p>
          )}
          {heading("Outras conversas", rest.length)}
          {rest.map((i) => row(i))}
        </>
      );
    }
    if (layout === "focus")
      return (
        <>
          <div className="ck-ix-focus">
            <div>
              <span>
                {index + 1} / {rank.length}
              </span>
              <button
                type="button"
                aria-label={trUI("Anterior")}
                disabled={!index}
                onClick={() => seek(rank[index - 1].id)}
              >
                <ChevronLeft />
              </button>
              <button
                type="button"
                aria-label={trUI("Próxima")}
                disabled={index === rank.length - 1}
                onClick={() => seek(rank[index + 1].id)}
              >
                <ChevronRight />
              </button>
            </div>
            <small>{trUI.sample(labels[focus.status])}</small>
            <strong>{trUI.sample(focus.title)}</strong>
            <p>{trUI.sample(focus.note)}</p>
            <button type="button" onClick={() => select(focus)}>
              {trUI("Abrir conversa")}
              <ArrowRight />
            </button>
          </div>
          {heading("Na fila", rank.length)}
          {rank.map((i, n) => (
            <div className="ck-ix-step" key={i.id}>
              <button
                type="button"
                aria-pressed={focus === i}
                onClick={() => seek(i.id)}
              >
                <small>{n + 1}</small>
                <span>
                  <b>{trUI.sample(i.title)}</b>
                  {presentation === "detail" && (
                    <em>
                      {trUI.sample(i.project)} · {trUI.sample(labels[i.status])}
                    </em>
                  )}
                </span>
              </button>
              {pinButton(i)}
            </div>
          ))}
        </>
      );
    if (layout === "queue")
      return rank.map((i, n) => (
        <div className="ck-ix-queue" key={i.id} data-status={i.status}>
          {row(i, labels[i.status] + " · " + i.project, n)}
          {n > 0 && (!order || onOrderChange) && (
            <button
              type="button"
              className="ck-ix-promote"
              aria-label={trUI.label("Levar ao topo " + i.title)}
              title={trUI("Levar ao topo da fila")}
              onClick={() => {
                restore.current = { first: true };
                const next = [i.id, ...promoted.filter((id) => id !== i.id)];
                prioritize(next);
                onOrderChange?.(next);
                seek(i.id);
              }}
            >
              <ArrowUpToLine />
            </button>
          )}
        </div>
      ));
    if (layout === "timeline")
      return sections.map(([name, rows]) => (
        <section key={name}>
          {heading(name, rows.length)}
          {rows.map((i) => row(i, i.bot))}
        </section>
      ));
    return sections.map(([name, rows]) => {
      const key = layout + name,
        folded = closed[key];
      const Icon =
        view === "projects"
          ? Folder
          : view === "history"
            ? name === "Fixadas"
              ? Pin
              : History
            : name === labels.idle
              ? MessageCircle
              : name === labels.done
                ? CircleCheck
                : name === labels.running
                  ? Clock3
                  : ArrowUpRight;
      return (
        <section
          key={key}
          data-stage={layout === "stages" ? rows[0]?.status : undefined}
        >
          <button
            type="button"
            className="ck-index-group"
            aria-expanded={!folded}
            onClick={() => toggle({ ...closed, [key]: !folded })}
          >
            <Icon />
            <span>{trUI.sample(groupTitle(name))}</span>
            <small>{rows.length}</small>
            <ChevronDown className="ck-ix-chevron" />
          </button>
          {!folded &&
            (view === "history" ? rows : sorted(rows)).map((i) => row(i))}
        </section>
      );
    });
  }
  const current = all.find((i) => i.id === selected);
  function reset() {
    search("");
    choose("");
    seek("");
    filter(false);
  }
  const busy = state === "loading",
    failed = state === "error" && !(example && recovered);
  return (
    <nav
      className="ck-index"
      aria-label={trUI.label(views[view])}
      data-view={view}
      data-layout={layout}
      data-density={presentation}
    >
      <header>
        <strong>{trUI.sample(views[view])}</strong>
        <button
          type="button"
          title={trUI("Só pendências")}
          aria-label={trUI("Só pendências")}
          aria-pressed={pending}
          onClick={() => filter(!pending)}
        >
          <ListFilter />
        </button>
        {(onCreate || example) && (
          <button
            type="button"
            aria-label={trUI("Nova conversa")}
            title={trUI("Nova conversa")}
            disabled={busy || failed}
            onClick={() => {
              if (onCreate) {
                reset();
                toggle({});
                return onCreate();
              }
              const item: SidebarItem = {
                ...sidebarExamples[0],
                status: "idle",
                id: "new" + local.length,
                title: "Nova conversa " + (local.length + 1),
                note: "Aguardando sua primeira mensagem.",
                pinned: false,
              };
              add([item, ...local]);
              reset();
              toggle({});
              pick(item.id);
              onSelect?.(item);
            }}
          >
            <SquarePen />
          </button>
        )}
      </header>
      <label>
        <Search />
        <input
          ref={searchBox}
          aria-label={trUI("Buscar na barra lateral")}
          onKeyDown={(e) => {
            if (e.nativeEvent.isComposing) return;
            if (e.key === "Escape" && query) {
              e.preventDefault();
              e.stopPropagation();
              clearSearch();
            }
            if (e.key === "ArrowDown") {
              const row = viewport.current?.querySelector<HTMLButtonElement>(
                ".ck-index-row > button, .ck-ix-directory button, .ck-ix-step button",
              );
              if (row) {
                e.preventDefault();
                row.focus();
              }
            }
          }}
          value={query}
          onChange={(e) => {
            search(e.target.value);
            toggle({});
          }}
          placeholder={trUI("Buscar conversas…")}
        />
        {query && (
          <button
            type="button"
            aria-label={trUI("Limpar busca")}
            onClick={clearSearch}
          >
            <X />
          </button>
        )}
      </label>
      <div
        className="ck-index-scroll"
        key={layout}
        ref={viewport}
        aria-busy={busy}
        onKeyDown={(e) => {
          if (
            e.altKey ||
            e.ctrlKey ||
            e.metaKey ||
            e.shiftKey ||
            e.nativeEvent.isComposing
          )
            return;
          if (
            e.key === "Escape" &&
            subset &&
            (layout === "channels" || layout === "portfolio")
          ) {
            e.preventDefault();
            e.stopPropagation();
            openGroup("");
            return;
          }
          if (e.key !== "ArrowDown" && e.key !== "ArrowUp") return;
          const rows = Array.from(
            e.currentTarget.querySelectorAll<HTMLButtonElement>(
              ".ck-index-row > button:first-child, .ck-ix-directory button, .ck-ix-step button:first-child",
            ),
          );
          const i = rows.indexOf(e.target as HTMLButtonElement);
          if (i < 0) return;
          e.preventDefault();
          if (e.key === "ArrowUp" && i === 0) searchBox.current?.focus();
          else rows[i + (e.key === "ArrowDown" ? 1 : -1)]?.focus();
        }}
      >
        {busy ? (
          <div role="status">
            {trUI("Carregando conversas…")}
            {[1, 2, 3, 4].map((i) => (
              <i key={i} />
            ))}
          </div>
        ) : failed ? (
          <div role="alert">
            <CircleAlert />
            {trUI("Não foi possível atualizar.")}
            <button
              type="button"
              disabled={!onRetry && !example}
              onClick={() => (onRetry ? onRetry() : retry(true))}
            >
              <RotateCw />
              {trUI("Tentar novamente")}
            </button>
          </div>
        ) : !matches.length ? (
          <div role="status">
            <Inbox />
            {trUI.label(
              all.length ? "Nenhuma correspondência" : "Nenhuma conversa ainda",
            )}
            {all.length > 0 && (
              <button
                type="button"
                onClick={() => {
                  reset();
                  searchBox.current?.focus();
                }}
              >
                {trUI("Limpar filtros")}
              </button>
            )}
          </div>
        ) : (
          content()
        )}
      </div>
      {!onSelect && current && !busy && !failed && (
        <footer aria-live="polite">
          <MessageCircle />
          <span>
            <b>{trUI.sample(current.title)}</b>
            {trUI.sample(current.note)}
          </span>
        </footer>
      )}
    </nav>
  );
}
export function HistorySidebar(p: SidebarProps = {}) {
  return <NavigationSidebar key={p.demo && !p.items ? "demo" : "host"} {...p} view="history" />;
}
export function ProjectSidebar(p: SidebarProps = {}) {
  return <NavigationSidebar key={p.demo && !p.items ? "demo" : "host"} {...p} view="projects" />;
}
export function PrioritySidebar(p: SidebarProps = {}) {
  return <NavigationSidebar key={p.demo && !p.items ? "demo" : "host"} {...p} view="priorities" />;
}
export function BotSidebar(p: SidebarProps = {}) {
  return <NavigationSidebar key={p.demo && !p.items ? "demo" : "host"} {...p} view="bots" />;
}
