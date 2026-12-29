import { useKitCopy } from "@companion-kit/react";
import { useState, type ComponentType } from "react";
import {
  CompanionTheme,
  AgentComposer,
  MessageThread,
  ApprovalCard,
  ProceduralMascot,
  characterNames,
  companionThemes,
  type CompanionStyle,
  type CharacterId,
  type ComposerSelection,
  demoAgents,
  demoModels,
  demoTools,
  demoSkills,
} from "@companion-kit/react";
import { troupe, remembered } from "./cover";
import { ArrowLeftRight, Check } from "lucide-react";
const skins = Object.keys(companionThemes) as CompanionStyle[];
const exampleMessages = [
  {
    id: "q",
    role: "user" as const,
    text: "Onde os pedidos ficam parados?",
    complete: true,
  },
  {
    id: "a",
    role: "assistant" as const,
    text: "A equipe revisa os pedidos só às sextas. Separei as três solicitações que já esperaram uma semana.",
    complete: true,
  },
];
export function Compare({
  Code,
}: {
  Code: ComponentType<{ children: string }>;
}) {
  const trUI = useKitCopy();
  const script = exampleMessages.map(m => ({ ...m, text: trUI(m.text) }));
  const [pick, change] = useState<CompanionStyle[]>(["minimal", "press"]);
  const [index, step] = useState(0),
    [text, write] = useState("Compare o tempo de revisão."),
    [sel, set] = useState<ComposerSelection>({
      modelId: "balanced",
      toolIds: ["files"],
    });
  const [cast, choose] = useState<CharacterId[]>([remembered(), remembered()]);
  const [sent, submit] = useState("");
  const [status, decide] = useState<"approved" | "pending" | "rejected">(
    "pending",
  );
  function swap() {
    change([...pick].reverse());
    choose([...cast].reverse());
  }
  return (
    <>
      <h1>{trUI("Comparar")}</h1>
      <p>
        {trUI(
          "Escreva em uma das prévias ou troque o personagem. A instrução, as escolhas e a decisão são compartilhadas.",
        )}
      </p>
      <div className="cmp-top">
        <div>
          {["Conversa", "Decisão", "Personagem"].map((t, i) => (
            <button aria-pressed={index === i} key={t} onClick={() => step(i)}>
              {trUI(t)}
            </button>
          ))}
        </div>
        <button onClick={swap}>
          <ArrowLeftRight size={15} />
          {trUI("Inverter")}
        </button>
        {status !== "pending" && index === 1 && (
          <button onClick={() => decide("pending")}>
            {trUI("Reiniciar decisão")}
          </button>
        )}
      </div>
      <div className="cmp-columns">
        {pick.map((theme, i) => (
          <section key={i} aria-label={trUI.label("Versão " + (i + 1))}>
            <div className="cmp-switch">
              {skins.map((t) => (
                <button
                  key={t}
                  aria-pressed={t === theme}
                  onClick={() => change(pick.map((v, j) => (j === i ? t : v)))}
                >
                  <span
                    style={{ background: companionThemes[t]["--ck-dark"] }}
                  />
                  {t}
                </button>
              ))}
            </div>
            <CompanionTheme theme={theme} className="cmp-sheet">
              {index === 2 ? (
                <div className="cmp-pet">
                  <ProceduralMascot
                    character={cast[i]}
                    state="working"
                    size={200}
                    decorative
                  />
                  <strong>{trUI.sample(characterNames[cast[i]])}</strong>
                  <div>
                    {[16, 24, 32, 48, 64].map((size) => (
                      <ProceduralMascot
                        key={size}
                        size={size}
                        character={cast[i]}
                        state="idle"
                        paused
                        decorative
                      />
                    ))}
                  </div>
                </div>
              ) : (
                <>
                  <MessageThread
                    character={cast[i]}
                    messages={
                      sent
                        ? [
                            ...script,
                            {
                              id: "local",
                              text: sent,
                              role: "user",
                              complete: true,
                            },
                          ]
                        : script
                    }
                  />
                  {index === 0 ? (
                    <AgentComposer
                      voiceDemo
                      agents={demoAgents}
                      tools={demoTools}
                      models={demoModels}
                      skills={demoSkills}
                      selection={sel}
                      onSelectionChange={set}
                      value={text}
                      onChange={write}
                      onSend={({ text }) => {
                        submit(text);
                        return true;
                      }}
                    />
                  ) : (
                    <ApprovalCard
                      title={trUI("Incluir os três casos no relatório?")}
                      description={trUI(
                        "Os nomes serão ocultados na cópia de trabalho.",
                      )}
                      status={status}
                      requester="Simulação local"
                      onDecision={(d) =>
                        decide(d === "approve" ? "approved" : "rejected")
                      }
                    />
                  )}
                </>
              )}
            </CompanionTheme>
            <div className="cmp-cast">
              {troupe.map(([id, label]) => (
                <button
                  key={id}
                  title={trUI.label(label)}
                  aria-label={trUI.label(label)}
                  aria-pressed={cast[i] === id}
                  onClick={() => choose(cast.map((c, j) => (i === j ? id : c)))}
                >
                  <ProceduralMascot
                    character={id}
                    size={38}
                    paused
                    decorative
                  />
                </button>
              ))}
            </div>
          </section>
        ))}
      </div>
      <h2>{trUI("Levar para o aplicativo")}</h2>
      <Code>{`import { Companion } from "@companion-kit/react"
import "@companion-kit/react/styles.css"

export function Examples() {
  return <>
${pick.map((t, i) => '    <Companion demo appearance="' + t + '" character="' + cast[i] + '" initialSurface="workspace"  />').join("\n")}
  </>
}`}</Code>
      <p>
        {trUI(
          "A comparação acima usa conteúdo local controlado pelas duas colunas. O exemplo de código abre duas sessões de demonstração independentes. Para configurar os recursos, use o",
        )}{" "}
        <a href="#builder">{trUI("configurador")}</a>.
      </p>
    </>
  );
}
