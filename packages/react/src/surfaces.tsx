"use client";
import { useKitCopy } from "./locale";

import {
  useEffect,
  useId,
  useLayoutEffect,
  useRef,
  useState,
  type KeyboardEvent,
  type CSSProperties,
  type PointerEvent,
  type ReactNode,
  type RefObject,
} from "react";
import { createPortal } from "react-dom";
import * as Dialog from "@radix-ui/react-dialog";
import * as Popover from "@radix-ui/react-popover";
import {
  ArrowDownRight,
  ArrowUp,
  ArrowUpRight,
  Check,
  ChevronDown,
  ChevronUp,
  Command,
  LockKeyhole,
  ArrowDown,
  CornerDownLeft,
  Expand,
  GripHorizontal,
  Maximize2,
  MessageCircle,
  Mic,
  MicOff,
  Play,
  Pause,
  Minus,
  PanelRight,
  Search,
  SquareDashedMousePointer,
  X,
} from "lucide-react";
import { ProceduralMascot } from "./characters";
import "./surfaces.css";

type SurfaceBase = { demo?: boolean; title?: string; children?: ReactNode };
export type SurfaceDisclosureProps = SurfaceBase & {
  open?: boolean;
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
  trigger?: ReactNode;
};
function useSetting<T>(
  value: T | undefined,
  initial: T,
  change?: (v: T) => void,
): [T, (v: T) => void] {
  const [inner, set] = useState(initial);
  return [
    value ?? inner,
    (v: T) => {
      if (value === undefined) set(v);
      change?.(v);
    },
  ];
}
const useClientLayout =
  typeof window === "undefined" ? useEffect : useLayoutEffect;
function useBounds(el: RefObject<HTMLElement | null>, viewport = false) {
  const [bounds, update] = useState({ width: 0, height: 0 });
  useClientLayout(() => {
    const target = viewport ? document.documentElement : el.current;
    if (!target) return;
    function measure() {
      const width = viewport
        ? (window.visualViewport?.width ?? document.documentElement.clientWidth)
        : target!.clientWidth;
      const height = viewport
        ? (window.visualViewport?.height ?? window.innerHeight)
        : target!.clientHeight;
      update((old) =>
        width === old.width && height === old.height ? old : { width, height },
      );
    }
    const observer = new ResizeObserver(measure);
    observer.observe(target);
    window.addEventListener("resize", measure);
    window.visualViewport?.addEventListener("resize", measure);
    measure();
    return () => {
      observer.disconnect();
      window.removeEventListener("resize", measure);
      window.visualViewport?.removeEventListener("resize", measure);
    };
  }, [el, viewport]);
  return bounds;
}
// Radix mounts overlays under body. Copy only the host's resolved presentation tokens.
function usePortalSkin(shown: boolean) {
  const root = useRef<HTMLDivElement>(null);
  const [style, paint] = useState<CSSProperties>({});
  useClientLayout(() => {
    const current = root.current;
    if (!shown || !current) return;
    const update = () => {
      const computed = getComputedStyle(current);
      const vars: Record<string, string> = {};
      for (const token of [
        "font",
        "panel",
        "ink",
        "soft",
        "line",
        "muted",
        "dark",
        "accent",
        "radius",
        "control-radius",
        "success",
        "warning",
        "danger",
        "elevation",
        "overlay-index",
        "floating-index",
      ]) {
        const key = "--ck-" + token;
        const value = computed.getPropertyValue(key);
        if (value) vars[key] = value;
      }
      paint(vars as CSSProperties);
    };
    update();
    const watcher = new MutationObserver(update);
    for (
      let node: HTMLElement | null = current;
      node;
      node = node.parentElement
    )
      watcher.observe(node, {
        attributes: true,
        attributeFilter: ["style", "class", "data-ck-skin"],
      });
    return () => watcher.disconnect();
  }, [shown]);
  return { root, style };
}
function HostPaper() {
  const trUI = useKitCopy();
  return (
    <div className="ck-s-paper">
      <small>{trUI("Pesquisa · Produto")}</small>
      <h3>{trUI("Síntese da rodada")}</h3>
      <p>
        {trUI(
          "Três equipes descreveram o mesmo intervalo de espera entre a revisão e a aprovação.",
        )}
      </p>
      <dl>
        {["Produto", "Design", "Operações"].map((name, i) => (
          <div key={name}>
            <dt>{trUI.sample(name)}</dt>
            <dd>
              <i style={{ width: ((i + 1) * 100) / 3 + "%" }} />
              {i + 1} {trUI.label(i ? "dias" : "dia")}
            </dd>
          </div>
        ))}
      </dl>
    </div>
  );
}
function SampleChat({
  draft,
  setDraft,
  sent,
  setSent,
}: {
  draft: string;
  setDraft: (s: string) => void;
  sent: string;
  setSent: (s: string) => void;
}) {
  const trUI = useKitCopy();
  return (
    <div className="ck-s-chat">
      <div>
        <ProceduralMascot size={42} state="idle" />
        <p>
          {trUI.label(
            sent
              ? "A espera média é de dois dias. Em Operações, chega a três."
              : "Quer comparar os prazos das três equipes?",
          )}
        </p>
      </div>
      {sent && (
        <p role="status" className="ck-s-bubble">
          {trUI.sample(sent)}
        </p>
      )}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          if (draft.trim()) {
            setSent(draft.trim());
            setDraft("");
          }
        }}
      >
        <input
          aria-label={trUI("Mensagem de exemplo")}
          placeholder={trUI("Escreva uma mensagem")}
          value={draft}
          onChange={(e) => setDraft(e.currentTarget.value)}
        />
        <button
          type="submit"
          className="ck-s-icon ck-s-main"
          aria-label={trUI("Enviar na simulação")}
          disabled={!draft.trim()}
        >
          <ArrowUp />
        </button>
      </form>
    </div>
  );
}
function useExample() {
  const [draft, setDraft] = useState(""),
    [sent, setSent] = useState("");
  return (
    <SampleChat
      draft={draft}
      setDraft={setDraft}
      sent={sent}
      setSent={setSent}
    />
  );
}
export type WindowRect = {
  x: number;
  y: number;
  width: number;
  height: number;
};
export type FloatingWindowProps = SurfaceBase & {
  rect?: WindowRect;
  defaultRect?: WindowRect;
  /** Space reserved above the window for important host content. */
  protectedTop?: number;
  onRectChange?: (rect: WindowRect) => void;
  minimized?: boolean;
  onMinimizedChange?: (value: boolean) => void;
  /** Parent containment overlays the nearest positioned ancestor when no host is supplied. */
  containment?: "parent" | "viewport";
  demo?: boolean;
  resizable?: boolean;
  host?: ReactNode;
};
const limit = (v: number, min: number, max: number) =>
  Math.max(min, Math.min(max, Number.isFinite(v) ? v : min));
/** Position in CSS pixels, relative to the measured stage. Calculating from the requested rect preserves geometry across temporary resizes. */
export function constrainWindow(
  rect: WindowRect,
  bounds: { width: number; height: number },
): WindowRect {
  const w = Math.max(0, bounds.width),
    h = Math.max(0, bounds.height);
  const width = limit(rect.width, Math.min(220, w), w);
  const height = limit(rect.height, Math.min(160, h), h);
  return {
    width,
    height,
    x: limit(rect.x, 0, w - width),
    y: limit(rect.y, 0, h - height),
  };
}
const initialRect = { x: 24, y: 22, width: 330, height: 226 };
const arrows: Record<string, [number, number]> = {
  ArrowLeft: [-1, 0],
  ArrowRight: [1, 0],
  ArrowUp: [0, -1],
  ArrowDown: [0, 1],
};
export function FloatingWindow({
  rect,
  defaultRect = initialRect,
  protectedTop = 0,
  onRectChange,
  minimized,
  onMinimizedChange,
  containment = "parent",
  demo = false,
  children,
  host,
  resizable = false,
  title = "Companion",
}: FloatingWindowProps = {}) {
  const trUI = useKitCopy();
  const viewport = containment === "viewport";
  const overlay = viewport || (!demo && host == null);
  const ref = useRef<HTMLDivElement>(null);
  const bounds = useBounds(ref, viewport);
  const skin = usePortalSkin(viewport);
  const [gesture, signal] = useState<"move" | "size" | null>(null);
  const [wanted, setWanted] = useSetting(rect, defaultRect, onRectChange);
  const [mini, setMini] = useSetting(minimized, false, onMinimizedChange);
  const top = limit(protectedTop, 0, Math.max(0, bounds.height - 54));
  const safe = (r: WindowRect) => {
    const result = constrainWindow(
      { ...r, y: r.y - top },
      { ...bounds, height: bounds.height - top },
    );
    return { ...result, y: result.y + top };
  };
  const frame = safe(wanted);
  const [sizing, setSizing] = useState(false);
  const sample = useExample();
  const hint = useId(),
    body = useId();
  const move = useRef<{
    id: number;
    x: number;
    y: number;
    start: WindowRect;
    size: boolean;
  } | null>(null);
  const [mounted, setMounted] = useState(false);
  useClientLayout(() => setMounted(true), []);
  function adjust(start: WindowRect, size: boolean, dx: number, dy: number) {
    const next = size
      ? {
          ...start,
          width: start.width + dx,
          height: start.height + dy,
        }
      : { ...start, x: start.x + dx, y: start.y + dy };
    setWanted(safe(next));
  }
  function handle(size: boolean) {
    return {
      onPointerDown(e: PointerEvent<HTMLButtonElement>) {
        if (e.button !== 0 || move.current) return;
        e.currentTarget.setPointerCapture(e.pointerId);
        signal(size ? "size" : "move");
        move.current = {
          id: e.pointerId,
          start: frame,
          x: e.clientX,
          y: e.clientY,
          size,
        };
      },
      onPointerMove(e: PointerEvent<HTMLButtonElement>) {
        const m = move.current;
        if (!m || m.id !== e.pointerId) return;
        adjust(m.start, m.size, e.clientX - m.x, e.clientY - m.y);
      },
      onLostPointerCapture(e: PointerEvent<HTMLButtonElement>) {
        if (move.current?.id === e.pointerId) {
          move.current = null;
          signal(null);
        }
      },
      onKeyDown(e: KeyboardEvent<HTMLButtonElement>) {
        if (!Object.hasOwn(arrows, e.key)) return;
        e.preventDefault();
        const [x, y] = arrows[e.key]!,
          step = e.shiftKey ? 32 : 8;
        adjust(frame, size, x * step, y * step);
      },
    };
  }
  const stage = (
    <div
      className="ck-surface ck-s-stage"
      ref={ref}
      data-viewport={viewport}
      data-overlay={overlay}
      style={viewport ? skin.style : undefined}
    >
      {host ?? (!viewport && demo && children == null ? <HostPaper /> : null)}
      <section
        className="ck-s-window"
        data-gesture={gesture ?? undefined}
        aria-label={trUI.label(title)}
        style={{
          left: frame.x,
          top: frame.y,
          width: frame.width,
          height: mini ? Math.min(bounds.height, 54) : frame.height,
          visibility: bounds.width && bounds.height ? "visible" : "hidden",
        }}
      >
        <header className="ck-s-bar">
          <button
            type="button"
            className="ck-s-grip"
            aria-label={trUI.label("Mover " + title)}
            title={trUI("Arraste ou use as setas para mover")}
            aria-describedby={hint}
            {...handle(false)}
          >
            <GripHorizontal />
            {gesture === "size" || sizing ? (
              <strong>
                {Math.round(frame.width)} × {Math.round(frame.height)}{" "}
                {trUI("px")}
              </strong>
            ) : (
              <strong>{trUI.sample(title)}</strong>
            )}
          </button>
          <button
            type="button"
            className="ck-s-icon"
            aria-expanded={!mini}
            aria-controls={body}
            aria-label={trUI.label(
              mini ? "Restaurar janela" : "Minimizar janela",
            )}
            onClick={() => setMini(!mini)}
          >
            {mini ? <Maximize2 /> : <Minus />}
          </button>
        </header>
        <div id={body} hidden={mini} className="ck-s-content">
          {trUI.sample(children ?? (demo && !viewport ? sample : null))}
        </div>
        {resizable && !mini && (
          <button
            type="button"
            className="ck-s-size"
            aria-label={trUI("Redimensionar janela")}
            title={trUI("Arraste ou use as setas para redimensionar")}
            aria-describedby={hint}
            onFocus={() => setSizing(true)}
            onBlur={() => setSizing(false)}
            {...handle(true)}
          >
            <ArrowDownRight />
          </button>
        )}
        <span className="ck-s-instruction" id={hint}>
          {trUI("Arraste ou use as setas. Com Shift, os passos são maiores.")}
        </span>
      </section>
    </div>
  );
  return viewport ? (
    <>
      <div ref={skin.root} hidden />
      {mounted && createPortal(stage, document.body)}
    </>
  ) : (
    stage
  );
}
export function ResizableWindow(p: FloatingWindowProps = {}) {
  return <FloatingWindow {...p} resizable />;
}

export function DockedSidebar({
  title = "Companion",
  host,
  children,
  open,
  defaultOpen = false,
  onOpenChange,
  trigger,
  breakpoint = 470,
  demo = false,
}: SurfaceDisclosureProps & { host?: ReactNode; breakpoint?: number; demo?: boolean } = {}) {
  const trUI = useKitCopy();
  const [shown, setShown] = useSetting(open, defaultOpen, onOpenChange);
  const region = useRef<HTMLDivElement>(null),
    sidebar = useRef<HTMLDialogElement>(null),
    anchor = useRef<HTMLButtonElement>(null);
  const { width } = useBounds(region);
  const standalone = host == null && !demo;
  const showTrigger = !standalone || trigger != null || (open === undefined && !shown);
  const ready = standalone || width > 0;
  const narrow = !standalone && width > 0 && width < breakpoint;
  const id = useId(),
    sample = useExample();
  const previous = useRef(false);
  useClientLayout(() => {
    const node = sidebar.current;
    if (!node || !ready) return;
    const focused = document.activeElement;
    const restore =
      focused instanceof HTMLElement && node.contains(focused) ? focused : null;
    const field =
      restore instanceof HTMLInputElement ||
      restore instanceof HTMLTextAreaElement
        ? restore
        : null;
    const start = field?.selectionStart,
      end = field?.selectionEnd;
    if (node.open) node.close();
    if (shown) {
      if (narrow) node.showModal();
      else node.show();
      restore?.focus({ preventScroll: true });
      if (field && start != null && end != null)
        field.setSelectionRange(start, end);
    } else if (previous.current) anchor.current?.focus({ preventScroll: true });
    previous.current = shown;
  }, [shown, narrow, ready]);
  return (
    <div
      className="ck-surface ck-s-dock"
      ref={region}
      data-narrow={narrow}
      data-standalone={standalone}
    >
      {(!standalone || showTrigger) && (
        <div className="ck-s-host">
          {showTrigger && (
            <button
              type="button"
              ref={anchor}
              aria-controls={id}
              aria-expanded={shown}
              className="ck-s-action"
              onClick={() => setShown(!shown)}
            >
              <PanelRight />
              {trUI.sample(trigger ?? (shown ? "Recolher" : "Abrir painel"))}
            </button>
          )}
          {host ?? (demo ? <HostPaper /> : null)}
        </div>
      )}
      <dialog
        ref={sidebar}
        id={id}
        aria-label={trUI.label(title)}
        className="ck-s-side"
        onKeyDown={(e) => {
          if (e.key === "Escape" && !narrow && !e.defaultPrevented) {
            e.stopPropagation();
            setShown(false);
          }
        }}
        onCancel={(e) => {
          e.preventDefault();
          setShown(false);
        }}
      >
        <header className="ck-s-bar">
          <strong>{trUI.sample(title)}</strong>
          <button
            type="button"
            className="ck-s-icon"
            aria-label={trUI("Fechar painel")}
            onClick={() => setShown(false)}
          >
            <X />
          </button>
        </header>
        <div className="ck-s-content">{trUI.sample(children ?? (demo ? sample : null))}</div>
      </dialog>
    </div>
  );
}
export function ExpandablePanel({
  demo = false,
  open,
  defaultOpen = true,
  onOpenChange,
  title = demo ? "Conversa em andamento" : "Conversa",
  summary,
  trigger,
  children,
}: SurfaceDisclosureProps & { summary?: ReactNode } = {}) {
  const trUI = useKitCopy();
  const [shown, setShown] = useSetting(open, defaultOpen, onOpenChange);
  const id = useId(),
    sample = useExample();
  const anchor = useRef<HTMLButtonElement>(null),
    body = useRef<HTMLDivElement>(null);
  const inside = useRef(false);
  useClientLayout(() => {
    if (!shown && inside.current) {
      anchor.current?.focus();
      inside.current = false;
    }
  }, [shown]);
  return (
    <section className="ck-surface ck-s-panel">
      <button
        type="button"
        ref={anchor}
        className="ck-s-heading"
        aria-expanded={shown}
        aria-controls={id}
        onClick={() => setShown(!shown)}
      >
        <MessageCircle />
        <strong>{trUI.sample(trigger ?? title)}</strong>
        {!shown && summary && (
          <small role="status">{trUI.sample(summary)}</small>
        )}
        {shown ? <ChevronUp /> : <ChevronDown />}
      </button>
      <div
        id={id}
        ref={body}
        className="ck-s-content"
        hidden={!shown}
        onFocusCapture={() => {
          inside.current = true;
        }}
        onBlurCapture={(e) => {
          if (!body.current?.contains(e.relatedTarget)) inside.current = false;
        }}
      >
        {trUI.sample(children ?? (demo ? sample : null))}
      </div>
    </section>
  );
}
/** Portaled children unmount on close. Store drafts and reading position in the host. */
export function FullscreenWorkspace({
  demo = false,
  open,
  defaultOpen = false,
  onOpenChange,
  title = "Área de trabalho",
  children,
  trigger,
}: SurfaceDisclosureProps = {}) {
  const trUI = useKitCopy();
  const [shown, setShown] = useSetting(open, defaultOpen, onOpenChange);
  const sample = useExample();
  const skin = usePortalSkin(shown);
  return (
    <div className="ck-surface" ref={skin.root}>
      <Dialog.Root open={shown} onOpenChange={setShown}>
        <Dialog.Trigger className="ck-s-action">
          <Expand />
          {trUI.sample(trigger ?? "Abrir em tela cheia")}
        </Dialog.Trigger>
        <Dialog.Portal>
          <Dialog.Overlay className="ck-s-overlay" style={skin.style} />
          <Dialog.Content
            style={skin.style}
            className="ck-surface ck-s-full"
            aria-describedby={undefined}
          >
            <header className="ck-s-bar">
              <Dialog.Title>{trUI.sample(title)}</Dialog.Title>
              <Dialog.Close
                className="ck-s-action"
                aria-label={trUI("Sair da tela cheia")}
              >
                <X />
                {trUI("Sair")}
              </Dialog.Close>
            </header>
            <div className="ck-s-content">
              {children ?? (demo && (
                <div className="ck-s-spread">
                  <HostPaper />
                  {sample}
                </div>
              ))}
            </div>
          </Dialog.Content>
        </Dialog.Portal>
      </Dialog.Root>
    </div>
  );
}
export function MiniPlayer({
  demo = false,
  title = demo ? "Voz · simulação" : "Voz",
  playback,
  muted,
  onMutedChange,
  minimized,
  onMinimizedChange,
  children,
}: SurfaceBase & {
  playback?: { playing: boolean; onToggle: () => void };
  muted?: boolean;
  onMutedChange?: (muted: boolean) => void;
  minimized?: boolean;
  onMinimizedChange?: (v: boolean) => void;
} = {}) {
  const trUI = useKitCopy();
  const [quiet, mute] = useSetting(muted, false, onMutedChange);
  const hasAudio = demo || !!playback || muted !== undefined || !!onMutedChange;
  const [mini, minimize] = useSetting(minimized, false, onMinimizedChange);
  const id = useId();
  return (
    <section className="ck-surface ck-s-panel ck-s-player">
      <header className="ck-s-bar">
        <ProceduralMascot
          size={42}
          state={
            playback
              ? playback.playing
                ? "speaking"
                : "idle"
              : quiet || !hasAudio
                ? "idle"
                : "listening"
          }
        />
        <strong>{trUI.sample(title)}</strong>
        {playback ? (
          <button
            type="button"
            className="ck-s-icon ck-s-play"
            aria-label={trUI.label(playback.playing ? "Pausar" : "Reproduzir")}
            onClick={playback.onToggle}
          >
            {playback.playing ? <Pause /> : <Play />}
          </button>
        ) : (
          <button
            type="button"
            aria-label={trUI.label(
              quiet ? "Ativar microfone" : "Silenciar microfone",
            )}
            className="ck-s-icon"
            disabled={!demo && !onMutedChange}
            aria-pressed={quiet}
            onClick={() => mute(!quiet)}
          >
            {quiet ? <MicOff /> : <Mic />}
          </button>
        )}
        <button
          type="button"
          aria-label={trUI.label(mini ? "Expandir áudio" : "Recolher áudio")}
          className="ck-s-icon"
          aria-expanded={!mini}
          aria-controls={id}
          onClick={() => minimize(!mini)}
        >
          {mini ? <ChevronDown /> : <Minus />}
        </button>
      </header>
      <div id={id} hidden={mini} className="ck-s-content">
        {children ?? (hasAudio && (
          <div className="ck-s-wave" role="status" data-quiet={quiet}>
            <span>
              {trUI.label(
                playback
                  ? playback.playing
                    ? "Reproduzindo"
                    : "Pausado"
                  : quiet
                    ? "Microfone silenciado"
                    : "Escutando",
              )}
            </span>
            {Array.from({ length: 19 }, (_, i) => (
              <i
                aria-hidden="true"
                key={i}
                style={{
                  height: quiet ? 3 : 7 + ((i * 17) % 24),
                  animationDelay: -i * 0.13 + "s",
                }}
              />
            ))}
          </div>
        ))}
      </div>
    </section>
  );
}

export type PaletteAction = {
  id: string;
  label: string;
  hint?: string;
  disabled?: boolean;
  keywords?: readonly string[];
};
const exampleActions: PaletteAction[] = [
  {
    id: "create",
    label: "Nova conversa",
    hint: "Começar com uma sessão vazia",
  },
  {
    id: "files",
    label: "Consultar artefatos",
    hint: "Localizar arquivos autorizados",
  },
  {
    id: "voice",
    label: "Ativar voz",
    hint: "Indisponível nesta sessão",
    disabled: true,
  },
  {
    id: "review",
    label: "Revisar aprovações",
    hint: "Conferir pedidos pendentes",
  },
];
const fold = (text: string) =>
  text
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase();
export function CommandPalette({
  title = "Ações do Companion",
  trigger,
  children,
  demo = false,
  actions = demo ? exampleActions : [],
  onSelect,
  open,
  defaultOpen = false,
  onOpenChange,
}: SurfaceDisclosureProps & {
  actions?: readonly PaletteAction[];
  onSelect?: (action: PaletteAction) => void;
} = {}) {
  const trUI = useKitCopy();
  const [shown, setShown] = useSetting(open, defaultOpen, onOpenChange);
  const skin = usePortalSkin(shown);
  const [term, search] = useState(""),
    [active, focus] = useState(""),
    [last, select] = useState("");
  const id = useId();
  const searchRef = useRef<HTMLInputElement>(null);
  const matches = actions.filter((a) =>
    fold([a.label, a.hint ?? "", ...(a.keywords ?? [])].join(" ")).includes(
      fold(term.trim()),
    ),
  );
  const choices = matches.filter((a) => !a.disabled);
  const current = choices.find((a) => a.id === active) ?? choices[0];
  const option = current ? id + "-" + matches.indexOf(current) : undefined;
  useEffect(() => {
    if (shown && option)
      document.getElementById(option)?.scrollIntoView({ block: "nearest" });
  }, [option, shown]);
  function choose(action: PaletteAction | undefined) {
    if (!action || action.disabled || !choices.includes(action)) return;
    if (actions === exampleActions && !onSelect) select(action.label);
    onSelect?.(action);
    setShown(false);
  }
  function keys(e: KeyboardEvent<HTMLInputElement>) {
    if (e.nativeEvent.isComposing) return;
    if (e.key === "Enter") {
      e.preventDefault();
      choose(current);
      return;
    }
    if (
      !choices.length ||
      !["ArrowDown", "ArrowUp", "Home", "End"].includes(e.key)
    )
      return;
    e.preventDefault();
    const i = current ? choices.indexOf(current) : 0;
    const index =
      e.key === "Home"
        ? 0
        : e.key === "End"
          ? choices.length - 1
          : (i + (e.key === "ArrowUp" ? -1 : 1) + choices.length) %
            choices.length;
    focus(choices[index]!.id);
  }
  return (
    <div className="ck-surface" ref={skin.root}>
      <Dialog.Root
        open={shown}
        onOpenChange={(value) => {
          if (value) {
            search("");
            focus("");
          }
          setShown(value);
        }}
      >
        <Dialog.Trigger className="ck-s-action">
          <Command />
          {trUI.sample(trigger ?? "Buscar ações")}
        </Dialog.Trigger>
        <Dialog.Portal>
          <Dialog.Overlay className="ck-s-overlay" style={skin.style} />
          <Dialog.Content
            style={skin.style}
            className="ck-surface ck-s-palette"
            aria-describedby={undefined}
            onOpenAutoFocus={(e) => {
              e.preventDefault();
              searchRef.current?.focus();
            }}
          >
            <header className="ck-s-bar">
              <Dialog.Title>{trUI.sample(title)}</Dialog.Title>
              <Dialog.Close
                className="ck-s-icon"
                aria-label={trUI("Fechar ações")}
              >
                <X />
              </Dialog.Close>
            </header>
            <label className="ck-s-filter">
              <Search />
              <input
                role="combobox"
                aria-expanded
                aria-label={trUI("Buscar uma ação")}
                aria-controls={id}
                aria-activedescendant={option}
                aria-autocomplete="list"
                placeholder={trUI("Digite para filtrar…")}
                value={term}
                onKeyDown={keys}
                onChange={(e) => {
                  search(e.currentTarget.value);
                  focus("");
                }}
                ref={searchRef}
              />
            </label>
            <div role="listbox" aria-label={trUI.label(title)} id={id}>
              {matches.map((a, i) => (
                <div
                  role="option"
                  key={a.id}
                  id={id + "-" + i}
                  aria-disabled={!!a.disabled}
                  aria-selected={a === current}
                  onPointerMove={() => {
                    if (!a.disabled) focus(a.id);
                  }}
                  onClick={() => choose(a)}
                >
                  {a.disabled && <LockKeyhole />}
                  <span>
                    {trUI.sample(a.label)}
                    {a.hint && <small>{trUI.sample(a.hint)}</small>}
                  </span>
                  {a === current && <CornerDownLeft />}
                </div>
              ))}
            </div>
            {!matches.length && (
              <p role="status">{trUI("Nenhuma ação encontrada.")}</p>
            )}
            {children}
            <div aria-hidden="true" className="ck-s-keys">
              <span>
                <ArrowUp />
                <ArrowDown /> {trUI("Navegar")}
              </span>
              <span>
                <CornerDownLeft /> {trUI("Escolher")}
              </span>
              <span>{trUI("Esc Fechar")}</span>
            </div>
          </Dialog.Content>
        </Dialog.Portal>
      </Dialog.Root>
      {last && (
        <p role="status">
          {trUI("Seleção de exemplo ·")} {trUI.sample(last)}
        </p>
      )}
    </div>
  );
}
type SurfacePopoverProps = SurfaceDisclosureProps & {
  anchorRef?: RefObject<HTMLElement | null>;
  side?: "bottom" | "top" | "right" | "left";
  align?: "start" | "center" | "end";
};
function Anchored({
  open,
  defaultOpen = false,
  onOpenChange,
  title,
  trigger,
  children,
  side = "bottom",
  anchorRef,
  align = "end",
}: SurfacePopoverProps) {
  const trUI = useKitCopy();
  const [shown, setShown] = useSetting(open, defaultOpen, onOpenChange);
  const skin = usePortalSkin(shown);
  return (
    <div className="ck-surface" ref={skin.root}>
      <Popover.Root open={shown} onOpenChange={setShown}>
        {anchorRef && <Popover.Anchor virtualRef={anchorRef} />}
        <Popover.Trigger className="ck-s-action">{trigger}</Popover.Trigger>
        <Popover.Portal>
          <Popover.Content
            style={skin.style}
            className="ck-surface ck-s-pop"
            aria-label={trUI.label(title)}
            side={side}
            sideOffset={8}
            align={align}
            collisionPadding={12}
            avoidCollisions
          >
            <header className="ck-s-bar">
              <strong>{trUI.sample(title)}</strong>
              <Popover.Close
                aria-label={trUI("Fechar popover")}
                className="ck-s-icon"
              >
                <X />
              </Popover.Close>
            </header>
            <div className="ck-s-content">{children}</div>
          </Popover.Content>
        </Popover.Portal>
      </Popover.Root>
    </div>
  );
}
const excerpt = "A revisão está pronta, mas ainda aguardamos a autorização.";
export function ContextualPopover({
  title = "Seleção atual",
  trigger,
  children,
  selection,
  onAttach,
  ...props
}: SurfacePopoverProps & {
  selection?: string;
  onAttach?: (text: string) => void;
} = {}) {
  const trUI = useKitCopy();
  const [preview, setPreview] = useState<string>();
  const demo = props.demo && selection === undefined && !onAttach;
  const text = selection ?? (demo ? excerpt : "");
  return (
    <Anchored
      {...props}
      title={trUI.label(title)}
      trigger={
        trigger ?? (
          <>
            <SquareDashedMousePointer />
            {trUI("Revisar seleção")}
          </>
        )
      }
    >
      {children ?? (
        <div className="ck-s-excerpt">
          <blockquote>
            {trUI.sample(text || "Selecione conteúdo no aplicativo.")}
          </blockquote>
          <button
            type="button"
            className="ck-s-action"
            disabled={!text.trim() || (!demo && !onAttach)}
            onClick={() => {
              if (demo) setPreview(text);
              else if (text.trim()) onAttach?.(text);
            }}
          >
            <ArrowUpRight />
            {trUI("Incluir no contexto")}
          </button>
          {demo && preview === text && (
            <p role="status">
              <Check />
              {trUI("Simulação local. Nada foi enviado.")}
            </p>
          )}
        </div>
      )}
    </Anchored>
  );
}
export function CompactCompanionPopover({
  demo = false,
  title = "Companion",
  onExpand,
  children,
  trigger,
  ...props
}: SurfacePopoverProps & { onExpand?: () => void } = {}) {
  const trUI = useKitCopy();
  const sample = useExample();
  return (
    <Anchored
      {...props}
      title={trUI.label(title)}
      trigger={
        trigger ?? (
          <>
            <ProceduralMascot size={42} state="idle" decorative />
            {trUI("Perguntar")}
          </>
        )
      }
    >
      {trUI.sample(children ?? (demo ? sample : null))}
      {onExpand && (
        <Popover.Close className="ck-s-action" onClick={onExpand}>
          {trUI("Abrir conversa")} <ArrowUpRight />
        </Popover.Close>
      )}
    </Anchored>
  );
}
