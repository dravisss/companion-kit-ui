"use client";
import { useKitCopy } from "./locale";

import { createContext, useContext, useEffect, useId, useRef, useState, type ReactNode } from "react";
import {
  Activity,
  ChevronRight,
  Pause,
  Play,
  FileText,
  MessageCircle,
  Minus,
  Network,
  Maximize2,
  Minimize2,
  ArrowRight,
  Check,
  CircleAlert,
  ShieldQuestion,
  Eye,
  Mic,
  Moon,
  RotateCcw,
  Sparkles,
  Volume2,
  X,
} from "lucide-react";
import { CharacterArt } from "./character-art";
import "./characters.css";

export const characterNames = {
  sprout: "Gume",
  ghost: "Vulto",
  pebble: "Falha",
  bot: "Relé",
  orb: "Nadir",
  mushroom: "Hifa",
} as const;
export const characterDescriptions = {
  sprout: "Inseto de lâminas vegetais. Fecha as asas como um canivete.",
  ghost: "Uma máscara de perfil, arrastando tiras de tinta.",
  pebble: "Monólito partido. Desliza uma placa sobre a outra.",
  bot: "Ave mecânica. Calibra a lente antes de agir.",
  orb: "Um eclipse entre aros que giram em sentidos opostos.",
  mushroom: "Organismo abissal. Seus filamentos tateiam o espaço.",
} as const;

const expressions = {
  idle: ["Disponível", Eye],
  listening: ["Escutando", Mic],
  speaking: ["Falando", Volume2],
  thinking: ["Planejando", Sparkles],
  working: ["Executando", Activity],
  approval: ["Aguardando aprovação", ShieldQuestion],
  done: ["Concluído", Check],
  sleep: ["Em repouso", Moon],
  error: ["Bloqueado", CircleAlert],
} as const;
export type CharacterId = keyof typeof characterNames;
export type MascotState = keyof typeof expressions;
const states = Object.keys(expressions) as MascotState[];
const cast = Object.keys(characterNames) as CharacterId[];
const next = (state: MascotState) =>
  states[(states.indexOf(state) + 1) % states.length] ?? "idle";

export interface MascotSignals {
  approval?: boolean;
  error?: boolean;
  voice?: "listening" | "speaking" | "off" | "idle";
  activeRuns?: number;
  thinking?: boolean;
  done?: boolean;
  sleep?: boolean;
}
export function resolveMascotState(s: MascotSignals): MascotState {
  if (s.approval) return "approval";
  if (s.error) return "error";
  if (s.voice === "listening" || s.voice === "speaking") return s.voice;
  if (s.thinking) return "thinking";
  if ((s.activeRuns ?? 0) > 0) return "working";
  if (s.done) return "done";
  return s.sleep ? "sleep" : "idle";
}

interface Presence {
  character?: CharacterId;
  state?: MascotState;
  size?: number;
  className?: string;
  onStateChange?: (value: MascotState) => void;
}
export interface ProceduralMascotProps extends Presence {
  demo?: boolean;
  decorative?: boolean;
  interactive?: boolean;
  followCursor?: boolean;
  /** Normalized speech amplitude, 0 to 1. Omit for illustrative motion. */
  amplitude?: number;
  onClick?: () => void;
  label?: string;
  paused?: boolean;
}
function useExpression(
  { state, onStateChange }: Presence,
  initial: MascotState = "idle",
) {
  const [local, setLocal] = useState(initial);
  return [
    state ?? local,
    (value: MascotState) => {
      if (state === undefined) setLocal(value);
      onStateChange?.(value);
    },
  ] as const;
}

/** Track a nearby pointer without storing frame coordinates in React or observing page content. */
function useProximity(enabled: boolean) {
  const ref = useRef<SVGSVGElement>(null);
  useEffect(() => {
    const target = ref.current;
    if (!target || !enabled) return;
    const view = target.ownerDocument.defaultView;
    if (!view) return;
    const reduced = view.matchMedia("(prefers-reduced-motion: reduce)");
    const turn = target.querySelector<SVGGElement>(".ck-char-turn");
    let frame = 0,
      x = 0,
      y = 0,
      inside = false;
    function reset() {
      view?.cancelAnimationFrame(frame);
      frame = 0;
      inside = false;
      if (turn) turn.style.transform = "";
      target
        ?.querySelectorAll<SVGGElement>(".ck-etch-gaze")
        .forEach((g) => (g.style.transform = ""));
      target?.removeAttribute("data-near");
    }
    function draw() {
      frame = 0;
      if (!target || !turn || reduced.matches) return;
      const rect = target.getBoundingClientRect();
      if (!rect.width) return;
      const dx = x - rect.left - rect.width / 2,
        dy = y - rect.top - rect.height / 2;
      const range = rect.width * 0.5 + Math.min(110, rect.width * 0.6);
      const strength = Math.min(
        1,
        Math.max(0, (range - Math.hypot(dx, dy)) / (0.45 * range)),
      );
      if (!strength) {
        if (inside) reset();
        return;
      }
      inside = true;
      const horizontal = (dx / range) * strength,
        vertical = (dy / range) * strength;
      turn.style.transform = `rotate(${horizontal * 7}deg) translate(${horizontal * 5}px,${vertical * 4}px)`;
      target
        .querySelectorAll<SVGGElement>(".ck-etch-gaze")
        .forEach(
          (g) =>
            (g.style.transform = `translate(${horizontal * 4}px,${vertical * 3}px)`),
        );
      target.setAttribute("data-near", "true");
    }
    function move(e: PointerEvent) {
      if (reduced.matches || e.pointerType === "touch") return;
      x = e.clientX;
      y = e.clientY;
      if (!frame && view) frame = view.requestAnimationFrame(draw);
    }
    view.addEventListener("pointermove", move, { passive: true });
    view.addEventListener("blur", reset);
    target.ownerDocument.addEventListener("pointerleave", reset);
    reduced.addEventListener("change", reset);
    return () => {
      reset();
      view.removeEventListener("pointermove", move);
      view.removeEventListener("blur", reset);
      target.ownerDocument.removeEventListener("pointerleave", reset);
      reduced.removeEventListener("change", reset);
    };
  }, [enabled]);
  return ref;
}
function StatusMark({ state, size }: { state: MascotState; size: number }) {
  if (!["done", "error", "approval", "speaking", "listening"].includes(state))
    return null;
  const tiny = size < 40;
  const path =
    state === "done"
      ? "M-9 0l6 6L9-7"
      : state === "approval"
        ? "M0-9V2M0 8v1"
        : state === "error"
          ? "M-7-7 7 7M7-7-7 7"
          : state === "speaking"
            ? "M-8-3v6M0-9V9M8-5V5"
            : "M-4-8q-8 8 0 16M4-8q8 8 0 16";
  return (
    <g transform={tiny ? "translate(162 37) scale(1.7)" : "translate(174 24)"}>
      <g key={state} className="ck-etch-signal">
        <path
          d="M-18-18H9L18-9V18H-18Z"
          fill={
            state === "error"
              ? "#b53b1e"
              : state === "approval"
                ? "#91460d"
                : state === "done"
                  ? "#176449"
                  : "#243ead"
          }
          stroke="#fbf8ef"
          strokeWidth="3"
        />
        <path
          d={path}
          stroke="#fff"
          strokeWidth={tiny ? 5.5 : 3.5}
          strokeLinecap="square"
          strokeLinejoin="miter"
          fill="none"
        />
      </g>
    </g>
  );
}
export type MascotArtProps = {
  id: CharacterId;
  state: MascotState;
  size: number;
  amplitude?: number;
};
export type MascotArtRenderer = (props: MascotArtProps) => ReactNode;
export interface CustomMascotConfig {
  name?: string;
  renderArt: MascotArtRenderer;
}
const CustomMascotContext = createContext<CustomMascotConfig | null>(null);
export function useMascotName(character?: CharacterId) {
  return useContext(CustomMascotContext)?.name ?? (character ? characterNames[character] : undefined);
}
export function MascotArtProvider({
  mascot,
  children,
}: {
  mascot?: CustomMascotConfig;
  children: ReactNode;
}) {
  if (!mascot) return <>{children}</>;
  return (
    <CustomMascotContext.Provider value={mascot}>
      {children}
    </CustomMascotContext.Provider>
  );
}

export function ProceduralMascot(props: ProceduralMascotProps = {}) {
  const trUI = useKitCopy();
  const customMascot = useContext(CustomMascotContext);
  const {
    character = "sprout",
    size = 148,
    decorative = false,
    paused = false,
    followCursor = props.interactive ??
      (!decorative && props.state === undefined),
    interactive = !decorative &&
      (props.state === undefined || !!props.onClick || !!props.onStateChange),
    className = "",
  } = props;
  const [state, change] = useExpression(props);
  const name = customMascot?.name ?? characterNames[character];
  const proximity = useProximity(followCursor && !paused);
  const label =
    trUI.label(props.label) ?? `${name} · ${trUI(expressions[state][0])}`;
  const picture = (
    <svg
      width={size}
      height={size}
      viewBox="0 0 200 200"
      className={`ck-char-svg ${interactive ? "" : className}`}
      data-state={state}
      data-character={customMascot ? "custom" : character}
      data-mini={size <= 88 || undefined}
      data-cut={
        size < 30
          ? "stamp"
          : size < 54
            ? "small"
            : size < 94
              ? "medium"
              : "full"
      }
      data-paused={paused || undefined}
      role={interactive || decorative ? undefined : "img"}
      aria-hidden={interactive || decorative || undefined}
      aria-label={interactive || decorative ? undefined : label}
      ref={proximity}
    >
      <g className="ck-char-turn">
        {customMascot ? (
          customMascot.renderArt({
            id: character,
            state,
            size,
            amplitude: props.amplitude,
          })
        ) : (
          <CharacterArt
            id={character}
            state={state}
            size={size}
            amplitude={props.amplitude}
          />
        )}
      </g>
      <StatusMark state={state} size={size} />
    </svg>
  );
  const [frozen, freeze] = useState<MascotState>();
  if (props.demo)
    return (
      <div className="ck-proof">
        {frozen && (
          <span>
            <ProceduralMascot
              character={character}
              size={32}
              state={frozen}
              paused
            />
            {trUI.sample(expressions[frozen][0])}
          </span>
        )}
        <span>
          <ProceduralMascot
            character={character}
            size={frozen ? 32 : size}
            state={state}
            interactive
            paused={!!frozen}
            onStateChange={change}
          />
          {trUI(expressions[state][0])}
        </span>
        <button
          type="button"
          className="ck-char-button ck-char-choice"
          onClick={() => {
            freeze(frozen ? undefined : state);
            if (!frozen) change(next(state));
          }}
        >
          {trUI.label(frozen ? "Voltar" : "Comparar a 32 px")}
        </button>
      </div>
    );
  return interactive ? (
    <button
      type="button"
      className={`ck-char-button ck-char-tap ${className}`}
      title={props.onClick ? label : label + trUI(" · Próxima expressão")}
      aria-label={props.onClick ? label : label + trUI(" · Próxima expressão")}
      onClick={() => (props.onClick ? props.onClick() : change(next(state)))}
    >
      {picture}
    </button>
  ) : (
    picture
  );
}
export { ProceduralMascot as Mascot };

export interface MascotAvatarProps extends Presence {
  showDot?: boolean;
  paused?: boolean;
  name?: string;
  onClick?: () => void;
  label?: string;
  decorative?: boolean;
}
export function MascotAvatar(props: MascotAvatarProps = {}) {
  const trUI = useKitCopy();
  const {
    character = "sprout",
    size = 52,
    name: suppliedName,
    className = "",
    decorative = false,
  } = props;
  const [state, change] = useExpression(props);
  const mascotName = useMascotName(character);
  const name = suppliedName ?? mascotName;
  const title =
    trUI.label(props.label) ?? `${name} · ${trUI(expressions[state][0])}`;
  const face = (
    <>
      <ProceduralMascot
        character={character}
        state={state}
        decorative
        size={size}
        paused={props.paused}
      />
      {props.showDot !== false && <i aria-hidden="true" data-state={state} />}
    </>
  );
  const classes = "ck-char-avatar " + className;
  if (
    decorative ||
    (!props.onClick && props.state !== undefined && !props.onStateChange)
  )
    return (
      <span
        className={classes}
        aria-hidden={decorative || undefined}
        role={decorative ? undefined : "img"}
        aria-label={decorative ? undefined : title}
      >
        {face}
      </span>
    );
  return (
    <button
      type="button"
      className={"ck-char-button " + classes}
      aria-label={props.onClick ? title : title + trUI(" · Próxima expressão")}
      onClick={() => (props.onClick ? props.onClick() : change(next(state)))}
    >
      {face}
    </button>
  );
}

export interface MascotLauncherProps extends Presence {
  dismissible?: boolean;
  onDismissSummary?: () => void;
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
  onClick?: () => void;
  label?: string;
  controls?: string;
  children?: ReactNode;
  /** Short, host-provided context for the current action. */
  summary?: string;
  actionLabel?: string;
  paused?: boolean;
  /** Opt into the catalog’s self-contained review. */
  demo?: boolean;
}

const actions: Record<MascotState, string> = {
  idle: "Conversar",
  approval: "Revisar",
  error: "Ver impedimento",
  working: "Acompanhar",
  listening: "Ir para voz",
  speaking: "Ir para voz",
  thinking: "Ver plano",
  done: "Ver resultado",
  sleep: "Abrir conversa",
};

/** The launcher never accepts an approval. Its primary action opens the host's surface. */
export function MascotLauncher(props: MascotLauncherProps = {}) {
  const trUI = useKitCopy();
  const {
    open,
    character,
    state = "idle",
    size = 82,
    className = "",
    label,
    controls,
    onClick,
    onOpenChange,
    children,
    summary,
    actionLabel,
    paused,
  } = props;
  const [local, setLocal] = useState(false);
  const shown = open ?? local;
  const panel = useId();
  const description = useId();
  const button = useRef<HTMLButtonElement>(null);
  const preview = children != null;
  const [hiddenSummary, hideSummary] = useState<string>();
  if (props.demo)
    return <LaunchExample {...props} />;
  const notice = JSON.stringify([state, summary, actionLabel]);
  const quiet =
    shown ||
    hiddenSummary === notice ||
    (!summary && !actionLabel && (state === "idle" || state === "sleep"));
  const verb = shown ? "Fechar Companion" : (actionLabel ?? actions[state]);
  function toggle() {
    hideSummary(undefined);
    if (open === undefined) setLocal(!shown);
    onOpenChange?.(!shown);
    onClick?.();
    if (shown) button.current?.focus({ preventScroll: true });
  }
  return (
    <span
      className={"ck-char-launcher " + className}
      data-state={state}
      onKeyDown={(event) => {
        if (event.key === "Escape" && shown) {
          event.stopPropagation();
          toggle();
        }
      }}
    >
      {preview && shown && (
        <span id={panel} className="ck-char-pop">
          {trUI.sample(children)}
        </span>
      )}
      {!quiet && props.dismissible && (
        <button
          className="ck-char-button ck-char-shush"
          type="button"
          aria-label={trUI("Recolher aviso")}
          onClick={() => {
            hideSummary(notice);
            button.current?.focus({ preventScroll: true });
            props.onDismissSummary?.();
          }}
        >
          <X size={14} />
        </button>
      )}
      <span id={description} className="ck-char-sr" role="status">
        {trUI(expressions[state][0])}
        {trUI.sample(summary && " · " + summary)}
      </span>
      <button
        type="button"
        ref={button}
        className="ck-char-button ck-char-trigger"
        disabled={!preview && !onClick && !onOpenChange}
        aria-label={trUI.label(
          (label ?? (shown ? "Fechar Companion" : "Abrir Companion")) +
            (quiet
              ? ""
              : " · " + (summary ?? expressions[state][0]) + " " + verb),
        )}
        aria-describedby={description}
        aria-expanded={shown}
        aria-controls={controls ?? (shown && preview ? panel : undefined)}
        onClick={toggle}
      >
        {!quiet && (
          <span className="ck-char-callout" aria-hidden="true">
            <span>{trUI.sample(summary ?? expressions[state][0])}</span>
            <strong>
              {trUI.sample(verb)}
              <ChevronRight size={14} strokeWidth={2.25} />
            </strong>
          </span>
        )}
        <span className="ck-char-pet">
          <ProceduralMascot
            decorative
            character={character}
            state={state}
            size={size}
            paused={paused}
            followCursor
          />
          {quiet && (
            <span className="ck-char-hint" aria-hidden="true">
              {shown ? <Minus size={13} /> : <MessageCircle size={13} />}
            </span>
          )}
        </span>
      </button>
    </span>
  );
}

/** An isolated host fixture with an explicit review, a recoverable dismissal and a local result. */
function LaunchExample({
  character = "sprout",
  size = 88,
  paused,
  className = "",
}: MascotLauncherProps) {
  const trUI = useKitCopy();
  const [open, change] = useState(false);
  const [done, setDone] = useState(false);
  const [reviewed, setReviewed] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const first = useRef<HTMLButtonElement>(null);
  const id = useId();
  const previous = useRef(false);
  useEffect(() => {
    if (open) first.current?.focus({ preventScroll: true });
    else if (previous.current)
      ref.current
        ?.querySelector<HTMLButtonElement>(".ck-char-trigger")
        ?.focus({ preventScroll: true });
    previous.current = open;
  }, [open]);
  return (
    <div
      ref={ref}
      className={"ck-char-example " + className}
      onKeyDown={(event) => {
        if (event.key === "Escape" && open) {
          event.stopPropagation();
          change(false);
        }
      }}
    >
      <div
        className="ck-char-map"
        role="img"
        aria-label={trUI(
          "Mapa de sete pessoas, com uma ponte entre dois grupos",
        )}
      >
        <div>
          <Network size={16} />
          <strong>{trUI("Mapa da equipe")}</strong>
        </div>
        <svg
          viewBox="0 0 440 172"
          preserveAspectRatio="xMidYMid meet"
          fill="none"
        >
          <g stroke="#b2b2b4" strokeWidth="1.5">
            <path d="M53 95 137 41 221 91 313 50 392 89M137 41 149 137 53 95M149 137 221 91 302 143 392 89 313 50 302 143" />
            <path strokeDasharray="4 5" d="M53 95 221 91 392 89" />
          </g>
          {[
            [53, 95, 14],
            [137, 41, 19],
            [149, 137, 12],
            [221, 91, 25],
            [313, 50, 16],
            [302, 143, 12],
            [392, 89, 13],
          ].map(([x, y, r], i) => (
            <g key={i}>
              <circle cx={x} cy={y} r={r + 5} stroke="#cccbca" />
              <circle
                cx={x}
                cy={y}
                r={r}
                fill={i === 3 ? "#34499b" : i % 2 ? "#858b9d" : "#d99976"}
              />
            </g>
          ))}
        </svg>
      </div>
      <div
        className="ck-char-review"
        id={id}
        hidden={!open}
        role="region"
        aria-label={trUI("Revisão do mapa")}
      >
        <div className="ck-char-review-head">
          <FileText size={16} />
          {trUI("Relatório da equipe")}
          <button
            type="button"
            ref={first}
            aria-label={trUI("Minimizar revisão")}
            className="ck-char-button"
            onClick={() => change(false)}
          >
            <Minus size={16} />
          </button>
        </div>
        <strong>
          {trUI.label(
            done ? "Conexões entre os grupos" : "Gerar a síntese deste mapa?",
          )}
        </strong>
        <p>
          {trUI.label(
            done
              ? "Uma pessoa conecta os dois grupos. Um segundo ponto de contato pode reduzir a dependência dessa ponte."
              : "Vou analisar as sete pessoas do mapa. O resultado fica nesta demonstração.",
          )}
        </p>
        {done ? (
          <button
            type="button"
            className="ck-char-button"
            onClick={() => {
              setDone(false);
              setReviewed(false);
              change(false);
            }}
          >
            <RotateCcw size={14} />
            {trUI("Repetir exemplo")}
          </button>
        ) : (
          <div className="ck-char-review-actions">
            <button
              type="button"
              className="ck-char-button"
              onClick={() => {
                setReviewed(true);
                change(false);
              }}
            >
              {trUI("Agora não")}
            </button>
            <button
              type="button"
              className="ck-char-button"
              onClick={() => {
                setDone(true);
                change(false);
              }}
            >
              <Check size={15} />
              {trUI("Gerar síntese")}
            </button>
          </div>
        )}
      </div>
      <div className="ck-char-corner" hidden={open}>
        <MascotLauncher
          open={false}
          onOpenChange={change}
          dismissible
          controls={id}
          character={character}
          size={size}
          paused={paused}
          state={done ? "done" : "approval"}
          summary={trUI.label(
            done
              ? "Sua síntese está pronta"
              : reviewed
                ? "Revisão pendente"
                : "Posso gerar a síntese?",
          )}
          actionLabel={trUI.label(done ? "Ler síntese" : "Revisar pedido")}
        />
      </div>
    </div>
  );
}

export interface ExpressionControllerProps extends Presence {
  demo?: boolean;
  showPreview?: boolean;
}
export function ExpressionController(props: ExpressionControllerProps = {}) {
  return <Expressions key={props.demo ? "demo" : "host"} {...props} />;
}
function Expressions(props: ExpressionControllerProps) {
  const trUI = useKitCopy();
  const [state, change] = useExpression(props);
  const [sequence, play] = useState<MascotState[]>([]);
  useEffect(() => {
    if (!sequence.length) return;
    const timer = setTimeout(() => {
      change(sequence[0]);
      play(sequence.slice(1));
    }, 850);
    return () => clearTimeout(timer);
  }, [sequence, change]);
  return (
    <div className={"ck-char-controller " + (props.className ?? "")}>
      {props.showPreview !== false && (
        <ProceduralMascot
          character={props.character}
          state={state}
          size={props.size ?? 132}
        />
      )}
      {props.demo && props.showPreview !== false && (
        <div className="ck-proof">
          {sequence.length ? (
            <button
              className="ck-char-button ck-char-choice"
              type="button"
              onClick={() => play([])}
            >
              {trUI("Pausar")}
            </button>
          ) : (
            <>
              <button
                type="button"
                className="ck-char-button ck-char-choice"
                onClick={() => {
                  change("listening");
                  play(["speaking", "idle"]);
                }}
              >
                {trUI("Voz")} <Play size={13} />
              </button>
              <button
                type="button"
                className="ck-char-button ck-char-choice"
                onClick={() => {
                  change("thinking");
                  play(["working", "approval"]);
                }}
              >
                {trUI("Tarefa")} <Play size={13} />
              </button>
            </>
          )}
        </div>
      )}
      <div
        className="ck-char-expressions"
        role="group"
        aria-label={trUI("Estado do personagem")}
      >
        {states.map((s) => {
          const [text, Icon] = expressions[s];
          return (
            <button
              type="button"
              className="ck-char-button ck-char-choice"
              key={s}
              aria-pressed={state === s}
              onClick={() => {
                play([]);
                change(s);
              }}
            >
              <Icon aria-hidden size={16} />
              {trUI.label(s === "approval" ? "Aprovação" : text)}
            </button>
          );
        })}
      </div>
    </div>
  );
}

interface NoticeProps extends Presence {
  demo?: boolean;
  children?: ReactNode;
  onDismiss?: () => void;
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
  onAction?: () => void;
  actionLabel?: string;
}
function useNotice(props: NoticeProps) {
  const trUI = useKitCopy();
  const [local, setLocal] = useState(true);
  const visible = props.open ?? local;
  function toggle(value: boolean) {
    if (props.open === undefined) setLocal(value);
    props.onOpenChange?.(value);
    if (!value) props.onDismiss?.();
  }
  const restore =
    props.demo &&
    props.open === undefined &&
    !props.onDismiss &&
    !props.onOpenChange &&
    props.children === undefined ? (
      <button
        type="button"
        className="ck-char-button ck-char-choice"
        onClick={() => toggle(true)}
      >
        <RotateCcw size={15} aria-hidden />
        {trUI("Mostrar novamente")}
      </button>
    ) : null;
  const dismiss =
    props.open === undefined || props.onDismiss || props.onOpenChange ? (
      <button
        type="button"
        className="ck-char-button ck-char-dismiss"
        aria-label={trUI("Dispensar")}
        onClick={() => toggle(false)}
      >
        <X size={16} aria-hidden />
      </button>
    ) : null;
  return { visible, restore, dismiss };
}
export function SpeechBubble(props: NoticeProps = {}) {
  const trUI = useKitCopy();
  const { visible, restore, dismiss } = useNotice(props);
  if (!visible) return restore;
  if (!props.demo && props.children == null) return null;
  return (
    <div className={"ck-char-speech " + (props.className ?? "")}>
      <ProceduralMascot
        decorative
        size={props.size ?? 66}
        character={props.character}
        state={props.state ?? "speaking"}
      />
      <div className="ck-char-pop">
        <div>
          <div role="status">
            {trUI.sample(props.children ?? "Separei as referências.")}
          </div>
          {props.onAction && (
            <button
              type="button"
              className="ck-char-button ck-char-action"
              onClick={props.onAction}
            >
              {trUI.sample(props.actionLabel || (props.demo ? "Conferir referências" : "Ver detalhes"))}
            </button>
          )}
        </div>
        {dismiss}
      </div>
    </div>
  );
}

export interface ActivityIndicatorProps extends Presence {
  demo?: boolean;
  count?: number;
  label?: string;
}
export function ActivityIndicator(props: ActivityIndicatorProps = {}) {
  const trUI = useKitCopy();
  const [state, change] = useExpression(props, "working");
  const { count, label, className = "" } = props;
  const [text, Icon] = expressions[state];
  const content = (
    <>
      <Icon size={16} aria-hidden />
      <span>{trUI.sample(label ?? text)}</span>
      {count !== undefined && <strong>{count}</strong>}
    </>
  );
  const style = "ck-char-activity " + className;
  if (props.demo)
    return (
      <div className="ck-proof">
        <ActivityIndicator
          state={state}
          count={state === "working" ? 3 : undefined}
        />
        <button
          className="ck-char-button ck-char-choice"
          type="button"
          onClick={() => change(state === "working" ? "done" : "working")}
        >
          {trUI.label(state === "working" ? "Simular conclusão" : "Reiniciar")}
        </button>
      </div>
    );
  if (props.onStateChange)
    return (
      <button
        type="button"
        className={"ck-char-button " + style}
        data-state={state}
        onClick={() => change(next(state))}
        aria-label={trUI.label(`${label ?? text} · Próxima expressão`)}
      >
        {content}
      </button>
    );
  return (
    <span role="status" className={style} data-state={state}>
      {content}
    </span>
  );
}

export function MascotNotification(props: NoticeProps = {}) {
  const trUI = useKitCopy();
  const { visible, restore, dismiss } = useNotice(props);
  const [detail, setDetail] = useState(false);
  const [decision, decide] = useState("");
  if (!visible)
    return (
      restore && (
        <div className="ck-proof">
          {!props.onAction &&
            !props.children &&
            (props.state ?? "approval") === "approval" && (
              <small>{trUI("Decisão pendente")}</small>
            )}
          {restore}
        </div>
      )
    );
  const {
    state = "approval",
    character,
    children,
    actionLabel,
    onAction,
  } = props;
  const demo = props.demo && children === undefined && !onAction;
  if (!demo && children == null && !onAction) return null;
  if (demo && state === "approval" && decision)
    return (
      <div className="ck-proof">
        <span role="status">{trUI.sample(decision)}</span>
        <button
          className="ck-char-button ck-char-choice"
          type="button"
          onClick={() => {
            decide("");
            setDetail(false);
          }}
        >
          {trUI("Reiniciar")}
        </button>
      </div>
    );
  return (
    <div className={"ck-char-note " + (props.className ?? "")}>
      <ProceduralMascot
        decorative
        state={state}
        character={character}
        size={props.size ?? 68}
      />
      <div>
        <div role="status">
          <strong>{trUI(expressions[state][0])}</strong>
          <div>
            {trUI.sample(
              children ??
                (!demo ? null : state === "approval"
                  ? "Gerar o relatório final?"
                  : "Pesquisa organizacional"),
            )}
          </div>
        </div>
        {(demo || onAction) && (
          <button
            type="button"
            className="ck-char-button ck-char-action"
            aria-expanded={demo ? detail : undefined}
            onClick={() => (onAction ? onAction() : setDetail(!detail))}
          >
            {trUI.sample(
              actionLabel ?? (detail ? "Ocultar detalhes" : "Ver detalhes"),
            )}
            <ArrowRight size={15} aria-hidden />
          </button>
        )}
        {demo && detail && (
          <>
            <p>
              {trUI(
                "O relatório usará as referências desta conversa. Nenhum arquivo será enviado.",
              )}
            </p>
            {state === "approval" && (
              <div className="ck-proof">
                <button
                  type="button"
                  className="ck-char-button ck-char-choice"
                  onClick={() => decide("Pedido recusado")}
                >
                  {trUI("Recusar")}
                </button>
                <button
                  type="button"
                  className="ck-char-button ck-char-choice"
                  onClick={() => decide("Geração autorizada na simulação")}
                >
                  {trUI("Aprovar")}
                </button>
              </div>
            )}
          </>
        )}
      </div>
      {dismiss}
    </div>
  );
}

export interface MascotPlaygroundProps extends Presence {
  onCharacterChange?: (value: CharacterId) => void;
  paused?: boolean;
  onPausedChange?: (value: boolean) => void;
}
const opticalSizes = [16, 24, 32, 48, 64, 128, 256] as const;

export function MascotPlayground(props: MascotPlaygroundProps = {}) {
  const trUI = useKitCopy();
  const [local, setLocal] = useState<CharacterId>("sprout");
  const [stop, setStop] = useState(false);
  const [small, setSmall] = useState(false);
  const [dark, backdrop] = useState(false);
  const zoom = useRef<HTMLButtonElement>(null);
  const [state, change] = useExpression(props);
  const character = props.character ?? local;
  const custom = useContext(CustomMascotContext);
  const paused = props.paused ?? stop;
  const [scale, resize] = useState(256);
  const actual = props.size ?? scale;
  return (
    <div className={"ck-char-lab " + (props.className ?? "")}>
      <div className="ck-char-stage" data-mini={small}>
        <div aria-hidden className="ck-etch-register">
          <i />
          <i />
          <i />
          <i />
        </div>
        <div className="ck-char-caption" role="status">
          <strong>{custom?.name ?? (custom ? trUI("Companion") : characterNames[character])}</strong>
          {trUI(expressions[state][0])}
        </div>
        <div className="ck-char-controls">
          <button
            type="button"
            className="ck-char-button"
            ref={zoom}
            aria-pressed={small}
            aria-label={trUI.label(
              small ? "Ampliar personagem" : "Ver em miniatura",
            )}
            title={trUI.label(
              small ? "Ampliar personagem" : "Ver em miniatura",
            )}
            onClick={() => setSmall(!small)}
          >
            {small ? <Maximize2 size={16} /> : <Minimize2 size={16} />}
          </button>
          <button
            type="button"
            className="ck-char-button ck-char-pause"
            onClick={() => {
              setStop(!paused);
              props.onPausedChange?.(!paused);
            }}
            aria-label={trUI.label(
              paused ? "Retomar movimento" : "Pausar movimento",
            )}
            title={trUI.label(
              paused ? "Retomar movimento" : "Pausar movimento",
            )}
            aria-pressed={paused}
          >
            {paused ? <Play size={16} /> : <Pause size={16} />}
          </button>
        </div>
        {small ? (
          <MascotLauncher
            character={character}
            state={state}
            size={74}
            paused={paused}
            open={false}
            label={trUI("Ampliar personagem")}
            actionLabel={trUI("Ampliar")}
            onClick={() => {
              setSmall(false);
              zoom.current?.focus({ preventScroll: true });
            }}
          />
        ) : (
          <ProceduralMascot
            character={character}
            state={state}
            size={actual}
            followCursor
            paused={paused}
            interactive
            onStateChange={change}
          />
        )}
      </div>
      {small && (
        <div className="ck-proof" data-proof={dark ? "dark" : "light"}>
          {[16, 32, 74].map((px) => (
            <span key={px}>
              <ProceduralMascot
                character={character}
                state={state}
                size={px}
                paused={paused}
              />
              {px} {trUI("px")}
            </span>
          ))}
          <button
            type="button"
            className="ck-char-button ck-char-choice"
            onClick={() => backdrop(!dark)}
          >
            {trUI("Fundo")} {trUI.label(dark ? "claro" : "escuro")}
          </button>
        </div>
      )}
      {!small && props.size === undefined && (
        <div
          className="ck-etch-sizes"
          role="group"
          aria-label={trUI("Tamanho em pixels")}
        >
          {opticalSizes.map((width) => (
            <button
              key={width}
              className="ck-char-button"
              type="button"
              aria-label={trUI.label(width + " pixels")}
              aria-pressed={width === actual}
              onClick={() => resize(width)}
            >
              {width}
            </button>
          ))}
        </div>
      )}
      <div className="ck-char-options">
        {!custom && (<>
        <div
          className="ck-char-cast"
          role="group"
          aria-label={trUI("Personagem")}
        >
          {cast.map((id) => (
            <button
              key={id}
              type="button"
              className="ck-char-button ck-char-choice"
              aria-pressed={character === id}
              onClick={() => {
                setLocal(id);
                props.onCharacterChange?.(id);
              }}
            >
              <ProceduralMascot
                character={id}
                state="idle"
                decorative
                size={54}
                paused
              />
              {characterNames[id]}
            </button>
          ))}
        </div>
        <p className="ck-etch-line">{trUI(characterDescriptions[character])}</p>
        </>)}
        <ExpressionController
          showPreview={false}
          state={state}
          onStateChange={change}
        />
      </div>
    </div>
  );
}
