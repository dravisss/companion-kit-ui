"use client";
import type { ReactNode, CSSProperties } from "react";
import "./appearance.css";
export const companionThemes = {
  organic: {
    "--ck-panel": "#fffefa",
    "--ck-ink": "#243329",
    "--ck-muted": "#58695d",
    "--ck-line": "#d7e0d5",
    "--ck-soft": "#e7efe3",
    "--ck-dark": "#2f4c38",
    "--ck-accent": "#487147",
    "--ck-radius": "19px",
    "--ck-control-radius": "12px",
    "--ck-success": "#246342",
    "--ck-warning": "#87510a",
    "--ck-danger": "#a83122",
    "--ck-elevation": "0 2px 4px rgb(45 65 35 / 6%), 0 14px 38px -8px rgb(45 65 35 / 18%)",
  },
  minimal: {
    "--ck-panel": "#ffffff",
    "--ck-ink": "#202120",
    "--ck-muted": "#616464",
    "--ck-line": "#dddfde",
    "--ck-soft": "#f1f2f2",
    "--ck-dark": "#212222",
    "--ck-accent": "#2f54bf",
    "--ck-radius": "9px",
    "--ck-control-radius": "8px",
    "--ck-success": "#186449",
    "--ck-warning": "#83500a",
    "--ck-danger": "#af3327",
    "--ck-elevation": "0 2px 4px rgb(20 24 30 / 6%), 0 14px 38px -8px rgb(20 24 30 / 18%)",
  },
  midnight: {
    "--ck-panel": "#1e2632",
    "--ck-ink": "#f3f4fb",
    "--ck-muted": "#c1ccdd",
    "--ck-line": "#4a586b",
    "--ck-soft": "#303b52",
    "--ck-dark": "#485a95",
    "--ck-accent": "#afc4ff",
    "--ck-radius": "5px",
    "--ck-control-radius": "5px",
    "--ck-success": "#86dcc2",
    "--ck-warning": "#ffd18a",
    "--ck-danger": "#ffa897",
    "--ck-elevation": "0 2px 4px rgb(0 5 16 / 6%), 0 14px 38px -8px rgb(0 5 16 / 18%)",
  },
  press: {
    "--ck-panel": "#fffaf1",
    "--ck-ink": "#29241e",
    "--ck-muted": "#6a594e",
    "--ck-line": "#d6cabb",
    "--ck-soft": "#f4e8d9",
    "--ck-dark": "#a72c10",
    "--ck-accent": "#ac3419",
    "--ck-radius": "2px",
    "--ck-control-radius": "2px",
    "--ck-success": "#305b42",
    "--ck-warning": "#844e0b",
    "--ck-danger": "#9c241c",
    "--ck-elevation": "0 2px 4px rgb(79 43 20 / 6%), 0 14px 38px -8px rgb(79 43 20 / 18%)",
  },
} as const;
export type CompanionStyle = keyof typeof companionThemes;
export function CompanionTheme({
  theme = "minimal",
  children,
  className = "",
  tokens,
}: {
  theme?: CompanionStyle;
  children: ReactNode;
  className?: string;
  tokens?: Partial<Record<`--ck-${string}`, string>>;
}) {
  return (
    <div
      data-ck-skin={theme}
      className={"ck-theme " + className}
      style={{ ...companionThemes[theme], ...tokens } as CSSProperties}
    >
      {children}
    </div>
  );
}
