import { useKitCopy } from "@companion-kit/react";
import { useState, useEffect, useRef } from "react";
import {
  ArrowUpRight,
  AudioLines,
  Mic,
  BookOpen,
  CheckCheck,
  Focus,
  Orbit,
  RotateCcw,
  Undo2,
  Users,
} from "lucide-react";
import {
  AgentComposer,
  BotSidebar,
  CompanionTheme,
  ContextControls,
  ContextIndicator,
  ProceduralMascot,
  TaskList,
  UndoAction,
  LiveVoicePanel,
  demoModels,
  type CompanionStyle,
  type CharacterId,
  type MascotState,
  characterNames,
} from "@companion-kit/react";
import { useContextStudy } from "./context-sample";
import { ThemePicker, type Theme } from "./stage";
import "./gestures.css";

function Lens() {
  const trUI = useKitCopy();
  const { props, switchPage, page } = useContextStudy();
  return (
    <div className="gs-paper">
      <button onClick={switchPage}>
        <BookOpen size={16} /> {trUI("Trocar página")}
      </button>
      <blockquote>{trUI.sample(page.passage)}</blockquote>
      <ContextIndicator {...props} variant="chip" />
      <ContextControls {...props} />
    </div>
  );
}
function Writer() {
  const trUI = useKitCopy();
  const [draft, write] = useState(""),
    [sent, send] = useState("");
  return (
    <>
      <AgentComposer
        voiceDemo
        value={draft}
        onChange={write}
        models={demoModels}
        onSend={({ text }) => {
          send(text);
          write("");
          return true;
        }}
      />
      <output className="gs-sent">
        {trUI.label(
          sent ? "Enviado na simulação · " + sent : "Simulação local",
        )}
      </output>
    </>
  );
}
const states: Record<MascotState, string> = {
  idle: "Disponível",
  listening: "Escutando",
  speaking: "Falando",
  thinking: "Planejando",
  working: "Executando",
  approval: "Aguardando aprovação",
  done: "Concluído",
  sleep: "Em repouso",
  error: "Bloqueado",
};
function Cast() {
  const trUI = useKitCopy();
  const [state, change] = useState<MascotState>("idle");
  const [id, pick] = useState<CharacterId>("bot");
  return (
    <div className="gs-cast">
      <ProceduralMascot
        key={id}
        character={id}
        size={172}
        state={state}
        onStateChange={change}
        interactive
      />
      <output>
        {trUI.sample(characterNames[id])} · {trUI.sample(states[state])}
      </output>
      <div role="group" aria-label={trUI("Personagem")}>
        {(Object.keys(characterNames) as CharacterId[]).map((x) => (
          <button
            key={x}
            title={trUI.label(characterNames[x])}
            aria-label={trUI.label(characterNames[x])}
            aria-pressed={x === id}
            onClick={() => pick(x)}
          >
            <ProceduralMascot character={x} decorative paused size={36} />
          </button>
        ))}
      </div>
    </div>
  );
}
const studies = [
  [
    "agent-composer",
    "Da voz ao envio",
    "Escreva e apague uma palavra. Os traços de áudio formam a seta de envio.",
    AudioLines,
    Writer,
  ],
  [
    "context-indicator",
    "Foco da página",
    "Fixe o contexto e troque de página. Depois, pause e volte a acompanhar.",
    Focus,
    Lens,
  ],
  [
    "procedural-mascot",
    "Expressões",
    "Toque no personagem para mudar sua expressão. Compare a reação dos seis mascotes.",
    Orbit,
    Cast,
  ],
  [
    "bot-sidebar",
    "Troca de agente",
    "Escolha outro bot e observe como a seleção acompanha o retrato.",
    Users,
    () => <BotSidebar demo />,
  ],
  [
    "task-list",
    "Filtros de tarefas",
    "Alterne entre as tarefas em aberto e as que precisam de atenção.",
    CheckCheck,
    () => <TaskList demo />,
  ],
  [
    "undo-action",
    "Desfazer e refazer",
    "Desfaça a alteração e aplique novamente. A direção da seta acompanha a ação.",
    Undo2,
    () => <UndoAction demo />,
  ],
  [
    "live-voice-panel",
    "Escuta",
    "Simule uma chamada, silencie o microfone e volte a falar.",
    Mic,
    () => <LiveVoicePanel demo />,
  ],
] as const;
export default function Gestures() {
  const trUI = useKitCopy();
  const [which, choose] = useState(0),
    [theme, paint] = useState<Theme>("Minimal"),
    [rate, speed] = useState(1),
    [key, reset] = useState(0);
  const [slug, name, tip, , Piece] = studies[which];
  const root = useRef<HTMLDivElement>(null);
  const [reduced, reduce] = useState(
    () => matchMedia("(prefers-reduced-motion: reduce)").matches,
  );
  useEffect(() => {
    const mq = matchMedia("(prefers-reduced-motion: reduce)");
    const changed = () => reduce(mq.matches);
    mq.addEventListener("change", changed);
    return () => mq.removeEventListener("change", changed);
  }, []);
  useEffect(() => {
    const area = root.current!;
    // Slow only this specimen. No change to timers, audio, portals or the host app.
    function apply(animation: Animation) {
      if (
        animation.effect?.getComputedTiming().iterations !== Infinity &&
        animation.playbackRate !== (reduced ? 1 : rate)
      )
        animation.updatePlaybackRate(reduced ? 1 : rate);
    }
    area.getAnimations({ subtree: true }).forEach(apply);
    const start = (e: Event) => {
      if (e.target instanceof Element)
        e.target.getAnimations({ subtree: true }).forEach(apply);
    };
    area.addEventListener("animationstart", start);
    area.addEventListener("transitionrun", start);
    return () => {
      area.removeEventListener("animationstart", start);
      area.removeEventListener("transitionrun", start);
    };
  }, [rate, reduced]);
  return (
    <div className="gs">
      <h1>{trUI("Gestos")}</h1>
      <p>
        {trUI.label(
          reduced
            ? "Experimente as mudanças de estado sem animações."
            : "Experimente cada gesto em tempo real ou em câmera lenta.",
        )}
      </p>
      <div className="gs-layout">
        <div
          className="gs-list"
          role="group"
          aria-label={trUI("Escolher gesto")}
        >
          {studies.map(([id, label, , Icon], i) => (
            <button
              key={id}
              aria-pressed={which === i}
              onClick={() => choose(i)}
            >
              <Icon size={16} />
              {trUI.sample(label)}
            </button>
          ))}
        </div>
        <section className="gs-study">
          <div className="gs-tools">
            <ThemePicker theme={theme} paint={paint} />
            {reduced ? (
              <span>{trUI("Movimento reduzido pelo sistema")}</span>
            ) : (
              <div role="group" aria-label={trUI("Velocidade da amostra")}>
                {[1, 0.25].map((x) => (
                  <button
                    key={x}
                    aria-pressed={x === rate}
                    onClick={() => speed(x)}
                  >
                    {trUI.label(x === 1 ? "Normal" : "Lento · ¼×")}
                  </button>
                ))}
              </div>
            )}
            <button
              aria-label={trUI("Reiniciar gesto")}
              title={trUI("Reiniciar gesto")}
              onClick={() => reset((x) => x + 1)}
            >
              <RotateCcw size={16} />
            </button>
          </div>
          <div
            className="gs-stage canvas"
            ref={root}
            data-palette={theme}
            data-piece={slug}
          >
            <CompanionTheme theme={theme.toLowerCase() as CompanionStyle}>
              <Piece key={slug + key} />
            </CompanionTheme>
          </div>
          <footer>
            <div aria-live="polite">
              <h2>{trUI.sample(name)}</h2>
              <p>{trUI.sample(tip)}</p>
            </div>
            <a href={"#" + slug}>
              {trUI("Abrir componente")} <ArrowUpRight size={15} />
            </a>
          </footer>
        </section>
      </div>
    </div>
  );
}
