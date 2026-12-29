"use client";
import { useKitCopy } from "./locale";

import {
  useLayoutEffect,
  useEffect,
  useRef,
  useState,
  type ReactNode,
  type CSSProperties,
} from "react";
import type { Scope, VoiceAdapter, VoiceState } from "@companion-kit/core";
import {
  AudioLines,
  AudioWaveform as WaveIcon,
  ShieldCheck,
  Radio,
  Pause,
  Play,
  LoaderCircle,
  type LucideIcon,
  Captions,
  CircleAlert,
  Headphones,
  MessageSquare,
  Mic,
  MicOff,
  MonitorUp,
  PhoneOff,
  Square,
  Volume2,
} from "lucide-react";
import { ChoicePicker, type Choice } from "./pickers";
import type { MeteredVoiceAdapter } from "./local-voice";
import "./realtime.css";

export {
  createLocalVoiceAdapter,
  type MeteredVoiceAdapter,
} from "./local-voice";

type Status = VoiceState["status"];
type Action = () => void | Promise<void>;
const labels: Record<Status, string> = {
  off: "Voz desligada",
  connecting: "Conectando",
  listening: "Escutando",
  speaking: "Falando",
  muted: "Microfone silenciado",
  error: "Áudio indisponível",
};
const off: VoiceState = { status: "off" };
function stopTracks(stream?: MediaStream) {
  stream?.getTracks().forEach((track) => track.stop());
}
function clamp(value: number) {
  return Number.isFinite(value) ? Math.min(1, Math.max(0, value)) : 0;
}

export type VoicePresentation = {
  /** Opt in to simulated voice and sample data in the catalog. */
  demo?: boolean;
  className?: string;
  variant?: "panel" | "inline";
};
const symbols: Record<Status, LucideIcon> = {
  listening: Mic,
  muted: MicOff,
  speaking: Volume2,
  connecting: LoaderCircle,
  error: CircleAlert,
  off: Headphones,
};
const states: readonly Choice[] = [
  ["off", "Entrada desconectada."],
  ["connecting", "Aguardando a conexão de voz."],
  ["listening", "A entrada está ativa."],
  ["muted", "A escuta está suspensa."],
  ["speaking", "O agente está respondendo."],
  ["error", "O dispositivo ou serviço não respondeu."],
].map(([key, description]) => {
  const status = key as Status,
    Icon = symbols[status];
  return {
    id: status,
    description,
    label: labels[status],
    icon: (
      <span className="ck-p-mark" aria-hidden>
        <Icon size={17} />
      </span>
    ),
  };
});
function Frame({
  title,
  demo,
  children,
  className = "",
  variant = "panel",
  icon: Icon = AudioLines,
}: VoicePresentation & {
  title: string;
  demo: boolean;
  children: ReactNode;
  icon?: LucideIcon;
}) {
  const trUI = useKitCopy();
  const frame = useRef<HTMLElement>(null);
  const keyboardTarget = useRef<HTMLButtonElement | null>(null);
  useEffect(() => {
    const target = keyboardTarget.current;
    if (!target || target.isConnected || !frame.current) return;
    keyboardTarget.current = null;
    const doc = frame.current.ownerDocument;
    if (doc.activeElement !== doc.body) return;
    const next = target.matches(".ck-rt-reply")
      ? ".ck-rt-interrupt"
      : target.matches(".ck-rt-interrupt")
        ? ".ck-rt-reply"
        : target.matches(".ck-rt-refuse")
          ? ".ck-rt-text"
          : ".ck-rt-actions button";
    const button =
      frame.current.querySelector<HTMLButtonElement>(next) ??
      frame.current.querySelector<HTMLButtonElement>("button:enabled");
    if (button?.disabled)
      requestAnimationFrame(() => {
        if (doc.activeElement === doc.body && button.isConnected)
          button.focus();
      });
    else button?.focus();
  });
  return (
    <section
      ref={frame}
      className={"ck-rt " + className}
      data-variant={variant}
      aria-label={trUI.label(title)}
      onClickCapture={(event) => {
        keyboardTarget.current =
          event.detail === 0 && event.target instanceof Element
            ? event.target.closest("button")
            : null;
      }}
      onBlurCapture={(event) => {
        if (event.relatedTarget) keyboardTarget.current = null;
      }}
    >
      {(variant === "panel" || demo) && (
        <div className="ck-rt-heading">
          <strong>
            <Icon size={17} aria-hidden />
            {trUI.sample(title)}
          </strong>
          {demo && <small>{trUI("Simulação")}</small>}
        </div>
      )}
      {children}
    </section>
  );
}
// The two broken shells turn into a pose per voice state. The outer graduated arc
// reports input level. The inner mark remains legible with motion disabled.
function Orb({
  status,
  level,
  size = 142,
}: {
  status: Status;
  level?: number;
  size?: number;
}) {
  const trUI = useKitCopy();
  const Icon = symbols[status];
  const active = status === "listening" || status === "speaking";
  const gain = active ? clamp(level ?? 0) : 0;
  const diameter = Math.min(260, Math.max(42, size));
  return (
    <div className="ck-rt-orb-wrap" data-voice={status}>
      <div className="ck-rt-orb" aria-hidden style={{ width: diameter }}>
        <svg viewBox="0 0 140 140" fill="none" focusable="false">
          {diameter >= 80 && (
            <g stroke="currentColor">
              <circle
                cx="70"
                cy="70"
                r="65"
                pathLength="100"
                strokeWidth="3"
                strokeDasharray=".22 .78"
                opacity=".35"
              />
              <circle
                cx="70"
                cy="70"
                r="65"
                pathLength="12"
                strokeWidth="6"
                strokeDasharray=".035 .965"
                opacity=".68"
              />
              {gain > 0 && (
                <circle
                  cx="70"
                  cy="70"
                  r="65"
                  stroke="var(--rt-tone)"
                  strokeWidth="5"
                  pathLength="100"
                  transform="rotate(-90 70 70)"
                  strokeDasharray={gain * 100 + " 100"}
                />
              )}
            </g>
          )}
          <g
            className="ck-rt-field"
            style={
              {
                "--rt-rest": diameter < 80 ? 1.13 : 0.94,
                "--rt-level-scale": diameter < 80 ? 1.13 : 0.94 + gain * 0.1,
              } as CSSProperties
            }
          >
            <g className="ck-rt-current">
              <path
                fill="currentColor"
                d="M13 72C9 38 37 10 69 10C88 9 107 20 115 35L103 28L101 33C86 19 53 17 34 40L27 51L29 41Z"
              />
              <path
                fill="currentColor"
                d="M127 68C131 102 103 130 71 130C53 131 34 120 25 105L37 112L39 107C56 121 87 123 106 100L113 89L111 99Z"
              />
              <path
                fill="var(--rt-cut)"
                d="M18 60L29 42L23 60C20 78 27 93 43 105L27 99L17 88L14 76ZM122 80L111 98L117 80C120 62 113 47 97 35L113 41L123 52L126 64Z"
              />
              <path
                stroke="var(--rt-paper)"
                strokeWidth="1.4"
                d="M28 38Q53 5 92 19M112 102Q87 135 48 121M25 90L20 75L22 65M115 50L120 65L118 75"
              />
              {diameter >= 80 && (
                <path
                  stroke="currentColor"
                  opacity=".85"
                  d="M31 40Q56 11 96 26M109 100Q84 129 44 114M31 45Q57 15 95 29M109 95Q83 125 45 111"
                />
              )}
              <path
                fill="var(--rt-cut)"
                d="M16 44L21 35L21 44L16 49ZM124 96L119 105L119 96L124 91Z"
              />
            </g>
            <g className="ck-rt-membrane">
              <path
                d="M29 70C29 44 54 26 81 31L95 39L80 38C60 35 40 50 39 69L33 82ZM111 70C111 96 86 114 59 109L45 101L60 102C80 105 100 90 101 71L107 58Z"
                fill="var(--rt-tone)"
              />
              <path
                d="M33 71C33 48 53 33 72 34M107 69C107 92 87 107 68 106"
                stroke="var(--rt-paper)"
                strokeWidth="1.3"
              />
              <path
                d="M42 81Q48 100 76 98L62 95Q50 90 46 78ZM98 59Q92 40 64 42L78 45Q90 50 94 62Z"
                fill="currentColor"
              />
              <path
                d="M37 86L48 97M103 54L92 43"
                stroke="currentColor"
                strokeWidth="2"
              />
            </g>
          </g>
          <circle
            cx="70"
            cy="70"
            r="22"
            fill="var(--rt-paper)"
            stroke="var(--rt-tone)"
            strokeWidth="1.3"
          />
        </svg>
        <Icon
          size={Math.max(12, Math.min(38, diameter * 0.174))}
          strokeWidth={1.9}
        />
      </div>
      <strong role="status">{trUI.sample(labels[status])}</strong>
    </div>
  );
}
export type VoiceOrbProps = VoicePresentation & {
  status?: Status;
  level?: number;
  size?: number;
};
export function VoiceOrb({
  demo: preview = false,
  status,
  level,
  size,
  ...appearance
}: VoiceOrbProps = {}) {
  const trUI = useKitCopy();
  const [sample, set] = useState<Status>("listening");
  const demo = preview && !status && level == null;
  return (
    <Frame title={trUI("Voz")} icon={Radio} demo={demo} {...appearance}>
      {demo && (
        <ChoicePicker
          title={trUI("Estado da voz")}
          glyph={AudioLines}
          fallback={states}
          value={sample}
          onSelect={(id) => set(id as Status)}
        />
      )}
      <div className="ck-rt-scope">
        <Orb
          status={status ?? (demo ? sample : "off")}
          level={level ?? (demo && sample === "muted" ? 0 : undefined)}
          size={size}
        />
      </div>
      {demo && (
        <button
          type="button"
          className="ck-rt-center"
          onClick={() => set(sample === "listening" ? "speaking" : "listening")}
        >
          {sample === "listening" ? <Volume2 size={16} /> : <Mic size={16} />}
          {trUI.label(
            sample === "listening" ? "Simular fala" : "Simular escuta",
          )}
        </button>
      )}
    </Frame>
  );
}

const barCount = 49;
// A supplied amplitude history is drawn literally. The demo envelope is illustrative.
function Bars({
  level,
  active,
  samples,
  illustrative = false,
  output = false,
}: {
  level: number;
  active: boolean;
  samples?: readonly number[];
  illustrative?: boolean;
  output?: boolean;
}) {
  const trUI = useKitCopy();
  const value = active ? clamp(level) : 0;
  return (
    <div
      className="ck-rt-bars"
      data-running={active && illustrative && value > 0}
      data-output={output}
      data-active={active}
      role="meter"
      aria-label={trUI.label(
        output
          ? "Amplitude da resposta"
          : active
            ? "Amplitude da entrada"
            : "Entrada inativa",
      )}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={Math.round(value * 100)}
      aria-valuetext={trUI.label(Math.round(value * 100) + "%")}
    >
      {Array.from({ length: barCount }, (_, i) => {
        const ratio = i / (barCount - 1);
        const envelope = illustrative
          ? (0.35 + 0.65 * Math.sin(Math.PI * ratio)) *
            (0.28 + 0.72 * Math.abs(Math.cos(i * 0.85) * Math.sin(i * 0.22)))
          : 1;
        const magnitude = samples?.length
          ? clamp(samples[Math.round(ratio * (samples.length - 1))] ?? 0)
          : value * envelope;
        return (
          <span
            key={i}
            style={
              {
                "--rt-height": active ? magnitude : 0,
                animationDelay: -((i * 0.159) % 1.2) + "s",
              } as CSSProperties
            }
          />
        );
      })}
    </div>
  );
}
export type AudioWaveformProps = VoicePresentation & {
  durationSeconds?: number;
  level?: number;
  active?: boolean;
  samples?: readonly number[];
};
export function AudioWaveform({
  demo: preview = false,
  level,
  active,
  samples,
  durationSeconds,
  ...appearance
}: AudioWaveformProps = {}) {
  const trUI = useKitCopy();
  const demo =
    preview &&
    active === undefined &&
    level === undefined &&
    samples === undefined;
  const [on, setOn] = useState(true),
    [example, setExample] = useState(0.65);
  const running = demo ? on : (active ?? (!!samples?.length || level != null));
  const missing = !demo && !samples?.length && level == null;
  const amplitude = running
    ? clamp(demo ? example : (level ?? samples?.at(-1) ?? 0))
    : 0;
  return (
    <Frame
      title={trUI("Amplitude")}
      demo={demo}
      icon={WaveIcon}
      {...appearance}
    >
      <div className="ck-rt-monitor">
        <div className="ck-rt-readout">
          <span>
            {trUI.label(running ? "Entrada ativa" : "Entrada inativa")}
          </span>
          <span>
            {trUI.label(
              missing ? "Sem amostras" : Math.round(amplitude * 100) + "%",
            )}
          </span>
        </div>
        {!missing && (
          <Bars
            level={amplitude}
            active={running}
            samples={samples}
            illustrative={demo}
          />
        )}
        {!!samples?.length &&
          durationSeconds != null &&
          Number.isFinite(durationSeconds) &&
          durationSeconds > 0 && (
            <small className="ck-rt-readout">
              <span>
                −{durationSeconds} {trUI("s")}
              </span>
              <span>{trUI("Agora")}</span>
            </small>
          )}
      </div>
      {demo && (
        <label className="ck-rt-gain">
          {trUI("Intensidade")}
          <input
            type="range"
            aria-label={trUI("Intensidade")}
            min={0}
            max={1}
            step={0.01}
            value={example}
            aria-valuetext={trUI.label(Math.round(example * 100) + "%")}
            style={{ "--rt-fill": example * 100 + "%" } as CSSProperties}
            disabled={!on}
            onChange={(event) => setExample(event.currentTarget.valueAsNumber)}
          />
        </label>
      )}
      {demo && (
        <button type="button" onClick={() => setOn(!on)}>
          {on ? <Pause size={15} /> : <Play size={15} />}
          {trUI.label(on ? "Desligar entrada" : "Ativar entrada")}
        </button>
      )}
    </Frame>
  );
}

type Controls = VoicePresentation & {
  status?: Status;
  onStart?: Action;
  onMute?: (muted: boolean) => void | Promise<void>;
  onEnd?: Action;
};
function MicButtons({
  status,
  onStart,
  onMute,
  onEnd,
  startLabel = "Ativar microfone",
  secondaryStart = false,
}: Controls & {
  status: Status;
  startLabel?: string;
  secondaryStart?: boolean;
}) {
  const trUI = useKitCopy();
  const [error, setError] = useState(""),
    [busy, setBusy] = useState(false),
    [ending, setEnding] = useState(false);
  const endingLock = useRef(false);
  const end = async () => {
    if (!onEnd || endingLock.current) return;
    endingLock.current = true;
    setEnding(true);
    try {
      await call(onEnd, "encerrar");
    } finally {
      endingLock.current = false;
      setEnding(false);
    }
  };
  const call = async (fn: Action, action: string) => {
    setError("");
    setBusy(true);
    try {
      await fn();
    } catch {
      setError("Não foi possível " + action + ".");
    } finally {
      setBusy(false);
    }
  };
  const muted = status === "muted";
  return (
    <>
      <div className="ck-rt-actions">
        {status === "off" || status === "error" ? (
          onStart && (
            <button
              type="button"
              className={secondaryStart ? "ck-rt-retry" : "ck-rt-primary"}
              disabled={busy}
              onClick={() => void call(onStart, "ativar o microfone")}
            >
              <Mic size={16} />
              {trUI.sample(startLabel)}
            </button>
          )
        ) : (
          <>
            {status !== "connecting" && onMute && (
              <button
                type="button"
                className="ck-rt-mute"
                disabled={busy}
                data-muted={muted}
                onClick={() =>
                  void call(
                    () => onMute(!muted),
                    muted ? "reativar o microfone" : "silenciar o microfone",
                  )
                }
              >
                {muted ? <Mic size={16} /> : <MicOff size={16} />}
                {trUI.label(muted ? "Reativar" : "Silenciar")}
              </button>
            )}
            {onEnd && (
              <button
                type="button"
                className="ck-rt-end"
                disabled={ending}
                onClick={() => void end()}
              >
                <PhoneOff size={16} />
                {trUI.label(
                  status === "connecting" ? "Cancelar conexão" : "Encerrar voz",
                )}
              </button>
            )}
          </>
        )}
      </div>
      {error && (
        <small role="alert">
          {trUI.sample(error)} {trUI("Último estado confirmado ·")}{" "}
          {trUI.sample(labels[status])}
        </small>
      )}
    </>
  );
}
export function MicrophoneControl(props: Controls = {}) {
  const trUI = useKitCopy();
  const [sample, set] = useState<Status>("off");
  const demo =
    props.demo === true &&
    props.status === undefined &&
    !props.onStart &&
    !props.onEnd &&
    !props.onMute;
  const current = demo ? sample : (props.status ?? "off");
  return (
    <Frame
      title={trUI("Microfone")}
      icon={Mic}
      demo={demo}
      variant={props.variant}
      className={props.className}
    >
      <div className="ck-rt-channel">
        <VoiceStatus status={current} microphone />
        {demo ? (
          <MicButtons
            status={sample}
            startLabel="Simular microfone"
            onStart={() => set("listening")}
            onMute={(muted) => set(muted ? "muted" : "listening")}
            onEnd={() => set("off")}
          />
        ) : (
          <MicButtons {...props} status={current} />
        )}
      </div>
    </Frame>
  );
}
export type TranscriptSegment = {
  id: string;
  text: string;
  speaker?: string;
  final: boolean;
};
const sampleTranscript: TranscriptSegment[] = [
  {
    id: "one",
    text: "Quais decisões ficaram abertas?",
    speaker: "Você",
    final: true,
  },
  { id: "two", text: "Faltou combinar…", speaker: "Agente", final: false },
];
export function LiveTranscript({
  demo: preview = false,
  segments,
  ...appearance
}: VoicePresentation & { segments?: readonly TranscriptSegment[] } = {}) {
  const trUI = useKitCopy();
  const [done, set] = useState(false);
  const log = useRef<HTMLDivElement>(null);
  const following = useRef(true);
  const [unread, count] = useState(0);
  const previous = useRef(new Set<string>());
  const rows = new Map<string, TranscriptSegment>();
  const demo = preview && segments === undefined;
  const items =
    segments ??
    (!demo
      ? []
      : done
        ? [
            ...sampleTranscript,
            {
              id: "two",
              text: "Faltou combinar a data da revisão.",
              speaker: "Agente",
              final: true,
            },
          ]
        : sampleTranscript);
  for (const segment of items) {
    if (!rows.get(segment.id)?.final || segment.final)
      rows.set(segment.id, segment);
  }
  function latest() {
    if (log.current) log.current.scrollTop = log.current.scrollHeight;
    following.current = true;
    count(0);
  }
  useLayoutEffect(() => {
    const added = [...rows.keys()].filter(
      (id) => !previous.current.has(id),
    ).length;
    previous.current = new Set(rows.keys());
    if (following.current || !rows.size || added === rows.size) latest();
    else if (added) count((n) => n + added);
  }, [items]);
  return (
    <Frame
      title={trUI("Transcrição ao vivo")}
      icon={Captions}
      demo={demo}
      {...appearance}
    >
      <div
        ref={log}
        onScroll={(e) => {
          const el = e.currentTarget;
          following.current =
            el.scrollHeight - el.scrollTop - el.clientHeight < 8;
          if (following.current) count(0);
        }}
        className="ck-rt-transcript"
        role="log"
        aria-label={trUI("Falas")}
        aria-relevant="additions text"
      >
        {Array.from(rows.values()).map((s) => (
          <div key={s.id} data-partial={!s.final}>
            <small>
              {trUI.sample(s.speaker ?? "Áudio")}
              {!s.final && <span>{trUI("parcial")}</span>}
            </small>
            <p>{trUI.sample(s.text)}</p>
          </div>
        ))}
        {!rows.size && <small>{trUI("Aguardando a primeira fala.")}</small>}
      </div>
      {unread > 0 && (
        <button type="button" onClick={latest}>
          {trUI("Ir à última fala · +")}
          {unread}
        </button>
      )}
      {demo && (
        <button type="button" onClick={() => set(!done)}>
          <Captions size={16} />
          {trUI.label(done ? "Repetir exemplo" : "Finalizar frase")}
        </button>
      )}
    </Frame>
  );
}
function VoiceStatus({
  status,
  microphone,
  level,
}: {
  status: Status;
  microphone?: boolean;
  level?: number;
}) {
  const trUI = useKitCopy();
  const Icon = microphone && status === "off" ? MicOff : symbols[status];
  return (
    <div className="ck-rt-activity" data-voice={status} role="status">
      {microphone ? (
        <span className="ck-rt-input" aria-hidden>
          <Icon size={18} />
        </span>
      ) : (
        <Icon aria-hidden size={17} />
      )}
      {trUI.label(
        microphone && status === "off" ? "Microfone inativo" : labels[status],
      )}
      {level !== undefined &&
        (status === "listening" || status === "speaking") && (
          <span className="ck-rt-mini" aria-hidden>
            {[0, 1, 2, 3, 4].map((i) => (
              <i
                key={i}
                style={{
                  transform:
                    "scaleY(" +
                    (2 + clamp(level) * (16 - 4 * Math.abs(2 - i))) / 18 +
                    ")",
                }}
              />
            ))}
          </span>
        )}
    </div>
  );
}
export function VoiceActivityIndicator({
  demo: preview = false,
  status,
  level,
  ...appearance
}: VoicePresentation & { status?: Status; level?: number } = {}) {
  const trUI = useKitCopy();
  const [sample, set] = useState<Status>("listening");
  const demo = preview && !status && level == null;
  return (
    <Frame title={trUI("Atividade de voz")} demo={demo} {...appearance}>
      <div className="ck-rt-channel">
        <VoiceStatus level={level} status={status ?? (demo ? sample : "off")} />
        {demo && (
          <ChoicePicker
            title={trUI("Simular estado de voz")}
            renderTrigger={() => (
              <>
                <AudioLines size={16} />
                {trUI("Simular estado")}
              </>
            )}
            glyph={AudioLines}
            fallback={states}
            value={sample}
            placeholder={trUI("Buscar estado…")}
            onSelect={(id) => set(id as Status)}
          />
        )}
      </div>
    </Frame>
  );
}
export function InterruptionControl({
  demo: preview = false,
  speaking,
  onInterrupt,
  ...appearance
}: VoicePresentation & { speaking?: boolean; onInterrupt?: Action } = {}) {
  const trUI = useKitCopy();
  const demo = preview && speaking === undefined && !onInterrupt;
  const [sample, set] = useState(true),
    [busy, pending] = useState(false),
    [error, fail] = useState(false);
  const active = demo ? sample : speaking === true;
  async function act() {
    if (demo) {
      set(!sample);
      return;
    }
    if (!active || !onInterrupt) return;
    pending(true);
    fail(false);
    try {
      await onInterrupt();
    } catch {
      fail(true);
    } finally {
      pending(false);
    }
  }
  return (
    <Frame
      title={trUI("Resposta em áudio")}
      icon={Volume2}
      demo={demo}
      {...appearance}
    >
      {appearance.variant !== "inline" && (
        <>
          {demo && (
            <div className="ck-rt-output" data-speaking={active}>
              <Volume2 aria-hidden size={19} />
              <Bars level={0.7} active={active} illustrative output />
            </div>
          )}
          <small role="status">
            {trUI.label(
              active
                ? "Interromper a fala mantém o trabalho em andamento."
                : demo
                  ? "Fala interrompida. A tarefa continua em andamento."
                  : "Sem resposta em áudio no momento.",
            )}
          </small>
        </>
      )}
      <button
        type="button"
        className="ck-rt-interrupt"
        disabled={busy || (!demo && (!active || !onInterrupt))}
        onClick={() => void act()}
      >
        {active ? <Square size={14} /> : <Volume2 size={16} />}
        {trUI.label(
          busy
            ? "Interrompendo…"
            : active
              ? "Interromper fala"
              : demo
                ? "Repetir fala"
                : "Sem fala em curso",
        )}
      </button>
      {error && (
        <small role="alert">
          {trUI("Não foi possível interromper o áudio.")}
        </small>
      )}
    </Frame>
  );
}

export type VoicePanelProps = VoicePresentation & {
  inputName?: string;
  onSelectInput?: () => void;
  renderVisualizer?: (state: VoiceState, level: number) => ReactNode;
  children?: ReactNode;
  adapter?: VoiceAdapter;
  sessionOwned?: boolean;
  scope?: Scope;
  onText?: () => void;
  canInterrupt?: boolean;
};
function errorText(error: unknown, hasText: boolean) {
  if (error instanceof Error && error.name === "NotAllowedError")
    return hasText
      ? "Permissão negada. Você pode continuar por texto."
      : "Permissão negada. Verifique o acesso ao microfone.";
  if (error instanceof Error && error.name === "NotFoundError")
    return "Nenhum microfone encontrado.";
  return "Áudio indisponível. Confira o dispositivo e a conexão.";
}
function VoiceSession({
  demo: preview = false,
  sessionOwned,
  adapter,
  scope,
  onText,
  canInterrupt,
  renderVisualizer,
  inputName,
  onSelectInput,
  children,
  variant,
  className,
}: VoicePanelProps) {
  const trUI = useKitCopy();
  const demo =
    preview && (!adapter || adapter.id === "companion-voice-fixture");
  const local = adapter?.id === "companion-local-microphone";
  const [state, set] = useState<VoiceState>(off);
  const [error, fail] = useState("");
  const [textMode, showText] = useState(false);
  const [draft, write] = useState("");
  const [levels, meter] = useState<number[]>([]);
  const level = state.status === "listening" ? (levels.at(-1) ?? 0) : 0;
  const [support, setSupport] = useState<
    "unknown" | "supported" | "unsupported"
  >("unknown");
  const owner = useRef<AbortController | null>(null);
  const { tenantId, workspaceId, sessionId } = scope ?? {};
  useEffect(() => {
    if (!adapter) return;
    set(off);
    meter([]);
    fail("");
    setSupport("unknown");
    if (!sessionId) {
      setSupport("unsupported");
      return;
    }
    let live = true;
    const unsub = adapter.subscribe((next) => {
      if (live) {
        set(next);
        if (next.status !== "listening") meter([]);
      }
    });
    const unsubscribeLevel = (
      adapter as Partial<MeteredVoiceAdapter>
    ).subscribeLevel?.((value) => {
      if (live)
        meter((history) => [...history.slice(1 - barCount), clamp(value)]);
    });
    void adapter
      .capabilities({ tenantId, workspaceId, sessionId })
      .then((caps) => {
        if (live) setSupport(caps.voice?.support ?? "unsupported");
      })
      .catch(() => {
        if (live) setSupport("unsupported");
      });
    return () => {
      live = false;
      unsub();
      unsubscribeLevel?.();
      const ctrl = owner.current;
      owner.current = null;
      if (ctrl && !sessionOwned) {
        ctrl.abort();
        void adapter.disconnect().catch(() => {});
      }
    };
  }, [adapter, tenantId, workspaceId, sessionId, sessionOwned]);
  const start = async () => {
    fail("");
    if (!adapter) {
      set({ status: "listening" });
      return;
    }
    if (!scope?.sessionId || support !== "supported") return;
    const ctrl = new AbortController();
    owner.current?.abort();
    owner.current = ctrl;
    set({ status: "connecting" });
    try {
      await adapter.connect(scope, ctrl.signal);
    } catch (error) {
      if (owner.current !== ctrl || ctrl.signal.aborted) return;
      owner.current = null;
      ctrl.abort();
      set({ status: "error" });
      fail(errorText(error, !!onText || demo));
    }
  };
  const end = async () => {
    fail("");
    if (!adapter) {
      set(off);
      return;
    }
    const token = owner.current;
    token?.abort();
    await adapter.disconnect();
    if (owner.current === token) owner.current = null;
  };
  const mute = async (muted: boolean) => {
    if (adapter) await adapter.setMuted(muted);
    else set({ status: muted ? "muted" : "listening" });
  };
  const enabled = adapter ? support === "supported" : demo;
  const fixture = adapter as
    (VoiceAdapter & { simulateReply?: Action }) | undefined;
  const simulate = async () => {
    if (!adapter)
      set({
        status: "speaking",
        transcript: "Encontrei três decisões nas atas.",
      });
    else {
      try {
        await fixture?.simulateReply?.();
      } catch {
        fail("Não foi possível simular a resposta.");
      }
    }
  };
  const listening = state.status === "listening";
  const speaking = state.status === "speaking";
  const canRead =
    demo ||
    local ||
    !!(adapter as Partial<MeteredVoiceAdapter>)?.subscribeLevel;
  const history =
    levels.length < barCount
      ? [...new Array<number>(barCount - levels.length).fill(0), ...levels]
      : levels;
  const privacy = demo
    ? "Simulação sem acesso ao microfone."
    : local
      ? "Microfone local, sem envio nem transcrição."
      : "Ao conectar, o serviço de voz do aplicativo poderá acessar seu áudio.";
  const preferText = state.status === "error" && (demo || !!onText);
  const textAction = (onText || preferText) && (
    <button
      type="button"
      className={preferText ? "ck-rt-text ck-rt-primary" : "ck-rt-text"}
      onClick={async () => {
        try {
          if (
            adapter &&
            (owner.current ||
              (state.status !== "off" && state.status !== "error"))
          )
            await end();
          if (demo) {
            set(off);
            fail("");
          }
          if (demo && !onText) showText(true);
          onText?.();
        } catch {
          fail("Não foi possível encerrar o áudio. Tente novamente.");
        }
      }}
    >
      <MessageSquare size={15} />
      {trUI("Continuar por texto")}
    </button>
  );
  if (textMode && demo && !onText)
    return (
      <Frame
        title={trUI("Continuar por texto")}
        icon={MessageSquare}
        demo
        variant={variant}
        className={className}
      >
        <label className="ck-rt-compose">
          {trUI("Instrução")}
          <textarea
            autoFocus
            rows={3}
            placeholder={trUI("Escreva sua mensagem…")}
            value={draft}
            onChange={(event) => write(event.currentTarget.value)}
          />
        </label>
        <small>
          {trUI("O rascunho fica nesta demonstração. Nenhum dado é enviado.")}
        </small>
        <button type="button" onClick={() => showText(false)}>
          <Headphones size={16} />
          {trUI("Voltar à voz")}
        </button>
      </Frame>
    );
  return (
    <Frame
      title={trUI.label(local ? "Microfone local" : "Conversa por voz")}
      demo={demo}
      icon={Headphones}
      variant={variant}
      className={"ck-rt-panel " + (className ?? "")}
    >
      {(inputName || onSelectInput || local) && (
        <div className="ck-rt-channel">
          <small>
            {trUI.sample(
              inputName ||
                (adapter as { inputName?: string })?.inputName ||
                "Microfone do sistema",
            )}
          </small>
          {onSelectInput && (
            <button type="button" onClick={onSelectInput}>
              {trUI("Trocar entrada")}
            </button>
          )}
        </div>
      )}
      <div
        className="ck-rt-scene"
        data-voice={state.status}
        data-visualizer={!!renderVisualizer}
      >
        {renderVisualizer ? (
          <>
            {trUI.sample(renderVisualizer(state, level))}
            <span role="status">{trUI.sample(labels[state.status])}</span>
          </>
        ) : (
          <Orb status={state.status} level={level} size={184} />
        )}
        {canRead && !renderVisualizer && (
          <Bars
            level={demo ? 0.73 : level}
            active={listening || (demo && speaking)}
            output={demo && speaking}
            samples={demo ? undefined : history}
            illustrative={demo}
          />
        )}
      </div>
      {(error || state.status === "error") && (
        <small role="alert">
          {trUI.sample(
            error ||
              "A entrada foi interrompida. Verifique o dispositivo e tente novamente.",
          )}
        </small>
      )}
      <div className="ck-rt-toolbar">
        {preferText && textAction}
        <MicButtons
          secondaryStart={preferText}
          status={state.status}
          onStart={enabled ? start : undefined}
          onMute={enabled ? mute : undefined}
          onEnd={end}
          startLabel={
            state.status === "error"
              ? "Tentar voz novamente"
              : demo
                ? "Simular chamada"
                : local
                  ? "Ativar microfone local"
                  : "Conectar microfone"
          }
        />
        {demo && listening && (!adapter || fixture?.simulateReply) && (
          <button
            type="button"
            className="ck-rt-reply"
            onClick={() => void simulate()}
          >
            <Volume2 size={16} />
            {trUI("Simular resposta")}
          </button>
        )}
        {demo && state.status === "off" && (
          <button
            type="button"
            className="ck-rt-refuse"
            onClick={() => {
              set({ status: "error" });
              fail(
                "Permissão negada na simulação. Você pode continuar por texto.",
              );
            }}
          >
            <MicOff size={16} />
            {trUI("Simular recusa")}
          </button>
        )}
        {speaking && (demo || (canInterrupt && enabled)) && (
          <InterruptionControl
            variant="inline"
            speaking
            onInterrupt={() =>
              adapter ? adapter.interrupt() : set({ status: "listening" })
            }
          />
        )}
      </div>
      {state.transcript && (
        <p className="ck-rt-caption" aria-live="polite">
          <Captions size={16} aria-hidden />
          {trUI.sample(state.transcript)}
        </p>
      )}
      {!enabled && (
        <small role="status">
          {trUI.label(
            adapter && support === "unknown"
              ? "Verificando disponibilidade…"
              : "Voz não habilitada para a sessão atual.",
          )}
        </small>
      )}
      {children}
      <div className="ck-rt-privacy">
        {(demo || adapter) && (
          <small>
            <ShieldCheck size={15} aria-hidden />
            {trUI.sample(privacy)}
          </small>
        )}
        {!preferText && textAction}
      </div>
    </Frame>
  );
}
export function LiveVoicePanel(props: VoicePanelProps = {}) {
  return (
    <VoiceSession
      key={JSON.stringify([
        props.demo === true,
        props.adapter?.id,
        props.scope?.tenantId,
        props.scope?.workspaceId,
        props.scope?.sessionId,
      ])}
      {...props}
    />
  );
}

type ScreenProps = VoicePresentation & {
  surfaceName?: string;
  enabled?: boolean;
  onStream?: (stream: MediaStream | null) => void;
};
export function ScreenSharing({
  demo: preview = false,
  enabled,
  surfaceName,
  onStream,
  ...appearance
}: ScreenProps = {}) {
  const trUI = useKitCopy();
  const demo = preview && enabled === undefined && !onStream;
  const [active, set] = useState(false),
    [busy, pending] = useState(false),
    [error, fail] = useState("");
  const [source, nameSource] = useState("");
  const stream = useRef<MediaStream | null>(null),
    token = useRef(0);
  const handler = useRef(onStream);
  useEffect(() => {
    handler.current = onStream;
  }, [onStream]);
  const allowed = enabled === true && !!onStream;
  function release() {
    token.current++;
    const prior = stream.current;
    stream.current = null;
    if (prior) {
      stopTracks(prior);
      handler.current?.(null);
    }
  }
  useEffect(() => {
    set(false);
    pending(false);
    fail("");
    return release;
  }, [allowed, demo]);
  function stop() {
    set(false);
    pending(false);
    release();
  }
  async function start() {
    fail("");
    if (demo) {
      set(true);
      return;
    }
    if (!allowed || stream.current) return;
    const request = ++token.current;
    pending(true);
    try {
      if (!navigator.mediaDevices?.getDisplayMedia)
        throw new Error("unsupported");
      const video = await navigator.mediaDevices.getDisplayMedia({
        video: true,
        audio: false,
      });
      if (request !== token.current) {
        stopTracks(video);
        return;
      }
      stream.current = video;
      const track = video.getVideoTracks()[0];
      if (!track || track.readyState === "ended") {
        stop();
        return;
      }
      const kind = track.getSettings?.().displaySurface;
      const label =
        kind === "browser"
          ? "Aba"
          : kind === "window"
            ? "Janela"
            : kind === "monitor"
              ? "Tela"
              : "Fonte de vídeo";
      nameSource([label, track.label].filter(Boolean).join(" · "));
      track.addEventListener(
        "ended",
        () => {
          if (request === token.current) stop();
        },
        { once: true },
      );
      set(true);
      handler.current?.(video);
    } catch {
      if (request !== token.current) return;
      fail("Captura não iniciada. Confira a permissão do navegador.");
      stop();
    } finally {
      if (request === token.current) pending(false);
    }
  }
  return (
    <Frame
      title={trUI("Compartilhar tela")}
      icon={MonitorUp}
      demo={demo}
      {...appearance}
    >
      <div className="ck-rt-share" data-live={active}>
        <div className="ck-rt-display" aria-hidden="true">
          <i />
          <i />
          <i />
          {active ? <MonitorUp size={21} /> : <ShieldCheck size={21} />}
        </div>
        <div>
          <strong role="status">
            {trUI.label(
              active
                ? "Compartilhamento ativo"
                : busy
                  ? "Escolha a fonte"
                  : "Tela privada",
            )}
          </strong>
          <small>
            {trUI.label(
              active
                ? demo
                  ? "Janela de exemplo · sem captura"
                  : (surfaceName || source) + " · Somente vídeo, sem áudio."
                : demo
                  ? "A prévia não acessa a tela."
                  : allowed
                    ? "Somente a tela escolhida será entregue ao aplicativo, sem áudio."
                    : "Compartilhamento indisponível nesta sessão.",
            )}
          </small>
        </div>
      </div>
      {(demo || allowed) && (
        <button
          type="button"
          className={active ? "ck-rt-end" : "ck-rt-primary"}
          onClick={() => (active || busy ? stop() : void start())}
        >
          {active ? <Square size={14} /> : <MonitorUp size={16} />}
          {trUI.label(
            active
              ? "Parar compartilhamento"
              : busy
                ? "Cancelar pedido"
                : demo
                  ? "Simular compartilhamento"
                  : "Escolher tela ou janela",
          )}
        </button>
      )}
      {error && <small role="alert">{trUI.sample(error)}</small>}
    </Frame>
  );
}
