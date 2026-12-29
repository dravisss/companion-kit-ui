"use client";
import { useKitCopy } from "./locale";
import { useId, useState, type ReactNode } from "react";
import {
  Check,
  ChevronDown,
  ChevronRight,
  FilePenLine,
  Fingerprint,
  ListFilter,
  MessageCircle,
  Search,
  ShieldCheck,
  Activity,
  ArrowUpRight,
  X,
  Zap,
} from "lucide-react";
import {
  BotBoundary,
  botTeam,
  type PersistentBot,
  type BotBaseProps,
} from "./bot-data";
import { ProceduralMascot } from "./characters";
import "./bot-identity.css";
import { BotEditor, type BotEditorOptions } from "./bot-editor";
export {
  BotCreator,
  type BotCreatorProps,
  type BotEditorOptions,
} from "./bot-editor";

export interface BotIdentityProps extends BotBaseProps, BotEditorOptions {
  /** The host decides whether to open a panel, page or existing conversation. */
  onOpenChat?: (id: string) => void;
}
const statusNames = {
  available: "Disponível",
  busy: "Em atividade",
  away: "Ausente",
};
const policy = {
  ask: {
    title: "Pedir aprovação",
    hint: "Mostra o texto antes de enviar ao canal. Você decide.",
    Icon: ShieldCheck,
  },
  draft: {
    title: "Só rascunhos",
    hint: "Salva uma versão na conversa privada, sem enviar ao canal.",
    Icon: FilePenLine,
  },
  auto: {
    title: "Executar",
    hint: "Envia o texto ao canal quando você pedir, sem nova confirmação.",
    Icon: Zap,
  },
};
type Mode = PersistentBot["autonomy"];
const fold = (text: string) =>
  text
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLocaleLowerCase("pt-BR");

function useIdentity(props: BotIdentityProps) {
  const { bots = botTeam(props), botId, onBotChange, onUpdateBot } = props;
  const [selected, choose] = useState<string>();
  const [edits, setEdits] = useState<Record<string, Partial<PersistentBot>>>(
    {},
  );
  const raw = bots.find((item) => item.id === (botId ?? selected)) ?? bots[0];
  const bot = raw && props.demo && !onUpdateBot ? { ...raw, ...edits[raw.id] } : raw;
  function update(patch: Partial<PersistentBot>) {
    if (!bot) return;
    if (onUpdateBot) onUpdateBot({ ...bot, ...patch });
    else if (props.demo)
      setEdits((old) => ({ ...old, [bot.id]: { ...old[bot.id], ...patch } }));
  }
  function select(id: string) {
    if (botId === undefined) choose(id);
    onBotChange?.(id);
  }
  return { bot, bots, select, update };
}
function Frame({
  settings,
  kind,
  children,
}: {
  settings: BotIdentityProps;
  kind: string;
  children: ReactNode;
}) {
  const {
    state,
    onRetry,
    bots = botTeam(settings),
    presentation = "full",
  } = settings;
  return (
    <section
      className={"ck-bot ck-bi ck-bi-" + kind}
      data-presentation={presentation}
    >
      <BotBoundary state={state} onRetry={onRetry} empty={!bots.length}>
        {children}
      </BotBoundary>
    </section>
  );
}
function Face({ bot, size = 36 }: { bot: PersistentBot; size?: number }) {
  return (
    <span className="ck-bi-face" aria-hidden="true">
      <ProceduralMascot
        character={bot.character}
        size={size}
        paused
        decorative
      />
    </span>
  );
}
function Status({ bot }: { bot: PersistentBot }) {
  const trUI = useKitCopy();
  return (
    <span className="ck-bi-status" data-status={bot.status}>
      <i aria-hidden="true" />
      {trUI.sample(statusNames[bot.status])}
    </span>
  );
}
function Team({
  current,
  bots,
  select,
}: {
  current: PersistentBot;
  bots: PersistentBot[];
  select: (id: string) => void;
}) {
  const trUI = useKitCopy();
  if (bots.length < 2) return null;
  return (
    <div className="ck-bi-team" role="group" aria-label={trUI("Escolher bot")}>
      {bots.map((bot) => (
        <button
          type="button"
          key={bot.id}
          onClick={() => select(bot.id)}
          aria-label={trUI.label(bot.name)}
          title={trUI.label(bot.name)}
          aria-pressed={current.id === bot.id}
        >
          <Face bot={bot} size={26} />
        </button>
      ))}
    </div>
  );
}
function Chat({
  bot,
  open,
}: {
  bot: PersistentBot;
  open?: BotIdentityProps["onOpenChat"];
}) {
  const trUI = useKitCopy();
  if (!open) return null;
  return (
    <button className="ck-bi-link" type="button" onClick={() => open(bot.id)}>
      <MessageCircle size={15} aria-hidden />
      {trUI("Conversar com")} {trUI.sample(bot.name)}
    </button>
  );
}

export function BotDirectory(props: BotIdentityProps = {}) {
  const trUI = useKitCopy();
  const { bot, bots, select } = useIdentity(props);
  const [query, search] = useState("");
  const [available, limit] = useState(false);
  const compact = props.presentation === "compact";
  const focus = props.presentation === "focus";
  const rows = bots.filter(
    (item) =>
      (!available || item.status === "available") &&
      fold([item.name, item.role, ...item.skills].join(" ")).includes(
        fold(query.trim()),
      ),
  );
  const hero = rows.find((b) => b.id === bot?.id) ?? rows[0];
  const skills = [
    ...new Set(rows.flatMap((b) => (b.skills.length ? b.skills : ["Outras"]))),
  ]
    .sort((a, b) => a.localeCompare(b, "pt-BR"))
    .filter(
      (skill) =>
        !query ||
        fold(skill).includes(fold(query.trim())) ||
        rows.some(
          (b) =>
            fold(b.name + " " + b.role).includes(fold(query.trim())) &&
            b.skills.includes(skill),
        ),
    );
  return (
    <Frame settings={props} kind="directory">
      {bot && (
        <div className="ck-bi-body">
          <div className="ck-bi-heading">
            <strong>
              {trUI.label(focus ? "Habilidades" : "Equipe")}{" "}
              <small>{focus ? skills.length : rows.length}</small>
            </strong>
            <button
              type="button"
              className="ck-bi-quiet"
              aria-label={trUI("Somente disponíveis")}
              aria-pressed={available}
              onClick={() => limit(!available)}
            >
              <ListFilter size={15} aria-hidden />
              {trUI("Disponíveis")}
            </button>
          </div>
          <div className="ck-bi-search">
            <Search size={15} aria-hidden />
            <input
              aria-label={trUI("Buscar bots")}
              value={query}
              onChange={(e) => search(e.currentTarget.value)}
              placeholder={trUI("Nome ou habilidade")}
            />
            {query && (
              <button
                type="button"
                aria-label={trUI("Limpar busca")}
                onClick={() => search("")}
              >
                <X size={14} aria-hidden />
              </button>
            )}
          </div>
          {rows.length ? (
            focus ? (
              <div className="ck-bi-skillmap">
                {skills.map((skill) => (
                  <div key={skill}>
                    <strong>{trUI.sample(skill)}</strong>
                    <span>
                      {rows
                        .filter(
                          (b) =>
                            b.skills.includes(skill) ||
                            (!b.skills.length && skill === "Outras"),
                        )
                        .map((item) => (
                          <button
                            key={item.id}
                            type="button"
                            aria-pressed={bot.id === item.id}
                            onClick={() => select(item.id)}
                          >
                            <Face bot={item} size={24} />
                            {trUI.sample(item.name)}
                            <ArrowUpRight size={13} aria-hidden />
                          </button>
                        ))}
                    </span>
                  </div>
                ))}
              </div>
            ) : !compact ? (
              <div className="ck-bi-folio">
                <div className="ck-bi-portrait" aria-live="polite">
                  <div className="ck-bi-print" key={hero.id}>
                    <Face bot={hero} size={96} />
                  </div>
                  <div className="ck-bi-caption">
                    <small>{trUI.sample(hero.role)}</small>
                    <strong className="ck-bi-name">
                      {trUI.sample(hero.name)}
                    </strong>
                    <Status bot={hero} />
                  </div>
                  <p>{trUI.sample(hero.description)}</p>
                  {!!hero.skills.length && (
                    <ul
                      className="ck-bi-skills"
                      aria-label={trUI("Habilidades")}
                    >
                      {hero.skills.map((skill) => (
                        <li key={skill}>{trUI.sample(skill)}</li>
                      ))}
                    </ul>
                  )}
                  <Chat bot={hero} open={props.onOpenChat} />
                </div>
                <div
                  className="ck-bi-picks"
                  role="group"
                  aria-label={trUI("Diretório de bots")}
                >
                  {rows.map((item) => (
                    <button
                      type="button"
                      key={item.id}
                      aria-pressed={hero.id === item.id}
                      onClick={() => select(item.id)}
                    >
                      <Face bot={item} size={30} />
                      <span>{trUI.sample(item.name)}</span>
                    </button>
                  ))}
                </div>
              </div>
            ) : (
              <div
                className="ck-bi-rows"
                role="group"
                aria-label={trUI("Diretório de bots")}
              >
                {rows.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    aria-pressed={bot.id === item.id}
                    onClick={() => select(item.id)}
                  >
                    <Face bot={item} size={34} />
                    <span className="ck-bi-entry">
                      <span className="ck-bi-person">
                        <strong>{trUI.sample(item.name)}</strong>
                      </span>
                      <span className="ck-bi-activity">
                        {trUI.sample(item.activity)}
                      </span>
                    </span>
                    <Status bot={item} />
                  </button>
                ))}
              </div>
            )
          ) : (
            <div className="ck-bi-none" role="status">
              {trUI("Nenhum bot encontrado.")}
              <button
                className="ck-bi-link"
                type="button"
                onClick={() => {
                  limit(false);
                  search("");
                }}
              >
                {trUI("Mostrar todos")}
              </button>
            </div>
          )}
          {(focus || (compact && !props.onBotChange)) &&
            rows.some((x) => x.id === bot.id) && (
              <div className="ck-bi-summary" aria-live="polite">
                <div>
                  <strong>
                    {trUI.sample(bot.name)} · {trUI.sample(bot.role)}
                  </strong>
                  <p>{trUI.sample(bot.description)}</p>
                </div>
                <Chat bot={bot} open={props.onOpenChat} />
              </div>
            )}
        </div>
      )}
    </Frame>
  );
}

function ProfileBody({
  bot,
  update,
  compact,
  focus,
  open,
  options,
}: {
  options: BotIdentityProps;
  bot: PersistentBot;
  update: (patch: Partial<PersistentBot>) => void;
  compact: boolean;
  focus: boolean;
  open?: BotIdentityProps["onOpenChat"];
}) {
  const trUI = useKitCopy();
  return (
    <>
      {!compact && (
        <div className="ck-bi-intro">
          <Face bot={bot} size={focus ? 48 : 76} />
          <div>
            <strong className="ck-bi-name">{trUI.sample(bot.name)}</strong>
            <span>{trUI.sample(bot.role)}</span>
            <Status bot={bot} />
          </div>
        </div>
      )}
      {focus && (
        <div className="ck-bi-log">
          <Activity size={16} aria-hidden />
          <div>
            <small>{trUI("Última atividade")}</small>
            <p>{trUI.sample(bot.activity)}</p>
          </div>
        </div>
      )}
      {bot.description && (
        <p className="ck-be-bio">{trUI.sample(bot.description)}</p>
      )}
      {options.demo || options.onUpdateBot || options.onTest ? (
        <BotEditor
          bot={bot}
          change={update}
          team={botTeam(options)}
          presentation={options.presentation}
          onTest={options.onTest}
          models={options.models}
        />
      ) : (
        <div className="ck-be-stack">
          {bot.instructions && <p>{trUI.sample(bot.instructions)}</p>}
          {bot.soul && (
            <details>
              <summary>SOUL.md</summary>
              <p>{trUI.sample(bot.soul)}</p>
            </details>
          )}
          {!!bot.skills.length && <p>{trUI.sample(bot.skills.join(" · "))}</p>}
          {!!bot.commands?.length && (
            <p>{trUI.sample(bot.commands.join(" · "))}</p>
          )}
          {bot.model && <small>{trUI.sample(bot.model)}</small>}
        </div>
      )}
      <details className="ck-bi-notes" open={focus}>
        <summary>
          <Fingerprint size={15} aria-hidden />
          {trUI("Memória")} <small>{bot.memory.length}</small>
          <ChevronDown size={14} aria-hidden />
        </summary>
        {bot.memory.length ? (
          <ul>
            {bot.memory.map((text, i) => (
              <li key={i}>{trUI.sample(text)}</li>
            ))}
          </ul>
        ) : (
          <p>{trUI("Nenhuma lembrança registrada.")}</p>
        )}
      </details>
      {!compact && (
        <div className="ck-bi-rule">
          <ShieldCheck size={16} aria-hidden />
          <div>
            <strong>{trUI.sample(policy[bot.autonomy].title)}</strong>
            <p>{trUI.sample(policy[bot.autonomy].hint)}</p>
          </div>
        </div>
      )}
      <Chat bot={bot} open={open} />
    </>
  );
}
export function BotProfile(props: BotIdentityProps = {}) {
  const trUI = useKitCopy();
  const { bot, bots, select, update } = useIdentity(props);
  return (
    <Frame settings={props} kind="profile">
      {bot && (
        <div className="ck-bi-body">
          {props.presentation === "compact" ? (
            <details className="ck-bi-strip">
              <summary>
                <Face bot={bot} size={36} />
                <span>
                  <strong>{trUI.sample(bot.name)}</strong>
                  <small>
                    {trUI.sample(bot.role)} ·{" "}
                    {trUI.sample(statusNames[bot.status])}
                  </small>
                </span>
                <ChevronDown size={15} aria-hidden />
              </summary>
              {!props.botId && (
                <Team current={bot} bots={bots} select={select} />
              )}
              <ProfileBody
                options={props}
                key={JSON.stringify([!!props.demo, bot.id])}
                bot={bot}
                update={update}
                compact
                focus={false}
                open={props.onOpenChat}
              />
            </details>
          ) : (
            <>
              {!props.botId && (
                <Team current={bot} bots={bots} select={select} />
              )}
              <ProfileBody
                options={props}
                key={JSON.stringify([!!props.demo, bot.id, props.presentation])}
                bot={bot}
                update={update}
                compact={false}
                focus={props.presentation === "focus"}
                open={props.onOpenChat}
              />
            </>
          )}
        </div>
      )}
    </Frame>
  );
}

export function BotPresence(props: BotIdentityProps = {}) {
  const trUI = useKitCopy();
  const { bot, bots, select } = useIdentity(props);
  const compact = props.presentation === "compact";
  const [open, toggle] = useState(false);
  const id = useId();
  const focus = props.presentation === "focus";
  function row(item: PersistentBot) {
    return (
      <button
        key={item.id}
        type="button"
        aria-pressed={item.id === bot.id}
        onClick={() => select(item.id)}
      >
        <Face bot={item} size={32} />
        <span className="ck-bi-entry">
          <strong>{trUI.sample(item.name)}</strong>
          <span className="ck-bi-activity">{trUI.sample(item.activity)}</span>
        </span>
        {!focus && <Status bot={item} />}
      </button>
    );
  }
  return (
    <Frame settings={props} kind="presence">
      {bot && (
        <div className="ck-bi-body">
          {compact ? (
            <button
              type="button"
              className="ck-bi-pulse"
              aria-expanded={open}
              aria-controls={id}
              onClick={() => toggle(!open)}
            >
              <Face bot={bot} size={30} />
              <strong>{trUI.sample(bot.name)}</strong>
              <Status bot={bot} />
              <ChevronDown size={15} aria-hidden />
            </button>
          ) : (
            <div className="ck-bi-heading">
              <strong>
                {trUI.label(focus ? "Por situação" : "Atividade")}
              </strong>
              <small>
                {bots.filter((b) => b.status === "busy").length}{" "}
                {trUI("em andamento")}
              </small>
            </div>
          )}
          <div hidden={compact && !open} id={id} className="ck-bi-watch">
            {compact ? (
              <>
                <p>{trUI.sample(bot.activity)}</p>
                {!props.botId && (
                  <Team current={bot} bots={bots} select={select} />
                )}
              </>
            ) : focus ? (
              (["busy", "available", "away"] as const).map((status) => {
                const visible = bots.filter((b) => b.status === status);
                return visible.length ? (
                  <div className="ck-bi-lane" key={status}>
                    <Status bot={visible[0]} />
                    {visible.map(row)}
                  </div>
                ) : null;
              })
            ) : (
              bots.map(row)
            )}
          </div>
          {(!compact || open) && (
            <div className="ck-bi-next">
              <div>
                <small>
                  {trUI.sample(bot.name)} · {trUI.sample(bot.role)}
                </small>
                <p>{trUI.sample(bot.description)}</p>
              </div>
              <Chat bot={bot} open={props.onOpenChat} />
            </div>
          )}
        </div>
      )}
    </Frame>
  );
}

export function BotAutonomy(props: BotIdentityProps = {}) {
  const trUI = useKitCopy();
  const { bot, bots, select, update } = useIdentity(props);
  const group = useId();
  const compare = props.presentation === "focus";
  const compact = props.presentation === "compact";
  const [open, toggle] = useState(false);
  return (
    <Frame settings={props} kind="policy">
      {bot && (
        <div className="ck-bi-body">
          <div className="ck-bi-heading">
            <strong>
              {trUI.label(
                compare ? "Comparar políticas" : "Autonomia de " + bot.name,
              )}
            </strong>
            {!props.botId && <Team current={bot} bots={bots} select={select} />}
          </div>
          {compact && (
            <button
              type="button"
              className="ck-bi-pulse"
              aria-expanded={open}
              aria-controls={group}
              onClick={() => toggle(!open)}
            >
              <ShieldCheck size={17} aria-hidden />
              <strong>{trUI.sample(policy[bot.autonomy].title)}</strong>
              <ChevronDown size={15} aria-hidden />
            </button>
          )}
          {compare && (
            <div
              className="ck-bi-matrix"
              role="group"
              aria-label={trUI.label("Política de " + bot.name)}
            >
              <div>
                <strong>{trUI.sample(bot.name)}</strong>
                <small>{trUI("Privado")}</small>
                <small>{trUI("No canal")}</small>
              </div>
              {(["draft", "ask", "auto"] as const).map((mode) => (
                <button
                  key={mode}
                  type="button"
                  disabled={!props.demo && !props.onUpdateBot}
                  aria-pressed={mode === bot.autonomy}
                  onClick={() => update({ autonomy: mode })}
                >
                  <strong>{trUI.sample(policy[mode].title)}</strong>
                  <span>{trUI("Rascunho")}</span>
                  <span>
                    {trUI.label(
                      mode === "draft"
                        ? "Nunca"
                        : mode === "ask"
                          ? "Com aval"
                          : "Ao pedir",
                    )}
                  </span>
                </button>
              ))}
            </div>
          )}
          <div id={group} hidden={compare || (compact && !open)}>
            <fieldset
              className="ck-bi-options"
              aria-label={trUI.label("Autonomia de " + bot.name)}
            >
              {(Object.keys(policy) as Mode[]).map((mode) => {
                const { Icon, title, hint } = policy[mode];
                return (
                  <label key={mode}>
                    <input
                      type="radio"
                      name={group}
                      disabled={!props.demo && !props.onUpdateBot}
                      checked={mode === bot.autonomy}
                      onChange={() => {
                        update({ autonomy: mode });
                      }}
                    />
                    <Icon size={18} aria-hidden />
                    <span>
                      <strong>{trUI.sample(title)}</strong>
                      {!compact && <span>{trUI.sample(hint)}</span>}
                    </span>
                    <Check size={16} aria-hidden />
                  </label>
                );
              })}
            </fieldset>
          </div>
          <div className="ck-bi-rule" role="status">
            <ShieldCheck size={15} aria-hidden />
            <span>
              {trUI.sample(
                (compact || compare) && policy[bot.autonomy].hint + " ",
              )}
              {trUI.label(
                props.onUpdateBot || !props.demo
                  ? "As permissões do aplicativo continuam valendo."
                  : "Simulação local. Nenhuma permissão real é alterada.",
              )}
            </span>
          </div>
        </div>
      )}
    </Frame>
  );
}
