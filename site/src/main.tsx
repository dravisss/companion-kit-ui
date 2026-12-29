import { LanguageSwitch, SiteLanguage, prepareLanguage } from "./language";
import { useKitCopy } from "@companion-kit/react";
import { TeamStyle } from "./team-design";
import { CodeStudy, SourceStudy } from "./results-study";
import {
  ContextPreview,
  ContextSample,
  contextCode,
  contextForms,
  useContextStudy,
} from "./context-sample";
import { FieldNotes, FieldPrompt } from "./field-notes";
import {
  EditorialComposer,
  EditorialSwarm,
  EditorialLibrary,
} from "./editorial-blocks";
import { SidebarSwitch, sidebarViews } from "./sidebar-switch";
import { Compare } from "./compare";
import { SurfaceLab } from "./surface-lab";
import { Experiences } from "./experiences";
import { Stage, themes, type Theme } from "./stage";
import { PickerDemo, pickerNames } from "./picker-demo";
import { Builder } from "./builder";
import { API } from "./api";
import { Guide } from "./guide";
import { createRoot } from "react-dom/client";
import {
  lazy,
  Suspense,
  useState,
  useEffect,
  useRef,
  type ComponentType,
} from "react";
import * as kit from "@companion-kit/react";
import {
  ArrowLeftRight,
  ArrowRight,
  ArrowUpRight,
  Blocks,
  Box,
  BookOpen,
  GalleryHorizontalEnd,
  UsersRound,
  Spline,
  Check,
  ChevronRight,
  Copy,
  FileStack,
  GitFork,
  Grid2x2,
  Layers,
  Menu,
  MessagesSquare,
  Mic,
  PanelLeft,
  PanelRight,
  Search,
  ShieldCheck,
  SlidersHorizontal,
  Sprout,
  X,
  ClipboardList,
} from "lucide-react";
import descriptions from "./descriptions.json";
import base from "../../coverage/components.json";
import extensions from "./extensions.json";
import {
  Extension,
  extensionCode,
  defaultForm,
  extensionExamples,
} from "./extensions";
const Gestures = lazy(() => import("./gestures"));
import { TeamLinks } from "./team-links";
const TeamLab = lazy(() => import("./team-lab"));
const TeamDemo = lazy(() => import("./team-demo"));
const Demos = lazy(() => import("./demos"));
const catalog = [...base, ...extensions];
import "@fontsource-variable/dm-sans/standard.css";
import "@fontsource-variable/bricolage-grotesque/standard.css";
import "./site.css";
import "./folio.css";
import "./catalog.css";
import { Gallery } from "./gallery";
import { Cover, Insignia } from "./cover";
const groups = [
  ["Characters", "Personagens", Sprout],
  ["Surfaces", "Superfícies", PanelRight],
  ["Bots", "Bots persistentes", UsersRound],
  ["Sidebars", "Sidebars", PanelLeft],
  ["Conversation", "Conversas", MessagesSquare],
  ["Realtime", "Tempo real", Mic],
  ["Orchestration", "Orquestração", GitFork],
  ["Missions", "Missões", ClipboardList],
  ["Artifacts", "Artefatos", FileStack],
  ["Governance", "Governança", ShieldCheck],
] as const;
const pages = [
  ["", "Visão geral", Grid2x2],
  ["biblioteca", "Componentes", Box],
  ["blocos", "Blocos", Blocks],
  ["demos", "Demos", GalleryHorizontalEnd],
  ["experiencias", "Experiências", Layers],
  ["gestos", "Gestos", Spline],
  ["comparar", "Comparar", ArrowLeftRight],
  ["builder", "Configurador", SlidersHorizontal],
  ["guia", "Documentação", BookOpen],
] as const;
const describe = (c: Entry) =>
  (descriptions as Record<string, string>)[c.slug] ?? c.test;
const registry = kit as unknown as Record<
  string,
  ComponentType<Record<string, string | boolean>>
>;
const symbol = (name: string) =>
  name === "Human-in-the-loop" ? "HumanInTheLoop" : name.replaceAll(" ", "");
const family = (key: string) => groups.find((x) => x[0] === key)?.[1] ?? key;
const names = [
  "Floating Companion",
  "Live Companion",
  "Mission Control",
  "Agent Workspace",
  "Agent Composer",
  "Agent Swarm",
  "Conversation Navigator",
  "Artifact Library",
];
const blocks = names.map((name, i) => ({
  name,
  slug: "bloco-" + name.toLowerCase().replaceAll(" ", "-"),
  family: "Blocos",
  test: [
    "Converse enquanto trabalha no aplicativo.",
    "Controle a voz sem interromper o trabalho.",
    "Acompanhe tarefas, decisões e entregas.",
    "Investigue conversas e arquivos lado a lado.",
    "Escolha um trecho da revista Deriva e prepare um pedido de revisão.",
    "Acompanhe a edição da revista e resolva um bloqueio da revisão.",
    "Crie e recupere conversas.",
    "Confira as provas da revista e procure a capa no acervo do workspace.",
  ][i],
}));
type Entry = (typeof blocks)[number];
const all: Entry[] = [...catalog, ...blocks];
function CopyCode({
  children,
  language,
}: {
  children: string;
  language?: string;
}) {
  const trUI = useKitCopy();
  if (trUI.language === "en" && children.startsWith("import ")) {
    children = children.replace(/"(Trecho|Documento|Conversar|Compare os relatos das duas equipes\.|Revisão|Abertura da matéria|Aprovar|Quatro famílias partiram às 6h40\.|Saíram do cais às 6h40\.|Saíram às 6h40\.|Pesquisar)"/g, (_, key) => JSON.stringify(trUI(key)));
  }
  const [done, set] = useState(""),
    pre = useRef<HTMLPreElement>(null);
  return (
    <div className="snippet">
      {language && (
        <span className="snippet-language">{trUI.sample(language)}</span>
      )}
      <pre ref={pre} tabIndex={language ? 0 : undefined}>
        {children}
      </pre>
      <button
        onClick={async () => {
          try {
            await navigator.clipboard.writeText(children);
            set("Copiado");
          } catch {
            getSelection()?.selectAllChildren(pre.current!);
            set("Use ⌘/Ctrl+C");
          }
          setTimeout(() => set(""), 2500);
        }}
        aria-label={trUI.label(done || "Copiar código")}
        aria-live="polite"
      >
        {done ? (
          <>
            <Check size={15} />
            {trUI.sample(done)}
          </>
        ) : (
          <Copy size={16} />
        )}
      </button>
    </div>
  );
}
const editorialExamples: Record<string, string> = {
  "bloco-agent-composer": "EditorialComposer",
  "bloco-agent-swarm": "EditorialSwarm",
  "bloco-artifact-library": "EditorialLibrary",
};
function EditorialSources({
  name,
  theme,
  attrs,
}: {
  name: string;
  theme: Theme;
  attrs: string;
}) {
  const trUI = useKitCopy();
  const [files, load] = useState<string[]>();
  async function fetchSources() {
    load(undefined);
    try {
      const [tsx, css] = await Promise.all([
        import("./editorial-blocks.tsx?raw"),
        import("./editorial-blocks.css?raw"),
      ]);
      load([tsx.default, css.default]);
    } catch {
      load([]);
    }
  }
  return (
    <details
      className="sources ed-source"
      onToggle={(e) => {
        if (e.currentTarget.open && !files) void fetchSources();
      }}
    >
      <summary>{trUI("Copiar a composição da revista Deriva")}</summary>
      <p>
        {trUI(
          "Salve os dois arquivos na mesma pasta do exemplo. As ilustrações estão no TSX e os ícones usam lucide-react.",
        )}
      </p>
      <CopyCode>{`import { CompanionTheme } from "@companion-kit/react"
import "@companion-kit/react/styles.css"
import { ${name} } from "./editorial-blocks"

export function Deriva() {
  return (
    <CompanionTheme theme="${theme.toLowerCase()}">
      <${name}${attrs} />
    </CompanionTheme>
  )
}`}</CopyCode>
      {!files ? (
        <p role="status">{trUI("Carregando arquivos…")}</p>
      ) : files.length === 0 ? (
        <button onClick={fetchSources}>
          {trUI("Tentar carregar os arquivos novamente")}
        </button>
      ) : (
        files.map((file, i) => (
          <div key={i}>
            <h3>
              {trUI("editorial-blocks.")}
              {trUI.label(i ? "css" : "tsx")}
            </h3>
            <CopyCode>{trUI.sample(file)}</CopyCode>
          </div>
        ))
      )}
    </details>
  );
}
// Only the gallery opts into sample data.
const standalonePieces = new Set([
  "Mascot Avatar", "Mascot Playground", "Presence Dock", "Context Indicator",
  "Context Controls", "Workspace Sidebar", "Artifact Diff", "Bot Decision",
]);
const demoPieces = new Set(all.map(item => item.name).filter(name => !standalonePieces.has(name)));
function renderPiece(
  name: string,
  props: Record<string, string | boolean> = {},
) {
  if (name === "Code Preview") return <CodeStudy {...props} />;
  if (name === "Sources Panel") return <SourceStudy {...props} />;
  if (name === "Workspace Sidebar") return <kit.WorkspaceSidebarDemo />;
  if (name === "Artifact Diff") return <kit.ArtifactDiffDemo />;
  if (name === "Bot Decision") return <kit.BotDecisionDemo />;
  const C = registry[symbol(name)];
  return C ? <C {...(demoPieces.has(name) ? { demo: true } : {})} {...props} /> : <p>Exemplo em preparação.</p>;
}
const aliases: Record<string, string> = {
  "undo-action": "desfazer ação agente reversão restaurar refazer",
  "dependency-map":
    "dependências entre tarefas bloqueios pré-requisitos grafo tarefas",
  "context-indicator":
    "indicador de contexto acompanhar foco arquivo página seleção",
  "context-inspector":
    "inspetor contexto dados compartilhados conferir seleção privacidade remover",
  "context-controls":
    "controles contexto fixar pausar retomar acompanhar privacidade restaurar",
  "context-meter": "janela de contexto tokens uso limite capacidade",
  "message-revision": "editar mensagem reenviar versões reformular",
  "response-comparison":
    "comparar respostas alternativas duas versões escolher",
  "companion-hud": "hud overlay presença visor flutuante",
  "presence-dock": "mascote pet ancorar atalhos",
  "approval-card": "aprovacao decisao aprovador",
  "model-selector": "modelo selecionar seletor",
  "agent-mention": "agente mencionar",
  "tool-picker": "ferramenta seletor",
  "skill-picker": "habilidade skill seletor",
  "agent-composer": "mensagem entrada escrever prompt",
  "procedural-mascot": "mascote pet",
  "task-list": "tarefas lista tasks",
  "mission-map":
    "subagentes subagente agentes paralelos árvore organograma tasks tarefas organização hierarquia mapa goal meta objetivo missão quadro kanban",
  "goal-card": "objetivo meta metas goals progresso missão tarefas critérios",
  "clarification-card": "esclarecimento perguntar pergunta dúvida contexto",
  "recovery-card": "erro falha recuperar retomar repetir reconectar",
  "subagent-list": "subagentes subagente agentes delegação",
  "subagent-card": "subagentes subagente agente",
  "delegation-tree": "árvore subagentes delegação",
  "agent-swarm": "subagentes agentes paralelos equipe",
  "bloco-agent-swarm": "subagentes agentes paralelos equipe",
  "bloco-mission-control": "missões tarefas subagentes objetivo goal",
  "bloco-agent-workspace": "área de trabalho conversa",
};
const norm = (t: string) =>
  t
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[\s_-]+/g, "");
function Library({
  filter,
  block = false,
}: {
  filter: string;
  block?: boolean;
}) {
  const trUI = useKitCopy();
  const key = "ck-search-" + (block ? "blocks" : filter);
  const input = useRef<HTMLInputElement>(null);
  const [q, set] = useState(() => {
    try {
      return sessionStorage.getItem(key) ?? "";
    } catch {
      return "";
    }
  });
  function search(value: string) {
    set(value);
    try {
      sessionStorage.setItem(key, value);
    } catch {
      /* Session persistence is optional. */
    }
  }
  const list = (block ? blocks : catalog).filter(
    (c) =>
      (!filter || c.family === filter) &&
      q
        .split(/\s+/)
        .every((term) =>
          norm(
            [
              c.name,
              family(c.family),
              c.family === "Realtime"
                ? "voz voice áudio audio microfone fala escuta"
                : "",
              describe(c),
              trUI(describe(c)),
              trUI(family(c.family)),
              c.test,
              aliases[c.slug] ?? "",
            ].join(" "),
          ).includes(norm(term)),
        ),
  );
  return (
    <>
      <h1>{trUI.label(block ? "Blocos" : family(filter) || "Componentes")}</h1>
      <p className="collection-lead">
        {trUI.label(
          block
            ? "Composições prontas para testar no navegador e adaptar ao seu projeto."
            : filter
              ? "Abra uma peça para comparar estados, temas e exemplos de uso."
              : "Busque pelo que precisa fazer. Use o olho para ver a prévia e trocar o tema.",
        )}
      </p>
      <label className="finder">
        <Search size={19} />
        <input
          ref={input}
          type="search"
          aria-label={trUI("Pesquisar biblioteca")}
          placeholder={trUI("Buscar por nome ou tarefa")}
          value={q}
          onChange={(e) => search(e.target.value)}
          onKeyDown={(e) => {
            if (
              e.key === "Enter" &&
              !e.nativeEvent.isComposing &&
              list.length === 1
            ) {
              document
                .querySelector<HTMLAnchorElement>(".entries .gallery-entry a")
                ?.click();
            }
          }}
        />
        <small role="status" aria-atomic="true">
          {list.length}
          <span className="catalog-sr">
            {trUI.label(list.length === 1 ? " resultado" : " resultados")}
          </span>
        </small>
      </label>
      {!filter && !q && !block && (
        <div className="collection-paths">
          <a href="#demos/redacao/coordenar">
            {trUI("Ver bots em equipe")} <ArrowUpRight size={15} />
          </a>
          <a href="#experiencias">
            {trUI("Testar em aplicativos")} <ArrowUpRight size={15} />
          </a>
        </div>
      )}
      {filter === "Bots" && !q && <TeamLinks />}
      <Gallery
        key={q}
        list={list}
        family={family}
        describe={describe}
        render={(c) =>
          contextForms[c.slug] ? (
            <ContextPreview slug={c.slug} />
          ) : c.slug === "bloco-floating-companion" ? (
            <kit.FloatingCompanion demo
              host={<FieldNotes />}
              emptyContent={<FieldPrompt />}
            />
          ) : c.slug === "bloco-agent-composer" ? (
            <EditorialComposer density="comfortable" />
          ) : c.slug === "bloco-agent-swarm" ? (
            <EditorialSwarm />
          ) : c.slug === "bloco-artifact-library" ? (
            <EditorialLibrary />
          ) : extensionCode[c.slug] ? (
            <Extension slug={c.slug} />
          ) : c.family === "Surfaces" ? (
            <SurfaceLab name={c.name} />
          ) : (
            renderPiece(
              c.name,
              pickerNames.includes(c.name) && c.name !== "Agent Composer"
                ? { variant: "inline" }
                : {},
            )
          )
        }
      />
      {!list.length && (
        <div className="catalog-empty">
          <h2>{trUI("Nenhum resultado")}</h2>
          <p>{trUI("Tente outro termo ou remova o filtro.")}</p>
          <button
            onClick={() => {
              search("");
              input.current?.focus();
            }}
          >
            {trUI("Limpar busca")}
          </button>
          {(filter || block) && (
            <a href="#biblioteca">{trUI("Ver todas as famílias")}</a>
          )}
        </div>
      )}
    </>
  );
}
const examples: Record<string, [string, string, string][]> = {
  "bloco-agent-composer": [
    ["document", "Documento", "Compare duas aberturas da reportagem."],
  ],
  "bloco-agent-swarm": [
    ["projects", "Projetos", "Inspecione a fila de trabalho da equipe."],
  ],
  "bloco-artifact-library": [
    ["studio", "Estúdio", "Explore uma composição e suas variações."],
  ],
  "undo-action": [
    ["studio", "Estúdio", "Varie o cartaz e desfaça a mudança."],
    ["document", "Documento", "Aplique uma abertura e recupere a original."],
  ],
  "response-comparison": [
    ["document", "Documento", "Compare duas aberturas para a reportagem."],
    [
      "knowledge",
      "Conhecimento",
      "Escolha a pergunta para o próximo encontro.",
    ],
  ],
  "message-revision": [
    [
      "strategy",
      "Estratégia",
      "Envie uma pergunta sobre a ficha e edite a mensagem na conversa.",
    ],
    [
      "mobile",
      "Celular",
      "Revise uma pergunta sobre um compromisso na conversa.",
    ],
  ],
  "context-indicator": [
    ["ide", "Código", "Abra outro arquivo e acompanhe a linha em foco."],
    ["canvas", "Mapa", "Selecione um nó e confira o indicador."],
  ],
  "context-inspector": [
    [
      "document",
      "Documento",
      "Selecione uma frase e confira o trecho compartilhado.",
    ],
    [
      "strategy",
      "Estratégia",
      "Abra uma ficha e examine o contexto da próxima pergunta.",
    ],
  ],
  "context-controls": [
    ["projects", "Projetos", "Fixe o contexto e selecione outra tarefa."],
    [
      "studio",
      "Estúdio",
      "Pause o contexto, edite o cartaz e retome o acompanhamento.",
    ],
  ],
  "context-meter": [
    ["ide", "Código", "Adicione uma linha à instrução e confira a estimativa."],
    ["document", "Documento", "Selecione um trecho e use o contexto."],
  ],
  "dependency-map": [
    ["projects", "Projetos", "Abra as dependências e conclua uma etapa."],
    ["ide", "Código", "Abra o plano de testes e desbloqueie a revisão."],
  ],
};
const forms: Record<string, string[][]> = {
  ...contextForms,
  "bot-takeover": [
    ["full", "Pedido"],
    ["compact", "Faixa"],
    ["focus", "Em controle"],
  ],
  "bot-template-picker": [
    ["full", "Galeria"],
    ["compact", "Lista"],
    ["focus", "Funções"],
  ],
  "bot-resume-stack": [
    ["full", "Pendências"],
    ["compact", "Pilha"],
    ["focus", "Redistribuir"],
  ],
  "bot-directory": [
    ["full", "Equipe"],
    ["compact", "Lista"],
    ["focus", "Por habilidade"],
  ],
  "bot-creator": [
    ["full", "Editor"],
    ["compact", "Progressiva"],
    ["focus", "Bancada"],
  ],
  "bot-coordination": [
    ["full", "Equipe"],
    ["compact", "Bloqueio"],
    ["focus", "Decisão"],
  ],
  "bot-admin": [
    ["full", "Editar canal"],
    ["compact", "Duplicar perfil"],
    ["focus", "Arquivados"],
  ],
  "workspace-actions": [
    ["compact", "Menu"],
    ["full", "Painel"],
    ["focus", "Equipe"],
  ],
  "workspace-panel": [
    ["full", "Arquivos"],
    ["compact", "Leitura"],
    ["focus", "Comparação"],
  ],
  "workspace-sidebar": [
    ["groups", "Seções"],
    ["recent", "Recentes"],
    ["agents", "Por agente"],
    ["attention", "Pendências"],
    ["hybrid", "Fixados"],
    ["rail", "Avatares"],
  ],
  "bot-decision": [
    ["full", "Revisão"],
    ["compact", "Intervenção"],
    ["focus", "Comparação"],
  ],
  "artifact-diff": [
    ["full", "Comparar"],
    ["compact", "Alterações"],
    ["focus", "Editar"],
  ],
  "bot-workspace-nav": [
    ["full", "Recentes"],
    ["compact", "Seletor"],
    ["focus", "Por seção"],
  ],
  "bot-profile": [
    ["full", "Ficha"],
    ["compact", "Resumo"],
    ["focus", "Caderno"],
  ],
  "bot-presence": [
    ["full", "Atividade"],
    ["compact", "Indicador"],
    ["focus", "Por situação"],
  ],
  "bot-autonomy": [
    ["full", "Políticas"],
    ["compact", "Seletor"],
    ["focus", "Comparar"],
  ],
  "bot-conversation": [
    ["full", "Mensageiro"],
    ["compact", "Registro"],
    ["focus", "Destaques"],
  ],
  "bot-channels": [
    ["full", "Sala"],
    ["compact", "Registro"],
    ["focus", "Destaques"],
  ],
  "bot-inbox": [
    ["full", "Entrada"],
    ["compact", "Leitor"],
    ["focus", "Triagem"],
  ],
  "bot-handoff": [
    ["full", "Pedir parecer"],
    ["compact", "Transferir"],
    ["focus", "Interrompida"],
  ],
  "bot-routines": [
    ["full", "Agenda"],
    ["compact", "Próxima"],
    ["focus", "Por responsável"],
  ],
  "bot-memory": [
    ["full", "Caderno"],
    ["compact", "Busca"],
    ["focus", "Histórico"],
  ],
  "bot-rail": [
    ["full", "Lateral"],
    ["compact", "Faixa"],
    ["focus", "Grupos"],
  ],
  "bot-switcher": [
    ["full", "Busca"],
    ["compact", "Menu"],
    ["focus", "Atalhos"],
  ],
  "bot-conversation-list": [
    ["full", "Mensageiro"],
    ["compact", "Recentes"],
    ["focus", "Prioridades"],
  ],
  "bot-identity-card": [
    ["full", "Cartão"],
    ["compact", "Em linha"],
    ["focus", "Emblema"],
  ],
  "bot-connections": [
    ["full", "Catálogo"],
    ["compact", "Vinculados"],
    ["focus", "Por acesso"],
  ],
  "bot-assignment": [
    ["full", "Distribuir"],
    ["compact", "Seletor"],
    ["focus", "Por bot"],
  ],
  "bot-activity-stream": [
    ["full", "Linha do tempo"],
    ["compact", "Resumo"],
    ["focus", "Por bot"],
  ],
  "bot-work-queue": [
    ["full", "Lista"],
    ["compact", "Próxima"],
    ["focus", "Por etapa"],
  ],
  "bot-briefing": [
    ["full", "Retomada"],
    ["compact", "Pendências"],
    ["focus", "Por bot"],
  ],
  "bot-deliverables": [
    ["full", "Arquivo"],
    ["compact", "Leitor"],
    ["focus", "Estante"],
  ],
  "bot-collaboration": [
    ["full", "Sequência"],
    ["compact", "Etapa"],
    ["focus", "Equipe"],
  ],
  "bot-memory-capture": [
    ["full", "Revisão"],
    ["compact", "Sugestão"],
    ["focus", "Comparar"],
  ],
  "bot-permission-matrix": [
    ["full", "Matriz"],
    ["compact", "Por acesso"],
    ["focus", "Por ferramenta"],
  ],
  "bot-routine-timeline": [
    ["full", "Linha do tempo"],
    ["compact", "Próximo evento"],
    ["focus", "Por bot"],
  ],
  "bot-intervention": [
    ["full", "Controle"],
    ["compact", "Barra"],
    ["focus", "Redirecionar"],
  ],
  "bloco-agent-composer": [
    ["comfortable", "Espaçoso"],
    ["compact", "Compacto"],
  ],
  "undo-action": [
    ["receipt", "Recibo"],
    ["inline", "Em linha"],
  ],
  "context-meter": [
    ["bar", "Barra"],
    ["ring", "Anel"],
    ["compact", "Compacto"],
  ],
  "message-revision": [
    ["panel", "Painel"],
    ["inline", "Em linha"],
  ],
  "response-comparison": [
    ["columns", "Colunas"],
    ["stacked", "Pilha"],
  ],
};
function BotPiece({
  name,
  options,
  retry,
}: {
  name: string;
  options: Record<string, string | boolean>;
  retry: () => void;
}) {
  if (name === "Workspace Sidebar")
    return (
      <kit.WorkspaceSidebarDemo
        layout={options.presentation as kit.WorkspaceLayout}
        state={options.state as kit.BotBaseProps["state"]}
        onRetry={retry}
      />
    );
  if (name === "Bot Decision")
    return <kit.BotDecisionDemo {...options} onRetry={retry} />;
  if (name === "Artifact Diff")
    return <kit.ArtifactDiffDemo {...options} onRetry={retry} />;
  const Piece = kit[
    symbol(name) as keyof typeof kit
  ] as ComponentType<kit.BotBaseProps>;
  return <Piece demo {...options} onRetry={retry} />;
}
function galleryReturn() {
  try {
    const value = JSON.parse(sessionStorage.getItem("ck-return") ?? "null");
    if (
      value &&
      typeof value.slug === "string" &&
      /^[a-z0-9-]+$/.test(value.slug) &&
      typeof value.hash === "string" &&
      /^#(?:blocos|biblioteca|familia\/[A-Za-z]+)$/.test(value.hash)
    )
      return value;
  } catch {
    /* Storage is optional. */
  }
  return null;
}
function Detail({ entry: c }: { entry: Entry }) {
  const trUI = useKitCopy();
  const [theme, paint] = useState<Theme>("Minimal");
  const [settings, configure] = useState(defaultForm);
  const [view, setView] = useState<kit.MissionView>("tree");
  const [n, set] = useState(0),
    id = symbol(c.name),
    back = galleryReturn();
  const [depView, setDep] = useState<kit.DependencyPresentation>("graph");
  const results =
    (!examples[c.slug] && ["Artifacts", "Governance"].includes(c.family)) ||
    c.slug === "bloco-artifact-library";
  const context = !!contextForms[c.slug];
  const study = useContextStudy();
  const workspace = c.slug === "workspace-sidebar";
  const botPiece = c.family === "Bots" || workspace;
  const sidebar = c.family === "Sidebars" && !workspace;
  const [comparing, compare] = useState(
    () => (sidebar || botPiece) && location.hash.endsWith("/compare"),
  );
  const sidebarView = sidebarViews[c.slug.split("-")[0]];
  const [layout, organize] = useState<kit.SidebarLayout>();
  const [primary, setPrimary] = useState("primary");
  const modes = sidebar
    ? [
        ["compact", "Compacta"],
        ["detail", "Com prévias"],
      ]
    : (forms[c.slug] ??
      (results
        ? [
            ["card", "Cartão"],
            ["compact", "Compacto"],
            ["plain", "Sem moldura"],
          ]
        : c.family === "Realtime"
          ? [
              ["panel", "Painel"],
              ["inline", "Em linha"],
            ]
          : []));
  const [mode, selectMode] = useState(0);
  const [example, selectExample] = useState(0);
  const props: Record<string, string | boolean> = {};
  if (modes.length)
    props[
      c.slug === "bloco-agent-composer"
        ? "density"
        : sidebar || (forms[c.slug] && !context)
          ? "presentation"
          : "variant"
    ] = modes[mode][0];
  if (c.slug === "dependency-map") props.defaultPresentation = depView;
  if (botPiece) props.state = ["ready", "loading", "error", "empty"][example];
  else if (sidebar) {
    props.layout = layout ?? Object.keys(kit.sidebarLayouts[sidebarView])[0];
    props.state = ["ready", "loading", "error", "empty"][example];
  } else if (example === 3) props.empty = true;
  if (!sidebar && !botPiece && example === 1) props.loading = true;
  if (!sidebar && !botPiece && example === 2)
    props.loadError = "A conexão caiu. Tente novamente.";
  if (
    [
      "Agent Workspace",
      "Floating Companion",
      "Mission Control",
      "Conversation Navigator",
      "Live Companion",
    ].includes(c.name)
  )
    props.appearance = theme.toLowerCase();
  const attrs = Object.entries(props)
    .map(([k, v]) => (v === true ? " " + k : " " + k + "=" + JSON.stringify(v)))
    .join("");
  const controls = (
    <>
      {sidebar ? (
        <div
          className="live-pills"
          role="group"
          aria-label={trUI("Apresentação")}
        >
          <button
            aria-pressed={mode === 1}
            onClick={() => selectMode(mode === 1 ? 0 : 1)}
          >
            {trUI("Com prévias")}
          </button>
          <button aria-pressed={comparing} onClick={() => compare(!comparing)}>
            <ArrowLeftRight size={14} />
            {trUI("Comparar as 3")}
          </button>
        </div>
      ) : (
        modes.length > 0 && (
          <div
            className="live-pills"
            role="group"
            aria-label={trUI("Apresentação")}
          >
            {modes.map(([k, label], i) => (
              <button
                key={k}
                aria-pressed={mode === i}
                onClick={() => {
                  selectMode(i);
                  if (botPiece) compare(false);
                }}
              >
                {trUI.sample(label)}
              </button>
            ))}
          </div>
        )
      )}
      {botPiece && (
        <div className="live-pills">
          <button aria-pressed={comparing} onClick={() => compare(!comparing)}>
            <ArrowLeftRight size={14} />
            {trUI("Comparar as")} {modes.length}
          </button>
        </div>
      )}
      {context && study.controls}
      {(results || sidebar || botPiece) && (
        <div
          className="live-pills"
          role="group"
          aria-label={trUI("Estado da demonstração")}
        >
          {[
            "Pronto",
            "Carregando",
            "Erro",
            ...(botPiece || sidebar || c.slug === "approval-card"
              ? ["Vazio"]
              : []),
          ].map((label, i) => (
            <button
              key={label}
              aria-pressed={example === i}
              onClick={() => selectExample(i)}
            >
              {trUI.sample(label)}
            </button>
          ))}
        </div>
      )}
    </>
  );
  const peers: Record<string, string[]> = {
    "workspace-panel": ["artifact-diff", "artifact-viewer", "bot-decision"],
    "workspace-sidebar": [
      "bot-workspace-nav",
      "bot-sidebar",
      "bot-admin",
      "bot-inbox",
    ],
    "bot-workspace-nav": ["workspace-sidebar", "bot-sidebar", "bot-admin"],
    "bot-sidebar": [
      "workspace-sidebar",
      "bot-workspace-nav",
      "priority-sidebar",
    ],
    "bot-decision": ["artifact-diff", "bot-coordination", "bot-conversation"],
    "artifact-diff": ["bot-decision", "bot-coordination", "diff-viewer"],
    "bloco-agent-composer": [
      "agent-composer",
      "bloco-agent-swarm",
      "bloco-artifact-library",
    ],
    "bloco-agent-swarm": [
      "agent-swarm",
      "bloco-agent-composer",
      "bloco-artifact-library",
    ],
    "bloco-artifact-library": [
      "artifact-library",
      "bloco-agent-composer",
      "bloco-agent-swarm",
    ],
    "dependency-map": [
      "mission-map",
      "goal-card",
      "execution-plan",
      "task-list",
    ],
    "message-revision": [
      "message-thread",
      "response-comparison",
      "agent-composer",
      "conversation-branch",
    ],
    "context-indicator": [
      "context-inspector",
      "context-controls",
      "companion-hud",
      "presence-dock",
    ],
    "context-inspector": [
      "context-indicator",
      "context-controls",
      "context-meter",
      "context-attachments",
    ],
    "context-controls": [
      "context-indicator",
      "context-inspector",
      "context-meter",
      "agent-composer",
    ],
    "context-meter": [
      "context-inspector",
      "execution-budget",
      "cost-tracker",
      "context-attachments",
    ],
    "response-comparison": [
      "message-revision",
      "undo-action",
      "diff-viewer",
      "clarification-card",
    ],
    "undo-action": [
      "response-comparison",
      "audit-timeline",
      "checkpoint",
      "recovery-card",
    ],
    "mission-map": [
      "goal-card",
      "bloco-mission-control",
      "agent-swarm",
      "task-list",
    ],
    "goal-card": ["mission-map", "execution-plan", "task-list", "checkpoint"],
    "companion-hud": [
      "presence-dock",
      "live-voice-panel",
      "bloco-agent-workspace",
      "microphone-control",
    ],
    "presence-dock": [
      "companion-hud",
      "mascot-playground",
      "contextual-popover",
      "compact-companion-popover",
    ],
    "clarification-card": [
      "approval-card",
      "human-in-the-loop",
      "agent-composer",
      "recovery-card",
    ],
    "recovery-card": [
      "checkpoint",
      "clarification-card",
      "tool-call-card",
      "execution-timeline",
    ],
  };
  const related =
    peers[c.slug]
      ?.map((slug) => all.find((x) => x.slug === slug)!)
      .filter(Boolean) ??
    all.filter((x) => x.family === c.family && x !== c).slice(0, 4);
  const link =
    back?.slug === c.slug
      ? back.hash
      : c.family === "Blocos"
        ? "#blocos"
        : "#familia/" + c.family;
  return (
    <>
      <a className="back" href={link}>
        ← {trUI.sample(family(c.family))}
      </a>
      <h1>{c.name}</h1>
      <p className="lead">{trUI.sample(describe(c))}</p>
      {pickerNames.includes(c.name) && c.family !== "Blocos" ? (
        <PickerDemo name={c.name} Code={CopyCode} />
      ) : (
        <Stage
          theme={theme}
          paint={paint}
          controls={controls}
          reset={() => {
            set(n + 1);
            selectExample(0);
            if (context) study.reset();
            selectMode(0);
            configure(defaultForm);
            setView("tree");
            setDep("graph");
            organize(undefined);
            setPrimary("primary");
            compare(false);
          }}
        >
          <div
            className="sample"
            data-workspace={workspace || undefined}
            data-group={c.family}
            data-compare={comparing || undefined}
            key={n}
          >
            {sidebar && !comparing && (
              <SidebarSwitch
                view={sidebarView}
                value={layout}
                change={organize}
              />
            )}
            {sidebar ? (
              <div className="kit-arrangements">
                {Object.entries(kit.sidebarLayouts[sidebarView])
                  .filter(([key]) => comparing || props.layout === key)
                  .map(([key, label]) => (
                    <div
                      className="kit-arrangement"
                      key={
                        key === props.layout
                          ? primary
                          : primary === "preview-" + key
                            ? "primary"
                            : "preview-" + key
                      }
                    >
                      {comparing && (
                        <button
                          className="kit-pick-layout"
                          title={trUI.label("Usar " + label)}
                          aria-pressed={props.layout === key}
                          onClick={() => {
                            if (key !== props.layout)
                              setPrimary("preview-" + key);
                            organize(key as kit.SidebarLayout);
                            compare(false);
                          }}
                        >
                          {trUI.sample(label)}
                          <ArrowUpRight size={14} />
                        </button>
                      )}
                      {renderPiece(c.name, { ...props, layout: key })}
                    </div>
                  ))}
              </div>
            ) : botPiece ? (
              <div className="kit-arrangements">
                {modes.map(
                  ([presentation, label], i) =>
                    (comparing || mode === i) && (
                      <div className="kit-arrangement" key={presentation}>
                        {comparing && (
                          <button
                            className="kit-pick-layout"
                            aria-pressed={i === mode}
                            onClick={() => {
                              selectMode(i);
                              compare(false);
                            }}
                          >
                            {trUI.sample(label)}
                            <ArrowUpRight size={15} />
                          </button>
                        )}
                        <BotPiece
                          name={c.name}
                          options={{ ...props, presentation }}
                          retry={() => selectExample(0)}
                        />
                      </div>
                    ),
                )}
              </div>
            ) : context ? (
              <ContextSample
                slug={c.slug}
                variant={modes[mode][0]}
                study={study}
              />
            ) : extensionCode[c.slug] ? (
              <Extension
                slug={c.slug}
                settings={settings}
                onSettingsChange={configure}
              />
            ) : c.slug === "dependency-map" ? (
              <kit.DependencyMap demo
                presentation={depView}
                onPresentationChange={setDep}
              />
            ) : c.slug === "mission-map" ? (
              <kit.MissionMap demo view={view} onViewChange={setView} />
            ) : c.slug === "bloco-floating-companion" ? (
              <kit.FloatingCompanion demo
                appearance={
                  theme.toLowerCase() as kit.CompanionProps["appearance"]
                }
                host={<FieldNotes />}
                emptyContent={<FieldPrompt />}
              />
            ) : c.slug === "bloco-agent-composer" ? (
              <EditorialComposer
                density={mode === 1 ? "compact" : "comfortable"}
              />
            ) : c.slug === "bloco-agent-swarm" ? (
              <EditorialSwarm />
            ) : c.slug === "bloco-artifact-library" ? (
              <EditorialLibrary
                variant={
                  ["card", "compact", "plain"][
                    mode
                  ] as kit.ResultPresentation["variant"]
                }
                loading={example === 1}
                loadError={
                  example === 2 ? "A conexão caiu. Tente novamente." : undefined
                }
                onRetry={() => selectExample(0)}
              />
            ) : c.family === "Surfaces" ? (
              <SurfaceLab name={c.name} />
            ) : (
              renderPiece(c.name, props)
            )}
          </div>
        </Stage>
      )}
      {c.family !== "Blocos" && (
        <p>
          <b>{trUI("Experimente")}</b> · {trUI.sample(c.test)}
        </p>
      )}
      {c.slug === "context-inspector" && (
        <details className="sources ctx-manual">
          <summary>{trUI("Escolher referências manualmente")}</summary>
          <p>
            {trUI(
              "Para pedir confirmação antes de incluir uma fonte, use a versão sem",
            )}{" "}
            <code>mode</code>. Marque um ou mais itens e confirme a seleção.
          </p>
          <kit.ContextInspector demo key={n} />
        </details>
      )}
      {["bot-workspace-nav", "bot-sidebar"].includes(c.slug) && (
        <a className="back" href="#workspace-sidebar">
          {trUI("Organizar a barra completa do Atlas e Deriva")}{" "}
          <ArrowUpRight size={14} />
        </a>
      )}
      {workspace && (
        <div className="ck-workspace-try">
          <a
            href={
              "#demos/lancamento/comparar/analise/" +
              modes[mode][0] +
              ".lanes.bubbles.full"
            }
          >
            {trUI("Comparar")} {trUI.sample(modes[mode][1])} {trUI("no Atlas")}{" "}
            <ArrowUpRight size={14} />
          </a>
          <a
            href={
              "#demos/redacao/comparar/bloqueio/" +
              modes[mode][0] +
              ".presence.stream.line"
            }
          >
            {trUI("Comparar")} {trUI.sample(modes[mode][1])} {trUI("no Deriva")}{" "}
            <ArrowUpRight size={14} />
          </a>
        </div>
      )}
      {botPiece ? (
        <TeamLinks />
      ) : sidebar ? (
        <div className="applied-examples">
          {[
            ["projects", "Projetos"],
            ["ide", "Código"],
            ["document", "Documento"],
          ].map(([app, label]) => (
            <a
              key={app}
              href={
                "#experiencias/" +
                app +
                "/" +
                c.slug.split("-")[0] +
                "/" +
                props.layout +
                "/" +
                props.presentation
              }
            >
              <span>
                <strong>{trUI.sample(label)}</strong>
                {trUI("Experimentar nesta aplicação")}
              </span>
              <ArrowUpRight size={16} />
            </a>
          ))}
        </div>
      ) : examples[c.slug] ? (
        <div className="applied-examples">
          {examples[c.slug].map(([key, label, description]) => (
            <a key={key} href={"#experiencias/" + key}>
              <span>
                <strong>{trUI.sample(label)}</strong>
                {trUI.sample(description)}
              </span>
              <ArrowUpRight size={16} />
            </a>
          ))}
        </div>
      ) : (
        <a
          className="kit-jump"
          href={
            "#experiencias/" +
            ((
              {
                Surfaces: "canvas",
                Conversation: "document",
                Missions: "projects",
                Realtime: "mobile",
                Orchestration: "ide",
                Artifacts: "studio",
                Governance: "strategy",
              } as Record<string, string>
            )[c.family] ?? "strategy")
          }
        >
          {trUI("Testar no contexto de um app")} <ArrowUpRight size={15} />
        </a>
      )}
      <h2>{trUI("Usar em React")}</h2>
      <CopyCode>
        {workspace
          ? `import { WorkspaceSidebar } from "@companion-kit/react"
import "@companion-kit/react/styles.css"

export function Example() {
  return <WorkspaceSidebar initialLayout="${modes[mode][0]}" />
}`
          : c.slug === "artifact-diff"
            ? `import { ArtifactDiff } from "@companion-kit/react"
import "@companion-kit/react/styles.css"

export function Example() {
  return <ArtifactDiff
    previous={{ name: "v1", content: "Saíram do cais às 6h40." }}
    current={{ name: "v2", content: "Saíram às 6h40." }}${mode === 1 ? " compact" : ""}
  />
}`
            : c.slug === "bot-decision"
              ? `import { BotDecision } from "@companion-kit/react"
import "@companion-kit/react/styles.css"

export function Example({ approve }: { approve: () => void }) {
  return <BotDecision title="Abertura da matéria" primaryLabel="Aprovar"
    detail="Quatro famílias partiram às 6h40." onAccept={approve} />
}`
              : context
                ? contextCode(id, modes[mode][0])
                : (extensionExamples(settings)[c.slug] ??
                  "import { " +
                    id +
                    ' } from "@companion-kit/react"\nimport "@companion-kit/react/styles.css"\n\nexport function Example() {\n  return <' +
                    id +
                    (demoPieces.has(c.name) ? " demo" : "") +
                    (c.slug === "mission-map"
                      ? ' defaultView="' + view + '"'
                      : attrs) +
                    " />\n}")}
      </CopyCode>
      <p>
        {trUI.label(
          workspace
            ? "Para organizar, passe organization, onOrganizationChange, onCreateChannel, onRenameBot e onManage. WorkspaceSidebarDemo inclui um exemplo interativo."
            : ["bot-decision", "artifact-diff"].includes(c.slug)
              ? "O aplicativo controla o conteúdo e aplica as decisões."
              : context
                ? "O aplicativo fornece os dados e aplica as escolhas no envio. Pausar exclui o contexto da página das próximas mensagens e preserva o histórico."
                : c.slug === "presence-dock"
                  ? "Forneça a ação de abrir a conversa."
                  : demoPieces.has(c.name)
                    ? "A propriedade demo ativa os dados locais deste exemplo."
                    : "O aplicativo fornece os dados e as ações disponíveis.",
        )}{" "}
        {context && (
          <>
            <a href={import.meta.env.BASE_URL + (trUI.language === "en" ? "en/" : "") + "recipes/context.md"}>{trUI("Guia de contexto")}</a>
            {trUI.label(" · ")}
          </>
        )}
        <a href="#guia">{trUI("Instalação e dependências")}</a>
      </p>
      {editorialExamples[c.slug] && (
        <EditorialSources
          name={editorialExamples[c.slug]}
          theme={theme}
          attrs={attrs}
        />
      )}
      {c.name === "Approval Card" && (
        <a className="back" href="#bloco-mission-control">
          {trUI("Explorar no Mission Control →")}
        </a>
      )}
      {(!pickerNames.includes(c.name) || c.family === "Blocos") && (
        <details className="sources">
          <summary>
            {trUI("Tokens do tema")} {trUI.sample(theme)}
          </summary>
          <CopyCode>
            {".meu-companion {\n" +
              Object.entries(themes[theme])
                .map(([k, v]) => "  " + k + ": " + v + ";")
                .join("\n") +
              "\n}"}
          </CopyCode>
        </details>
      )}
      <API slug={c.slug} Code={CopyCode} />
      <h2>
        {trUI.label(peers[c.slug] ? "Peças relacionadas" : "Na mesma família")}
      </h2>
      <div className="actions">
        {related.map((x) => (
          <a href={"#" + x.slug} key={x.slug}>
            {trUI.sample(x.name)}
          </a>
        ))}
      </div>
    </>
  );
}
function App() {
  const trUI = useKitCopy();
  const [route, go] = useState(location.hash.slice(1)),
    [open, toggle] = useState(false);
  const path = route === "instalacao" ? "guia" : route;
  const searchRequested = useRef(false);
  const opener = useRef<HTMLButtonElement>(null);
  const menu = useRef<HTMLElement>(null);
  function dismissMenu() {
    toggle(false);
    requestAnimationFrame(() => opener.current?.focus());
  }
  function searchLibrary() {
    if (path === "biblioteca") {
      document.querySelector<HTMLInputElement>(".finder input")?.select();
      document.querySelector<HTMLInputElement>(".finder input")?.focus();
    } else {
      searchRequested.current = true;
      location.hash = "biblioteca";
    }
  }
  useEffect(() => {
    function shortcut(e: KeyboardEvent) {
      if (
        !document.querySelector(".site > main .bar") ||
        !(e.target instanceof Element)
      )
        return;
      if (
        !open &&
        e.key === "/" &&
        !e.ctrlKey &&
        !e.metaKey &&
        !e.altKey &&
        !e.defaultPrevented &&
        !(e.target as Element).closest(
          "input,textarea,[contenteditable],[role=textbox],dialog,[popover]",
        )
      ) {
        e.preventDefault();
        searchLibrary();
      }
    }
    document.addEventListener("keydown", shortcut);
    return () => document.removeEventListener("keydown", shortcut);
  }, [path, open]);
  useEffect(() => {
    if (!open) return;
    const view = matchMedia("(max-width:950px)");
    const changed = () => {
      if (!view.matches) toggle(false);
    };
    view.addEventListener("change", changed);
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    menu.current
      ?.querySelector<HTMLElement>("a[aria-current],.menu-dismiss")
      ?.focus();
    return () => {
      view.removeEventListener("change", changed);
      document.body.style.overflow = previous;
    };
  }, [open]);
  useEffect(() => {
    const fn = () => {
      go(location.hash.slice(1));
      toggle(false);
    };
    window.addEventListener("hashchange", fn);
    return () => window.removeEventListener("hashchange", fn);
  }, []);
  const entry = all.find(
      (x) =>
        x.slug === path ||
        (["Bots", "Sidebars"].includes(x.family) &&
          path === x.slug + "/compare"),
    ),
    filter = path.startsWith("familia/") ? path.split("/")[1] : "";
  const title =
    entry?.name ||
    family(filter) ||
    pages.find((x) => x[0] === path.split("/")[0])?.[1] ||
    "Companion Kit";
  useEffect(() => {
    document.title = !path
      ? trUI("Companion Kit · Interfaces React para agentes de IA")
      : path.startsWith("demos/lancamento")
        ? "Atlas · Companion Kit"
        : path.startsWith("demos/redacao")
          ? "Deriva · Companion Kit"
          : title === "Companion Kit"
            ? title
            : trUI(title) + " · Companion Kit";
  }, [path, title, trUI]);
  useEffect(() => {
    if (searchRequested.current && path === "biblioteca") {
      searchRequested.current = false;
      scrollTo(0, 0);
      searchLibrary();
      return;
    }
    const prev = galleryReturn();
    if (prev?.hash === location.hash) {
      document
        .querySelector<HTMLAnchorElement>(
          '.entries a[href="#' + prev.slug + '"]',
        )
        ?.focus({ preventScroll: true });
      scrollTo(0, prev.top);
    } else scrollTo(0, 0);
  }, [path]);
  if (!path) return <Cover />;
  if (
    path === "studio-preview" ||
    /^demos\/(redacao|lancamento)\/(playground|comparar)(\/|$)/.test(path)
  )
    return (
      <Suspense fallback={<p role="status">{trUI("Abrindo playground…")}</p>}>
        <TeamLab key={path} path={path} />
      </Suspense>
    );
  const team =
    /^demos\/(redacao|lancamento)(?:\/(?:visita|plantao|equipe|coordenar))?(?:\/estilo\/([a-z.]+))?(?:\/(30|100))?$/.exec(
      path,
    );
  if (team)
    return (
      <Suspense fallback={<p role="status">{trUI("Abrindo equipe…")}</p>}>
        <TeamStyle launch={team[1] === "lancamento"} code={team[2]}>
          <TeamDemo
            playground={
              <a
                className="team-lab-entry"
                href={
                  "#demos/" +
                  team[1] +
                  "/playground" +
                  (team[2] || team[3]
                    ? "/distribuir" +
                      (team[2] ? "/" + team[2] : "") +
                      (team[3] ? "/" + team[3] : "")
                    : "")
                }
                title={trUI("Abrir playground")}
                aria-label={trUI("Abrir playground")}
              >
                <SlidersHorizontal size={15} />
                <span>{trUI("Playground")}</span>
              </a>
            }
            key={path}
            size={team[3] === "100" ? 100 : team[3] === "30" ? 30 : 0}
            coordinated={path.includes("/coordenar")}
            guided={path.endsWith("/visita")}
            shift={path.includes("/plantao")}
            setup={path.endsWith("/equipe")}
            launch={team[1] === "lancamento"}
          />
        </TeamStyle>
      </Suspense>
    );
  if (["demos", "estudos"].includes(path.split("/")[0]))
    return (
      <Suspense fallback={<p role="status">{trUI("Abrindo demos…")}</p>}>
        <Demos
          study={path.startsWith("estudos/")}
          key={path}
          slug={path.split("/")[1]}
        />
      </Suspense>
    );
  if (path.split("/")[0] === "experiencias")
    return (
      <Experiences initial={path.split("/")[2]} slug={path.split("/")[1]} />
    );
  return (
    <div
      className="site"
      onKeyDown={(e) => {
        if (open && e.key === "Escape") dismissMenu();
        if (open && e.key === "Tab" && menu.current) {
          const links = menu.current.querySelectorAll<HTMLElement>("a,button");
          if (e.shiftKey && document.activeElement === links[0]) {
            e.preventDefault();
            links[links.length - 1].focus();
          } else if (
            !e.shiftKey &&
            document.activeElement === links[links.length - 1]
          ) {
            e.preventDefault();
            links[0].focus();
          }
        }
      }}
    >
      <aside
        id="catalog-menu"
        ref={menu}
        className={open ? "open" : ""}
        aria-label={trUI("Biblioteca")}
        onClick={(event) => {
          if ((event.target as Element).closest("a")) toggle(false);
        }}
      >
        <button
          type="button"
          aria-label={trUI("Fechar menu")}
          className="menu-dismiss"
          onClick={dismissMenu}
        >
          <X size={18} />
        </button>
        <a className="brand" href="#">
          <Insignia />
          {trUI("Companion Kit")}
        </a>
        <nav aria-label={trUI("Páginas e famílias")}>
          {pages.map(([href, name, Icon]) => (
            <a
              key={name}
              aria-current={path === href ? "page" : undefined}
              href={"#" + href}
            >
              <Icon />
              {trUI.sample(name)}
            </a>
          ))}
          <h3>{trUI("Famílias")}</h3>
          {groups.map(([key, name, Icon]) => (
            <a
              href={"#familia/" + key}
              aria-current={
                filter === key || entry?.family === key ? "page" : undefined
              }
              key={name}
            >
              <Icon />
              {trUI.sample(name)}
              <small>{catalog.filter((c) => c.family === key).length}</small>
            </a>
          ))}
        </nav>
      </aside>
      {open && (
        <button
          aria-hidden
          tabIndex={-1}
          className="veil"
          onClick={dismissMenu}
        />
      )}
      <main inert={open}>
        <header className="bar">
          <button
            ref={opener}
            type="button"
            aria-label={trUI("Abrir menu")}
            aria-controls="catalog-menu"
            aria-expanded={open}
            onClick={() => toggle(true)}
          >
            <Menu />
          </button>
          <span>{trUI("Biblioteca")}</span>
          <ChevronRight size={15} />
          <strong>{trUI.sample(title)}</strong>
          <LanguageSwitch />
          <button
            className="catalog-search"
            aria-label={trUI("Buscar")}
            aria-keyshortcuts="/"
            title={trUI("Buscar componentes (/)")}
            onClick={searchLibrary}
          >
            <Search size={17} />
            <kbd>/</kbd>
          </button>
        </header>
        <div className="content" key={path}>
          {entry ? (
            <Detail key={entry.slug} entry={entry} />
          ) : filter || path === "biblioteca" || path === "blocos" ? (
            <Library filter={filter} block={path === "blocos"} />
          ) : path === "gestos" ? (
            <Suspense fallback={<p role="status">{trUI("Abrindo gestos…")}</p>}>
              <Gestures />
            </Suspense>
          ) : path === "guia" ? (
            <Guide Code={CopyCode} />
          ) : path === "comparar" ? (
            <Compare Code={CopyCode} />
          ) : path === "builder" ? (
            <Builder Code={CopyCode} />
          ) : (
            <section className="catalog-empty">
              <h1>{trUI("Página não encontrada")}</h1>
              <p>
                {trUI(
                  "O endereço pode ter mudado. Procure a peça pelo nome ou pela tarefa.",
                )}
              </p>
              <a href="#biblioteca">
                {trUI("Abrir biblioteca")} <ArrowRight size={16} />
              </a>
            </section>
          )}
        </div>
      </main>
    </div>
  );
}
void prepareLanguage().then(() =>
  createRoot(document.getElementById("root")!).render(
    <SiteLanguage>
      <App />
    </SiteLanguage>,
  ),
);
