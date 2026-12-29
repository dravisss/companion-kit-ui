"use client";
import { useKitCopy } from "./locale";
import { useMemo, useRef, useState, type ReactNode } from "react";
import * as Popover from "@radix-ui/react-popover";
import { Command } from "cmdk";
import {
  Star,
  History,
  ArrowDown,
  ArrowUp,
  ArrowUpRight,
  AtSign,
  BookOpen,
  BrainCircuit,
  ChartNoAxesCombined,
  ChevronDown,
  CornerDownLeft,
  Database,
  FileSearch,
  FolderOpen,
  Globe2,
  Layers3,
  LoaderCircle,
  PenLine,
  Scale,
  Search,
  SlidersHorizontal,
  Sparkles,
  SquareTerminal,
  Telescope,
  TextQuote,
  Workflow,
  X,
  Zap,
  type LucideIcon,
} from "lucide-react";
import { ProceduralMascot, type CharacterId } from "./characters";
import "./pickers.css";

export type Choice = {
  id: string;
  label: string;
  description?: string;
  group?: string;
  keywords?: string[];
  icon?: ReactNode;
  hint?: string;
  shortLabel?: string;
  disabled?: boolean;
  reason?: string;
};
export interface PickerProps {
  demo?: boolean;
  options?: readonly Choice[];
  value?: string;
  defaultValue?: string;
  onSelect?: (id: string) => void;
  name?: string;
  placeholder?: string;
  className?: string;
  disabled?: boolean;
  loading?: boolean;
  error?: string;
  onRetry?: () => void;
  variant?: "button" | "compact" | "inline" | "icon";
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
  renderOption?: (option: Choice, selected: boolean) => ReactNode;
  renderTrigger?: (selection: Choice[]) => ReactNode;
  side?: "top" | "bottom";
  align?: "start" | "end" | "center";
  onReturnFocus?: () => void;
  searchable?: boolean;
  /** IDs are local to this menu. Supply controlled lists for persistence across mounts. */
  organize?: boolean;
  resolvedModel?: string;
  favorites?: readonly string[];
  onFavoritesChange?: (ids: string[]) => void;
  recent?: readonly string[];
  onRecentChange?: (ids: string[]) => void;
}
export interface ToolPickerProps extends PickerProps {
  multiple?: boolean;
  values?: string[];
  defaultValues?: string[];
  onValuesChange?: (ids: string[]) => void;
}
const mark = (Icon: LucideIcon, color: string) => (
  <span aria-hidden className="ck-p-mark" style={{ color }}>
    <Icon size={17} strokeWidth={1.75} />
  </span>
);
const face = (character: CharacterId) => (
  <ProceduralMascot
    decorative
    character={character}
    size={32}
    state="idle"
    paused
  />
);
export const demoAgents: Choice[] = [
  {
    id: "research",
    label: "Pesquisador",
    description: "Encontra fontes e confere referências",
    icon: face("sprout"),
    keywords: ["pesquisa", "busca"],
  },
  {
    id: "analysis",
    label: "Analista",
    description: "Cruza dados e identifica divergências",
    icon: face("ghost"),
  },
  {
    id: "writer",
    label: "Redator",
    description: "Organiza a síntese e prepara o texto",
    icon: face("mushroom"),
  },
  {
    id: "reviewer",
    label: "Revisor",
    description: "Verifica argumentos e lacunas",
    icon: face("bot"),
  },
];
export const demoTools: Choice[] = [
  {
    id: "find",
    label: "Pesquisar na web",
    description: "Consultar fontes públicas",
    group: "Pesquisa",
    icon: mark(Globe2, "#327695"),
    keywords: ["buscar", "internet", "fontes", "search"],
  },
  {
    id: "archive",
    label: "Consultar acervo",
    description: "Localizar referências da equipe",
    group: "Pesquisa",
    icon: mark(BookOpen, "#4c794d"),
    keywords: ["biblioteca", "documentos"],
  },
  {
    id: "files",
    label: "Ler arquivos",
    description: "Examinar documentos selecionados",
    group: "Espaço de trabalho",
    icon: mark(FolderOpen, "#9d6d2f"),
    keywords: ["pdf", "anexos"],
  },
  {
    id: "table",
    label: "Analisar dados",
    description: "Comparar valores e calcular totais",
    group: "Espaço de trabalho",
    icon: mark(ChartNoAxesCombined, "#7253a1"),
    keywords: ["planilhas", "csv"],
  },
  {
    id: "export",
    label: "Exportar relatório",
    description: "Gerar uma cópia em Markdown",
    group: "Espaço de trabalho",
    icon: mark(ArrowUpRight, "#42795d"),
    keywords: ["salvar", "baixar"],
  },
  {
    id: "sql",
    label: "Consultar base",
    description: "Ler tabelas autorizadas",
    group: "Desenvolvimento",
    icon: mark(Database, "#8b643a"),
    keywords: ["sql"],
  },
  {
    id: "terminal",
    label: "Executar código",
    description: "Processar um script em ambiente isolado",
    group: "Desenvolvimento",
    icon: mark(SquareTerminal, "#495d70"),
    keywords: ["python", "terminal"],
  },
];
export const demoSkills: Choice[] = [
  {
    id: "review",
    label: "Revisar texto",
    description: "Melhorar clareza e conservar o tom",
    icon: mark(PenLine, "#46785b"),
    hint: "/revisar",
  },
  {
    id: "compare",
    label: "Comparar evidências",
    description: "Apontar convergências e lacunas",
    icon: mark(Scale, "#876337"),
    hint: "/comparar",
  },
  {
    id: "extract",
    label: "Extrair citações",
    description: "Localizar trechos e registrar a origem",
    icon: mark(TextQuote, "#78599c"),
    hint: "/citar",
  },
  {
    id: "map",
    label: "Mapear decisões",
    description: "Relacionar escolhas e consequências",
    icon: mark(Workflow, "#327695"),
    hint: "/mapear",
  },
];
export function ModelMark({ index }: { index: number }) {
  return (
    <svg
      className="ck-model-mark"
      aria-hidden
      viewBox="0 0 32 32"
      width="30"
      height="30"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
    >
      {index === 0 ? (
        <path
          d="M16 2Q16 16 30 16Q16 16 16 30Q16 16 2 16Q16 16 16 2Z"
          fill="currentColor"
        />
      ) : index === 1 || index === 2 ? (
        Array.from({ length: index + 2 }, (_, i) => (
          <path key={i} d={"M4 " + (11 + i * 4) + "q6 -8 12 -2t12 -2"} />
        ))
      ) : (
        Array.from({ length: index * 2 }, (_, i) => (
          <ellipse
            key={i}
            cx="16"
            cy="16"
            rx={index === 3 ? 5 : 7}
            ry="13"
            transform={"rotate(" + i * (180 / (index * 2)) + " 16 16)"}
            strokeWidth="1.35"
          />
        ))
      )}
    </svg>
  );
}
export const demoModels: Choice[] = [
  {
    id: "auto",
    label: "Automático",
    shortLabel: "Auto",
    hint: "Adaptável",
    description: "Escolhe o perfil conforme a tarefa",
    icon: <ModelMark index={0} />,
  },
  {
    id: "compact",
    label: "Brisa Mini",
    shortLabel: "Mini",
    group: "Uso diário",
    description: "Respostas curtas e rápidas",
    icon: <ModelMark index={1} />,
    hint: "Rápido",
  },
  {
    id: "balanced",
    label: "Brisa",
    hint: "Equilibrado",
    group: "Uso diário",
    description: "Escrita, revisão e conversa",
    icon: <ModelMark index={2} />,
  },
  {
    id: "reason",
    label: "Atlas Pro",
    shortLabel: "Pro",
    group: "Análise",
    description: "Problemas com várias etapas",
    icon: <ModelMark index={3} />,
    hint: "Raciocínio",
  },
  {
    id: "deep",
    label: "Atlas Research",
    shortLabel: "Atlas",
    hint: "Pesquisa",
    group: "Análise",
    description: "Investigações com múltiplas fontes",
    icon: <ModelMark index={4} />,
  },
];
const normalize = (s: string) =>
  s
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLocaleLowerCase();
type BaseProps = ToolPickerProps & {
  fallback: readonly Choice[];
  title: string;
  glyph: LucideIcon;
};
export function ChoicePicker({
  fallback,
  title,
  glyph: Glyph,
  options = fallback,
  name = title,
  placeholder,
  variant = "button",
  value,
  defaultValue = "",
  onSelect,
  multiple = false,
  values,
  defaultValues = [],
  onValuesChange,
  disabled,
  loading,
  error,
  onRetry,
  open,
  onOpenChange,
  renderTrigger,
  renderOption,
  side = "bottom",
  align = "start",
  className = "",
  onReturnFocus,
  searchable = true,
  organize = false,
  resolvedModel,
  favorites,
  onFavoritesChange,
  recent,
  onRecentChange,
}: BaseProps) {
  const trUI = useKitCopy();
  const [local, set] = useState(defaultValue),
    [picked, select] = useState(defaultValues),
    [isOpen, toggle] = useState(false),
    [query, search] = useState("");
  const [saved, save] = useState<string[]>([]),
    [last, log] = useState<string[]>([]),
    [highlight, highlightItem] = useState("");
  const [onlySelected, filterSelected] = useState(false);
  const [copied, note] = useState("");
  const pins = favorites ?? saved,
    history = recent ?? last;
  const trigger = useRef<HTMLButtonElement>(null);
  const field = useRef<HTMLInputElement>(null);
  const outside = useRef(false);
  function clearQuery() {
    search("");
    field.current?.focus({ preventScroll: true });
  }
  const inline = variant === "inline",
    visible = open ?? isOpen;
  const selected = multiple ? (values ?? picked) : [value ?? local];
  const safe = options.filter((o) => !o.disabled || o.reason);
  const active = safe.filter((o) => selected.includes(o.id) && !o.disabled);
  const current = active[0];
  const filtering = multiple && onlySelected && active.length > 0;
  const groups = useMemo(() => {
    const map = new Map<string, Choice[]>();
    for (const option of options) {
      if (option.disabled && !option.reason) continue;
      if (filtering && (option.disabled || !selected.includes(option.id)))
        continue;
      const content = normalize(
        [
          option.id,
          option.label,
          option.group,
          option.description,
          option.hint,
          trUI.sample(option.label),
          trUI.sample(option.group),
          trUI.sample(option.description),
          trUI.sample(option.hint),
          ...(option.keywords ?? []),
        ].join(" "),
      );
      if (
        !normalize(query)
          .trim()
          .split(/\s+/)
          .every((word) => content.includes(word))
      )
        continue;
      const group =
        organize && !query.trim() && !option.disabled
          ? pins.includes(option.id)
            ? "Favoritos"
            : history.includes(option.id)
              ? "Recentes"
              : (option.group ?? "")
          : (option.group ?? "");

      if (!map.has(group)) map.set(group, []);
      map.get(group)!.push(option);
    }
    const rank = (v: string) =>
      v === "Favoritos" ? 0 : v === "Recentes" ? 1 : 2;
    return [...map].sort(([a], [b]) => rank(a) - rank(b));
  }, [options, query, organize, pins, history, filtering, selected, trUI]);
  const rows = groups.flatMap(([, list]) => list).filter((x) => !x.disabled);
  const focus = rows.find((o) => o.id === highlight) ?? rows[0],
    pinned = focus && pins.includes(focus.id);
  function pin() {
    if (
      !focus ||
      error ||
      loading ||
      disabled ||
      (favorites && !onFavoritesChange)
    )
      return;
    const next = pinned
      ? pins.filter((id) => id !== focus.id)
      : [focus.id, ...pins];
    save(next);
    onFavoritesChange?.(next);
  }
  function change(v: boolean) {
    if (v) outside.current = false;
    toggle(v);
    onOpenChange?.(v);
    if (!v) {
      search("");
      filterSelected(false);
      note("");
    }
  }
  function choose(o: Choice) {
    if (disabled || o.disabled || loading || error) return;
    if (organize && !multiple) {
      const next = [o.id, ...history.filter((id) => id !== o.id)].slice(0, 3);
      log(next);
      onRecentChange?.(next);
    }
    if (multiple) {
      const next = active.filter((a) => a.id !== o.id).map((a) => a.id);
      if (!selected.includes(o.id)) next.push(o.id);
      if (!next.length) filterSelected(false);
      select(next);
      onValuesChange?.(next);
    } else {
      set(o.id);
      onSelect?.(o.id);
      change(false);
    }
  }
  const menu = (
    <Command
      className={"ck-p-menu " + className}
      label={trUI.label(name)}
      loop
      shouldFilter={false}
      onValueChange={highlightItem}
      onKeyDown={(e) => {
        if (e.nativeEvent.isComposing) return;
        if (organize && e.altKey && e.code === "KeyF") {
          e.preventDefault();
          pin();
          return;
        }
        if (e.key === "Escape" && query) {
          e.preventDefault();
          e.stopPropagation();
          clearQuery();
        }
      }}
    >
      {searchable && (
        <div className="ck-p-search">
          <Search size={17} />
          <Command.Input
            ref={field}
            aria-label={trUI.label("Buscar " + name.toLowerCase())}
            placeholder={trUI.label(
              placeholder ??
                (organize
                  ? "Buscar…"
                  : trUI.language === "en"
                    ? "Search " + trUI(name).toLowerCase() + "…"
                    : "Buscar " + name.toLowerCase() + "…"),
            )}
            value={query}
            onValueChange={search}
          />
          {organize && focus && !error && !loading && (
            <button
              className="ck-pin"
              type="button"
              disabled={disabled || (!!favorites && !onFavoritesChange)}
              aria-pressed={!!pinned}
              title={trUI.label(
                (pinned ? "Desfavoritar " : "Favoritar ") +
                  focus.label +
                  " · Alt F",
              )}
              aria-label={trUI.label(
                (pinned ? "Desfavoritar " : "Favoritar ") + focus.label,
              )}
              onClick={pin}
            >
              <Star size={16} fill={pinned ? "currentColor" : "none"} />
              <span>{trUI.sample(focus.label)}</span>
            </button>
          )}
          {query ? (
            <button
              type="button"
              aria-label={trUI("Limpar busca")}
              onClick={clearQuery}
            >
              <X size={15} />
            </button>
          ) : (
            !inline && <kbd>{trUI("esc")}</kbd>
          )}
        </div>
      )}
      {resolvedModel && current?.id === "auto" && !error && !loading && (
        <small className="ck-p-effective">
          {trUI("Perfil em uso ·")} {trUI.sample(resolvedModel)}
        </small>
      )}
      {focus?.hint?.startsWith("/") && !error && !loading && (
        <div className="ck-p-effective">
          <button
            type="button"
            onClick={async () => {
              const cmd = focus.hint!;
              try {
                await navigator.clipboard.writeText(trUI.sample(cmd));
                note(cmd);
              } catch {
                note("failed");
              }
            }}
          >
            {trUI.label(copied === focus.hint ? "Copiado" : "Copiar")}{" "}
            {trUI.sample(focus.hint)}
          </button>
          {copied === "failed" && (
            <span role="status">{trUI("Copie manualmente o atalho.")}</span>
          )}
        </div>
      )}
      <Command.List aria-label={trUI.label(name)}>
        {loading ? (
          <div className="ck-p-empty" role="status">
            <LoaderCircle size={17} />
            {trUI("Carregando opções…")}
          </div>
        ) : error ? (
          <div className="ck-p-empty" role="alert">
            {trUI.sample(error)}
            {onRetry && (
              <button type="button" onClick={onRetry}>
                {trUI("Tentar novamente")}
              </button>
            )}
          </div>
        ) : !groups.length ? (
          <div className="ck-p-empty" role="status">
            <FileSearch size={20} />
            {trUI.label(
              query
                ? "Nenhum resultado para “" + query + "”."
                : "Sem opções disponíveis.",
            )}
          </div>
        ) : (
          groups.map(([group, rows]) => (
            <Command.Group key={group} heading={trUI.label(group || undefined)}>
              {rows.map((o) => {
                const checked = active.includes(o);
                return (
                  <Command.Item
                    key={o.id}
                    value={o.id}
                    disabled={disabled || o.disabled}
                    data-chosen={checked}
                    onSelect={() => choose(o)}
                    aria-description={trUI.label(
                      checked ? "Selecionado" : undefined,
                    )}
                  >
                    {renderOption ? (
                      renderOption(o, checked)
                    ) : (
                      <>
                        {o.icon ?? (
                          <span className="ck-p-mark">
                            <Glyph size={16} />
                          </span>
                        )}
                        <span className="ck-p-name">
                          <strong>
                            {trUI.sample(o.label)}
                            {organize && pins.includes(o.id) && (
                              <Star
                                className="ck-pin-star"
                                aria-hidden
                                size={12}
                                fill="currentColor"
                              />
                            )}
                          </strong>
                          {(o.description || o.reason) && (
                            <small>
                              {trUI.sample(o.reason ?? o.description)}
                            </small>
                          )}
                          {o.hint && (
                            <span className="ck-p-narrow">
                              {trUI.sample(o.hint)}
                            </span>
                          )}
                        </span>
                        {o.hint && (
                          <span className="ck-p-hint">
                            {trUI.sample(o.hint)}
                          </span>
                        )}
                        <span
                          className={multiple ? "ck-p-box" : "ck-p-tick"}
                          aria-hidden
                        >
                          <svg
                            aria-hidden="true"
                            width="14"
                            height="14"
                            viewBox="0 0 24 24"
                            fill="none"
                            stroke="currentColor"
                            strokeWidth="2.5"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                          >
                            <path
                              d="M5 12.5l4.5 4.5L19 7"
                              pathLength="1"
                              strokeDasharray="1 1.2"
                              strokeDashoffset={checked ? 0 : 1.1}
                            />
                          </svg>
                        </span>
                      </>
                    )}
                  </Command.Item>
                );
              })}
            </Command.Group>
          ))
        )}
      </Command.List>
      <div className="ck-p-foot" data-shortcuts={!multiple}>
        {multiple ? (
          <>
            <button
              className="ck-filter-active"
              type="button"
              disabled={!active.length}
              aria-pressed={filtering}
              title={trUI.label(
                filtering ? "Mostrar todas" : "Mostrar só as selecionadas",
              )}
              onClick={() => filterSelected(!filtering)}
            >
              {active.length
                ? active.length +
                  trUI(" de ") +
                  safe.filter((o) => !o.disabled).length +
                  trUI(" selecionadas")
                : trUI("Nenhuma selecionada")}
            </button>
            {active.length > 0 && (
              <button
                type="button"
                onClick={() => {
                  field.current?.focus({ preventScroll: true });
                  filterSelected(false);
                  select([]);
                  onValuesChange?.([]);
                }}
              >
                {trUI("Limpar")}
              </button>
            )}
            {!inline && (
              <button type="button" onClick={() => change(false)}>
                {trUI("Concluir")}
              </button>
            )}
          </>
        ) : (
          <>
            <span>
              <ArrowUp size={12} />
              <ArrowDown size={12} /> {trUI("Navegar")}
            </span>
            <span>
              <CornerDownLeft size={12} /> {trUI("Selecionar")}
            </span>
          </>
        )}
      </div>
    </Command>
  );
  if (inline) return menu;
  return (
    <Popover.Root open={visible} onOpenChange={change}>
      <Popover.Trigger asChild>
        <button
          type="button"
          ref={trigger}
          className={"ck-p-trigger " + className}
          data-variant={variant}
          data-active={!!current}
          title={trUI.label(name)}
          disabled={disabled}
          aria-label={
            trUI(name) +
            (multiple && active.length ? " · " + active.length : "") +
            (current
              ? " · " + active.map((o) => trUI.label(o.label)).join(", ")
              : "") +
            (variant === "compact" && current?.shortLabel
              ? " · " + current.shortLabel
              : "")
          }
        >
          {renderTrigger ? (
            renderTrigger(active)
          ) : (
            <>
              {variant === "button" && current && !multiple ? (
                (current.icon ?? <Glyph size={16} />)
              ) : (
                <Glyph size={16} />
              )}
              {variant !== "icon" && (
                <span>
                  {trUI.label(multiple ? name : (current?.label ?? name))}
                </span>
              )}
              {variant === "compact" && current?.shortLabel && (
                <span aria-hidden className="ck-p-short">
                  {trUI.sample(current.shortLabel)}
                </span>
              )}
              {multiple && active.length > 0 && <b>{active.length}</b>}
              {variant !== "icon" && <ChevronDown size={13} />}
            </>
          )}
        </button>
      </Popover.Trigger>
      <Popover.Portal
        container={trigger.current?.closest("dialog") ?? undefined}
      >
        <Popover.Content
          aria-label={trUI.label(name)}
          side={side}
          align={align}
          sideOffset={7}
          collisionPadding={10}
          className="ck-p-pop"
          onEscapeKeyDown={(e) => {
            if (e.isComposing) {
              e.preventDefault();
              return;
            }
            if (query) {
              e.preventDefault();
              e.stopPropagation();
              clearQuery();
            }
          }}
          onInteractOutside={(e) => {
            // A pointer or Tab moving to another control owns the next focus.
            outside.current = !trigger.current?.contains(e.target as Node);
          }}
          onOpenAutoFocus={(e) => {
            // Radix portals escape the host's CSS scope.
            if (trigger.current) {
              const host = getComputedStyle(trigger.current);
              (e.currentTarget as HTMLElement).style.colorScheme =
                host.colorScheme;
              for (const token of [
                "ink",
                "panel",
                "accent",
                "soft",
                "line",
                "muted",
                "dark",
                "font",
                "radius",
                "control-radius",
                "success",
                "warning",
                "danger",
                "elevation",
                "on-dark",
                "fast",
                "settle",
                "ease-out",
              ]) {
                const key = "--ck-" + token,
                  value = host.getPropertyValue(key);
                if (value)
                  (e.currentTarget as HTMLElement).style.setProperty(
                    key,
                    value,
                  );
              }
            }
            const el = (
              e.currentTarget as HTMLElement
            )?.querySelector<HTMLElement>("[cmdk-input]");
            if (el) {
              e.preventDefault();
              el.focus({ preventScroll: true });
            }
          }}
          onCloseAutoFocus={(e) => {
            if (onReturnFocus && !outside.current) {
              e.preventDefault();
              onReturnFocus();
            }
          }}
        >
          {menu}
        </Popover.Content>
      </Popover.Portal>
    </Popover.Root>
  );
}
export function AgentMention(p: PickerProps = {}) {
  const trUI = useKitCopy();
  return (
    <ChoicePicker
      organize
      fallback={p.demo ? demoAgents : []}
      title={trUI("Agente")}
      glyph={AtSign}
      {...p}
    />
  );
}
export function ToolPicker(p: ToolPickerProps = {}) {
  const trUI = useKitCopy();
  return (
    <ChoicePicker
      organize
      fallback={p.demo ? demoTools : []}
      title={trUI("Ferramentas")}
      glyph={SlidersHorizontal}
      multiple={p.onSelect === undefined && p.value === undefined}
      {...p}
    />
  );
}
export function SkillPicker(p: PickerProps = {}) {
  const trUI = useKitCopy();
  return (
    <ChoicePicker
      organize
      fallback={p.demo ? demoSkills : []}
      title={trUI("Habilidade")}
      glyph={Sparkles}
      {...p}
    />
  );
}
export function ModelSelector(p: PickerProps = {}) {
  const trUI = useKitCopy();
  return (
    <ChoicePicker
      organize
      fallback={p.demo ? demoModels : []}
      resolvedModel={
        p.demo && (!p.options || p.options === demoModels)
          ? "Brisa · simulação"
          : undefined
      }
      title={trUI("Modelo")}
      glyph={Layers3}
      defaultValue={p.demo && !p.options ? "auto" : ""}
      {...p}
    />
  );
}
