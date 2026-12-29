"use client";
import { useKitCopy } from "./locale";
import { useId, useState } from "react";
import {
  Archive,
  ArchiveRestore,
  Bot,
  Check,
  CircleAlert,
  Copy,
  Hash,
  Pause,
  Play,
  Search,
  Trash2,
  X,
} from "lucide-react";
import {
  BotBoundary,
  demoBots,
  type BotBaseProps,
  type PersistentBot,
} from "./bot-data";
import { ProceduralMascot } from "./characters";
import "./bot-admin.css";

export type BotAdminItem = {
  id: string;
  name: string;
  kind: "bot" | "channel";
  memberIds?: string[];
  description?: string;
};
export interface BotAdminProps {
  action: "edit" | "duplicate" | "archive" | "disable" | "delete" | "archives";
  item?: BotAdminItem;
  bots: PersistentBot[];
  archived: BotAdminItem[];
  disabled?: boolean;
  /** Context from the host, e.g. queued tasks or retained messages. */
  impact?: string;
  /** When present, the host requires this issue to be resolved first. */
  blocked?: string;
  error?: string;
  onClose: () => void;
  onConfirm: (
    data: Pick<Partial<BotAdminItem>, "name" | "memberIds" | "description">,
  ) => void;
  onRestore: (id: string) => void;
  /** Requests a confirmation screen. This must not immediately erase data. */
  onDelete: (id: string) => void;
}

const fold = (value: string) =>
  value.normalize("NFD").replace(/\p{M}/gu, "").toLocaleLowerCase("pt-BR");
function Filter({
  label,
  value,
  change,
}: {
  label: string;
  value: string;
  change: (v: string) => void;
}) {
  const trUI = useKitCopy();
  return (
    <label className="ck-adm-filter">
      <Search size={15} aria-hidden />
      <input
        type="search"
        aria-label={trUI.label(label)}
        placeholder={trUI.label(label)}
        value={value}
        onChange={(e) => change(e.target.value)}
      />
    </label>
  );
}

function Archived({ archived, onRestore, onDelete, error }: BotAdminProps) {
  const trUI = useKitCopy();
  const [query, search] = useState("");
  const items = archived.filter((item) =>
    fold(item.name).includes(fold(query.trim())),
  );
  if (!archived.length)
    return (
      <p className="ck-adm-empty" role="status">
        <Archive size={22} aria-hidden />
        {trUI("Nenhum bot ou canal arquivado.")}
      </p>
    );
  return (
    <div className="ck-adm-body">
      {error && (
        <p role="alert" className="ck-adm-blocked">
          <CircleAlert size={16} aria-hidden />
          {trUI.sample(error)}
        </p>
      )}
      {(archived.length > 5 || query) && (
        <Filter
          label={trUI("Buscar nos arquivados")}
          value={query}
          change={search}
        />
      )}
      {!items.length && (
        <p role="status">
          {trUI("Nenhum resultado para “")}
          {query}”.
        </p>
      )}
      <ul className="ck-adm-rows">
        {items.map((item) => {
          const Icon = item.kind === "bot" ? Bot : Hash;
          return (
            <li key={item.id}>
              <Icon size={18} aria-hidden />
              <span>
                <strong>{trUI.sample(item.name)}</strong>
                <small>
                  {trUI.label(item.kind === "bot" ? "Bot" : "Canal")}
                </small>
              </span>
              <button
                type="button"
                aria-label={trUI.label("Restaurar " + item.name)}
                title={trUI("Restaurar")}
                onClick={() => onRestore(item.id)}
              >
                <ArchiveRestore size={16} />
                <span>{trUI("Restaurar")}</span>
              </button>
              <button
                type="button"
                className="ck-adm-remove"
                aria-label={trUI.label("Excluir " + item.name)}
                title={trUI("Excluir")}
                onClick={() => onDelete(item.id)}
              >
                <Trash2 size={16} />
              </button>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

function Editor({
  item,
  action,
  bots,
  disabled,
  blocked,
  impact,
  error,
  onClose,
  onConfirm,
}: BotAdminProps & { item: BotAdminItem }) {
  const trUI = useKitCopy();
  const editing = action === "edit";
  const copying = action === "duplicate";
  const deleting = action === "delete";
  const [name, rename] = useState(
    copying ? item.name.slice(0, 40).trim() + " · cópia" : item.name,
  );
  const [description, describe] = useState(item.description ?? "");
  const [ids, select] = useState(() => item.memberIds ?? []);
  const [confirmation, confirm] = useState("");
  const [query, search] = useState("");
  const members = bots.filter((b) =>
    fold(b.name + " " + b.role).includes(fold(query.trim())),
  );
  const hasMember = ids.some((id) => bots.some((b) => b.id === id));
  const clean = editing ? name.trim().replace(/^#+/, "").trim() : name.trim();
  const noun = item.kind === "bot" ? "bot" : "canal";
  const [label, Icon, detail] = editing
    ? (["Salvar alterações", Check, ""] as const)
    : copying
      ? ([
          "Duplicar bot",
          Copy,
          "A cópia recebe as instruções e habilidades do perfil. Começa sem conversas nem memória.",
        ] as const)
      : deleting
        ? ([
            "Excluir " + noun,
            Trash2,
            item.kind === "bot"
              ? "O perfil, a conversa privada e as rotinas serão excluídos. As mensagens enviadas em canais permanecem."
              : "O canal e o histórico desta conversa serão excluídos permanentemente.",
          ] as const)
        : action === "disable"
          ? disabled
            ? ([
                "Reativar bot",
                Play,
                "O bot poderá receber novos pedidos.",
              ] as const)
            : ([
                "Desativar bot",
                Pause,
                "O bot deixa de receber pedidos e suas rotinas ficam pausadas. O histórico permanece disponível.",
              ] as const)
          : ([
              "Arquivar " + noun,
              Archive,
              item.kind === "bot"
                ? "O bot sai da lista e suas rotinas ficam pausadas. Você pode restaurar o perfil e o histórico em Arquivados."
                : "O canal sai da lista. Você pode restaurá-lo com o histórico em Arquivados.",
            ] as const);
  const valid =
    !blocked &&
    (!editing || hasMember) &&
    (!(editing || copying) || !!clean) &&
    (!deleting || confirmation.trim() === item.name);
  const id = useId();
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        if (valid)
          onConfirm(
            editing
              ? { name: clean, description: description.trim(), memberIds: ids }
              : copying
                ? { name: clean }
                : {},
          );
      }}
    >
      <div className="ck-adm-body">
        {!editing && (
          <div className="ck-adm-subject">
            {item.kind === "channel" ? (
              <Hash aria-hidden size={20} />
            ) : (
              <Bot aria-hidden size={20} />
            )}
            <strong>{trUI.sample(item.name)}</strong>
          </div>
        )}
        {detail && <p>{trUI.sample(detail)}</p>}
        {(editing || copying) && (
          <label className="ck-adm-field">
            {trUI.label(editing ? "Nome do canal" : "Nome do bot")}
            <input
              maxLength={48}
              required
              value={name}
              onChange={(e) => rename(e.target.value)}
            />
          </label>
        )}
        {editing && (
          <>
            <label className="ck-adm-field">
              {trUI("Descrição")}
              <textarea
                rows={2}
                maxLength={400}
                placeholder={trUI("O que a equipe compartilha aqui?")}
                value={description}
                onChange={(e) => describe(e.target.value)}
              />
            </label>
            <fieldset>
              <legend>
                {trUI("Participantes")} <span>{ids.length}</span>
              </legend>
              {(bots.length > 5 || query) && (
                <Filter
                  label={trUI("Buscar bots")}
                  value={query}
                  change={search}
                />
              )}
              <div className="ck-adm-members">
                {members.map((bot) => (
                  <label key={bot.id}>
                    <ProceduralMascot
                      character={bot.character}
                      size={30}
                      decorative
                      paused
                    />
                    <span>
                      <strong>{trUI.sample(bot.name)}</strong>
                      <small>{trUI.sample(bot.role)}</small>
                    </span>
                    <input
                      type="checkbox"
                      aria-label={trUI.label(bot.name)}
                      checked={ids.includes(bot.id)}
                      onChange={(e) =>
                        select(
                          e.target.checked
                            ? [...ids, bot.id]
                            : ids.filter((id) => id !== bot.id),
                        )
                      }
                    />
                  </label>
                ))}
                {!members.length && (
                  <p role="status">{trUI("Nenhum bot encontrado.")}</p>
                )}
              </div>
              {!hasMember && (
                <small role="status">
                  {trUI("Escolha pelo menos um participante.")}
                </small>
              )}
            </fieldset>
          </>
        )}
        {error && (
          <p role="alert" className="ck-adm-blocked">
            <CircleAlert size={16} aria-hidden />
            {trUI.sample(error)}
          </p>
        )}
        {impact && <p className="ck-adm-impact">{trUI.sample(impact)}</p>}
        {blocked ? (
          <p role="alert" className="ck-adm-blocked">
            <CircleAlert size={16} aria-hidden />
            {trUI.sample(blocked)}
          </p>
        ) : (
          deleting && (
            <label className="ck-adm-field">
              <span>
                {trUI("Digite")} <strong>{trUI.sample(item.name)}</strong>{" "}
                {trUI("para excluir.")}
              </span>
              <input
                aria-label={trUI("Confirmar nome")}
                aria-describedby={id}
                autoComplete="off"
                spellCheck={false}
                required
                value={confirmation}
                onChange={(e) => confirm(e.target.value)}
              />
              <small id={id}>
                {trUI.label(
                  confirmation && !valid
                    ? "O nome precisa ser igual, inclusive nas maiúsculas."
                    : "",
                )}
              </small>
            </label>
          )
        )}
      </div>
      <footer>
        <button type="button" onClick={onClose}>
          {trUI.label(blocked ? "Voltar" : "Cancelar")}
        </button>
        <button type="submit" disabled={!valid} data-danger={deleting}>
          <Icon size={16} aria-hidden />
          {trUI.sample(label)}
        </button>
      </footer>
    </form>
  );
}

function Panel(props: BotAdminProps) {
  const trUI = useKitCopy();
  const { action, item, onClose, disabled } = props;
  const title =
    action === "archives"
      ? "Arquivados"
      : action === "edit"
        ? "Editar canal"
        : action === "duplicate"
          ? "Duplicar bot"
          : action === "disable"
            ? disabled
              ? "Reativar bot"
              : "Desativar bot"
            : (action === "archive" ? "Arquivar " : "Excluir ") +
              (item?.kind === "channel" ? "canal" : "bot");
  const heading = useId();
  return (
    <section className="ck-bot ck-adm" aria-labelledby={heading}>
      <header>
        <h2 id={heading}>{trUI.sample(title)}</h2>
        <button
          type="button"
          title={trUI("Fechar")}
          aria-label={trUI("Fechar administração")}
          onClick={onClose}
        >
          <X size={17} />
        </button>
      </header>
      {action === "archives" ? (
        <Archived {...props} />
      ) : item ? (
        <Editor key={item.id + action} {...props} item={item} />
      ) : (
        <p role="status" className="ck-adm-empty">
          {trUI("Este item não está disponível.")}
        </p>
      )}
    </section>
  );
}

/** Standalone examples use local, disposable data. Controlled instances delegate all mutations to their host. */
function Sample({
  presentation,
  state,
  onRetry,
  bots = demoBots,
}: BotBaseProps) {
  const trUI = useKitCopy();
  const base =
    presentation === "focus"
      ? "archives"
      : presentation === "compact"
        ? "duplicate"
        : "edit";
  const [archived, save] = useState<BotAdminItem[]>([
    { id: "cais", kind: "channel", name: "pauta-do-cais" },
    { id: "iris", kind: "bot", name: "Íris" },
  ]);
  const [selected, pick] = useState<BotAdminItem>();
  const [notice, show] = useState("");
  const [closed, close] = useState(false);
  const [channel, change] = useState<BotAdminItem>({
    id: "channel",
    name: "fechamento",
    kind: "channel",
    description: "Revisão final das matérias da semana.",
    memberIds: bots.slice(0, 2).map((b) => b.id),
  });
  const [copies, copy] = useState<string[]>([]);
  function remove(id: string) {
    save((old) => old.filter((a) => a.id !== id));
    pick(undefined);
  }
  return (
    <BotBoundary
      state={state === "empty" ? "ready" : state}
      empty={false}
      onRetry={onRetry}
    >
      {closed ? (
        <div className="ck-bot ck-bot-fallback">
          <button type="button" onClick={() => close(false)}>
            {trUI("Reabrir painel")}
          </button>
        </div>
      ) : (
        <Panel
          action={state === "empty" ? "archives" : selected ? "delete" : base}
          item={
            selected ??
            (base === "duplicate"
              ? {
                  id: bots[0]?.id ?? "bot",
                  name: bots[0]?.name ?? "Relé",
                  kind: "bot",
                }
              : channel)
          }
          bots={bots}
          archived={state === "empty" ? [] : archived}
          onClose={() => {
            if (selected) pick(undefined);
            else close(true);
            show("");
          }}
          onDelete={(id) => {
            show("");
            pick(archived.find((a) => a.id === id));
          }}
          onRestore={(id) => {
            show(
              (archived.find((a) => a.id === id)?.name ?? "Item") +
                " voltou para a lista.",
            );
            remove(id);
          }}
          onConfirm={(data) => {
            if (selected) {
              show(selected.name + " foi excluído.");
              remove(selected.id);
            } else if (base === "duplicate" && data.name) {
              const next = data.name;
              copy((old) => [...old, next]);
              show("");
            } else {
              change({ ...channel, ...data });
              show("Alterações salvas em #" + data.name + ".");
            }
          }}
        />
      )}
      {notice && <p role="status">{trUI.sample(notice)}</p>}
      {copies.length > 0 && (
        <p role="status">
          {trUI("Perfis criados na demonstração ·")}{" "}
          {trUI.sample(copies.join(", "))}
        </p>
      )}
    </BotBoundary>
  );
}
export function BotAdmin(props: BotAdminProps): React.JSX.Element;
export function BotAdmin(props?: BotBaseProps): React.JSX.Element;
export function BotAdmin(props: BotAdminProps | BotBaseProps = {}) {
  if ("action" in props)
    return (
      <Panel
        {...props}
        bots={props.bots ?? []}
        archived={props.archived ?? []}
      />
    );
  return props.demo && !props.bots ? (
    <Sample {...props} />
  ) : (
    <BotBoundary
      state={props.state}
      onRetry={props.onRetry}
      empty
      copy={{
        loading: "Carregando equipe…",
        error: "Não foi possível consultar a equipe.",
        empty: "Este item não está disponível.",
      }}
    >
      {null}
    </BotBoundary>
  );
}
