import { useKitCopy } from "@companion-kit/react";
import { remembered, markCharacter, troupe } from "./cover";
import { Plug, PanelLeft } from "lucide-react";
import { useEffect, useMemo, useState, type ComponentType } from "react";
import {
  Companion,
  ChoicePicker,
  ProceduralMascot,
  CompanionProvider,
  type CharacterId,
  type CompanionStyle,
} from "@companion-kit/react";
import {
  createMockRuntime,
  type Capability,
  type Surface,
} from "@companion-kit/core";
const choices = [
  ["voice", "Voz"],
  ["multiAgent", "Agentes"],
  ["tasks", "Missões"],
  ["approvals", "Aprovações"],
  ["artifacts", "Arquivos"],
  ["memory", "Memória"],
] as const;
export function Builder({
  Code,
}: {
  Code: ComponentType<{ children: string }>;
}) {
  const trUI = useKitCopy();
  const [character, pick] = useState<CharacterId>(remembered),
    [theme, paint] = useState<CompanionStyle>("minimal"),
    [surface, move] = useState<Surface>("workspace");
  const [density, densify] = useState<"compact" | "comfortable">("comfortable");
  const [adapter, choose] = useState("Local"),
    [off, toggle] = useState<Capability[]>(["memory"]);
  const disabled = useMemo(
    () =>
      off.includes("artifacts") ? [...off, "artifactIndex" as const] : off,
    [off],
  );
  const [section, selectSection] = useState(0);
  const [fold, collapse] = useState(false);
  const [mock] = useState(() => createMockRuntime({ workspaceId: "lab" }));
  useEffect(() => mock.configure(disabled), [disabled, mock]);
  useEffect(() => () => mock.adapter.dispose?.(), [mock]);
  const snippet = `'use client'
import { Companion, CompanionProvider, type CompanionProviderProps } from '@companion-kit/react'
import '@companion-kit/react/styles.css'
${
  adapter === "Local"
    ? `import { useState, useEffect } from 'react'
import { createMockRuntime } from '@companion-kit/core'

export function Assistant() {
 const [runtime] = useState(() => createMockRuntime({workspaceId:'lab'}, {disabled:${JSON.stringify(disabled)}}))
 useEffect(() => () => runtime.adapter.dispose?.(), [runtime])`
    : `
// ${adapter} · o host fornece a ponte e as permissões da sessão.
// Perfil da prévia local. Validar as capacidades no servidor.
export const disabled = ${JSON.stringify(disabled)}
export function Assistant(runtime: CompanionProviderProps) {`
}
 return (
  <CompanionProvider {...runtime} ${adapter === "Local" ? "simulateVoice" : ""} ${adapter === "Local" ? 'scope={{workspaceId:"lab",sessionId:"demo"}}' : ""}
    character="${character}" theme="${theme}">
    <Companion ${adapter === "Local" ? "demo " : ""}initialSurface="${surface}" composer={{density:"${density}"}} />
  </CompanionProvider>
 )
}`;
  return (
    <>
      <div className="config-heading">
        <h1>{trUI("Configurador")}</h1>
        <button
          type="button"
          onClick={() => collapse(!fold)}
          aria-expanded={!fold}
        >
          <PanelLeft size={16} />
          {trUI.label(fold ? "Mostrar opções" : "Ampliar prévia")}
        </button>
      </div>
      <div className="builder-layout" data-fold={fold}>
        <div className="options" data-section={section}>
          <nav
            aria-label={trUI("Opções do configurador")}
            className="build-tabs"
          >
            {[
              "Personagem",
              "Aparência",
              "Escrita",
              "Superfície",
              "Integração",
              "Recursos",
            ].map((label, i) => (
              <button
                key={label}
                aria-pressed={section === i}
                onClick={() => selectSection(i)}
              >
                {trUI.sample(label)}
              </button>
            ))}
          </nav>
          <section>
            <h3>{trUI("Personagem")}</h3>
            <div className="cast">
              {(
                ["sprout", "ghost", "bot", "pebble", "orb", "mushroom"] as const
              ).map((x) => (
                <button
                  type="button"
                  aria-label={troupe.find((p) => p[0] === x)?.[1] + " · " + x}
                  key={x}
                  aria-pressed={character === x}
                  onClick={() => {
                    pick(x);
                    markCharacter(x);
                  }}
                >
                  <ProceduralMascot
                    size={44}
                    decorative
                    character={x}
                    state={character === x ? "idle" : "sleep"}
                    paused={character !== x}
                  />
                  <span>{troupe.find((p) => p[0] === x)?.[1]}</span>
                </button>
              ))}
            </div>
          </section>
          <section>
            <h3>{trUI("Aparência")}</h3>
            <div className="themes">
              {(["organic", "minimal", "midnight", "press"] as const).map(
                (t, i) => (
                  <button
                    type="button"
                    aria-pressed={theme === t}
                    key={t}
                    onClick={() => paint(t)}
                  >
                    <span
                      style={{
                        background: [
                          "#779368",
                          "#f0f0f0",
                          "#232c39",
                          "#ad3414",
                        ][i],
                      }}
                    />
                    {t}
                  </button>
                ),
              )}
            </div>
            <small className="theme-note">
              {trUI.sample(
                {
                  organic:
                    "Conversa espaçosa, contornos fluidos e cores de folha.",
                  minimal: "Controles discretos e mensagens em alto contraste.",
                  midnight:
                    "Console compacto com navegação sob o campo de texto.",
                  press:
                    "Leitura editorial, perguntas em serifa e margens abertas.",
                }[theme ?? "minimal"],
              )}
            </small>
          </section>
          <section>
            <h3>{trUI("Campo de texto")}</h3>
            <div className="build-switch">
              {(["comfortable", "compact"] as const).map((d) => (
                <button
                  aria-pressed={d === density}
                  key={d}
                  onClick={() => densify(d)}
                >
                  {trUI.label(d === "compact" ? "Compacto" : "Espaçoso")}
                </button>
              ))}
            </div>
          </section>
          <section>
            <h3>{trUI("Superfície")}</h3>
            <div className="layouts">
              {(
                [
                  "mascot",
                  "popover",
                  "floating",
                  "sidebar",
                  "workspace",
                  "fullscreen",
                  "hud",
                ] as const
              ).map((x, i) => (
                <button
                  type="button"
                  key={x}
                  aria-pressed={surface === x}
                  onClick={() => move(x)}
                >
                  <svg viewBox="0 0 74 44" width="62" aria-hidden>
                    <rect
                      x="1"
                      y="1"
                      width="72"
                      height="42"
                      rx="5"
                      fill="var(--ck-mini-paper,#fff)"
                      stroke="#b7c6b3"
                    />
                    <path
                      d="M7 9h22M7 14h12M7 19h18"
                      stroke="#ced6c9"
                      strokeWidth="2"
                      strokeLinecap="round"
                    />
                    {i === 0 || i === 1 ? (
                      <circle cx="64" cy="35" r="5" fill="#262727" />
                    ) : null}
                    {i > 0 && (
                      <g
                        transform={
                          [
                            "",
                            "translate(34 5)",
                            "translate(18 6)",
                            "translate(45 3)",
                            "translate(6 5)",
                            "translate(1 1)",
                            "translate(29 25)",
                          ][i]
                        }
                      >
                        <rect
                          width={[0, 35, 44, 26, 62, 72, 42][i]}
                          height={[0, 23, 32, 38, 34, 42, 16][i]}
                          rx="4"
                          fill="#e5e5df"
                          stroke="#262727"
                        />
                        <path
                          d="M6 7h12M6 12h8"
                          stroke="#262727"
                          strokeWidth="2"
                          strokeLinecap="round"
                        />
                        {i >= 4 && i < 6 && (
                          <path d="M22 1v31M50 1v31" stroke="#93ad8d" />
                        )}
                      </g>
                    )}
                  </svg>
                  {trUI.sample(
                    [
                      "Mascote",
                      "Compacto",
                      "Flutuante",
                      "Lateral",
                      "Workspace",
                      "Tela cheia",
                      "HUD",
                    ][i],
                  )}
                </button>
              ))}
            </div>
          </section>
          <section>
            <h3>{trUI("Integração")}</h3>
            <ChoicePicker
              glyph={Plug}
              title={trUI("Integração")}
              value={adapter}
              onSelect={choose}
              fallback={[
                "Local",
                "AI SDK",
                "Mastra via AI SDK",
                "CopilotKit via AG-UI",
              ].map((id) => ({
                id,
                label: id,
                description:
                  id === "Local"
                    ? "Executar uma simulação"
                    : "Usar o cliente do aplicativo",
              }))}
            />
            {adapter !== "Local" && (
              <small>
                {trUI("Prévia simulada. A receita requer o adaptador do host.")}
              </small>
            )}
          </section>
          <section>
            <h3>{trUI("Recursos")}</h3>
            <div className="ck-flags">
              {choices.map(([k, label]) => (
                <label key={k}>
                  {trUI.sample(label)}
                  {trUI.label(k === "memory" ? " · requer host" : "")}
                  <input
                    type="checkbox"
                    disabled={k === "memory"}
                    checked={!off.includes(k)}
                    onChange={() =>
                      toggle((o) =>
                        o.includes(k) ? o.filter((x) => x !== k) : [...o, k],
                      )
                    }
                  />
                </label>
              ))}
            </div>
          </section>
        </div>
        <div className="canvas">
          <div className="sample">
            <CompanionProvider
              simulateVoice
              {...mock}
              scope={{ workspaceId: "lab", sessionId: "demo" }}
              character={character}
              theme={theme}
            >
              <Companion
                demo
                composer={{ density }}
                surface={surface}
                onSurfaceChange={move}
              />
            </CompanionProvider>
          </div>
        </div>
      </div>
      <h2>{trUI("Componente para React")}</h2>
      <Code>{snippet}</Code>
    </>
  );
}
