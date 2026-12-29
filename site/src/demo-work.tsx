import { useKitCopy } from "@companion-kit/react";
import { useEffect, useState } from "react";
import {
  MissionBoard,
  type WorkStatus,
  type WorkTask,
} from "@companion-kit/react";
import matrix from "./study-fixtures.json";
import components from "../../coverage/components.json";
import "./demo-work.css";

const gaps = ["context-attachments", "prompt-queue", "markdown-viewer"].map(
  (slug) => matrix.find((x) => x.slug === slug)!,
);
const checks = [
  "agent-timeline",
  "execution-timeline",
  "approval-card",
  "artifact-viewer",
].map((slug) => matrix.find((x) => x.slug === slug)!);
const initialTasks: WorkTask[] = checks.map((x) => ({
  id: x.slug,
  runId: "revisao-g7",
  title: x.name,
  detail: x.check,
  status: "queued",
}));
function useSession<T>(key: string, fallback: T): [T, (value: T) => void] {
  const [value, setValue] = useState<T>(() => {
    try {
      const saved = sessionStorage.getItem("ck-g8-" + key);
      return saved ? (JSON.parse(saved) as T) : fallback;
    } catch {
      return fallback;
    }
  });
  useEffect(() => {
    try {
      sessionStorage.setItem("ck-g8-" + key, JSON.stringify(value));
    } catch {
      /* storage optional */
    }
  }, [key, value]);
  return [value, setValue];
}
function Strategy() {
  const trUI = useKitCopy();
  const [selected, setSelected] = useSession(
    "strategy-selection",
    gaps[0].slug,
  );
  const [priorities, setPriorities] = useSession<Record<string, string>>(
    "strategy-priorities",
    {},
  );
  const item = gaps.find((x) => x.slug === selected) ?? gaps[0];
  const priority = priorities[item.slug] ?? "Ainda não priorizada";
  return (
    <div className="work-demo">
      <header className="work-intro">
        <p>
          {trUI(
            "Três limites de integração encontrados na revisão. Compare a evidência e monte uma hipótese de prioridade para a próxima conversa.",
          )}
        </p>
      </header>
      <div className="work-strategy">
        <div
          className="work-list"
          role="group"
          aria-label={trUI("Oportunidades")}
        >
          {gaps.map((x, i) => (
            <button
              key={x.slug}
              className={item.slug === x.slug ? "is-selected" : ""}
              aria-pressed={item.slug === x.slug}
              onClick={() => setSelected(x.slug)}
            >
              <span className="work-number">0{i + 1}</span>
              <span>
                <strong>{trUI.sample(x.name)}</strong>
                <small>{trUI.sample(x.job)}</small>
                {priorities[x.slug] &&
                  priorities[x.slug] !== "Ainda não priorizada" && (
                    <b className="work-choice">
                      {trUI.sample(priorities[x.slug])}
                    </b>
                  )}
              </span>
              <span aria-hidden>↗</span>
            </button>
          ))}
        </div>
        <article className="work-detail">
          <span className="work-kicker">
            {trUI("OPORTUNIDADE SELECIONADA")}
          </span>
          <h2>{trUI.sample(item.name)}</h2>
          <p className="work-lead">{trUI.sample(item.finding)}</p>
          <a className="work-link" href={"#" + item.slug}>
            {trUI("Abrir componente ↗")}
          </a>
          <div className="work-rule">
            <b>{trUI("Próxima verificação")}</b>
            <p>{trUI.sample(item.check)}</p>
          </div>
          <fieldset className="work-priority">
            <legend>{trUI("Prioridade para discutir")}</legend>
            {["Agora", "Depois", "Investigar primeiro"].map((level) => (
              <button
                key={level}
                type="button"
                aria-pressed={priority === level}
                onClick={() =>
                  setPriorities({
                    ...priorities,
                    [item.slug]:
                      priority === level ? "Ainda não priorizada" : level,
                  })
                }
              >
                {trUI.sample(level)}
              </button>
            ))}
          </fieldset>
          <p className="work-feedback" role="status">
            {trUI.label(
              priority === "Ainda não priorizada"
                ? "Escolha uma prioridade para registrar sua hipótese."
                : `${item.name}: ${priority.toLowerCase()}. Escolha guardada nesta sessão.`,
            )}
          </p>
        </article>
      </div>
      <p className="work-source">
        {trUI(
          "Exercício de priorização com exemplos de uma revisão anterior. As escolhas ficam nesta sessão.",
        )}
      </p>
    </div>
  );
}
function Projects() {
  const trUI = useKitCopy();
  const [tasks, setTasks] = useSession<WorkTask[]>(
    "projects-tasks",
    initialTasks,
  );
  const done = tasks.filter((x) => x.status === "completed").length;
  function move(task: WorkTask, status: WorkStatus) {
    setTasks(tasks.map((x) => (x.id === task.id ? { ...x, status } : x)));
  }
  return (
    <div className="work-demo">
      <header className="work-intro">
        <p>
          {trUI(
            "Transforme verificações da revisão em um plano de trabalho. Mova uma tarefa para ensaiar como o quadro ajuda a acompanhar a entrega.",
          )}
        </p>
      </header>
      <div className="work-progress">
        <div>
          <span className="work-kicker">{trUI("PROGRESSO DO ENSAIO")}</span>
          <strong>
            {done}{" "}
            <small>
              {trUI("de")} {tasks.length} {trUI("verificações concluídas")}
            </small>
          </strong>
        </div>
        <progress
          value={done}
          max={tasks.length}
          aria-label={trUI("Verificações concluídas no ensaio")}
        />
        <button onClick={() => setTasks(initialTasks)}>
          {trUI("Recomeçar ensaio")}
        </button>
      </div>
      <div className="work-board">
        <MissionBoard tasks={tasks} onMove={move} />
      </div>
      <div className="work-checks">
        <span className="work-kicker">{trUI("CRITÉRIOS DE VERIFICAÇÃO")}</span>
        {checks.map((x) => (
          <p key={x.slug}>
            <b>{trUI.sample(x.name)}</b>
            <br />
            {trUI.sample(x.check)}
          </p>
        ))}
      </div>
      <p className="work-source">
        {trUI(
          "Este exemplo usa o Mission Board. As alterações ficam nesta sessão.",
        )}
      </p>
    </div>
  );
}
function Canvas() {
  const trUI = useKitCopy();
  const seed = components.find((x) => x.slug === "agent-timeline")!;
  const [selected, setSelected] = useSession("canvas-selection", seed.slug);
  const item = components.find((x) => x.slug === selected) ?? seed;
  const story = components.filter(
    (x) => x.story === item.story && x.slug !== item.slug,
  );
  const family = components.filter(
    (x) => x.family === item.family && x.story !== item.story,
  );
  return (
    <div className="work-demo">
      <header className="work-intro">
        <p>
          {trUI(
            "Explore o catálogo a partir de uma peça. Os vínculos usam os campos de história e família registrados na cobertura.",
          )}
        </p>
      </header>
      <div
        className="work-canvas"
        role="group"
        aria-label={trUI("Mapa de relações por história e família")}
      >
        <div className="work-map-connector" aria-hidden="true" />
        <section className="work-map-group work-story">
          <span className="work-kicker">
            {trUI("MESMA HISTÓRIA ·")} {trUI.sample(item.story)}
          </span>
          <p>{trUI("Participam da mesma jornada documentada.")}</p>
          <div className="work-nodes">
            {story.length ? (
              story.map((x) => (
                <button key={x.slug} onClick={() => setSelected(x.slug)}>
                  {trUI.sample(x.name)}
                  <span>↗</span>
                </button>
              ))
            ) : (
              <small>{trUI("Nenhuma outra peça nesta história.")}</small>
            )}
          </div>
        </section>
        <div className="work-node work-focus">
          <span className="work-kicker">{trUI("PEÇA EM FOCO")}</span>
          <h2>{trUI.sample(item.name)}</h2>
          <p>{trUI.sample(item.test)}</p>
          <span className="work-tag">{trUI.sample(item.family)}</span>{" "}
          <a className="work-link" href={"#" + item.slug}>
            {trUI("Abrir componente ↗")}
          </a>
        </div>
        <section className="work-map-group work-family">
          <span className="work-kicker">{trUI("MESMA FAMÍLIA")}</span>
          <p>
            {trUI("Outras histórias na família")} {trUI.sample(item.family)}.
          </p>
          <div className="work-nodes">
            {family.length ? (
              family.map((x) => (
                <button key={x.slug} onClick={() => setSelected(x.slug)}>
                  {trUI.sample(x.name)}
                  <span>↗</span>
                </button>
              ))
            ) : (
              <small>{trUI("Nenhuma outra peça encontrada.")}</small>
            )}
          </div>
        </section>
      </div>
      <div className="work-rule">
        <b>{trUI("Origem da peça")}</b>
        <p>{trUI.sample(item.source)}</p>
        <small>
          {trUI("Agrupamento registrado:")} {trUI.sample(item.story)}.
          Compartilhar uma história ou família não implica dependência técnica.
        </small>
      </div>
      <button className="work-reset" onClick={() => setSelected(seed.slug)}>
        {trUI("Voltar à peça inicial")}
      </button>
      <p className="work-source">
        {trUI("Fonte:")} <code>coverage/components.json</code>{" "}
        {trUI("· Ligações derivadas dos campos")} <code>story</code> {trUI("e")}{" "}
        <code>family</code>
        {trUI(", não de dependências de código.")}
      </p>
    </div>
  );
}
export function WorkDemo({ kind }: { kind: string }) {
  if (kind === "strategy") return <Strategy />;
  if (kind === "projects") return <Projects />;
  if (kind === "canvas") return <Canvas />;
  return null;
}
