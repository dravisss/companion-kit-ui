const n=`import { useKitCopy } from "@companion-kit/react";
import { useState, useRef, useEffect } from "react";
import {
  AgentComposer,
  AgentSwarm,
  ArtifactLibrary,
  DiffViewer,
  demoAgents,
  demoModels,
  demoSkills,
  demoTools,
  type Choice,
  type ComposerInput,
  type ComposerSelection,
  type ResultArtifact,
  type ResultPresentation,
  type WorkAgent,
} from "@companion-kit/react";
import {
  ArrowLeft,
  ArrowRight,
  Check,
  FileText,
  RotateCcw,
} from "lucide-react";
import "./editorial-blocks.css";

const passages = [
  {
    id: "opening",
    label: "Abertura",
    instruction: "Encurte a abertura sem perder a imagem do cais.",
    text: "Na ilha, cada casa guarda um relógio. No cais, todos consultam a mesma pedra.",
  },
  {
    id: "field",
    label: "Diário de bordo",
    instruction: "Junte as duas frases e preserve o horário da maré.",
    text: "Às cinco, a maré cobre a primeira marca. É a hora de soltar as amarras.",
  },
];
const sources: Choice[] = passages.map(({ id, label }) => ({
  id,
  label,
  icon: <FileText size={14} />,
}));
const initialSelection = {
  agentId: "reviewer",
  modelId: "balanced",
  skillId: "review",
};

function Plate({ index = 0 }: { index?: number }) {
  const [paper, ink, sun] = [
    ["#f1dec1", "#163f46", "#db5428"],
    ["#b9d6da", "#143759", "#f3efdc"],
    ["#eb7246", "#2d2834", "#ffe8b7"],
  ][index % 3];
  return (
    <svg
      className="ed-plate"
      aria-hidden="true"
      viewBox="0 0 100 122"
      fill={ink}
    >
      <path fill={paper} d="M0 0H100V122H0Z" />
      <circle
        fill={sun}
        cx={index === 1 ? 36 : 63}
        cy={index === 2 ? 54 : 44}
        r={index === 1 ? 24 : 28}
      />
      <path
        d={
          [
            "M0 16L14 29L26 60L37 67L48 83H0Z",
            "M100 25L76 51L64 72L43 85H100Z",
            "M0 69L18 57L42 72L65 80L100 65V89H0Z",
          ][index % 3]
        }
      />
      {Array.from({ length: 16 }, (_, i) => (
        <path
          key={i}
          d={\`M0 \${65 + i * 3.9}l\${15 + (i % 4) * 5} -2 26 3 30 -2 L100 \${66 + i * 3.9}v\${1 + i * 0.11}L0 \${67 + i * 3.9}Z\`}
        />
      ))}
      <path d="M12 12h19v2H12zm0 4h10v1H12zm73-4h4v4h-4z" />
    </svg>
  );
}
export function EditorialComposer({
  density,
}: {
  density: "compact" | "comfortable";
}) {
  const trUI = useKitCopy();
  const [i, select] = useState(0),
    [files, attach] = useState(sources.slice(0, 1)),
    [draft, write] = useState(passages[0].instruction);
  const [selection, set] = useState<ComposerSelection>(initialSelection),
    [sent, send] = useState<ComposerInput>();
  const wrap = useRef<HTMLDivElement>(null);
  const item = passages[i];
  function showPassage(next: number) {
    if (draft === item.instruction) write(passages[next].instruction);
    select(next);
  }
  function move() {
    const next = 1 - i;
    showPassage(next);
    if (files.length < sources.length) attach([sources[next]]);
  }
  return (
    <div className="ed-block ed-write" ref={wrap}>
      <div className="ed-head">
        <span>{trUI("Deriva / Nº 04")}</span>
        <span>{trUI("Simulação local")}</span>
      </div>
      <div className="ed-copy">
        <Plate index={i} />
        <div>
          <button
            className="ed-nav"
            onClick={move}
            type="button"
            title={trUI("Trocar trecho")}
            aria-label={trUI.label(
              trUI(item.label) + " " + (i + 1) + " / 2 · " + trUI("Trocar trecho"),
            )}
          >
            {trUI.sample(item.label)} <span>{i + 1} / 2</span>{" "}
            {i ? <ArrowLeft size={15} /> : <ArrowRight size={15} />}
          </button>
          <blockquote>{trUI.sample(item.text)}</blockquote>
        </div>
      </div>
      {sent && (
        <div className="ed-receipt" role="status">
          <strong>
            <Check size={15} /> {trUI("Pedido simulado")}
          </strong>
          <small>
            {[
              ...demoAgents,
              ...demoModels,
              ...demoSkills,
              ...demoTools,
              ...sources,
            ]
              .filter((x) =>
                [
                  sent.agentId,
                  sent.modelId,
                  sent.skillId,
                  ...(sent.toolIds ?? []),
                  ...(sent.contextRefs ?? []),
                ].includes(x.id),
              )
              .map((x) => x.label)
              .join(" · ")}
          </small>
          <p>{trUI.sample(sent.text)}</p>
          <button
            className="ed-nav"
            disabled={!!draft}
            onClick={() => {
              const { text, contextRefs, ...previous } = sent;
              set(previous);
              write(text);
              attach(sources.filter((s) => contextRefs?.includes(s.id)));
              send(undefined);
              if (contextRefs?.length)
                select(sources.findIndex((s) => s.id === contextRefs[0]));
              wrap.current?.querySelector("textarea")?.focus();
            }}
          >
            <RotateCcw size={14} /> {trUI("Recuperar pedido")}
          </button>
        </div>
      )}
      <AgentComposer
        density={density}
        voiceDemo
        agents={demoAgents}
        models={demoModels}
        skills={demoSkills}
        tools={demoTools}
        value={draft}
        onChange={write}
        selection={selection}
        onSelectionChange={set}
        attachments={files}
        attachmentOptions={sources}
        onAttachmentsChange={(list) => {
          attach(list);
          if (list.length === 1) {
            const next = sources.findIndex(
              (source) => source.id === list[0].id,
            );
            if (next >= 0) showPassage(next);
          }
        }}
        onSend={(input) => {
          send(input);
          return true;
        }}
      />
    </div>
  );
}
const assignments: WorkAgent[] = [
  { runId: "04", id: "coord", name: "Edição", status: "waiting" },
  {
    runId: "04",
    id: "research",
    name: "Fotografia",
    status: "completed",
    activity: "Selecionou a capa da edição.",
    parentAgentId: "coord",
    parentAgentName: "Edição",
  },
  {
    runId: "04",
    id: "analysis",
    name: "Revisão",
    status: "failed",
    activity: "Conferir o horário da maré",
    error: "A fonte original está indisponível.",
    parentAgentId: "coord",
    parentAgentName: "Edição",
  },
];
export function EditorialSwarm() {
  const trUI = useKitCopy();
  const [id, pick] = useState("analysis"),
    [done, finish] = useState(false);
  const agents = done
    ? assignments.map((a): WorkAgent =>
        a.id === "analysis"
          ? {
              ...a,
              status: "completed",
              activity: "Horário conferido no diário.",
              error: undefined,
            }
          : { ...a, status: "completed" },
      )
    : assignments;
  const photo = id === "research";
  const detail = useRef<HTMLDivElement>(null);
  return (
    <div className="ed-block ed-swarm">
      <div className="ed-head">
        <span>{trUI("Deriva / Nº 04")}</span>
        <span>{trUI("Simulação local")}</span>
      </div>
      <div className="ed-proof">
        <Plate index={2} />
        <div>
          <strong>{trUI("Fechamento da edição")}</strong>
          <span role="status">
            {trUI.label(
              done ? "2 de 2 entregas prontas" : "1 entrega pronta de 2",
            )}
          </span>
        </div>
      </div>
      <AgentSwarm
        agents={agents}
        onSelect={(next) => {
          pick(next);
          detail.current?.focus();
        }}
      />
      <div
        tabIndex={-1}
        ref={detail}
        className="ed-inspect"
        aria-label={trUI("Detalhe da entrega")}
        role="region"
      >
        <strong>
          {trUI.label(
            id === "coord"
              ? "Edição · Coordenação"
              : photo
                ? "Fotografia · Capa"
                : done
                  ? "Revisão · Hora confirmada"
                  : "Revisão · Fonte alternativa",
          )}
        </strong>
        <p>
          {trUI.label(
            id === "coord"
              ? done
                ? "A capa e o horário estão prontos para o fechamento."
                : "A capa está pronta. Falta confirmar o horário da maré."
              : photo
                ? "A gravura do cais abre a matéria sobre o ritmo da ilha."
                : passages[1].text,
          )}
        </p>
        {id === "coord" ? (
          <button className="ed-nav" onClick={() => pick("analysis")}>
            {trUI("Ver revisão")} <ArrowRight size={14} />
          </button>
        ) : photo ? (
          <a href="#bloco-artifact-library">
            {trUI("Consultar acervo")} <ArrowRight size={14} />
          </a>
        ) : (
          <button className="ed-nav" onClick={() => finish(!done)}>
            {done ? <RotateCcw size={15} /> : <Check size={15} />}
            {trUI.label(done ? "Reabrir revisão" : "Usar diário de bordo")}
          </button>
        )}
      </div>
    </div>
  );
}
const assets: ResultArtifact[] = [
  {
    id: "opening",
    name: "Abertura.md",
    author: "Edição",
    version: "3",
    summary: "O tempo da ilha",
    content: \`# O tempo da ilha

Na ilha, cada casa guarda um relógio. No cais, todos consultam a mesma pedra. Quando a água alcança a primeira marca, os barcos se preparam para partir.

## Um relógio coletivo

A maré não avisa apenas quem navega. Ela organiza o mercado, o trabalho no porto e a hora em que as crianças voltam pela estrada baixa. Cada pessoa lê o mesmo sinal a partir de uma necessidade diferente.

Dona Lia acompanha a pedra da janela. Seu pai lhe ensinou a reconhecer as marcas antes mesmo de aprender as horas. Hoje, ela compara a observação com a previsão no rádio e anota as diferenças em um caderno.

## O que muda com a estação

No inverno, a água chega mais perto das casas. A travessia precisa começar cedo, mas não existe uma regra única: vento, chuva e corrente alteram a decisão. Os moradores conversam no cais antes de sair.

A reportagem acompanha uma manhã de trabalho para entender como esse conhecimento circula e como a comunidade se adapta quando os sinais deixam de coincidir.

## Próximos passos

- Confirmar com Lia os nomes das marcas na pedra.
- Confrontar os horários observados com o diário de bordo.
- Pedir à fotografia uma imagem do cais na maré baixa.\`,
    sessionId: "Redação",
  },
  {
    id: "opening",
    name: "Abertura.md",
    author: "Edição",
    version: "2",
    summary: "Versão anterior da abertura",
    content:
      "# O tempo da ilha\\n\\nNa ilha, cada casa guarda um relógio. No cais, todos consultam a mesma pedra. A maré marca a saída dos barcos e o ritmo da manhã.",
    sessionId: "Redação",
  },
  {
    id: "field",
    name: "Diário de bordo.md",
    author: "Pesquisa",
    version: "1",
    summary: "Notas da travessia",
    content: passages[1].text,
    sessionId: "Redação",
  },
  {
    id: "tides",
    name: "Travessias.html",
    version: "1",
    author: "Pesquisa",
    summary: "Horários do cais",
    sessionId: "Redação",
    content:
      "<header><small>Deriva · Diário de campo</small><h1>O ritmo do cais</h1></header><main><h2>Três travessias</h2><p>A cada manhã, a pedra que marca a maré define uma hora diferente para a partida.</p><table><tr><th>Dia</th><th>Saída</th><th>Maré</th></tr><tr><td>Segunda</td><td>06h10</td><td>Baixa</td></tr><tr><td>Terça</td><td>06h55</td><td>Subindo</td></tr><tr><td>Quarta</td><td>07h40</td><td>Alta</td></tr></table><blockquote>“A gente olha a pedra antes de olhar o relógio.”</blockquote></main><footer>Deriva · Nº 04 · Anotações da equipe de campo</footer>",
  },
  {
    id: "cover",
    name: "Capa.md",
    author: "Fotografia",
    version: "2",
    summary: "Estudo de cor",
    content:
      "Vermelho de horizonte e sombra de basalto. A gravura entra sem margem, com o nome da revista no alto.",
    sessionId: "Estúdio",
  },
].map((file, i) => ({
  ...file,
  mediaType: file.name.endsWith(".html") ? "text/html" : "text/markdown",
  workspaceId: "Deriva",
  updatedAt: Date.UTC(2026, 5, 14 - i),
  canCopy: true,
  canDownload: true,
}));
export function EditorialLibrary(props: ResultPresentation) {
  const trUI = useKitCopy();
  const [files, setFiles] = useState(assets);
  const [discussion, setDiscussion] = useState<ResultArtifact>();
  const [current, selectFile] = useState<ResultArtifact>();
  const previous = files.find((f) => f.id === "opening" && f.version === "2");
  const latest = files.find((f) => f.id === "opening" && f.version === "3");
  const compare = current?.id === "opening" && previous && latest;
  const earlier = previous?.content?.split("\\n") ?? [];
  const later = latest?.content?.split("\\n") ?? [];
  let common = 0;
  while (common < earlier.length && earlier[common] === later[common]) common++;
  const [drafts, saveDrafts] = useState<Record<string, string>>({});
  const [notes, saveNotes] = useState<Record<string, string[]>>({});
  const compose = useRef<HTMLTextAreaElement>(null);
  const key = discussion
    ? JSON.stringify([discussion.sessionId, discussion.id, discussion.version])
    : "";
  useEffect(() => {
    if (discussion) compose.current?.focus();
  }, [discussion]);
  return (
    <div className="ed-block ed-library">
      <ArtifactLibrary
        {...props}
        artifacts={files}
        workspaceId="Deriva"
        sessionId="Redação"
        allowWorkspace
        groupVersions
        title={trUI("Deriva · Nº 04")}
        renderItem={(file) => (
          <span className="ed-file">
            <Plate
              index={["opening", "field", "tides", "cover"].indexOf(file.id)}
            />
            <span>
              <b>{trUI.sample(file.name)}</b>
              {props.variant !== "compact" && (
                <span>{trUI.sample(file.summary)}</span>
              )}
              <small>
                {trUI.sample(file.author)} {trUI("· v")}
                {trUI.sample(file.version)}
                {trUI.sample(file.id === "opening" && " · 2 versões")}
              </small>
            </span>
          </span>
        )}
        onContentChange={(file, content) =>
          setFiles((current) =>
            current.map((item) =>
              item.id === file.id &&
              item.sessionId === file.sessionId &&
              item.version === file.version
                ? { ...item, content }
                : item,
            ),
          )
        }
        onSelect={(file) => {
          selectFile(file);
          setDiscussion(undefined);
        }}
        onClearSelection={() => {
          selectFile(undefined);
          setDiscussion(undefined);
        }}
        onDiscuss={setDiscussion}
      />
      {compare && !props.loading && !props.loadError && (
        <details className="ed-compare">
          <summary>{trUI("Comparar a abertura · v2 → v3")}</summary>
          <DiffViewer
            variant="plain"
            from="v2"
            to="v3"
            lines={[
              ...earlier
                .slice(0, common)
                .map((text) => ({ kind: "same" as const, text })),
              ...earlier
                .slice(common)
                .map((text) => ({ kind: "remove" as const, text })),
              ...later
                .slice(common)
                .map((text) => ({ kind: "add" as const, text })),
            ]}
          />
        </details>
      )}
      {discussion && !props.loading && !props.loadError && (
        <form
          className="ed-discuss"
          onSubmit={(event) => {
            event.preventDefault();
            const text = drafts[key]?.trim();
            if (!text) return;
            saveNotes((old) => ({
              ...old,
              [key]: [...(old[key] ?? []), text],
            }));
            saveDrafts((old) => ({ ...old, [key]: "" }));
            compose.current?.focus();
          }}
        >
          <div className="ed-head">
            <strong role="status">
              {trUI.sample(discussion.name)}
              {trUI(", versão")} {trUI.sample(discussion.version)}
            </strong>
            <button
              className="ed-nav"
              type="button"
              onClick={() => {
                setDiscussion(undefined);
                compose.current
                  ?.closest(".ed-library")
                  ?.querySelector<HTMLButtonElement>(
                    '[data-ui="discuss"]',
                  )
                  ?.focus();
              }}
            >
              {trUI("Voltar à leitura")}
            </button>
          </div>
          <small>{trUI("Conversa local · Sem envio ao modelo")}</small>
          <div aria-live="polite">
            {notes[key]?.map((message, i) => (
              <p key={i}>{trUI.sample(message)}</p>
            ))}
          </div>
          <textarea
            ref={compose}
            aria-label={trUI("Mensagem sobre o arquivo")}
            placeholder={trUI("O que você quer revisar?")}
            value={drafts[key] ?? ""}
            onChange={(e) =>
              saveDrafts({ ...drafts, [key]: e.currentTarget.value })
            }
          />
          <button
            type="submit"
            className="ed-nav"
            disabled={!drafts[key]?.trim()}
          >
            {trUI("Enviar na simulação")} <ArrowRight size={15} />
          </button>
        </form>
      )}
    </div>
  );
}
`;export{n as default};
