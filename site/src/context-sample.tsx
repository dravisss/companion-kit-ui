import { useKitCopy } from "@companion-kit/react";
import { useState } from "react";
import { BookOpen, ArrowLeftRight } from "lucide-react";
import * as kit from "@companion-kit/react";
import "./context-sample.css";

export const contextForms: Record<string, string[][]> = {
  "context-indicator": [
    ["inline", "Em linha"],
    ["chip", "Etiqueta"],
    ["icon", "Ícone"],
  ],
  "context-inspector": [
    ["list", "Lista"],
    ["detail", "Detalhes"],
  ],
  "context-controls": [
    ["labels", "Com texto"],
    ["icons", "Ícones"],
  ],
};

const pages = [
  { name: "O tempo das águas", passage: "O relógio da vila é a maré." },
  {
    name: "O calendário da pesca",
    passage: "As famílias se revezam no cuidado das redes.",
  },
];
const presets = ["Ao vivo", "Fixado", "Pausado", "Vazio"] as const;
export function useContextStudy() {
  const trUI = useKitCopy();
  const [index, setIndex] = useState(0);
  const [pin, setPin] = useState(0);
  const [mode, setMode] = useState<kit.ContextMode>("live");
  const [removed, remove] = useState<string[]>([]);
  const shared = pages[mode === "pinned" ? pin : index];
  const items =
    mode === "paused"
      ? []
      : [
          { id: "title", label: "Documento", value: shared.name },
          { id: "passage", label: "Trecho selecionado", value: shared.passage },
        ].filter((item) => !removed.includes(item.id));
  function change(mode: kit.ContextMode) {
    if (mode === "pinned") setPin(index);
    setMode(mode);
  }
  const props: kit.ContextUIProps = {
    mode,
    items,
    focus: items[0]?.id === "title" ? shared.name : (items[0]?.label ?? ""),
    onModeChange: change,
    onRemove: (id) => remove((old) => [...old, id]),
    onRestore: removed.length ? () => remove([]) : undefined,
  };
  function reset() {
    setIndex(0);
    remove([]);
    change("live");
  }
  const state =
    mode === "paused" ? 2 : !items.length ? 3 : mode === "pinned" ? 1 : 0;
  return {
    props,
    page: pages[index],
    switchPage: () => setIndex(1 - index),
    reset,
    controls: (
      <div
        className="live-pills"
        role="group"
        aria-label={trUI("Estado da demonstração")}
      >
        {presets.map((label, i) => (
          <button
            key={label}
            aria-pressed={state === i}
            onClick={() => {
              remove(i === 3 ? ["title", "passage"] : []);
              change(i === 1 ? "pinned" : i === 2 ? "paused" : "live");
            }}
          >
            {trUI.sample(label)}
          </button>
        ))}
      </div>
    ),
  };
}

type StudyProps = {
  slug: string;
  variant: string;
  study: ReturnType<typeof useContextStudy>;
};
export function ContextSample({ slug, variant, study }: StudyProps) {
  const trUI = useKitCopy();
  const { page, switchPage, props } = study;
  const [receipt, setReceipt] = useState<kit.ContextItem[]>();
  const [restricted, restrict] = useState(false);
  return (
    <div className="ctx-study">
      <div className="ctx-paper">
        <div className="ctx-paper-nav">
          <span>
            <BookOpen size={15} aria-hidden /> {trUI("Caderno de campo")}
          </span>
          <button type="button" onClick={switchPage}>
            <ArrowLeftRight size={14} aria-hidden />
            {trUI("Trocar página")}
          </button>
        </div>
        <div className="ctx-excerpt">
          <strong>{trUI.sample(page.name)}</strong>
          <span>
            <mark>{trUI.sample(page.passage)}</mark>
          </span>
        </div>
      </div>
      {slug === "context-indicator" ? (
        <div className="ctx-preview-line">
          <div className="ctx-identity">
            <kit.ProceduralMascot character="bot" size={28} decorative paused />
            <strong>{trUI("Companion")}</strong>
          </div>
          <kit.ContextIndicator
            {...props}
            variant={variant as "inline" | "chip" | "icon"}
          />
        </div>
      ) : slug === "context-inspector" ? (
        <>
          {" "}
          <kit.ContextInspector
            {...props}
            variant={variant as "list" | "detail"}
          />
          <button
            type="button"
            disabled={!props.items.length}
            onClick={() => setReceipt(props.items.slice(0, 1))}
          >
            {trUI("Simular envio só da primeira fonte")}
          </button>
          {receipt && (
            <kit.ContextInspector
              receipt={{ messageId: "Exemplo 01", items: receipt }}
            />
          )}
        </>
      ) : (
        <div className="ctx-preview-controls">
          <div role="status">
            <small>
              {trUI.label(
                props.mode === "paused"
                  ? "Pausado"
                  : props.mode === "pinned"
                    ? "Contexto fixado"
                    : "Próxima mensagem",
              )}
            </small>
            <strong>
              {trUI.sample(props.focus || "Sem contexto da página")}
            </strong>
          </div>
          <label>
            <input
              type="checkbox"
              checked={restricted}
              onChange={(e) => restrict(e.target.checked)}
            />{" "}
            {trUI("Restringir fixação")}
          </label>
          <kit.ContextControls
            restrictions={
              restricted
                ? { pin: "A política deste documento impede a fixação." }
                : undefined
            }
            {...props}
            variant={variant as "labels" | "icons"}
          />
        </div>
      )}
    </div>
  );
}
export function ContextPreview({ slug }: { slug: string }) {
  const study = useContextStudy();
  return (
    <ContextSample
      slug={slug}
      variant={contextForms[slug][0][0]}
      study={study}
    />
  );
}
export function contextCode(name: string, variant: string) {
  return `import { useState } from "react"
import { ${name}, type ContextMode } from "@companion-kit/react"
import "@companion-kit/react/styles.css"

type Page = { title: string; excerpt: string }

export function Example({ page }: { page: Page }) {
  const [mode, setMode] = useState<ContextMode>("live")
  const [pin, setPin] = useState<Page>()
  const [removed, setRemoved] = useState<string[]>([])
  const current = mode === "pinned" && pin ? pin : page
  const items = mode === "paused" ? [] : [
    { id: "title", label: "Documento", value: current.title },
    { id: "excerpt", label: "Trecho", value: current.excerpt },
  ].filter(item => !removed.includes(item.id))

  return <${name}
    variant="${variant}"
    mode={mode}
    focus={items[0]?.id === "title" ? current.title : items[0]?.label ?? ""}
    items={items}
    onModeChange={next => {
      setPin(next === "pinned" ? { ...page } : undefined)
      setMode(next)
    }}
    onRemove={id => setRemoved(old => [...old, id])}
    onRestore={removed.length ? () => setRemoved([]) : undefined}
  />
}`;
}
