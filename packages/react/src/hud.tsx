"use client";
import { useKitCopy } from "./locale";

import {
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  useId,
  type ReactNode,
  type KeyboardEvent as ReactKeyboardEvent,
  type PointerEvent as ReactPointerEvent,
} from "react";
import type { Snapshot, VoiceState, Message } from "@companion-kit/core";
import {
  ArrowUpRight,
  Check,
  ChevronDown,
  GripVertical,
  Mic,
  MicOff,
  Minus,
  PhoneOff,
  ScanEye,
  ShieldCheck,
  RotateCcw,
  Square,
  X,
  TriangleAlert,
  MessagesSquare,
  AudioLines,
} from "lucide-react";
import {
  ProceduralMascot,
  resolveMascotState,
  type CharacterId,
} from "./characters";
import { AgentComposer, type AgentComposerProps } from "./conversation";
import "./hud.css";

type Point = { x: number; y: number };
type Rect = Point & { width: number; height: number };
type HUDVoiceAction =
  "connect" | "mute" | "unmute" | "interrupt" | "disconnect";
export interface CompanionHUDProps {
  /** Shape of the parked presence. Expanded variants share the same controls and draft. */
  variant?: "panel" | "pill" | "orb";
  demo?: boolean;
  snapshot?: Snapshot;
  character?: CharacterId;
  pageFocus?: string;
  title?: string;
  activity?: string;
  progress?: number;
  expanded?: boolean;
  defaultExpanded?: boolean;
  onExpandedChange?: (open: boolean) => void;
  composer?: AgentComposerProps;
  renderUserMessage?: (message: Message) => ReactNode;
  revisionDrafts?: ReadonlyMap<string, string>;
  renderComposer?: (props: AgentComposerProps) => ReactNode;
  onDecision?: (
    approvalId: string,
    decision: "approve" | "reject",
  ) => boolean | void | Promise<boolean | void>;
  onOpen?: () => void;
  /** Returns to a parked mascot while preserving the host conversation. */
  onMinimize?: () => void;
  onVoice?: (action: HUDVoiceAction) => void | Promise<void>;
  simulatedVoice?: boolean;
  simulatedChat?: boolean;
  /** Exposes a dedicated, explicit start button for local microphone measurement. */
  localMicrophone?: boolean;
  /** Stream levels to the meter without re-rendering the host or its draft. */
  subscribeLevel?: (listener: (level: number) => void) => () => void;
  level?: number;
  host?: ReactNode;
  children?: ReactNode;
  /** Protected rectangles in coordinates relative to the HUD's positioning container. */
  avoid?: readonly Rect[];
  className?: string;
}
const validLevel = (v?: number): v is number =>
  typeof v === "number" && Number.isFinite(v) && v >= 0 && v <= 1;
const clamp = (v: number, low: number, high: number) =>
  Math.max(low, Math.min(v, high));
const anchors = [
  "Superior esquerdo",
  "Superior central",
  "Superior direito",
  "Centro à esquerda",
  "Centro",
  "Centro à direita",
  "Inferior esquerdo",
  "Inferior central",
  "Inferior direito",
];
const pad = 10;
const bounds = (w: number, h: number, width: number, height: number) => ({
  width,
  height,
  maxX: Math.max(0, w - width - 2 * pad),
  maxY: Math.max(0, h - height - 2 * pad),
});
type Limits = ReturnType<typeof bounds>;
function position(anchor: Point, box: Limits, avoid: readonly Rect[]) {
  const { width, height, maxX, maxY } = box;
  const x = pad + maxX * anchor.x,
    y = pad + maxY * anchor.y;
  // Candidate stops are the host edges, user position and each exclusion edge.
  const xs = new Set([x, pad, pad + maxX]),
    ys = new Set([y, pad, pad + maxY]);
  const zones = avoid.filter(
    (r) =>
      r.width > 0 &&
      r.height > 0 &&
      [r.x, r.y, r.width, r.height].every(Number.isFinite),
  );
  for (const zone of zones) {
    xs.add(clamp(zone.x - width - 6, pad, pad + maxX));
    xs.add(clamp(zone.x + zone.width + 6, pad, pad + maxX));
    ys.add(clamp(zone.y - height - 6, pad, pad + maxY));
    ys.add(clamp(zone.y + zone.height + 6, pad, pad + maxY));
  }
  let best = { x, y },
    least = Infinity,
    distance = Infinity;
  for (const left of xs)
    for (const top of ys) {
      const travel = (left - x) ** 2 + (top - y) ** 2;
      if (least === 0 && travel >= distance) continue;
      let overlap = 0;
      for (const z of zones)
        overlap +=
          Math.max(
            0,
            Math.min(left + width, z.x + z.width) - Math.max(left, z.x),
          ) *
          Math.max(
            0,
            Math.min(top + height, z.y + z.height) - Math.max(top, z.y),
          );
      if (overlap < least || (overlap === least && travel < distance)) {
        least = overlap;
        distance = travel;
        best = { x: left, y: top };
      }
    }
  return { x: Math.round(best.x), y: Math.round(best.y) };
}
function near(n: number, range: number, snap: boolean, initial: number) {
  if (!range) return initial;
  const v = clamp(n - pad, 0, range);
  if (snap) {
    if (v < Math.min(20, range * 0.2)) return 0;
    if (range - v < Math.min(20, range * 0.2)) return 1;
    if (Math.abs(range * 0.5 - v) < Math.min(12, range * 0.1)) return 0.5;
  }
  return v / range;
}
function useParking(avoid: readonly Rect[]) {
  const root = useRef<HTMLDivElement>(null),
    plate = useRef<HTMLElement>(null),
    grip = useRef<HTMLButtonElement>(null);
  const [box, measure] = useState(() => bounds(0, 0, 0, 0));
  const [anchor, move] = useState<Point>({ x: 1, y: 1 });
  const [dragging, setDragging] = useState(false);
  const [placing, setPlacing] = useState(false);
  const drag = useRef<{
    pointer: number;
    client: Point;
    start: Point;
    scale: Point;
    anchor: Point;
    moved: boolean;
  } | null>(null);
  const suppress = useRef(false);
  const at = position(anchor, box, avoid);
  // CSS anchors follow intrinsic size within the same frame. The measured
  // delta only offsets collisions, avoiding a one-frame jump when opening.
  const offsetX = at.x - pad - anchor.x * box.maxX;
  const offsetY = at.y - pad - anchor.y * box.maxY;
  const style = {
    left:
      "calc(" +
      anchor.x * 100 +
      "% + " +
      (pad * (1 - 2 * anchor.x) + offsetX) +
      "px)",
    top:
      "calc(" +
      anchor.y * 100 +
      "% + " +
      (pad * (1 - 2 * anchor.y) + offsetY) +
      "px)",
    transform: "translate(" + -100 * anchor.x + "%, " + -100 * anchor.y + "%)",
  };
  useLayoutEffect(() => {
    const outer = root.current!,
      inner = plate.current!;
    function resize() {
      const next = bounds(
        outer.clientWidth,
        outer.clientHeight,
        inner.offsetWidth,
        inner.offsetHeight,
      );
      measure((old) =>
        old.maxX === next.maxX &&
        old.maxY === next.maxY &&
        old.width === next.width &&
        old.height === next.height
          ? old
          : next,
      );
    }
    resize();
    const observer = new ResizeObserver(resize);
    observer.observe(outer);
    observer.observe(inner);
    return () => observer.disconnect();
  }, []);
  function park(x: number, y: number, snap = false) {
    move({
      x: near(x, box.maxX, snap, anchor.x),
      y: near(y, box.maxY, snap, anchor.y),
    });
  }
  function begin(e: ReactPointerEvent<HTMLButtonElement>) {
    if (e.button !== 0 || !e.isPrimary || !root.current) return;
    const outer = root.current,
      rect = outer.getBoundingClientRect();
    suppress.current = false;
    drag.current = {
      pointer: e.pointerId,
      client: { x: e.clientX, y: e.clientY },
      start: at,
      scale: {
        x: outer.clientWidth / rect.width,
        y: outer.clientHeight / rect.height,
      },
      anchor,
      moved: false,
    };
    e.currentTarget.setPointerCapture(e.pointerId);
  }
  function update(e: ReactPointerEvent<HTMLButtonElement>, finish = false) {
    const d = drag.current;
    if (!d || d.pointer !== e.pointerId) return;
    const dx = (e.clientX - d.client.x) * d.scale.x,
      dy = (e.clientY - d.client.y) * d.scale.y;
    if (!d.moved && Math.hypot(dx, dy) >= 4) {
      d.moved = true;
      setDragging(true);
    }
    if (d.moved) park(d.start.x + dx, d.start.y + dy, finish);
    if (finish) {
      suppress.current = d.moved;
      drag.current = null;
      setDragging(false);
    }
  }
  function cancel() {
    if (!drag.current) return;
    move(drag.current.anchor);
    drag.current = null;
    setDragging(false);
    suppress.current = true;
  }
  function keys(e: ReactKeyboardEvent<HTMLButtonElement>) {
    const distance = e.shiftKey ? 48 : 12;
    const dirs: Record<string, Point> = {
      ArrowUp: { x: 0, y: -distance },
      ArrowDown: { x: 0, y: distance },
      ArrowLeft: { x: -distance, y: 0 },
      ArrowRight: { x: distance, y: 0 },
    };
    if (e.key === "Home" || e.key === "End") {
      e.preventDefault();
      const n = e.key === "Home" ? 0 : 1;
      move({ x: n, y: n });
    }
    if (dirs[e.key]) {
      e.preventDefault();
      park(at.x + dirs[e.key].x, at.y + dirs[e.key].y);
    }
  }
  function choose(i: number) {
    move({ x: (i % 3) / 2, y: Math.floor(i / 3) / 2 });
    setPlacing(false);
    grip.current?.focus({ preventScroll: true });
  }
  return {
    root,
    plate,
    grip,
    at,
    style,
    anchor,
    dragging,
    placing,
    setPlacing,
    choose,
    cancel,
    dragProps: {
      onPointerDown: begin,
      onPointerMove: (e: ReactPointerEvent<HTMLButtonElement>) => update(e),
      onPointerUp: (e: ReactPointerEvent<HTMLButtonElement>) => update(e, true),
      onPointerCancel: cancel,
      onLostPointerCapture: cancel,
      onKeyDown: keys,
      onClick: (e: React.MouseEvent<HTMLButtonElement>) => {
        if (suppress.current && e.detail !== 0) {
          suppress.current = false;
          return;
        }
        setPlacing((prev) => !prev);
      },
    },
  };
}
const voices = {
  listening: "Escutando",
  speaking: "Falando",
  muted: "Microfone silenciado",
  off: "Voz desligada",
  connecting: "Conectando",
  error: "Erro de áudio",
};
function Dial({ progress }: { progress?: number }) {
  return (
    <svg
      className="ck-hud-dial"
      viewBox="0 0 52 52"
      aria-hidden="true"
      fill="none"
    >
      <circle
        cx="26"
        cy="26"
        r="23.5"
        stroke="currentColor"
        strokeOpacity=".24"
        strokeWidth="1.5"
      />
      {validLevel(progress) && (
        <circle
          cx="26"
          cy="26"
          r="23.5"
          pathLength="100"
          stroke="var(--ck-hud-accent)"
          strokeWidth="2.4"
          strokeLinecap="round"
          transform="rotate(-90 26 26)"
          strokeDasharray={String(progress * 100) + " 100"}
        />
      )}
    </svg>
  );
}
function Signal({
  level: initial,
  subscribe,
  muted,
}: {
  level?: number;
  subscribe?: CompanionHUDProps["subscribeLevel"];
  muted: boolean;
}) {
  const trUI = useKitCopy();
  const [sample, set] = useState(0);
  useEffect(() => {
    if (muted || !subscribe) {
      set(0);
      return;
    }
    return subscribe((value) =>
      set(validLevel(value) ? Math.round(value * 100) / 100 : 0),
    );
  }, [subscribe, muted]);
  const level = muted ? 0 : subscribe ? sample : (initial ?? 0);
  return (
    <span
      className="ck-hud-level"
      role="meter"
      aria-label={trUI("Nível de áudio")}
      aria-valuenow={Math.round(level * 100)}
      aria-valuemin={0}
      aria-valuemax={100}
    >
      {Array.from({ length: 12 }, (_, i) => (
        <i key={i} data-lit={level > i / 12} />
      ))}
    </span>
  );
}
type DemoMessage = { role: "user" | "assistant"; text: string; id: string };
const demoMessages: DemoMessage[] = [
  {
    id: "initial",
    role: "assistant",
    text: "Posso citar as entrevistas no parecer?",
  },
];
export function CompanionHUD(props: CompanionHUDProps = {}) {
  const trUI = useKitCopy();
  const {
    snapshot: s,
    character = "sprout",
    composer,
    renderComposer,
    onOpen,
    onDecision,
    onVoice,
    level,
    localMicrophone,
    subscribeLevel,
    host,
    avoid = [],
    className = "",
    children,
  } = props;
  const demo = props.demo === true && !s && !composer && !onVoice && !onDecision && !renderComposer;
  const [ownOpen, show] = useState(props.defaultExpanded ?? false);
  const expanded = props.expanded ?? ownOpen;
  const [demoVoice, talk] = useState<VoiceState["status"]>("off");
  const [demoDecision, decide] = useState<"approve" | "reject">();
  const [messages, append] = useState(demoMessages);
  const [voiceFailure, voiceError] = useState("");
  const [pendingVoice, voiceBusy] = useState(false);
  const voiceToken = useRef(0);
  const decisionToken = useRef(0);
  const [decision, receipt] = useState<{
    id: string;
    state: "busy" | "sent" | "failed";
  }>();
  const [seeAll, history] = useState(false);
  const toggle = useRef<HTMLButtonElement>(null);
  const mic = useRef<HTMLButtonElement>(null);
  const id = useId(),
    parking = useParking(avoid);
  const scope = JSON.stringify([
    s?.scope.tenantId,
    s?.scope.workspaceId,
    s?.scope.sessionId,
  ]);
  const gate =
    s?.approvals.find((a) => a.status === "pending") ??
    (demo && !demoDecision
      ? {
          id: "demo-approval",
          title: "Incluir os depoimentos?",
          description:
            "Os trechos selecionados serão citados no parecer interno.",
          runId: "R24",
        }
      : undefined);
  const key = JSON.stringify([scope, gate?.id, gate?.runId]);
  const responding = decision?.id === key ? decision.state : undefined;
  const voice = demo ? demoVoice : (s?.voice.status ?? "off");
  const speaking = voice === "speaking",
    muted = voice === "muted",
    connected = voice === "listening" || speaking || muted,
    connecting = voice === "connecting";
  const canVoice =
    demo || (!!onVoice && (!s || s.capabilities.voice.support === "supported"));
  const described = !!(gate?.title?.trim() || gate?.description?.trim());
  const canDecide =
    demo ||
    (!!onDecision && (!s || s.capabilities.approvals.support === "supported"));
  const running =
    s?.runs.filter(
      (r) =>
        r.status === "running" ||
        r.status === "queued" ||
        r.status === "waiting",
    ) ?? [];
  const current = gate
    ? s?.runs.find((r) => r.id === gate.runId)
    : (running[0] ?? s?.runs.at(-1));
  const tasks = s?.tasks.filter((t) => t.runId === current?.id) ?? [];
  const active = tasks.find((t) => t.status === "running");
  const failed = current?.status === "failed";
  const ready = current?.status === "completed";
  const progress =
    props.progress ?? active?.progress ?? (demo ? 0.65 : undefined);
  const title =
    props.pageFocus ||
    (props.title ??
      current?.label ??
      (demo ? "Parecer do conselho" : "Companion"));
  const activity =
    props.activity ??
    active?.title ??
    (demo ? "Mapear as decisões" : undefined);
  const state = resolveMascotState({
    approval: !!gate,
    error: failed || voice === "error",
    voice: speaking || voice === "listening" ? voice : "off",
    activeRuns: running.length + (demo ? 1 : 0),
    done: ready,
  });
  const caption = gate
    ? "Revisar ação"
    : failed
      ? "Execução interrompida"
      : connected || connecting || voice === "error"
        ? voices[voice]
        : ready
          ? "Concluído"
          : current?.status === "waiting"
            ? "Aguardando"
            : current?.status === "cancelled"
              ? "Cancelado"
              : current?.status === "queued"
                ? "Na fila"
                : (activity ?? (running.length ? "Em execução" : "Disponível"));
  const rows = demo
    ? messages
    : (s?.messages.filter((m) => m.role === "assistant" || m.role === "user") ??
      []);
  // Keep the first visible message mounted while incoming events extend the tail.
  const [anchor, freeze] = useState<{ scope: string; id: string }>();
  const [updates, notify] = useState(false);
  const start =
    anchor?.scope === scope ? rows.findIndex((m) => m.id === anchor.id) : -1;
  const recent = rows.filter(
    (m, i) =>
      i >= (start >= 0 ? start : rows.length - (seeAll ? 12 : 2)) ||
      props.revisionDrafts?.has(m.id),
  );
  const viewport = useRef<HTMLDivElement>(null);
  const lastMessage = rows.at(-1);
  const follow = useRef(true);
  const previousMessage = useRef(lastMessage?.id);
  // Voice changes both the sticky strip and the transcript in one render.
  useLayoutEffect(() => {
    const el = viewport.current;
    if (
      el &&
      expanded &&
      follow.current &&
      !el.contains(document.activeElement)
    ) {
      el.scrollTop = el.scrollHeight;
    }
  }, [voice, expanded]);
  useLayoutEffect(() => {
    follow.current = true;
    freeze(undefined);
    notify(false);
    const el = viewport.current;
    if (!el || !expanded) return;
    const observer = new ResizeObserver(() => {
      if (follow.current && !el.contains(document.activeElement))
        el.scrollTop = el.scrollHeight;
    });
    observer.observe(el);
    return () => observer.disconnect();
  }, [expanded, scope]);
  useLayoutEffect(() => {
    const el = viewport.current;
    if (!el || !expanded) return;
    // Keep history inspection stable while an answer streams.
    const sent =
      lastMessage?.role === "user" &&
      lastMessage.id !== previousMessage.current;
    previousMessage.current = lastMessage?.id;
    if (sent) {
      follow.current = true;
      freeze(undefined);
      notify(false);
    } else if (!follow.current) notify(true);
    if (follow.current && !el.querySelector(".ck-rev-editor:focus-within"))
      el.scrollTop = el.scrollHeight;
  }, [expanded, scope, lastMessage?.id, lastMessage?.text, gate?.id]);
  useLayoutEffect(() => {
    if (parking.placing && viewport.current) viewport.current.scrollTop = 0;
  }, [parking.placing]);
  const count = tasks.filter((t) => t.status === "completed").length;
  useEffect(() => {
    history(false);
  }, [scope]);
  useEffect(() => {
    voiceToken.current++;
    voiceBusy(false);
    voiceError("");
  }, [scope, localMicrophone, props.simulatedVoice]);
  function expand(open: boolean) {
    parking.setPlacing(false);
    if (props.expanded === undefined) show(open);
    props.onExpandedChange?.(open);
    if (!open) toggle.current?.focus({ preventScroll: true });
  }
  async function control(action: HUDVoiceAction) {
    if (action !== "disconnect" && (!canVoice || pendingVoice)) return;
    if (action === "connect" && !expanded) expand(true);
    const restoreFocus =
      action === "disconnect" &&
      localMicrophone &&
      parking.plate.current?.querySelector(".ck-hud-off:focus");
    const generation = ++voiceToken.current;
    voiceBusy(true);
    voiceError("");
    try {
      if (demo)
        talk(
          action === "mute"
            ? "muted"
            : action === "disconnect"
              ? "off"
              : "listening",
        );
      else await onVoice?.(action);
    } catch (error) {
      if (voiceToken.current === generation) {
        voiceError(
          localMicrophone &&
            error instanceof Error &&
            error.name === "NotAllowedError"
            ? "Permissão negada. Libere o microfone no navegador ou continue por texto."
            : localMicrophone &&
                error instanceof Error &&
                error.name === "NotFoundError"
              ? "Nenhum microfone encontrado. Conecte um dispositivo e tente novamente."
              : "Não foi possível controlar o áudio.",
        );
      }
    } finally {
      if (voiceToken.current === generation) {
        voiceBusy(false);
        if (restoreFocus)
          requestAnimationFrame(() => {
            if (document.activeElement === document.body)
              mic.current?.focus({ preventScroll: true });
          });
      }
    }
  }
  async function answer(value: "approve" | "reject") {
    if (
      !canDecide ||
      !gate ||
      (value === "approve" && !described) ||
      responding === "busy" ||
      responding === "sent"
    )
      return;
    const token = ++decisionToken.current;
    receipt({ id: key, state: "busy" });
    if (demo) {
      decide(value);
      append((old) => [
        ...old,
        {
          role: "assistant",
          text:
            value === "approve"
              ? "Vou incluir os trechos autorizados."
              : "Vou seguir apenas com as atas.",
          id: "decision",
        },
      ]);
      return;
    }
    try {
      if (!onDecision || (await onDecision(gate.id, value)) === false)
        throw Error();
      if (token === decisionToken.current) receipt({ id: key, state: "sent" });
    } catch {
      if (token === decisionToken.current)
        receipt({ id: key, state: "failed" });
    }
  }
  const connectedProps: AgentComposerProps = {
    density: "compact",
    placeholder: "Escreva uma instrução…",
    ...composer,
    ...(canVoice &&
    !localMicrophone &&
    voice === "off" &&
    !renderComposer &&
    !composer?.onLiveMode
      ? { onLiveMode: () => void control("connect") }
      : {}),
    ...(demo
      ? {
          voiceDemo: voice === "off",
          placeholder: "Escreva aqui…",
          attachmentOptions: [
            { id: "ata", label: "Ata de maio.md" },
            { id: "mapa", label: "Mapa de papéis.pdf" },
          ],
          onSend: ({ text, contextRefs }) => {
            append((old) => [
              ...old,
              {
                id: "message-" + old.length,
                role: "user",
                text:
                  text +
                  (contextRefs?.length
                    ? " · " + contextRefs.length + " anexo(s)"
                    : ""),
              },
            ]);
          },
        }
      : {}),
    disabled:
      composer?.disabled ||
      (!!s && s.capabilities.chat.support !== "supported") ||
      (!demo && !composer?.onSend && !renderComposer),
  };
  const micAction: HUDVoiceAction = muted
    ? "unmute"
    : connected
      ? "mute"
      : "connect";
  const simulated = demo || props.simulatedChat;
  const micLabel = muted
    ? "Reativar microfone"
    : connected
      ? "Silenciar microfone"
      : connecting
        ? "Conectando áudio"
        : demo || props.simulatedVoice
          ? "Simular chamada"
          : localMicrophone
            ? voice === "error"
              ? "Tentar voz novamente"
              : "Ativar microfone local"
            : "Ativar microfone";
  return (
    <div ref={parking.root} className={"ck-hud-stage " + className}>
      {host != null && <div className="ck-hud-host">{trUI.sample(host)}</div>}
      <section
        ref={parking.plate}
        aria-label={trUI("Companion HUD")}
        className="ck-hud"
        data-variant={props.variant ?? "panel"}
        data-placing={parking.placing}
        data-compact={!expanded && !parking.placing && !voiceFailure}
        data-expanded={expanded}
        data-moving={parking.dragging}
        data-gate={!!gate}
        style={parking.style}
        onKeyDown={(e) => {
          if (
            e.key !== "Escape" ||
            e.defaultPrevented ||
            !e.currentTarget.contains(e.target as Node)
          )
            return;
          if (parking.dragging) parking.cancel();
          else if (parking.placing) {
            parking.setPlacing(false);
            parking.grip.current?.focus({ preventScroll: true });
          } else if (expanded) expand(false);
          else return;
          e.preventDefault();
          e.stopPropagation();
        }}
      >
        <div className="ck-hud-top">
          <button
            ref={parking.grip}
            type="button"
            className="ck-hud-grip"
            aria-label={trUI("Posicionar painel")}
            aria-expanded={parking.placing}
            aria-describedby={id + "-hint"}
            title={trUI("Arrastar ou escolher posição")}
            {...parking.dragProps}
          >
            <GripVertical size={16} />
          </button>
          <span className="ck-hud-sr" id={id + "-hint"}>
            {trUI(
              "Arraste ou pressione Enter para escolher posição. Use as setas para mover. Shift acelera. Home e End levam aos cantos.",
            )}
          </span>
          <button
            ref={toggle}
            type="button"
            className="ck-hud-signal"
            aria-expanded={expanded}
            aria-controls={id + "-body"}
            title={trUI.label(title + " · " + caption)}
            onClick={() => expand(!expanded)}
          >
            <span className="ck-hud-face">
              <Dial progress={progress} />
              <ProceduralMascot
                character={character}
                state={state}
                size={props.variant === "orb" && !expanded ? 50 : 38}
                decorative
                amplitude={validLevel(level) ? level : undefined}
              />
            </span>
            <span className="ck-hud-copy">
              <strong className={props.pageFocus ? "ck-hud-focus" : undefined}>
                {props.pageFocus && <ScanEye size={14} aria-hidden="true" />}
                {trUI.sample(title)}
              </strong>
              <span className="ck-hud-caption" role="status">
                {gate ? <ShieldCheck size={13} /> : <i />}
                <span>
                  {trUI.label(
                    localMicrophone && expanded && connected && !gate && !failed
                      ? "Microfone local"
                      : caption,
                  )}
                </span>
              </span>
            </span>
          </button>
          {props.onMinimize && (
            <button
              type="button"
              className="ck-hud-icon ck-hud-minimize"
              title={trUI("Voltar ao mascote")}
              aria-label={trUI("Voltar ao mascote")}
              onClick={props.onMinimize}
            >
              <Minus size={17} />
            </button>
          )}
          {expanded && onOpen && (
            <button
              type="button"
              className="ck-hud-icon"
              title={trUI("Abrir conversa completa")}
              aria-label={trUI("Abrir conversa completa")}
              onClick={onOpen}
            >
              <ArrowUpRight size={17} />
            </button>
          )}
          {canVoice &&
            !(
              expanded &&
              !localMicrophone &&
              voice === "off" &&
              !renderComposer &&
              (demo || composer) &&
              !composer?.value?.trim() &&
              !connectedProps.disabled
            ) && (
              <button
                type="button"
                ref={mic}
                className="ck-hud-icon ck-hud-mic"
                data-live={connected && !muted}
                disabled={pendingVoice || connecting}
                title={trUI.label(micLabel)}
                aria-label={trUI.label(micLabel)}
                onClick={() => void control(micAction)}
              >
                {muted ? (
                  <MicOff size={17} />
                ) : connected ? (
                  <AudioLines size={17} />
                ) : localMicrophone && voice === "error" ? (
                  <RotateCcw size={17} />
                ) : (
                  <Mic size={17} />
                )}
              </button>
            )}
          <button
            type="button"
            className="ck-hud-icon"
            aria-label={trUI.label(
              expanded ? "Recolher painel" : "Expandir painel",
            )}
            aria-expanded={expanded}
            aria-controls={id + "-body"}
            onClick={() => expand(!expanded)}
          >
            <ChevronDown className="ck-hud-hinge" size={17} />
          </button>
        </div>
        {expanded && (connected || connecting || voice === "error") && (
          <div
            className="ck-hud-voice"
            data-voice={voice}
            data-local={localMicrophone}
          >
            {muted ? <MicOff size={16} /> : <AudioLines size={16} />}
            <span role="status">
              {trUI.label(
                localMicrophone && muted ? "Silenciado" : voices[voice],
              )}
              {localMicrophone && connecting && (
                <small>{trUI("Aguarde a permissão")}</small>
              )}
              {(demo || props.simulatedVoice) && (
                <small>{trUI("Simulação · sem captura")}</small>
              )}
            </span>
            {connected && (subscribeLevel || validLevel(level)) && (
              <Signal level={level} subscribe={subscribeLevel} muted={muted} />
            )}
            {speaking && canVoice && (
              <button
                type="button"
                aria-label={trUI("Interromper fala")}
                title={trUI("Interromper fala")}
                disabled={pendingVoice}
                onClick={() => void control("interrupt")}
              >
                <Square size={13} />
              </button>
            )}
            {(canVoice || (!!onVoice && (connecting || connected))) && (
              <button
                type="button"
                className="ck-hud-off"
                title={trUI("Encerrar voz")}
                aria-label={trUI("Encerrar voz")}
                disabled={pendingVoice && !connecting}
                onClick={() => void control("disconnect")}
              >
                <PhoneOff size={15} />
                {trUI("Encerrar")}
              </button>
            )}
          </div>
        )}
        <div
          className="ck-hud-viewport"
          ref={viewport}
          onScroll={(e) => {
            const el = e.currentTarget;
            const next = el.scrollHeight - el.clientHeight - el.scrollTop < 24;
            if (next !== follow.current) {
              const first = recent[0];
              freeze(next || !first ? undefined : { scope, id: first.id });
              if (next) notify(false);
              follow.current = next;
            }
          }}
        >
          {parking.placing && (
            <div className="ck-hud-place">
              <div>
                <strong>{trUI("Posicionar painel")}</strong>
                <small>
                  {trUI("Escolha um ponto ou use as setas na alça.")}
                </small>
              </div>
              <div
                className="ck-hud-points"
                role="group"
                aria-label={trUI("Pontos de encaixe")}
              >
                {anchors.map((name, i) => (
                  <button
                    type="button"
                    key={name}
                    title={trUI.label(name)}
                    aria-label={trUI.label(name)}
                    aria-pressed={
                      parking.anchor.x === (i % 3) / 2 &&
                      parking.anchor.y === Math.floor(i / 3) / 2
                    }
                    onClick={() => parking.choose(i)}
                  >
                    <i />
                  </button>
                ))}
              </div>
            </div>
          )}
          {voiceFailure && (
            <p role="alert" className="ck-hud-alert">
              {trUI.sample(voiceFailure)}
            </p>
          )}
          <div id={id + "-body"} className="ck-hud-body" hidden={!expanded}>
            {(simulated || props.simulatedVoice) &&
              !(
                (demo || props.simulatedVoice) &&
                (connected || connecting || voice === "error")
              ) && (
                <small className="ck-hud-demo">
                  {trUI.label(
                    demo || props.simulatedVoice
                      ? "Voz simulada · sem captura de áudio"
                      : "Conversa simulada",
                  )}
                </small>
              )}
            {s?.voice.transcript && connected && (
              <p className="ck-hud-transcript">
                {trUI.sample(s.voice.transcript)}
              </p>
            )}
            {(activity || validLevel(progress) || tasks.length > 0) && (
              <div className="ck-hud-progress">
                <div>
                  <span>{trUI.sample(activity ?? "Execução")}</span>
                  {validLevel(progress) ? (
                    <b>
                      {trUI.label(
                        progress > 0.99 && progress < 1
                          ? ">99"
                          : Math.round(progress * 100),
                      )}
                      %
                    </b>
                  ) : tasks.length > 0 ? (
                    <b>
                      {count}/{tasks.length}
                    </b>
                  ) : null}
                </div>
                {validLevel(progress) && (
                  <span
                    className="ck-hud-rail"
                    role="progressbar"
                    aria-label={trUI.label(activity ?? "Execução")}
                    aria-valuenow={progress * 100}
                    aria-valuemin={0}
                    aria-valuemax={100}
                  >
                    <i style={{ transform: "scaleX(" + progress + ")" }} />
                  </span>
                )}
              </div>
            )}
            {failed && current?.error && (
              <p role="alert" className="ck-hud-alert">
                <TriangleAlert size={15} />
                {trUI.sample(current.error)}
              </p>
            )}
            {children}
            {recent.length > 0 && (
              <div
                className="ck-hud-chat"
                aria-label={trUI("Conversa recente")}
              >
                {rows.length > 2 && (
                  <button
                    type="button"
                    className="ck-hud-older"
                    onClick={() => {
                      freeze(undefined);
                      history(!seeAll);
                    }}
                  >
                    <MessagesSquare size={14} />
                    {trUI.label(
                      seeAll
                        ? "Mostrar últimas duas"
                        : "Ver até " + Math.min(rows.length, 12) + " mensagens",
                    )}
                  </button>
                )}
                {recent.map((m) =>
                  m.role === "user" &&
                  "complete" in m &&
                  m.complete &&
                  props.renderUserMessage ? (
                    <div key={scope + m.id} data-role="user">
                      <span className="ck-hud-sr">{trUI("Você ·")} </span>
                      {trUI.sample(props.renderUserMessage(m))}
                    </div>
                  ) : (
                    <p key={m.id} data-role={m.role}>
                      <span className="ck-hud-sr">
                        {trUI.label(m.role === "user" ? "Você" : "Agente")}{" "}
                        ·{" "}
                      </span>
                      {trUI.sample(m.text)}
                    </p>
                  ),
                )}
              </div>
            )}
            {gate && (
              <div
                className="ck-hud-gate"
                aria-label={trUI("Decisão pendente")}
              >
                <div>
                  <ShieldCheck size={18} />
                  <strong>
                    {trUI.sample(gate.title?.trim() || "Revisar solicitação")}
                  </strong>
                </div>
                {gate.description && <p>{trUI.sample(gate.description)}</p>}
                {!described && (
                  <small>
                    {trUI(
                      "Faltam detalhes da ação. Peça uma descrição antes de aprovar.",
                    )}
                  </small>
                )}
                {canDecide ? (
                  <div className="ck-hud-decisions">
                    {(["reject", "approve"] as const).map((value) => (
                      <button
                        key={value}
                        type="button"
                        disabled={
                          (value === "approve" && !described) ||
                          responding === "busy" ||
                          responding === "sent"
                        }
                        onClick={() => void answer(value)}
                      >
                        {value === "approve" ? (
                          <Check size={15} />
                        ) : (
                          <X size={15} />
                        )}
                        {trUI.label(
                          value === "approve" ? "Aprovar" : "Recusar",
                        )}
                      </button>
                    ))}
                  </div>
                ) : (
                  <small>
                    {trUI("A decisão deve ser feita no aplicativo.")}
                  </small>
                )}
                {responding && (
                  <small role="status">
                    {trUI.label(
                      responding === "busy"
                        ? "Enviando decisão…"
                        : responding === "sent"
                          ? "Aguardando confirmação do serviço."
                          : "Decisão não confirmada. Confira a conexão.",
                    )}
                  </small>
                )}
              </div>
            )}
          </div>
        </div>
        {(demo || composer || renderComposer) && (
          <div className="ck-hud-input" hidden={!expanded} key={scope}>
            {updates && (
              <button
                type="button"
                className="ck-hud-jump"
                onClick={() => {
                  follow.current = true;
                  freeze(undefined);
                  notify(false);
                  const el = viewport.current;
                  if (el) el.scrollTop = el.scrollHeight;
                  parking.plate.current
                    ?.querySelector<HTMLTextAreaElement>(
                      ".ck-composer textarea",
                    )
                    ?.focus({ preventScroll: true });
                }}
              >
                <ChevronDown size={14} />
                {trUI("Novas mensagens")}
              </button>
            )}
            {renderComposer ? (
              renderComposer(connectedProps)
            ) : (
              <AgentComposer {...connectedProps} />
            )}
          </div>
        )}
      </section>
    </div>
  );
}
