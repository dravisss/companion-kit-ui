import { useKitCopy } from "@companion-kit/react";
import { TeamLinks } from "./team-links";
import { gemma } from "./local-ai";
import { useState, useEffect, lazy, Suspense } from "react";
import {
  ArrowUpRight,
  ArrowRight,
  ArrowLeft,
  ChevronLeft,
  ChevronRight,
  BookOpen,
  Code2,
  ScanSearch,
  Kanban,
  Orbit,
  Palette,
  CalendarDays,
  ListOrdered,
} from "lucide-react";
import { ProceduralMascot, type CharacterId } from "@companion-kit/react";
import { Top } from "./cover";
import "./demos.css";
import Live, { scripts } from "./demo-live";
import { guides } from "./question-ideas";
const Reading = lazy(() =>
  import("./demo-reading").then((m) => ({ default: m.ReadingDemo })),
);
const Work = lazy(() =>
  import("./demo-work").then((m) => ({ default: m.WorkDemo })),
);
const Studio = lazy(() =>
  import("./demo-lab").then((m) => ({ default: m.StudioDemo })),
);
const Agenda = lazy(() =>
  import("./demo-lab").then((m) => ({ default: m.AgendaDemo })),
);
const scenes = [
  [
    "document",
    "Documento",
    "Revisar um guia",
    "Leia a receita React, examine uma proposta de edição e desfaça a alteração.",
    BookOpen,
    "bot",
    "#e5b89b",
    "Guia React do kit",
    "markdown-viewer",
  ],
  [
    "strategy",
    "Estratégia",
    "Onde investir agora",
    "Compare três limitações de integração e escolha o que vale corrigir primeiro.",
    ListOrdered,
    "pebble",
    "#b7c8b3",
    "Pareceres da revisão de design",
    "priority-sidebar",
  ],
  [
    "studio",
    "Estúdio",
    "Provar um personagem",
    "Compare a expressão em quatro escalas e fundos, depois copie a configuração.",
    Palette,
    "mushroom",
    "#c1bde5",
    "Seis personagens originais do kit",
    "mascot-playground",
  ],
  [
    "knowledge",
    "Conhecimento",
    "Encontrar uma referência",
    "Pesquise nas receitas, abra a fonte e retome a consulta de onde parou.",
    ScanSearch,
    "sprout",
    "#d5cb94",
    "Receitas de integração",
    "sources-panel",
  ],
  [
    "ide",
    "Código",
    "Investigar uma mudança",
    "Examine o código do medidor de contexto e compare o efeito de uma edição local.",
    Code2,
    "ghost",
    "#aec8d7",
    "Código do Context Meter",
    "diff-viewer",
  ],
  [
    "projects",
    "Projetos",
    "Da revisão à entrega",
    "Mova as verificações entre etapas e veja como muda o progresso da equipe.",
    Kanban,
    "bot",
    "#e6c19b",
    "Verificações da revisão de design",
    "mission-board",
  ],
  [
    "canvas",
    "Canvas",
    "Explorar conexões",
    "Siga as relações entre peças e descubra quais participam da mesma jornada.",
    Orbit,
    "orb",
    "#a6c6bf",
    "Inventário de componentes",
    "dependency-map",
  ],
  [
    "mobile",
    "Agenda",
    "Programar uma revisão",
    "Reserve um horário, pause a revisão ou recupere uma entrada removida.",
    CalendarDays,
    "sprout",
    "#e3b7b5",
    "Roteiros da revisão de design",
    "scheduled-tasks",
  ],
] as const;
type Scene = (typeof scenes)[number];
function Art({ scene }: { scene: Scene }) {
  const [kind, , , , , character, bg] = scene;
  const ink = "#23231f";
  return (
    <div aria-hidden="true" className="dm-art" style={{ background: bg }}>
      <svg
        viewBox="0 0 500 320"
        fill="none"
        stroke={ink}
        strokeWidth="2.2"
        strokeLinejoin="round"
      >
        <path d="M21 32h22M32 21v22M457 288h22M468 277v22" opacity=".6" />
        {kind === "studio" ? (
          <g>
            <circle cx="250" cy="160" r="125" fill="#ffebbe" />
            <circle cx="250" cy="160" r="145" strokeDasharray="1 7" />
            <path d="M25 160H475M250 15V305" opacity=".35" />
          </g>
        ) : kind === "canvas" ? (
          <g>
            {[
              [90, 70],
              [173, 245],
              [398, 226],
              [403, 66],
              [274, 130],
            ].map(([x, y], i) => (
              <g key={i}>
                <path
                  d={"M246 158 Q" + (x - 60) + " " + y + " " + x + " " + y}
                />
                <circle
                  cx={x}
                  cy={y}
                  r={i % 2 ? 23 : 15}
                  fill={i % 2 ? "#ff7444" : "#faf6e6"}
                />
              </g>
            ))}
          </g>
        ) : kind === "ide" ? (
          <g>
            <rect x="66" y="46" width="345" height="228" rx="10" fill={ink} />
            <g strokeWidth="8">
              {[127, 180, 110, 203, 85, 156, 72].map((n, i) => (
                <path
                  key={i}
                  stroke={i === 2 ? "#ff8864" : i === 3 ? "#97ccaa" : "#e5e7d3"}
                  d={"M" + (97 + (i % 3) * 13) + " " + (84 + 24 * i) + " h" + n}
                />
              ))}
            </g>
          </g>
        ) : kind === "mobile" ? (
          <g transform="rotate(-7 225 150)">
            <rect
              x="95"
              y="55"
              width="290"
              height="218"
              rx="12"
              fill="#fff9e9"
            />
            <path d="M96 104H384M155 34v42M310 34v42" strokeWidth="5" />
            {Array.from({ length: 21 }, (_, i) => (
              <circle
                key={i}
                cx={130 + (i % 7) * 36}
                cy={142 + Math.floor(i / 7) * 44}
                r={i === 9 ? 15 : 4}
                fill={i === 9 ? "#f67443" : ink}
              />
            ))}
          </g>
        ) : kind === "projects" || kind === "strategy" ? (
          <g>
            {[0, 1, 2].map((i) => (
              <g
                key={i}
                transform={
                  "translate(" +
                  (67 + i * 120) +
                  " " +
                  (kind === "strategy" ? 170 - i * 52 : 59) +
                  ")"
                }
              >
                <rect
                  width="104"
                  height={kind === "strategy" ? 90 + i * 52 : 198}
                  fill={i === 1 ? "#ff7847" : "#fcf4e3"}
                  rx="6"
                />
                <path d="M16 24h65M16 39h41" strokeWidth="5" />
                {kind === "projects" &&
                  Array.from({ length: 3 - i }, (_, j) => (
                    <rect
                      key={j}
                      x="12"
                      y={58 + j * 42}
                      width="80"
                      height="32"
                      rx="3"
                    />
                  ))}
              </g>
            ))}
          </g>
        ) : (
          <g transform="rotate(-8 225 154)">
            <rect x="124" y="45" width="218" height="258" fill={ink} />
            <rect x="110" y="29" width="218" height="258" fill="#fffae9" />
            <path d="M134 65h115" strokeWidth="13" />
            <path d="M132 145H281" stroke="#ff8b5d" strokeWidth="18" />
            {Array.from({ length: 8 }, (_, i) => (
              <path
                key={i}
                d={"M134 " + (99 + i * 15) + "h" + (i % 4 === 3 ? 103 : 164)}
                strokeWidth="3"
              />
            ))}
            {kind === "knowledge" && (
              <>
                <circle cx="170" cy="150" r="59" strokeWidth="8" />
                <path d="M126 191l-55 56" strokeWidth="15" />
              </>
            )}
          </g>
        )}
      </svg>
      <div
        className="dm-character"
        data-center={kind === "studio" || kind === "canvas"}
      >
        <ProceduralMascot
          character={character as CharacterId}
          size={190}
          state={kind === "studio" ? "listening" : "idle"}
          decorative
          paused
        />
      </div>
    </div>
  );
}
function Directory() {
  const trUI = useKitCopy();
  const [scene, choose] = useState<Scene>(() => {
    try {
      return (
        scenes.find((x) => x[0] === sessionStorage.getItem("ck8.last")) ??
        scenes[0]
      );
    } catch {
      return scenes[0];
    }
  });
  return (
    <main className="dm-directory">
      <h1>{trUI("Demos")}</h1>
      <p>
        {trUI(
          "Trabalhe com uma equipe de bots ou abra um aplicativo com um assistente. No playground, compare a mesma cena em duas interfaces.",
        )}
      </p>
      <h2>{trUI("Equipes de bots")}</h2>
      <TeamLinks />
      <h2>{trUI("Assistentes em aplicativos")}</h2>
      <div className="dm-shelf">
        <nav aria-label={trUI("Demonstrações")}>
          {scenes.map((s) => {
            const [key, app, , , Icon] = s;
            const title = scripts[key][0];
            return (
              <a
                key={key}
                href={"#demos/" + key}
                onMouseEnter={() => choose(s)}
                onFocus={() => choose(s)}
                data-current={scene === s}
              >
                <Icon size={20} />
                <span>{trUI.sample(title)}</span>
                <small>{trUI.sample(app)}</small>
                <span className="dm-task">{trUI.sample(guides[key][0])}</span>
                <ArrowUpRight size={18} />
              </a>
            );
          })}
        </nav>
        <a href={"#demos/" + scene[0]} className="dm-feature">
          <Art scene={scene} />
          <div>
            <h2>{trUI.sample(scripts[scene[0]][0])}</h2>
            <ArrowRight />
          </div>
          <p>{trUI.sample(guides[scene[0]][0])}</p>
          {gemma && (
            <p className="dm-example">“{trUI.sample(guides[scene[0]][1])}”</p>
          )}
        </a>
      </div>
    </main>
  );
}
export default function Demos({
  slug,
  study,
}: {
  slug?: string;
  study?: boolean;
}) {
  const trUI = useKitCopy();
  const index = scenes.findIndex((row) => row[0] === slug),
    current = scenes[index];
  const title = current ? (study ? current[2] : scripts[current[0]][0]) : "";
  const previous = scenes[(index + scenes.length - 1) % scenes.length],
    next = scenes[(index + 1) % scenes.length];
  useEffect(() => {
    if (current)
      document
        .querySelector<HTMLElement>(".dm-open h1")
        ?.focus({ preventScroll: true });
    document.title =
      (current ? trUI(title) + " · " : "") + "Demos · Companion Kit";
    if (current)
      try {
        sessionStorage.setItem("ck8.last", current[0]);
      } catch {}
  }, [current, trUI]);
  return (
    <div className="dm">
      <Top active="demos" />
      {!current ? (
        <Directory />
      ) : (
        <main className="dm-open">
          <nav className="dm-way" aria-label={trUI("Navegar pelas demos")}>
            <a href="#demos">
              <ArrowLeft size={16} />
              {trUI("Demos")}
            </a>
            <span> /　{trUI.sample(current[1])}</span>
            <a
              href={(study ? "#estudos/" : "#demos/") + previous[0]}
              aria-label={trUI.label("Anterior · " + scripts[previous[0]][0])}
              title={trUI.label(scripts[previous[0]][0])}
            >
              <ChevronLeft />
            </a>
            <span>
              {index + 1} / {scenes.length}
            </span>
            <a
              href={(study ? "#estudos/" : "#demos/") + next[0]}
              aria-label={trUI.label("Próxima · " + scripts[next[0]][0])}
              title={trUI.label(scripts[next[0]][0])}
            >
              <ChevronRight />
            </a>
          </nav>
          <h1 tabIndex={-1}>{trUI.sample(title)}</h1>
          <Suspense
            fallback={<p role="status">{trUI("Abrindo demonstração…")}</p>}
          >
            {!study ? (
              <Live kind={current[0]} character={current[5]} />
            ) : current[0] === "studio" ? (
              <Studio />
            ) : current[0] === "mobile" ? (
              <Agenda />
            ) : ["document", "knowledge", "ide"].includes(current[0]) ? (
              <Reading kind={current[0]} />
            ) : (
              <Work kind={current[0]} />
            )}
          </Suspense>
          <footer>
            <span>
              {trUI.label(
                study
                  ? current[7]
                  : gemma
                    ? "Gemma responde no Mac · alterações por roteiro e aprovação"
                    : "Assistente com roteiro local · sem conexão a um modelo",
              )}
            </span>
            <a href={(study ? "#demos/" : "#estudos/") + current[0]}>
              {trUI.label(study ? "Ver assistente em ação" : "Exemplo isolado")}{" "}
              <ArrowUpRight />
            </a>
            <a href={"#" + current[8]}>
              {trUI("Peça relacionada")} <ArrowUpRight />
            </a>
            <a href={"#experiencias/" + current[0]}>
              {trUI("Explorar aplicativo")} <ArrowUpRight />
            </a>
          </footer>
        </main>
      )}
    </div>
  );
}
