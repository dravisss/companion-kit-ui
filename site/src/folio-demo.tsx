import { useKitCopy } from "@companion-kit/react";
import { useState } from "react";
import {
  ApprovalCard,
  CompanionTheme,
  ProceduralMascot,
  type CharacterId,
} from "@companion-kit/react";
import { ArrowUpRight, RotateCcw } from "lucide-react";

export function FolioDemo({
  character,
  name,
}: {
  character: CharacterId;
  name: string;
}) {
  const trUI = useKitCopy();
  const [atlas, change] = useState(false);
  const [attempt, repeat] = useState(0);
  const [decisions, decide] = useState<Record<string, "approved" | "rejected">>(
    {},
  );
  const id = atlas ? "lancamento" : "redacao";
  const decision = decisions[id];
  const approved = decision === "approved";
  const title = atlas ? "Atlas" : "Deriva";
  return (
    <section className="folio-demo" aria-labelledby="folio-demo-title">
      <div className="folio-demo-overview">
        <h2 id="folio-demo-title">{trUI("Uma decisão, dois aplicativos.")}</h2>
        <p>
          {trUI("Experimente o")}{" "}
          <a href="#approval-card">{trUI("Approval Card")}</a>{" "}
          {trUI(
            "em uma redação ou numa equipe de tecnologia. Sua escolha muda o que aparece no aplicativo.",
          )}
        </p>
        <div role="group" aria-label={trUI("Aplicativo de exemplo")}>
          <button onClick={() => change(false)} aria-pressed={!atlas}>
            {trUI("Deriva")}
          </button>
          <button onClick={() => change(true)} aria-pressed={atlas}>
            {trUI("Atlas")}
          </button>
        </div>
      </div>
      <CompanionTheme
        theme={atlas ? "midnight" : "organic"}
        className="folio-exhibit"
      >
        <div className="folio-context">
          <div className="folio-meta">
            <b>{trUI.sample(title)}</b>
            <span>{trUI.label(atlas ? "Versão 2.4" : "Edição de sexta")}</span>
          </div>
          {atlas ? (
            <>
              <h3>{trUI("Testes no Android 14")}</h3>
              <div className="folio-test" aria-hidden>
                {Array.from({ length: 20 }, (_, i) => (
                  <i key={i} />
                ))}
              </div>
              <p>
                {trUI(
                  "18 passaram. A entrada sem rede e a restauração da sessão falharam.",
                )}
              </p>
            </>
          ) : (
            <>
              <h3>{trUI("Antes que a maré suba")}</h3>
              <p>
                {trUI.label(
                  approved
                    ? "Às 6h40, na maré baixa, quatro famílias partiram de barco."
                    : "Quatro famílias saíram de barco logo cedo. Duas delas contaram como foi a partida.",
                )}
              </p>
            </>
          )}
          <small role="status">
            {trUI.label(
              atlas
                ? approved
                  ? "Equipe avisada · instalação suspensa"
                  : "Aviso em rascunho"
                : approved
                  ? "Abertura revisada · v2"
                  : "Abertura original · v1",
            )}
          </small>
        </div>
        <div className="folio-request">
          <div className="folio-actor">
            <ProceduralMascot
              size={42}
              character={character}
              state={approved ? "done" : decision ? "idle" : "approval"}
              decorative
            />
            <b>{trUI.sample(name)}</b>
            <span>{trUI("Simulação")}</span>
            {decision && (
              <button
                className="folio-reset"
                aria-label={trUI("Repetir decisão")}
                title={trUI("Repetir decisão")}
                onClick={() => {
                  repeat((i) => i + 1);
                  decide((prev) => {
                    const next = { ...prev };
                    delete next[id];
                    return next;
                  });
                }}
              >
                <RotateCcw size={16} />
              </button>
            )}
          </div>
          <ApprovalCard
            variant="compact"
            approvalId={id + "-" + attempt}
            status={decision ?? "pending"}
            title={trUI.label(
              atlas
                ? "Avisar a equipe de campo?"
                : "Trocar a abertura da matéria?",
            )}
            description={trUI.label(
              atlas
                ? "Peça que aguardem a correção dos dois testes antes de instalar a versão."
                : "O diário confirma a hora e a maré. Esses detalhes situam a cena sem identificar as famílias.",
            )}
            approveLabel={atlas ? "Avisar" : "Aplicar"}
            rejectLabel="Recusar"
            onDecision={(action) =>
              decide((prev) => ({
                ...prev,
                [id]: action === "approve" ? "approved" : "rejected",
              }))
            }
            outcome={
              approved
                ? {
                    status: "completed",
                    message: atlas
                      ? "Aviso enviado na simulação."
                      : "Abertura alterada na simulação.",
                  }
                : undefined
            }
          />
        </div>
      </CompanionTheme>
      <div className="folio-next">
        <a href={"#demos/" + id + "/coordenar"}>
          {trUI("Abrir a demo")} {trUI.label(atlas ? "do Atlas" : "da Deriva")}{" "}
          <ArrowUpRight size={17} />
        </a>
      </div>
    </section>
  );
}
