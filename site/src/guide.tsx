import { useKitCopy } from "@companion-kit/react";
import { useState, type ComponentType } from "react";
import { ArrowUpRight, Box, Files } from "lucide-react";
import core from "../../packages/core/package.json";
import react from "../../packages/react/package.json";
import "./guide.css";

const sources = [
  ["Componentes e temas", "/recipes/react.md"],
  ["Sessão e eventos", "/recipes/core.md"],
  ["Personagens e HUD", "/recipes/presence.md"],
  ["Bots persistentes", "/recipes/bots.md"],
  ["Subagentes e tarefas", "/recipes/missions.md"],
  ["Navegação lateral", "/recipes/sidebars.md"],
  ["Contexto do aplicativo", "/recipes/context.md"],
  ["Controle e revisão", "/recipes/controls.md"],
  ["Integrações", "/recipes/adapters.md"],
];

export function Guide({
  Code,
}: {
  Code: ComponentType<{ children: string; language?: string }>;
}) {
  const trUI = useKitCopy();
  const lang = import.meta.env.BASE_URL.slice(0, -1) + (trUI.language === "en" ? "/en" : "");
  const [copy, setCopy] = useState(false);
  const files = [core, react].map(
    (pkg) => pkg.name.slice(1).replace("/", "-") + "-" + pkg.version + ".tgz",
  );
  const url = location.origin + import.meta.env.BASE_URL.slice(0, -1);
  const install = `CK_ORIGIN="${url}"
mkdir -p vendor/companion-kit && (
  cd vendor/companion-kit || exit 1
  for file in ${files.join(" ")} SHA256SUMS
  do
    curl -fsSLO "$CK_ORIGIN/downloads/$file" || exit 1
  done
  shasum -a 256 -c SHA256SUMS
) && npm install ${files.map((file) => "./vendor/companion-kit/" + file).join(" ")}`;
  const registry = "pnpm dlx shadcn add " + url + "/r/mascot-playground.json";
  const example =
    !copy && trUI.language === "en"
      ? `'use client'

import { CompanionLocale, english, MascotPlayground } from "@companion-kit/react"
import "@companion-kit/react/styles.css"

export default function App() {
  return <CompanionLocale language="en" messages={english}>
    <MascotPlayground />
  </CompanionLocale>
}`
      : `'use client'

${copy ? 'import { MascotPlayground } from "@/components/companion-kit/mascot-playground"' : 'import { MascotPlayground } from "@companion-kit/react"\nimport "@companion-kit/react/styles.css"'}

export default function App() {
  return <MascotPlayground />
}`;
  return (
    <>
      <h1>{trUI("Primeiros passos")}</h1>
      <div className="guide">
        <p className="guide-lead">
          {trUI(
            "Use React 19 e React DOM 19. Para acompanhar o exemplo, abra a",
          )}{" "}
          <a href="#mascot-playground">{trUI("prévia dos personagens")}</a>{" "}
          {trUI("no navegador.")}
        </p>
        <div
          className="guide-choice"
          role="group"
          aria-label={trUI("Método de instalação")}
        >
          <button aria-pressed={!copy} onClick={() => setCopy(false)}>
            <Box size={17} />
            {trUI("Pacotes")}
          </button>
          <button aria-pressed={copy} onClick={() => setCopy(true)}>
            <Files size={17} />
            {trUI("shadcn")}
          </button>
        </div>
        <section>
          <h2>
            {trUI.label(
              copy
                ? "Copie o código para o seu projeto"
                : "Instale os dois pacotes juntos",
            )}
          </h2>
          <p>
            {copy ? (
              trUI(
                "Use o terminal de um projeto TypeScript com shadcn configurado. Confira os arquivos antes de substituir componentes que você já personalizou.",
              )
            ) : (
              <>
                {trUI(
                  "No terminal do projeto, use Bash, curl e shasum para baixar e verificar a versão",
                )}{" "}
                <code>{react.version}</code>
                {trUI(". Guarde os arquivos em")}{" "}
                <code>vendor/companion-kit</code>{" "}
                {trUI("para reinstalar sem depender do catálogo.")}
              </>
            )}
          </p>
          <Code key={String(copy)} language={copy ? "Terminal" : "Bash"}>
            {copy ? registry : install}
          </Code>
          <div className="guide-links actions">
            {copy ? (
              <>
                <a href={import.meta.env.BASE_URL + "r/mascot-playground.json"}>
                  {trUI("Arquivos da peça")}
                </a>
                <a href={import.meta.env.BASE_URL + "r/registry.json"}>{trUI("Registry completo")}</a>
              </>
            ) : (
              <>
                <a href={import.meta.env.BASE_URL + "downloads/SHA256SUMS"}>
                  {trUI("Verificar integridade")}
                </a>
                <a
                  href={
                    trUI.language === "en"
                      ? import.meta.env.BASE_URL + "en/recipes/react.md"
                      : import.meta.env.BASE_URL + "recipes/react.md"
                  }
                >
                  {trUI("Outras formas de instalar")}
                </a>
              </>
            )}
          </div>
        </section>
        <section>
          <h2>{trUI("Abra o painel de personagens")}</h2>
          <p>
            {trUI.label(
              copy
                ? "Adapte o caminho ao alias dos seus componentes. O registry já inclui os estilos."
                : "Importe os estilos uma vez no aplicativo, antes das suas próprias regras. Em Next.js com App Router, use uma página ou componente cliente.",
            )}
          </p>
          <Code key={String(copy)} language="App.tsx">
            {example}
          </Code>
          <p>
            {trUI(
              "Troque o personagem e selecione uma expressão. Compare o resultado com a",
            )}{" "}
            <a href="#mascot-playground">
              {trUI("prévia interativa")} <ArrowUpRight size={15} />
            </a>
            .
          </p>
        </section>
        <section>
          <h2>{trUI("Conecte seu agente")}</h2>
          <p>
            {trUI(
              "O aplicativo fornece as mensagens, as ferramentas e as permissões. Veja como a",
            )}{" "}
            <a href={import.meta.env.BASE_URL + "r/examples/shared/Companion.tsx"}>
              {trUI("mesma conversa")}
            </a>{" "}
            {trUI(
              "recebe eventos de clientes diferentes. Os exemplos usam dados simulados.",
            )}
          </p>
          <div className="guide-links actions">
            <a
              href={
                trUI.language === "en" ? import.meta.env.BASE_URL + "en/setup.md" : import.meta.env.BASE_URL + "r/examples/G3.md"
              }
            >
              {trUI("Preparar ambiente")}
            </a>
            <a href={import.meta.env.BASE_URL + "r/examples/ai-sdk/adapter.ts"}>{trUI("AI SDK")}</a>
            <a href={import.meta.env.BASE_URL + "r/examples/mastra/server.ts"}>{trUI("Mastra")}</a>
            <a href={import.meta.env.BASE_URL + "r/examples/copilotkit/adapter.ts"}>CopilotKit</a>
            <a
              href={
                trUI.language === "en"
                  ? import.meta.env.BASE_URL + "en/setup.md"
                  : import.meta.env.BASE_URL + "r/examples/livekit/README.md"
              }
            >
              LiveKit
            </a>
          </div>
          <details>
            <summary>
              {trUI("Testar uma sessão em memória com o pacote core")}
            </summary>
            <Code language="JavaScript">
              {
                'import { createMockRuntime, createSession } from "@companion-kit/core"\n\nconst { adapter } = createMockRuntime()\nconst session = createSession(adapter, { sessionId: "demo" })\nawait session.connect()\nawait session.dispatch({ type: "sendMessage", text: "Pesquisar" })'
              }
            </Code>
          </details>
        </section>
        <section>
          <h2>{trUI("Guias de implementação")}</h2>
          <div className="guide-sources">
            {sources.map(([title, href]) => (
              <a key={href} href={lang + href}>
                {trUI.sample(title)}
                <ArrowUpRight size={16} />
              </a>
            ))}
          </div>
          <p>
            {trUI("Para trabalhar com um agente de programação, comece pelo")}{" "}
            <a href={trUI.language === "en" ? import.meta.env.BASE_URL + "en/llms.txt" : import.meta.env.BASE_URL + "llms.txt"}>
              {trUI("índice de documentação")}
            </a>{" "}
            {trUI("ou pelas")}{" "}
            <a href={import.meta.env.BASE_URL + "SKILL.md"}>{trUI("instruções de integração")}</a>.
          </p>
          <details>
            <summary>{trUI("Desenvolver no repositório")}</summary>
            <p>
              {trUI("Use Node 22.13 ou superior e pnpm 11 na raiz do projeto.")}
            </p>
            <Code language="Terminal">
              {"pnpm install --frozen-lockfile\npnpm test\npnpm dev"}
            </Code>
          </details>
          <p className="guide-note">
            <a
              href={
                trUI.language === "en" ? import.meta.env.BASE_URL + "en/CHANGELOG.md" : import.meta.env.BASE_URL + "CHANGELOG.md"
              }
            >
              {trUI("Histórico")}
            </a>{" "}
            {trUI("· Código original e mascotes sob")}{" "}
            <a href={import.meta.env.BASE_URL + "LICENSE.txt"}>{trUI("0BSD")}</a> ·{" "}
            <a href={import.meta.env.BASE_URL + "THIRD_PARTY_NOTICES.txt"}>
              {trUI("Créditos de terceiros")}
            </a>
          </p>
        </section>
      </div>
    </>
  );
}
