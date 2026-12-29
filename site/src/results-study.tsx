import { useKitCopy } from "@companion-kit/react";
import { useRef, useState } from "react";
import {
  CodePreview,
  SourcesPanel,
  type ResultPresentation,
  type ResultSource,
} from "@companion-kit/react";
import { Copy } from "lucide-react";

const code = [
  "const scope = { workspaceId, sessionId }",
  "const snapshot = await adapter.getSnapshot(scope)",
  "return snapshot.artifacts",
].join("\n");

export function CodeStudy(view: ResultPresentation) {
  const trUI = useKitCopy();
  const [range, choose] = useState("");
  const [drafts, change] = useState<Record<string, string>>({});
  const draft = drafts[range];
  const [copied, mark] = useState(false);
  const input = useRef<HTMLTextAreaElement>(null);
  return (
    <CodePreview
      {...view}
      language="TypeScript"
      content={code}
      onAskLines={({ start, end, text }) => {
        const key = start + "-" + end;
        choose(key);
        change((previous) =>
          previous[key] !== undefined
            ? previous
            : {
                ...previous,
                [key]:
                  "Como funciona " +
                  (start === end
                    ? "a linha " + start
                    : "o trecho das linhas " + start + " a " + end) +
                  "?\n\n" +
                  text,
              },
        );
        mark(false);
        requestAnimationFrame(() => input.current?.focus());
      }}
      actions={
        draft === undefined ? (
          <small>
            {trUI(
              "Escolha uma linha pelo número. Use Shift para estender a seleção.",
            )}
          </small>
        ) : (
          <div style={{ display: "grid", width: "100%", gap: 8 }}>
            <label>
              {trUI("Rascunho da pergunta")}
              <textarea
                ref={input}
                aria-label={trUI("Rascunho da pergunta")}
                value={draft}
                rows={5}
                style={{
                  display: "block",
                  resize: "vertical",
                  marginTop: 6,
                  width: "100%",
                  font: "inherit",
                  color: "inherit",
                  background: "var(--r-base)",
                  border: "1px solid var(--r-edge)",
                  borderRadius: 8,
                  padding: 10,
                }}
                onChange={(e) => {
                  const next = e.currentTarget.value;
                  change((previous) => ({ ...previous, [range]: next }));
                  mark(false);
                }}
              />
            </label>
            <button
              type="button"
              disabled={!draft.trim()}
              onClick={async () => {
                try {
                  await navigator.clipboard.writeText(draft);
                  mark(true);
                } catch {
                  input.current?.select();
                }
              }}
            >
              <Copy />
              {trUI.label(copied ? "Copiado" : "Copiar pergunta")}
            </button>
          </div>
        )
      }
    />
  );
}

const sources: ResultSource[] = [
  {
    id: "notes",
    citationId: "01",
    title: "Notas da reunião",
    claim: "A equipe adiou a decisão para quinta-feira.",
    excerpt: "Voltaremos à proposta na quinta, com as duas áreas presentes.",
    authorized: true,
  },
  { id: "private", authorized: false, title: "Fonte restrita" },
  {
    id: "interviews",
    citationId: "03",
    title: "Entrevistas com Operações",
    claim: "A espera chegou a três dias em Operações.",
    excerpt: "Na última rodada, passamos três dias esperando uma aprovação.",
    authorized: true,
  },
];
export function SourceStudy(view: ResultPresentation) {
  const trUI = useKitCopy();
  const [active, pick] = useState("");
  const claims = useRef(new Map<string, HTMLParagraphElement>());
  return (
    <SourcesPanel
      {...view}
      sources={sources}
      onReturnToClaim={(source) => {
        pick(source.id);
        const el = claims.current.get(source.id);
        el?.focus({ preventScroll: true });
        el?.scrollIntoView({ block: "nearest" });
      }}
      actions={
        <div style={{ width: "100%" }}>
          <small>{trUI("Trecho do relatório")}</small>
          {sources
            .filter((s) => s.authorized)
            .map((s) => (
              <p
                key={s.id}
                ref={(el) => {
                  if (el) claims.current.set(s.id, el);
                  else claims.current.delete(s.id);
                }}
                tabIndex={-1}
                style={{
                  lineHeight: 1.6,
                  padding: "4px 6px",
                  background: active === s.id ? "var(--r-tint)" : "transparent",
                  borderRadius: 5,
                }}
              >
                {trUI.sample(s.claim)} <sup>[{trUI.sample(s.citationId)}]</sup>
              </p>
            ))}
        </div>
      }
    />
  );
}
