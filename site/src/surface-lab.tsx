import { useKitCopy } from "@companion-kit/react";
import {
  useState,
  useEffect,
  useRef,
  type CSSProperties,
  type ReactNode,
} from "react";
import {
  ArrowRight,
  Bookmark,
  Check,
  ChevronLeft,
  ChevronRight,
  CircleArrowUp,
  Compass,
  MapPin,
  SkipBack,
  SkipForward,
  Waves,
  X,
} from "lucide-react";
import {
  CommandPalette,
  CompactCompanionPopover,
  ContextualPopover,
  DockedSidebar,
  ExpandablePanel,
  FloatingWindow,
  FullscreenWorkspace,
  MiniPlayer,
  ProceduralMascot,
  ResizableWindow,
} from "@companion-kit/react";
import "./surface-lab.css";

const routes = [
  {
    name: "Pontal Norte",
    km: "5,4",
    time: "1h 30",
    difficulty: "Leve",
    text: "A trilha atravessa uma faixa de restinga e termina no farol. Depois da ponte de madeira, o sinal de celular desaparece.",
    advice: "Baixe o mapa antes da ponte e combine a volta no farol.",
    points: [
      14, 18, 24, 20, 30, 35, 42, 47, 39, 34, 45, 53, 66, 75, 82, 70, 65, 49,
      31, 35, 28,
    ],
  },
  {
    name: "Pedra Alta",
    km: "8,1",
    time: "3h 10",
    difficulty: "Moderada",
    text: "O caminho sobe pela mata até um platô de pedra. A última fonte de água fica no primeiro quilômetro, perto da entrada.",
    advice:
      "Encha a garrafa na entrada e faça uma pausa antes do trecho de pedra.",
    points: [
      8, 13, 21, 20, 32, 36, 31, 44, 48, 59, 65, 60, 62, 69, 80, 86, 79, 76, 85,
      87, 89,
    ],
  },
  {
    name: "Lagoa do Sul",
    km: "3,2",
    time: "50 min",
    difficulty: "Leve",
    text: "Uma passarela contorna a lagoa entre os juncos. O último trecho fica exposto ao sol durante toda a tarde.",
    advice: "Saia pela manhã para cruzar a passarela antes do calor.",
    points: [
      10, 18, 23, 24, 19, 16, 15, 18, 20, 24, 28, 30, 22, 18, 16, 13, 15, 19,
      26, 23, 15,
    ],
  },
];
type Route = (typeof routes)[number];
function Profile({ route }: { route: Route }) {
  const trUI = useKitCopy();
  const points = route.points.map((p, i) => i * 30 + "," + (104 - p)).join(" ");
  return (
    <div className="sl-chart">
      <svg
        viewBox="0 0 600 110"
        preserveAspectRatio="none"
        role="img"
        aria-label={trUI.label(
          "Perfil da trilha. Altitude máxima de " +
            Math.max(...route.points) +
            " metros.",
        )}
      >
        {[24, 54, 84].map((y) => (
          <path
            key={y}
            stroke="currentColor"
            strokeOpacity=".14"
            strokeDasharray="3 4"
            d={"M0 " + y + "h600"}
          />
        ))}
        <polygon
          points={"0,110 " + points + " 600,110"}
          fill="currentColor"
          opacity=".14"
        />
        <polyline
          points={points}
          stroke="currentColor"
          vectorEffect="non-scaling-stroke"
          strokeWidth="2.4"
          strokeLinejoin="round"
          fill="none"
        />
      </svg>
      <div>
        <span>{trUI("Início")}</span>
        <span>
          {Math.max(...route.points)} {trUI("m de altitude máxima")}
        </span>
        <span>
          {trUI.sample(route.km)} {trUI("km")}
        </span>
      </div>
    </div>
  );
}
function useGuide(route: Route) {
  const trUI = useKitCopy();
  const [drafts, writeDrafts] = useState<Record<string, string>>({}),
    [questions, saveQuestions] = useState<Record<string, string[]>>({});
  const ranges = useRef<Record<string, [number, number]>>({});
  const history = questions[route.name] ?? [];
  function reply(text: string) {
    if (/distância|long[ao]|km|quilômetro/i.test(text))
      return route.km + " km · " + route.difficulty;
    if (/tempo|demora|dura|hora/i.test(text))
      return "Duração estimada · " + route.time;
    if (/levar|dica|cuidado|sinal|água/i.test(text)) return route.advice;
    return "Neste guia, posso consultar distância, duração e cuidados da trilha.";
  }
  const draft = drafts[route.name] ?? "",
    asked = history.at(-1) ?? "";
  const write = (text: string) =>
    writeDrafts((old) => ({ ...old, [route.name]: text }));
  const ask = (text: string) =>
    saveQuestions((old) => ({
      ...old,
      [route.name]: text ? [...history.slice(-1), text] : [],
    }));
  return (
    <div className="sl-assist">
      {history.length > 1 && (
        <small>
          {trUI.sample(history[0])} · {trUI.sample(reply(history[0]))}
        </small>
      )}
      <div>
        <ProceduralMascot size={40} state="idle" decorative />
        <p>
          {trUI.label(
            asked
              ? reply(asked)
              : "Quer uma dica para a trilha " + route.name + "?",
          )}
        </p>
      </div>
      {!asked ? (
        <button className="sl-tip" onClick={() => ask("O que levar?")}>
          {trUI("O que levar?")}
          <ArrowRight size={14} />
        </button>
      ) : (
        <div className="sl-asked" role="status">
          {trUI.sample(asked)}
          <button aria-label={trUI("Limpar pergunta")} onClick={() => ask("")}>
            <X size={15} />
          </button>
        </div>
      )}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          if (draft.trim()) {
            ask(draft);
            write("");
          }
        }}
      >
        <input
          aria-label={trUI("Mensagem de exemplo")}
          onSelect={(e) => {
            const el = e.currentTarget;
            ranges.current[route.name] = [
              el.selectionStart ?? 0,
              el.selectionEnd ?? 0,
            ];
          }}
          ref={(el) => {
            const range = ranges.current[route.name];
            if (!el) return;
            if (range && document.activeElement !== el)
              el.setSelectionRange(...range);
            return () => {
              ranges.current[route.name] = [
                el.selectionStart ?? 0,
                el.selectionEnd ?? 0,
              ];
            };
          }}
          value={draft}
          onChange={(e) => write(e.target.value)}
          placeholder={trUI("Pergunte sobre a trilha")}
        />
        <button
          disabled={!draft.trim()}
          aria-label={trUI("Enviar na simulação")}
        >
          <CircleArrowUp />
        </button>
      </form>
    </div>
  );
}
function AudioGuide({ route }: { route: Route }) {
  const trUI = useKitCopy();
  const [playing, play] = useState(false),
    [second, seek] = useState(0);
  const lines = [
    trUI.sample(route.name) + " · " + (trUI.language === "en" ? route.km.replace(",", ".") + " km" : route.km + " quilômetros"),
    ...route.text.split(". ").map((x) => x.replace(/\.$/, "") + "."),
    route.advice,
  ];
  const end = lines.length * 6;
  useEffect(() => {
    if (!playing) return;
    const timer = window.setInterval(
      () => seek((n) => Math.min(n + 1, end)),
      1000,
    );
    return () => clearInterval(timer);
  }, [playing, end]);
  useEffect(() => {
    if (second >= end) play(false);
  }, [second, end]);
  return (
    <MiniPlayer
      title={trUI("Guia local")}
      playback={{
        playing,
        onToggle: () => {
          if (second === end) seek(0);
          play(!playing);
        },
      }}
    >
      <div className="sl-guide">
        <p>
          {trUI.sample(
            lines[Math.min(lines.length - 1, Math.floor(second / 6))],
          )}
        </p>
        <input
          type="range"
          aria-label={trUI("Posição da simulação")}
          style={{ "--sl-played": (second / end) * 100 + "%" } as CSSProperties}
          aria-valuetext={trUI.label(second + " de " + end + " segundos")}
          min={0}
          max={end}
          value={second}
          onChange={(e) => seek(+e.target.value)}
        />
        <div>
          <time>0:{trUI.sample(String(second).padStart(2, "0"))}</time>
          <button
            aria-label={trUI("Trecho anterior")}
            onClick={() => seek(Math.max(0, second - 6))}
          >
            <SkipBack />
          </button>
          <button
            aria-label={trUI("Próximo trecho")}
            onClick={() => seek(Math.min(end, second + 6))}
          >
            <SkipForward />
          </button>
          <time>0:{end}</time>
        </div>
        <small>{trUI("Simulação sem áudio")}</small>
      </div>
    </MiniPlayer>
  );
}
function Hike({ name }: { name: string }) {
  const trUI = useKitCopy();
  const [index, select] = useState(0),
    [saved, save] = useState<number[]>([]),
    [highlight, mark] = useState(""),
    [attached, attach] = useState(""),
    [open, show] = useState(false);
  const text = useRef<HTMLParagraphElement>(null);
  const selectionAnchor = useRef<HTMLElement>(null);
  const [expanded, expand] = useState(false);
  const [protectedTop, reserve] = useState(0);
  const [folded, foldPanel] = useState(false);
  const [arrived, notify] = useState(false);
  const reading = useRef(0);
  useEffect(() => {
    if (!folded) return;
    notify(false);
    const id = setTimeout(() => notify(true), 950);
    return () => clearTimeout(id);
  }, [folded, index]);
  useEffect(() => {
    const element = text.current;
    const stage = element?.closest(".ck-s-stage");
    if (!element || !stage) return;
    const update = () => {
      const app = element.closest(".sl-app")!;
      reserve(
        stage.clientWidth < 666
          ? element.getBoundingClientRect().bottom -
              app.getBoundingClientRect().top +
              app.scrollTop +
              10
          : 0,
      );
    };
    const resize = new ResizeObserver(update);
    resize.observe(stage);
    resize.observe(element);
    update();
    return () => resize.disconnect();
  }, []);
  const route = routes[index],
    pinned = saved.includes(index);
  const toggle = () =>
    save(pinned ? saved.filter((i) => i !== index) : [...saved, index]);
  const choose = (n: number) => {
    select((n + routes.length) % routes.length);
    mark("");
    attach("");
    show(false);
  };
  const context = name === "Contextual Popover",
    compact = name === "Compact Companion Popover",
    voice = name === "Mini Player",
    wide = name === "Fullscreen Workspace",
    palette = name === "Command Palette",
    fold = name === "Expandable Panel",
    dock = name === "Docked Sidebar";
  const assistant = useGuide(route);
  const routeText = trUI.sample(route.text);
  const first = routeText.split(". ")[0] + ".";
  const selection =
    highlight && routeText.includes(highlight) ? highlight : first;
  const start = routeText.indexOf(selection);
  const heading = (
    <div className="sl-title">
      <h3>{trUI.sample(route.name)}</h3>
      <button
        aria-pressed={pinned}
        className="sl-bookmark"
        onClick={toggle}
        aria-label={trUI.label(
          pinned ? "Remover dos favoritos" : "Salvar nos favoritos",
        )}
      >
        <Bookmark fill={pinned ? "currentColor" : "none"} />
      </button>
    </div>
  );
  const article = (
    <div className="sl-body">
      <div className="sl-label">
        <MapPin />
        {trUI("Ilha Clara")} <span>·</span> {trUI("Trilha 0")}
        {index + 1}
      </div>
      {heading}
      <div className="sl-data">
        <b>
          {trUI.sample(route.km)} {trUI("km")}
        </b>
        <span>{trUI.sample(route.time)}</span>
        <span>{trUI.sample(route.difficulty)}</span>
      </div>
      {!context && !voice && <Profile route={route} />}
      <p
        ref={text}
        className="sl-copy"
        onPointerUp={() => {
          const pick = window.getSelection();
          if (
            context &&
            pick &&
            text.current?.contains(pick.anchorNode) &&
            text.current.contains(pick.focusNode)
          )
            mark(pick.toString().trim());
        }}
      >
        {context ? (
          <>
            {trUI.sample(routeText.slice(0, start))}
            <mark ref={selectionAnchor}>{trUI.sample(selection)}</mark>
            {trUI.sample(routeText.slice(start + selection.length))}
          </>
        ) : (
          routeText
        )}
      </p>
      {context && (
        <div className="sl-inline">
          <ContextualPopover
            anchorRef={selectionAnchor}
            open={open}
            onOpenChange={show}
            align="start"
            selection={selection}
            onAttach={(v) => {
              attach(v);
              show(false);
            }}
          />
          <button
            type="button"
            className="sl-other"
            onClick={() =>
              mark(
                selection === first
                  ? routeText.slice(first.length).trim()
                  : first,
              )
            }
          >
            {trUI("Trocar trecho")} <ArrowRight size={14} />
          </button>
        </div>
      )}
      {attached && (
        <div role="status" className="sl-clip">
          <Check />
          {trUI("No contexto ·")} {trUI.sample(attached)}
          <button
            onClick={() => attach("")}
            aria-label={trUI("Desanexar trecho")}
          >
            <X />
          </button>
        </div>
      )}
      {compact && (
        <CompactCompanionPopover
          title={trUI("Guia local")}
          side="top"
          onExpand={() => expand(true)}
        >
          {assistant}
        </CompactCompanionPopover>
      )}
      {fold && (
        <ExpandablePanel
          title={trUI("Planejar a caminhada")}
          summary={trUI.label(arrived ? "Dica disponível" : undefined)}
          onOpenChange={(next) => foldPanel(!next)}
        >
          {arrived && <p>{trUI.sample(route.advice)}</p>}
          {assistant}
        </ExpandablePanel>
      )}
      {voice && <AudioGuide key={index} route={route} />}
    </div>
  );
  const shell = (content: ReactNode) => (
    <div className="sl-app">
      <div className="sl-top">
        <Waves />
        <b>{trUI("Maré")}</b>
        <span>{trUI("Trilhas da ilha")}</span>
        <div className="sl-arrows">
          <button
            aria-label={trUI("Trilha anterior")}
            onClick={() => choose(index - 1)}
          >
            <ChevronLeft />
          </button>
          <button
            aria-label={trUI("Próxima trilha")}
            onClick={() => choose(index + 1)}
          >
            <ChevronRight />
          </button>
        </div>
        {palette && (
          <CommandPalette
            title={trUI("Ações da trilha")}
            actions={[
              {
                id: "favorite",
                label: pinned
                  ? "Remover dos favoritos"
                  : "Salvar nos favoritos",
                hint: route.name,
              },
              ...routes.map((v, i) => ({
                id: String(i),
                label: v.name,
                hint:
                  (i === index ? "Trilha atual · " : "") +
                  v.km +
                  " km · " +
                  v.time,
                disabled: i === index,
              })),
            ]}
            onSelect={(action) =>
              action.id === "favorite" ? toggle() : choose(Number(action.id))
            }
          />
        )}
        {wide && (
          <FullscreenWorkspace title={trUI("Planejar a caminhada")}>
            <div
              className="sl-full"
              ref={(node) => {
                const panel = node?.parentElement;
                if (!panel) return;
                panel.scrollTop = reading.current;
                const remember = () => {
                  reading.current = panel.scrollTop;
                };
                panel.addEventListener("scroll", remember);
                return () => panel.removeEventListener("scroll", remember);
              }}
            >
              <div>
                <div className="sl-label">
                  <Compass />
                  {trUI("Caderno de trilhas")}
                </div>
                {heading}
                <Profile route={route} />
                <p className="sl-copy">{trUI.sample(routeText)}</p>
                <div className="sl-options">
                  {routes.map((v, i) => (
                    <button
                      key={v.name}
                      aria-pressed={index === i}
                      onClick={() => choose(i)}
                    >
                      {trUI.sample(v.name)}
                    </button>
                  ))}
                </div>
              </div>
              {assistant}
            </div>
          </FullscreenWorkspace>
        )}
      </div>
      {content}
    </div>
  );
  if (compact && expanded)
    return (
      <div className="sl-lab" data-lab={name}>
        <DockedSidebar
          host={shell(article)}
          title={trUI("Guia local")}
          open
          onOpenChange={expand}
          breakpoint={600}
        >
          {assistant}
        </DockedSidebar>
      </div>
    );
  if (dock)
    return (
      <div className="sl-lab" data-lab={name}>
        <DockedSidebar
          host={shell(article)}
          title={trUI("Guia local")}
          breakpoint={600}
        >
          {assistant}
        </DockedSidebar>
      </div>
    );
  if (name === "Floating Window" || name === "Resizable Window") {
    const Frame = name === "Floating Window" ? FloatingWindow : ResizableWindow;
    return (
      <div className="sl-lab" data-lab={name}>
        <Frame
          title={trUI("Guia local")}
          protectedTop={protectedTop}
          defaultRect={{ x: 460, y: 368, width: 305, height: 251 }}
          host={shell(article)}
        >
          {assistant}
        </Frame>
        <small className="sl-hint">
          {trUI.label(
            name === "Floating Window"
              ? "Arraste pelo título ou use as setas para mover."
              : "Ajuste pelo canto inferior direito, com o mouse ou as setas.",
          )}
        </small>
      </div>
    );
  }
  return (
    <div className="sl-lab" data-lab={name}>
      {shell(article)}
    </div>
  );
}
export function SurfaceLab({ name }: { name: string }) {
  return <Hike key={name} name={name} />;
}
