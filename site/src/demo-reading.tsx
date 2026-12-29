import { useKitCopy } from "@companion-kit/react";
import { useEffect, useMemo, useState } from "react";
import { DiffViewer } from "@companion-kit/react";
import source from "../../packages/react/src/context-meter.tsx?raw";
import "./demo-reading.css";

const refs = [
  {
    id: "react",
    title: "Usar o Companion Kit com React 19",
    detail: "Instalação, aparência e leitura",
  },
  {
    id: "core",
    title: "Executar uma missão com o núcleo",
    detail: "Sessão, comandos e reconexão",
  },
  {
    id: "controls",
    title: "Controle durante a execução",
    detail: "Desfazer, comparar e contexto",
  },
  {
    id: "missions",
    title: "Objetivo, tarefas e retomada",
    detail: "Plano, dependências e aprovação",
  },
  {
    id: "sidebars",
    title: "Sidebars e navegação",
    detail: "Estrutura e seleção de conversas",
  },
];
function useSaved<T>(key: string, initial: T): [T, (v: T) => void] {
  const [value, setValue] = useState<T>(() => {
    try {
      const s = sessionStorage.getItem("ck-reading-" + key);
      return s ? (JSON.parse(s) as T) : initial;
    } catch {
      return initial;
    }
  });
  useEffect(() => {
    try {
      sessionStorage.setItem("ck-reading-" + key, JSON.stringify(value));
    } catch {}
  }, [key, value]);
  return [value, setValue];
}
function useRecipe(id: string) {
  const trUI = useKitCopy();
  const [text, setText] = useState("");
  const [error, setError] = useState(false);
  useEffect(() => {
    const c = new AbortController();
    setText("");
    setError(false);
    fetch(import.meta.env.BASE_URL + (trUI.language === "en" ? "en/" : "") + "recipes/" + id + ".md", {
      signal: c.signal,
    })
      .then((r) => {
        if (!r.ok) throw Error();
        return r.text();
      })
      .then(setText)
      .catch((e) => {
        if (e.name !== "AbortError") setError(true);
      });
    return () => c.abort();
  }, [id, trUI.language]);
  return { text, error };
}
function sections(text: string) {
  return text
    .split(/^## /m)
    .map((part, i) => {
      const [title, ...body] = part.split("\n");
      return {
        title: i === 0 ? title.replace(/^# /, "") : title,
        body: body.join("\n").trim(),
      };
    })
    .filter((s) => s.title);
}
function Markdown({ text }: { text: string }) {
  return (
    <div className="reading-prose">
      {text.split(/(```[\s\S]*?```)/g).map((block, i) =>
        block.startsWith("```") ? (
          <pre key={i}>
            <code>
              {block.replace(/^```[^\n]*\n?/, "").replace(/```$/, "")}
            </code>
          </pre>
        ) : (
          block
            .split(/\n\s*\n/)
            .filter(Boolean)
            .map((p, j) => <p key={i + "-" + j}>{p}</p>)
        ),
      )}
    </div>
  );
}
const originalPT =
  "Selecione um caminho para o seu aplicativo. Instale os pacotes para atualizar por versão ou copie o código pelo registry para adaptá-lo. O código original usa a licença 0BSD.";
const proposedPT =
  "Escolha um caminho. Instale os pacotes para receber atualizações ou adapte o código do registry. O código original usa a licença 0BSD.";
function DocumentDemo() {
  const trUI = useKitCopy();
  const { text, error } = useRecipe("react");
  const list = sections(text);
  const [selected, select] = useSaved("document-section", 0);
  const [applied, apply] = useSaved("document-applied", false);
  const [compare, setCompare] = useState(false);
  const current = list[selected] ?? list[0];
  const original = trUI.language === "en" ? current?.body.split("\n")[0] ?? "" : originalPT;
  const proposed = trUI.language === "en" ? "Use React 19 and React DOM 19 with a bundler that supports ES modules and CSS. From your app’s root, run these commands in Bash to download and verify both packages." : proposedPT;
  const body =
    current && selected === 0 && applied
      ? current.body.replace(original, proposed)
      : current?.body;
  return (
    <div className="reading-demo">
      <div className="reading-intro">
        <p>{trUI("Leia um guia do kit e revise sua abertura em contexto.")}</p>
        <small>
          {trUI("Simulação local · nenhuma alteração no arquivo original")}
        </small>
      </div>
      {error ? (
        <p role="alert">{trUI("Não foi possível carregar a receita React.")}</p>
      ) : !current ? (
        <p>{trUI("Carregando guia…")}</p>
      ) : (
        <div className="reading-layout">
          <nav className="reading-nav" aria-label={trUI("Seções do guia")}>
            <span>{trUI("NO GUIA")}</span>
            {list.map((s, i) => (
              <button
                key={s.title}
                className={i === selected ? "active" : ""}
                aria-current={i === selected ? "location" : undefined}
                onClick={() => select(i)}
              >
                <i>{trUI.sample(String(i + 1).padStart(2, "0"))}</i>
                {trUI.sample(s.title)}
              </button>
            ))}
          </nav>
          <article className="reading-paper">
            <div className="reading-meta">
              {trUI("RECEITA REACT")}{" "}
              <span>
                {trUI.sample(String(selected + 1).padStart(2, "0"))} /{" "}
                {trUI.sample(String(list.length).padStart(2, "0"))}
              </span>
            </div>
            <h2>{trUI.sample(current.title)}</h2>
            <Markdown text={body ?? ""} />
            {selected === 0 && (
              <div className="reading-review">
                <b>{trUI("Revisão sugerida")}</b>
                <p>
                  {trUI(
                    "Uma abertura mais concisa, preservando a informação sobre a licença.",
                  )}
                </p>
                <button onClick={() => setCompare(!compare)}>
                  {trUI.label(
                    compare ? "Fechar comparação" : "Comparar proposta",
                  )}
                </button>
                {compare && (
                  <>
                    <DiffViewer
                      variant="plain"
                      from="Original"
                      to="Proposta"
                      lines={[
                        { kind: "remove", text: original },
                        { kind: "add", text: proposed },
                      ]}
                    />
                    <button
                      className="reading-primary"
                      onClick={() => apply(!applied)}
                    >
                      {trUI.label(
                        applied ? "Restaurar original" : "Aplicar nesta sessão",
                      )}
                    </button>
                    <small role="status">
                      {trUI.label(
                        applied
                          ? "Proposta aplicada à leitura local."
                          : "A proposta ainda não foi aplicada.",
                      )}
                    </small>
                  </>
                )}
              </div>
            )}
          </article>
        </div>
      )}
    </div>
  );
}
const oldLine =
  'const format = (value: number) => value.toLocaleString("pt-BR");';
const newLine =
  'const format = (value: number) => new Intl.NumberFormat("pt-BR").format(value);';
function IdeDemo() {
  const trUI = useKitCopy();
  const [applied, apply] = useSaved("ide-applied", false);
  const [compare, setCompare] = useState(false);
  const start = source.indexOf("const count =");
  const end = source.indexOf("function Dial", start);
  const excerpt = source.slice(start, end).trim();
  return (
    <div className="reading-demo">
      <div className="reading-intro">
        <p>
          {trUI(
            "Investigue como o medidor apresenta números e compare uma alternativa.",
          )}
        </p>
        <small>
          {trUI(
            "Simulação local · nenhum arquivo é editado ou teste executado",
          )}
        </small>
      </div>
      <div className="reading-ide">
        <div className="reading-file">
          <span>{trUI("ARQUIVO DO KIT")}</span>
          <b>context-meter.tsx</b>
          <small>{trUI("packages / react / src")}</small>
        </div>
        <div className="reading-code">
          <div className="reading-meta">
            {trUI("TRECHO REAL")} <span>{trUI("FORMATAÇÃO")}</span>
          </div>
          <h2>{trUI("Como os valores são exibidos?")}</h2>
          <p>
            {trUI(
              "O componente valida contagens e formata números em português brasileiro. A proposta usa a API explícita",
            )}{" "}
            <code>Intl.NumberFormat</code>.
          </p>
          <pre>
            <code>{applied ? excerpt.replace(oldLine, newLine) : excerpt}</code>
          </pre>
          <div className="reading-actions">
            <button onClick={() => setCompare(!compare)}>
              {trUI.label(
                compare ? "Ocultar comparação" : "Comparar alteração",
              )}
            </button>
            <span role="status">
              {trUI.label(
                applied ? "Proposta aplicada à visualização" : "Fonte original",
              )}
            </span>
          </div>
          {compare && (
            <div className="reading-diff">
              <DiffViewer
                variant="plain"
                from="Atual"
                to="Proposta"
                lines={[
                  { kind: "remove", text: oldLine },
                  { kind: "add", text: newLine },
                ]}
              />
              <p>
                {trUI(
                  "O comportamento esperado para este formato é equivalente; a demonstração não executa testes.",
                )}
              </p>
              <button
                className="reading-primary"
                onClick={() => apply(!applied)}
              >
                {trUI.label(
                  applied ? "Restaurar fonte" : "Aplicar à visualização",
                )}
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
function snippet(text: string, query: string) {
  const q = query.trim().toLocaleLowerCase("pt-BR");
  if (!q) return "";
  const index = text.toLocaleLowerCase("pt-BR").indexOf(q);
  if (index < 0) return "";
  const start = Math.max(0, index - 80),
    end = Math.min(text.length, index + q.length + 110);
  return (
    (start ? "…" : "") +
    text.slice(start, end).replace(/\s+/g, " ").trim() +
    (end < text.length ? "…" : "")
  );
}
function KnowledgeDemo() {
  const trUI = useKitCopy();
  const [query, setQuery] = useSaved("knowledge-query", "");
  const [selected, select] = useSaved("knowledge-source", "react");
  const [all, setAll] = useState<Record<string, string>>({});
  const [failed, setFailed] = useState<string[]>([]);
  useEffect(() => {
    const c = new AbortController();
    Promise.all(
      refs.map(async (item) => {
        try {
          const r = await fetch(
            import.meta.env.BASE_URL + (trUI.language === "en" ? "en/" : "") + "recipes/" + item.id + ".md",
            { signal: c.signal },
          );
          if (!r.ok) throw Error();
          return [item.id, await r.text()] as const;
        } catch {
          return [item.id, ""] as const;
        }
      }),
    ).then((entries) => {
      if (!c.signal.aborted) {
        setAll(Object.fromEntries(entries));
        setFailed(entries.filter(([, v]) => !v).map(([id]) => id));
      }
    });
    return () => c.abort();
  }, [trUI.language]);
  const matches = useMemo(() => {
    const q = query.trim().toLocaleLowerCase("pt-BR");
    return refs.filter(
      (r) =>
        !q ||
        (trUI(r.title) + " " + trUI(r.detail) + " " + (all[r.id] ?? ""))
          .toLocaleLowerCase("pt-BR")
          .includes(q),
    );
  }, [query, all, trUI]);
  const current =
    matches.find((r) => r.id === selected) ?? matches[0] ?? refs[0];
  const doc = sections(all[current.id] ?? "");
  return (
    <div className="reading-demo">
      <div className="reading-intro">
        <p>{trUI("Busque nas receitas e consulte a referência completa.")}</p>
        <small>
          {trUI("Busca local nas receitas públicas · sem consulta a um modelo")}
        </small>
      </div>
      <div className="reading-search">
        <label htmlFor="reading-query">{trUI("Buscar nas referências")}</label>
        <input
          id="reading-query"
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder={trUI("Ex.: aprovação, contexto, React")}
        />
        <span role="status">
          {matches.length}{" "}
          {trUI.label(matches.length === 1 ? "referência" : "referências")}
        </span>
      </div>
      <div className="reading-layout knowledge-layout">
        <nav className="reading-nav" aria-label={trUI("Resultados da busca")}>
          {matches.length === 0 && (
            <p>
              {trUI("Nenhuma referência encontrada. Experimente outro termo.")}
            </p>
          )}
          {matches.map((r) => (
            <button
              key={r.id}
              className={r.id === current.id ? "active" : ""}
              aria-current={r.id === current.id ? "page" : undefined}
              onClick={() => select(r.id)}
            >
              <b>{trUI.sample(r.title)}</b>
              <small>{trUI.sample(r.detail)}</small>
              {snippet(all[r.id] ?? "", query) && (
                <span className="reading-snippet">
                  {trUI.sample(snippet(all[r.id] ?? "", query))}
                </span>
              )}
            </button>
          ))}
        </nav>
        {matches.length > 0 && (
          <article className="reading-paper">
            <div className="reading-meta">
              {trUI("FONTE · RECEITA DO KIT")}{" "}
              <span>{trUI.sample(current.id)}.md</span>
            </div>
            <h2>{trUI.sample(current.title)}</h2>
            {failed.includes(current.id) ? (
              <p role="alert">
                {trUI("Não foi possível carregar esta referência.")}
              </p>
            ) : !doc.length ? (
              <p>{trUI("Carregando referência…")}</p>
            ) : (
              doc.map((s, i) => (
                <section key={s.title}>
                  {i > 0 && <h3>{trUI.sample(s.title)}</h3>}
                  <Markdown text={s.body} />
                </section>
              ))
            )}
            <a
              href={import.meta.env.BASE_URL + (trUI.language === "en" ? "en/" : "") + "recipes/" + current.id + ".md"}
              target="_blank"
              rel="noreferrer"
            >
              {trUI("Abrir fonte original ↗")}
            </a>
          </article>
        )}
      </div>
    </div>
  );
}
export function ReadingDemo({ kind }: { kind: string }) {
  if (kind === "document") return <DocumentDemo />;
  if (kind === "ide") return <IdeDemo />;
  if (kind === "knowledge") return <KnowledgeDemo />;
  return null;
}
