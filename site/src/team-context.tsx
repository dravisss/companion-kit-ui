import { useKitCopy } from "@companion-kit/react";
import { useState } from "react";
import {
  ArrowUpRight,
  CheckCircle2,
  CircleX,
  GitBranch,
  MessageCircle,
  ScanText,
  FilePenLine,
  ChevronDown,
} from "lucide-react";
import "./team-context.css";

export function TidePrint() {
  const trUI = useKitCopy();
  return (
    <svg
      className="tc-print"
      viewBox="0 0 420 155"
      role="img"
      aria-label={trUI("Barco em maré baixa diante das ilhas ao amanhecer")}
    >
      <rect width="420" height="155" fill="#e5e7d8" />
      <circle cx="300" cy="63" r="37" fill="#dc532c" />
      <path
        d="M0 52L58 70 87 63 125 75 160 68 238 87 311 84 382 48 420 41V108H0"
        fill="#99ada2"
      />
      <path
        d="M0 41L32 43 61 58 105 76 140 78 156 83 192 92 307 91 341 82 376 79 420 64V108H0"
        fill="#426a64"
      />
      <path d="M0 87L420 95V155H0" fill="#dce1cf" />
      {Array.from({ length: 48 }, (_, i) => (
        <path
          key={i}
          d={
            "M" +
            (((i * 73) % 430) - 30) +
            " " +
            (97 + ((i * 17) % 58)) +
            "l" +
            (15 + ((i * 37) % 94)) +
            " " +
            ((i % 3) - 1)
          }
          stroke={i % 5 === 0 ? "#fff9da" : "#52766f"}
          strokeWidth={i % 4 === 0 ? 1.8 : 0.85}
        />
      ))}
      <g fill="#173e39">
        <path d="M89 101Q160 119 234 99L207 118 110 117Z" />
        <path d="M143 110V86L176 87 188 110ZM128 85L141 80 184 82 190 87Z" />
        <path d="M159 83V28H161V84ZM120 109L158 27 130 94Z" />
        <path d="M163 29L190 36 163 40Z" fill="#b63919" />
        <path d="M0 146L101 137 142 144 303 150 381 137 420 132V155H0" />
        <path d="M149 90H160V98H149ZM164 90H175L179 98H164Z" fill="#ede8d4" />
      </g>
      <path d="M160 29L214 103M159 56L93 103" stroke="#173e39" fill="none" />
      <path
        d="M216 37q7 0 9 4 5-6 13-7M245 24q5 0 7 3 5-5 10-5M50 25q8-1 13 6 7-7 15-7"
        stroke="#173e39"
        strokeWidth="1.7"
        fill="none"
      />
    </svg>
  );
}
type Props = {
  launch: boolean;
  selection: number;
  select: (n: number) => void;
  copy: string;
  edit: (s: string) => void;
  destination: string;
  ask: (question: string) => void;
  sent?: string;
};
export const checks = [
  "Entrada sem rede",
  "Restaurar sessão",
  "Sincronizar conta",
  "Atualizar cadastro",
];
export const findings = [
  "A tela de entrada aguarda uma conexão sem oferecer nova tentativa.",
  "Ao reabrir o Atlas, a sessão salva não é recuperada.",
  "As mudanças locais chegam ao servidor na reconexão.",
  "O novo nome se mantém após reabrir o app.",
];
export const notes = [
  "Às 6h40, quatro famílias saíram de barco na maré baixa.",
  "Duas entrevistas gravadas. As famílias não autorizaram a identificação.",
];
export function TeamContext({
  launch,
  selection,
  select,
  copy,
  edit,
  destination,
  ask,
  sent,
}: Props) {
  const trUI = useKitCopy();
  const [details, show] = useState(false);
  return (
    <section
      className="tc"
      aria-label={trUI.label(launch ? "Painel da versão" : "Editor da matéria")}
    >
      {launch ? (
        <>
          <div className="tc-kicker">
            <GitBranch size={14} /> {trUI("release/2.4")}{" "}
            <span>{trUI("Android 14")}</span>
          </div>
          <h2>{trUI("Validação da versão")}</h2>
          <div className="tc-score">
            <strong>
              18<small> / 20</small>
            </strong>
            <span>
              {trUI("2 falhas bloqueiam")}
              <br />
              {trUI("o lançamento")}
            </span>
          </div>
          <div className="tc-bars" aria-hidden>
            {Array.from({ length: 20 }, (_, i) => (
              <i key={i} />
            ))}
          </div>
          <div className="tc-label">{trUI("Execução · #248")}</div>
          {checks.slice(0, details ? 4 : 2).map((c, i) => (
            <div key={c}>
              <button
                className="tc-test"
                aria-expanded={selection === i}
                onClick={() => select(i === selection ? -1 : i)}
              >
                {i < 2 ? <CircleX size={16} /> : <CheckCircle2 size={16} />} {c}
                <ChevronDown size={15} />
              </button>
              {selection === i && (
                <div className="tc-finding">
                  <p>{trUI.sample(findings[i])}</p>
                  <button
                    className="tc-link"
                    onClick={() =>
                      ask("Como validar “" + c + "” no Android 14?")
                    }
                  >
                    <MessageCircle size={14} />
                    {trUI("Perguntar a")} {trUI.sample(destination)}
                  </button>
                </div>
              )}
            </div>
          ))}
          <button className="tc-link" onClick={() => show(!details)}>
            {trUI.label(
              details ? "Ocultar exemplos aprovados" : "Ver exemplos aprovados",
            )}
            <ChevronDown size={14} />
          </button>
          <div className="tc-label">{trUI("Decisão da equipe")}</div>
          <p>
            {trUI.sample(
              sent ||
                "Aguardando revisão. Os dois casos precisam passar antes da liberação.",
            )}
          </p>
        </>
      ) : (
        <>
          <div className="tc-kicker">
            <span>{trUI("Caderno de campo")}</span>
            <span>{trUI("Ed. 08")}</span>
          </div>
          <h2>{trUI("Antes que a maré suba")}</h2>
          <TidePrint />
          <label className="tc-label" htmlFor="tc-lead">
            <FilePenLine size={14} /> {trUI("Abertura · edição local")}
          </label>
          <textarea
            id="tc-lead"
            rows={2}
            value={copy}
            onChange={(e) => edit(e.target.value)}
          />
          <button
            className="tc-link"
            onClick={() =>
              ask("Revise esta abertura sem identificar as famílias: " + copy)
            }
          >
            <MessageCircle size={14} />
            {trUI("Revisar com")} {trUI.sample(destination)}
          </button>
          <div className="tc-label">
            <ScanText size={14} />
            {trUI("Fontes")}
          </div>
          {notes.map((n, i) => (
            <button
              key={n}
              className="tc-source"
              aria-pressed={selection === i}
              onClick={() => select(i === selection ? -1 : i)}
            >
              <strong>
                {trUI.label(i ? "Consentimento" : "Diário de bordo")}
                <ArrowUpRight size={14} />
              </strong>
              {n}
            </button>
          ))}
          {sent && (
            <p className="tc-sent">
              {trUI("Enviado ao canal ·")} {trUI.sample(sent)}
            </p>
          )}
        </>
      )}
    </section>
  );
}
