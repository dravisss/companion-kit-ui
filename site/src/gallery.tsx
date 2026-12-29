import { useKitCopy } from "@companion-kit/react";
import {
  useEffect,
  useId,
  useLayoutEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { ArrowUpRight, ChevronLeft, ChevronRight, Eye, X } from "lucide-react";
import { Glyph } from "./glyph";
import { themes, type Theme } from "./stage";
import "./gallery.css";

type Entry = { name: string; slug: string; family: string; test: string };
type Preview = {
  index: number;
  origin: number;
  anchor: HTMLElement;
  pinned: boolean;
  bottom?: number;
};

function Specimen({
  children,
  family,
  theme,
}: {
  children: ReactNode;
  family: string;
  theme: Theme;
}) {
  const holder = useRef<HTMLDivElement>(null);
  const piece = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const box = holder.current!,
      sample = piece.current!;
    const fit = () => {
      const width = box.clientWidth - 24;
      const scale = Math.min(
        1,
        width / sample.offsetWidth,
        (window.innerHeight * 0.54 - 20) / Math.max(1, sample.offsetHeight),
      );
      sample.style.transform = "scale(" + Math.max(0.1, scale) + ")";
      box.style.height =
        Math.max(128, Math.ceil(sample.offsetHeight * scale) + 24) + "px";
    };
    fit();
    const observer = new ResizeObserver(fit);
    observer.observe(sample);
    observer.observe(box);
    window.addEventListener("resize", fit);
    return () => {
      observer.disconnect();
      window.removeEventListener("resize", fit);
    };
  }, []);
  return (
    <div
      className="gallery-window"
      ref={holder}
      data-palette={theme}
      inert
      aria-hidden
    >
      <div
        className="live-box"
        data-ck-skin={theme.toLowerCase()}
        style={themes[theme] as React.CSSProperties}
        ref={piece}
      >
        <div className="sample" data-group={family}>
          {children}
        </div>
      </div>
    </div>
  );
}

export function Gallery({
  list,
  family,
  describe,
  render,
}: {
  list: Entry[];
  family: (s: string) => string;
  describe: (entry: Entry) => string;
  render: (entry: Entry) => ReactNode;
}) {
  const trUI = useKitCopy();
  const [preview, show] = useState<Preview>();
  const [theme, paint] = useState<Theme>("Minimal");
  const popup = useRef<HTMLDivElement>(null),
    timer = useRef<number>(undefined);
  const id = useId();
  const current = preview && list[preview.index];
  const stop = () => window.clearTimeout(timer.current);
  function close(restore = false) {
    stop();
    if (restore && preview?.pinned)
      preview.anchor.querySelector("button")?.focus({ preventScroll: true });
    show(undefined);
  }
  function leave() {
    stop();
    if (!preview?.pinned)
      timer.current = window.setTimeout(() => show(undefined), 180);
  }
  function open(anchor: HTMLElement, index: number, pinned = false, delay = 0) {
    if (preview?.pinned && !pinned) return;
    stop();
    const display = () => show({ index, origin: index, anchor, pinned });
    if (delay) timer.current = window.setTimeout(display, delay);
    else display();
  }
  function step(delta: number) {
    if (!preview) return;
    show({
      ...preview,
      index: (preview.index + delta + list.length) % list.length,
      pinned: true,
      bottom: popup.current?.getBoundingClientRect().bottom,
    });
  }
  function remember(entry: Entry) {
    try {
      sessionStorage.setItem(
        "ck-return",
        JSON.stringify({ hash: location.hash, slug: entry.slug, top: scrollY }),
      );
    } catch {
      /* Navigation still works when storage is unavailable. */
    }
  }
  useEffect(() => () => stop(), []);
  useLayoutEffect(() => {
    const panel = popup.current;
    if (!panel || !preview) return;
    if (
      typeof panel.showPopover === "function" &&
      !panel.matches(":popover-open")
    )
      panel.showPopover();
    const { anchor, bottom } = preview;
    function position() {
      if (!panel) return;
      const bounds = anchor.getBoundingClientRect(),
        w = panel.offsetWidth,
        h = panel.offsetHeight;
      const gap = 9,
        space = window.innerWidth;
      const right = bounds.right + gap,
        left = bounds.left - w - gap;
      const side = right + w <= space - gap || left >= gap;
      const x = side
        ? right + w <= space - gap
          ? right
          : left
        : (space - w) / 2;
      // Keep the previous/next controls under the pointer as the specimen changes size.
      const y =
        bottom !== undefined
          ? bottom - h
          : side
            ? (bounds.top + bounds.bottom - h) / 2
            : bounds.bottom + gap + h <= innerHeight
              ? bounds.bottom + gap
              : bounds.top - gap >= h
                ? bounds.top - h - gap
                : innerHeight - h - gap;
      panel.style.left = x + "px";
      panel.style.top =
        Math.max(gap, Math.min(y, innerHeight - h - gap)) + "px";
    }
    position();
    const observer = new ResizeObserver(position);
    observer.observe(panel);
    if (preview.pinned && !panel.contains(document.activeElement))
      panel.querySelector("button")?.focus({ preventScroll: true });
    function key(e: KeyboardEvent) {
      if (e.key === "Escape") {
        e.preventDefault();
        close(true);
      }
      if (
        preview?.pinned &&
        (e.key === "ArrowLeft" || e.key === "ArrowRight") &&
        !e.altKey &&
        !e.metaKey &&
        !e.ctrlKey
      ) {
        e.preventDefault();
        step(e.key === "ArrowLeft" ? -1 : 1);
      }
    }
    function outside(e: Event) {
      if (
        !panel?.contains(e.target as Node) &&
        !anchor.contains(e.target as Node)
      )
        close();
    }
    const scroll = () => {
      const bounds = anchor.getBoundingClientRect();
      if (
        anchor.querySelector(":focus-visible") &&
        bounds.top < innerHeight &&
        bounds.bottom > 0
      )
        position();
      else close();
    };
    document.addEventListener("keydown", key);
    document.addEventListener("pointerdown", outside, true);
    document.addEventListener("focusin", outside, true);
    window.addEventListener("resize", position);
    window.addEventListener("scroll", scroll);
    return () => {
      observer.disconnect();
      document.removeEventListener("keydown", key);
      document.removeEventListener("pointerdown", outside, true);
      document.removeEventListener("focusin", outside, true);
      window.removeEventListener("resize", position);
      window.removeEventListener("scroll", scroll);
    };
  }, [preview]);

  return (
    <>
      <div className="entries gallery">
        {list.map((c, i) => (
          <div
            className="gallery-entry"
            key={c.slug}
            data-preview={current === c || undefined}
            onPointerEnter={(e) => {
              if (e.pointerType === "mouse")
                open(e.currentTarget, i, false, 185);
            }}
            onPointerLeave={(e) => {
              if (e.pointerType === "mouse") leave();
            }}
            onFocus={(e) => {
              if (e.target.matches(":focus-visible")) open(e.currentTarget, i);
            }}
          >
            <a href={"#" + c.slug} onClick={() => remember(c)}>
              <i aria-hidden>
                <Glyph slug={c.slug} />
              </i>
              <small>{trUI.sample(family(c.family))}</small>
              <strong>{c.name}</strong>
              <span>{trUI.sample(describe(c))}</span>
            </a>
            <button
              type="button"
              className="gallery-eye"
              aria-label={trUI.label("Prévia de " + c.name)}
              title={trUI("Explorar prévia")}
              aria-expanded={preview?.origin === i}
              aria-controls={preview?.origin === i ? id : undefined}
              onClick={(e) => {
                const anchor = e.currentTarget.parentElement!;
                if (preview?.pinned && preview.anchor === anchor) close();
                else open(anchor, i, true);
              }}
            >
              <Eye size={17} />
            </button>
          </div>
        ))}
      </div>
      {current && preview && (
        <div
          className="gallery-pop"
          id={id}
          ref={popup}
          popover="manual"
          role="region"
          aria-label={trUI("Prévia do catálogo")}
          onPointerEnter={stop}
          onPointerLeave={leave}
          onFocus={() => {
            stop();
            if (!preview.pinned) show({ ...preview, pinned: true });
          }}
        >
          <div className="gallery-head">
            <strong aria-live="polite">{current.name}</strong>
            <button
              type="button"
              aria-label={trUI("Fechar prévia")}
              onClick={() => close(true)}
            >
              <X size={17} />
            </button>
          </div>
          <Specimen key={current.slug} family={current.family} theme={theme}>
            {trUI.sample(render(current))}
          </Specimen>
          <div className="gallery-foot">
            {list.length > 1 && (
              <div>
                <button
                  type="button"
                  aria-label={trUI("Prévia anterior")}
                  onClick={() => step(-1)}
                >
                  <ChevronLeft size={17} />
                </button>
                <span>
                  {preview.index + 1} / {list.length}
                </span>
                <button
                  type="button"
                  aria-label={trUI("Próxima prévia")}
                  onClick={() => step(1)}
                >
                  <ChevronRight size={17} />
                </button>
              </div>
            )}
            <div
              className="gallery-colors"
              role="group"
              aria-label={trUI("Tema da prévia")}
            >
              {(Object.keys(themes) as Theme[]).map((t) => (
                <button
                  type="button"
                  key={t}
                  title={t}
                  aria-label={t}
                  aria-pressed={t === theme}
                  onClick={() => paint(t)}
                >
                  <i style={{ background: themes[t]["--ck-accent"] }} />
                </button>
              ))}
            </div>
            <a href={"#" + current.slug} onClick={() => remember(current)}>
              {trUI("Abrir")} <ArrowUpRight size={15} />
            </a>
          </div>
        </div>
      )}
    </>
  );
}
