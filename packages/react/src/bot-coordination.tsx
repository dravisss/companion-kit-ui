"use client";
import { useKitCopy } from "./locale";
import { useId, useRef, useState, type ReactNode } from "react";
import {
  ArrowRight,
  Check,
  ChevronDown,
  CirclePause,
  Crown,
  GitFork,
  ListOrdered,
  Pause,
  Play,
  RotateCcw,
  Search,
  Undo2,
} from "lucide-react";
import {
  BotBoundary,
  botTeam,
  type BotBaseProps,
  type PersistentBot,
} from "./bot-data";
import { ProceduralMascot } from "./characters";
import "./bot-coordination.css";
import {
  BotDecision,
  RoundOptions,
  type BotDecisionProps,
} from "./bot-decision";
export * from "./bot-decision";

export type CoordinationPhase =
  "idle" | "running" | "paused" | "blocked" | "review" | "done" | "cancelled";
export type ChannelPolicy = { lead: string; parallel: boolean };
export type CoordinationAction =
  | "start"
  | "pause"
  | "resume"
  | "cancel"
  | "resolve"
  | "approve"
  | "revise"
  | "reopen";
export type CoordinationTrack = {
  botId: string;
  task: string;
  status: "waiting" | "active" | "done" | "paused";
};
export type CoordinationEvent = { botId: string; label: string; time?: string };
export interface BotCoordinationProps extends BotBaseProps {
  policy?: ChannelPolicy;
  phase?: CoordinationPhase;
  summary?: string;
  startLabel?: string;
  /** Host may place the coordinator picker in its channel menu. */
  showLeader?: boolean;
  distributionHint?: string;
  resolveLabel?: string;
  canRevise?: boolean;
  canReopen?: boolean;
  decision?: Pick<
    BotDecisionProps,
    "current" | "previous" | "onEdit" | "deferred" | "onDefer"
  >;
  disabledReason?: string;
  frozen?: boolean;
  /** Reveal the full distribution on demand in a conversation. */
  foldActivity?: boolean;
  activity?: "presence" | "lanes" | "timeline";
  tracks?: CoordinationTrack[];
  events?: CoordinationEvent[];
  /** Optional context immediately beside the decision. */
  detail?: ReactNode;
  onPolicy?: (value: ChannelPolicy) => void;
  onAction?: (a: CoordinationAction) => void;
}
function face(bot: PersistentBot | undefined, size = 22) {
  return (
    bot && (
      <ProceduralMascot
        size={size}
        decorative
        character={bot.character}
        paused
      />
    )
  );
}
export function ChannelLeader({
  bots,
  policy,
  distributionHint,
  onChange,
}: {
  bots: PersistentBot[];
  policy: ChannelPolicy;
  distributionHint?: string;
  onChange: (value: ChannelPolicy) => void;
}) {
  const trUI = useKitCopy();
  const id = useId();
  const [open, setOpen] = useState(false);
  const anchor = useRef<HTMLButtonElement>(null);
  const selected = bots.find((b) => b.id === policy.lead);
  const [term, search] = useState("");
  const large = bots.length > 8;
  const match = (v: string) =>
    v
      .toLocaleLowerCase("pt-BR")
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "");
  const words = match(term.trim()).split(/\s+/);
  const matches = large
    ? bots.filter((b) =>
        words.every((w) =>
          match([b.name, b.role, ...(b.skills ?? [])].join(" ")).includes(w),
        ),
      )
    : bots;
  const candidates =
    large && !term && selected
      ? [selected, ...matches.filter((b) => b.id !== selected.id)]
      : matches;

  return (
    <>
      <button
        className="ck-coord-lead"
        type="button"
        aria-label={trUI.label(
          (selected ? selected.name + " " + trUI("coordena") : "Escolher") +
            " · Configurar coordenação",
        )}
        aria-controls={id}
        aria-expanded={open}
        ref={anchor}
        popoverTarget={id}
        title={trUI.label(
          selected
            ? "Coordenação · " + selected.name
            : "Configurar coordenação",
        )}
      >
        <span className="ck-coord-face">
          {face(selected, 24)}
          <Crown size={12} />
        </span>
        <span>
          {trUI.sample(selected?.name ?? "Escolher")}
          <span className="ck-coord-suffix"> {trUI("coordena")}</span>
        </span>
        <ChevronDown size={14} />
      </button>
      <div
        className="ck-coord-config"
        data-large={large || undefined}
        role="group"
        aria-label={trUI("Equipe e distribuição")}
        id={id}
        popover="auto"
        onBeforeToggle={(event) => {
          if (event.newState === "closed" || !anchor.current) return;
          const rect = anchor.current.getBoundingClientRect(),
            style = event.currentTarget.style;
          const above = rect.top > innerHeight - rect.bottom;
          const width = Math.min(304, innerWidth - 24);
          style.left =
            Math.max(12, Math.min(rect.left, innerWidth - width - 12)) + "px";
          style.top = above ? "auto" : rect.bottom + 6 + "px";
          style.bottom = above ? innerHeight - rect.top + 6 + "px" : "auto";
          style.maxHeight =
            Math.min(396, (above ? rect.top : innerHeight - rect.bottom) - 18) +
            "px";
        }}
        onToggle={(event) => {
          const el = event.currentTarget;
          const visible = el.matches(":popover-open");
          setOpen(visible);
          if (!visible) {
            search("");
            return;
          }
          if (large) {
            const list = el.querySelector(".ck-coord-members");
            if (list) list.scrollTop = 0;
            if (matchMedia("(pointer:fine)").matches)
              el.querySelector("input")?.focus({ preventScroll: true });
            return;
          }
          if (visible)
            el.querySelector<HTMLButtonElement>(
              "button[aria-pressed=true]",
            )?.focus({ preventScroll: true });
        }}
        onKeyDown={(event) => {
          if (event.key === "Escape") {
            event.preventDefault();
            event.stopPropagation();
            event.currentTarget.hidePopover();
            anchor.current?.focus();
          }
        }}
      >
        <strong>
          {trUI("Quem coordena?")}
          {large && (
            <span>
              {bots.length} {trUI("bots")}
            </span>
          )}
        </strong>
        {large && (
          <label className="ck-coord-search">
            <Search size={15} />
            <input
              type="search"
              placeholder={trUI("Nome, função ou área")}
              aria-label={trUI("Buscar coordenador")}
              value={term}
              onKeyDown={(e) => {
                if (e.key === "Enter" && candidates.length === 1) {
                  e.preventDefault();
                  onChange({ ...policy, lead: candidates[0].id });
                  search("");
                }
              }}
              onChange={(e) => {
                search(e.target.value);
                const list = e.currentTarget
                  .closest(".ck-coord-config")
                  ?.querySelector(".ck-coord-members");
                if (list) list.scrollTop = 0;
              }}
            />
          </label>
        )}
        <div className="ck-coord-members">
          {!candidates.length && (
            <small role="status">
              {trUI("Nenhum participante encontrado.")}
            </small>
          )}
          {(!large || open) &&
            candidates.map((b) => (
              <button
                type="button"
                key={b.id}
                aria-label={trUI.label(b.name)}
                aria-pressed={policy.lead === b.id}
                onClick={(e) => {
                  onChange({ ...policy, lead: b.id });
                  search("");
                  if (large) e.currentTarget.parentElement!.scrollTop = 0;
                }}
              >
                {face(b, 28)}
                <span>
                  {trUI.sample(b.name)}
                  <small>{trUI.sample(b.role)}</small>
                </span>
                {policy.lead === b.id && <Crown size={16} />}
              </button>
            ))}
        </div>
        <strong>{trUI("Distribuição do trabalho")}</strong>
        <div className="ck-coord-choice">
          {[true, false].map((parallel) => (
            <button
              type="button"
              key={String(parallel)}
              aria-pressed={policy.parallel === parallel}
              onClick={() => onChange({ ...policy, parallel })}
            >
              {parallel ? <GitFork size={14} /> : <ListOrdered size={14} />}{" "}
              {trUI.label(parallel ? "Em paralelo" : "Em sequência")}
            </button>
          ))}
        </div>
        <small>
          {trUI.sample(
            distributionHint ??
              (policy.parallel
                ? "Cada participante começa ao receber o pedido."
                : "O próximo participante espera o parecer anterior."),
          )}
        </small>
      </div>
    </>
  );
}

const progressLabel = {
  active: "Em andamento",
  done: "Concluído",
  paused: "Em pausa",
  waiting: "Aguardando",
};
function Activity({
  bots,
  tracks,
  events,
  activity,
}: {
  bots: PersistentBot[];
  tracks: CoordinationTrack[];
  events: CoordinationEvent[];
  activity: BotCoordinationProps["activity"];
}) {
  const trUI = useKitCopy();
  const bot = (id: string) => bots.find((b) => b.id === id);
  if (activity === "timeline" && events.length)
    return (
      <ol className="ck-coord-history" aria-label={trUI("Últimas etapas")}>
        {events.slice(-3).map((e, i) => (
          <li key={i}>
            <time>{trUI.sample(e.time)}</time>
            <strong>{trUI.sample(bot(e.botId)?.name ?? "Você")}</strong>
            <span>{trUI.sample(e.label)}</span>
          </li>
        ))}
      </ol>
    );
  if (activity === "lanes" && tracks.length)
    return (
      <div className="ck-coord-lanes">
        {tracks.map((t) => {
          const b = bot(t.botId);
          if (!b) return null;
          return (
            <div key={t.botId} data-track={t.status}>
              {face(b, 22)}
              <span>
                <strong>{trUI.sample(b.name)}</strong> {trUI.sample(t.task)}
              </span>
              <span
                className="ck-coord-state"
                aria-label={trUI.label(progressLabel[t.status])}
                role="img"
                title={trUI.label(progressLabel[t.status])}
              >
                {t.status === "done" ? (
                  <Check size={14} />
                ) : t.status === "paused" ? (
                  <CirclePause size={14} />
                ) : (
                  <i />
                )}
              </span>
            </div>
          );
        })}
      </div>
    );
  return (
    <div className="ck-coord-stack">
      {tracks.map((t) => {
        const b = bot(t.botId);
        if (!b) return null;
        const title = [b.name, t.task, progressLabel[t.status]].join(" · ");
        return (
          <span
            data-track={t.status}
            aria-label={trUI.label(title)}
            role="img"
            title={trUI.label(title)}
            key={b.id}
          >
            {face(b, 22)}
          </span>
        );
      })}
    </div>
  );
}
export function BotCoordination({
  demo,
  bots = botTeam({ demo }),
  presentation,
  state,
  onRetry,
  policy,
  phase,
  summary,
  startLabel = "Coordenar equipe",
  showLeader = true,
  distributionHint,
  resolveLabel = "Resolver",
  canRevise = true,
  canReopen = false,
  decision,
  disabledReason,
  frozen = false,
  foldActivity = false,
  activity = "presence",
  tracks,
  events = [],
  detail,
  onPolicy,
  onAction,
}: BotCoordinationProps = {}) {
  const trUI = useKitCopy();
  const [config, change] = useState({ lead: bots[0]?.id, parallel: true });
  const [local, advance] = useState<CoordinationPhase>("idle");
  const p = policy ?? config;
  const stage =
    phase ??
    (demo && local === "idle"
      ? presentation === "compact"
        ? "blocked"
        : presentation === "focus"
          ? "review"
          : "idle"
      : local);
  const idle = ["idle", "done", "cancelled"].includes(stage);
  const active = stage === "running" || stage === "paused";
  const [expanded, expand] = useState(false);
  const fold = active && foldActivity;
  const detailsId = useId();
  const label =
    summary ??
    (!demo
      ? {
          idle: "",
          running: "Em andamento",
          paused: "Trabalho em pausa",
          blocked: "Aguardando decisão",
          review: "Em revisão",
          done: "Concluído",
          cancelled: "Cancelado",
        }[stage]
      : undefined) ??
    {
      idle: "",
      running: "Conferindo as fontes",
      paused: "Trabalho em pausa",
      blocked: "Aguardando acesso ao diário",
      review: "Abertura pronta para revisão",
      done: "Abertura aprovada",
      cancelled: "Revisão cancelada",
    }[stage];
  const shown =
    tracks ??
    (!demo
      ? []
      : bots.slice(0, 3).map((b) => ({
          botId: b.id,
          task: b.role,
          status:
            stage === "paused" ? ("paused" as const) : ("active" as const),
        })));
  const run = (key: CoordinationAction) => {
    if (onAction) onAction(key);
    else
      advance(
        (
          {
            start: "running",
            pause: "paused",
            resume: "running",
            cancel: "cancelled",
            resolve: "review",
            approve: "done",
            revise: "running",
            reopen: "review",
          } as const
        )[key],
      );
  };
  const act = (
    key: CoordinationAction,
    title: string,
    icon?: ReactNode,
    primary = false,
  ) => (
    <button
      type="button"
      data-primary={primary}
      disabled={!!disabledReason || (!demo && !onAction)}
      onClick={() => run(key)}
    >
      {icon}
      {trUI.sample(title)}
    </button>
  );
  return (
    <BotBoundary state={state} empty={!bots.length} onRetry={onRetry}>
      <div
        className="ck-coord"
        data-phase={stage}
        data-frozen={frozen}
        data-activity={activity}
      >
        {fold && expanded && (
          <div id={detailsId}>
            <Activity
              bots={bots}
              tracks={shown}
              events={events}
              activity={activity === "timeline" ? "timeline" : "lanes"}
            />
          </div>
        )}
        {active && !fold && activity !== "presence" && (
          <Activity
            bots={bots}
            tracks={shown}
            events={events}
            activity={activity}
          />
        )}
        {stage === "review" || stage === "blocked" ? (
          <BotDecision
            key={stage + (decision?.current?.name ?? "")}
            title={trUI.label(label)}
            detail={detail}
            primaryLabel={stage === "review" ? "Aprovar" : resolveLabel}
            onAccept={() => run(stage === "review" ? "approve" : "resolve")}
            onRevise={
              (demo || onAction) && stage === "review" && canRevise
                ? () => run("revise")
                : undefined
            }
            onCancel={demo || onAction ? () => run("cancel") : undefined}
            disabledReason={
              disabledReason ??
              (!demo && !onAction ? trUI("Somente leitura") : undefined)
            }
            {...decision}
          />
        ) : (
          <div className="ck-coord-row">
            {idle && showLeader && (
              <ChannelLeader
                distributionHint={distributionHint}
                bots={bots}
                policy={p}
                onChange={onPolicy ?? change}
              />
            )}
            {fold && (
              <button
                type="button"
                className="ck-coord-disclosure"
                aria-label={trUI.label(
                  expanded ? "Recolher distribuição" : "Ver distribuição",
                )}
                aria-expanded={expanded}
                aria-controls={expanded ? detailsId : undefined}
                onClick={() => expand(!expanded)}
              >
                <Activity
                  bots={bots}
                  tracks={shown}
                  events={events}
                  activity="presence"
                />
                <span role="status">
                  {trUI.sample(disabledReason || label)}
                </span>
                <ChevronDown size={14} aria-hidden />
              </button>
            )}
            {active && !fold && activity === "presence" && (
              <Activity
                bots={bots}
                tracks={shown}
                events={events}
                activity={activity}
              />
            )}
            {!fold && (disabledReason || label) && (
              <div className="ck-coord-label" role="status">
                {stage === "done" && <Check size={15} />}
                <span>
                  {trUI.sample(disabledReason || label)}
                  {detail && <small>{trUI.sample(detail)}</small>}
                </span>
              </div>
            )}
            <div className="ck-coord-actions">
              {idle &&
                act(
                  "start",
                  startLabel,
                  stage === "idle" ? (
                    <ArrowRight size={15} />
                  ) : (
                    <RotateCcw size={14} />
                  ),
                  stage === "idle",
                )}
              {stage === "running" && (
                <>
                  {act("pause", "Pausar", <Pause size={13} />)}
                  {demo && !onAction && act("resolve", "Concluir análise")}
                </>
              )}
              {stage === "paused" &&
                act("resume", "Retomar", <Play size={13} />, true)}
              {canReopen &&
                (stage === "done" || stage === "cancelled") &&
                act(
                  "reopen",
                  stage === "cancelled" ? "Desfazer" : "Reabrir",
                  <Undo2 size={14} />,
                )}
              {!idle && <RoundOptions onCancel={() => run("cancel")} />}
            </div>
          </div>
        )}
      </div>
    </BotBoundary>
  );
}
