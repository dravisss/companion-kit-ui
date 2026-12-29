import { useKitCopy } from "@companion-kit/react";
import { ThemePicker, themes, type Theme } from "./stage";
import { useState, type ComponentType } from "react";
import {
  AgentComposer,
  AgentMention,
  SkillPicker,
  ModelSelector,
  ToolPicker,
  demoTools,
  demoSkills,
  demoModels,
  demoAgents,
  type ComposerSelection,
} from "@companion-kit/react";
import { Check, ChevronRight, RotateCcw } from "lucide-react";
export const pickerNames = [
  "Tool Picker",
  "Model Selector",
  "Skill Picker",
  "Agent Mention",
  "Agent Composer",
];
const variants = ["Painel", "No composer", "Botão"] as const;
const status = ["Pronto", "Carregando", "Vazio", "Erro"] as const;
export function PickerDemo({
  name,
  Code,
}: {
  name: string;
  Code: ComponentType<{ children: string }>;
}) {
  const trUI = useKitCopy();
  const [theme, paint] = useState<Theme>("Minimal");
  const isTools = name === "Tool Picker",
    isComposer = name === "Agent Composer";
  const key = isTools
    ? "toolIds"
    : name === "Skill Picker"
      ? "skillId"
      : name === "Agent Mention"
        ? "agentId"
        : "modelId";
  const [variant, display] = useState<(typeof variants)[number]>(
    isComposer ? "No composer" : "Painel",
  );
  const [state, simulate] = useState<(typeof status)[number]>("Pronto");
  const [density, spacing] = useState<"compact" | "comfortable">("comfortable");
  const [sel, set] = useState<ComposerSelection>({
    modelId: "balanced",
    toolIds: ["find", "files"],
    agentId: "research",
    skillId: "compare",
  });
  const [draft, write] = useState("Compare os relatos das duas equipes.");
  const [sent, out] = useState("");
  const options = isTools
    ? demoTools
    : key === "modelId"
      ? demoModels
      : key === "agentId"
        ? demoAgents
        : demoSkills;
  const active = options.filter((o) =>
    isTools ? sel.toolIds?.includes(o.id) : sel[key] === o.id,
  );
  const Picker = isTools
    ? ToolPicker
    : key === "modelId"
      ? ModelSelector
      : key === "agentId"
        ? AgentMention
        : SkillPicker;
  const variantProps = {
    variant: variant === "Painel" ? ("inline" as const) : ("button" as const),
    loading: state === "Carregando",
    error: state === "Erro" ? "A lista não carregou." : undefined,
    options: state === "Vazio" ? [] : options,
    onRetry: () => simulate("Pronto"),
  };
  const [stars, favorite] = useState<string[]>([]);
  const [recent, visited] = useState<string[]>([]);
  const chosen = sel;
  const tag = name.replaceAll(" ", "");
  const code =
    variant === "No composer"
      ? `import { useState } from "react"
import { AgentComposer, demoAgents, demoTools, demoModels, demoSkills, type ComposerSelection } from "@companion-kit/react"
import "@companion-kit/react/styles.css"

export default function Example() {
  const [selection, setSelection] = useState<ComposerSelection>(${JSON.stringify(chosen)})
  const [draft, setDraft] = useState(${JSON.stringify(draft)})
  const [sent, setSent] = useState("")
  return <>
    <p role="status">{sent}</p>
    <AgentComposer voiceDemo density="${density}" agents={demoAgents} tools={demoTools}
      models={demoModels} skills={demoSkills}
      value={draft} onChange={setDraft}
      selection={selection} onSelectionChange={setSelection}
      onSend={({ text }) => { setSent(text); return true }}
    />
  </>
}`
      : `import { ${tag} } from "@companion-kit/react"
import "@companion-kit/react/styles.css"

export default function Example() {
  return <${tag} demo
    variant="${variantProps.variant}"${state === "Carregando" ? "\n    loading" : state === "Vazio" ? "\n    options={[]}" : state === "Erro" ? '\n    error="A lista não carregou."' : ""}
    ${isTools ? "multiple defaultValues={" + JSON.stringify(sel.toolIds) + "}" : 'defaultValue="' + sel[key] + '"'}
  />
}`;
  return (
    <>
      <section className="stage ck-picker-study">
        <div>
          <ThemePicker theme={theme} paint={paint} />
          {!isComposer && (
            <div className="mode-row">
              {variants.map((v) => (
                <button
                  key={v}
                  aria-pressed={variant === v}
                  onClick={() => {
                    display(v);
                    simulate("Pronto");
                  }}
                >
                  {trUI(v)}
                </button>
              ))}
            </div>
          )}
          {isComposer && (
            <div className="mode-row">
              {(["comfortable", "compact"] as const).map((d) => (
                <button
                  key={d}
                  aria-pressed={d === density}
                  onClick={() => spacing(d)}
                >
                  {trUI.label(d === "compact" ? "Compacto" : "Espaçoso")}
                </button>
              ))}
            </div>
          )}
          <button
            onClick={() => {
              simulate("Pronto");
              set({
                modelId: "balanced",
                toolIds: ["find", "files"],
                agentId: "research",
                skillId: "compare",
              });
              write("Compare os relatos das duas equipes.");
              out("");
              favorite([]);
              visited([]);
            }}
          >
            <RotateCcw size={14} />
            {trUI("Reiniciar")}
          </button>
        </div>
        <div className="ck-study-space">
          <div
            className="ck-study-preview"
            style={{ ...themes[theme], color: "var(--ck-ink)" }}
            data-ck-skin={theme.toLowerCase()}
            data-palette={theme}
          >
            {variant === "No composer" ? (
              <div className="ck-study-composer">
                {sent && <p role="status">{trUI.sample(sent)}</p>}
                <AgentComposer
                  voiceDemo
                  density={density}
                  agents={demoAgents}
                  tools={demoTools}
                  models={demoModels}
                  skills={demoSkills}
                  selection={chosen}
                  onSelectionChange={(v) => set((o) => ({ ...o, ...v }))}
                  value={draft}
                  onChange={write}
                  onSend={(payload) => {
                    out("Simulação local · " + payload.text);
                    return true;
                  }}
                />
              </div>
            ) : isTools ? (
              <ToolPicker
                {...variantProps}
                favorites={stars}
                onFavoritesChange={favorite}
                recent={recent}
                onRecentChange={visited}
                multiple
                values={sel.toolIds}
                onValuesChange={(toolIds) => set({ ...sel, toolIds })}
              />
            ) : (
              <Picker
                {...variantProps}
                favorites={stars}
                onFavoritesChange={favorite}
                recent={recent}
                onRecentChange={visited}
                value={sel[key] as string}
                onSelect={(id) => set({ ...sel, [key]: id })}
              />
            )}
          </div>
          <aside>
            <strong>
              {trUI.label(variant === "No composer" ? "Comandos" : "Estado")}
            </strong>
            {variant === "No composer" ? (
              <p>
                <kbd>@</kbd> {trUI("Escolher agente")}
                <br />
                <kbd>/</kbd> {trUI("Usar habilidade")}
                <br />
                <kbd>⇧ ↵</kbd> {trUI("Quebrar linha")}
              </p>
            ) : (
              <div className="demo-states">
                {status.map((s) => (
                  <button
                    key={s}
                    aria-pressed={s === state}
                    onClick={() => simulate(s)}
                  >
                    {trUI(s)}
                    {s === state ? (
                      <Check size={14} />
                    ) : (
                      <ChevronRight size={13} />
                    )}
                  </button>
                ))}
              </div>
            )}
            {variant !== "No composer" && (
              <p className="ck-shortcuts">
                <kbd>↑</kbd>
                <kbd>↓</kbd> {trUI("Navegar")}
                <br />
                <kbd>{trUI("Alt")}</kbd> <kbd>{trUI("F")}</kbd>{" "}
                {trUI("Favoritar")}
              </p>
            )}
            <strong>{trUI("Seleção atual")}</strong>
            <div className="demo-selected" aria-live="polite">
              {(variant === "No composer"
                ? [
                    ...demoAgents,
                    ...demoSkills,
                    ...demoModels,
                    ...demoTools,
                  ].filter((x) =>
                    [
                      sel.agentId,
                      sel.modelId,
                      sel.skillId,
                      ...(sel.toolIds ?? []),
                    ].includes(x.id),
                  )
                : active
              ).map((x) => (
                <span key={x.id}>
                  {trUI.sample(x.icon)}
                  {trUI.sample(x.label)}
                </span>
              ))}
              {trUI.sample(!active.length && !isComposer && "Nenhuma seleção")}
            </div>
            <small>
              {trUI.label(
                key === "modelId"
                  ? "Os perfis de modelo são fictícios."
                  : "A demonstração não acessa serviços externos.",
              )}
            </small>
          </aside>
        </div>
      </section>
      <h2>{trUI("Configuração atual")}</h2>
      <Code>{code}</Code>
    </>
  );
}
