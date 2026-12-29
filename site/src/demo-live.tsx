import { useKitCopy } from "@companion-kit/react";
import { guides, questionsFor } from "./question-ideas";
import { SharedIndicator, useSharedPage, inPanel } from "./context-sharing";
import {
  Engine,
  StopGeneration,
  gemma,
  generateFor,
  type PageContext,
} from "./local-ai";
import { useEffect, useRef, useState } from "react";
import {
  Companion,
  CompanionProvider,
  useCompanion,
  type CharacterId,
} from "@companion-kit/react";
import { createMockRuntime, type Surface } from "@companion-kit/core";
import {
  PanelRight,
  ScanLine,
  Undo2,
  RotateCcw,
  Layers,
  ArrowUpRight,
} from "lucide-react";
import { Host } from "./hosts";
import { DemoEditor } from "./demo-action";
import "./experiences.css";
import "./demo-live.css";

export const scripts = {
  document: [
    "O tempo das águas",
    "Caderno de campo",
    "Abra o texto com uma cena da vila.",
    "Comece com uma pergunta sobre a maré.",
    "Ler o caderno",
    "Comparar aberturas",
    "Editar o primeiro parágrafo",
    "Trocar a abertura?",
  ],
  strategy: [
    "Do plano ao teste",
    "GT de Metas",
    "Avance a ficha para a próxima etapa e indique o que observar.",
    "Volte uma etapa para rever a hipótese.",
    "Ler a ficha",
    "Identificar o indicador",
    "Mover a ficha",
    "Alterar a etapa?",
  ],
  studio: [
    "Uma nova edição de Órbita",
    "Oficina de cartazes",
    "Simplifique o cartaz e preserve o título.",
    "Faça uma versão mais densa, com 18 órbitas.",
    "Inspecionar o cartaz",
    "Compor uma variação",
    "Atualizar o cartaz",
    "Aplicar a composição?",
  ],
  knowledge: [
    "Uma pergunta para o encontro",
    "Astrolábio",
    "Leia o relato e escolha uma pergunta de investigação.",
    "Proponha uma pergunta para construir um acordo.",
    "Ler o relato",
    "Comparar perguntas",
    "Destacar a pergunta",
    "Levar esta pergunta ao encontro?",
  ],
  ide: [
    "O caso que faltou",
    "Revisão de código",
    "Adicione um teste para uma série com níveis negativos.",
    "Cubra também o caso de uma série vazia.",
    "Ler flow.ts",
    "Conferir os casos de teste",
    "Editar flow.test.ts",
    "Inserir o teste no arquivo?",
  ],
  projects: [
    "A próxima entrega",
    "Quadro de rotas",
    "Inicie uma tarefa que já não tenha bloqueios.",
    "Procure outra tarefa pronta no fim da fila.",
    "Ler o quadro",
    "Verificar dependências",
    "Atualizar a tarefa",
    "Atualizar o quadro?",
  ],
  canvas: [
    "Onde a fila cresce",
    "Mapa de pedidos",
    "Centralize a fila e separe o ciclo de retrabalho.",
    "Alinhe o fluxo principal no topo do mapa.",
    "Ler os nós",
    "Planejar posições",
    "Reposicionar os nós",
    "Reorganizar o mapa?",
  ],
  mobile: [
    "Antes de sair",
    "Ilha Clara",
    "Reserve 15 minutos para chegar ao compromisso.",
    "Aumente a margem para 30 minutos.",
    "Consultar o roteiro",
    "Calcular a saída",
    "Anotar o horário",
    "Anotar a saída no roteiro?",
  ],
};
type Key = keyof typeof scripts;
const insights: Record<Key, string> = {
  document:
    "A divisão do trabalho aparece só no terceiro parágrafo. Vou trazê-la para a abertura e preservar o restante.",
  strategy:
    "A ficha já tem uma hipótese e um indicador. Vou manter os dois e mudar apenas a fase.",
  studio:
    "O título e as órbitas disputam espaço. Preparei uma variação de densidade, rotação e cor.",
  knowledge:
    "Comparei duas formas de conduzir a conversa. A pergunta abaixo parte do relato de campo.",
  ide: "O teste atual só cobre o nível zero. Preparei outro caso para flow.test.ts, sem executar a suíte.",
  projects:
    "Conferi as dependências do quadro antes de escolher o próximo cartão.",
  canvas:
    "A fila conecta a demanda ao tempo de espera. Vou mover os nós sem alterar as ligações.",
  mobile:
    "Calculei a saída a partir do início do compromisso. A anotação fica só neste roteiro.",
};
const rationale: Record<Key, string> = {
  document:
    "Qual é a vantagem de começar um relato de campo com uma cena ou uma pergunta concreta?",
  strategy:
    "Por que convém acompanhar um indicador ao mudar a fase de um experimento?",
  studio:
    "Por que variar a densidade das formas de um cartaz ajuda a testar a legibilidade do título?",
  knowledge:
    "Por que uma pergunta baseada em um relato de campo pode ajudar a conduzir uma reunião?",
  ide: "Qual é a vantagem de testar casos extremos em uma função TypeScript que normaliza números?",
  projects:
    "Por que verificar as dependências de uma tarefa antes de iniciá-la?",
  canvas:
    "Como agrupar visualmente as etapas de um fluxo ajuda a detectar gargalos?",
  mobile: "Por que reservar uma margem de tempo antes de um compromisso?",
};
const patterns: Record<Key, RegExp> = {
  document: /abertura|parágrafo|maré|texto|cena|pergunta|introdução|come[çc]/i,
  strategy: /hipótese|ficha|etapa|experimento|fase/i,
  studio: /cartaz|órbita|paleta|cor|composição/i,
  knowledge: /pergunta|relato|encontro|acordo|tensão/i,
  ide: /série|teste|negativ|vazi|flow/i,
  projects: /tarefa|quadro|bloqueio|entrega/i,
  canvas: /fila|fluxo|mapa|nós|retrabalho/i,
  mobile: /minuto|sair|saída|margem|compromisso/i,
};
type Props = { kind: Key; character: CharacterId };
export default function Live(props: Props) {
  const [take, restart] = useState(0);
  return <Run key={take} {...props} reset={() => restart((v) => v + 1)} />;
}
function Run({ kind, character, reset }: Props & { reset: () => void }) {
  const [editor] = useState<PageContext>(() => ({
    kind,
    guided: true,
    current: null,
  }));
  const [undo, remember] = useState<null | (() => void)>(null);
  const [notice, notify] = useState("");
  const [mode, move] = useState<Surface | "app">(
    kind === "studio" || kind === "canvas" ? "hud" : "sidebar",
  );
  const script = scripts[kind];
  const [runtime] = useState(() => {
    const proposal = (text: string) => script.slice(2, 4).includes(text.trim());
    const runtime = createMockRuntime(
      { workspaceId: kind },
      {
        delay: gemma ? 250 : 1050,
        generate: gemma
          ? generateFor(script[1] + " · " + script[0], editor, (text) =>
              proposal(text) ? rationale[kind] : undefined,
            )
          : undefined,
        shouldPropose: proposal,
        scenario(text) {
          const alt =
            text !== script[2] &&
            (text === script[3] ||
              /pergunta|outra|mais densa|18 órbitas|30 min|vazi|acordo|volte|no topo/i.test(
                text,
              ));
          const target = editor.current!;
          const action = target.prepare(alt);
          const version = target.version;
          const stale =
            "A página mudou durante a revisão. Mantive a edição mais recente. Peça outra proposta para usar o conteúdo atual.";
          return {
            steps: [script[4], script[5], script[6]],
            source: action.source,
            progress: insights[kind],
            question: script[7],
            description: action.preview,
            file: script[0] + ".md",
            answer: "",
            apply() {
              if (editor.current?.version !== version) {
                notify("O conteúdo mudou. Nada aplicado.");
                return { answer: stale, changed: false };
              }
              action.commit();
              notify("Alteração aplicada");
              if (matchMedia("(max-width:969px)").matches || kind === "mobile")
                move("app");
              else move("sidebar");
              requestAnimationFrame(() => {
                const after = editor.current?.version;
                remember(() => () => {
                  if (editor.current?.version !== after) {
                    notify("Há uma edição mais recente. Ela foi preservada.");
                    remember(null);
                    return;
                  }
                  action.undo();
                  remember(null);
                  notify("Alteração desfeita");
                });
              });
              return {
                changed: true,
                answer:
                  kind === "ide"
                    ? action.preview.startsWith("Os dois casos")
                      ? "Abri flow.test.ts. Os dois testes já estavam no arquivo."
                      : "Adicionei o teste " +
                        (action.preview.includes("negative levels")
                          ? "de níveis negativos"
                          : "da série vazia") +
                        " em flow.test.ts. A suíte ainda não foi executada."
                    : "Atualizei " + script[1] + ". " + action.preview,
                content:
                  action.content ?? "# " + script[0] + "\n\n" + action.preview,
              };
            },
          };
        },
      },
    );
    const dispatch = runtime.adapter.dispatch;
    runtime.adapter.dispatch = async (cmd, signal) => {
      if (
        cmd.type === "sendMessage" &&
        editor.shared?.restricted &&
        (!gemma || proposal(cmd.text))
      ) {
        return {
          accepted: false,
          commandId: cmd.commandId,
          code: "unsupported",
          message:
            "Retome o contexto completo da página para pedir uma alteração.",
        };
      }
      if (
        !gemma &&
        cmd.type === "sendMessage" &&
        !cmd.text.trim().match(patterns[kind]) &&
        !script.slice(2, 4).includes(cmd.text)
      ) {
        return {
          accepted: false,
          commandId: cmd.commandId,
          code: "unsupported",
          message:
            "Este roteiro aceita pedidos sobre " +
            script[1] +
            ". Experimente “" +
            script[2] +
            "”",
        };
      }
      return dispatch(cmd, signal);
    };
    return runtime;
  });
  useEffect(() => () => runtime.adapter.dispose?.(), [runtime]);
  return (
    <DemoEditor.Provider value={editor}>
      <CompanionProvider
        simulateVoice={!gemma}
        {...runtime}
        character={character}
        scope={{ workspaceId: kind, sessionId: "principal" }}
        theme={
          kind === "ide"
            ? "midnight"
            : kind === "knowledge"
              ? "press"
              : "minimal"
        }
      >
        <Stage {...{ kind, reset, mode, move, notice, undo }} />
      </CompanionProvider>
    </DemoEditor.Provider>
  );
}
function Stage({
  kind,
  reset,
  mode,
  move,
  notice,
  undo,
}: {
  kind: Key;
  reset: () => void;
  mode: Surface | "app";
  move: (s: Surface | "app") => void;
  notice: string;
  undo: null | (() => void);
}) {
  const trUI = useKitCopy();
  const c = useCompanion(),
    script = scripts[kind],
    start = useRef(false);
  const sharing = useSharedPage(kind);
  const ideas = questionsFor(kind, sharing.props.items);
  const [expanded, expand] = useState(true);
  const [small, resize] = useState(
    () => matchMedia("(max-width:969px)").matches,
  );
  useEffect(() => {
    const mq = matchMedia("(max-width:969px)");
    const changed = () => resize(mq.matches);
    mq.addEventListener("change", changed);
    return () => mq.removeEventListener("change", changed);
  }, []);
  const latest = c.view.snapshot.runs.at(-1);
  const generating = c.view.snapshot.runs.some((r) => r.status === "running");
  const pending = c.view.snapshot.approvals.some((a) => a.status === "pending");
  const busy = c.view.snapshot.runs.some(
    (r) => r.status === "running" || r.status === "waiting",
  );
  const send = (text: string) => c.dispatch({ type: "sendMessage", text });
  useEffect(() => {
    if (c.supports("chat") && !start.current) {
      start.current = true;
      void send(script[2]);
    }
  }, [c.view.connection]);
  const running = c.view.snapshot.tasks.find(
    (t) => t.runId === latest?.id && t.status === "running",
  );
  const status =
    latest?.status === "failed"
      ? "Falha no Gemma · tente novamente"
      : pending && !generating
        ? "Aguardando decisão"
        : busy
          ? (running?.title ?? "Em andamento")
          : latest?.status === "cancelled"
            ? notice.startsWith("O conteúdo")
              ? notice
              : "Interrompido"
            : notice;
  return (
    <div className="play-session">
      <p className="play-goal">{trUI.sample(guides[kind][0])}</p>
      {gemma && ideas.length > 0 && (
        <div
          className="play-ask"
          role="group"
          aria-label={trUI("Perguntas sugeridas")}
        >
          <strong>{trUI("Pergunte ao assistente")}</strong>
          {ideas.map((question, i) => (
            <button
              key={i}
              disabled={generating || !c.supports("chat")}
              onClick={() => {
                if (mode === "app" || mode === "mascot") move("sidebar");
                expand(true);
                void send(trUI(question));
              }}
            >
              {trUI(question)} <ArrowUpRight size={15} aria-hidden="true" />
            </button>
          ))}
        </div>
      )}
      <div className="xp play-demo">
        <div className="play-tools">
          <Engine />
          {!inPanel(mode) && mode !== "fullscreen" && (
            <SharedIndicator sharing={sharing} />
          )}
          <StopGeneration />
          <span role="status">{trUI.sample(status)}</span>
          {undo && (
            <button onClick={undo} disabled={busy}>
              <Undo2 />
              {trUI("Desfazer")}
            </button>
          )}
          <div>
            {(
              [
                ["app", "Ver app", Layers],
                ["sidebar", "Assistente", PanelRight],
                ["hud", "HUD", ScanLine],
              ] as const
            ).map(([id, label, Icon]) => (
              <button
                key={id}
                aria-pressed={mode === id}
                title={trUI.label(label)}
                onClick={() => {
                  move(id);
                  expand(true);
                }}
              >
                <Icon />
                {trUI.sample(label)}
              </button>
            ))}
          </div>
          <button
            aria-label={trUI("Reiniciar demonstração")}
            title={trUI("Reiniciar demonstração")}
            onClick={reset}
          >
            <RotateCcw />
          </button>
        </div>
        <div className="xp-scene" data-presence={mode} data-host={kind}>
          <div className="xp-host" inert={mode === "sidebar" && small}>
            <Host kind={kind} onContext={sharing.select} />
          </div>
          {mode !== "app" && (
            <div className="xp-layer" data-docked={mode === "sidebar"}>
              <Companion
                demo={!gemma}
                pageFocus={sharing.focus}
                contextIndicator={<SharedIndicator sharing={sharing} compact />}
                surface={mode}
                sidebarBreakpoint={0}
                onSurfaceChange={(s) => {
                  move(s);
                  expand(true);
                }}
                hud={{ title: script[1], expanded, onExpandedChange: expand }}
              />
            </div>
          )}
        </div>
        <div className="play-next">
          <span>
            {trUI.label(gemma ? "Ações guiadas" : "Simulação local")} ·{" "}
            {trUI.label(
              sharing.restricted
                ? "Retome o contexto completo para pedir uma alteração"
                : script[1],
            )}
          </span>
          {!busy && !sharing.restricted && (
            <button
              onClick={() => {
                move("sidebar");
                void send(script[2]);
              }}
            >
              {trUI.sample(script[2])} <ArrowUpRight />
            </button>
          )}
          {!busy && !sharing.restricted && (
            <button
              onClick={() => {
                move("sidebar");
                void send(script[3]);
              }}
            >
              {trUI.sample(script[3])} <ArrowUpRight />
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
