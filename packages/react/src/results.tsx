"use client";
import { useKitCopy } from "./locale";

import {
  ContextInspector as PageContextInspector,
  type ContextInspectorProps,
} from "./context-ui";

import {
  Fragment,
  useEffect,
  useId,
  useRef,
  useState,
  type ReactNode,
  type CSSProperties,
} from "react";
import {
  ArrowUpRight,
  WrapText,
  ListOrdered,
  MessageSquareText,
  Boxes,
  ListFilter,
  PanelTopClose,
  PanelTopOpen,
  Users,
  ArrowDownAZ,
  RefreshCw,
  CircleCheck,
  CircleX,
  ShieldAlert,
  CheckCheck,
  FileClock,
  Inbox,
  TextQuote,
  ArrowUpDown,
  Send,
  ReceiptText,
  NotebookText,
  FileLock2,
  Bookmark,
  BookMarked,
  Wallet,
  PieChart,
  Pencil,
  Paperclip,
  BadgeCheck,
  BookOpen,
  Check,
  ChevronDown,
  ChevronRight,
  CircleAlert,
  Clipboard,
  Clock3,
  Code2,
  Download,
  Eye,
  FileCode2,
  FileText,
  FolderOpen,
  History,
  KeyRound,
  Layers,
  LockKeyhole,
  Search,
  ShieldCheck,
  X,
} from "lucide-react";
import "./results.css";

/** Only provide records that the server has authorized for this user. Times are Unix milliseconds. */
export type ResultArtifact = {
  id: string;
  name: string;
  sessionId: string;
  workspaceId: string;
  version: string;
  runId?: string;
  mediaType?: string;
  content?: string;
  expiresAt?: number;
  canCopy?: boolean;
  canDownload?: boolean;
  summary?: string;
  sessionTitle?: string;
  author?: string;
  updatedAt?: number;
  /** Optional parent folders. Used to disambiguate duplicate names. */
  folders?: readonly string[];
  /** A static raster image supplied by the authorized host, never extracted from HTML. */
  capture?: { dataUrl: string; width: number; version: string; alt: string };
};
const report =
  "# Pesquisa organizacional\n\nO relatório passa **2 dias à espera de aprovação**. Em Operações, a espera chega a três dias. Em Produto, leva apenas um.\n\n## Próximos passos\n- Testar uma alçada local em Operações.\n- Comparar o tempo de espera na próxima rodada.";
const markup =
  "<header><small>Operações · Maio</small><h1>Tempo de espera</h1></header><main><h2>2 dias · 3 equipes</h2><p>Intervalo entre revisão e aprovação</p><table><tr><th>Equipe</th><th>Dias úteis</th></tr><tr><td>Produto</td><td>1</td></tr><tr><td>Design</td><td>2</td></tr><tr><td>Operações</td><td>3</td></tr></table></main><footer>Fonte · Entrevistas com as equipes</footer>";
const sampleFiles: ResultArtifact[] = [
  {
    id: "brief",
    workspaceId: "estudio",
    canCopy: true,
    canDownload: true,
    sessionId: "Pesquisa",
    runId: "R2",
    version: "2",
    name: "pesquisa.md",
    author: "Analista",
    summary: "Por que a aprovação demora três vezes mais em Operações?",
    mediaType: "text/markdown",
    content: report,
  },
  {
    id: "notes",
    workspaceId: "estudio",
    canCopy: true,
    canDownload: true,
    sessionId: "Pesquisa",
    runId: "R2",
    version: "1",
    name: "entrevistas.txt",
    author: "Pesquisadora",
    summary: "Tempos relatados em Produto, Design e Operações.",
    mediaType: "text/plain",
    content: "Produto · 1 dia\nOperações · 3 dias\nDesign · 2 dias",
  },
  {
    id: "old",
    author: "Pesquisadora",
    summary: "Plano de coleta da primeira rodada.",
    workspaceId: "estudio",
    canCopy: true,
    canDownload: true,
    sessionId: "Revisão",
    runId: "R1",
    version: "1",
    name: "pesquisa.md",
    mediaType: "text/markdown",
    content: "# Primeira rodada\n\nColetar o tempo de espera nas três equipes.",
  },
  {
    id: "summary",
    workspaceId: "estudio",
    canCopy: true,
    canDownload: true,
    sessionId: "Pesquisa",
    runId: "R2",
    version: "1",
    name: "indicador.html",
    author: "Analista",
    summary: "Tempo médio de resposta entre as etapas.",
    mediaType: "text/html",
    content: markup,
  },
];
const example = sampleFiles[0]!;
const normalize = (s: string) =>
  s
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase();
const fileKey = (a: ResultArtifact) =>
  JSON.stringify([a.workspaceId, a.sessionId, a.id, a.version]);
function useValue<T>(
  value: T | undefined,
  initial: T,
  change?: (v: T) => void,
): [T, (v: T) => void] {
  const [local, set] = useState(initial);
  return [
    value === undefined ? local : value,
    (next) => {
      if (value === undefined) set(next);
      change?.(next);
    },
  ];
}
/** Shared layout and loading contract. Only pass actions already authorized by the host. */
export type ResultPresentation = {
  /** Explicitly opt into catalog examples when no host data was supplied. */
  demo?: boolean;
  variant?: "card" | "compact" | "plain";
  className?: string;
  style?: CSSProperties;
  actions?: ReactNode;
  loading?: boolean;
  loadError?: string;
  onRetry?: () => void;
};
function Tile({
  children,
  label,
  view = {},
  kind,
}: {
  children: ReactNode;
  label: string;
  view?: ResultPresentation;
  kind?: string;
}) {
  const trUI = useKitCopy();
  const { className, variant, style, actions, loading, loadError, onRetry } =
    view;
  return (
    <section
      className={["ck-results", className].filter(Boolean).join(" ")}
      data-variant={variant ?? "card"}
      data-result={kind}
      aria-label={trUI.label(label)}
      aria-busy={loading || undefined}
      style={style}
    >
      {loading ? (
        <div role="status" className="ck-r-loading">
          <span>{trUI("Carregando…")}</span>
          <i />
          <i />
          <i />
        </div>
      ) : loadError ? (
        <div role="alert" className="ck-r-state">
          <CircleAlert />
          <span>{trUI.sample(loadError)}</span>
          {onRetry && (
            <button type="button" onClick={onRetry}>
              <RefreshCw />
              {trUI("Tentar novamente")}
            </button>
          )}
        </div>
      ) : (
        <>
          {children}
          {actions && (
            <div className="ck-r-actions" data-slot="actions">
              {actions}
            </div>
          )}
        </>
      )}
    </section>
  );
}
function Empty({ children }: { children: ReactNode }) {
  return (
    <p className="ck-r-note" role="status">
      {children}
    </p>
  );
}
function Row({ children }: { children: ReactNode }) {
  return <div className="ck-r-row">{children}</div>;
}
function refURL(text: string) {
  try {
    const url = new URL(text);
    return url.protocol === "https:" && !url.username && !url.password
      ? url
      : null;
  } catch {
    return null;
  }
}
type TextProps = { content?: string };
const codeExample =
  "const scope = { workspaceId, sessionId }\nconst snapshot = await adapter.getSnapshot(scope)\nreturn snapshot.artifacts";
export function CodePreview({
  demo = false,
  content = demo ? codeExample : "",
  language = demo ? "TypeScript" : "",
  showLines,
  wrapLines,
  onWrapLinesChange,
  onShowLinesChange,
  onAskLines,
  ...view
}: ResultPresentation &
  TextProps & {
    language?: string;
    showLines?: boolean;
    wrapLines?: boolean;
    onWrapLinesChange?: (v: boolean) => void;
    onShowLinesChange?: (value: boolean) => void;
    /** One-based, inclusive line numbers. */
    onAskLines?: (selection: {
      start: number;
      end: number;
      text: string;
    }) => void;
  } = {}) {
  const trUI = useKitCopy();
  const [range, select] = useState<{
    content: string;
    anchor: number;
    last: number;
  }>();
  const selected = range && range.content === content ? range : undefined;
  const start = selected ? Math.min(selected.anchor, selected.last) : 0;
  const end = selected ? Math.max(selected.anchor, selected.last) : 0;
  const rows = content.split("\n");
  const [lines, toggle] = useValue(showLines, true, onShowLinesChange);
  const [wrap, setWrap] = useValue(wrapLines, true, onWrapLinesChange);
  if (!content)
    return (
      <Tile view={view} kind="CodePreview" label={trUI("Código")}>
        <Empty>{trUI("Conteúdo indisponível")}</Empty>
      </Tile>
    );
  return (
    <Tile view={view} kind="CodePreview" label={trUI("Código")}>
      <Row>
        <Code2 />
        <strong>{language ? trUI.sample(language) : trUI("Código")}</strong>
        <button
          type="button"
          aria-pressed={wrap}
          onClick={() => setWrap(!wrap)}
        >
          <WrapText /> {trUI("Quebrar linhas")}
        </button>
        <button
          type="button"
          aria-pressed={lines}
          onClick={() => toggle(!lines)}
        >
          <ListOrdered /> {trUI("Linhas")}
        </button>
      </Row>
      <pre className="ck-r-code" data-wrap={wrap} tabIndex={0}>
        <code>
          {rows.map((line, i) => (
            <span
              key={i}
              className="ck-r-code-line"
              data-picked={!!onAskLines && i + 1 >= start && i + 1 <= end}
            >
              {lines &&
                (onAskLines ? (
                  <button
                    className="ck-r-pick-line"
                    type="button"
                    aria-label={trUI.label("Selecionar linha " + (i + 1))}
                    aria-pressed={i + 1 >= start && i + 1 <= end}
                    title={trUI("Use Shift para estender a seleção")}
                    onClick={(e) =>
                      select({
                        content,
                        anchor:
                          e.shiftKey && selected ? selected.anchor : i + 1,
                        last: i + 1,
                      })
                    }
                    onKeyDown={(e) => {
                      if (e.shiftKey && (e.key === "Enter" || e.key === " ")) {
                        e.preventDefault();
                        select({
                          content,
                          anchor: selected?.anchor ?? i + 1,
                          last: i + 1,
                        });
                      }
                    }}
                  >
                    {i + 1}
                  </button>
                ) : (
                  <i aria-hidden>{i + 1}</i>
                ))}
              <span>
                {/^(?:ts|tsx|js|jsx|typescript|javascript)$/i.test(language)
                  ? line
                      .split(
                        /(\b(?:const|let|return|await|export|import|async|function|true|false|null|if|else|from)\b)/g,
                      )
                      .map((token, index) =>
                        index % 2 ? (
                          <b key={index}>{trUI.sample(token)}</b>
                        ) : wrap && /[.(]/.test(token) ? (
                          token.split(/(?=[.])|(?<=\()/).map((part, n) => (
                            <Fragment key={index + "-" + n}>
                              {n > 0 && <wbr />}
                              {trUI.sample(part)}
                            </Fragment>
                          ))
                        ) : (
                          token
                        ),
                      )
                  : line}
                {trUI.label("\n")}
              </span>
            </span>
          ))}
        </code>
      </pre>
      {onAskLines && selected && (
        <Row>
          <button
            type="button"
            onClick={() =>
              onAskLines({
                start,
                end,
                text: rows.slice(start - 1, end).join("\n"),
              })
            }
          >
            <MessageSquareText /> {trUI("Perguntar sobre")}{" "}
            {trUI.label(
              start === end
                ? "a linha " + start
                : "as linhas " + start + "–" + end,
            )}
          </button>
          <button
            type="button"
            className="ck-r-quiet"
            onClick={() => select(undefined)}
          >
            {trUI("Limpar seleção")}
          </button>
        </Row>
      )}
    </Tile>
  );
}
function inline(text: string) {
  return text
    .split(/(\[[^\]\n]{1,150}\]\([^\s()]{1,2048}\)|\*\*[^*\n]+\*\*)/g)
    .map((part, i) => {
      if (i % 2 === 0) return part;
      if (part.startsWith("**"))
        return <strong key={i}>{part.slice(2, -2)}</strong>;
      const [label = "", dest = ""] = part.slice(1, -1).split("](");
      const url = refURL(dest);
      return url ? (
        <a
          key={i}
          href={url.href}
          target="_blank"
          rel="noopener noreferrer"
          title={url.hostname}
        >
          {label} ↗
        </a>
      ) : (
        <span key={i}>{label} (link indisponível)</span>
      );
    });
}
/** Limited, text-only parser. Elements are constructed explicitly, never injected. */
function blocksOf(text: string, prefix: string) {
  const headings: { id: string; label: string; depth: number }[] = [];
  const seen = new Map<string, number>();
  const lines = text.replace(/\r\n?/g, "\n").split("\n");
  const output: ReactNode[] = [];
  for (let i = 0; i < lines.length;) {
    const line = lines[i]!,
      start = i;
    if (!line.trim()) {
      i++;
      continue;
    }
    if (line.startsWith("~~~") || line.startsWith("\x60\x60\x60")) {
      const fence = line.slice(0, 3);
      i++;
      while (i < lines.length && !lines[i]!.startsWith(fence)) i++;
      output.push(
        <pre key={start} className="ck-r-code" tabIndex={0}>
          <code>{lines.slice(start + 1, i).join("\n")}</code>
        </pre>,
      );
      i++;
      continue;
    }
    if (/^#{1,6} /.test(line)) {
      const depth = line.indexOf(" ");
      const Title = (["h3", "h4", "h5", "h6", "h6", "h6"] as const)[depth - 1]!;
      const label = line.slice(depth + 1);
      const slug = normalize(label)
        .replace(/[^a-z0-9]+/g, "-")
        .slice(0, 64);
      const count = (seen.get(slug) ?? 0) + 1;
      seen.set(slug, count);
      const id = prefix + "-" + slug + "-" + count;
      headings.push({ id, label, depth });
      output.push(
        <Title key={start} id={id} tabIndex={-1} aria-level={depth + 2}>
          {inline(label)}
        </Title>,
      );
      i++;
      continue;
    }
    if (/^> /.test(line)) {
      output.push(<blockquote key={start}>{inline(line.slice(2))}</blockquote>);
      i++;
      continue;
    }
    const ordered = /^\d+\. /;
    const list = ordered.test(line) ? ordered : /^[-*] /;
    if (list.test(line)) {
      const List = ordered.test(line) ? "ol" : "ul";
      while (i < lines.length && list.test(lines[i]!)) i++;
      output.push(
        <List key={start}>
          {lines.slice(start, i).map((v, index) => (
            <li key={index}>{inline(v.replace(list, ""))}</li>
          ))}
        </List>,
      );
      continue;
    }
    i++;
    while (
      i < lines.length &&
      lines[i]!.trim() &&
      !/^(?:#{1,6} |[-*>] |\d+\. |~~~|\x60{3})/.test(lines[i]!)
    )
      i++;
    output.push(<p key={start}>{inline(lines.slice(start, i).join("\n"))}</p>);
  }
  return { headings, output };
}
function MarkdownBody({
  content,
  source,
}: {
  content: string;
  source: boolean;
}) {
  const trUI = useKitCopy();
  const prefix = useId();
  const { headings, output } = blocksOf(
    content
      .split("\n")
      .map((line) =>
        line.replace(
          /^([#* >-]*)(.+)$/,
          (_, lead, rest) => lead + trUI.sample(rest),
        ),
      )
      .join("\n"),
    prefix,
  );
  const [target, setTarget] = useState("");
  const wasSource = useRef(source);
  function jump(id: string) {
    const el = document.getElementById(id);
    el?.focus({ preventScroll: true });
    el?.scrollIntoView({ block: "nearest" });
  }
  useEffect(() => {
    if (!source && wasSource.current && target) jump(target);
    wasSource.current = source;
  }, [target, source]);
  if (source)
    return (
      <pre className="ck-r-code" data-wrap="true" tabIndex={0}>
        {content}
      </pre>
    );
  return (
    <>
      {headings.length > 1 && (
        <details className="ck-r-sections">
          <summary>
            <ListOrdered /> {trUI("Seções")} <small>{headings.length}</small>
          </summary>
          {headings.map(({ id, label, depth }) => (
            <button
              type="button"
              key={id}
              style={{ paddingInlineStart: 8 + (depth - 1) * 10 }}
              aria-current={target === id ? "location" : undefined}
              onClick={(event) => {
                const panel = event.currentTarget.closest("details");
                if (panel) panel.open = false;
                setTarget(id);
                jump(id);
              }}
            >
              {trUI.sample(label)}
            </button>
          ))}
        </details>
      )}
      <div className="ck-r-md">{output}</div>
    </>
  );
}
export function MarkdownViewer({
  content: suppliedContent,
  raw,
  onRawChange,
  ...view
}: ResultPresentation &
  TextProps & { raw?: boolean; onRawChange?: (raw: boolean) => void } = {}) {
  const trUI = useKitCopy();
  const [source, setSource] = useValue(raw, false, onRawChange);
  const content = suppliedContent ?? (view.demo ? trUI.sample(report) : "");
  if (!content)
    return (
      <Tile
        view={view}
        kind="MarkdownViewer"
        label={trUI("Documento Markdown")}
      >
        <Empty>{trUI("Conteúdo indisponível")}</Empty>
      </Tile>
    );
  return (
    <Tile view={view} kind="MarkdownViewer" label={trUI("Documento Markdown")}>
      <Row>
        <BookOpen />
        <strong>{trUI("Markdown")}</strong>
        <button
          type="button"
          aria-pressed={source}
          onClick={() => setSource(!source)}
        >
          {source ? <Eye /> : <Code2 />}
          {trUI.label(source ? "Leitura" : "Fonte")}
        </button>
      </Row>
      <MarkdownBody content={content} source={source} />
    </Tile>
  );
}
// Reconstruct only static formatting tags. Navigation, attributes, styles and media never cross the boundary.
function safeHTML(text: string) {
  const body = text
    .replace(
      /<!--[\s\S]*?-->|<(script|style|head|title)\b[^>]*>[\s\S]*?<\/\1\s*>/gi,
      "",
    )
    .replace(/<!doctype[^>]*>|<\/?(?:body|html)\b[^>]*>/gi, "")
    .replace(
      /<\/?(?:a|img|link|meta|input|form|button|nav|address|time|picture|source)\b[^>]*>/gi,
      "",
    )
    .split(
      /(<\/?(?:main|header|footer|section|article|aside|div|span|small|figure|figcaption|h[1-6]|p|b|i|strong|em|br|ol|ul|li|pre|code|table|thead|tbody|td|th|tr|hr|blockquote)\b[^>]*>)/gi,
    )
    .map((part, i) =>
      i % 2
        ? part.replace(/^<(\/?)([a-z0-9]+)\b[^>]*>$/i, "<$1$2>")
        : part
            .replace(/&(?!(?:#[0-9]+|#x[0-9a-f]+|[a-z][a-z0-9]+);)/gi, "&amp;")
            .replaceAll("<", "&lt;")
            .replaceAll(">", "&gt;"),
    )
    .join("");
  return (
    "<!doctype html><meta charset=\"utf-8\"><meta http-equiv=\"Content-Security-Policy\" content=\"default-src 'none'; base-uri 'none'; form-action 'none'; style-src 'unsafe-inline'\"><style>body{background:#fffefa;font:16px/1.7 system-ui;color:#27352d;max-width:70ch;margin:0 auto;padding:28px 24px;overflow-wrap:anywhere}pre{white-space:pre-wrap}h1,h2,h3{line-height:1.2;letter-spacing:-.025em;margin:1.2em 0 .5em}header{padding:22px;background:#173e37;color:#fff8df;border-radius:4px}header small{letter-spacing:.1em;text-transform:uppercase}header h1{margin:.45em 0 0}h1{font:500 clamp(30px,6vw,50px)/1.06 Georgia,serif}footer{border-top:1px solid #babeb5;margin-top:22px;padding-top:12px;font-size:13px;color:#51675f}blockquote{margin:20px 0;font:italic 1.28em/1.4 Georgia,serif}h2{font-size:1.5em}p{margin:0 0 1em}strong{font-weight:700}table{border-collapse:collapse;width:100%;overflow-wrap:normal}th,td{border-bottom:1px solid #d1d9cb;padding:6px;text-align:left;white-space:nowrap}table{display:block;overflow-x:auto}tbody,thead{display:table;width:100%}@media(max-width:360px){body{padding:14px 10px}header{padding:14px}header small{letter-spacing:.04em;font-size:11px}th,td{padding:7px 4px;font-size:13px}}</style>" +
    body
  );
}
export function HTMLPreview({
  content: suppliedContent,
  capture,
  raw,
  onRawChange,
  ...view
}: ResultPresentation &
  TextProps & {
    raw?: boolean;
    onRawChange?: (value: boolean) => void;
    capture?: ResultArtifact["capture"];
  } = {}) {
  const trUI = useKitCopy();
  const content = suppliedContent ?? (view.demo ? trUI.sample(markup) : "");
  const [picture, setPicture] = useState(false);
  const image =
    capture &&
    Number.isFinite(capture.width) &&
    capture.width > 0 &&
    /^data:image\/(?:png|jpeg|webp);base64,[A-Za-z0-9+/]+=*$/i.test(
      capture.dataUrl,
    )
      ? capture
      : undefined;
  const [source, setSource] = useValue(raw, false, onRawChange);
  if (!content && !image)
    return (
      <Tile view={view} kind="HTMLPreview" label={trUI("Prévia de HTML")}>
        <Empty>{trUI("Conteúdo indisponível")}</Empty>
      </Tile>
    );
  return (
    <Tile view={view} kind="HTMLPreview" label={trUI("Prévia de HTML")}>
      <Row>
        <ShieldCheck />
        <strong>{trUI("HTML isolado")}</strong>
        {image && (
          <button
            type="button"
            aria-pressed={!source && picture}
            onClick={() => {
              setPicture(source || !picture);
              setSource(false);
            }}
          >
            {trUI.label(!source && picture ? "Leitura estática" : "Captura")}
          </button>
        )}
        <button
          type="button"
          onClick={() => {
            setPicture(false);
            setSource(!source);
          }}
        >
          {source ? <Eye /> : <Code2 />}{" "}
          {trUI.label(source ? "Prévia" : "Fonte")}
        </button>
      </Row>
      {!source && !(image && picture) && (
        <small>
          {trUI(
            "Leitura estática · Estilos do leitor, sem scripts, imagens ou navegação.",
          )}
        </small>
      )}
      {source ? (
        <pre className="ck-r-code" data-wrap="true" tabIndex={0}>
          {content}
        </pre>
      ) : image && picture ? (
        <figure className="ck-r-capture">
          <figcaption>
            {trUI("Captura do app · v")}
            {trUI.sample(image.version)} · {image.width} {trUI("px")}
          </figcaption>
          <img alt={trUI.label(image.alt)} src={image.dataUrl} />
        </figure>
      ) : (
        <iframe
          sandbox=""
          referrerPolicy="no-referrer"
          title={trUI("HTML estático, sem scripts ou navegação")}
          srcDoc={safeHTML(content)}
        />
      )}
    </Tile>
  );
}
export type ResultRenderer = {
  validate: (input: unknown) => boolean;
  render: (input: unknown) => ReactNode;
};
const demoRegistry = (
  trUI: ReturnType<typeof useKitCopy>,
): Record<string, ResultRenderer> => ({
  metric: {
    validate: (x) => typeof x === "number" && Number.isFinite(x),
    render: (x) => (
      <figure className="ck-r-metric">
        <figcaption>
          <strong>{trUI("Espera por aprovação")}</strong>
          <small>
            {String(x)} {trUI("equipes ouvidas · dias úteis")}
          </small>
        </figcaption>
        {["Produto", "Design", "Operações"].map((team, i) => (
          <div key={team}>
            <span>{trUI(team)}</span>
            <i style={{ width: ((i + 1) * 100) / 3 + "%" }} />
            <b>{i + 1}</b>
          </div>
        ))}
      </figure>
    ),
  },
});
export function GenerativeUIRenderer({
  registry,
  component,
  input,
  ...view
}: ResultPresentation & {
  registry?: Readonly<Record<string, ResultRenderer>>;
  component?: string;
  input?: unknown;
} = {}) {
  const trUI = useKitCopy();
  const [demo, setDemo] = useState("metric");
  const sample =
    view.demo === true &&
    registry === undefined &&
    component === undefined &&
    input === undefined;
  const key = sample ? demo : (component ?? "");
  const allowed = sample ? demoRegistry(trUI) : (registry ?? {});
  const value = sample ? 3 : input;
  let heading = "Fora do catálogo";
  let body: ReactNode = (
    <Empty>{trUI("Componente indisponível neste aplicativo.")}</Empty>
  );
  if (
    !view.loading &&
    !view.loadError &&
    Object.prototype.hasOwnProperty.call(allowed, key)
  ) {
    try {
      const item = allowed[key]!;
      const valid = item.validate(value) === true;
      body = valid ? (
        item.render(value)
      ) : (
        <Empty>{trUI("Dados incompatíveis com o componente.")}</Empty>
      );
      heading = valid ? "Renderização autorizada" : "Dados incompatíveis";
    } catch {
      heading = "Falha ao renderizar";
      body = (
        <Empty>
          {trUI("O aplicativo não conseguiu exibir este conteúdo.")}
        </Empty>
      );
    }
  }
  return (
    <Tile
      view={view}
      kind="GenerativeUIRenderer"
      label={trUI("Interface gerada")}
    >
      <Row>
        <Layers />
        <strong>{trUI.sample(heading)}</strong>
        {sample && (
          <button
            type="button"
            onClick={() => setDemo(key === "metric" ? "other" : "metric")}
          >
            {trUI.label(key === "metric" ? "Testar bloqueio" : "Voltar")}
          </button>
        )}
      </Row>
      {body}
    </Tile>
  );
}
export type ResultDiffLine = { kind: "add" | "remove" | "same"; text: string };
const sampleDiff: ResultDiffLine[] = [
  { kind: "same", text: "## Entrevistas" },
  { kind: "remove", text: "Duas equipes ouvidas." },
  { kind: "add", text: "Três equipes ouvidas." },
  { kind: "add", text: "Espera média de dois dias." },
];
export function DiffViewer({
  demo = false,
  lines = demo ? sampleDiff : [],
  from = demo ? "v1" : "",
  to = demo ? "v2" : "",
  onlyChanges,
  onOnlyChangesChange,
  ...view
}: ResultPresentation & {
  lines?: readonly ResultDiffLine[];
  from?: string;
  to?: string;
  onlyChanges?: boolean;
  onOnlyChangesChange?: (v: boolean) => void;
} = {}) {
  const trUI = useKitCopy();
  const [changes, setChanges] = useValue(
    onlyChanges,
    false,
    onOnlyChangesChange,
  );
  const added = lines.filter((l) => l.kind === "add").length;
  const removed = lines.filter((l) => l.kind === "remove").length;
  let oldNo = 0,
    newNo = 0;
  const [expanded, setExpanded] = useState<number[]>([]);
  if (!lines.length && !from && !to)
    return <Tile view={view} kind="DiffViewer" label={trUI("Comparação de versões")}><Empty>{trUI("Não há versões para comparar.")}</Empty></Tile>;
  const numbered = lines.map((l) => ({
    ...l,
    oldNo: l.kind === "add" ? undefined : ++oldNo,
    newNo: l.kind === "remove" ? undefined : ++newNo,
  }));
  const shown: ReactNode[] = [];
  for (let i = 0; i < numbered.length; i++) {
    const l = numbered[i]!;
    if (changes && l.kind === "same") {
      let last = i;
      while (numbered[last + 1]?.kind === "same") last++;
      const size = last - i + 1;
      const first = i;
      const open = expanded.includes(first);
      shown.push(
        <button
          type="button"
          key={"gap" + first}
          className="ck-r-gap"
          aria-expanded={open}
          onClick={() =>
            setExpanded((old) =>
              open ? old.filter((n) => n !== first) : [...old, first],
            )
          }
        >
          {trUI.label(open ? "Ocultar" : "Mostrar")} {size}{" "}
          {trUI.label(size === 1 ? "linha" : "linhas")} {trUI("de contexto")}
        </button>,
      );
      if (!open) {
        i = last;
        continue;
      }
      for (; i <= last; i++) shown.push(renderLine(numbered[i]!, i));
      i--;
    } else shown.push(renderLine(l, i));
  }
  function renderLine(l: (typeof numbered)[number], i: number) {
    return (
      <div data-kind={l.kind} key={i}>
        <i
          className="ck-r-line-id"
          title={trUI.label(from)}
          aria-label={trUI.label(l.oldNo ? from + " · " + l.oldNo : undefined)}
        >
          {l.oldNo}
        </i>
        <i
          className="ck-r-line-id"
          title={trUI.label(to)}
          aria-label={trUI.label(l.newNo ? to + " · " + l.newNo : undefined)}
        >
          {l.newNo}
        </i>
        <span
          aria-label={trUI.label(
            { add: "Adição", remove: "Remoção", same: "Sem alteração" }[l.kind],
          )}
        >
          {trUI.sample({ add: "+", remove: "−", same: "·" }[l.kind])}
        </span>
        <code>{trUI.sample(l.text)}</code>
      </div>
    );
  }
  return (
    <Tile view={view} kind="DiffViewer" label={trUI("Comparação de versões")}>
      <Row>
        <History />
        <strong>
          {from && to ? (
            <>
              {trUI.sample(from)} → {trUI.sample(to)}
            </>
          ) : (
            trUI("Comparação de versões")
          )}
        </strong>
        <button
          type="button"
          aria-pressed={changes}
          onClick={() => setChanges(!changes)}
        >
          <ListFilter /> {trUI("Só mudanças")}
        </button>
      </Row>
      <div className="ck-r-counts">
        <span>
          + {added} {trUI.label(added === 1 ? "adição" : "adições")}
        </span>
        <span>
          − {removed} {trUI.label(removed === 1 ? "remoção" : "remoções")}
        </span>
      </div>
      {!shown.length || (changes && !added && !removed) ? (
        <Empty>{trUI("Sem alterações.")}</Empty>
      ) : (
        <div className="ck-r-diff">{shown}</div>
      )}
    </Tile>
  );
}
export type ResultSource = {
  id: string;
  title: string;
  url?: string;
  authorized: boolean;
  excerpt?: string;
  citationId?: string;
  claim?: string;
};
const demoSources: ResultSource[] = [
  {
    id: "1",
    title: "Roteiro de entrevistas",
    authorized: true,
    excerpt: "Quando foi a última vez que uma aprovação interrompeu o fluxo?",
  },
  {
    id: "2",
    title: "Notas do encontro",
    claim: "A aprovação ficou para o encontro seguinte.",
    authorized: true,
    excerpt: "A decisão ficou para a reunião de quinta-feira.",
  },
  { id: "3", title: "Dados restritos", authorized: false },
];
export function SourcesPanel({
  demo = false,
  sources = demo ? demoSources : [],
  onReturnToClaim,
  onOpen,
  ...view
}: ResultPresentation & {
  sources?: readonly ResultSource[];
  onOpen?: (s: ResultSource) => void;
  onReturnToClaim?: (source: ResultSource) => void;
} = {}) {
  const trUI = useKitCopy();
  return (
    <Tile view={view} kind="SourcesPanel" label={trUI("Fontes")}>
      <Row>
        <BookOpen />
        <strong>{trUI("Fontes da pesquisa")}</strong>
        <span className="ck-r-count">
          {sources.filter((s) => s.authorized).length} {trUI("disponíveis")}
        </span>
      </Row>
      {sources.length === 0 && <Empty>{trUI("Sem referências.")}</Empty>}
      {sources.map((s) => {
        const url = s.url ? refURL(s.url) : null;
        if (!s.authorized)
          return (
            <Row key={s.id}>
              <LockKeyhole />
              {trUI("Fonte restrita")}
            </Row>
          );
        return (
          <details key={s.id} className="ck-r-reference">
            <summary>
              <span className="ck-r-source">
                <TextQuote /> <small>{trUI.sample(s.citationId || s.id)}</small>
                {trUI.sample(s.title)}
              </span>
            </summary>
            {s.claim && <p>{trUI.sample(s.claim)}</p>}
            {s.excerpt && <blockquote>{trUI.sample(s.excerpt)}</blockquote>}
            {onReturnToClaim && (
              <button type="button" onClick={() => onReturnToClaim(s)}>
                {trUI("Voltar à citação")}
              </button>
            )}
            {url ? (
              <a href={url.href} target="_blank" rel="noopener noreferrer">
                {trUI.sample(url.hostname)} <ArrowUpRight />
              </a>
            ) : s.url ? (
              <Empty>{trUI("Endereço indisponível.")}</Empty>
            ) : onOpen ? (
              <button type="button" onClick={() => onOpen(s)}>
                {trUI("Abrir")}
              </button>
            ) : null}
          </details>
        );
      })}
    </Tile>
  );
}

const mime = (a: ResultArtifact) =>
  (a.mediaType ?? "text/plain").split(";")[0]!.trim().toLowerCase();
function fileFormat(a: ResultArtifact) {
  const type = mime(a);
  const ext = a.name.split(".").pop()?.toUpperCase();
  if (type === "text/markdown") return "MD";
  if (type === "text/html") return "HTML";
  return ext && /^[A-Z0-9]{1,5}$/.test(ext) ? ext : "TXT";
}
function FileBadge({ item }: { item: ResultArtifact }) {
  const trUI = useKitCopy();
  const format = fileFormat(item);
  const Icon = expired(item)
    ? FileLock2
    : format === "HTML"
      ? FileCode2
      : format === "MD"
        ? NotebookText
        : FileText;
  return (
    <span aria-hidden="true" className="ck-r-icon" data-type={format}>
      <Icon />
      <span>{trUI.sample(format)}</span>
    </span>
  );
}
function FileDescriptor({
  item: a,
  compact = false,
  path,
  count,
}: {
  path?: string;
  count?: number;
  item: ResultArtifact;
  compact?: boolean;
}) {
  const trUI = useKitCopy();
  return (
    <>
      <FileBadge item={a} />
      <span data-slot="file-info">
        {path && <small>{trUI.sample(path)}</small>}
        <b>{trUI.sample(a.name)}</b>
        {!compact && !expired(a) && a.summary && (
          <span className="ck-r-summary">{trUI.sample(a.summary)}</span>
        )}
        <small>
          {trUI.sample(a.sessionTitle || a.sessionId)} {trUI("· v")}
          {trUI.sample(a.version)}
          {trUI.label(count && count > 1 ? " · " + count + " versões" : "")}
          {trUI.label(a.author ? " · " + a.author : "")}
          {trUI.label(expired(a) ? " · Acesso expirado" : "")}
        </small>
      </span>
    </>
  );
}
export type ResultCardProps = ResultPresentation & {
  artifact?: ResultArtifact;
  /** Called only for an unexpired item. Revalidate access before retrieving a file. */
  onOpen?: (artifact: ResultArtifact) => void;
  onRefresh?: (artifact: ResultArtifact) => void;
  expanded?: boolean;
  onExpandedChange?: (open: boolean) => void;
  renderLabel?: (artifact: ResultArtifact) => ReactNode;
};
export function ArtifactCard(props: ResultCardProps = {}) {
  const trUI = useKitCopy();
  const file = props.artifact ?? (props.demo ? example : undefined);
  if (!file)
    return (
      <Tile view={props} kind="ArtifactCard" label={trUI("Arquivo")}>
        <Empty>{trUI("Conteúdo indisponível")}</Empty>
      </Tile>
    );
  return <FileCardView {...props} artifact={file} />;
}
function FileCardView({
  artifact,
  onRefresh,
  onOpen,
  expanded,
  onExpandedChange,
  renderLabel,
  ...view
}: ResultCardProps & { artifact: ResultArtifact }) {
  const trUI = useKitCopy();
  const [local, show] = useState("");
  const dead = useExpired(artifact);
  const visible = !dead && (expanded ?? local === fileKey(artifact));
  const id = useId();
  return (
    <Tile view={view} kind="ArtifactCard" label={trUI("Arquivo")}>
      <button
        type="button"
        className="ck-r-file"
        disabled={dead}
        aria-expanded={onOpen || dead ? undefined : visible}
        aria-controls={visible && !onOpen ? id : undefined}
        onClick={() => {
          if (expired(artifact)) return;
          if (onOpen) {
            onOpen(artifact);
            return;
          }
          show(visible ? "" : fileKey(artifact));
          onExpandedChange?.(!visible);
        }}
      >
        {renderLabel &&
        !view.loading &&
        !view.loadError &&
        !expired(artifact) ? (
          renderLabel(artifact)
        ) : (
          <FileDescriptor
            item={artifact}
            compact={view.variant === "compact"}
          />
        )}
        {!dead && (visible ? <ChevronDown /> : <ChevronRight />)}
      </button>
      {dead &&
        (onRefresh ? (
          <button type="button" onClick={() => onRefresh(artifact)}>
            <RefreshCw /> {trUI("Renovar acesso")}
          </button>
        ) : (
          <Empty>{trUI("Solicite uma nova autorização no aplicativo.")}</Empty>
        ))}
      {visible && !onOpen && (
        <div id={id}>
          <ArtifactViewer
            key={fileKey(artifact)}
            artifact={artifact}
            variant={view.variant}
            hideHeading
          />
        </div>
      )}
    </Tile>
  );
}
export type ResultViewerProps = ResultPresentation & {
  demo?: boolean;
  artifact?: ResultArtifact;
  onRefresh?: (a: ResultArtifact) => void;
  onDownload?: (a: ResultArtifact) => void;
  onClose?: () => void;
  hideHeading?: boolean;
  /** The host persists edits and remains responsible for authorization. */
  onContentChange?: (artifact: ResultArtifact, content: string) => void;
  /** The host opens the conversation with this exact artifact as context. */
  onDiscuss?: (artifact: ResultArtifact) => void;
  /** Host-owned renderer. Called only for a present, unexpired payload. */
  renderContent?: (artifact: ResultArtifact) => ReactNode;
};
function expired(a: ResultArtifact) {
  return (
    a.expiresAt !== undefined &&
    (!Number.isFinite(a.expiresAt) || a.expiresAt <= Date.now())
  );
}
function useExpired(a: ResultArtifact) {
  const [now, tick] = useState(Date.now);
  useEffect(() => {
    if (
      a.expiresAt === undefined ||
      !Number.isFinite(a.expiresAt) ||
      a.expiresAt <= now
    )
      return;
    const id = window.setTimeout(
      () => tick(Date.now()),
      Math.min(2147483647, Math.max(0, a.expiresAt - Date.now())),
    );
    return () => window.clearTimeout(id);
  }, [a.expiresAt, now]);
  return expired(a);
}
function saveText(a: ResultArtifact) {
  const link = document.createElement("a");
  const name =
    a.name
      .replace(/[^a-zA-Z0-9_. -]/g, "_")
      .replace(/^\.+/, "")
      .trim()
      .slice(0, 120) || "arquivo";
  link.download = /\.(md|txt|csv|json)$/i.test(name) ? name : name + ".txt";
  link.href = URL.createObjectURL(
    new Blob([a.content ?? ""], { type: "text/plain;charset=utf-8" }),
  );
  link.click();
  window.setTimeout(() => URL.revokeObjectURL(link.href), 1000);
}
export function ArtifactViewer({
  demo = false,
  artifact,
  ...props
}: ResultViewerProps = {}) {
  const trUI = useKitCopy();
  const sample =
    demo && artifact === undefined && !props.loading && !props.loadError;
  const file = artifact ?? (sample ? example : undefined);
  if (!file)
    return (
      <Tile
        view={props}
        kind="ArtifactViewer"
        label={trUI("Visualizador de arquivo")}
      >
        {props.onClose && (
          <button
            type="button"
            aria-label={trUI("Fechar prévia")}
            onClick={props.onClose}
          >
            <X />
          </button>
        )}
        <Empty>{trUI("Conteúdo indisponível")}</Empty>
      </Tile>
    );
  return (
    <FileReaderView
      key={JSON.stringify([fileKey(file), sample])}
      {...props}
      artifact={file}
      demo={sample}
    />
  );
}
function FileReaderView({
  artifact: a,
  demo = false,
  onRefresh,
  onDownload,
  onClose,
  hideHeading,
  renderContent,
  onContentChange,
  onDiscuss,
  ...view
}: ResultViewerProps & { artifact: ResultArtifact }) {
  const trUI = useKitCopy();
  const stamp = fileKey(a);
  const [blocked, block] = useState(false);
  const [editing, setEditing] = useState(false);
  const [showSource, toggleSource] = useState(false);
  const [notice, note] = useState<{ key: string; value: string }>();
  const accessExpired = useExpired(a);
  useEffect(() => {
    if (!notice) return;
    const id = window.setTimeout(() => note(undefined), 2800);
    return () => window.clearTimeout(id);
  }, [notice]);
  const dead = (demo && blocked) || accessExpired,
    type = mime(a),
    content = sampleFiles.includes(a) ? trUI.sample(a.content) : a.content;
  const stampLabel = notice?.key === stamp ? notice.value : undefined;
  const hasReaderTools =
    !dead &&
    content !== undefined &&
    (onContentChange ||
      onDiscuss ||
      (!renderContent && type === "text/markdown"));
  const body =
    dead || content === undefined ? (
      <div className="ck-r-state">
        <FileLock2 />
        <span>
          <strong>
            {trUI.label(dead ? "Acesso expirado" : "Conteúdo indisponível")}
          </strong>
          <small>
            {trUI.label(
              dead
                ? "Solicite uma nova autorização para abrir o arquivo."
                : "A prévia não foi disponibilizada.",
            )}
          </small>
        </span>
        {(onRefresh || demo) && (
          <button
            type="button"
            onClick={() => (onRefresh ? onRefresh(a) : block(false))}
          >
            <RefreshCw />
            {trUI("Renovar acesso")}
          </button>
        )}
      </div>
    ) : (
      <>
        <div className="ck-r-document" data-slot="preview">
          {editing && onContentChange ? (
            <label className="ck-r-editor">
              <span>
                {trUI("Conteúdo de")} {trUI.sample(a.name)}
              </span>
              <textarea
                aria-label={trUI.label(`Conteúdo de ${a.name}`)}
                value={content}
                onChange={(e) => {
                  if (!expired(a)) onContentChange(a, e.currentTarget.value);
                }}
              />
            </label>
          ) : view.loading || view.loadError ? null : renderContent ? (
            renderContent(a)
          ) : type === "text/markdown" ? (
            <MarkdownBody content={content} source={showSource} />
          ) : type === "text/html" ? (
            <HTMLPreview
              content={content}
              capture={a.capture?.version === a.version ? a.capture : undefined}
              variant="plain"
            />
          ) : (
            <CodePreview
              content={content}
              language={fileFormat(a)}
              variant="plain"
            />
          )}
        </div>
        {(a.canCopy || a.canDownload || demo) && (
          <div className="ck-r-actions">
            {a.canCopy === true && (
              <button
                type="button"
                onClick={async () => {
                  if (expired(a)) return;
                  try {
                    await navigator.clipboard.writeText(content);
                    note({ key: stamp, value: "Copiado." });
                  } catch {
                    note({
                      key: stamp,
                      value: "Sem acesso à área de transferência.",
                    });
                  }
                }}
              >
                {stampLabel === "Copiado." ? <CheckCheck /> : <Clipboard />}
                {trUI("Copiar")}
              </button>
            )}
            {a.canDownload === true && (
              <button
                type="button"
                onClick={() => {
                  if (!expired(a)) (onDownload ?? saveText)(a);
                }}
              >
                <Download />
                {trUI("Baixar")}
              </button>
            )}
            {demo && (
              <button
                type="button"
                className="ck-r-quiet"
                onClick={() => block(true)}
              >
                <FileClock />
                {trUI("Simular expiração")}
              </button>
            )}
          </div>
        )}
        {stampLabel && <Empty>{trUI.sample(stampLabel)}</Empty>}
      </>
    );
  return (
    <Tile
      view={
        dead || content === undefined ? { ...view, actions: undefined } : view
      }
      kind="ArtifactViewer"
      label={trUI("Visualizador de arquivo")}
    >
      {(!hideHeading || onClose || hasReaderTools) && (
        <div className="ck-r-reader-header">
          {(!hideHeading || onClose) && (
            <div className="ck-r-file-head">
              <FileBadge item={a} />
              <span>
                <strong>{trUI.sample(a.name)}</strong>
                <small>
                  {trUI.sample(a.sessionTitle || a.sessionId)} {trUI("· v")}
                  {trUI.sample(a.version)}
                  {trUI.label(a.runId ? " · " + a.runId : "")}
                </small>
              </span>
            </div>
          )}
          {hasReaderTools && (
            <div className="ck-r-reader-tools">
              {!renderContent && type === "text/markdown" && !editing && (
                <button
                  type="button"
                  aria-pressed={showSource}
                  onClick={() => toggleSource(!showSource)}
                >
                  {showSource ? <Eye /> : <Code2 />}
                  {trUI.label(showSource ? "Leitura" : "Fonte")}
                </button>
              )}
              {onContentChange && (
                <button
                  type="button"
                  aria-pressed={editing}
                  onClick={() => setEditing(!editing)}
                >
                  <Pencil />
                  {trUI.label(editing ? "Concluir edição" : "Editar")}
                </button>
              )}
              {onDiscuss && (
                <button
                  type="button"
                  data-ui="discuss"
                  aria-label={trUI("Conversar sobre este arquivo")}
                  onClick={() => {
                    if (!expired(a)) onDiscuss(a);
                  }}
                >
                  <MessageSquareText />
                  <span>{trUI("Conversar")}</span>
                </button>
              )}
            </div>
          )}
          {onClose && (
            <button
              type="button"
              className="ck-r-quiet"
              aria-label={trUI("Fechar prévia")}
              onClick={onClose}
            >
              <X />
            </button>
          )}
        </div>
      )}
      {body}
    </Tile>
  );
}
export type ResultLibraryProps = ResultPresentation & {
  artifacts?: readonly ResultArtifact[];
  workspaceId?: string;
  sessionId?: string;
  allowWorkspace?: boolean;
  selectedId?: string | null;
  selectedVersion?: string;
  /** Show one entry per document. Recent mode uses newest timestamp, then numeric version. Otherwise host order wins. */
  groupVersions?: boolean;
  selectedSessionId?: string;
  query?: string;
  onQueryChange?: (query: string) => void;
  onClearSelection?: () => void;
  sort?: "source" | "name" | "recent";
  onSortChange?: (sort: "source" | "name" | "recent") => void;
  renderItem?: (artifact: ResultArtifact, selected: boolean) => ReactNode;
  renderContent?: ResultViewerProps["renderContent"];
  emptyState?: ReactNode;
  title?: string;
  onSelect?: (a: ResultArtifact) => void;
  onRefresh?: (a: ResultArtifact) => void;
  onDownload?: (a: ResultArtifact) => void;
  onContentChange?: ResultViewerProps["onContentChange"];
  onDiscuss?: ResultViewerProps["onDiscuss"];
  scope?: "chat" | "workspace";
  onScopeChange?: (v: "chat" | "workspace") => void;
};
function filesIn(p: ResultLibraryProps, all: boolean) {
  const demo =
    p.demo === true &&
    p.artifacts === undefined &&
    p.workspaceId === undefined &&
    p.sessionId === undefined;
  const workspace = p.workspaceId ?? (demo ? "estudio" : undefined);
  const session = p.sessionId ?? (demo ? "Pesquisa" : undefined);
  return (p.artifacts ?? (demo ? sampleFiles : [])).filter(
    (a) =>
      a.workspaceId === workspace &&
      ((all && (p.allowWorkspace ?? demo)) || a.sessionId === session),
  );
}
function FileList({
  p,
  tree = false,
  reportReading,
}: {
  reportReading?: (label: string) => void;
  p: ResultLibraryProps;
  tree?: boolean;
}) {
  const trUI = useKitCopy();
  const [query, search] = useValue(p.query, "", p.onQueryChange);
  const [sort, changeSort] = useValue<"source" | "name" | "recent">(
    p.sort,
    "source",
    p.onSortChange,
  );
  const [scope, setScope] = useValue<"chat" | "workspace">(
    p.scope,
    tree ? "workspace" : "chat",
    p.onScopeChange,
  );
  const [selection, choose] = useState<string>();
  const allow =
    p.allowWorkspace ??
    (p.demo === true &&
      p.artifacts === undefined &&
      p.workspaceId === undefined &&
      p.sessionId === undefined);
  const all = allow && scope === "workspace";
  const source = filesIn(p, all);
  const filtered = source.filter((a) =>
    normalize(
      [
        a.name,
        a.folders?.join("/"),
        a.sessionTitle,
        a.sessionId,
        a.mediaType,
        a.version,
        a.author,
        expired(a) ? "" : a.summary,
        fileFormat(a),
      ].join(" "),
    ).includes(normalize(query.trim())),
  );
  const groupKey = (a: ResultArtifact) =>
    JSON.stringify([a.workspaceId, a.sessionId, a.id]);
  if (sort === "recent")
    filtered.sort(
      (a, b) =>
        (b.updatedAt ?? 0) - (a.updatedAt ?? 0) ||
        b.version.localeCompare(a.version, "pt-BR", { numeric: true }),
    );
  const counts = new Map<string, number>();
  if (p.groupVersions && !tree)
    for (const item of source)
      counts.set(groupKey(item), (counts.get(groupKey(item)) ?? 0) + 1);
  const visibleIds = new Set<string>();
  const files =
    !p.groupVersions || tree
      ? filtered
      : filtered.filter((a) => {
          const key = groupKey(a);
          if (visibleIds.has(key)) return false;
          visibleIds.add(key);
          return true;
        });
  if (sort === "name")
    files.sort((a, b) =>
      a.name.localeCompare(b.name, "pt-BR", { numeric: true }),
    );
  // Only add folder context when the remaining filename and version collide.
  const duplicateNames = new Map<string, ResultArtifact[]>();
  const nameKey = (a: ResultArtifact) =>
    JSON.stringify([a.sessionId, a.name, a.version]);
  if (tree)
    for (const item of files) {
      const key = nameKey(item);
      const values = duplicateNames.get(key) ?? [];
      values.push(item);
      duplicateNames.set(key, values);
    }
  function folderLabel(a: ResultArtifact) {
    const matching = duplicateNames.get(nameKey(a));
    if (!matching || matching.length < 2) return;
    const folders = a.folders ?? [];
    for (let size = 1; size <= folders.length; size++) {
      const suffix = folders.slice(-size).join(" / ");
      if (
        !matching.some(
          (b) => a !== b && b.folders?.slice(-size).join(" / ") === suffix,
        )
      )
        return suffix;
    }
    return [folders.join(" / ") || "Raiz", a.id].join(" · ");
  }
  const matches = source.filter((a) =>
    p.selectedId !== undefined
      ? a.id === p.selectedId &&
        (!p.selectedVersion || a.version === p.selectedVersion) &&
        (!p.selectedSessionId || a.sessionId === p.selectedSessionId)
      : fileKey(a) === selection,
  );
  const selected =
    matches.length === 1 &&
    (filtered.includes(matches[0]!) ||
      (!tree && selection === fileKey(matches[0]!)))
      ? matches[0]
      : undefined;
  const readingLabel =
    selected && !p.loading && !p.loadError
      ? selected.name + " · v" + selected.version
      : "";
  useEffect(() => {
    reportReading?.(readingLabel);
  }, [readingLabel, reportReading]);
  const versions = selected
    ? source.filter(
        (a) =>
          a.id === selected.id &&
          a.sessionId === selected.sessionId &&
          a.workspaceId === selected.workspaceId,
      )
    : [];
  const groups = tree
    ? Array.from(new Set(files.map((a) => a.sessionId)))
    : [""];
  const opener = useRef<HTMLButtonElement | null>(null);
  const back = useRef<HTMLButtonElement>(null);
  const reading =
    !!selected && !tree && (p.selectedId === undefined || !!p.onClearSelection);
  useEffect(() => {
    if (reading && opener.current) back.current?.focus();
  }, [reading]);
  const clear = () => {
    choose(undefined);
    p.onClearSelection?.();
    requestAnimationFrame(() => opener.current?.focus());
  };
  const button = (a: ResultArtifact) => (
    <button
      type="button"
      className="ck-r-file"
      key={fileKey(a)}
      aria-pressed={selected === a}
      onClick={(e) => {
        opener.current = e.currentTarget;
        if (
          selected === a &&
          (p.selectedId === undefined || p.onClearSelection)
        ) {
          clear();
          return;
        }
        choose(fileKey(a));
        p.onSelect?.(a);
      }}
    >
      {p.renderItem && !p.loading && !p.loadError && !expired(a) ? (
        p.renderItem(a, selected === a)
      ) : (
        <FileDescriptor
          item={a}
          compact={tree || p.variant === "compact"}
          path={folderLabel(a)}
          count={counts.get(groupKey(a))}
        />
      )}
      {selected === a ? <ChevronDown /> : <ChevronRight />}
    </button>
  );
  const hasTime = source.some((x) => x.updatedAt !== undefined);
  return (
    <Tile
      view={p}
      kind={tree ? "FileTree" : "ArtifactLibrary"}
      label={trUI.label(
        tree ? "Árvore de arquivos" : "Biblioteca de artefatos",
      )}
    >
      <Row>
        <FolderOpen />
        <strong>
          {trUI.sample(p.title ?? (tree ? "Arquivos" : "Artefatos"))}
        </strong>
        <span aria-live="polite" className="ck-r-count">
          {files.length}
          {trUI.label(files.length === 1 ? " arquivo" : " arquivos")}
        </span>
      </Row>
      {allow && (
        <div
          className="ck-r-segment"
          role="group"
          aria-label={trUI("Origem dos arquivos")}
        >
          <button
            type="button"
            aria-pressed={!all}
            onClick={() => setScope("chat")}
          >
            <MessageSquareText /> {trUI("Deste chat")}
          </button>
          <button
            type="button"
            aria-pressed={all}
            onClick={() => setScope("workspace")}
          >
            <Boxes /> {trUI("Do workspace")}
          </button>
        </div>
      )}
      <div className="ck-r-filters">
        <label className="ck-r-search">
          <Search />
          <input
            type="search"
            aria-label={trUI("Pesquisar arquivos")}
            value={query}
            placeholder={trUI("Buscar arquivos")}
            onChange={(e) => search(e.currentTarget.value)}
          />
        </label>
        <button
          type="button"
          aria-label={trUI.label(
            sort === "source"
              ? "Ordenar por nome"
              : sort === "name" && hasTime
                ? "Mais recentes"
                : "Ordem original",
          )}
          title={trUI.label(
            sort === "source"
              ? "Ordenar por nome"
              : sort === "name" && hasTime
                ? "Mais recentes"
                : "Ordem original",
          )}
          aria-pressed={sort !== "source"}
          onClick={() =>
            changeSort(
              sort === "source"
                ? "name"
                : sort === "name" && hasTime
                  ? "recent"
                  : "source",
            )
          }
        >
          {sort === "name" ? (
            <ArrowDownAZ />
          ) : sort === "recent" ? (
            <Clock3 />
          ) : (
            <ArrowUpDown />
          )}
        </button>
      </div>
      {!files.length ? (
        query ? (
          <div className="ck-r-state" role="status">
            <Search />
            <span>{trUI("Nenhum arquivo encontrado.")}</span>
            <button type="button" onClick={() => search("")}>
              {trUI("Limpar busca")}
            </button>
          </div>
        ) : (
          (p.emptyState ?? (
            <div className="ck-r-state" role="status">
              <Inbox />
              <span>
                {trUI.label(
                  all
                    ? "Nenhum arquivo disponível neste workspace."
                    : "Esta conversa ainda não tem arquivos.",
                )}
              </span>
            </div>
          ))
        )
      ) : (
        <div
          className="ck-r-scroll"
          data-short-tree={tree && files.length <= 5}
        >
          {groups.map((group) =>
            tree ? (
              <details open key={group}>
                <summary>
                  {trUI.sample(
                    files.find((a) => a.sessionId === group)?.sessionTitle ||
                      group,
                  )}
                  <small>
                    {files.filter((a) => a.sessionId === group).length}
                  </small>
                </summary>
                {files.filter((a) => a.sessionId === group).map(button)}
              </details>
            ) : (
              <Fragment key="flat">{files.map(button)}</Fragment>
            ),
          )}
        </div>
      )}
      {matches.length > 1 && (
        <Empty>
          {trUI(
            "Há mais de uma versão ou conversa com esse ID. Especifique a origem e a versão.",
          )}
        </Empty>
      )}
      <div className="ck-r-reader-bar">
        {reading && (
          <button
            ref={back}
            type="button"
            className="ck-r-return"
            onClick={clear}
          >
            <ChevronRight /> {trUI("Voltar aos arquivos")}
          </button>
        )}
        {selected &&
          versions.length > 1 &&
          (p.selectedId === undefined || p.onSelect) && (
            <label className="ck-r-version">
              {trUI("Versão")}
              <select
                aria-label={trUI("Versão do arquivo")}
                value={fileKey(selected)}
                onChange={(event) => {
                  const next = versions.find(
                    (a) => fileKey(a) === event.currentTarget.value,
                  );
                  if (next) {
                    choose(fileKey(next));
                    p.onSelect?.(next);
                  }
                }}
              >
                {versions.map((a) => (
                  <option key={fileKey(a)} value={fileKey(a)}>
                    {trUI("v")}
                    {trUI.sample(a.version)}
                    {trUI.label(expired(a) ? " · acesso expirado" : "")}
                  </option>
                ))}
              </select>
            </label>
          )}
      </div>
      {selected && (
        <ArtifactViewer
          key={fileKey(selected)}
          artifact={selected}
          variant={p.variant}
          onRefresh={p.onRefresh}
          onDownload={p.onDownload}
          onContentChange={p.onContentChange}
          onDiscuss={p.onDiscuss}
          onClose={
            tree && (p.selectedId === undefined || p.onClearSelection)
              ? clear
              : undefined
          }
          renderContent={p.renderContent}
        />
      )}
    </Tile>
  );
}
function scopeKey(p: ResultLibraryProps) {
  return JSON.stringify([p.workspaceId, p.sessionId, !!p.demo]);
}
export function FileTree(props: ResultLibraryProps = {}) {
  return <FileList tree key={scopeKey(props)} p={props} />;
}
export function ArtifactLibrary(props: ResultLibraryProps = {}) {
  return <FileList key={scopeKey(props)} p={props} />;
}
export function ArtifactPanel({
  variant,
  className,
  style,
  actions,
  open,
  onOpenChange,
  ...p
}: ResultLibraryProps & {
  open?: boolean;
  onOpenChange?: (value: boolean) => void;
} = {}) {
  const trUI = useKitCopy();
  const [shown, change] = useValue(open, true, onOpenChange);
  const [reading, setReading] = useState("");
  const id = useId();
  return (
    <Tile
      view={{ variant, className, style, actions }}
      kind="ArtifactPanel"
      label={trUI("Painel de arquivos")}
    >
      <Row>
        <Layers />
        <strong>
          {trUI.label(!shown && reading ? reading : (p.title ?? "Resultados"))}
        </strong>
        <button
          type="button"
          aria-expanded={shown}
          aria-controls={id}
          onClick={() => change(!shown)}
        >
          {shown ? <PanelTopClose /> : <PanelTopOpen />}
          {trUI.label(shown ? "Recolher" : "Abrir")}
        </button>
      </Row>
      <div hidden={!shown} id={id}>
        <FileList key={scopeKey(p)} p={p} reportReading={setReading} />
      </div>
    </Tile>
  );
}

export type ApprovalCardProps = ResultPresentation & {
  demo?: boolean;
  empty?: boolean;
  title?: string;
  description?: string;
  approvalId?: string;
  runId?: string;
  /** Confirmation of the separate execution performed after approval. */
  outcome?: {
    status: "waiting" | "running" | "completed" | "failed";
    message?: string;
  };
  status?: "pending" | "approved" | "rejected" | "expired";
  disabled?: boolean;
  disabledReason?: string;
  error?: string;
  requester?: string;
  details?: ReactNode;
  approveLabel?: string;
  rejectLabel?: string;
  onDecision?: (decision: "approve" | "reject") => void | Promise<unknown>;
};
function Decision({
  demo = false,
  title,
  description,
  status,
  onDecision,
  runId,
  disabled,
  disabledReason,
  error,
  approvalId,
  outcome,
  requester,
  details,
  approveLabel = "Aprovar",
  rejectLabel = "Recusar",
  ...view
}: ApprovalCardProps) {
  const trUI = useKitCopy();
  const sample =
    demo &&
    !view.loading &&
    !view.loadError &&
    status === undefined &&
    !onDecision &&
    !approvalId &&
    !outcome &&
    !runId &&
    error === undefined &&
    title === undefined &&
    description === undefined &&
    requester === undefined &&
    details === undefined;
  const [request, setRequest] = useState<"approve" | "reject" | null>(null);
  const [demoResult, setDemo] = useState<"approved" | "rejected">();
  const [demoFailure, setDemoFailure] = useState(false);
  const [failed, setFailed] = useState(false);
  const requestLock = useRef(false);
  const state = status ?? (sample ? (demoResult ?? "pending") : "pending");
  const busy = Boolean(request) && !error && !failed && state === "pending";
  const described =
    sample ||
    !!(
      title?.trim() ||
      description?.trim() ||
      (typeof details === "string"
        ? details.trim()
        : details && typeof details !== "boolean")
    );
  const canAct =
    !disabled &&
    !view.loading &&
    !view.loadError &&
    state === "pending" &&
    !busy &&
    (sample || (status === "pending" && !!onDecision));
  async function decide(decision: "approve" | "reject") {
    if (
      !canAct ||
      requestLock.current ||
      (decision === "approve" && !described)
    )
      return;
    requestLock.current = true;
    setFailed(false);
    setRequest(decision);
    try {
      const result = await onDecision?.(decision);
      if (result === false) {
        setFailed(true);
        setRequest(null);
      }
    } catch {
      setFailed(true);
      setRequest(null);
    } finally {
      requestLock.current = false;
    }
  }
  const label = {
    pending: "Aguardando decisão",
    approved: "Aprovado",
    rejected: "Recusado",
    expired: "Expirado",
  }[state];
  const Icon = busy
    ? Clock3
    : {
        pending: ShieldAlert,
        approved: CircleCheck,
        rejected: CircleX,
        expired: FileClock,
      }[state];
  const message =
    description ??
    (sample
      ? "Produto, Operações e Design terão acesso de leitura à pesquisa."
      : undefined);
  return (
    <Tile view={view} kind="ApprovalCard" label={trUI("Aprovação")}>
      <div
        className="ck-r-approval"
        data-decision={busy ? "waiting" : state}
        data-requested={request ?? undefined}
      >
        <div className="ck-r-approval-top" role="status">
          <span className="ck-r-signal">
            <Icon />
            {trUI.label(busy ? "Aguardando confirmação" : label)}
          </span>
          {(requester || sample || runId) && (
            <small>
              {trUI.sample(requester || (sample ? "Simulação local" : runId))}
            </small>
          )}
        </div>
        <div className="ck-r-question">
          <strong>
            {trUI.sample(
              title ??
                (sample ? "Compartilhar o relatório?" : "Autorizar esta ação?"),
            )}
          </strong>
          {message && <p>{trUI.sample(message)}</p>}
        </div>
        {sample && (
          <details className="ck-r-access">
            <summary>
              <NotebookText />
              pesquisa.md <small>{trUI("v2 · Leitura")}</small>
            </summary>
            <p>
              <Users />
              {trUI("Produto, Operações e Design")}
            </p>
            <small>
              {trUI(
                "Apenas o relatório. As entrevistas e notas privadas continuam restritas.",
              )}
            </small>
          </details>
        )}
        {sample && (state === "approved" || state === "rejected") && (
          <p className="ck-r-outcome">
            {demoFailure ? <CircleAlert /> : <ShieldCheck />}
            {trUI.label(
              demoFailure
                ? "Autorização recebida. O compartilhamento falhou e o arquivo continua privado."
                : state === "approved"
                  ? "Leitura liberada na simulação."
                  : "O relatório continua privado na simulação.",
            )}
          </p>
        )}
        {!sample && state === "approved" && (
          <div
            className="ck-r-outcome"
            role={outcome?.status === "failed" ? "alert" : "status"}
          >
            {outcome?.status === "failed" ? (
              <CircleAlert />
            ) : outcome?.status === "completed" ? (
              <CheckCheck />
            ) : (
              <Clock3 />
            )}
            <span>
              {trUI.label(
                outcome
                  ? {
                      waiting: "Aguardando execução",
                      running: "Em execução",
                      completed: "Execução concluída",
                      failed: "Falha na execução",
                    }[outcome.status]
                  : "Execução ainda não confirmada",
              )}
              {outcome?.message && (
                <small>{trUI.sample(outcome.message)}</small>
              )}
            </span>
          </div>
        )}
        {details && <div data-slot="details">{trUI.sample(details)}</div>}
        {state === "pending" && (failed || error) && (
          <p role="alert" className="ck-r-state">
            <CircleAlert />
            {trUI.sample(
              error ||
                "Falha ao solicitar a decisão. Confira o estado da ação.",
            )}
          </p>
        )}
        {state === "pending" && !canAct && !busy && !failed && !error && (
          <small>
            {trUI.sample(
              disabledReason ?? "A decisão está indisponível nesta sessão.",
            )}
          </small>
        )}
        {state === "pending" && !described && (
          <small role="status">
            {trUI(
              "Faltam detalhes da ação. Peça mais informações antes de aprovar.",
            )}
          </small>
        )}
        {state === "pending" && (
          <div className="ck-r-decide">
            <button
              type="button"
              disabled={!canAct}
              onClick={() => void decide("reject")}
            >
              <X />
              {trUI.sample(rejectLabel)}
            </button>
            <button
              type="button"
              className="ck-r-primary"
              disabled={!canAct || !described}
              onClick={() => void decide("approve")}
            >
              <Check />
              {trUI.sample(approveLabel)}
            </button>
          </div>
        )}
        {sample && request && state === "pending" && (
          <div className="ck-r-sim">
            <small>
              {trUI.label(
                request === "approve"
                  ? "Aprovação solicitada."
                  : "Recusa solicitada.",
              )}{" "}
              {trUI("A ação aguarda o evento do servidor.")}
            </small>
            <button
              type="button"
              disabled={disabled}
              onClick={() =>
                setDemo(request === "approve" ? "approved" : "rejected")
              }
            >
              {trUI("Simular confirmação do servidor")}
            </button>
            {request === "approve" && (
              <button
                type="button"
                disabled={disabled}
                onClick={() => {
                  setDemoFailure(true);
                  setDemo("approved");
                }}
              >
                {trUI("Simular falha após autorizar")}
              </button>
            )}
          </div>
        )}
        {sample && state !== "pending" && (
          <button
            type="button"
            className="ck-r-quiet"
            onClick={() => {
              setRequest(null);
              setDemo(undefined);
              setDemoFailure(false);
            }}
          >
            <RefreshCw />
            {trUI("Repetir simulação")}
          </button>
        )}
      </div>
    </Tile>
  );
}
export function ApprovalCard(p: ApprovalCardProps = {}) {
  const trUI = useKitCopy();
  const hasRequest =
    p.approvalId ||
    p.status ||
    p.title ||
    p.description ||
    p.details ||
    p.outcome ||
    p.error ||
    p.disabledReason;
  if (p.empty || (!p.demo && !hasRequest))
    return (
      <Tile view={p} kind="ApprovalCard" label={trUI("Aprovação")}>
        <Empty>{trUI("Nenhuma decisão pendente.")}</Empty>
      </Tile>
    );
  return (
    <Decision
      key={JSON.stringify([p.runId, p.approvalId, p.demo === true])}
      {...p}
    />
  );
}
export type ResultPermission = {
  id: string;
  action?: "read" | "write" | "send";
  label: string;
  allowed: boolean;
  reason?: string;
  description?: string;
};
const permissions: ResultPermission[] = [
  {
    id: "read",
    label: "Ler a seleção",
    description: "Permite consultar apenas o trecho escolhido.",
    allowed: true,
  },
  {
    id: "write",
    label: "Editar o documento",
    description: "Permite alterar o conteúdo deste arquivo.",
    allowed: true,
  },
  {
    id: "send",
    label: "Enviar a terceiros",
    allowed: false,
    reason: "O workspace restringe envios externos.",
  },
];
type PermissionSelectorProps = ResultPresentation & {
  options?: readonly ResultPermission[];
  value?: string;
  onChange?: (v: string) => void;
};
export function PermissionSelector(props: PermissionSelectorProps = {}) {
  // Never reuse a gallery choice as the host's permission.
  return <PermissionOptions key={props.demo && !props.options ? "preview" : "host"} {...props} />;
}
function PermissionOptions({
  demo = false,
  options = demo ? permissions : [],
  value,
  onChange,
  ...view
}: PermissionSelectorProps) {
  const trUI = useKitCopy();
  const [chosen, change] = useValue(
    value,
    options.find((o) => o.allowed)?.id ?? "",
    onChange,
  );
  const name = useId();
  return (
    <Tile
      view={view}
      kind="PermissionSelector"
      label={trUI("Escolher permissão")}
    >
      <Row>
        <KeyRound />
        <strong>{trUI("Permissão solicitada")}</strong>
      </Row>
      {options.map((o) => (
        <label key={o.id} className="ck-r-option">
          <input
            type="radio"
            name={name}
            checked={o.allowed && chosen === o.id}
            disabled={!o.allowed}
            onChange={() => {
              if (o.allowed) change(o.id);
            }}
          />
          <span>
            <strong>{trUI.sample(o.label)}</strong>
            {o.description && <small>{trUI.sample(o.description)}</small>}
            {o.reason && <small>{trUI.sample(o.reason)}</small>}
          </span>
          {!o.allowed ? (
            <LockKeyhole />
          ) : (o.action ?? o.id) === "write" ? (
            <Pencil />
          ) : (o.action ?? o.id) === "read" ? (
            <Eye />
          ) : (o.action ?? o.id) === "send" ? (
            <Send />
          ) : (
            <KeyRound />
          )}
        </label>
      ))}
      {!options.some((o) => o.allowed && chosen === o.id) && (
        <Empty>{trUI("Escolha uma permissão disponível.")}</Empty>
      )}
    </Tile>
  );
}
type HumanRequest = Omit<ApprovalCardProps, "onDecision"> & {
  runId: string;
  approvalId: string;
  status: NonNullable<ApprovalCardProps["status"]>;
};
function ExampleDetails({ version }: { version: 1 | 2 }) {
  const trUI = useKitCopy();
  return (
    <details className="ck-r-access">
      <summary>
        <NotebookText />
        {trUI(version === 2 ? "Síntese.md" : "Fontes.md")}{" "}
        <small>
          {trUI(version === 2 ? "v2 · Ver texto" : "v1 · Ver lista")}
        </small>
      </summary>
      <p>
        {trUI(
          version === 2
            ? "Três decisões foram tomadas por consentimento. Uma delas será revista no próximo trimestre."
            : "Atas de março, abril e maio e roteiro de entrevistas.",
        )}
      </p>
    </details>
  );
}
const humanExamples: HumanRequest[] = [
  {
    runId: "R1",
    approvalId: "D1",
    title: "Compartilhar a síntese?",
    description: "O grupo de pesquisa receberá o resumo sem os nomes.",
    details: <ExampleDetails version={2} />,
    status: "pending",
  },
  {
    runId: "R2",
    approvalId: "D2",
    title: "Publicar as referências?",
    description: "A equipe poderá consultar quatro referências.",
    details: <ExampleDetails version={1} />,
    status: "pending",
  },
];
export function HumanInTheLoop({
  requests,
  onDecision,
  ...view
}: ResultPresentation & {
  requests?: readonly HumanRequest[];
  onDecision?: (
    item: HumanRequest,
    decision: "approve" | "reject",
  ) => void | Promise<unknown>;
} = {}) {
  const trUI = useKitCopy();
  const [items, setItems] = useState(humanExamples);
  const [current, setCurrent] = useState("");
  const requestKey = (o: HumanRequest) =>
    JSON.stringify([o.runId, o.approvalId]);
  const demo = view.demo === true && !requests && !onDecision;
  const list = requests ?? (demo ? items : []);
  const [onlyPending, filter] = useState(false);
  const remaining = list.filter((o) => o.status === "pending");
  const visible = onlyPending ? remaining : list;
  const entry = visible.find((o) => requestKey(o) === current) ?? visible[0];
  const next = Array.from(
    { length: list.length },
    (_, i) => list[(list.indexOf(entry!) + 1 + i) % list.length],
  ).find((o) => o !== entry && o?.status === "pending");
  const [pending, setPending] = useState<Record<string, "approve" | "reject">>(
    {},
  );
  return (
    <Tile view={view} kind="HumanInTheLoop" label={trUI("Decisões humanas")}>
      <Row>
        <BadgeCheck />
        <strong>
          {trUI("Decisões")} {trUI.sample(demo && "· simulação")}
        </strong>
        <small>
          {list.filter((o) => o.status === "pending").length}{" "}
          {list.filter((o) => o.status === "pending").length === 1
            ? "pendente"
            : "pendentes"}
        </small>
      </Row>
      {(list.length > 1 || onlyPending) && (
        <Row>
          <button
            type="button"
            aria-pressed={onlyPending}
            onClick={() => filter(!onlyPending)}
          >
            <ListFilter />{" "}
            {trUI.label(onlyPending ? "Ver todas" : "Só pendentes")}
          </button>
          {next && (
            <button
              type="button"
              className="ck-r-quiet"
              onClick={() => setCurrent(requestKey(next))}
            >
              {trUI("Próxima pendente")} <ChevronRight />
            </button>
          )}
        </Row>
      )}
      {!entry ? (
        <Empty>
          {trUI.label(
            onlyPending
              ? "Nenhuma decisão pendente."
              : "Nenhuma decisão solicitada.",
          )}
        </Empty>
      ) : (
        <>
          <Row>
            {visible.map((o) => (
              <button
                type="button"
                key={requestKey(o)}
                aria-pressed={entry === o}
                title={trUI.label(o.title)}
                aria-description={trUI.label(o.runId + " · " + o.approvalId)}
                className="ck-r-pending-choice"
                onClick={() => setCurrent(requestKey(o))}
              >
                {o.status === "pending" ? (
                  <Clock3 />
                ) : o.status === "approved" ? (
                  <CircleCheck />
                ) : (
                  <CircleX />
                )}
                <span>
                  {trUI.sample(o.title || "Decisão")}
                  <small>
                    {trUI.sample(o.runId)} · {trUI.sample(o.approvalId)}
                  </small>
                </span>
              </button>
            ))}
          </Row>
          {list.map((o) => (
            <div key={requestKey(o)} hidden={entry !== o}>
              <ApprovalCard
                {...o}
                onDecision={
                  demo
                    ? (d) =>
                        setPending((old) => ({ ...old, [requestKey(o)]: d }))
                    : onDecision
                      ? (d) => onDecision(o, d)
                      : undefined
                }
              />
              {demo && pending[requestKey(o)] && o.status === "pending" && (
                <button
                  type="button"
                  onClick={() =>
                    setItems((old) =>
                      old.map((item) =>
                        item === o
                          ? {
                              ...o,
                              status:
                                pending[requestKey(o)] === "approve"
                                  ? "approved"
                                  : "rejected",
                            }
                          : item,
                      ),
                    )
                  }
                >
                  {trUI("Simular resposta de")} {trUI.sample(o.runId)}
                </button>
              )}
            </div>
          ))}
        </>
      )}
    </Tile>
  );
}
export function ExecutionBudget({
  limit,
  used: reportedUsed,
  unit = "créditos",
  canEdit,
  requestedLimit,
  requestStatus,
  requestError,
  onRequestChange,
  ...view
}: ResultPresentation & {
  limit?: number;
  used?: number;
  unit?: string;
  canEdit?: boolean;
  /** Controlled by the host. Without requestStatus the limit remains pending until the host changes it or reports an error. */
  requestedLimit?: number;
  requestStatus?: "idle" | "pending" | "failed";
  requestError?: string;
  onRequestChange?: (next: number) => unknown;
} = {}) {
  const trUI = useKitCopy();
  const demo =
    view.demo === true &&
    limit === undefined &&
    reportedUsed === undefined &&
    !onRequestChange &&
    requestedLimit === undefined &&
    requestStatus === undefined &&
    !requestError &&
    canEdit === undefined;
  const measured =
    demo ||
    (typeof reportedUsed === "number" &&
      Number.isFinite(reportedUsed) &&
      reportedUsed >= 0);
  const used = demo ? 12 : measured ? reportedUsed! : 0;
  const [preview, setPreview] = useState(40);
  const limitId = useId();
  const [requested, request] = useState<number>();
  const [sending, setSending] = useState(false);
  const [failed, setFailed] = useState(false);
  const inFlight = useRef(false);
  const actual = limit ?? (demo ? preview : undefined);
  const enabled = demo || (measured && canEdit === true && !!onRequestChange);
  const proposed = requestedLimit ?? requested;
  const rejected = failed || !!requestError || requestStatus === "failed";
  const waiting =
    sending ||
    (!rejected &&
      (requestStatus === "pending" ||
        (requestStatus === undefined &&
          proposed !== undefined &&
          proposed !== actual)));
  useEffect(() => {
    if (
      requestStatus === "idle" ||
      requestError ||
      requestStatus === "failed" ||
      requested === actual
    ) {
      request(undefined);
    }
  }, [actual, requestStatus, requestError, requested]);
  async function submit(value: number) {
    if (
      !enabled ||
      waiting ||
      inFlight.current ||
      !Number.isFinite(value) ||
      value < used ||
      value === actual
    )
      return;
    setFailed(false);
    request(value);
    if (demo) return;
    inFlight.current = true;
    setSending(true);
    try {
      const receipt = await onRequestChange?.(value);
      if (receipt === false) setFailed(true);
    } catch {
      setFailed(true);
    } finally {
      inFlight.current = false;
      setSending(false);
    }
  }
  const [draft, setDraft] = useState("");
  return (
    <Tile view={view} kind="ExecutionBudget" label={trUI("Orçamento")}>
      <Row>
        <Wallet />
        <strong>{trUI("Limite de execução")}</strong>
        {demo && <small>{trUI("Simulação")}</small>}
      </Row>
      <p className="ck-r-stat">
        {trUI.label(measured ? used : "—")}{" "}
        <small>
          {trUI("de")} {trUI.sample(actual ?? "—")} {trUI.sample(unit)}
        </small>
      </p>
      {measured && actual !== undefined && actual > 0 && (
        <progress
          data-exceeded={used > actual}
          aria-label={trUI("Orçamento consumido")}
          max={actual}
          value={Math.min(used, actual)}
        />
      )}
      {measured && actual !== undefined && (
        <small className="ck-r-balance">
          {actual > 0 && (
            <b>
              {trUI.label(
                used > 0 && used < actual && (100 * used) / actual > 99.9
                  ? ">99,9"
                  : used > 0 && (100 * used) / actual < 0.1
                    ? "<0,1"
                    : ((100 * used) / actual).toLocaleString(trUI.language, {
                        maximumFractionDigits: 1,
                      }),
              )}
              {trUI("% usados")}
            </b>
          )}
          {trUI.label(
            actual < used
              ? "+ " + (used - actual) + " " + unit + " além do limite"
              : actual - used + " " + unit + " disponíveis",
          )}
        </small>
      )}
      {waiting && (
        <div className="ck-r-state" role="status">
          <Clock3 />
          <span>
            {trUI("Aguardando autorização")}
            <small>
              {trUI("Vigente ·")} {trUI.sample(actual ?? "—")}{" "}
              {trUI.sample(unit)}
            </small>
            <small>
              {trUI("Solicitado ·")} {trUI.sample(proposed ?? "—")}{" "}
              {trUI.sample(unit)}
            </small>
          </span>
        </div>
      )}
      {!waiting && rejected && (
        <div className="ck-r-state" role="alert">
          <CircleAlert />
          {trUI.sample(
            requestError ||
              "A alteração não foi confirmada. Verifique o limite e tente novamente.",
          )}
        </div>
      )}
      {enabled ? (
        <form
          className="ck-r-row"
          onSubmit={(event) => {
            event.preventDefault();
            const v = Number(draft);
            if (draft) void submit(v);
          }}
        >
          <label className="ck-r-budget-label" htmlFor={limitId}>
            {trUI("Novo limite em")} {trUI.sample(unit)}{" "}
            <small>
              {trUI("Mínimo de")} {used}
            </small>
          </label>
          <input
            type="number"
            id={limitId}
            required
            min={used}
            step="any"
            value={draft}
            placeholder={trUI("Novo limite")}
            aria-label={trUI("Novo limite")}
            disabled={waiting}
            onChange={(e) => setDraft(e.currentTarget.value)}
          />
          <button
            type="submit"
            disabled={
              waiting ||
              !draft ||
              Number(draft) < used ||
              Number(draft) === actual
            }
          >
            {trUI("Solicitar")}
          </button>
        </form>
      ) : (
        <Empty>{trUI("Somente leitura")}</Empty>
      )}
      {demo && requested !== undefined && (
        <button
          type="button"
          onClick={() => {
            setPreview(requested);
            setDraft("");
            request(undefined);
          }}
        >
          {trUI("Simular autorização de")} {requested} {trUI.sample(unit)}
        </button>
      )}
    </Tile>
  );
}
export type ResultCost = { label: string; amount?: number | null };
const sampleCosts = [
  { label: "Pesquisa", amount: 3 },
  { label: "Análise", amount: 1.5 },
  { label: "Revisão", amount: 0 },
  { label: "Síntese", amount: null },
];
export function CostTracker({
  demo = false,
  costs = demo ? sampleCosts : [],
  unit = "créditos",
  locale: requestedLocale,
  ...view
}: ResultPresentation & {
  costs?: readonly ResultCost[];
  unit?: string;
  locale?: string;
} = {}) {
  const trUI = useKitCopy();
  const locale = requestedLocale ?? trUI.language;
  const display = (n: number) =>
    n.toLocaleString(locale, { maximumFractionDigits: 8 }) +
    " " +
    trUI.sample(unit);
  const entries = costs.filter(
    (c) => typeof c.amount === "number" && Number.isFinite(c.amount),
  );
  const total = entries.reduce((acc, c) => acc + (c.amount ?? 0), 0);
  const chart = total > 0 && entries.every((c) => (c.amount ?? 0) >= 0);
  return (
    <Tile view={view} kind="CostTracker" label={trUI("Custos")}>
      <Row>
        <PieChart />
        <strong>
          {trUI.label(
            entries.length === costs.length ? "Custo total" : "Custo parcial",
          )}
        </strong>
        <small>
          {entries.length} {trUI("de")} {costs.length} {trUI("atividades")}
        </small>
      </Row>
      <p className="ck-r-stat">
        {entries.length ? (
          <>
            {trUI.sample(
              total.toLocaleString(locale, { maximumFractionDigits: 8 }),
            )}{" "}
            <small>{trUI.sample(unit)}</small>
          </>
        ) : (
          "Sem valores"
        )}
      </p>
      {chart && costs.length <= 4 && (
        <div className="ck-r-cost-bar" aria-hidden="true">
          {costs.map((c, i) =>
            c.amount && Number.isFinite(c.amount) ? (
              <i
                key={i}
                data-order={i % 4}
                style={{ width: (100 * c.amount) / total + "%" }}
              />
            ) : null,
          )}
        </div>
      )}
      <details open={view.variant !== "compact"} className="ck-r-breakdown">
        <summary>{trUI("Por atividade")}</summary>
        {costs.map((c, i) => (
          <div key={i} className="ck-r-cost" data-many={costs.length > 4}>
            {costs.length <= 4 && (
              <span
                className="ck-r-key"
                data-order={
                  typeof c.amount === "number" && Number.isFinite(c.amount)
                    ? i % 4
                    : "unknown"
                }
                aria-hidden="true"
              />
            )}
            <span>{trUI.sample(c.label)}</span>
            {chart &&
              typeof c.amount === "number" &&
              Number.isFinite(c.amount) && (
                <small className="ck-r-share">
                  {trUI.sample(
                    (c.amount / total).toLocaleString(locale, {
                      style: "percent",
                      maximumFractionDigits: 1,
                    }),
                  )}
                </small>
              )}
            <strong>
              {trUI.label(
                typeof c.amount === "number" && Number.isFinite(c.amount)
                  ? display(c.amount)
                  : "Não informado",
              )}
            </strong>
            {costs.length > 4 &&
              chart &&
              typeof c.amount === "number" &&
              Number.isFinite(c.amount) && (
                <span className="ck-r-amount" aria-hidden="true">
                  <i style={{ width: (c.amount / total) * 100 + "%" }} />
                </span>
              )}
          </div>
        ))}
      </details>
    </Tile>
  );
}
export type ResultAudit = {
  commandId: string;
  stage: "command" | "receipt" | "event";
  time: string;
  summary: string;
};
const auditEntries: ResultAudit[] = [
  {
    commandId: "C12",
    time: "10:32:09",
    stage: "command",
    summary: "Solicitação de acesso enviada",
  },
  {
    commandId: "C12",
    time: "10:32:10",
    stage: "receipt",
    summary: "Servidor aceitou o pedido",
  },
  {
    commandId: "C12",
    time: "10:33:34",
    stage: "event",
    summary: "Acesso concedido pelo responsável",
  },
];
/** Supply only redacted, user-facing summaries. Raw event payloads are never inspected. */
export function AuditTimeline({
  demo = false,
  events = demo ? auditEntries : [],
  ...view
}: ResultPresentation & { events?: readonly ResultAudit[] } = {}) {
  const trUI = useKitCopy();
  const [query, setQuery] = useState("");
  const [exact, setExact] = useState(false);
  const shown = events.filter((e) =>
    exact
      ? e.commandId === query
      : normalize(e.commandId + " " + e.summary).includes(normalize(query)),
  );
  function search(text: string, byId = false) {
    setExact(byId);
    setQuery(text);
  }
  return (
    <Tile view={view} kind="AuditTimeline" label={trUI("Histórico de ações")}>
      <Row>
        <History />
        <strong>{trUI("Trilha de auditoria")}</strong>
        {query && (
          <button
            type="button"
            className="ck-r-quiet"
            onClick={() => search("")}
          >
            <X /> {trUI("Limpar")}
          </button>
        )}
      </Row>
      <label className="ck-r-search">
        <Search />
        <input
          type="search"
          placeholder={trUI("Ação ou ID do comando")}
          aria-label={trUI("Filtrar histórico")}
          value={query}
          onChange={(e) => search(e.currentTarget.value)}
        />
      </label>
      {shown.map((e, i) => (
        <div className="ck-r-event" data-stage={e.stage} key={i}>
          <span className="ck-r-event-marker">
            {e.stage === "receipt" ? (
              <ReceiptText />
            ) : e.stage === "event" ? (
              <BadgeCheck />
            ) : (
              <Send />
            )}
          </span>
          <div>
            <small>
              {trUI.sample(e.time)} ·{" "}
              <button
                type="button"
                className="ck-r-trace"
                title={trUI("Filtrar por comando")}
                aria-label={trUI.label("Filtrar por " + e.commandId)}
                onClick={() => search(e.commandId, true)}
              >
                {trUI.sample(e.commandId)}
              </button>{" "}
              ·{" "}
              {trUI.sample(
                { command: "Comando", receipt: "Recibo", event: "Evento" }[
                  e.stage
                ],
              )}
            </small>
            {trUI.sample(e.summary)}
          </div>
        </div>
      ))}
      {!shown.length && <Empty>{trUI("Nenhuma ação encontrada.")}</Empty>}
    </Tile>
  );
}
export type ResultMemory = {
  disabled?: boolean;
  origin?: string;
  originUrl?: string;
  reviewedAt?: number;
  reason?: string;
  id: string;
  workspaceId: string;
  title: string;
  content: string;
};
const memories: ResultMemory[] = [
  {
    id: "m1",
    workspaceId: "Pesquisa",
    title: "Anonimizar relatos",
    origin: "Acordos da pesquisa",
    reason: "Proteger a identidade das pessoas entrevistadas.",
    reviewedAt: Date.UTC(2026, 4, 14),
    content: "Retirar nomes e áreas antes de compartilhar citações.",
  },
  {
    id: "m2",
    workspaceId: "Design",
    title: "Tema preferido",
    content: "Usar a paleta Organic em fundos claros.",
  },
];
export function AgentMemory({
  items,
  workspaceId,
  onWorkspaceChange,
  onUsageChange,
  renderItem,
  ...view
}: ResultPresentation & {
  items?: readonly ResultMemory[];
  workspaceId?: string;
  onWorkspaceChange?: (id: string) => void;
  onUsageChange?: (item: ResultMemory, enabled: boolean) => void;
  renderItem?: (item: ResultMemory) => ReactNode;
} = {}) {
  const trUI = useKitCopy();
  const demo =
    view.demo === true &&
    items === undefined &&
    workspaceId === undefined &&
    !onUsageChange;
  const [sample, setSample] = useState(memories);
  const [localScope, setScope] = useValue(
    workspaceId,
    "Pesquisa",
    onWorkspaceChange,
  );
  const scope = demo ? localScope : workspaceId;
  const current = (items ?? (demo ? sample : [])).filter(
    (o) => scope && o.workspaceId === scope,
  );
  return (
    <Tile view={view} kind="AgentMemory" label={trUI("Memórias do agente")}>
      <Row>
        <BookMarked />
        <strong>{trUI("Memórias")}</strong>
        {scope && !demo && <small>{trUI.sample(scope)}</small>}
      </Row>
      {demo && (
        <Row>
          {memories.map((m) => (
            <button
              type="button"
              key={m.id}
              aria-pressed={scope === m.workspaceId}
              onClick={() => setScope(m.workspaceId)}
            >
              {trUI.sample(m.workspaceId)}
            </button>
          ))}
        </Row>
      )}
      {current.map((m) => (
        <details
          key={JSON.stringify([scope, m.id])}
          className="ck-r-reference"
          open={demo && view.variant !== "compact"}
        >
          <summary>
            <span className="ck-r-source">
              <Bookmark />
              {trUI.sample(m.title)}
              {m.disabled && <small> {trUI("· Inativa")}</small>}
            </span>
          </summary>
          {renderItem && !view.loading && !view.loadError ? (
            renderItem(m)
          ) : (
            <p>{trUI.sample(m.content)}</p>
          )}
          {(m.origin ||
            m.reason ||
            m.originUrl ||
            m.reviewedAt !== undefined) && (
            <div className="ck-r-origin">
              {m.reason && <p>{trUI.sample(m.reason)}</p>}
              {m.origin && (
                <small>
                  {trUI("Origem ·")} {trUI.sample(m.origin)}
                </small>
              )}
              {m.reviewedAt !== undefined &&
                Number.isFinite(new Date(m.reviewedAt).getTime()) && (
                  <small>
                    {trUI("Revisada em")}{" "}
                    {trUI.sample(
                      new Date(m.reviewedAt).toLocaleDateString(trUI.language, {
                        timeZone: "UTC",
                      }),
                    )}
                  </small>
                )}
              {m.originUrl && refURL(m.originUrl) && (
                <a
                  href={refURL(m.originUrl)!.href}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  {trUI("Ver trecho de origem")} <ArrowUpRight />
                </a>
              )}
            </div>
          )}
          {(demo || onUsageChange) && (
            <label className="ck-r-option">
              <input
                type="checkbox"
                checked={!m.disabled}
                onChange={(e) => {
                  const enabled = e.currentTarget.checked;
                  if (demo)
                    setSample((old) =>
                      old.map((item) =>
                        item === m ? { ...item, disabled: !enabled } : item,
                      ),
                    );
                  else onUsageChange?.(m, enabled);
                }}
              />
              <span>
                {trUI("Usar nas próximas respostas")}
                <small>
                  {trUI.label(demo ? "Simulação local · " : "")}
                  {trUI.label(
                    m.disabled
                      ? "Memória preservada, fora do contexto."
                      : "Apenas neste workspace.",
                  )}
                </small>
              </span>
            </label>
          )}
        </details>
      ))}
      {!current.length && (
        <Empty>{trUI("Nenhuma memória disponível neste workspace.")}</Empty>
      )}
    </Tile>
  );
}
export type ResultContext = {
  id: string;
  label: string;
  description?: string;
  allowed: boolean;
};
const contextOptions: ResultContext[] = [
  {
    id: "a",
    label: "Seleção atual",
    description: "2 parágrafos da síntese",
    allowed: true,
  },
  {
    id: "b",
    label: "Roteiro da pesquisa",
    description: "Documento · 3 páginas",
    allowed: true,
  },
  { id: "c", label: "Notas privadas", allowed: false },
];
export type InstructionContextProps = ResultPresentation & {
  items?: readonly ResultContext[];
  selectedIds?: string[];
  onSelectionChange?: (ids: string[]) => void;
  onConfirm?: (ids: string[]) => void;
};
export type ContextReceiptProps = {
  receipt: {
    messageId: string;
    items: readonly import("./context-ui").ContextItem[];
  };
};
export function ContextInspector(props: ContextReceiptProps): React.JSX.Element;
export function ContextInspector(
  props: ContextInspectorProps,
): React.JSX.Element;
export function ContextInspector(
  props?: InstructionContextProps,
): React.JSX.Element;
export function ContextInspector(
  props:
    ContextInspectorProps | InstructionContextProps | ContextReceiptProps = {},
) {
  const trUI = useKitCopy();
  if ("receipt" in props) {
    const { messageId, items } = props.receipt;
    return (
      <section
        className="ck-cui ck-cui-inspector"
        aria-label={trUI("Contexto enviado")}
      >
        <header>
          <h3>{trUI("Contexto enviado")}</h3>
          <small>
            {trUI("Mensagem ·")} {trUI.sample(messageId)}
          </small>
        </header>
        {items.length === 0 && (
          <p className="ck-cui-empty">{trUI("Nenhuma fonte enviada.")}</p>
        )}
        <div className="ck-cui-list">
          {items.map((item) => (
            <div key={item.id} className="ck-cui-row">
              <details open>
                <summary>{trUI.sample(item.label)}</summary>
                <pre tabIndex={0}>{item.value}</pre>
              </details>
            </div>
          ))}
        </div>
      </section>
    );
  }
  return "mode" in props ? (
    <PageContextInspector {...props} />
  ) : (
    <InstructionContext {...props} />
  );
}

function InstructionContext({
  demo = false,
  items = demo ? contextOptions : [],
  selectedIds,
  onSelectionChange,
  onConfirm,
  ...view
}: InstructionContextProps) {
  const trUI = useKitCopy();
  const [ids, setIds] = useValue<string[]>(selectedIds, [], onSelectionChange);
  const active = items
    .filter((x) => x.allowed && ids.includes(x.id))
    .map((x) => x.id);
  const [review, show] = useState("");
  const stamp = JSON.stringify(active);
  const sample = items === contextOptions && !onConfirm;
  return (
    <Tile
      view={view}
      kind="ContextInspector"
      label={trUI("Contexto da instrução")}
    >
      <Row>
        <Layers />
        <strong>{trUI("Incluir no contexto")}</strong>
        <small>
          {active.length}{" "}
          {trUI.label(active.length === 1 ? "selecionado" : "selecionados")}
        </small>
      </Row>
      {items.map((o) => (
        <label key={o.id} className="ck-r-option">
          <input
            type="checkbox"
            disabled={!o.allowed}
            checked={active.includes(o.id)}
            onChange={(e) => {
              show("");
              setIds(
                e.currentTarget.checked
                  ? [...active, o.id]
                  : active.filter((id) => id !== o.id),
              );
            }}
          />
          <span>
            {trUI.label(o.allowed ? o.label : "Referência indisponível")}
            {o.allowed && o.description && (
              <small>{trUI.sample(o.description)}</small>
            )}
          </span>
        </label>
      ))}
      {active.length > 0 && (
        <div className="ck-r-chosen" aria-live="polite">
          {items
            .filter((o) => o.allowed && active.includes(o.id))
            .map((o) => (
              <button
                type="button"
                key={o.id}
                aria-label={trUI.label("Remover " + o.label)}
                onClick={() => {
                  show("");
                  setIds(active.filter((id) => id !== o.id));
                }}
              >
                <Paperclip />
                {trUI.sample(o.label)}
                <X />
              </button>
            ))}
        </div>
      )}
      <button
        className="ck-r-primary"
        type="button"
        disabled={!active.length || (!sample && !onConfirm)}
        onClick={() => (sample ? show(stamp) : onConfirm?.(active))}
      >
        <Check />
        {trUI("Confirmar seleção")}
      </button>
      {sample && review === stamp && (
        <Empty>
          {trUI("Seleção conferida na simulação. Nenhum dado enviado.")}
        </Empty>
      )}
    </Tile>
  );
}
