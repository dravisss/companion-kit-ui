import { useKitCopy } from "@companion-kit/react";
import { useEffect, useRef, useState } from "react";
import { Bookmark, Trash2, Check, ArrowUpRight, ImagePlus } from "lucide-react";
import { encodeDesign, decodeDesign, type Design } from "./team-design";
const key = "ck-lab-designs-v1";
type Item = { name: string; code: string };
function read(): Item[] {
  try {
    const raw = JSON.parse(localStorage.getItem(key) ?? "[]");
    return Array.isArray(raw)
      ? raw.filter(
          (x) =>
            typeof x?.name === "string" &&
            typeof x.code === "string" &&
            decodeDesign(x.code),
        )
      : [];
  } catch {
    return [];
  }
}
export function Favorites({
  design,
  apply,
  slug,
  size,
  label,
}: {
  design: Design;
  apply: (d: Design) => void;
  slug: string;
  size: number;
  label: string;
}) {
  const trUI = useKitCopy();
  const [saved, set] = useState(read),
    [error, warn] = useState(""),
    [name, type] = useState("");
  const code = encodeDesign(design);
  useEffect(() => {
    const sync = () => set(read());
    window.addEventListener("ck-presets", sync);
    window.addEventListener("storage", sync);
    return () => {
      window.removeEventListener("ck-presets", sync);
      window.removeEventListener("storage", sync);
    };
  }, []);
  function commit(next: Item[]) {
    try {
      localStorage.setItem(key, JSON.stringify(next));
      window.dispatchEvent(new Event("ck-presets"));
      warn("");
      type("");
    } catch {
      warn("Não foi possível salvar neste navegador.");
    }
  }
  return (
    <div className="lab-favorites">
      <a
        href={
          "#demos/" +
          slug +
          "/coordenar/estilo/" +
          code +
          (size ? "/" + size : "")
        }
        target="_blank"
        rel="noopener"
      >
        {trUI("Usar esta composição")} <ArrowUpRight size={15} />
      </a>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          if (!name.trim()) return;
          if (
            saved.some(
              (x) => x.name.toLowerCase() === name.trim().toLowerCase(),
            )
          )
            return warn("Escolha um nome diferente.");
          commit([{ name: name.trim(), code }, ...saved]);
        }}
      >
        <input
          placeholder={trUI("Nome da composição")}
          aria-label={trUI("Nome da composição")}
          maxLength={42}
          value={name}
          onChange={(e) => {
            type(e.target.value);
            warn("");
          }}
        />
        <button disabled={!name.trim()}>
          <Bookmark size={14} /> {trUI("Salvar")}
        </button>
      </form>
      {error && <small role="alert">{trUI.sample(error)}</small>}
      {saved.map((x) => (
        <div key={x.name}>
          <button
            title={trUI.label(x.name)}
            aria-pressed={code === x.code}
            onClick={() => apply(decodeDesign(x.code)!)}
          >
            {x.code === code && <Check size={14} />}
            <span>{trUI.sample(x.name)}</span>
          </button>
          <button
            aria-label={trUI.label("Excluir " + x.name)}
            onClick={() => commit(saved.filter((i) => i.name !== x.name))}
          >
            <Trash2 size={14} />
          </button>
        </div>
      ))}
      <small>
        {trUI.sample(label)} {trUI("· Só o desenho é salvo neste navegador.")}
      </small>
    </div>
  );
}
export function Reference({ onFile }: { onFile: (file: File) => void }) {
  const trUI = useKitCopy();
  const input = useRef<HTMLInputElement>(null);
  return (
    <>
      <input
        ref={input}
        hidden
        type="file"
        accept="image/jpeg,image/png,image/webp"
        onChange={(e) => {
          const f = e.target.files?.[0];
          if (f) onFile(f);
          e.target.value = "";
        }}
      />
      <button onClick={() => input.current?.click()}>
        <ImagePlus size={15} />
        {trUI("Comparar com imagem local")}
      </button>
    </>
  );
}
// The comparison owns same-origin frames. Link only message scrolling and never the composer.
export function useLinkedScroll(active: boolean) {
  useEffect(() => {
    if (!active) return;
    let ignored: HTMLElement | undefined,
      frame = 0;
    const cleanups = new Map<HTMLIFrameElement, () => void>();
    const frames = Array.from(
      document.querySelectorAll<HTMLIFrameElement>(".lab-panel iframe"),
    );
    function bind(f: HTMLIFrameElement) {
      cleanups.get(f)?.();
      const doc = f.contentDocument;
      if (!doc) return;
      const move = (e: Event) => {
        const src = e.target as HTMLElement;
        if (!src.matches?.(".ck-bd-scroll") || src === ignored) return;
        const target = frames
          .find((other) => other !== f)
          ?.contentDocument?.querySelector<HTMLElement>(".ck-bd-scroll");
        if (!target) return;
        const ratio =
          src.scrollTop / Math.max(1, src.scrollHeight - src.clientHeight);
        ignored = target;
        target.scrollTop = ratio * (target.scrollHeight - target.clientHeight);
        cancelAnimationFrame(frame);
        frame = requestAnimationFrame(() => {
          frame = requestAnimationFrame(() => {
            ignored = undefined;
          });
        });
      };
      doc.addEventListener("scroll", move, true);
      cleanups.set(f, () => doc.removeEventListener("scroll", move, true));
    }
    const ready = (e: Event) => bind(e.currentTarget as HTMLIFrameElement);
    frames.forEach((f) => {
      bind(f);
      f.addEventListener("load", ready);
    });
    return () => {
      frames.forEach((f) => {
        f.removeEventListener("load", ready);
        cleanups.get(f)?.();
      });
      cancelAnimationFrame(frame);
    };
  }, [active]);
}
