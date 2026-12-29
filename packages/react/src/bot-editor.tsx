"use client";
import { useKitCopy } from "./locale";
import { useId, useRef, useState } from "react";
import {
  ArrowUp,
  Check,
  ChevronRight,
  FileText,
  FlaskConical,
  History,
  Undo2,
  PencilLine,
  Plus,
  ShieldCheck,
  Sparkles,
  X,
} from "lucide-react";
import {
  characterNames,
  ProceduralMascot,
  type CharacterId,
} from "./characters";
import {
  BotBoundary,
  demoBots,
  type BotBaseProps,
  type PersistentBot,
} from "./bot-data";
import "./bot-identity.css";
import "./bot-editor.css";

export interface BotEditorOptions {
  /** Test a draft without writing to the agent's history or enabling tools. */
  onTest?: (bot: PersistentBot, question: string) => Promise<string>;
  /** Available models supplied by the host. */
  models?: string[];
}
export interface BotCreatorProps extends BotBaseProps, BotEditorOptions {
  template?: PersistentBot;
  onCreate?: (bot: PersistentBot) => void | Promise<void>;
  onCancel?: () => void;
}

type Change = (patch: Partial<PersistentBot>) => void;
type Settings = BotEditorOptions & {
  bot: PersistentBot;
  change: Change;
  creating?: boolean;
  team?: PersistentBot[];
  presentation?: BotBaseProps["presentation"];
};
const policy = {
  draft: "Só rascunhos",
  ask: "Pedir aprovação",
  auto: "Executar ao pedir",
};
function Tags({
  bot,
  change,
  command = false,
}: {
  bot: PersistentBot;
  change: Change;
  command?: boolean;
}) {
  const trUI = useKitCopy();
  const [value, write] = useState("");
  const input = useRef<HTMLInputElement>(null);
  const enabled = command ? (bot.commands ?? []) : bot.skills;
  const disabled = command ? [] : (bot.disabledSkills ?? []);
  const items = [...enabled, ...disabled];
  const label = command ? "Novo comando" : "Nova habilidade";
  const next = command
    ? "/" + value.trim().replace(/^\/+/, "").toLowerCase()
    : value.trim();
  const valid = command ? /^\/[\p{L}\p{N}_-]+$/u.test(next) : !!next;
  const duplicate = items.some((x) => x.toLowerCase() === next.toLowerCase());
  function add() {
    if (!valid || duplicate) return;
    change(
      command
        ? { commands: [...enabled, next] }
        : { skills: [...enabled, next] },
    );
    write("");
    input.current?.focus();
  }
  return (
    <div className="ck-be-tags">
      <strong>{trUI.label(command ? "Comandos" : "Habilidades")}</strong>
      {!!items.length && (
        <ul>
          {items.map((item) => {
            const active = enabled.includes(item);
            return (
              <li key={item}>
                {command ? (
                  <button
                    type="button"
                    aria-label={trUI.label("Remover " + item)}
                    onClick={() =>
                      change({ commands: enabled.filter((x) => x !== item) })
                    }
                  >
                    {trUI.sample(item)}
                    <X size={13} />
                  </button>
                ) : (
                  <button
                    type="button"
                    aria-pressed={active}
                    onClick={() =>
                      change(
                        active
                          ? {
                              skills: enabled.filter((x) => x !== item),
                              disabledSkills: [...disabled, item],
                            }
                          : {
                              skills: [...enabled, item],
                              disabledSkills: disabled.filter(
                                (x) => x !== item,
                              ),
                            },
                      )
                    }
                  >
                    {active ? <Check size={14} /> : <Plus size={14} />}
                    {trUI.sample(item)}
                  </button>
                )}
              </li>
            );
          })}
        </ul>
      )}
      <div className="ck-be-add">
        <input
          ref={input}
          aria-label={trUI.label(label)}
          placeholder={trUI.label(command ? "/revisar" : label)}
          value={value}
          maxLength={48}
          onChange={(e) => write(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter" && !e.nativeEvent.isComposing) {
              e.preventDefault();
              add();
            }
          }}
        />
        <button
          type="button"
          title={trUI.label(
            "Adicionar " + (command ? "comando" : "habilidade"),
          )}
          aria-label={trUI.label(
            "Adicionar " + (command ? "comando" : "habilidade"),
          )}
          disabled={!valid || duplicate}
          onClick={add}
        >
          <Plus size={16} />
        </button>
      </div>
      {value.trim() && (duplicate || !valid) && (
        <small role="status">
          {trUI.label(
            duplicate
              ? "Já está na lista."
              : "Use letras, números, hífen ou sublinhado.",
          )}
        </small>
      )}
    </div>
  );
}
function Test({
  bot,
  onTest,
  expanded,
}: {
  bot: PersistentBot;
  onTest?: BotEditorOptions["onTest"];
  expanded: boolean;
}) {
  const trUI = useKitCopy();
  const [question, write] = useState("");
  const [waiting, wait] = useState(false);
  const [error, fail] = useState(false);
  const [last, show] = useState<{
    question: string;
    answer: string;
    version: string;
  }>();
  const version = JSON.stringify({
    ...bot,
    memory: [],
    activity: undefined,
    status: undefined,
  });
  async function run() {
    if (!onTest || waiting || !question.trim()) return;
    wait(true);
    fail(false);
    show(undefined);
    try {
      const answer = await onTest({ ...bot, memory: [] }, question.trim());
      if (!answer.trim()) throw new Error();
      show({ answer, question: question.trim(), version });
    } catch {
      fail(true);
    } finally {
      wait(false);
    }
  }
  return (
    <details open={expanded} className="ck-be-test">
      <summary>
        <FlaskConical size={16} />
        {trUI.label(onTest ? "Testar instruções" : "Prévia do prompt")}
        <ChevronRight size={15} />
      </summary>
      <div className="ck-be-stack">
        <small>
          {trUI.label(
            onTest
              ? "Veja como o bot responde com estas instruções. A pergunta não entra na conversa e o bot não usa memórias nem mensagens anteriores."
              : "Prévia das instruções que o aplicativo receberá. Sem conexão com um modelo.",
          )}
        </small>
        {onTest ? (
          <>
            <div className="ck-be-add">
              <textarea
                rows={2}
                aria-label={trUI("Pergunta de teste")}
                placeholder={trUI("Como você começaria uma revisão?")}
                value={question}
                onChange={(e) => write(e.target.value)}
                onKeyDown={(e) => {
                  if (
                    e.key === "Enter" &&
                    !e.shiftKey &&
                    !e.nativeEvent.isComposing
                  ) {
                    e.preventDefault();
                    void run();
                  }
                }}
              />
              <button
                type="button"
                disabled={!question.trim() || waiting}
                onClick={run}
                aria-label={trUI("Testar")}
                title={trUI("Testar")}
              >
                <ArrowUp size={16} />
              </button>
            </div>
            {waiting && <small role="status">{trUI("Testando…")}</small>}
            {error && (
              <span role="alert">
                {trUI("O teste falhou. Confira a conexão e tente novamente.")}
              </span>
            )}
            {last && (
              <div className="ck-be-result" role="status">
                <small>{trUI.sample(last.question)}</small>
                <p>{trUI.sample(last.answer)}</p>
                {version !== last.version && (
                  <small>
                    {trUI(
                      "Configuração alterada. Teste novamente para comparar.",
                    )}
                  </small>
                )}
                <button
                  type="button"
                  onClick={() => {
                    write("");
                    show(undefined);
                  }}
                >
                  {trUI("Limpar teste")}
                </button>
              </div>
            )}
          </>
        ) : (
          <p className="ck-be-result">
            {[bot.soul, bot.instructions].filter(Boolean).join("\n\n") ||
              "Adicione instruções para ver a prévia."}
          </p>
        )}
      </div>
    </details>
  );
}
export function BotEditor({
  bot,
  change: apply,
  team = [],
  creating = false,
  presentation,
  models,
  onTest,
}: Settings) {
  const trUI = useKitCopy();
  const [rename, setRename] = useState<string>();
  const nameError =
    rename === undefined
      ? ""
      : !rename.trim()
        ? "O nome não pode ficar vazio."
        : team.some(
              (b) =>
                b.id !== bot.id &&
                b.name.trim().localeCompare(rename.trim(), "pt-BR", {
                  sensitivity: "base",
                }) === 0,
            )
          ? "Esse nome pertence a outro bot."
          : "";
  // Keep only edited fields, never a copy of the bot's private memory or activity.
  const [changes, record] = useState<
    { key: keyof PersistentBot; before: Partial<PersistentBot>; time: number }[]
  >([]);
  const labels: Partial<Record<keyof PersistentBot, string>> = {
    name: "Nome",
    role: "Função",
    character: "Avatar",
    description: "Descrição pública",
    instructions: "Instruções",
    soul: "SOUL.md",
    skills: "Habilidades",
    commands: "Comandos",
    model: "Modelo",
    autonomy: "Autonomia",
  };
  const change: Change = (patch) => {
    if (!creating) {
      const keys = Object.keys(patch) as (keyof PersistentBot)[];
      const key = keys[0];
      const before = Object.fromEntries(keys.map((k) => [k, bot[k]]));
      const time = Date.now();
      record((prev) => {
        const head = prev[0];
        if (
          head?.key === key &&
          typeof patch[key] === "string" &&
          !["character", "model", "autonomy"].includes(key) &&
          time - head.time < 1500
        )
          return [{ ...head, time }, ...prev.slice(1)];
        return [{ key, before, time }, ...prev.slice(0, 9)];
      });
    }
    apply(patch);
  };
  const [faces, showFaces] = useState(false);
  const group = useId();
  const [identity, setIdentity] = useState(creating);
  const [prompt, setPrompt] = useState(!creating || presentation !== "compact");
  return (
    <div className="ck-be">
      <details
        open={identity}
        onToggle={(e) => setIdentity(e.currentTarget.open)}
      >
        <summary>
          <PencilLine size={15} />
          {trUI.label(creating ? "Identidade" : "Editar identidade")}
          <ChevronRight size={15} />
        </summary>
        <div className="ck-be-stack">
          <div className="ck-be-person">
            <button
              type="button"
              onClick={() => showFaces(!faces)}
              aria-label={trUI("Escolher avatar")}
              aria-expanded={faces}
            >
              <ProceduralMascot
                character={bot.character}
                size={54}
                paused
                decorative
              />
              <PencilLine size={13} />
            </button>
            <div>
              <label>
                {trUI("Nome")}
                <input
                  placeholder={trUI("Nome do bot")}
                  value={rename ?? bot.name}
                  aria-label={trUI("Nome")}
                  aria-invalid={!!nameError}
                  onChange={(e) =>
                    creating
                      ? change({ name: e.target.value })
                      : setRename(e.target.value)
                  }
                  onBlur={() => {
                    if (rename === undefined) return;
                    if (!nameError && rename.trim() !== bot.name)
                      change({ name: rename.trim() });
                    setRename(undefined);
                  }}
                  onKeyDown={(event) => {
                    if (!creating && event.key === "Enter") {
                      event.preventDefault();
                      event.currentTarget.blur();
                    }
                    if (!creating && event.key === "Escape") {
                      event.stopPropagation();
                      setRename(undefined);
                    }
                  }}
                  maxLength={48}
                />
              </label>
              <label>
                {trUI("Função")}
                <input
                  placeholder={trUI("Ex. Revisão")}
                  value={bot.role}
                  onChange={(e) => change({ role: e.target.value })}
                  maxLength={64}
                />
              </label>
            </div>
          </div>
          {nameError && <small role="alert">{trUI.sample(nameError)}</small>}
          {faces && (
            <div className="ck-be-faces">
              {(Object.keys(characterNames) as CharacterId[]).map(
                (character) => (
                  <button
                    type="button"
                    key={character}
                    aria-label={trUI.label(characterNames[character])}
                    title={trUI.label(characterNames[character])}
                    aria-pressed={bot.character === character}
                    onClick={() => {
                      change({ character });
                      showFaces(false);
                    }}
                  >
                    <ProceduralMascot
                      character={character}
                      size={30}
                      paused
                      decorative
                    />
                  </button>
                ),
              )}
            </div>
          )}
          <label>
            {trUI("Descrição pública")}
            <textarea
              rows={2}
              value={bot.description}
              placeholder={trUI("O que a equipe vê no diretório")}
              onChange={(e) => change({ description: e.target.value })}
              maxLength={240}
            />
          </label>
        </div>
      </details>
      <details open={prompt} onToggle={(e) => setPrompt(e.currentTarget.open)}>
        <summary>
          <FileText size={16} />
          {trUI("Instruções")}
          <ChevronRight size={15} />
        </summary>
        <div className="ck-be-stack">
          <textarea
            className="ck-be-prompt"
            rows={5}
            aria-label={trUI("Instruções do bot")}
            placeholder={trUI(
              "Descreva o trabalho, os critérios e o resultado esperado…",
            )}
            value={bot.instructions ?? ""}
            onChange={(e) => change({ instructions: e.target.value })}
          />
          <details className="ck-be-soul">
            <summary>
              SOUL.md{" "}
              <small>
                {trUI.label(bot.soul?.trim() ? "Personalizado" : "Opcional")}
              </small>
              <ChevronRight size={14} />
            </summary>
            <textarea
              rows={6}
              aria-label="SOUL.md"
              placeholder={trUI(
                "Defina voz, princípios e personalidade em Markdown…",
              )}
              value={bot.soul ?? ""}
              onChange={(e) => change({ soul: e.target.value })}
            />
          </details>
        </div>
      </details>
      <details>
        <summary>
          <Sparkles size={16} />
          {trUI("Habilidades e comandos")}{" "}
          <small>
            {bot.skills.length} · {bot.commands?.length ?? 0}
          </small>
          <ChevronRight size={15} />
        </summary>
        <div className="ck-be-stack">
          <Tags bot={bot} change={change} />
          <Tags bot={bot} change={change} command />
          <small>
            {trUI("O aplicativo fornece as ações disponíveis para o bot.")}
          </small>
        </div>
      </details>
      <details>
        <summary>
          <ShieldCheck size={16} />
          {trUI("Modelo e permissões")}
          <ChevronRight size={15} />
        </summary>
        <div className="ck-be-stack">
          {models && models.length > 1 ? (
            <fieldset aria-label={trUI("Modelo")}>
              <legend>{trUI("Modelo")}</legend>
              {models.map((model) => (
                <label key={model}>
                  <input
                    name={group + "-model"}
                    type="radio"
                    checked={(bot.model ?? models[0]) === model}
                    onChange={() => change({ model })}
                  />
                  {trUI.sample(model)}
                </label>
              ))}
            </fieldset>
          ) : (
            <span>
              {trUI("Modelo ·")}{" "}
              {trUI.sample(models?.[0] ?? bot.model ?? "Padrão do aplicativo")}
            </span>
          )}
          <fieldset aria-label={trUI("Autonomia")}>
            <legend>{trUI("Envio ao canal")}</legend>
            {(Object.keys(policy) as PersistentBot["autonomy"][]).map(
              (mode) => (
                <label key={mode}>
                  <input
                    type="radio"
                    name={group}
                    checked={bot.autonomy === mode}
                    onChange={() => change({ autonomy: mode })}
                  />
                  {trUI.sample(policy[mode])}
                </label>
              ),
            )}
          </fieldset>
          <small>
            {trUI("As regras do aplicativo prevalecem sobre as instruções.")}
          </small>
        </div>
      </details>
      <Test bot={bot} onTest={onTest} expanded={presentation === "focus"} />
      {!!changes.length && (
        <details className="ck-be-history">
          <summary>
            <History size={16} />
            {trUI("Alterações nesta sessão")} <small>{changes.length}</small>
            <ChevronRight size={15} />
          </summary>
          <div className="ck-be-stack">
            <ul>
              {changes.map(({ key, time }, index) => (
                <li key={time + "-" + index}>
                  <span>{trUI.sample(labels[key])}</span>
                  <small>
                    {trUI.sample(
                      new Date(time).toLocaleTimeString(trUI.language),
                    )}
                  </small>
                </li>
              ))}
            </ul>
            <button
              type="button"
              onClick={() => {
                apply(changes[0].before);
                record((current) => current.slice(1));
              }}
            >
              <Undo2 size={15} />
              {trUI("Desfazer última alteração")}
            </button>
          </div>
        </details>
      )}
    </div>
  );
}

function fresh(template?: PersistentBot, model?: string): PersistentBot {
  return {
    id: "",
    name: "",
    character: template?.character ?? "sprout",
    role: template?.role ?? "",
    description: template?.description ?? "",
    instructions: template?.instructions ?? "",
    skills: [...(template?.skills ?? [])],
    commands: [...(template?.commands ?? [])],
    memory: [],
    autonomy: "ask",
    status: "available",
    activity: "Pronto para conversar",
    model,
  };
}
export function BotCreator(props: BotCreatorProps = {}) {
  // Keep edits during ordinary rerenders, never across a change of template or origin.
  const key = JSON.stringify([!!props.demo, props.state === "empty", props.template?.id]);
  return <CreatorForm key={key} {...props} />;
}
function CreatorForm({
  demo,
  template,
  bots,
  onCreate,
  onCancel,
  onTest,
  models,
  presentation = "full",
  state,
  onRetry,
}: BotCreatorProps = {}) {
  const trUI = useKitCopy();
  const [draft, edit] = useState(() =>
    fresh(state === "empty" ? undefined : template, models?.[0]),
  );
  const [saving, save] = useState(false);
  const [error, fail] = useState("");
  const [created, show] = useState<PersistentBot>();
  const [revision, reset] = useState(0);
  const name = draft.name.trim();
  const duplicate = (bots ?? (demo && state !== "empty" ? demoBots : [])).some(
    (b) =>
      b.name.trim().localeCompare(name, "pt-BR", { sensitivity: "base" }) === 0,
  );
  async function create() {
    if ((!demo && !onCreate) || saving || !name || duplicate) return;
    const bot = {
      ...draft,
      id:
        globalThis.crypto?.randomUUID?.() ??
        "bot-" + Date.now() + "-" + Math.random().toString(36).slice(2),
      name,
      role: draft.role.trim() || "Assistente",
      description: draft.description.trim(),
    };
    save(true);
    fail("");
    try {
      await onCreate?.(bot);
      show(bot);
    } catch {
      fail("Não foi possível criar o bot. Seu rascunho está aqui.");
    } finally {
      save(false);
    }
  }
  return (
    <section
      className="ck-bot ck-bi ck-bi-creator"
      data-presentation={presentation}
    >
      <BotBoundary
        state={state === "empty" ? "ready" : state}
        onRetry={onRetry}
        empty={false}
      >
        <div className="ck-bi-body">
          {created ? (
            <div className="ck-be-stack" role="status">
              <div className="ck-bi-intro">
                <ProceduralMascot
                  character={created.character}
                  size={54}
                  paused
                  decorative
                />
                <div>
                  <strong className="ck-bi-name">
                    {trUI.sample(created.name)}
                  </strong>
                  <span>{trUI.sample(created.role)}</span>
                </div>
              </div>
              <p>{trUI.sample(created.description)}</p>
              <small>
                {trUI.label(
                  onCreate
                    ? "Bot criado."
                    : "Bot criado nesta prévia. Os dados são temporários.",
                )}
              </small>
              <button
                type="button"
                className="ck-bi-link"
                onClick={() => {
                  show(undefined);
                  edit(
                    fresh(
                      state === "empty" ? undefined : template,
                      models?.[0],
                    ),
                  );
                  reset((n) => n + 1);
                }}
              >
                {trUI("Criar outro bot")}
              </button>
            </div>
          ) : (
            <>
              <div className="ck-be-header">
                <div>
                  <strong>
                    {trUI.label(
                      state === "empty" ? "Crie o primeiro bot" : "Novo bot",
                    )}
                  </strong>
                  <small>
                    {trUI.label(
                      state === "empty"
                        ? "A equipe ainda está vazia."
                        : template
                          ? "A partir de " +
                            template.name +
                            " · sem memória ou acessos"
                          : "Comece com um nome e uma função.",
                    )}
                  </small>
                </div>
                {onCancel && (
                  <button
                    type="button"
                    disabled={saving}
                    aria-label={trUI("Cancelar criação")}
                    onClick={onCancel}
                  >
                    <X size={16} />
                  </button>
                )}
              </div>
              <div inert={saving} key={revision}>
                <BotEditor
                  bot={draft}
                  creating
                  change={(patch) => edit((b) => ({ ...b, ...patch }))}
                  presentation={presentation}
                  models={models}
                  onTest={onTest}
                />
              </div>
              <div className="ck-be-actions">
                {error ? (
                  <small role="alert">{trUI.sample(error)}</small>
                ) : duplicate ? (
                  <small role="alert">
                    {trUI("Já existe um bot com esse nome.")}
                  </small>
                ) : (
                  <small>
                    {trUI.label(
                      !name
                        ? "Escolha um nome para criar."
                        : policy[draft.autonomy],
                    )}
                  </small>
                )}
                <button
                  type="button"
                  className="ck-bi-link"
                  onClick={create}
                  disabled={
                    (!demo && !onCreate) || saving || !name || duplicate
                  }
                >
                  {trUI.label(saving ? "Criando…" : "Criar bot")}
                </button>
              </div>
            </>
          )}
        </div>
      </BotBoundary>
    </section>
  );
}
