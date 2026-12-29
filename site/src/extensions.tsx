import { useKitCopy } from "@companion-kit/react";
import { useState } from "react";
import {
  CompanionHUD,
  PresenceDock,
  AgentComposer,
} from "@companion-kit/react";
import {
  CircleDot,
  RectangleHorizontal,
  PanelTop,
  PanelBottom,
  PanelLeft,
  PanelRight,
  Move,
  PanelsTopLeft,
  MessagesSquare,
  Minimize2,
  ScanLine,
  PenLine,
} from "lucide-react";
import { remembered } from "./cover";
import { Host } from "./hosts";
const shapes = {
  panel: ["Painel", PanelsTopLeft],
  pill: ["Cápsula", RectangleHorizontal],
  orb: ["Órbita", CircleDot],
} as const;
const positions = {
  auto: ["Automática", Move],
  top: ["Acima", PanelTop],
  bottom: ["Abaixo", PanelBottom],
  left: ["Esquerda", PanelLeft],
  right: ["Direita", PanelRight],
} as const;
export type FormSettings = {
  variant: keyof typeof shapes;
  placement: keyof typeof positions;
};
export const defaultForm: FormSettings = {
  variant: "panel",
  placement: "auto",
};
export function PresenceForm({
  mode,
  settings,
  change,
}: {
  mode: string;
  settings: FormSettings;
  change: (s: FormSettings) => void;
}) {
  const trUI = useKitCopy();
  const dock = mode === "mascot" || mode === "pet";
  if (!dock && mode !== "hud") return null;
  const title = dock ? "Posição da barra" : "Forma do HUD";
  const options = dock ? positions : shapes;
  const current = dock ? settings.placement : settings.variant;
  return (
    <fieldset className="xp-form" aria-label={trUI.label(title)}>
      {Object.entries(options).map(([key, [label, Icon]]) => (
        <button
          type="button"
          key={key}
          data-choice={key}
          title={trUI.label(label)}
          aria-label={trUI.label(label)}
          aria-pressed={current === key}
          onClick={() =>
            change({ ...settings, [dock ? "placement" : "variant"]: key })
          }
        >
          <Icon aria-hidden size={16} />
          <span>{trUI.sample(label)}</span>
        </button>
      ))}
    </fieldset>
  );
}
export function Extension({
  slug,
  settings: controlled,
  onSettingsChange,
}: {
  slug: string;
  settings?: FormSettings;
  onSettingsChange?: (v: FormSettings) => void;
}) {
  const trUI = useKitCopy();
  const [mode, set] = useState(slug === "companion-hud" ? "hud" : "pet");
  const [local, save] = useState(defaultForm);
  const settings = controlled ?? local;
  const change = (next: FormSettings) => {
    if (!controlled) save(next);
    onSettingsChange?.(next);
  };
  const [context, select] = useState("");
  const [draft, write] = useState("");
  return (
    <div className="extension">
      {(mode === "hud" || mode === "pet") && (
        <div className="xp-form-row">
          <span>
            {trUI.label(
              mode === "hud" ? "Forma do HUD" : "Barra do personagem",
            )}
          </span>
          <PresenceForm mode={mode} settings={settings} change={change} />
        </div>
      )}
      <div className="xp-form-canvas">
        <Host kind="canvas" onContext={select} />
        {mode === "pet" ? (
          <PresenceDock
            placement={settings.placement}
            character={remembered()}
            actions={[
              {
                id: "hud",
                icon: <ScanLine />,
                label: "Abrir HUD",
                onPress: () => set("hud"),
              },
              {
                id: "chat",
                icon: <MessagesSquare />,
                label: "Escrever",
                onPress: () => set("text"),
              },
            ]}
            onOpen={() => set("text")}
            cue={
              context
                ? {
                    id: context,
                    text: context,
                    action: "Perguntar",
                    onPress: () => {
                      write(context);
                      set("text");
                    },
                  }
                : undefined
            }
          />
        ) : mode === "hud" ? (
          <CompanionHUD demo variant={settings.variant} character={remembered()} />
        ) : (
          <div className="xp-compose">
            <div>
              <strong>{trUI("Sobre o mapa")}</strong>
              <button onClick={() => set("pet")} aria-label={trUI("Minimizar")}>
                <Minimize2 size={16} />
              </button>
            </div>
            <AgentComposer demo value={draft} onChange={write} autoFocus />
          </div>
        )}
        {mode !== (slug === "companion-hud" ? "hud" : "pet") && (
          <button
            className="extension-reset"
            onClick={() => set(slug === "companion-hud" ? "hud" : "pet")}
          >
            {trUI("Voltar à prévia")}
          </button>
        )}
      </div>
    </div>
  );
}
export function extensionExamples(
  settings: FormSettings,
): Record<string, string> {
  return {
    "companion-hud": `import { Companion } from "@companion-kit/react"
import "@companion-kit/react/styles.css"

export function Example() {
  return <Companion demo initialSurface="hud"
    hud={{variant: "${settings.variant}", defaultExpanded: false, title: "Revisão"}} />
}`,
    "presence-dock": `import { PresenceDock } from "@companion-kit/react"
import "@companion-kit/react/styles.css"

export function Example({openChat}: {openChat: () => void}) {
  return <section style={{position:"relative", height:480}}>
    <PresenceDock character="bot" placement="${settings.placement}" onOpen={openChat}
      actions={[{id:"chat",label:"Conversar",icon:"Chat",onPress:openChat}]} />
  </section>
}`,
  };
}
export const extensionCode = extensionExamples(defaultForm);
