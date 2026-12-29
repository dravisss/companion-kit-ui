import { LanguageSwitch } from "./language";
import { useKitCopy } from "@companion-kit/react";
import { FolioDemo } from "./folio-demo";
import base from "../../coverage/components.json";
import extras from "./extensions.json";
import { useState } from "react";
import {
  ProceduralMascot,
  type CharacterId,
  type MascotState,
} from "@companion-kit/react";
import {
  ArrowUpRight,
  ArrowRight,
  ChevronLeft,
  ChevronRight,
  AudioLines,
  ScanLine,
  Orbit,
  Power,
  Loader,
  Check,
} from "lucide-react";
export const troupe = [
  [
    "bot",
    "Relé",
    "Ave de precisão",
    "Fixa o alvo e ajusta a lente antes de agir.",
  ],
  [
    "sprout",
    "Gume",
    "Inseto de lâminas",
    "Abre e fecha as asas como um canivete.",
  ],
  [
    "ghost",
    "Vulto",
    "Máscara de tinta",
    "Observa de perfil, quase fora de cena.",
  ],
  ["pebble", "Falha", "Monólito partido", "Desloca uma placa de cada vez."],
  ["orb", "Nadir", "Eclipse mecânico", "Traça a passagem do tempo em órbitas."],
  [
    "mushroom",
    "Hifa",
    "Organismo abissal",
    "Investiga o espaço com filamentos.",
  ],
] as const;
export function remembered(): CharacterId {
  try {
    const stored = localStorage.getItem("ck-character");
    return troupe.find(([id]) => id === stored)?.[0] ?? "bot";
  } catch {
    return "bot";
  }
}
export function markCharacter(id: string) {
  try {
    localStorage.setItem("ck-character", id);
  } catch {
    /* Selection still works in memory. */
  }
}
export function Insignia() {
  return (
    <svg
      aria-hidden
      width="32"
      height="32"
      viewBox="0 0 36 36"
      fill="currentColor"
    >
      <path d="M33 10A17 17 0 1 0 33 26L23 21A6 6 0 1 1 23 15Z" />
      <circle cx="29" cy="18" r="4" fill="#e04421" />
    </svg>
  );
}
export function Top({ active }: { active: string }) {
  const trUI = useKitCopy();
  return (
    <header className="folio-top">
      <a href="#" className="folio-logo">
        <Insignia />
        {trUI("Companion Kit")}
      </a>
      <nav>
        {[
          ["biblioteca", "Componentes"],
          ["blocos", "Blocos"],
          ["demos", "Demos"],
          ["experiencias", "Experiências"],
          ["builder", "Configurar"],
        ].map(([id, t]) => (
          <a
            href={"#" + id}
            aria-current={active === id ? "page" : undefined}
            key={id}
          >
            {trUI(t)}
          </a>
        ))}
      </nav>
      <div className="folio-actions">
        <LanguageSwitch />
        <a className="folio-config" href="#guia">
          {trUI("Instalar")} <ArrowUpRight size={16} />
        </a>
      </div>
    </header>
  );
}
const poses = [
  ["idle", "Em repouso", Power],
  ["listening", "Ouvindo", AudioLines],
  ["thinking", "Pensando", Orbit],
  ["working", "Trabalhando", Loader],
  ["approval", "Pede atenção", ScanLine],
  ["done", "Concluído", Check],
] as const;
export function Dial({ phase }: { phase: number }) {
  return (
    <svg className="dial" viewBox="0 0 500 500" aria-hidden>
      <circle cx="250" cy="250" r="208" fill="#ed5229" />
      <g fill="none" stroke="#22211f">
        {Array.from({ length: 19 }, (_, i) => (
          <ellipse
            key={i}
            cx={250}
            cy={250}
            rx={231 - i * 3.4}
            ry={174 - i * 3.9}
            transform={"rotate(" + (i * 4 - 48 + phase * 12) + " 250 250)"}
            strokeWidth=".68"
            opacity=".45"
          />
        ))}
        {Array.from({ length: 120 }, (_, i) => (
          <path
            key={i}
            d={"M250 6v" + (i % 10 === 0 ? 14 : i % 5 === 0 ? 8 : 3)}
            transform={"rotate(" + i * 3 + " 250 250)"}
            strokeWidth={i % 10 === 0 ? 1.6 : 0.65}
          />
        ))}
      </g>
    </svg>
  );
}
export function Cover() {
  const trUI = useKitCopy();
  const [idx, choose] = useState(() =>
      troupe.findIndex((x) => x[0] === remembered()),
    ),
    [phase, pose] = useState(0);
  const [id, name, kind, desc] = troupe[idx];
  function change(i: number) {
    const n = (i + troupe.length) % troupe.length;
    choose(n);
    markCharacter(troupe[n][0]);
  }
  return (
    <div className="folio">
      <Top active="" />
      <main>
        <div className="hero print-cover">
          <div className="folio-copy">
            <a href="#biblioteca" className="folio-tag">
              <span />
              {trUI("React 19 ·")} {base.length + extras.length}{" "}
              {trUI("componentes e 8 blocos")}
            </a>
            <h1>
              {trUI("Companion")} <br />
              {trUI("Kit")}
              <span>.</span>
            </h1>
            <p>
              {trUI(
                "Interfaces para agentes de IA em React. Combine conversa, voz e tarefas com o modelo que seu aplicativo já usa.",
              )}
            </p>
            <div className="folio-links">
              <a href="#biblioteca">
                {trUI("Ver componentes")} <ArrowRight size={18} />
              </a>
              <a href="#demos">
                {trUI("Testar demos")} <ArrowUpRight size={16} />
              </a>
            </div>
          </div>
          <section
            className="specimen"
            aria-label={trUI("Estudo de movimento")}
          >
            <div className="dial-art">
              <Dial phase={phase} />
              <div key={id} className="plate-pet">
                <ProceduralMascot
                  size={412}
                  character={id}
                  state={poses[phase][0] as MascotState}
                  followCursor
                  decorative
                />
              </div>
            </div>
            <div className="poses" role="group" aria-label={trUI("Expressão")}>
              {poses.map(([key, title, I], i) => (
                <button
                  key={key}
                  title={trUI.label(title)}
                  aria-pressed={phase === i}
                  aria-label={trUI.label(title)}
                  onClick={() => pose(i)}
                >
                  <I size={17} />
                </button>
              ))}
            </div>
            <div className="folio-step">
              {[-1, 1].map((n) => (
                <button
                  key={n}
                  aria-label={trUI.label(
                    n === 1 ? "Próximo personagem" : "Personagem anterior",
                  )}
                  onClick={() => change(idx + n)}
                >
                  {n === 1 ? <ChevronRight /> : <ChevronLeft />}
                </button>
              ))}
            </div>
            <div className="caption" aria-live="polite">
              <b>{trUI.sample(name)}</b> {trUI.sample(poses[phase][1])}
            </div>
          </section>
        </div>
        <section className="cast-strip">
          <div className="cast-title">
            <div>
              <small>0{idx + 1} / 06</small>
              <h2>{trUI.sample(kind)}</h2>
              <p>{trUI.sample(desc)}</p>
            </div>
            <div>
              {[-1, 1].map((n) => (
                <button
                  key={n}
                  aria-label={trUI.label(
                    n === 1 ? "Próximo personagem" : "Personagem anterior",
                  )}
                  onClick={() => change(idx + n)}
                >
                  {n === 1 ? <ChevronRight /> : <ChevronLeft />}
                </button>
              ))}
            </div>
          </div>
          <div className="folio-cast">
            {troupe.map(([key, label], i) => (
              <button
                key={key}
                aria-pressed={idx === i}
                onClick={() => change(i)}
              >
                <ProceduralMascot
                  character={key}
                  size={96}
                  paused={i !== idx}
                  decorative
                />
                <span>{trUI.sample(label)}</span>
              </button>
            ))}
          </div>
        </section>
        <FolioDemo character={id} name={name} />
        <section className="folio-index">
          <h2>{trUI("Por onde começar")}</h2>
          {[
            [
              "guia",
              "Instalação",
              "Use os pacotes React ou copie o código pelo registry.",
            ],
            [
              "familia/Bots",
              "Bots persistentes",
              "Organize canais e distribua tarefas entre especialistas.",
            ],
            ["companion-hud", "HUD", "Leve a conversa para cima de um mapa."],
            ["mascot-playground", "Personagens", "Compare as nove expressões."],
            [
              "agent-composer",
              "Conversa",
              "Combine agente, modelo e ferramentas.",
            ],
            [
              "bloco-agent-workspace",
              "Área de trabalho",
              "Acompanhe uma missão até a entrega.",
            ],
            [
              "mission-map",
              "Objetivos e subagentes",
              "Explore tarefas em árvore, quadro ou lista.",
            ],
            ["comparar", "Comparar", "Escreva em duas versões ao mesmo tempo."],
            ["builder", "Configurador", "Leve o resultado para o seu código."],
          ].map(([key, t, d]) => (
            <a key={key} href={"#" + key}>
              <strong>{trUI(t)}</strong>
              <span>{trUI(d)}</span>
              <ArrowUpRight />
            </a>
          ))}
        </section>
      </main>
      <footer className="folio-footer">
        <a className="folio-logo" href="#">
          <Insignia />
          {trUI("Companion Kit")}
        </a>
        <nav aria-label={trUI("Recursos")}>
          <a href="#guia">{trUI("Documentação")}</a>
          <a href={trUI.language === "en" ? import.meta.env.BASE_URL + "en/llms.txt" : import.meta.env.BASE_URL + "llms.txt"}>
            {trUI("Para agentes")}
          </a>
          <a
            href={trUI.language === "en" ? import.meta.env.BASE_URL + "en/CHANGELOG.md" : import.meta.env.BASE_URL + "CHANGELOG.md"}
          >
            {trUI("Versões")}
          </a>
          <a href={trUI.language === "en" ? import.meta.env.BASE_URL + "en/privacy.md" : import.meta.env.BASE_URL + "privacy.md"}>
            {trUI("Privacidade")}
          </a>
          <a href={import.meta.env.BASE_URL + "THIRD_PARTY_NOTICES.txt"}>{trUI("Créditos")}</a>
        </nav>
      </footer>
    </div>
  );
}
