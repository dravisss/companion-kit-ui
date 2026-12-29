import { useKitCopy } from "@companion-kit/react";
import { useState, type ReactNode } from "react";
import { Monitor, Smartphone, PanelTop, RotateCcw, Check } from "lucide-react";
const widths = [
  ["Automática", Monitor, "100%"],
  ["Painel de 480 px", PanelTop, "480px"],
  ["Celular de 320 px", Smartphone, "320px"],
] as const;
import { companionThemes } from "@companion-kit/react";
export const themes = {
  Minimal: companionThemes.minimal,
  Organic: companionThemes.organic,
  Midnight: companionThemes.midnight,
  Press: companionThemes.press,
};
export type Theme = keyof typeof themes;
export function Stage({
  children,
  controls,
  theme,
  paint,
  reset,
}: {
  children: ReactNode;
  controls?: ReactNode;
  theme: Theme;
  paint: (theme: Theme) => void;
  reset: () => void;
}) {
  const trUI = useKitCopy();
  const [w, width] = useState(0);
  return (
    <section className="stage live-stage">
      <div>
        <div
          className="live-pills"
          role="group"
          aria-label={trUI("Largura máxima")}
        >
          {widths.map(([label, Icon], i) => (
            <button
              key={label}
              aria-label={trUI.label(label)}
              title={trUI.label(label)}
              aria-pressed={i === w}
              onClick={() => width(i)}
            >
              <Icon size={16} />
            </button>
          ))}
        </div>
        <ThemePicker theme={theme} paint={paint} />
        {trUI.sample(controls)}
        <button data-ui="reset" aria-label={trUI("Reiniciar")} onClick={reset}>
          <RotateCcw size={15} />
          <span>{trUI("Reiniciar")}</span>
        </button>
      </div>
      <div className="canvas" data-palette={theme}>
        <div
          className="live-box"
          data-ck-skin={theme.toLowerCase()}
          style={{ maxWidth: widths[w][2], ...themes[theme] }}
        >
          {children}
        </div>
      </div>
    </section>
  );
}

export function ThemePicker({
  theme,
  paint,
}: {
  theme: Theme;
  paint: (t: Theme) => void;
}) {
  const trUI = useKitCopy();
  return (
    <div className="live-pills" role="group" data-ui="theme" aria-label={trUI("Tema")}>
      {(Object.keys(themes) as Theme[]).map((t) => (
        <button
          key={t}
          title={t}
          aria-label={t}
          aria-pressed={theme === t}
          onClick={() => paint(t)}
        >
          <span
            style={{
              ...{ "--swatch": themes[t]["--ck-dark"] },
              background: "var(--swatch)",
              color: "white",
            }}
          >
            {theme === t && <Check size={13} />}
          </span>
        </button>
      ))}
    </div>
  );
}
