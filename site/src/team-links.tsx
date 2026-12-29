import { useKitCopy } from "@companion-kit/react";
import {
  Columns2,
  SlidersHorizontal,
  Workflow,
  ArrowUpRight,
  Radio,
  UsersRound,
  Play,
} from "lucide-react";
import { ProceduralMascot } from "@companion-kit/react";
import "./team-links.css";
export function TeamLinks() {
  const trUI = useKitCopy();
  return (
    <nav
      className="team-links"
      aria-label={trUI("Demos com bots persistentes")}
    >
      {(["redacao", "lancamento"] as const).map((slug) => {
        const launch = slug === "lancamento",
          url = "#demos/" + slug,
          title = launch ? "Lançamento do Atlas" : "Redação Deriva";
        return (
          <div key={slug}>
            <a href={url}>
              <ProceduralMascot
                character={launch ? "orb" : "bot"}
                decorative
                paused
                size={42}
              />
              <span>
                <strong>{trUI.sample(title)}</strong>
                {trUI.label(
                  launch
                    ? "Investigue duas falhas e decida se a versão pode sair."
                    : "Confira as fontes e feche a matéria com a equipe.",
                )}
              </span>
              <ArrowUpRight size={16} />
            </a>
            <div className="team-paths">
              <a href={url + "/coordenar"}>
                <Workflow size={14} />
                {trUI.label(
                  launch ? "Investigar em equipe" : "Revisar em equipe",
                )}
              </a>
              <a
                href={url + "/equipe"}
                aria-label={trUI.label("Montar equipe · " + title)}
              >
                <UsersRound size={14} />
                {trUI("Montar equipe")}
              </a>
              <a
                href={url + "/visita"}
                aria-label={trUI.label("Missão · " + title)}
              >
                <Play size={13} />
                {trUI("Missão")}
              </a>
              <a
                href={url + "/plantao"}
                aria-label={trUI.label("Plantão · " + title)}
              >
                <Radio size={14} />
                {trUI("Plantão")}
              </a>
            </div>
            <div className="team-sizes">
              <span>{trUI("Equipe ampliada")}</span>
              {[30, 100].map((n) => (
                <a
                  key={n}
                  href={url + "/coordenar/" + n}
                  aria-label={trUI.label(title + " · " + n + " bots")}
                >
                  {n} {trUI("bots")} <ArrowUpRight size={13} />
                </a>
              ))}
            </div>
            <div className="team-lab-links">
              <a href={url + "/playground"}>
                <SlidersHorizontal size={14} />
                {trUI("Playground")}
              </a>
              <a href={url + "/comparar"}>
                <Columns2 size={14} />
                {trUI("Comparar variantes")}
              </a>
            </div>
          </div>
        );
      })}
    </nav>
  );
}
