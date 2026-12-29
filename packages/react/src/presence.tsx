"use client";
import { useKitCopy } from "./locale";
import {
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { ArrowUpRight, X } from "lucide-react";
import {
  ProceduralMascot,
  type MascotState,
  type CharacterId,
} from "./characters";
import "./presence.css";
export type DockPoint = { x: number; y: number };
type Action = {
  id: string;
  icon: ReactNode;
  label: string;
  onPress: () => void;
};
export type PresenceDockProps = {
  placement?: "auto" | "top" | "bottom" | "left" | "right";
  avoid?: readonly { x: number; y: number; width: number; height: number }[];
  character?: CharacterId;
  state?: MascotState;
  actions?: Action[];
  onOpen: () => void;
  position?: DockPoint;
  onPositionChange?: (p: DockPoint) => void;
  cue?: { id: string; text: string; action: string; onPress: () => void };
  shortcut?: boolean;
  className?: string;
};
const clamp = (x: number) => Math.max(0, Math.min(1, x));
export function PresenceDock({
  placement = "auto",
  avoid = [],
  character = "bot",
  state = "idle",
  actions = [],
  onOpen,
  position,
  onPositionChange,
  cue,
  shortcut = false,
  className = "",
}: PresenceDockProps) {
  const trUI = useKitCopy();
  const [local, set] = useState({ x: 1, y: 1 });
  const [room, measure] = useState({ w: 0, h: 0 });
  const pos = position ?? local;
  const parent = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const el = parent.current;
    if (!el) return;
    const resize = () => measure({ w: el.clientWidth, h: el.clientHeight });
    const observer = new ResizeObserver(resize);
    resize();
    observer.observe(el);
    return () => observer.disconnect();
  }, []);
  const w = room.w,
    h = room.h;
  const side =
    placement === "auto"
      ? w >= h * 0.6
        ? pos.x > 0.5
          ? "left"
          : "right"
        : pos.y > 0.5
          ? "top"
          : "bottom"
      : placement;
  const vertical = side === "left" || side === "right";
  const limit = (value: number, max: number, min = 0) =>
    Math.max(min, Math.min(value, max));
  // Reserve the whole paired footprint. The strip stays on the mascot's
  // centerline, even at an edge and before hover reveals the actions.
  const extent = Math.min(36 * actions.length + 10, (vertical ? h : w) + 70);
  const thickness = actions.length ? 46 : 0;
  const edgeX = vertical
    ? side === "left"
      ? -thickness
      : 70
    : (70 - extent) / 2;
  const edgeY = vertical ? (70 - extent) / 2 : side === "top" ? -thickness : 70;
  const stripWidth = vertical ? thickness : extent;
  const stripHeight = vertical ? extent : thickness;
  const left = Math.max(0, -edgeX),
    top = Math.max(0, -edgeY);
  const right = Math.max(0, edgeX + stripWidth - 70),
    bottom = Math.max(0, edgeY + stripHeight - 70);
  const maxX = Math.max(left, w - right),
    maxY = Math.max(top, h - bottom);
  const preferred = {
    x: limit(pos.x * w, maxX, left),
    y: limit(pos.y * h, maxY, top),
  };
  let { x, y } = preferred;
  const zones = avoid.filter(
    (z) =>
      z.width > 0 &&
      z.height > 0 &&
      [z.x, z.y, z.width, z.height].every(Number.isFinite),
  );
  if (zones.length) {
    const xs = new Set([left, x, maxX]),
      ys = new Set([top, y, maxY]);
    for (const z of zones) {
      xs.add(limit(z.x - 88 - right, maxX, left));
      xs.add(limit(z.x + z.width - 6 + left, maxX, left));
      ys.add(limit(z.y - 88 - bottom, maxY, top));
      ys.add(limit(z.y + z.height - 6 + top, maxY, top));
    }
    let overlap = Infinity,
      distance = Infinity;
    for (const a of xs)
      for (const b of ys) {
        const loss = zones.reduce(
          (n, z) =>
            n +
            Math.max(
              0,
              Math.min(a + 82 + right, z.x + z.width) -
                Math.max(a + 12 - left, z.x),
            ) *
              Math.max(
                0,
                Math.min(b + 82 + bottom, z.y + z.height) -
                  Math.max(b + 12 - top, z.y),
              ),
          0,
        );
        const delta = (a - preferred.x) ** 2 + (b - preferred.y) ** 2;
        if (loss < overlap || (loss === overlap && delta < distance)) {
          x = a;
          y = b;
          overlap = loss;
          distance = delta;
        }
      }
  }
  const noteWidth = Math.min(w + 70, 218);
  let noteX = limit(x + 35 - noteWidth / 2, w + 70 - noteWidth) - x;
  for (const zone of zones) {
    if (zone.x >= x + 82)
      noteX = Math.max(-x, Math.min(noteX, zone.x - 18 - x - noteWidth));
    else if (zone.x + zone.width <= x + 12)
      noteX = Math.min(
        w + 70 - noteWidth - x,
        Math.max(noteX, zone.x + zone.width - 6 - x),
      );
  }
  const above = y > h / 2;
  const noteY = above
    ? vertical
      ? Math.min(0, edgeY)
      : side === "top"
        ? -thickness
        : 0
    : vertical
      ? Math.max(70, edgeY + extent)
      : side === "bottom"
        ? 70 + thickness
        : 70;

  const previous = useRef(placement);
  const [hover, point] = useState(false),
    [shown, reveal] = useState(false),
    [moving, dragging] = useState(false),
    [closed, dismiss] = useState("");
  const root = useRef<HTMLDivElement>(null),
    button = useRef<HTMLButtonElement>(null);
  const drag = useRef<{
    x: number;
    y: number;
    base: DockPoint;
    initial: DockPoint;
    started: boolean;
    w: number;
    h: number;
  } | null>(null);
  const suppress = useRef(false);
  const leaveTimer = useRef<ReturnType<typeof setTimeout> | undefined>(
    undefined,
  );
  useEffect(() => () => clearTimeout(leaveTimer.current), []);
  const visible = actions.length > 0 && (hover || shown) && !moving;
  useEffect(() => {
    if (previous.current !== placement) {
      previous.current = placement;
      reveal(true);
    }
  }, [placement]);
  const content = !moving && cue && closed !== cue.id;
  function move(p: DockPoint) {
    const next = { x: clamp(p.x), y: clamp(p.y) };
    set(next);
    onPositionChange?.(next);
  }
  function stop() {
    drag.current = null;
    dragging(false);
  }
  function cancel() {
    if (drag.current) move(drag.current.initial);
    stop();
  }
  useEffect(() => {
    function key(e: KeyboardEvent) {
      if (e.defaultPrevented) return;
      if (shortcut && e.altKey && e.code === "KeyI") {
        e.preventDefault();
        reveal(true);
        button.current?.focus();
      }
      if (
        e.key === "Escape" &&
        root.current?.contains(document.activeElement)
      ) {
        button.current?.focus();
        point(false);
        reveal(false);
      }
    }
    function away(e: PointerEvent) {
      if (!root.current?.contains(e.target as Node)) {
        reveal(false);
        point(false);
      }
    }
    document.addEventListener("keydown", key);
    document.addEventListener("pointerdown", away);
    return () => {
      document.removeEventListener("keydown", key);
      document.removeEventListener("pointerdown", away);
    };
  }, [shortcut]);
  return (
    <div ref={parent} className={"ck-dock-bed " + className}>
      <div
        ref={root}
        className="ck-dock"
        data-left={pos.x < 0.5}
        data-top={pos.y < 0.5}
        data-placement={side}
        data-moving={moving}
        style={{ left: x, top: y }}
        onMouseEnter={() => {
          clearTimeout(leaveTimer.current);
          point(true);
        }}
        onMouseLeave={() => {
          leaveTimer.current = setTimeout(() => point(false), 140);
        }}
        onBlur={(e) => {
          if (!e.currentTarget.contains(e.relatedTarget)) reveal(false);
        }}
      >
        <button
          ref={button}
          className="ck-dock-pet"
          type="button"
          aria-label={trUI.label(
            actions.length > 0 && !shown &&
              typeof window !== "undefined" &&
              window.matchMedia("(pointer: coarse)").matches
              ? "Mostrar ações do Companion"
              : "Abrir Companion",
          )}
          aria-description="Arraste ou mova com as setas. Enter abre a conversa."
          aria-expanded={actions.length ? visible : undefined}
          aria-keyshortcuts={shortcut ? "Alt+I" : undefined}
          onFocus={(e) => {
            if (e.currentTarget.matches(":focus-visible")) reveal(true);
          }}
          onKeyDown={(e) => {
            const key = e.key;
            if (key.startsWith("Arrow")) {
              e.preventDefault();
              const step = e.shiftKey ? 0.25 : 0.08;
              move({
                x:
                  (w ? x / w : pos.x) +
                  (key === "ArrowLeft"
                    ? -step
                    : key === "ArrowRight"
                      ? step
                      : 0),
                y:
                  (h ? y / h : pos.y) +
                  (key === "ArrowUp" ? -step : key === "ArrowDown" ? step : 0),
              });
            } else if (key === "Escape") cancel();
          }}
          onPointerDown={(e) => {
            if (e.button !== 0) return;
            const parent = root.current?.parentElement;
            if (!parent) return;
            suppress.current = false;
            e.currentTarget.setPointerCapture(e.pointerId);
            drag.current = {
              initial: pos,
              base: { x: w ? x / w : pos.x, y: h ? y / h : pos.y },
              x: e.clientX,
              y: e.clientY,
              w: parent.clientWidth || 1,
              h: parent.clientHeight || 1,
              started: false,
            };
          }}
          onPointerMove={(e) => {
            const d = drag.current;
            if (!d) return;
            const x = e.clientX - d.x,
              y = e.clientY - d.y;
            if (!d.started && Math.hypot(x, y) < 5) return;
            d.started = true;
            suppress.current = true;
            dragging(true);
            move({ x: d.base.x + x / d.w, y: d.base.y + y / d.h });
          }}
          onPointerUp={(e) => {
            const d = drag.current;
            if (d?.started) {
              const snap = (v: number, w: number) =>
                v * w < 26 ? 0 : (1 - v) * w < 26 ? 1 : v;
              move({
                x: snap(d.base.x + (e.clientX - d.x) / d.w, d.w),
                y: snap(d.base.y + (e.clientY - d.y) / d.h, d.h),
              });
            }
            stop();
          }}
          onLostPointerCapture={stop}
          onPointerCancel={cancel}
          onClick={(e) => {
            if (e.detail && suppress.current) {
              suppress.current = false;
              return;
            }
            if (
              e.nativeEvent instanceof PointerEvent &&
              actions.length > 0 && e.nativeEvent.pointerType === "touch" &&
              !shown
            ) {
              reveal(true);
              return;
            }
            onOpen();
          }}
        >
          <ProceduralMascot
            decorative
            character={character}
            state={state}
            followCursor
            size={70}
          />
        </button>
        {visible && (
          <div
            role="group"
            aria-label={trUI("Ações do personagem")}
            className="ck-dock-actions"
            data-scroll={extent < actions.length * 36 + 10}
            style={{
              left: edgeX,
              top: edgeY,
              width: stripWidth,
              height: stripHeight,
            }}
            onKeyDown={(e) => {
              const keys = ["ArrowLeft", "ArrowUp", "ArrowRight", "ArrowDown"];
              const dir = keys.indexOf(e.key);
              if (dir < 0 && e.key !== "Home" && e.key !== "End") return;
              e.preventDefault();
              const buttons = Array.from(
                e.currentTarget.querySelectorAll("button"),
              );
              const i = buttons.indexOf(
                document.activeElement as HTMLButtonElement,
              );
              buttons[
                e.key === "Home"
                  ? 0
                  : e.key === "End"
                    ? buttons.length - 1
                    : (i + buttons.length + (dir < 2 ? -1 : 1)) % buttons.length
              ]?.focus();
            }}
          >
            {actions.map((a) => (
              <button
                key={a.id}
                title={trUI.label(a.label)}
                aria-label={trUI.label(a.label)}
                type="button"
                onClick={a.onPress}
              >
                {trUI.sample(a.icon)}
              </button>
            ))}
          </div>
        )}
        {content && (
          <div
            role="status"
            className="ck-dock-notice"
            data-above={above}
            style={{
              left: noteX,
              width: noteWidth,
              ...(above ? { bottom: 76 - noteY } : { top: noteY + 6 }),
            }}
          >
            <button
              type="button"
              aria-label={trUI("Dispensar sugestão")}
              onClick={() => dismiss(cue.id)}
            >
              <X size={14} />
            </button>
            <span>{trUI.sample(cue.text)}</span>
            <button
              type="button"
              onClick={() => {
                dismiss(cue.id);
                cue.onPress();
              }}
            >
              {trUI.sample(cue.action)}
              <ArrowUpRight size={15} />
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
