"use client";
import { useKitCopy } from "./locale";

import {
  useId,
  useState,
  useRef,
  useLayoutEffect,
  type CSSProperties,
} from "react";
import * as Popover from "@radix-ui/react-popover";
import { ChevronDown, CircleHelp, Layers, X } from "lucide-react";
import "./context-meter.css";

export type ContextPart = {
  id: string;
  label: string;
  tokens: number | null;
  color?: string;
};
export interface ContextMeterProps {
  demo?: boolean;
  onReview?: () => void;
  presentation?: "ring" | "bar" | "compact";
  /** Counts supplied by the application. Pass null explicitly when the provider omits usage. */
  used?: number | null;
  limit?: number | null;
  parts?: readonly ContextPart[];
  estimated?: boolean;
  label?: string;
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
  className?: string;
}
const demoParts: ContextPart[] = [
  { id: "history", label: "Conversa", tokens: 29600 },
  { id: "files", label: "Arquivos e referências", tokens: 14560 },
  { id: "instructions", label: "Instruções", tokens: 5120 },
  { id: "tools", label: "Ferramentas", tokens: 1920 },
];
const palette = [
  "var(--cm-accent)",
  "#a28bc8",
  "#d09c50",
  "#599da4",
  "#c77364",
];
const count = (value: unknown): value is number =>
  typeof value === "number" && Number.isSafeInteger(value) && value >= 0;

function Dial({ ratio }: { ratio: number | null }) {
  return (
    <svg
      className="ck-cm-ring"
      viewBox="0 0 48 48"
      aria-hidden="true"
      fill="none"
    >
      <circle cx="24" cy="24" r="20" stroke="var(--cm-line)" strokeWidth="5" />
      {ratio !== null && ratio > 0 && (
        <circle
          cx="24"
          cy="24"
          r="20"
          stroke="var(--cm-tone)"
          pathLength="100"
          strokeDasharray={Math.min(100, ratio * 100) + " 100"}
          strokeWidth="5"
          strokeLinecap="round"
          transform="rotate(-90 24 24)"
        />
      )}
    </svg>
  );
}
export function ContextMeter(props: ContextMeterProps = {}) {
  const trUI = useKitCopy();
  const format = (value: number) => value.toLocaleString(trUI.language);
  const display = (value: unknown) => (count(value) ? format(value) : "—");
  const {
    presentation = "bar",
    used,
    limit,
    parts,
    estimated = false,
    label = "Janela de contexto",
    open,
    onOpenChange,
    className = "",
  } = props;
  // Supplying a usage property, including undefined, opts out of sample data.
  const sample =
    props.demo === true &&
    !["used", "limit", "parts", "estimated"].some((key) =>
      Object.hasOwn(props, key),
    );
  const amount = sample ? 51200 : count(used) ? used : null;
  const capacity = sample ? 128000 : count(limit) && limit > 0 ? limit : null;
  const rows = sample ? demoParts : (parts ?? []);
  const ratio = amount !== null && capacity !== null ? amount / capacity : null;
  const subtotal = rows.reduce(
    (sum, p) => sum + (count(p.tokens) ? p.tokens : 0),
    0,
  );
  const valid = amount !== null && subtotal <= amount;
  const percent =
    ratio === null
      ? "—"
      : ratio > 0 && ratio < 0.001
        ? trUI.language === "en"
          ? "< 0.1%"
          : "< 0,1%"
        : ratio < 1 && ratio > 0.999
          ? trUI.language === "en"
            ? "> 99.9%"
            : "> 99,9%"
          : (ratio * 100).toLocaleString(trUI.language, {
              maximumFractionDigits: 1,
            }) + "%";
  const usage =
    amount === null && capacity === null
      ? "Uso não informado"
      : amount === null
        ? trUI("Limite de ") + display(capacity) + " tokens"
        : capacity === null
          ? display(amount) + trUI(" tokens · limite desconhecido")
          : display(amount) + trUI(" de ") + display(capacity) + " tokens";
  const tag = sample ? "Simulação" : estimated ? "Estimativa" : "";
  const status =
    amount === null || capacity === null
      ? ""
      : amount > capacity
        ? format(amount - capacity) +
          trUI(
            amount - capacity === 1
              ? " token acima do limite"
              : " tokens acima do limite",
          )
        : format(capacity - amount) +
          trUI(capacity - amount === 1 ? " token livre" : " tokens livres");
  const [local, setOpen] = useState(false),
    [skin, setSkin] = useState<CSSProperties>({});
  const show = open ?? local;
  const id = useId();
  const trigger = useRef<HTMLButtonElement>(null);
  useLayoutEffect(() => {
    if (!show || !trigger.current) return;

    const style = getComputedStyle(trigger.current);
    const vars: Record<string, string> = {};
    for (const k of [
      "ink",
      "line",
      "panel",
      "soft",
      "accent",
      "muted",
      "font",
      "radius",
      "control-radius",
      "dark",
      "success",
      "warning",
      "elevation",
      "ease-out",
      "fast",
      "settle",
      "danger",
      "overlay-index",
    ]) {
      const key = "--ck-" + k;
      const v = style.getPropertyValue(key);
      if (v) vars[key] = v;
    }
    setSkin(vars as CSSProperties);
  }, [show]);
  // Place each strip on the same track. A change in usage moves its edges
  // without resizing adjacent strips or changing the text layout.
  const bands =
    valid && capacity
      ? rows.flatMap((part, i) =>
          count(part.tokens) && part.tokens > 0
            ? [
                {
                  id: "part-" + part.id,
                  size: part.tokens / capacity,
                  color: part.color ?? palette[i % palette.length],
                },
              ]
            : [],
        )
      : [];
  const remainder =
    ratio === null || !capacity ? 0 : ratio - (valid ? subtotal / capacity : 0);
  if (remainder > 0)
    bands.push({
      id: "rest",
      size: remainder,
      color: valid && subtotal ? "var(--cm-other)" : "var(--cm-tone)",
    });
  let edge = 0;
  const segments = (
    <span aria-hidden="true" className="ck-cm-rail">
      {bands.map((band) => {
        const start = edge;
        edge = Math.min(100, edge + band.size * 100);
        return (
          <i
            key={band.id}
            style={{
              clipPath: "inset(0 " + (100 - edge) + "% 0 " + start + "%)",
              backgroundColor: band.color,
            }}
          />
        );
      })}
    </span>
  );
  return (
    <Popover.Root
      open={show}
      onOpenChange={(value) => {
        if (open === undefined) setOpen(value);
        onOpenChange?.(value);
      }}
    >
      <Popover.Trigger
        type="button"
        className={"ck-cm ck-cm-trigger " + className}
        data-presentation={presentation}
        data-excess={ratio !== null && ratio > 1}
        aria-label={
          presentation === "compact"
            ? [
                (estimated ? "≈ " : "") + percent,
                sample ? trUI(tag) : "",
                trUI(label),
                estimated ? trUI("Estimativa") : "",
                trUI(usage),
              ]
                .filter(Boolean)
                .join(" ")
            : undefined
        }
        aria-description={trUI.label(status || undefined)}
        title={trUI.label(label + " · " + usage)}
        ref={trigger}
      >
        {presentation !== "bar" && <Dial ratio={ratio} />}
        {presentation === "compact" ? (
          <>
            <strong>
              {trUI.label(estimated ? "≈ " : "")}
              {percent}
            </strong>
            {sample && <small>{trUI.sample(tag)}</small>}
          </>
        ) : (
          <span className="ck-cm-main">
            <span className="ck-cm-title">
              <strong>{trUI.sample(label)}</strong>
              <b>
                {trUI.label(estimated ? "≈ " : "")}
                {percent}
              </b>
            </span>
            {presentation === "bar" && segments}
            <small>
              {tag && <>{trUI.sample(tag)} · </>}
              {trUI.sample(usage)}
            </small>
          </span>
        )}
        <ChevronDown className="ck-cm-more" size={15} aria-hidden />
      </Popover.Trigger>
      <Popover.Portal>
        <Popover.Content
          align="end"
          sideOffset={8}
          collisionPadding={12}
          aria-labelledby={id}
          style={skin}
          className="ck-cm ck-cm-detail"
          data-excess={ratio !== null && ratio > 1}
        >
          <div className="ck-cm-title">
            <Layers size={17} />
            <strong id={id}>{trUI.sample(label)}</strong>
            <Popover.Close
              type="button"
              aria-label={trUI("Fechar detalhes do contexto")}
            >
              <X size={16} />
            </Popover.Close>
          </div>
          <div className="ck-cm-summary">
            <Dial ratio={ratio} />
            <div>
              <b>
                {trUI.label(
                  ratio === null
                    ? "Sem percentual"
                    : (estimated ? "≈ " : "") + percent,
                )}
              </b>
              <small>{trUI.sample(usage)}</small>
            </div>
          </div>
          {ratio !== null && segments}
          {status && <div className="ck-cm-status">{trUI.sample(status)}</div>}
          {rows.length > 0 ? (
            <dl>
              {rows.map((p, i) => (
                <div key={p.id}>
                  <dt>
                    <i
                      style={{
                        backgroundColor: p.color ?? palette[i % palette.length],
                      }}
                    />
                    {trUI.sample(p.label)}
                  </dt>
                  <dd>{trUI.sample(display(p.tokens))}</dd>
                </div>
              ))}
              {valid && amount > subtotal && (
                <div>
                  <dt>
                    <i style={{ backgroundColor: "var(--cm-other)" }} />
                    {trUI("Sem classificação")}
                  </dt>
                  <dd>{trUI.sample(format(amount - subtotal))}</dd>
                </div>
              )}
            </dl>
          ) : (
            <small>{trUI("Composição não informada.")}</small>
          )}
          {amount !== null && subtotal > amount && (
            <small>
              {trUI(
                "A soma das partes excede o uso informado. Confira se há sobreposição.",
              )}
            </small>
          )}
          {(tag || ratio === null) && (
            <div className="ck-cm-info">
              <CircleHelp size={15} />
              {trUI.label(
                sample
                  ? "Simulação com dados de exemplo."
                  : estimated
                    ? "Contagens estimadas pelo aplicativo."
                    : "O aplicativo não informou o uso ou o limite de tokens.",
              )}
            </div>
          )}
          {props.onReview && (
            <Popover.Close type="button" onClick={props.onReview}>
              {trUI("Revisar contexto")}
            </Popover.Close>
          )}
        </Popover.Content>
      </Popover.Portal>
    </Popover.Root>
  );
}
