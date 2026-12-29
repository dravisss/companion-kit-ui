import { useKitCopy } from "@companion-kit/react";
import { useContext } from "react";
import { DemoEditor, useDemoAction } from "./demo-action";
import {
  ResponseComparison,
  UndoAction,
  DependencyMap,
  dependencyState,
  type DependencyTask,
} from "@companion-kit/react";
import { useLayoutEffect, useState, useRef, type ReactNode } from "react";
import {
  Aperture,
  ArrowRight,
  BookOpen,
  CalendarDays,
  Check,
  ChevronDown,
  CircleDashed,
  Code2,
  Compass,
  Diamond,
  FileText,
  GitBranch,
  Grip,
  Layers,
  MapPin,
  Minus,
  MousePointer2,
  Network,
  Palette,
  Plus,
  Search,
  Sun,
  Terminal,
  Type,
  Undo2,
  X,
} from "lucide-react";
import "./hosts.css";

export const initialFocus: Record<string, string> = {
  document: "O tempo das águas",
  strategy: "Portfólio de experimentos",
  studio: "Cartaz Órbita",
  knowledge: "Quem pode decidir?",
  canvas: "Fila de pedidos",
  projects: "Guia da cidade",
  mobile: "Roteiro de 12 de junho",
  ide: "flow.ts · L8",
};
export function focusLabel(kind: string, value: string) {
  const text = value.trim() || initialFocus[kind];
  if (kind === "ide") return text.replace(/( · L\d+) .*/, "$1");
  if (kind === "strategy" && text.startsWith("Ficha "))
    return text.split(" · ")[1] || text;
  if (kind === "canvas") return text.replace("Mapa de pedidos · ", "");
  return text.length > 90 ? text.slice(0, 89).trimEnd() + "…" : text;
}
type Props = { onContext: (text: string) => void };
const hosts = {
  strategy: Strategy,
  knowledge: Knowledge,
  canvas: Canvas,
  document: DocumentHost,
  ide: Ide,
  projects: Projects,
  studio: Studio,
  mobile: Mobile,
};
export function Host({ kind, onContext }: Props & { kind: string }) {
  const Screen = Object.hasOwn(hosts, kind)
    ? hosts[kind as keyof typeof hosts]
    : Strategy;
  return (
    <div className="gh-host" data-kind={kind}>
      <Screen onContext={onContext} />
    </div>
  );
}
function Bar({ children }: { children: ReactNode }) {
  return <div className="gh-bar">{children}</div>;
}
function Filter({
  value,
  change,
  placeholder,
}: {
  value: string;
  change: (v: string) => void;
  placeholder: string;
}) {
  const trUI = useKitCopy();
  return (
    <label className="gh-query">
      <Search />
      <input
        aria-label={trUI.label(placeholder)}
        placeholder={trUI.label(placeholder)}
        value={value}
        onChange={(e) => change(e.target.value)}
      />
      {value && (
        <button aria-label={trUI("Limpar busca")} onClick={() => change("")}>
          <X />
        </button>
      )}
    </label>
  );
}
function Switch({
  items,
  active,
  change,
}: {
  items: string[];
  active: number;
  change: (i: number) => void;
}) {
  const trUI = useKitCopy();
  return (
    <div className="gh-switch">
      {items.map((v, i) => (
        <button key={v} aria-pressed={active === i} onClick={() => change(i)}>
          {trUI(v)}
        </button>
      ))}
    </div>
  );
}
const trials = [
  [
    "Revisar o ciclo de metas",
    "Planejamento",
    "Lia",
    "Testar uma revisão a cada seis semanas entre dois núcleos.",
    "Contar ajustes de prioridade feitos antes do fim do trimestre.",
  ],
  [
    "Medir o tempo de espera",
    "Operações",
    "Caio",
    "Registrar a passagem de cada pedido pelo atendimento.",
    "Comparar o tempo mediano com as duas semanas anteriores.",
  ],
  [
    "Priorizar em conjunto",
    "Planejamento",
    "Ana",
    "Convidar as equipes de campo para ordenar as próximas entregas.",
    "Ver quantas prioridades mudam depois da conversa.",
  ],
  [
    "Reservar capacidade",
    "Operações",
    "Davi",
    "Manter uma manhã livre por semana para imprevistos.",
    "Acompanhar as interrupções que chegam ao time.",
  ],
  [
    "Metas em dupla",
    "Planejamento",
    "Bia",
    "Combinar uma meta comum para produto e suporte.",
    "Observar se os dois grupos discutem o resultado juntos.",
  ],
  [
    "Rodada de escuta",
    "Pesquisa",
    "Noa",
    "Reunir quem recebe e quem entrega a cada quinze dias.",
    "Registrar decisões geradas por relatos de uso.",
  ],
  [
    "Um dono por decisão",
    "Operações",
    "Lia",
    "Dar a uma pessoa autonomia para liberar pequenos gastos.",
    "Comparar prazos de liberação da área.",
  ],
  [
    "Diário de sinais",
    "Pesquisa",
    "Léo",
    "Recolher um relato por turno durante dez dias.",
    "Agrupar sinais recorrentes e discutir os dois mais frequentes.",
  ],
  [
    "Abrir a retrospectiva",
    "Pesquisa",
    "Ana",
    "Convidar uma pessoa de outra equipe para acompanhar o fechamento.",
    "Identificar perguntas novas sobre a entrega.",
  ],
];
function Strategy({ onContext }: Props) {
  const trUI = useKitCopy();
  const [group, setGroup] = useState(0),
    [selected, setSelected] = useState(-1),
    [query, setQuery] = useState(""),
    [phases, setPhases] = useState(trials.map((_, i) => i % 3));
  useDemoAction(phases, (alt) => {
    const i = selected < 0 ? 0 : selected,
      next = (phases[i] + (alt ? 2 : 1)) % 3;
    return {
      source:
        context(i) + " · " + trials[i][2] + " · Indicador: " + trials[i][4],
      preview:
        trials[i][0] +
        " → " +
        labels[next] +
        ". Sinal a acompanhar: " +
        trials[i][4],
      commit() {
        setPhases(phases.map((x, j) => (j === i ? next : x)));
        setSelected(i);
        setQuery("");
        onContext(context(i, next));
      },
      undo() {
        setPhases(phases);
        setSelected(selected);
        setQuery(query);
        onContext(selected < 0 ? "" : context(selected));
      },
    };
  });
  const board = useRef<HTMLDivElement>(null);
  const [reviewed, review] = useState([1, 4, 5, 6]);
  const close = () => {
    setSelected(-1);
    onContext("");
    requestAnimationFrame(() =>
      board.current
        ?.querySelector<HTMLButtonElement>('[data-id="' + selected + '"]')
        ?.focus(),
    );
  };
  const labels = ["Em análise", "Preparação", "Em teste"],
    item = trials[selected],
    filtered = trials
      .map((_, i) => i)
      .filter((i) =>
        trials[i].join(" ").toLowerCase().includes(query.toLowerCase()),
      );
  const context = (i: number, phase = phases[i]) =>
    "Ficha " +
    (i + 1) +
    " · " +
    trials[i][0] +
    " · " +
    labels[phase] +
    " · " +
    trials[i][3];
  return (
    <section className="gh-strategy">
      <Bar>
        <Compass />
        <strong>{trUI("GT de Metas")}</strong>
        <span className="gh-crumb">/　Cooperativa Horizonte</span>
        <Filter
          value={query}
          change={(v) => {
            setQuery(v);
            onContext(v ? "Busca · " + v : "");
          }}
          placeholder={trUI("Buscar fichas")}
        />
      </Bar>
      <div className="gh-space" ref={board}>
        <div className="gh-heading">
          <h2>{trUI("Portfólio de experimentos")}</h2>
          <Switch
            items={["Por fase", "Por frente"]}
            active={group}
            change={(v) => {
              setGroup(v);
              onContext(v ? "Por frente" : "Por fase");
            }}
          />
        </div>
        <div className="gh-progress">
          <span>{trUI("Discussão no grupo")}</span>
          {trials.map((_, i) => (
            <i key={i} data-done={reviewed.includes(i)} />
          ))}
          <strong>
            {reviewed.length} {trUI("de")} {trials.length} {trUI("fichas")}
          </strong>
        </div>
        <div className="gh-columns">
          {(group ? ["Planejamento", "Operações", "Pesquisa"] : labels).map(
            (name, j) => {
              const ids = filtered.filter((i) =>
                group ? trials[i][1] === name : phases[i] === j,
              );
              return (
                <div key={name}>
                  <h4>
                    <i />
                    {trUI.sample(name)}
                    <small>{ids.length}</small>
                  </h4>
                  {ids.map((i) => (
                    <button
                      key={i}
                      className="gh-trial"
                      data-id={i}
                      aria-pressed={selected === i}
                      onClick={() => {
                        setSelected(i);
                        onContext(context(i));
                      }}
                    >
                      <small>
                        {trUI("EXP · 0")}
                        {i + 1}
                        <span>
                          {reviewed.includes(i) && (
                            <Check aria-label={trUI("Discutida")} />
                          )}{" "}
                          {trUI.sample(trials[i][2])}
                        </span>
                      </small>
                      <strong>{trUI.sample(trials[i][0])}</strong>
                      <p>{trUI.sample(trials[i][3])}</p>
                      <em>
                        {trUI.label(group ? labels[phases[i]] : trials[i][1])}
                      </em>
                    </button>
                  ))}
                </div>
              );
            },
          )}
        </div>
        {!filtered.length && <p>{trUI("Nenhuma ficha encontrada.")}</p>}
      </div>
      {item && (
        <aside
          className="gh-drawer"
          key={selected}
          aria-label={trUI.label(item[0])}
          onKeyDown={(e) => {
            if (e.key === "Escape") {
              e.stopPropagation();
              close();
            }
          }}
        >
          <Bar>
            <FileText />
            {trUI("Ficha 0")}
            {selected + 1}
            <button autoFocus aria-label={trUI("Fechar ficha")} onClick={close}>
              <X />
            </button>
          </Bar>
          <h2>{trUI.sample(item[0])}</h2>
          <p>
            {trUI.sample(item[1])} · {trUI.sample(item[2])}
          </p>
          <h4>{trUI("Experimento")}</h4>
          {trUI.sample(item[3])}
          <h4>{trUI("O que observar")}</h4>
          {trUI.sample(item[4])}
          <h4>{trUI("Discussão no grupo")}</h4>
          <Switch
            items={["Pendente", "Discutida"]}
            active={reviewed.includes(selected) ? 1 : 0}
            change={(j) => {
              review([
                ...reviewed.filter((i) => i !== selected),
                ...(j ? [selected] : []),
              ]);
              onContext(
                context(selected) +
                  (j ? " · Discutida" : " · Discussão pendente"),
              );
            }}
          />
          <h4>{trUI("Fase de execução")}</h4>
          <Switch
            items={labels}
            active={phases[selected]}
            change={(j) => {
              setPhases(phases.map((v, i) => (i === selected ? j : v)));
              onContext(context(selected, j));
            }}
          />
        </aside>
      )}
    </section>
  );
}
const axes = [
  [
    "Regras do jogo",
    "Quem pode decidir?",
    "Autonomia",
    "Alinhamento",
    "Até os pedidos de rotina voltam para o grupo. A espera dá segurança a quem executa, mas afasta a decisão de quem conhece o caso.",
    "Em duas reuniões, a equipe adiou a escolha de fornecedores até obter consenso.",
  ],
  [
    "Cotidiano",
    "Como o erro circula?",
    "Exposição",
    "Proteção",
    "Os erros chegam às reuniões já resolvidos. Ao poupar colegas do constrangimento, perde-se a oportunidade de examinar o que aconteceu.",
    "O diário de campo traz quatro desvios que nunca entraram na retrospectiva.",
  ],
  [
    "Estrutura",
    "O que pode esperar?",
    "Resposta",
    "Continuidade",
    "Atender a cada pedido no momento em que aparece deixa os projetos longos sem uma janela de trabalho.",
    "A equipe remarcou três sessões de planejamento para atender urgências.",
  ],
];
const prompts = [
  [
    "Quem poderia decidir uma compra de rotina sem levar o pedido à reunião?",
    "Que limite de valor ou de risco exigiria ouvir o grupo antes de comprar?",
  ],
  [
    "Em que momento alguém percebeu o desvio pela primeira vez?",
    "O que permitiria contar um erro ainda sem solução?",
  ],
  [
    "Qual pedido urgente levou a equipe a adiar o planejamento?",
    "Quem vai proteger o próximo horário de planejamento e como?",
  ],
];
function Knowledge({ onContext }: Props) {
  const trUI = useKitCopy();
  const [selected, choose] = useState<Record<number, string>>({});

  const [idx, setAxis] = useState(0),
    [note, setNote] = useState(false),
    a = axes[idx];
  useDemoAction([selected, idx], (alt) => {
    const j =
      selected[idx] === undefined ? Number(alt) : 1 - Number(selected[idx]);
    return {
      source: [a[0], a[1], a[4], a[5], prompts[idx][Number(selected[idx])]]
        .filter(Boolean)
        .join("\n"),
      preview: prompts[idx][j],
      commit() {
        choose({ ...selected, [idx]: String(j) });
        setNote(true);
        onContext(prompts[idx][j]);
      },
      undo() {
        choose(selected);
        setNote(note);
        onContext(a[4]);
      },
    };
  });
  const pick = (i: number) => {
    setAxis(i);
    setNote(false);
    onContext(
      selected[i] !== undefined
        ? prompts[i][Number(selected[i])]
        : axes[i][0] + " · " + axes[i][1] + " " + axes[i][4],
    );
  };
  return (
    <section className="gh-knowledge">
      <Bar>
        <Aperture />
        <strong>{trUI("Astrolábio")}</strong>
        <span className="gh-crumb">/　Instituto Maré</span>
        <span>{trUI("Mapa de tensões")}</span>
      </Bar>
      <div className="gh-atlas">
        <div className="gh-orbit">
          <svg viewBox="0 0 400 400" aria-hidden="true">
            {[55, 97, 140, 180].map((r) => (
              <circle key={r} cx="200" cy="200" r={r} />
            ))}
            {Array.from({ length: 72 }, (_, i) => (
              <path
                key={i}
                transform={"rotate(" + i * 5 + " 200 200)"}
                d={i % 6 ? "M200 20v5" : "M200 20v14"}
              />
            ))}
            {axes.map((_, i) => (
              <g
                key={i}
                transform={"rotate(" + 120 * i + " 200 200)"}
                opacity={idx === i ? 1 : 0.52}
              >
                <path
                  fill={["#9fcbbb", "#f1b674", "#bbaddb"][i]}
                  d="M200 200 Q99 118 200 74 Q301 118 200 200Z"
                />
                <path d="M200 30V200" />
                <circle cx="200" cy="94" r="7" fill="#193b39" />
              </g>
            ))}
          </svg>
          {axes.map((v, i) => (
            <button key={i} aria-pressed={idx === i} onClick={() => pick(i)}>
              {trUI.sample(v[0])}
            </button>
          ))}
        </div>
        <article key={idx}>
          <small>
            {trUI("DIMENSÃO 0")}
            {idx + 1}　/　03
          </small>
          <h2>{trUI.sample(a[1])}</h2>
          <div className="gh-poles">
            {trUI.sample(a[2])}
            <i />
            {trUI.sample(a[3])}
          </div>
          <p>{trUI.sample(a[4])}</p>
          <button
            aria-expanded={note}
            onClick={() => {
              setNote(!note);
              onContext(note ? a[1] : "Relato de campo · " + a[5]);
            }}
          >
            <BookOpen />
            {trUI.label(note ? "Ocultar relato" : "Ler relato de campo")}{" "}
            <ChevronDown />
          </button>
          {note && <blockquote>{trUI.sample(a[5])}</blockquote>}
          <details className="gh-readings">
            <summary>{trUI("Comparar perguntas")}</summary>
            <ResponseComparison
              presentation="stacked"
              value={selected[idx]}
              responses={prompts[idx].map((text, j) => ({
                id: String(j),
                label: j ? "Acordo" : "Investigação",
                text,
              }))}
              onChoose={(key) => {
                choose({ ...selected, [idx]: key });
                onContext(prompts[idx][Number(key)]);
              }}
            />
          </details>
          {selected[idx] !== undefined && (
            <blockquote>
              {trUI.sample(prompts[idx][Number(selected[idx])])}
            </blockquote>
          )}
          <button className="gh-next" onClick={() => pick((idx + 1) % 3)}>
            {trUI.sample(axes[(idx + 1) % 3][0])} <ArrowRight />
          </button>
        </article>
      </div>
    </section>
  );
}

const seedNodes = [
  ["Demanda", 16, 32],
  ["Fila de pedidos", 48, 21],
  ["Tempo de espera", 80, 42],
  ["Retrabalho", 51, 65],
  ["Sobrecarga", 18, 77],
] as const;
function Canvas({ onContext }: Props) {
  const trUI = useKitCopy();
  const world = useRef<HTMLDivElement>(null);
  const [size, setSize] = useState({ width: 0, height: 0 });
  useLayoutEffect(() => {
    const observer = new ResizeObserver(([entry]) =>
      setSize(entry.contentRect),
    );
    observer.observe(world.current!);
    return () => observer.disconnect();
  }, []);
  const [nodes, setNodes] = useState(() =>
      seedNodes.map(([title, x, y]) => ({ title, x: Number(x), y: Number(y) })),
    ),
    [idx, setIndex] = useState(1),
    [zoom, setZoom] = useState(1);
  useDemoAction(nodes, (alt) => {
    const coords = alt
      ? [
          [20, 28],
          [50, 28],
          [80, 28],
          [70, 72],
          [30, 72],
        ]
      : [
          [17, 22],
          [50, 45],
          [83, 22],
          [83, 75],
          [17, 75],
        ];
    return {
      source:
        "Nomes dos nós: " +
        nodes.map((n) => n.title).join(", ") +
        ".\nPosições: " +
        nodes
          .map(
            (n) =>
              n.title + " (" + Math.round(n.x) + ", " + Math.round(n.y) + ")",
          )
          .join(", "),
      preview: alt
        ? "Alinhar demanda, fila e espera no topo. Manter o retorno por baixo."
        : "Colocar a fila no centro e separar o fluxo de entrada do ciclo de retrabalho.",
      commit() {
        setNodes(
          nodes.map((n, i) => ({ ...n, x: coords[i][0], y: coords[i][1] })),
        );
        setIndex(1);
        setZoom(1);
        onContext("Fila de pedidos");
      },
      undo() {
        setNodes(nodes);
        setIndex(idx);
        setZoom(zoom);
        onContext(nodes[idx]?.title ?? "Mapa");
      },
    };
  });
  const drag = useRef<{
    x: number;
    y: number;
    left: number;
    top: number;
  } | null>(null);
  const move = (x: number, y: number, i: number) =>
    setNodes((old) =>
      old.map((v, j) =>
        i === j
          ? {
              ...v,
              x: Math.min(85, Math.max(15, x)),
              y: Math.min(90, Math.max(9, y)),
            }
          : v,
      ),
    );
  return (
    <section className="gh-canvas">
      <Bar>
        <Network />
        <strong>{trUI("Fluxo de pedidos")}</strong>
        <span className="gh-crumb">{trUI("Mapa causal")}</span>
        <div className="gh-tools">
          <button
            aria-label={trUI("Diminuir zoom")}
            disabled={zoom <= 0.8}
            onClick={() => setZoom(zoom - 0.2)}
          >
            <Minus />
          </button>
          <button
            aria-label={trUI.label(
              Math.round(zoom * 100) + "% · Restaurar zoom",
            )}
            onClick={() => setZoom(1)}
          >
            {Math.round(zoom * 100)}%
          </button>
          <button
            aria-label={trUI("Aumentar zoom")}
            disabled={zoom >= 1.8}
            onClick={() => setZoom(zoom + 0.2)}
          >
            <Plus />
          </button>
        </div>
      </Bar>
      <div className="gh-scrollmap">
        <div
          ref={world}
          className="gh-world"
          style={{ width: zoom * 100 + "%", height: zoom * 100 + "%" }}
        >
          <svg aria-hidden="true">
            {[
              [0, 1],
              [1, 2],
              [2, 3],
              [3, 4],
              [4, 1],
            ].map(([a, b], i) => {
              // Pixel coordinates keep the arrow tangent and its size stable
              // when the map changes shape beside the expanded panel.
              const x = (nodes[a].x * size.width) / 100;
              const y = (nodes[a].y * size.height) / 100;
              const endX = (nodes[b].x * size.width) / 100;
              const endY = (nodes[b].y * size.height) / 100;
              const dx = endX - x;
              const dy = endY - y;
              const angle = (Math.atan2(dy, dx) * 180) / Math.PI;
              const active = idx === a || idx === b;
              return (
                <g key={i}>
                  <path
                    stroke={active ? "#775cc2" : "#b4b9ca"}
                    d={`M${x} ${y} Q${x + dx / 2} ${y} ${endX} ${endY}`}
                  />
                  <path
                    transform={`translate(${x + dx / 2} ${y + dy / 4}) rotate(${angle})`}
                    d="M-4 -4 L2 0 L-4 4"
                    stroke={active ? "#775cc2" : "#8e93ac"}
                  />
                </g>
              );
            })}
          </svg>
          {nodes.map((v, i) => (
            <button
              key={i}
              aria-pressed={idx === i}
              className="gh-node"
              style={{ left: v.x + "%", top: v.y + "%" }}
              onPointerDown={(e) => {
                e.currentTarget.setPointerCapture(e.pointerId);
                drag.current = {
                  x: e.clientX,
                  y: e.clientY,
                  left: v.x,
                  top: v.y,
                };
                setIndex(i);
              }}
              onPointerMove={(e) => {
                const d = drag.current;
                if (!d || !e.currentTarget.hasPointerCapture(e.pointerId))
                  return;
                const r =
                  e.currentTarget.parentElement!.getBoundingClientRect();
                move(
                  d.left + ((e.clientX - d.x) / r.width) * 100,
                  d.top + ((e.clientY - d.y) / r.height) * 100,
                  i,
                );
              }}
              onLostPointerCapture={() => (drag.current = null)}
              onClick={() => {
                setIndex(i);
                onContext("Mapa de pedidos · " + v.title);
              }}
              onKeyDown={(e) => {
                const k = [
                  "ArrowLeft",
                  "ArrowRight",
                  "ArrowUp",
                  "ArrowDown",
                ].indexOf(e.key);
                if (k < 0) return;
                e.preventDefault();
                setIndex(i);
                move(v.x + [-3, 3, 0, 0][k], v.y + [0, 0, -3, 3][k], i);
                onContext("Mapa de pedidos · " + v.title);
              }}
            >
              <Grip />
              {trUI.sample(v.title)}
            </button>
          ))}
        </div>
      </div>
      <div className="gh-caption">
        <MousePointer2 /> {trUI("Arraste os blocos ou use as setas")}{" "}
        <button
          onClick={() => {
            setNodes(seedNodes.map(([title, x, y]) => ({ title, x, y })));
            setZoom(1);
          }}
        >
          <Undo2 /> {trUI("Repor")}
        </button>
      </div>
    </section>
  );
}
const paragraphs = [
  "Entre abril e junho, cruzamos o estuário em pequenas embarcações. O objetivo era simples. Entender como as comunidades organizam o trabalho em torno da água.",
  "O relógio da vila é a maré.",
  "Às cinco, antes da primeira saída, já se sabe quem cuida das redes e quem leva o pescado. Os acordos mudam ao longo do dia, conforme o vento e o volume da pesca.",
  "Um calendário compartilhado",
  "Na volta, as famílias anotam os pontos de passagem em uma carta náutica. A cada semana, o desenho ganha novos contornos.",
];
const openings = [
  {
    id: "scene",
    label: "Pela cena",
    text: "São cinco da manhã. Antes de o primeiro barco sair, a vila já dividiu o trabalho do dia.",
  },
  {
    id: "question",
    label: "Pela pergunta",
    text: "Quem cuida das redes quando muda a maré? De abril a junho, atravessamos o estuário para acompanhar esses acordos.",
  },
];
function DocumentHost({ onContext }: Props) {
  const trUI = useKitCopy();
  const [proposal, propose] = useState<string>();
  const [revision, remember] = useState<{
    id: string;
    before: string;
    after: string;
    conflict?: boolean;
  }>();
  const [comparing, compare] = useState(false);
  function replaceOpening(text: string) {
    setLines((previous) => [text, ...previous.slice(1)]);
    onContext("Parágrafo 1 · " + text);
    setSaved(true);
  }

  const [lines, setLines] = useState(paragraphs),
    [size, setSize] = useState(1),
    [saved, setSaved] = useState(false);
  useDemoAction(lines, (alt) => {
    const next =
      openings[
        lines[0] === openings[0].text
          ? 1
          : lines[0] === openings[1].text
            ? 0
            : Number(alt)
      ].text;
    return {
      source: lines.join("\n\n"),
      preview: next,
      content:
        "# O tempo das águas\n\n" + [next, ...lines.slice(1)].join("\n\n"),
      commit() {
        remember(undefined);
        compare(false);
        replaceOpening(next);
      },
      undo() {
        replaceOpening(lines[0]);
        remember(revision);
        setSaved(saved);
      },
    };
  });
  return (
    <section className="gh-doc">
      <Bar>
        <FileText />
        <strong>{trUI("Caderno de campo")}</strong>
        <span className="gh-crumb">
          {trUI.label(saved ? "Editado nesta sessão" : "Rascunho")}
        </span>
        <Switch items={["A−", "A", "A+"]} active={size} change={setSize} />
      </Bar>
      <article style={{ fontSize: [16, 19, 23][size] }}>
        <small>{trUI("PESQUISA / LITORAL · 14 JUN")}</small>
        <h2>{trUI("O tempo das águas")}</h2>
        <div className="gh-byline">
          <span>ML</span> {trUI("Marina Luz · Notas de viagem")}
        </div>
        <div className="gh-opening">
          <button
            className="gh-suggest"
            aria-expanded={comparing}
            onClick={() => {
              compare(!comparing);
              onContext(comparing ? "" : "Comparar aberturas");
            }}
          >
            <BookOpen />
            {trUI.label(comparing ? "Fechar comparação" : "Comparar aberturas")}
          </button>
          {comparing && (
            <>
              <ResponseComparison
                responses={openings}
                value={proposal}
                onChoose={(id) => {
                  propose(id);
                  onContext(
                    "Abertura · " + openings.find((o) => o.id === id)?.label,
                  );
                }}
              />
              {proposal && (
                <button
                  className="gh-suggest"
                  disabled={
                    lines[0] === openings.find((o) => o.id === proposal)?.text
                  }
                  onClick={() => {
                    const text = openings.find((o) => o.id === proposal)!.text;
                    remember({
                      id: crypto.randomUUID(),
                      before: lines[0],
                      after: text,
                    });
                    replaceOpening(text);
                    compare(false);
                    propose(undefined);
                  }}
                >
                  {trUI("Aplicar ao primeiro parágrafo")}
                </button>
              )}
            </>
          )}
          {!comparing && revision && (
            <UndoAction
              actionId={revision.id}
              label={trUI("Abertura substituída")}
              presentation="inline"
              conflict={revision.conflict}
              undone={lines[0] === revision.before}
              onUndo={() => replaceOpening(revision.before)}
              onRedo={() => replaceOpening(revision.after)}
            />
          )}
        </div>
        {lines.map((p, i) => (
          <textarea
            key={i}
            className={"gh-copy gh-copy-" + i}
            aria-label={trUI.label("Trecho " + (i + 1))}
            value={p===paragraphs[i] || (i===0 && openings.some(o=>o.text===p)) ? trUI(p) : p}
            rows={1}
            onChange={(e) => {
              const value = e.target.value;
              onContext("Parágrafo " + (i + 1) + " · " + value);
              if (i === 0)
                remember((item) => item && { ...item, conflict: true });
              setLines(lines.map((v, j) => (i === j ? value : v)));
              setSaved(true);
            }}
            onFocus={() => onContext("Parágrafo " + (i + 1) + " · " + p)}
            onSelect={(e) => {
              const a = e.currentTarget;
              onContext(
                a.selectionStart !== a.selectionEnd
                  ? "Trecho · " +
                      a.value.slice(a.selectionStart, a.selectionEnd)
                  : "Parágrafo " + (i + 1) + " · " + a.value,
              );
            }}
          />
        ))}
      </article>
    </section>
  );
}
const files = [
  [
    "flow.ts",
    [
      'import { clamp } from "./math"',
      "",
      "export type Sample = {",
      "  time: number",
      "  level: number",
      "}",
      "",
      "export function normalize(data: Sample[]) {",
      "  const high = Math.max(...data.map(d => d.level))",
      "  return data.map(d => ({",
      "    ...d,",
      "    level: high ? clamp(d.level / high) : 0",
      "  }))",
      "}",
    ],
  ],
  [
    "math.ts",
    ["export const clamp = (n: number) =>", "  Math.min(1, Math.max(0, n))"],
  ],
  [
    "flow.test.ts",
    [
      'import { normalize } from "./flow"',
      'import { expect, test } from "vitest"',
      "",
      'test("zero tide", () => {',
      "  const data = [{ time: 0, level: 0 }]",
      "  expect(normalize(data)).toEqual(data)",
      "})",
    ],
  ],
] as const;
function Ide({ onContext }: Props) {
  const trUI = useKitCopy();
  const [plan, showPlan] = useState(false);
  const [checks, check] = useState<DependencyTask[]>([
    {
      id: "limit",
      title: "Definir o intervalo de saída",
      status: "completed",
      owner: "Revisão",
    },
    {
      id: "empty",
      title: "Cobrir a série vazia",
      status: "queued",
      dependsOn: ["limit"],
      owner: "Testes",
      detail: "Uma série sem amostras deve produzir uma lista vazia.",
    },
    {
      id: "negative",
      title: "Conferir níveis negativos",
      status: "queued",
      dependsOn: ["limit"],
      owner: "Testes",
      detail:
        "Confira o resultado quando todos os níveis são menores do que zero.",
    },
    {
      id: "review",
      title: "Revisar a normalização",
      status: "queued",
      dependsOn: ["empty", "negative"],
      owner: "Revisão",
    },
  ]);

  const [file, setFile] = useState(0),
    [line, setLine] = useState(7),
    [terminal, setTerminal] = useState(true),
    [name, originalCode] = files[file];
  const [extra, addTests] = useState<string[]>([]);
  const code = file === 2 ? [...originalCode, ...extra] : originalCode;
  useDemoAction(extra, (alt) => {
    const negative =
      'test("negative levels", () => {\n  const series = [{ time: 0, level: -2 }, { time: 1, level: -1 }]\n  expect(normalize(series).map(s => s.level)).toEqual([0, 1])\n})';
    const empty =
      'test("empty series", () => {\n  expect(normalize([])).toEqual([])\n})';
    const test = extra.includes(negative.split("\n")[0])
      ? empty
      : extra.includes(empty.split("\n")[0])
        ? negative
        : alt
          ? empty
          : negative;
    const exists = extra.includes(test.split("\n")[0]);
    return {
      source:
        "flow.ts\n" +
        files[0][1].join("\n") +
        "\nArquivo ativo: " +
        name +
        "\n" +
        (file === 0 ? "" : code.join("\n")),
      preview: exists
        ? "Os dois casos já estão no arquivo. Abrir flow.test.ts sem duplicar testes."
        : test + "\nAinda não executado.",
      commit() {
        if (!exists) addTests([...extra, "", ...test.split("\n")]);
        setFile(2);
        setLine(8 + extra.length);
        setTerminal(false);
        showPlan(false);
        onContext("flow.test.ts · L" + (9 + extra.length));
      },
      undo() {
        addTests(extra);
        setFile(file);
        setLine(line);
        setTerminal(terminal);
        showPlan(plan);
        onContext(name + " · L" + (line + 1));
      },
    };
  });
  const tabs = files.map(([path], i) => (
    <button
      key={path}
      aria-pressed={file === i}
      onClick={() => {
        setFile(i);
        setLine(0);
        onContext(path + " · L1");
        showPlan(false);
      }}
    >
      <b>TS</b>
      {trUI.sample(path)}
    </button>
  ));
  return (
    <section className="gh-ide">
      <Bar>
        <Code2 /> {trUI("Estuary")}{" "}
        <span className="gh-crumb">
          <GitBranch /> {trUI("feature/tides")}
        </span>
        <button
          style={{ marginLeft: "auto" }}
          aria-expanded={plan}
          onClick={() => {
            showPlan(!plan);
            onContext(plan ? name + " · L" + (line + 1) : "Plano de testes");
          }}
        >
          <GitBranch />
          {trUI("Plano de testes")}
        </button>
        <button
          style={{ marginLeft: 0 }}
          aria-expanded={terminal}
          onClick={() => {
            setTerminal(!terminal);
            onContext(
              terminal ? name + " · L" + (line + 1) : "Console · " + name,
            );
          }}
        >
          <Terminal /> {trUI("Console")}
        </button>
      </Bar>
      {plan && (
        <div className="gh-plan">
          <small>{trUI("flow.ts · Lista de verificação simulada")}</small>
          <DependencyMap
            tasks={checks}
            defaultPresentation="list"
            onSelect={(t) => onContext("flow.ts · " + t.title)}
            onComplete={(t) => {
              check((list) =>
                list.map((item) =>
                  item.id === t.id ? { ...item, status: "completed" } : item,
                ),
              );
              onContext("Etapa concluída · " + t.title);
            }}
          />
        </div>
      )}
      <div className="gh-idebody">
        <div className="gh-tree">
          <small>{trUI("EXPLORADOR")}</small>
          <p>
            <ChevronDown /> {trUI("src")}
          </p>
          {tabs}
        </div>
        <div className="gh-code">
          <div className="gh-tabs">{tabs}</div>
          <div className="gh-buffer">
            {code.map((v, i) => (
              <button
                key={i}
                aria-pressed={line === i}
                onClick={() => {
                  setLine(i);
                  onContext(name + " · L" + (i + 1) + " " + v);
                }}
              >
                <em>{i + 1}</em>
                {v
                  .split(
                    /("[^"]*"|\b(?:import|export|const|from|function|type|number|return)\b|\b\d+\b)/,
                  )
                  .map((part, j) => (
                    <span
                      key={j}
                      style={{
                        color:
                          j % 2
                            ? part.startsWith('"')
                              ? "#98d8a7"
                              : "#c2a6ff"
                            : undefined,
                      }}
                    >
                      {trUI.sample(part)}
                    </span>
                  ))}
              </button>
            ))}
          </div>
          {terminal && (
            <div className="gh-console">
              <small>{trUI("CONSOLE · EXEMPLO")}</small>
              <p>{trUI("❯ vitest run flow.test.ts")}</p>
              <span>{trUI("✓ zero tide 1 passed")}</span>
            </div>
          )}
          <footer>
            {trUI("src /")} {trUI.sample(name)} {trUI("· Ln")} {line + 1}{" "}
            {trUI("· TypeScript")}
          </footer>
        </div>
      </div>
    </section>
  );
}

const tasks = [
  ["Mapa de rotas", "Pesquisa", "LR"],
  ["Desenhar a nova busca", "Design", "ES"],
  ["Publicar o guia", "Conteúdo", "TO"],
  ["Entrevistar guias locais", "Pesquisa", "CA"],
  ["Fotografar o trajeto", "Conteúdo", "LR"],
  ["Ícones de navegação", "Design", "ES"],
  ["Revisar acessibilidade", "Design", "TO"],
  ["Testar rotas a pé", "Pesquisa", "CA"],
];
function Projects({ onContext }: Props) {
  const trUI = useKitCopy();
  const guided = useContext(DemoEditor)?.guided;
  const [phases, setPhases] = useState(
      guided ? [0, 0, 0, 2, 0, 2, 0, 0] : [0, 1, 0, 1, 0, 2, 0, 0],
    ),
    [idx, setIndex] = useState(-1),
    [filter, setFilter] = useState(""),
    [notice, setNotice] = useState(""),
    [view, setView] = useState(0);
  const labels = ["A fazer", "Em curso", "Concluído"];
  const statuses = ["queued", "running", "completed"] as const;
  const links = [[3], [5], [4, 6, 7], [], [0], [], [1], [0]];
  const taskId = (i: number) => "RT-" + (32 + i);
  const items = tasks.map(([title, area, person], i) => ({
    id: taskId(i),
    title,
    owner: person + " · " + area,
    status: statuses[phases[i]],
    dependsOn: links[i].map(taskId),
  }));
  const states = items.map((t) => dependencyState(items, t.id));
  const names = (ids: string[]) =>
    ids.map((id) => trUI.label(items.find((t) => t.id === id)?.title)).join(", ");
  const reason = (i: number, j: number) => {
    if (j !== 0 && phases[i] !== 2 && !states[i].ready)
      return "Aguarda " + names(states[i].blockedBy) + ".";
    if (phases[i] === 2 && j !== 2) {
      const active = items.filter(
        (t, k) => t.dependsOn.includes(taskId(i)) && phases[k] !== 0,
      );
      if (active.length)
        return (
          "Volte para A fazer primeiro: " +
          active.map((t) => t.title).join(", ") +
          "."
        );
    }
    return "";
  };
  const move = (i: number, j: number) => {
    if (!tasks[i] || !labels[j] || j === phases[i]) return;
    const error = reason(i, j);
    if (error) {
      setNotice(error);
      return;
    }
    const released = j === 2 ? states[i].unlocks : [];
    const message =
      tasks[i][0] +
      " · " +
      labels[j] +
      (released.length ? " · Liberou " + names(released) : "");
    setPhases((old) => old.map((a, b) => (i === b ? j : a)));
    setIndex(i);
    setNotice(message);
    onContext(message);
  };
  useDemoAction(phases, (alt) => {
    const pool = items
      .map((_, i) => i)
      .filter((i) => phases[i] === 0 && states[i].ready);
    const i = pool.includes(idx)
      ? idx
      : (pool[alt ? pool.length - 1 : 0] ?? -1);
    return {
      source: ["A fazer", "Em curso", "Concluídas"]
        .map(
          (phase, status) =>
            phase +
            ": " +
            (items
              .filter((_, k) => phases[k] === status)
              .map((x) => x.title)
              .join(", ") || "nenhuma"),
        )
        .join("\n"),
      preview:
        i < 0
          ? "Todas as tarefas restantes têm bloqueios. Mostrar as dependências?"
          : tasks[i][0] +
            " → Em curso. Dependências atendidas. Responsável: " +
            tasks[i][2] +
            ".",
      commit() {
        setFilter("");
        setView(i < 0 ? 2 : 0);
        if (i >= 0) move(i, 1);
      },
      undo() {
        setPhases(phases);
        setFilter(filter);
        setView(view);
        setIndex(idx);
        setNotice("");
        onContext("Quadro de trabalho");
      },
    };
  });
  const changeView = (next: number) => {
    setView(next);
    onContext(["Quadro", "Lista", "Dependências"][next]);
    setNotice("");
  };
  return (
    <section className="gh-projects">
      <Bar>
        <Layers />
        <strong>{trUI("Rota")}</strong>
        <span className="gh-crumb">/　{trUI("Equipe de produto")}</span>
        {view !== 2 && (
          <Filter
            value={filter}
            change={(v) => {
              setFilter(v);
              onContext(v ? "Filtro · " + v : "");
            }}
            placeholder={trUI("Filtrar tarefas")}
          />
        )}
      </Bar>
      <div className="gh-space">
        <div className="gh-heading">
          <h2>{trUI("Guia da cidade")}</h2>
          <Switch
            items={["Quadro", "Lista", "Dependências"]}
            active={view}
            change={changeView}
          />
        </div>
        <div role="status" className="gh-rota-notice">
          {trUI.sample(notice)}
        </div>
        {view === 2 ? (
          <DependencyMap
            tasks={items}
            selectedId={items[idx]?.id ?? taskId(0)}
            onSelect={(task) => {
              setIndex(items.findIndex((t) => t.id === task.id));
              setNotice("");
              onContext(
                task.title +
                  " · " +
                  (task.owner ?? "Rota") +
                  " · " +
                  (task.dependsOn?.length
                    ? "Depende de " + names([...task.dependsOn])
                    : "Sem pré-requisitos"),
              );
            }}
            onComplete={(task) =>
              move(
                items.findIndex((t) => t.id === task.id),
                2,
              )
            }
          />
        ) : (
          <div className={view ? "gh-list" : "gh-columns"}>
            {labels.map((name, j) => {
              const ids = tasks
                .map((_, i) => i)
                .filter(
                  (i) =>
                    phases[i] === j &&
                    tasks[i]
                      .join(" ")
                      .toLowerCase()
                      .includes(filter.toLowerCase()),
                );
              return (
                <div
                  key={j}
                  onDragOver={(e) => e.preventDefault()}
                  onDrop={(e) => {
                    e.preventDefault();
                    move(
                      parseInt(e.dataTransfer.getData("application/x-rota")),
                      j,
                    );
                  }}
                >
                  <h4>
                    <i />
                    {trUI.sample(name)}
                    <small>{ids.length}</small>
                  </h4>
                  {ids.map((i) => (
                    <div
                      className="gh-task"
                      key={i}
                      data-selected={idx === i}
                      draggable
                      onDragStart={(e) =>
                        e.dataTransfer.setData("application/x-rota", String(i))
                      }
                    >
                      <button
                        aria-pressed={idx === i}
                        onClick={() => {
                          setIndex(i === idx ? -1 : i);
                          onContext(
                            i === idx
                              ? ""
                              : tasks[i][0] +
                                  " · " +
                                  name +
                                  " · " +
                                  tasks[i][1],
                          );
                        }}
                      >
                        {(i === 0 || i === 5) && (
                          <svg
                            className="gh-city"
                            viewBox="0 0 360 120"
                            preserveAspectRatio="xMidYMid slice"
                            aria-hidden="true"
                          >
                            {i === 0 ? (
                              <>
                                <rect width="360" height="120" fill="#e0e9ce" />
                                <path
                                  d="M0 76Q70 35 123 82T270 80L360 28V120H0Z"
                                  fill="#a3cfe2"
                                />
                                <path
                                  stroke="#fffdf3"
                                  strokeWidth="8"
                                  fill="none"
                                  d="M-8 92L145 0 M102 130L275 -5M8 25L154 100 M192 23L243 84 M274 0L310 52"
                                />
                                <path
                                  d="M35 75L102 28L156 64L206 26L263 66"
                                  fill="none"
                                  stroke="#505590"
                                  strokeWidth="4"
                                  strokeLinejoin="round"
                                />
                                {[
                                  [35, 75],
                                  [102, 28],
                                  [156, 64],
                                  [206, 26],
                                  [263, 66],
                                ].map(([x, y]) => (
                                  <circle
                                    key={x}
                                    cx={x}
                                    cy={y}
                                    r="7"
                                    fill="#fff"
                                    stroke="#505590"
                                    strokeWidth="4"
                                  />
                                ))}
                              </>
                            ) : (
                              <>
                                <rect width="360" height="120" fill="#ded7fc" />
                                {[0, 1, 2].map((i) => (
                                  <g
                                    key={i}
                                    transform={
                                      "translate(" +
                                      (100 + i * 80) +
                                      " 60) rotate(" +
                                      i * 45 +
                                      ")"
                                    }
                                  >
                                    <circle r="30" fill="#6958b9" />
                                    <path
                                      d="M0 -21L15 14L0 8L-15 14Z"
                                      fill="#faf6ed"
                                    />
                                  </g>
                                ))}
                              </>
                            )}
                          </svg>
                        )}
                        <small>
                          {trUI("RT-")}
                          {32 + i}
                        </small>
                        <strong>{trUI.sample(tasks[i][0])}</strong>
                        {states[i].blockedBy.length > 0 && (
                          <span className="gh-rota-wait">
                            {trUI("Aguarda")}{" "}
                            {trUI.sample(names(states[i].blockedBy))}
                          </span>
                        )}
                        <em data-tag={tasks[i][1]}>
                          {trUI.sample(tasks[i][1])}
                        </em>
                        <b>{trUI.sample(tasks[i][2])}</b>
                      </button>
                      {idx === i && (
                        <div>
                          {labels.map(
                            (label, k) =>
                              k !== j && (
                                <button
                                  key={k}
                                  disabled={!!reason(i, k)}
                                  title={trUI.label(reason(i, k) || undefined)}
                                  onClick={() => move(i, k)}
                                >
                                  <ArrowRight />
                                  {trUI.sample(label)}
                                </button>
                              ),
                          )}
                          <button onClick={() => changeView(2)}>
                            <GitBranch />
                            {trUI("Ver dependências")}
                          </button>
                          {j === 2 && reason(i, 0) && (
                            <small>{trUI.sample(reason(i, 0))}</small>
                          )}
                        </div>
                      )}
                    </div>
                  ))}
                  {!ids.length && <small>{trUI("Sem tarefas")}</small>}
                </div>
              );
            })}
          </div>
        )}
      </div>
    </section>
  );
}
const schemes = [
  ["#ff542f", "#351852", "#ffeea5"],
  ["#d2e86e", "#112d32", "#fff9de"],
  ["#5721b2", "#fdb9b4", "#fdf2eb"],
];
function Studio({ onContext }: Props) {
  const trUI = useKitCopy();
  const [palette, setPalette] = useState(0),
    [count, setCount] = useState(13),
    [angle, setAngle] = useState(28),
    [title, setTitle] = useState("Órbita"),
    [bg, ink, hi] = schemes[palette];
  const [edit, record] = useState<{
    before: number[];
    after: number[];
    id: string;
    conflict?: boolean;
  }>();
  function apply(values: number[]) {
    setPalette(values[0]);
    setCount(values[1]);
    setAngle(values[2]);
    onContext(
      "Cartaz " +
        title +
        " · " +
        values[1] +
        " órbitas, giro de " +
        values[2] +
        "° · " +
        schemes[values[0]].join(", "),
    );
  }
  useDemoAction([palette, count, angle, title], (alt) => {
    const next = [(palette + (alt ? 2 : 1)) % 3, alt ? 18 : 9, alt ? 66 : 12];
    return {
      source: [
        "Título do cartaz: " + title,
        "Órbitas: " + count,
        "Rotação: " + angle + "°",
        "Paleta: " + schemes[palette].join(", "),
      ].join("\n"),
      preview:
        next[1] +
        " órbitas, giro de " +
        next[2] +
        "° e paleta " +
        schemes[next[0]].join(" / ") +
        ". Manter o título “" +
        title +
        "”.",
      commit() {
        record(undefined);
        apply(next);
      },
      undo() {
        apply([palette, count, angle]);
        record(edit);
      },
    };
  });
  function alter() {
    const after = [(palette + 1) % 3, count === 9 ? 18 : 9, (angle + 31) % 91];
    record({ id: crypto.randomUUID(), before: [palette, count, angle], after });
    apply(after);
  }
  function manual() {
    record((old) => old && { ...old, conflict: true });
  }

  return (
    <section className="gh-studio">
      <Bar>
        <Diamond />
        <strong>{trUI("Forma")}</strong>
        <span>{trUI("Cartaz 01 / A3")}</span>
        <button
          onClick={() => {
            record(undefined);
            setPalette(0);
            setCount(13);
            setAngle(28);
            setTitle("Órbita");
            onContext("Cartaz original");
          }}
        >
          <Undo2 /> {trUI("Repor")}
        </button>
      </Bar>
      <div className="gh-work">
        <div className="gh-print">
          <svg
            role="img"
            aria-label={trUI.label("Cartaz " + title)}
            viewBox="0 0 360 492"
            style={{ background: bg, color: ink }}
          >
            <text x="20" y="32" fill={ink} fontSize="12" fontWeight="800">
              {trUI("FESTIVAL DE SOM")}
            </text>
            <text x="340" y="32" textAnchor="end" fill={ink} fontSize="12">
              {trUI("15 — 18 JUL")}
            </text>
            <g transform={"rotate(" + angle + " 180 210)"}>
              {Array.from({ length: count }, (_, i) => (
                <ellipse
                  key={i}
                  cx="180"
                  cy="210"
                  rx="153"
                  ry="50"
                  transform={"rotate(" + (i * 180) / count + " 180 210)"}
                  stroke={ink}
                  strokeWidth="5"
                  fill="none"
                />
              ))}
            </g>
            <circle cx="180" cy="210" r="38" fill={hi} />
            <text
              x="15"
              y="447"
              fontWeight="800"
              fontSize={Math.min(110, 620 / Math.max(1, title.length))}
              letterSpacing="-4"
              fill={palette === 1 ? ink : hi}
            >
              {trUI.sample(title)}
            </text>
            <path stroke={ink} d="M20 459H340" />
            <text x="20" y="479" fill={ink} fontSize="11">
              {trUI("PAVILHÃO DO CAIS / PALCO NORTE")}
            </text>
          </svg>
        </div>
        <div className="gh-inspect">
          <div className="gh-agent-action">
            <button className="gh-suggest" onClick={alter}>
              <Aperture />
              {trUI("Variar cartaz")}
            </button>
            {edit && (
              <UndoAction
                presentation="inline"
                label={trUI("Paleta e geometria")}
                actionId={edit.id}
                conflict={edit.conflict}
                undone={
                  palette === edit.before[0] &&
                  count === edit.before[1] &&
                  angle === edit.before[2]
                }
                onUndo={() => apply(edit.before)}
                onRedo={() => apply(edit.after)}
              />
            )}
          </div>
          <h4>
            <Type /> {trUI("Tipografia")}
          </h4>
          <input
            aria-label={trUI("Título do cartaz")}
            value={title}
            maxLength={12}
            onChange={(e) => {
              setTitle(e.target.value);
              onContext("Título · " + e.target.value);
            }}
          />
          <h4>
            <Palette /> {trUI("Paleta")}
          </h4>
          <div className="gh-tools">
            {schemes.map((v, i) => (
              <button
                key={i}
                style={{
                  background:
                    "linear-gradient(130deg," + v[0] + " 50%," + v[1] + " 50%)",
                }}
                aria-label={trUI.label(["Solar", "Lima", "Violeta"][i])}
                aria-pressed={palette === i}
                onClick={() => {
                  if (palette !== i) manual();
                  setPalette(i);
                  onContext("Cartaz " + title + " · paleta " + v.join(", "));
                }}
              />
            ))}
          </div>
          <h4>
            <Aperture /> {trUI("Geometria")}
          </h4>
          {["Órbitas", "Rotação"].map((label, i) => (
            <label key={i}>
              {trUI.sample(label)}
              <b>{trUI.label(i ? angle + "°" : count)}</b>
              <input
                type="range"
                min={i ? 0 : 3}
                max={i ? 90 : 24}
                value={i ? angle : count}
                onChange={(e) => {
                  manual();
                  (i ? setAngle : setCount)(+e.target.value);
                  onContext(title + " · " + label + " " + e.target.value);
                }}
              />
            </label>
          ))}
        </div>
      </div>
    </section>
  );
}
const agenda = [
  ["09:00", "Café na praça", "Quiosque do Sol"],
  ["10:30", "Passeio pelo cais", "Píer Norte"],
  ["14:00", "Oficina de gravura", "Ateliê Lume"],
  ["17:30", "Encontro no mirante", "Farol da Ilha"],
  ["19:00", "Cinema ao ar livre", "Jardim do Porto"],
];
function Mobile({ onContext }: Props) {
  const trUI = useKitCopy();
  const [day, setDay] = useState(2),
    [done, setDone] = useState<string[]>([]),
    [idx, setIndex] = useState(-1);
  const [reminders, remind] = useState<Record<string, string>>({});
  useDemoAction([reminders, day], (alt) => {
    const i = idx >= 0 ? idx : day === 0 ? 1 : 2;
    const key = day + "-" + i,
      [hour, title, place] = agenda[i];
    const minutes =
      Number(hour.slice(0, 2)) * 60 + Number(hour.slice(-2)) - (alt ? 30 : 15);
    const when =
      String(Math.floor(minutes / 60)).padStart(2, "0") +
      ":" +
      String(minutes % 60).padStart(2, "0");
    return {
      source:
        10 +
        day +
        " de junho\n" +
        agenda
          .map(([time, event, location], k) =>
            k === (day + 2) % 5
              ? ""
              : time +
                " · " +
                event +
                " · " +
                location +
                (reminders[day + "-" + k]
                  ? " · sair às " + reminders[day + "-" + k]
                  : ""),
          )
          .filter(Boolean)
          .join("\n") +
        "\nFoco: " +
        title +
        " às " +
        hour,
      preview:
        when +
        " · Sair para " +
        place +
        ". Margem de " +
        (alt ? 30 : 15) +
        " minutos antes de " +
        title +
        ". Sem notificação externa.",
      commit() {
        remind({ ...reminders, [key]: when });
        setIndex(i);
        onContext(title + " · sair às " + when);
      },
      undo() {
        remind(reminders);
        setIndex(idx);
        onContext(title);
      },
    };
  });
  return (
    <section className="gh-mobile">
      <div className="gh-phone">
        <Bar>
          <Sun /> {trUI("Ilha Clara")} <span>24°</span>
        </Bar>
        <h2>{trUI("Meu roteiro")}</h2>
        <div className="gh-week">
          {["Seg", "Ter", "Qua", "Qui", "Sex", "Sáb", "Dom"].map((a, i) => (
            <button
              key={a}
              aria-pressed={day === i}
              onClick={() => {
                setDay(i);
                setIndex(-1);
                onContext("Roteiro de " + (10 + i) + " de junho");
              }}
            >
              {trUI(a)}
              <strong>{10 + i}</strong>
            </button>
          ))}
        </div>
        <h4>
          <CalendarDays /> {day + 10} {trUI("de junho")}{" "}
          <small>
            {done.filter((k) => k.startsWith(day + "-")).length} {trUI("de 4")}
          </small>
        </h4>
        {agenda.map(([hour, title, place], i) => {
          const key = day + "-" + i;
          if (i === (day + 2) % 5) return null;
          return (
            <div key={key} className="gh-event" data-selected={idx === i}>
              <button
                aria-pressed={idx === i}
                onClick={() => {
                  setIndex(idx === i ? -1 : i);
                  onContext(
                    idx === i
                      ? "Roteiro de " + (day + 10) + " de junho"
                      : hour + " · " + title + " · " + place,
                  );
                }}
              >
                <small>{trUI.sample(hour)}</small>
                {reminders[key] && (
                  <span>
                    {trUI("Sair às")} {trUI.sample(reminders[key])}
                  </span>
                )}
                <strong>{trUI.sample(title)}</strong>
                {idx === i && (
                  <span>
                    <MapPin /> {trUI.sample(place)}
                  </span>
                )}
              </button>
              <button
                aria-label={trUI.label("Concluir " + title)}
                aria-pressed={done.includes(key)}
                onClick={() => {
                  setDone(
                    done.includes(key)
                      ? done.filter((a) => a !== key)
                      : [...done, key],
                  );
                  onContext(
                    title +
                      (done.includes(key) ? " · pendente" : " · concluído"),
                  );
                }}
              >
                {done.includes(key) ? <Check /> : <CircleDashed />}
              </button>
            </div>
          );
        })}
      </div>
    </section>
  );
}
