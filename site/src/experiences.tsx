import { useKitCopy } from "@companion-kit/react";
import { questionsFor } from "./question-ideas";
import { SharedIndicator, useSharedPage, inPanel } from "./context-sharing";
import {
  Engine,
  StopGeneration,
  gemma,
  generateFor,
  type PageContext,
} from "./local-ai";
import { DemoEditor } from "./demo-action";

import {
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type ComponentType,
} from "react";
import {
  ContextMeter,
  createLocalVoiceAdapter,
  PresenceDock,
  Companion,
  CompanionProvider,
  ChoicePicker,
  ProceduralMascot,
  useCompanion,
  AgentComposer,
  CommandPalette,
  demoAgents,
  demoSkills,
  demoTools,
  demoModels,
  type CharacterId,
} from "@companion-kit/react";
import { createMockRuntime, type Surface } from "@companion-kit/core";
import {
  PanelRight,
  PanelsTopLeft,
  BookOpen,
  AppWindow,
  ScanLine,
  Columns2,
  Orbit,
  SquareTerminal,
  Kanban,
  SwatchBook,
  Smartphone,
  ChartNoAxesCombined,
  FilePenLine,
  PenLine,
  AudioLines,
  Mic,
  ArrowUpRight,
  Maximize2,
  Command,
  MousePointer2,
  Minimize2,
  X,
  ChevronRight,
} from "lucide-react";
import { MicCheck } from "./mic-check";
import { Host } from "./hosts";
import { troupe, remembered, markCharacter, Top } from "./cover";
import { PresenceForm, defaultForm, type FormSettings } from "./extensions";
import "./experiences.css";
import { Variations, fixture, organizations } from "./variations";
import { PanelLeft } from "lucide-react";
const scenes = [
  [
    "strategy",
    "Estratégia",
    ChartNoAxesCombined,
    "Experimentos",
    "Escolha um experimento",
    "Que evidência faria a equipe mudar de decisão?",
    "Combine antes do próximo ciclo qual resultado justifica ampliar o experimento e qual leva à interrupção.",
  ],
  [
    "knowledge",
    "Conhecimento",
    BookOpen,
    "Mapa de tensões",
    "Escolha uma tensão",
    "Qual pergunta levar ao encontro?",
    "Compare um episódio de autonomia com outro de dependência. Onde a decisão mudou de mãos?",
  ],
  [
    "canvas",
    "Canvas",
    Orbit,
    "Mapa de pedidos",
    "Selecione ou mova um nó",
    "Onde existe um gargalo?",
    "Verifique se o mesmo papel recebe e aprova os pedidos. Separe as duas atividades no mapa para testar uma alternativa.",
  ],
  [
    "document",
    "Documento",
    FilePenLine,
    "Edição de texto",
    "Selecione um trecho",
    "Como deixar este trecho mais preciso?",
    "Comece pelo acontecimento observado. Em outra frase, nomeie quem tomou a decisão e qual foi a consequência.",
  ],
  [
    "ide",
    "Código",
    SquareTerminal,
    "Revisão de código",
    "Escolha um arquivo ou linha",
    "Que teste falta aqui?",
    "Teste uma série com valores negativos e outra vazia. Confira se as saídas da normalização permanecem entre zero e um.",
  ],
  [
    "projects",
    "Projetos",
    Kanban,
    "Quadro de trabalho",
    "Abra uma tarefa",
    "Como destravar esta entrega?",
    "Identifique a pessoa de quem depende a próxima decisão. Registre uma pergunta concreta e combine quando retomar a tarefa.",
  ],
  [
    "studio",
    "Estúdio",
    SwatchBook,
    "Oficina de cartazes",
    "Ajuste a composição",
    "Como melhorar o contraste deste cartaz?",
    "Confira a leitura a um quarto do tamanho. Se a data disputar atenção com o título, reduza seu peso antes de mexer na paleta.",
  ],
  [
    "mobile",
    "Celular",
    Smartphone,
    "Agenda móvel",
    "Escolha um compromisso",
    "O que conferir antes de sair?",
    "Confira o deslocamento entre o compromisso escolhido e o anterior. Reserve uma margem para a chegada.",
  ],
] as const;
const modes = [
  ["hud", "HUD", ScanLine],
  ["mascot", "Personagem", Orbit],
  ["inline", "Junto à seleção", MousePointer2],
  ["compose", "Escrita", PenLine],
  ["floating", "Janela", AppWindow],
  ["sidebar", "Lateral", PanelRight],
  ["workspace", "Área de trabalho", PanelsTopLeft],
  ["fullscreen", "Tela cheia", Maximize2],
] as const;
type Mode = (typeof modes)[number][0] | "popover";
type Scene = (typeof scenes)[number];
function Room({
  scene,
  character,
  settings,
  mode,
  move,
  activeRoom,
  lab,
  closeLab,
}: {
  lab: string;
  closeLab: () => void;
  scene: Scene;
  character: CharacterId;
  settings: FormSettings;
  mode: Mode;
  move: (mode: Mode) => void;
  activeRoom?: boolean;
}) {
  const trUI = useKitCopy();
  const c = useCompanion();
  const [expanded, expand] = useState(false);
  const [kind, , , title, hint, fallback] = scene;
  const sharing = useSharedPage(kind);
  const { selection, focus, available } = sharing;
  const ideas = questionsFor(kind, sharing.props.items);
  const question = ideas[0] ?? "O que vamos fazer?";
  const generating = c.view.snapshot.runs.some(
    (run) => run.status === "running",
  );
  const [folded, fold] = useState(false);
  function askNow(text: string) {
    if (!gemma || !available || generating) return;
    if (mode === "hud") expand(true);
    else if (["inline", "compose", "mascot"].includes(mode)) move("sidebar");
    void c.dispatch({ type: "sendMessage", text });
  }
  const lastLab = useRef(lab);
  if (lab) lastLab.current = lab;
  const frame = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const el = frame.current;
    if (!el || !activeRoom) return;
    function fit() {
      if (!el) return;
      const y = el.getBoundingClientRect().top + scrollY;
      el.style.height =
        Math.max(340, Math.min(1050, window.innerHeight - y - 14)) + "px";
    }
    fit();
    const observer = new ResizeObserver(fit);
    for (const x of document.querySelectorAll(
      ".xp-mic,.xp-bar,.xp-apps,.xp main>header,.xp .folio-top,.xp-room:not([hidden]) .xp-context,.xp-room:not([hidden]) .xp-ideas",
    ))
      observer.observe(x);
    window.addEventListener("resize", fit);
    return () => {
      observer.disconnect();
      window.removeEventListener("resize", fit);
    };
  }, [activeRoom, available]);
  const [protectedArea, protect] = useState<DOMRect[]>([]);
  useLayoutEffect(() => {
    const el = frame.current;
    if (
      !el ||
      !activeRoom ||
      (mode !== "hud" && mode !== "mascot") ||
      !["strategy", "studio"].includes(kind)
    )
      return;
    const host = el.querySelector(".xp-host")!;
    const measure = () => {
      const drawer = host
        .querySelector(".gh-drawer,.gh-inspect")
        ?.getBoundingClientRect();
      const area = el.getBoundingClientRect();
      protect(
        drawer
          ? [
              new DOMRect(
                drawer.left - area.left,
                drawer.top - area.top,
                drawer.width,
                drawer.height,
              ),
            ]
          : [],
      );
    };
    const size = new ResizeObserver(measure);
    size.observe(el);
    const update = () => {
      size.disconnect();
      size.observe(el);
      const drawer = host.querySelector(".gh-drawer,.gh-inspect");
      if (drawer) size.observe(drawer);
      measure();
    };
    const changes = new MutationObserver(update);
    changes.observe(host, { childList: true, subtree: true });
    update();
    return () => {
      size.disconnect();
      changes.disconnect();
    };
  }, [activeRoom, mode, kind]);
  const [point, anchor] = useState({ x: 15, y: 30 });
  const [showActions, actions] = useState(false),
    [pos, park] = useState({ x: 1, y: 1 });
  const s = c.view.snapshot;
  // The fixture has no tokenizer. Count only visible session text and the draft.
  const estimate = (value: string) =>
    Math.ceil(new TextEncoder().encode(value).length / 3);
  const budget = [
    {
      id: "thread",
      label: "Mensagens",
      tokens: s.messages.reduce((sum, m) => sum + estimate(m.text), 0),
    },
    { id: "draft", label: "Rascunho", tokens: estimate(c.draft) },
  ];
  const task = s.tasks.find(
    (t) => t.status === "running" || t.status === "waiting",
  );
  const request = s.approvals.find((x) => x.status === "pending");
  function ask() {
    if (!available) return;
    const content = selection || sharing.props.focus;
    requestAnimationFrame(() =>
      requestAnimationFrame(() =>
        document
          .querySelector<HTMLTextAreaElement>(
            ".xp-room:not([hidden]) .ck-composer textarea",
          )
          ?.focus({ preventScroll: true }),
      ),
    );
    c.setDraft(
      c.draft
        ? c.draft + "\n" + content
        : (gemma ? question : fallback) + "\n" + content,
    );
    if (mode === "hud") expand(true);
    else if (mode === "inline" || mode === "mascot") move("compose");
  }
  useEffect(() => {
    if (mode === "hud") expand(false);
  }, [mode]);
  const active =
    mode === "sidebar" || mode === "workspace" || mode === "fullscreen";
  const controls = [
    ...(available
      ? [
          {
            id: "context",
            label: "Usar contexto na instrução",
            hint: selection.slice(0, 50) || focus,
          },
        ]
      : []),
    ...modes.map(([id, label]) => ({ id, label, hint: "Mudar presença" })),
  ];
  return (
    <>
      {lastLab.current && (
        <Variations
          scene={scene}
          visible={!!lab}
          start={lastLab.current}
          close={closeLab}
          open={() => {
            move("sidebar");
            if (matchMedia("(max-width: 900px)").matches) closeLab();
          }}
        />
      )}
      {gemma && s.runs.at(-1)?.status === "failed" && (
        <small role="alert">
          {trUI(
            "O Gemma não respondeu. Verifique o Ollama local e tente novamente.",
          )}
        </small>
      )}
      <div className="xp-context">
        <StopGeneration />
        {activeRoom && !inPanel(mode) && mode !== "fullscreen" && (
          <SharedIndicator sharing={sharing} compact detail />
        )}
        <ContextMeter
          presentation="compact"
          estimated
          used={budget[0].tokens + budget[1].tokens}
          limit={4096}
          parts={budget}
          label={trUI("Contexto da conversa")}
        />
        <button disabled={!available} onClick={ask}>
          {trUI.label(
            !available
              ? "Sem contexto"
              : selection
                ? "Usar contexto"
                : kind === "strategy"
                  ? "Usar portfólio"
                  : "Usar página",
          )}{" "}
          <ArrowUpRight size={15} />
        </button>
        <button
          aria-label={trUI("Comandos")}
          title={trUI("Comandos")}
          onClick={() => actions(true)}
        >
          <Command size={16} />
        </button>
      </div>
      {gemma && activeRoom && !lab && ideas.length > 0 && (
        <div
          className="xp-ideas"
          role="group"
          aria-label={trUI("Perguntas sugeridas")}
        >
          <button
            type="button"
            aria-expanded={!folded}
            onClick={() => fold((v) => !v)}
            title={trUI.label(
              folded ? "Mostrar perguntas" : "Recolher perguntas",
            )}
          >
            <ChevronRight size={14} aria-hidden /> {trUI("Perguntas")}
          </button>
          {!folded &&
            ideas.map((text, i) => (
              <button
                type="button"
                key={i}
                disabled={generating || !c.supports("chat")}
                onClick={() => askNow(text)}
              >
                {trUI.sample(text)}
                <ArrowUpRight size={14} aria-hidden />
              </button>
            ))}
        </div>
      )}
      <div
        ref={frame}
        className="xp-scene"
        data-presence={mode}
        data-host={kind}
        onKeyDown={(e) => {
          if (
            e.key === "Escape" &&
            !e.defaultPrevented &&
            ["compose", "sidebar", "floating", "inline"].includes(mode)
          ) {
            e.preventDefault();
            move("hud");
            requestAnimationFrame(() =>
              document
                .querySelector<HTMLButtonElement>(
                  ".xp-room:not([hidden]) .ck-hud-signal",
                )
                ?.focus({ preventScroll: true }),
            );
          }
        }}
      >
        <div
          className="xp-host"
          onPointerDownCapture={(e) => {
            const box = e.currentTarget.getBoundingClientRect();
            anchor({
              x: Math.max(
                6,
                Math.min(e.clientX - box.left - 36, box.width - 235),
              ),
              y: Math.max(
                6,
                Math.min(e.clientY - box.top + 24, box.height - 64),
              ),
            });
          }}
        >
          <Host kind={kind} onContext={sharing.select} />
        </div>
        {mode === "inline" && available && (
          <button
            className="xp-pin"
            style={{ left: point.x, top: point.y }}
            onClick={ask}
          >
            <ProceduralMascot size={33} character={character} decorative />
            {trUI.label(
              selection ? "Perguntar sobre isto" : "Usar esta página",
            )}
            <ArrowUpRight size={14} />
          </button>
        )}
        {mode === "mascot" ? (
          <PresenceDock
            placement={settings.placement}
            avoid={protectedArea}
            position={pos}
            onPositionChange={park}
            character={character}
            state={
              request
                ? "approval"
                : task || s.runs.some((r) => r.status === "running")
                  ? "working"
                  : c.audioState.status === "listening"
                    ? "listening"
                    : "idle"
            }
            shortcut={activeRoom}
            onOpen={() => move("sidebar")}
            actions={[
              {
                id: "text",
                label: "Escrever",
                icon: <PenLine />,
                onPress: () => move("compose"),
              },
              {
                id: "hud",
                label: "Abrir HUD",
                icon: <ScanLine />,
                onPress: () => move("hud"),
              },
              {
                id: "window",
                label: "Abrir janela",
                icon: <AppWindow />,
                onPress: () => move("floating"),
              },
              {
                id: "dock",
                label: "Acoplar conversa",
                icon: <PanelRight />,
                onPress: () => move("sidebar"),
              },
            ]}
            cue={
              request
                ? {
                    id: request.id,
                    text: request.title,
                    action: "Revisar",
                    onPress: () => move("sidebar"),
                  }
                : selection
                  ? {
                      id: selection,
                      text: focus,
                      action: "Perguntar",
                      onPress: ask,
                    }
                  : undefined
            }
          />
        ) : mode === "compose" ? (
          <section className="xp-compose">
            <div>
              <ProceduralMascot size={36} character={character} decorative />
              <strong>
                {trUI.label(request ? "Decisão pendente" : focus)}
              </strong>
              <button onClick={() => move("sidebar")}>
                {trUI("Conversa")} <ChevronRight size={15} />
              </button>
              <button aria-label={trUI("Recolher")} onClick={() => move("hud")}>
                <Minimize2 size={15} />
              </button>
            </div>
            <AgentComposer
              voiceDemo={c.voice?.id !== "companion-local-microphone"}
              onLiveMode={
                c.voice?.id === "companion-local-microphone"
                  ? () =>
                      document
                        .querySelector<HTMLButtonElement>(
                          ".xp-room:not([hidden]) .xp-mic button",
                        )
                        ?.focus()
                  : undefined
              }
              value={c.draft}
              onChange={c.setDraft}
              selection={c.selection}
              onSelectionChange={c.setSelection}
              agents={gemma ? [] : demoAgents}
              models={gemma ? [] : demoModels}
              tools={gemma ? [] : demoTools}
              skills={gemma ? [] : demoSkills}
              attachments={c.attachments}
              onAttachmentsChange={c.setAttachments}
              autoFocus
              onSend={async (payload) => {
                const ok = await c.dispatch({
                  type: "sendMessage",
                  ...payload,
                });
                if (ok) move("hud");
                return ok;
              }}
            />
          </section>
        ) : (
          mode !== "inline" && (
            <div className="xp-layer" data-docked={active}>
              <Companion
                demo={!gemma}
                pageFocus={focus}
                contextIndicator={
                  <SharedIndicator sharing={sharing} compact detail />
                }
                sidebarBreakpoint={0}
                surface={mode as Surface}
                onSurfaceChange={move}
                hud={{
                  variant: settings.variant,
                  expanded,
                  onExpandedChange: expand,
                  title,
                  avoid: protectedArea,
                  activity: task?.title,
                }}
                emptyContent={
                  <div className="ck-hub-start">
                    <ProceduralMascot
                      size={88}
                      character={character}
                      decorative
                    />
                    <strong>
                      {trUI.label(
                        !available
                          ? "O que vamos fazer?"
                          : gemma
                            ? question
                            : fallback,
                      )}
                    </strong>
                    <p>{trUI.label(available ? selection || hint : focus)}</p>
                    <button disabled={!available} onClick={ask}>
                      {trUI("Preparar pergunta")}
                    </button>
                  </div>
                }
              />
            </div>
          )
        )}
        {c.audioState.status !== "off" &&
          mode !== "hud" &&
          c.voice?.id !== "companion-local-microphone" && (
            <button
              className="xp-stop"
              onClick={() => void c.voice?.disconnect()}
            >
              <AudioLines size={16} />
              {trUI("Encerrar voz simulada")}
            </button>
          )}
      </div>
      {showActions && (
        <CommandPalette
          open
          actions={controls}
          onOpenChange={actions}
          onSelect={(a) => {
            if (a.id === "context") ask();
            else move(a.id as Mode);
            actions(false);
          }}
        />
      )}
    </>
  );
}
function InputTest({
  stream,
  phrase,
}: {
  stream: MediaStream | null;
  phrase: string;
}) {
  const c = useCompanion();
  return <MicCheck key={c.scope.sessionId} stream={stream} phrase={phrase} />;
}
function SessionRoom({
  local,
  scene,
  character,
  settings,
  mode,
  move,
  activeRoom,
  lab,
  closeLab,
}: {
  lab: string;
  closeLab: () => void;
  scene: Scene;
  character: CharacterId;
  settings: FormSettings;
  mode: Mode;
  move: (mode: Mode) => void;
  activeRoom: boolean;
  local: boolean;
}) {
  const [stream, setStream] = useState<MediaStream | null>(null);
  const [mic] = useState(() =>
    createLocalVoiceAdapter({ onStream: setStream }),
  );
  const [editor] = useState<PageContext>(() => ({
    kind: scene[0],
    current: null,
  }));
  const [runtime] = useState(() => {
    const r = createMockRuntime(
      { workspaceId: scene[0] },
      {
        generate: gemma
          ? generateFor(scene[3] + " · " + scene[1], editor)
          : undefined,
        scenario: (source) => ({
          source,
          progress: "Revisando o contexto em " + scene[3] + ".",
          question: "Salvar a proposta nesta conversa?",
          answer: scene[6],
        }),
      },
    );
    // The sidebar previews refer to these example conversations in both engines.
    // The blank session "ensaio" remains separate from the examples.
    r.seedExamples(
      fixture(scene).map((i, n) => [
        i.id,
        i.title,
        "Exemplo · " + (n ? i.title : scene[5]),
        i.note,
      ]),
    );
    return r;
  });
  useEffect(() => () => runtime.adapter.dispose?.(), [runtime]);
  return (
    <DemoEditor.Provider value={editor}>
      <CompanionProvider
        simulateVoice={!gemma}
        {...runtime}
        voice={local && activeRoom ? mic : undefined}
        scope={{ sessionId: "ensaio", workspaceId: scene[0] }}
        character={character}
        theme={
          scene[0] === "ide"
            ? "midnight"
            : scene[0] === "knowledge"
              ? "press"
              : "minimal"
        }
      >
        {local && activeRoom && <InputTest stream={stream} phrase={scene[5]} />}
        <Room
          {...{
            scene,
            character,
            settings,
            mode,
            move,
            activeRoom,
            lab,
            closeLab,
          }}
        />
      </CompanionProvider>
    </DemoEditor.Provider>
  );
}
export function Experiences({
  slug,
  initial,
}: {
  slug: string;
  initial?: string;
}) {
  const trUI = useKitCopy();
  const [local, setLocal] = useState(false);
  const [lab, changeLab] = useState(
    initial && Object.hasOwn(organizations, initial) ? initial : "",
  );
  const closeLab = () => changeLab("");
  const scene = scenes.find((s) => s[0] === slug) ?? scenes[0];
  const [mode, move] = useState<Mode>("hud"),
    [character, choose] = useState(remembered);
  const [settings, changeSettings] = useState(defaultForm);
  const [seen, visit] = useState<string[]>([scene[0]]);
  useEffect(() => {
    visit((v) => (v.includes(scene[0]) ? v : [...v, scene[0]]));
  }, [scene]);
  return (
    <div className="xp">
      <Top active="experiencias" />
      <main>
        <header>
          <h1>{trUI("Experiências")}</h1>
          <Engine />
          <div
            className="xp-source"
            role="group"
            aria-label={trUI("Fonte de áudio")}
          >
            <button aria-pressed={!local} onClick={() => setLocal(false)}>
              <AudioLines size={15} />
              {trUI("Voz simulada")}
            </button>
            <button aria-pressed={local} onClick={() => setLocal(true)}>
              <Mic size={15} />
              {trUI("Microfone local")}
            </button>
          </div>
          <button
            className="xp-lab-toggle"
            aria-pressed={!!lab}
            onClick={() =>
              changeLab(
                lab
                  ? ""
                  : (
                      {
                        projects: "priority",
                        ide: "project",
                        knowledge: "bot",
                      } as Record<string, string>
                    )[scene[0]] || "history",
              )
            }
          >
            <PanelLeft size={16} />
            {trUI("Variações")}
          </button>
        </header>
        <nav aria-label={trUI("Aplicativos")} className="xp-apps">
          {scenes.map(([id, label, I]) => (
            <a
              key={id}
              href={"#experiencias/" + id}
              aria-current={scene[0] === id ? "page" : undefined}
            >
              <I size={17} />
              {trUI.sample(label)}
            </a>
          ))}
        </nav>
        <div className="xp-bar">
          <div role="group" data-ui="presence" aria-label={trUI("Presença")}>
            {modes.map(([key, label, I]) => (
              <button
                key={key}
                title={trUI.label(label)}
                aria-label={trUI.label(label)}
                aria-pressed={mode === key}
                onClick={() => move(key)}
              >
                <I size={17} />
                <span>{trUI.sample(label)}</span>
              </button>
            ))}
          </div>
          <PresenceForm
            mode={mode}
            settings={settings}
            change={changeSettings}
          />
          <ChoicePicker
            title={trUI("Personagem")}
            glyph={Orbit}
            value={character}
            onSelect={(id) => {
              markCharacter(id);
              choose(id as CharacterId);
            }}
            align="end"
            searchable={false}
            fallback={troupe.map(([id, label, description]) => ({
              id,
              label,
              description,
              icon: (
                <ProceduralMascot size={28} decorative character={id} paused />
              ),
            }))}
          />
        </div>
        {scenes
          .filter((x) => seen.includes(x[0]) || x === scene)
          .map((x) => (
            <div key={x[0]} hidden={x !== scene} className="xp-room">
              <SessionRoom
                local={local}
                lab={lab}
                closeLab={closeLab}
                settings={settings}
                activeRoom={x === scene}
                scene={x}
                character={character}
                mode={x === scene ? mode : "mascot"}
                move={move}
              />
            </div>
          ))}
      </main>
    </div>
  );
}
