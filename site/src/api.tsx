import { useKitCopy } from "@companion-kit/react";
import { useEffect, useState, type ComponentType } from "react";

interface Meta {
  name: string;
  dependencies: string[];
  meta: {
    source: string;
    version: string;
    license: string;
    export: string;
    props: { name: string; type: string; required: boolean }[];
  };
  files: { path: string; content: string }[];
}

export function API({
  slug,
  Code,
}: {
  slug: string;
  Code: ComponentType<{ children: string }>;
}) {
  const trUI = useKitCopy();
  const [info, load] = useState<Meta>();
  const [error, fail] = useState(false);
  const [attempt, retry] = useState(0);
  const [expanded, expand] = useState(false);
  const path = import.meta.env.BASE_URL + "r/" + slug + ".json";
  useEffect(() => {
    const ac = new AbortController();
    fail(false);
    expand(false);
    fetch(path, { signal: ac.signal })
      .then(async (r) => {
        if (!r.ok) throw new Error("Registry indisponível");
        const item: Meta = await r.json();
        if (item.name !== slug || !item.meta?.props || !item.files?.length)
          throw new Error("Item inválido");
        if (!ac.signal.aborted) load(item);
      })
      .catch(() => {
        if (!ac.signal.aborted) fail(true);
      });
    return () => ac.abort();
  }, [path, slug, attempt]);

  if (error)
    return (
      <div role="alert">
        <p>{trUI("Não foi possível abrir a documentação deste componente.")}</p>
        <div className="actions">
          <button type="button" onClick={() => retry(attempt + 1)}>
            {trUI("Tentar novamente")}
          </button>
          <a href="#guia">{trUI("Guia de instalação")}</a>
        </div>
      </div>
    );
  if (info?.name !== slug) return <p role="status">{trUI("Abrindo API…")}</p>;

  const { meta, files, dependencies } = info;
  return (
    <>
      <h2>{trUI("Propriedades")}</h2>
      <p>
        <code>{meta.export}</code> {trUI("· v")}
        {trUI.sample(meta.version)} {trUI("· O sinal")} <code>?</code>{" "}
        {trUI("indica uma propriedade opcional.")}
      </p>
      <div className="prop-list">
        {meta.props.map((p) => (
          <div key={p.name}>
            <strong>
              {trUI.sample(p.name)}
              {trUI.label(p.required ? "" : "?")}
            </strong>
            <code>{p.type}</code>
          </div>
        ))}
      </div>
      <h2>{trUI("Instalação pelo registry")}</h2>
      <p>
        {trUI(
          "Para manter o código no seu aplicativo, use o shadcn configurado no projeto e confira os arquivos antes de substituir versões locais.",
        )}
        {dependencies.length > 0 && (
          <>
            {" "}
            {trUI("Dependências adicionais incluem")}{" "}
            {trUI.sample(dependencies.join(", "))}.
          </>
        )}
      </p>
      <Code>{"pnpm dlx shadcn add " + location.origin + path}</Code>
      <p>{trUI("Com o alias padrão, importe a cópia local assim.")}</p>
      <Code>{`import { ${meta.export} } from "@/components/companion-kit/${slug}"`}</Code>
      <p>
        <a href={path} download>
          {trUI("Baixar item JSON")}
        </a>
        {trUI.label(" · ")}
        <a href={import.meta.env.BASE_URL + "THIRD_PARTY_NOTICES.txt"}>{trUI("Créditos de terceiros")}</a>
        {trUI.label(" · ")}
        {trUI("Licença do kit ·")} {trUI.sample(meta.license)}
      </p>
      <details
        className="sources"
        key={slug}
        onToggle={(e) => expand(e.currentTarget.open)}
      >
        <summary>
          {trUI("Ver código-fonte ·")} {files.length} {trUI("arquivos")}
        </summary>
        {expanded &&
          files.map((f) => (
            <details key={f.path}>
              <summary>
                {trUI.sample(f.path.replace(/^registry\/companion-kit\//, ""))}
              </summary>
              <pre>{f.content}</pre>
            </details>
          ))}
      </details>
    </>
  );
}
