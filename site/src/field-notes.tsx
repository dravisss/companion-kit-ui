import { useKitCopy } from "@companion-kit/react";
import { useCompanion } from "@companion-kit/react";
import { ArrowUpLeft, BookOpen, Check, Plus } from "lucide-react";
import "./field-notes.css";

const accounts = [
  {
    team: "Equipe Norte",
    time: "09:15",
    quote:
      "Quando a análise termina, o pedido fica parado até a única pessoa que aprova voltar.",
  },
  {
    team: "Equipe Sul",
    time: "14:30",
    quote:
      "Agora duas pessoas podem revisar. Quem está disponível assume o próximo pedido.",
  },
];
const source = (n: (typeof accounts)[number]) =>
  n.team + " — “" + n.quote + "”";

export function FieldNotes() {
  const trUI = useKitCopy();
  const c = useCompanion();
  return (
    <article className="field-notes" aria-label={trUI("Notas de campo")}>
      <header>
        <BookOpen size={17} /> {trUI("Caderno de campo")} <span>03 / 08</span>
      </header>
      <div className="field-copy">
        <svg viewBox="0 0 340 86" fill="none" aria-hidden="true">
          {Array.from({ length: 23 }, (_, i) => (
            <path
              key={i}
              d={`M-5 ${32 + i * 2} Q 55 ${-8 + i * 2.3} 109 ${28 + i * 2} T220 ${30 + i * 1.5} T345 ${27 + i * 2}`}
              stroke="currentColor"
              strokeWidth=".85"
            />
          ))}
          <circle
            cx="225"
            cy="26"
            r="20"
            fill="#c74c26"
            style={{ mixBlendMode: "multiply" }}
          />
        </svg>
        <h2>
          {trUI("O tempo entre")}
          <br />
          {trUI("duas decisões")}
        </h2>
        {accounts.map((a, i) => {
          const inserted = c.draft.includes(source(a));
          return (
            <section key={a.team}>
              <div>
                <b>{trUI.sample(a.team)}</b>
                <time>{trUI.sample(a.time)}</time>
              </div>
              <blockquote>“{trUI.sample(a.quote)}”</blockquote>
              <button
                type="button"
                disabled={inserted}
                aria-label={trUI.label(
                  (inserted ? "No rascunho · " : "Citar ") + a.team,
                )}
                onClick={() =>
                  c.setDraft([c.draft, source(a)].filter(Boolean).join("\n\n"))
                }
              >
                {inserted ? <Check size={14} /> : <ArrowUpLeft size={14} />}
                {trUI.label(inserted ? "No rascunho" : "Citar")}{" "}
                <span>{trUI.sample(a.team)}</span>
              </button>
            </section>
          );
        })}
      </div>
    </article>
  );
}
export function FieldPrompt() {
  const trUI = useKitCopy();
  const c = useCompanion();
  const cited = accounts.filter((a) => c.draft.includes(source(a)));
  const added = c.draft.includes("O que muda entre as equipes?");
  return (
    <div className="field-prompt">
      <span>
        <BookOpen size={15} /> {trUI("Entrevistas de campo")}
      </span>
      <strong>{trUI("Onde o pedido para?")}</strong>
      <p>
        {trUI.label(
          added
            ? "Revise o rascunho e envie quando quiser."
            : cited.length
              ? "Os trechos estão no rascunho. Acrescente sua pergunta antes de enviar."
              : "Compare os dois relatos ou escolha um trecho do caderno para começar.",
        )}
      </p>
      {c.draft.trim() ? (
        <button
          type="button"
          disabled={added}
          onClick={() =>
            c.setDraft(c.draft + "\n\nO que muda entre as equipes?")
          }
        >
          {added ? (
            <>
              <Check size={15} />
              {trUI("Pergunta incluída")}
            </>
          ) : (
            <>
              <Plus size={15} />
              {trUI("Incluir pergunta")}
            </>
          )}
        </button>
      ) : (
        <button
          type="button"
          onClick={() =>
            void c.dispatch({
              type: "sendMessage",
              text:
                "O que muda entre as equipes?\n\n" +
                accounts.map(source).join("\n\n"),
            })
          }
        >
          {trUI("Comparar relatos")}
        </button>
      )}
    </div>
  );
}
