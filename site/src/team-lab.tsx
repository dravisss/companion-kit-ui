import { LanguageSwitch } from "./language";
import { useKitCopy } from "@companion-kit/react";
import { atlas, deriva, decodeDesign, type Design } from "./team-design";
import { Favorites, Reference, useLinkedScroll } from "./team-presets";
import {
  Users,
  Pin,
  Inbox,
  Maximize2,
  Minimize2,
  Settings2,
  ArrowDownUp,
} from "lucide-react";
import { useState, useEffect, useRef, useMemo, type ReactNode } from "react";
import {
  ArrowLeft,
  Check,
  ChevronDown,
  Columns2,
  Monitor,
  Pause,
  Play,
  RotateCcw,
  SlidersHorizontal,
  Smartphone,
  StepBack,
  StepForward,
  X,
  PanelTop,
  MessagesSquare,
  AlignLeft,
  GitBranch,
  Radio,
  History,
  SquarePen,
  Minus,
  PanelLeft,
  List,
  LayoutList,
  type LucideIcon,
} from "lucide-react";
import TeamDemo, { type TeamState } from "./team-demo";
import { TeamLabContext, type LabCommand } from "./team-lab-context";
import { initial, progress, type Round } from "./team-round";
import "./team-lab.css";

const scenes = [
  ["inicio", "Canal em repouso", "Veja a última troca da equipe."],
  ["distribuir", "Distribuição", "O responsável reparte o pedido."],
  ["analise", "Em andamento", "Acompanhe as contribuições."],
  ["parecer", "Pareceres", "Compare as duas leituras."],
  ["bloqueio", "Intervenção", "Decida como seguir."],
  ["retomada", "Retomada", "Confira a resposta à sua decisão."],
  ["revisao", "Revisão", "Inspecione a primeira versão."],
  ["alteracao", "Nova versão", "Compare duas versões."],
  ["entrega", "Entrega", "Reabra a versão aprovada."],
  ["pausa", "Pausa", "Retome sem perder o trabalho."],
  ["falha", "Falha na consulta", "Reatribua ou tente de novo."],
] as const;
type FrameSettings = {
  design: Design;
  scene: number;
  size: 0 | 30 | 100;
  launch: boolean;
  playing: boolean;
  speed: number;
  epoch: number;
};
const route = [
  "start",
  "tick",
  "tick",
  "tick",
  "resolve",
  "tick",
  "revise",
  "approve",
] as const;
function seed(s: TeamState, launch: boolean, n: number) {
  s.shared = true;
  s.channel = "room";
  s.id = "rele";
  s.recipients.room = "rele";
  if (n === 10) {
    const rows = s.msgs.room;
    const m = rows[rows.length - 1];
    m.task = {
      id: "consulta-falhou",
      mode: "consult",
      status: "failed",
      from: "nadir",
      to: "vulto",
      text: launch
        ? "Qual é o risco para quem está em campo?"
        : "Como abrir a matéria sem identificar as famílias?",
      reason: "A conexão caiu antes da resposta.",
    };
    return s;
  }
  const events =
    n === 9 ? (["start", "tick", "pause"] as const) : route.slice(0, n);
  for (const [i, event] of events.entries()) {
    s = progress(
      s,
      "room",
      launch,
      event,
      s.rounds.room ?? initial("rele", launch),
      "preview-" + i,
      "09:" + String(20 + i),
    );
  }
  return s;
}
function dispatch(cmd: LabCommand) {
  window.parent.postMessage({ type: "ck-lab-action", cmd }, location.origin);
}
function Frame() {
  const [config, set] = useState<FrameSettings>();
  useEffect(() => {
    const sync = (e: MessageEvent) => {
      if (
        e.origin === location.origin &&
        e.source === window.parent &&
        e.data?.type === "ck-lab-config"
      )
        set(e.data.config);
    };
    window.addEventListener("message", sync);
    window.parent.postMessage({ type: "ck-lab-ready" }, location.origin);
    return () => window.removeEventListener("message", sync);
  }, []);
  const scene = useMemo(
    () =>
      config
        ? (s: TeamState) => seed(s, config.launch, config.scene)
        : undefined,
    [config?.launch, config?.scene, config?.epoch],
  );
  if (!config) return null;
  const { launch, design, playing, speed } = config;
  return (
    <TeamLabContext.Provider
      value={{
        activity: design.activity,
        playing,
        speed,
        navigation: design.navigation,
        dispatch,
      }}
    >
      <div
        data-lab="true"
        data-dialog={design.dialog}
        data-writer={design.writer}
      >
        <TeamDemo
          key={config.epoch}
          size={config.size}
          guided={false}
          launch={launch}
          coordinated={config.scene !== 10}
          scene={scene}
        />
      </div>
    </TeamLabContext.Provider>
  );
}
function Surface({
  config,
  label,
  onPhase,
  wide,
}: {
  wide: boolean;
  config: FrameSettings;
  label: string;
  onPhase?: (r?: Round) => void;
}) {
  const trUI = useKitCopy();
  const ref = useRef<HTMLIFrameElement>(null);
  const current = useRef(config);
  current.current = config;
  const callback = useRef(onPhase);
  callback.current = onPhase;
  useEffect(() => {
    const frame = ref.current!;
    const parent = frame.parentElement!;
    const obs = new ResizeObserver(() => {
      const width = parent.clientWidth;
      const scale = wide && width > 0 ? Math.min(1, width / 1080) : 1;
      frame.style.setProperty("zoom", String(scale));
      frame.style.width = "100%";
    });
    obs.observe(parent);
    return () => obs.disconnect();
  }, [wide]);
  const send = () =>
    ref.current?.contentWindow?.postMessage(
      { type: "ck-lab-config", config: current.current },
      location.origin,
    );
  useEffect(() => {
    const receive = (e: MessageEvent) => {
      if (
        e.origin !== location.origin ||
        e.source !== ref.current?.contentWindow
      )
        return;
      if (e.data?.type === "ck-lab-ready") send();
      if (e.data?.type === "ck-round-progress")
        callback.current?.(e.data.round);
    };
    window.addEventListener("message", receive);
    send();
    return () => window.removeEventListener("message", receive);
  }, []);
  useEffect(send, [config]);
  return (
    <iframe
      ref={ref}
      title={trUI.label(label)}
      src={"?lang=" + trUI.language + "#studio-preview"}
      onLoad={send}
    />
  );
}
function Pop({
  children,
  title,
  icon: Icon,
  caption,
}: {
  children: ReactNode;
  title: string;
  icon?: LucideIcon;
  caption?: string;
}) {
  const trUI = useKitCopy();
  const root = useRef<HTMLDetailsElement>(null);
  useEffect(() => {
    const close = (e: Event) => {
      if (root.current && !root.current.contains(e.target as Node))
        root.current.open = false;
    };
    const key = (e: KeyboardEvent) => {
      if (e.key === "Escape" && root.current?.open) {
        root.current.open = false;
        root.current.querySelector("summary")?.focus();
      }
    };
    document.addEventListener("pointerdown", close);
    document.addEventListener("keydown", key);
    return () => {
      document.removeEventListener("pointerdown", close);
      document.removeEventListener("keydown", key);
    };
  }, []);
  return (
    <details
      ref={root}
      className="lab-pop"
      onToggle={(e) => {
        if (e.currentTarget.open)
          document
            .querySelectorAll<HTMLDetailsElement>(".lab-pop[open]")
            .forEach((d) => {
              if (d !== root.current) d.open = false;
            });
      }}
    >
      <summary title={trUI.label(title)} aria-label={trUI.label(title)}>
        {Icon && <Icon size={16} />}
        {caption && <span>{trUI.sample(caption)}</span>}
        <ChevronDown size={14} />
      </summary>
      <section>
        <header>
          <strong>{trUI.sample(title)}</strong>
          <button
            aria-label={trUI("Fechar")}
            onClick={() => {
              if (root.current) {
                root.current.open = false;
                root.current.querySelector("summary")?.focus();
              }
            }}
          >
            <X size={15} />
          </button>
        </header>
        {children}
      </section>
    </details>
  );
}
const controls: [keyof Design, string, [string, string, LucideIcon][]][] = [
  [
    "activity",
    "Atividade",
    [
      ["lanes", "Trilhas", GitBranch],
      ["presence", "Presença", Radio],
      ["timeline", "Cronologia", History],
    ],
  ],
  [
    "dialog",
    "Mensagens",
    [
      ["bubbles", "Balões", MessagesSquare],
      ["stream", "Fluxo editorial", AlignLeft],
    ],
  ],
  [
    "navigation",
    "Conversas",
    [
      ["groups", "Seções", LayoutList],
      ["recent", "Recentes", List],
      ["rail", "Avatares", PanelLeft],
      ["agents", "Por agente", Users],
      ["attention", "Pendências", Inbox],
      ["hybrid", "Fixados", Pin],
    ],
  ],
  [
    "writer",
    "Compositor",
    [
      ["full", "Expandido", SquarePen],
      ["line", "Uma linha", Minus],
    ],
  ],
];
function Options({
  design,
  change,
}: {
  design: Design;
  change: (value: Design) => void;
}) {
  const trUI = useKitCopy();
  return (
    <>
      {controls.map(([key, label, values]) => (
        <fieldset key={key}>
          <legend>
            {trUI.label(
              key === "navigation"
                ? "Conversas · abra a lista em telas menores"
                : label,
            )}
          </legend>
          {values.map(([id, text, Icon]) => (
            <button
              key={id}
              aria-pressed={design[key] === id}
              onClick={() => change({ ...design, [key]: id })}
            >
              <Icon size={15} />
              {trUI.sample(text)}
            </button>
          ))}
        </fieldset>
      ))}
    </>
  );
}
function Studio({
  initialSize,
  initial,
  launch,
  start,
  compare,
}: {
  launch: boolean;
  start: number;
  initial?: Design;
  initialSize: 0 | 30 | 100;
  compare: boolean;
}) {
  const trUI = useKitCopy();
  const name = launch ? "Atlas" : "Deriva",
    slug = launch ? "lancamento" : "redacao";
  const [size, scale] = useState(initialSize);
  const compareNav = compare && !!initial;
  const [dual, pair] = useState(compare),
    [phone, narrow] = useState<"auto" | "mobile" | "desktop">(
      compareNav || initialSize ? "desktop" : "auto",
    ),
    [side, show] = useState(0);
  const [width, resize] = useState(window.innerWidth);
  useEffect(() => {
    const onResize = () => resize(window.innerWidth);
    window.addEventListener("resize", onResize);
    return () => window.removeEventListener("resize", onResize);
  }, []);
  const [designs, choose] = useState([
    initial ?? (launch ? atlas : deriva),
    compareNav
      ? {
          ...initial,
          navigation:
            initial.navigation === "groups"
              ? ("agents" as const)
              : ("groups" as const),
        }
      : launch
        ? deriva
        : atlas,
  ]);
  const [focus, zoom] = useState<number | null>(null);
  useEffect(() => {
    if (width <= 850) zoom(null);
  }, [width]);
  const [linked, link] = useState(false);
  const [isolated, isolate] = useState<keyof Design | "">(
    compareNav ? "navigation" : "",
  );
  const [reference, refer] = useState<string>();
  const [invalid, broken] = useState(false);
  const [cancelled, cancel] = useState(false);
  useEffect(
    () => () => {
      if (reference) URL.revokeObjectURL(reference);
    },
    [reference],
  );
  useLinkedScroll(dual && linked && focus === null && !reference);
  function only(k: keyof Design | "") {
    isolate(k);
    if (!k) return;
    choose(([a, b]) => {
      const choices = controls.find(([key]) => key === k)![2];
      const other =
        b[k] !== a[k] ? b[k] : choices.find(([v]) => v !== a[k])![0];
      return [a, { ...a, [k]: other }];
    });
    if (k === "navigation" && width > 850) narrow("desktop");
  }
  const [scene, select] = useState(start),
    [step, mark] = useState(start),
    [epoch, reset] = useState(0),
    [playing, play] = useState(false),
    [speed, rate] = useState(1);
  const timer = useRef(start === 9 ? 3 : start);
  const load = (n: number, run = false) => {
    timer.current = n === 9 ? 3 : n;
    cancel(false);
    select(n);
    mark(n);
    reset((x) => x + 1);
    play(run);
  };
  const change = (i: number, value: Design) => {
    if (designs[i].navigation !== value.navigation && window.innerWidth > 850)
      narrow("desktop");
    choose((ds) =>
      ds.map((d, j) =>
        i === j
          ? value
          : dual && isolated
            ? { ...value, [isolated]: d[isolated] }
            : d,
      ),
    );
  };
  function report(r?: Round) {
    if (!r) return;
    cancel(r.phase === "cancelled");
    if (r.phase === "paused") {
      mark(9);
      play(false);
    } else if (r.phase === "cancelled") {
      play(false);
      mark(0);
    } else if (r.phase === "done") {
      play(false);
      mark(8);
    } else if (r.phase === "review") {
      play(false);
      mark(r.version === 1 ? 6 : 7);
    } else if (r.phase === "blocked") {
      play(false);
      mark(4);
    } else if (r.phase === "running") {
      mark(r.step === 3 ? 5 : r.step + 1);
    }
  }
  const title = cancelled ? "Rodada cancelada" : scenes[step][1];
  const visibleNavigation =
    focus !== null
      ? width > 1000
      : phone === "desktop" ||
        (phone === "auto" && width / (dual ? 2 : 1) > 1000);
  function caption(d: Design) {
    const labels = controls
      .filter(([key]) => key !== "navigation" || visibleNavigation)
      .filter(([key]) => key !== "activity" || [1, 2, 3, 5, 9].includes(step))
      .map(([key, , v]) => v.find((o) => o[0] === d[key])![1]);
    return width < 710
      ? (d.dialog === "stream" ? "Editorial" : "Balões") +
          " · " +
          (d.writer === "full" ? "Completo" : "Uma linha")
      : labels.join(" · ");
  }
  const broadcast = (cmd: LabCommand) => {
    const stamp = crypto.randomUUID();
    const time =
      "09:" +
      String(
        Math.min(
          59,
          20 +
            (typeof cmd === "object" && "editProposal" in cmd
              ? timer.current
              : timer.current++),
        ),
      );
    document
      .querySelectorAll<HTMLIFrameElement>(".lab-panel iframe")
      .forEach((f) =>
        f.contentWindow?.postMessage(
          { type: "ck-lab-command", cmd, time, stamp },
          location.origin,
        ),
      );
  };
  useEffect(() => {
    const listen = (e: MessageEvent) => {
      if (
        e.origin !== location.origin ||
        e.data?.type !== "ck-lab-action" ||
        ![
          ...document.querySelectorAll<HTMLIFrameElement>(".lab-panel iframe"),
        ].some((f) => f.contentWindow === e.source)
      )
        return;
      broadcast(e.data.cmd);
      if (["resolve", "start", "resume"].includes(e.data.cmd)) play(true);
    };
    const dismiss = () =>
      document
        .querySelectorAll<HTMLDetailsElement>(".lab-pop[open]")
        .forEach((el) => (el.open = false));
    window.addEventListener("blur", dismiss);
    window.addEventListener("message", listen);
    return () => {
      window.removeEventListener("message", listen);
      window.removeEventListener("blur", dismiss);
    };
  }, []);
  useEffect(() => {
    if (!playing) return;
    const timer = setTimeout(() => broadcast("tick"), 1850 / speed);
    return () => clearTimeout(timer);
  }, [step, playing, speed, epoch]);

  const replay = () => {
    if (playing) play(false);
    else if ([1, 2, 3, 5].includes(step)) play(true);
    else if (step === 9) {
      broadcast("resume");
      play(true);
    } else load(1, true);
  };
  useEffect(() => {
    document.title = name + " · Playground · Companion Kit";
  }, [name]);
  return (
    <main
      className="ck-studio"
      data-dual={dual}
      data-mobile={focus === null && phone === "mobile" && width > 850}
      data-focus={focus ?? undefined}
      data-ref={!!reference}
      data-wide={focus === null && phone === "desktop" && width > 850}
      data-side={side}
    >
      <header className="lab-bar">
        <LanguageSwitch />
        <a
          href={"#demos/" + slug}
          aria-label={trUI.label("Voltar à demo " + name)}
        >
          <ArrowLeft size={16} />
          <strong>{trUI.sample(name)}</strong>
          {size > 0 && (
            <span className="lab-team-size">
              <Users size={13} />
              {size}
            </span>
          )}
        </a>
        <div className="lab-scenes">
          <Pop title={trUI("Escolher cena")} icon={PanelTop} caption={title}>
            <fieldset className="lab-size">
              <legend>{trUI("Equipe · trocar reinicia a cena")}</legend>
              {([0, 30, 100] as const).map((n) => (
                <button
                  key={n}
                  aria-pressed={n === size}
                  onClick={(e) => {
                    if (n !== size) {
                      scale(n);
                      load(step);
                      if (n && width > 850) narrow("desktop");
                    }
                    e.currentTarget.closest("details")!.open = false;
                  }}
                >
                  {n || 3} {trUI("bots")}
                </button>
              ))}
            </fieldset>
            {scenes.map(([id, label, hint], i) => (
              <button
                className="lab-scene"
                key={id}
                aria-pressed={step === i}
                onClick={(e) => {
                  const d = e.currentTarget.closest("details")!;
                  d.open = false;
                  d.querySelector("summary")?.focus();
                  load(i);
                }}
              >
                <span>
                  {trUI.sample(label)}
                  <small>{trUI.sample(hint)}</small>
                </span>
                {step === i && <Check size={16} />}
              </button>
            ))}
          </Pop>
        </div>
        <div className="lab-transport">
          <button
            aria-label={trUI("Cena anterior")}
            title={trUI("Cena anterior")}
            disabled={step === 0}
            onClick={() => load(step - 1)}
          >
            <StepBack size={15} />
          </button>
          <button
            className="lab-play"
            title={trUI.label(
              playing
                ? "Pausar reprodução"
                : "Reproduzir até a próxima decisão",
            )}
            aria-label={trUI.label(
              playing ? "Pausar reprodução" : "Reproduzir",
            )}
            onClick={replay}
          >
            {playing ? <Pause size={14} /> : <Play size={14} />}
          </button>
          <button
            aria-label={trUI("Próxima cena")}
            title={trUI("Próxima cena")}
            disabled={step === scenes.length - 1}
            onClick={() => load(step + 1)}
          >
            <StepForward size={15} />
          </button>
          <button
            aria-label={trUI("Repetir cena")}
            title={trUI("Reiniciar esta cena")}
            onClick={() => load(step)}
          >
            <RotateCcw size={15} />
          </button>
          <button
            className="lab-speed"
            aria-label={trUI.label("Velocidade " + speed + "×")}
            title={trUI("Alterar velocidade")}
            onClick={() => rate(speed === 1 ? 2 : speed === 2 ? 0.5 : 1)}
          >
            {speed}×
          </button>
        </div>
        <div className="lab-actions">
          <button
            className="lab-phone"
            aria-label={trUI("Alterar largura")}
            title={trUI("Alterar largura")}
            onClick={() =>
              narrow(
                phone === "auto"
                  ? "mobile"
                  : phone === "mobile"
                    ? "desktop"
                    : "auto",
              )
            }
          >
            {phone === "mobile" ? (
              <Smartphone size={16} />
            ) : (
              <Monitor size={16} />
            )}
            {trUI.label(
              phone === "mobile"
                ? "Celular"
                : phone === "desktop"
                  ? "Desktop"
                  : "Auto",
            )}
          </button>
          {dual && (
            <div className="lab-tools">
              <Pop
                title={trUI("Ajustes da comparação")}
                icon={Settings2}
                caption={
                  isolated
                    ? controls.find(([k]) => k === isolated)?.[1]
                    : "Comparação"
                }
              >
                <fieldset>
                  <legend>{trUI("Variar apenas")}</legend>
                  {controls.map(([k, label]) => (
                    <button
                      key={k}
                      aria-pressed={isolated === k}
                      onClick={() => only(k)}
                    >
                      {trUI.sample(label)}
                    </button>
                  ))}
                  <button aria-pressed={!isolated} onClick={() => only("")}>
                    {trUI("Livre")}
                  </button>
                </fieldset>
                <p>
                  {trUI.label(
                    isolated
                      ? "Os outros ajustes mudam juntos em A e B."
                      : "Ajuste cada lado de forma independente.",
                  )}
                </p>
                <button aria-pressed={linked} onClick={() => link(!linked)}>
                  <ArrowDownUp size={15} />
                  {trUI("Sincronizar rolagem")} {linked && <Check size={14} />}
                </button>
                <Reference
                  onFile={(f) => {
                    broken(false);
                    zoom(null);
                    refer(URL.createObjectURL(f));
                    show(0);
                    play(false);
                    document.querySelector<HTMLDetailsElement>(
                      ".lab-tools details",
                    )!.open = false;
                  }}
                />
                <p>
                  {trUI(
                    "Compare A com uma captura do seu dispositivo. A imagem fica nesta aba.",
                  )}
                </p>
              </Pop>
            </div>
          )}
          {!dual && (
            <Pop
              title={trUI("Variantes")}
              icon={SlidersHorizontal}
              caption="Variantes"
            >
              <Options design={designs[0]} change={(v) => change(0, v)} />
              <Favorites
                design={designs[0]}
                apply={(v) => change(0, v)}
                slug={slug}
                size={size}
                label={trUI.label(name)}
              />
            </Pop>
          )}
          <button
            className="lab-compare"
            aria-label={trUI("Comparar")}
            aria-pressed={dual}
            onClick={() => {
              pair(!dual);
              zoom(null);
              refer(undefined);
              isolate("");
              show(0);
              play(false);
              if (!dual) load(step);
            }}
          >
            <Columns2 size={16} />
            {trUI.label(dual ? "Sair de A/B" : "Comparar")}
          </button>
        </div>
      </header>
      <div className="lab-panels">
        {designs.map((design, i) =>
          i && !dual ? null : (
            <section key={i} className="lab-panel" data-index={i}>
              {dual && (
                <header>
                  <b>{trUI.label(i ? "B" : "A")}</b>
                  <Pop
                    title={trUI.label("Variantes " + (i ? "B" : "A"))}
                    icon={SlidersHorizontal}
                    caption={caption(design)}
                  >
                    <Options design={design} change={(v) => change(i, v)} />
                    <Favorites
                      design={design}
                      apply={(v) => change(i, v)}
                      slug={slug}
                      size={size}
                      label={trUI.label(name)}
                    />
                  </Pop>
                  {!reference && (
                    <button
                      className="lab-zoom"
                      title={trUI.label(
                        focus === i ? "Voltar ao par" : "Ver em tamanho real",
                      )}
                      aria-label={trUI.label(
                        focus === i
                          ? "Voltar ao par"
                          : "Ampliar " + (i ? "B" : "A"),
                      )}
                      onClick={() => zoom(focus === i ? null : i)}
                    >
                      {focus === i ? (
                        <Minimize2 size={15} />
                      ) : (
                        <Maximize2 size={15} />
                      )}
                    </button>
                  )}
                  <button className="lab-switch" onClick={() => show(1 - i)}>
                    {trUI("Ver")} {trUI.label(i ? "A" : "B")}
                  </button>
                </header>
              )}
              <Surface
                wide={focus === null && phone === "desktop" && width > 850}
                label={trUI.label(name + " · " + (i ? "B" : "A"))}
                config={{ launch, scene, playing, speed, design, epoch, size }}
                onPhase={i ? undefined : report}
              />
            </section>
          ),
        )}
        {reference && (
          <section className="lab-panel lab-reference" data-index="1">
            <header>
              <b>{trUI("B")}</b>
              {trUI("Referência local")}
              <button className="lab-switch" onClick={() => show(0)}>
                {trUI("Ver A")}
              </button>
              <button
                aria-label={trUI("Remover referência")}
                onClick={() => {
                  refer(undefined);
                  show(0);
                }}
              >
                <X size={16} />
              </button>
            </header>
            {invalid ? (
              <p role="alert">
                {trUI("Imagem inválida. Escolha outra captura.")}
              </p>
            ) : (
              <img
                src={reference}
                alt={trUI("Referência visual escolhida")}
                onError={() => broken(true)}
              />
            )}
          </section>
        )}
      </div>
    </main>
  );
}
export default function TeamLab({ path }: { path: string }) {
  if (path === "studio-preview") return <Frame />;
  const [, slug, mode, scene, code] = path.split("/");
  const size = path.split("/").at(-1);
  const start = scenes.findIndex(([id]) => id === scene);
  return (
    <Studio
      launch={slug === "lancamento"}
      initial={decodeDesign(code ?? "")}
      initialSize={size === "100" ? 100 : size === "30" ? 30 : 0}
      compare={mode === "comparar"}
      start={start < 0 ? 1 : start}
    />
  );
}
