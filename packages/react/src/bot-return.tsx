"use client";
import { useKitCopy } from "./locale";
import { useState, type ReactNode } from "react";
import {
  ArrowRight,
  Check,
  ChevronDown,
  Hand,
  Play,
  RotateCcw,
  Search,
} from "lucide-react";
import {
  BotBoundary,
  botTeam,
  demoBots,
  type BotBaseProps,
  type PersistentBot,
} from "./bot-data";
import { ProceduralMascot } from "./characters";
import "./bot-return.css";

function Pane({
  p,
  children,
  empty = false,
}: {
  p: BotBaseProps;
  children: ReactNode;
  empty?: boolean;
}) {
  return (
    <section
      className="ck-bot ck-return"
      data-presentation={p.presentation ?? "full"}
    >
      <BotBoundary
        state={p.state}
        onRetry={p.onRetry}
        empty={empty || !botTeam(p).length}
      >
        <div className="cr-sheet">{children}</div>
      </BotBoundary>
    </section>
  );
}
function portrait(b: PersistentBot, size = 30) {
  return (
    <ProceduralMascot size={size} character={b.character} decorative paused />
  );
}
export interface BotTakeoverProps extends BotBaseProps {
  task?: string;
  reason?: string;
  preview?: ReactNode;
  onReturn?: (action: "resume" | "skip") => void | Promise<void>;
}
export function BotTakeover(p: BotTakeoverProps = {}) {
  const bots = botTeam(p),
    b = bots.find((x) => x.id === p.botId) ?? bots[0];
  return (
    <Pane p={p}>{b && <Takeover key={b.id + p.task} {...p} bot={b} />}</Pane>
  );
}
function Takeover({
  bot,
  demo,
  task = demo ? "Conferir autorização da entrevista" : bot.activity,
  reason = demo ? "O termo permite usar o relato sem identificar a fonte?" : "",
  onReturn,
  preview,
  presentation,
}: BotTakeoverProps & { bot: PersistentBot }) {
  const trUI = useKitCopy();
  const [step, go] = useState<"waiting" | "mine" | "resume" | "skip">(
    presentation === "focus" ? "mine" : "waiting",
  );
  const [busy, save] = useState(false),
    [error, fail] = useState(false);
  async function finish(action: "resume" | "skip") {
    save(true);
    fail(false);
    try {
      await onReturn?.(action);
      go(action);
    } catch {
      fail(true);
    } finally {
      save(false);
    }
  }
  return (
    <div className="cr-take">
      <header>
        {portrait(bot)}
        <span>
          <small>
            {trUI.sample(bot.name)} ·{" "}
            {trUI.label(
              step === "mine"
                ? "Sob seu controle"
                : step === "waiting"
                  ? "Aguardando você"
                  : step === "skip"
                    ? "Etapa ignorada"
                    : "Controle devolvido",
            )}
          </small>
          <strong>{trUI.sample(task)}</strong>
        </span>
      </header>
      {step === "mine" || step === "waiting" ? (
        <>
          {(presentation !== "compact" || step === "mine") && (
            <p>{trUI.sample(reason)}</p>
          )}
          {step === "mine" &&
            (preview ??
              (demo && (
                <blockquote>
                  {trUI(
                    "“Autorizo a publicação do relato sem o meu nome e sem a identificação da embarcação.”",
                  )}
                  <small>{trUI("Termo 02 · trecho de demonstração")}</small>
                </blockquote>
              )))}
          {error && (
            <p role="alert">
              {trUI("O controle continua com você. Tente novamente.")}
            </p>
          )}
          <footer>
            <button
              type="button"
              disabled={busy || (!demo && !onReturn)}
              onClick={() => (step === "mine" ? go("waiting") : finish("skip"))}
            >
              {trUI.label(step === "mine" ? "Voltar" : "Pular etapa")}
            </button>
            <button
              type="button"
              className="cr-main"
              disabled={busy || (!demo && !onReturn)}
              onClick={() => (step === "mine" ? finish("resume") : go("mine"))}
            >
              {step === "mine" ? <Check /> : <Hand />}
              {trUI.label(
                busy
                  ? "Enviando…"
                  : step === "mine"
                    ? "Devolver ao bot"
                    : "Assumir",
              )}
            </button>
          </footer>
        </>
      ) : (
        <p role="status">
          {trUI.label(
            step === "skip"
              ? "O bot seguirá sem esta etapa."
              : "O bot pode continuar.",
          )}
          {!onReturn && (
            <button type="button" onClick={() => go("waiting")}>
              <RotateCcw />
              {trUI("Reiniciar")}
            </button>
          )}
        </p>
      )}
      {demo && !onReturn && <small>{trUI("Simulação local")}</small>}
    </div>
  );
}
export interface BotTemplatePickerProps extends BotBaseProps {
  onChoose?: (bot: PersistentBot) => void;
}
export function BotTemplatePicker(p: BotTemplatePickerProps = {}) {
  const trUI = useKitCopy();
  const bots = botTeam(p);
  const [selected, pick] = useState(""),
    [term, search] = useState(""),
    [skill, filter] = useState(""),
    [added, done] = useState("");
  const fold = (t: string) =>
    t
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .toLowerCase();
  const rows = bots.filter(
    (b) =>
      (!skill || b.role === skill) &&
      fold([b.name, b.role, b.description, ...b.skills].join(" ")).includes(
        fold(term.trim()),
      ),
  );
  const bot = rows.find((b) => b.id === (p.botId ?? selected)) ?? rows[0];
  const compact = p.presentation === "compact",
    focus = p.presentation === "focus";
  return (
    <Pane p={p}>
      <header>
        <strong>{trUI("Modelos de bot")}</strong>
        <small>
          {bots.length} {trUI("disponíveis")}
        </small>
      </header>
      {focus ? (
        <div className="cr-filters">
          {["", ...new Set(bots.map((b) => b.role))].map((r) => (
            <button
              type="button"
              key={r}
              aria-pressed={skill === r}
              onClick={() => filter(r)}
            >
              {trUI.sample(r || "Todas as funções")}
            </button>
          ))}
        </div>
      ) : (
        <label className="cr-search">
          <Search />
          <input
            type="search"
            aria-label={trUI("Buscar modelos")}
            placeholder={trUI("Buscar modelos")}
            value={term}
            onChange={(e) => search(e.target.value)}
          />
        </label>
      )}
      <div className={compact || focus ? "cr-list" : "cr-gallery"}>
        {rows.map((b) => (
          <button
            type="button"
            key={b.id}
            aria-pressed={b === bot}
            onClick={() => {
              pick(b.id);
              p.onBotChange?.(b.id);
            }}
          >
            {portrait(b, compact || focus ? 32 : 58)}
            <span>
              <strong>{trUI.sample(b.name)}</strong>
              <small>{trUI.label(focus ? b.skills.join(" · ") : b.role)}</small>
            </span>
            {compact && b === bot && <Check />}
          </button>
        ))}
      </div>
      {bot ? (
        <>
          <p>{trUI.sample(bot.description)}</p>
          <footer>
            <small>
              {trUI.label(p.onChoose || !p.demo ? bot.role : "Simulação local")}
            </small>
            <button
              type="button"
              className="cr-main"
              disabled={!p.demo && !p.onChoose}
              onClick={() => {
                p.onChoose?.(bot);
                done(bot.id);
              }}
            >
              {trUI.label(
                added === bot.id ? "Modelo escolhido" : "Usar " + bot.name,
              )}
              {added === bot.id ? <Check /> : <ArrowRight />}
            </button>
          </footer>
        </>
      ) : (
        <p role="status">{trUI("Nenhum modelo encontrado.")}</p>
      )}
    </Pane>
  );
}
export type StoppedTask = {
  id: string;
  title: string;
  botId: string;
  reason: string;
  checkpoint: string;
};
export interface BotResumeStackProps extends BotBaseProps {
  tasks?: StoppedTask[];
  onResume?: (task: StoppedTask, botId: string) => void | Promise<void>;
}
const stopped: StoppedTask[] = [
  {
    id: "a",
    botId: "rele",
    title: "Conferir as entrevistas",
    reason: "Faltou acesso ao diário.",
    checkpoint: "Duas de três fontes revisadas.",
  },
  {
    id: "b",
    botId: "nadir",
    title: "Revisar a abertura",
    reason: "Aguardando o novo texto.",
    checkpoint: "Título e legenda aprovados.",
  },
];
export function BotResumeStack(p: BotResumeStackProps = {}) {
  const trUI = useKitCopy();
  const bots = botTeam(p);
  const [sent, finish] = useState<string[]>([]),
    [busy, wait] = useState(""),
    [err, fail] = useState(""),
    [selected, pick] = useState<Record<string, string>>({});
  const rows = (p.tasks ?? (p.demo && bots === demoBots ? stopped : [])).filter(
    (t) => !sent.includes(t.id),
  );
  const focus = p.presentation === "focus",
    compact = p.presentation === "compact";
  return (
    <Pane p={p}>
      <header>
        <strong>{trUI("Trabalho interrompido")}</strong>
        <small>
          {rows.length} {trUI("em espera")}
        </small>
      </header>
      {!rows.length && <p role="status">{trUI("Nenhuma tarefa em espera.")}</p>}
      {rows.map((t) => {
        const b =
          bots.find((b) => b.id === (selected[t.id] ?? t.botId)) ?? bots[0];
        if (!b) return null;
        return (
          <details key={t.id} className="cr-task" open={!compact}>
            <summary>
              {portrait(b)}
              <span>
                <strong>{trUI.sample(t.title)}</strong>
                <small>{trUI.sample(t.reason)}</small>
              </span>
              <ChevronDown />
            </summary>
            <p>{trUI.sample(t.checkpoint)}</p>
            {focus ? (
              <div className="cr-list">
                {bots.map((x) => (
                  <button
                    type="button"
                    key={x.id}
                    disabled={!!busy}
                    aria-pressed={x === b}
                    onClick={() => pick({ ...selected, [t.id]: x.id })}
                  >
                    {portrait(x)}
                    {trUI.sample(x.name)} · {trUI.sample(x.role)}
                  </button>
                ))}
              </div>
            ) : (
              <div className="cr-filters">
                {bots.map((x) => (
                  <button
                    type="button"
                    key={x.id}
                    disabled={!!busy}
                    aria-pressed={x === b}
                    onClick={() => pick({ ...selected, [t.id]: x.id })}
                  >
                    {trUI.sample(x.name)}
                  </button>
                ))}
              </div>
            )}
            {err === t.id && (
              <p role="alert">
                {trUI("A tarefa continua em espera. Tente novamente.")}
              </p>
            )}
            <footer>
              <small>
                {trUI.label(
                  p.demo && !p.onResume
                    ? "Simulação local"
                    : t.botId === b.id
                      ? "Mesmo responsável"
                      : "Novo responsável",
                )}
              </small>
              <button
                type="button"
                disabled={!!busy || (!p.demo && !p.onResume)}
                className="cr-main"
                onClick={async () => {
                  wait(t.id);
                  fail("");
                  try {
                    await p.onResume?.(t, b.id);
                    finish((ids) => [...ids, t.id]);
                  } catch {
                    fail(t.id);
                  } finally {
                    wait("");
                  }
                }}
              >
                <Play />
                {trUI.label(
                  busy === t.id
                    ? "Retomando…"
                    : t.botId === b.id
                      ? "Retomar"
                      : "Reatribuir",
                )}
              </button>
            </footer>
          </details>
        );
      })}
    </Pane>
  );
}
