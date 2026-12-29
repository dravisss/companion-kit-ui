/** Assemble shadcn items from the real public exports. No npm publication required. */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { createHash } from "node:crypto";
import { execFileSync } from "node:child_process";
import ts from "typescript";

const repo = fileURLToPath(new URL("../", import.meta.url));
const source = path.join(repo, "packages");
const publicDir = path.join(repo, "site/public");
const output = path.join(publicDir, "r");
const read = (file) => fs.readFileSync(file, "utf8");
const load = (file) => JSON.parse(read(file));
const hash = (text) => createHash("sha256").update(text).digest("hex");
const strings = Object.assign({}, ...["site/src/demo-english.ts","packages/react/src/english.ts"].map(file=>{
 const data=read(path.join(repo,file));
 return JSON.parse(data.slice(data.indexOf("{"),data.lastIndexOf("}")+1))
}));
const descriptions=load(path.join(repo,"site/src/descriptions.json"));
const entry = path.join(source, "react/src/index.ts");
const manifest = load(path.join(source, "react/package.json"));
const core = load(path.join(source, "core/package.json"));
const packages = { ...manifest.dependencies, ...core.dependencies };
const catalog = load(path.join(repo, "coverage/components.json"));
const blocks = [
  ["Floating Companion", "Abra a janela, converse, minimize e retome."],
  ["Live Companion", "Controle voz e transcrição durante o trabalho."],
  [
    "Mission Control",
    "Acompanhe o progresso e inspecione os pedidos de aprovação.",
  ],
  ["Agent Workspace", "Reúna conversa, arquivos e missões."],
  ["Agent Composer", "Combine instruções e contexto com um destinatário."],
  ["Agent Swarm", "Acompanhe agentes paralelos."],
  ["Conversation Navigator", "Crie uma conversa e retome outra."],
  ["Artifact Library", "Filtre arquivos por conversa e abra a prévia."],
].map(([name, test], i) => ({
  name,
  test,
  family: "Blocks",
  slug: "bloco-" + name.toLowerCase().replaceAll(" ", "-"),
  line: 172 + i,
}));
const extra = load(path.join(repo, "site/src/extensions.json"));
const all = [...catalog, ...blocks, ...extra];
if (
  catalog.length !== 76 ||
  new Set(all.map((x) => x.slug)).size !== 84 + extra.length
)
  throw Error("Catálogo incompleto ou com slugs repetidos.");
const program = ts.createProgram([entry], {
  target: ts.ScriptTarget.ES2022,
  module: ts.ModuleKind.ESNext,
  moduleResolution: ts.ModuleResolutionKind.Bundler,
  jsx: ts.JsxEmit.ReactJSX,
  noEmit: true,
  skipLibCheck: true,
});
const checker = program.getTypeChecker();
const exports = new Map(
  checker
    .getExportsOfModule(
      checker.getSymbolAtLocation(program.getSourceFile(entry)),
    )
    .map((s) => [s.getName(), s]),
);
function origin(name) {
  const sym = exports.get(name);
  const resolved =
    sym?.flags & ts.SymbolFlags.Alias ? checker.getAliasedSymbol(sym) : sym;
  const decl = resolved?.valueDeclaration;
  if (
    !decl ||
    !checker.getTypeOfSymbolAtLocation(resolved, decl).getCallSignatures()
      .length
  )
    throw Error("Componente ausente da API pública ou não chamável: " + name);
  return decl.getSourceFile().fileName;
}
const symbol = (name) =>
  name === "Human-in-the-loop" ? "HumanInTheLoop" : name.replaceAll(" ", "");
const relative = (file) =>
  path.relative(source, file).split(path.sep).join("/");
function registryFile(sub, content) {
  if (sub.startsWith(".") || sub.includes("..") || path.isAbsolute(sub))
    throw Error("Arquivo fora da origem: " + sub);
  return {
    type: "registry:file",
    path: "registry/companion-kit/" + sub,
    target: "@components/companion-kit/" + sub,
    content,
  };
}
function collect(file, seen, deps) {
  if (seen.has(file)) return;
  if (!file.startsWith(source + path.sep) || file.includes("/node_modules/"))
    throw Error("Origem inesperada " + file);
  const sub = relative(file);
  let content = read(file);
  if (!file.endsWith(".css")) {
    const corePath = path
      .relative(path.dirname(file), path.join(source, "core/src/index"))
      .split(path.sep)
      .join("/");
    content = content.replace(
      /(['"])@companion-kit\/core\1/g,
      (_, q) => q + corePath + q,
    );
  }
  seen.set(file, registryFile(sub, content));
  if (file.endsWith(".css")) return;
  for (const imported of ts.preProcessFile(content, true, true).importedFiles) {
    const spec = imported.fileName;
    if (spec.startsWith(".")) {
      const base = path.resolve(path.dirname(file), spec.replace(/\.js$/, ""));
      const resolved = [
        base,
        base + ".tsx",
        base + ".ts",
        base + "/index.ts",
        base + "/index.tsx",
      ].find((f) => fs.existsSync(f) && fs.statSync(f).isFile());
      if (!resolved) throw Error("Referência ausente: " + spec + " em " + file);
      collect(resolved, seen, deps);
    } else {
      const pkg = spec
        .split("/")
        .slice(0, spec.startsWith("@") ? 2 : 1)
        .join("/");
      if (pkg === "react" || pkg === "react-dom") continue;
      if (!packages[pkg] || packages[pkg].startsWith("workspace:"))
        throw Error("Dependência não registrada: " + spec + " em " + file);
      deps.add(pkg + "@" + packages[pkg]);
    }
  }
}
function propsOf(name) {
  const symbol = exports.get(name);
  const resolved =
    symbol.flags & ts.SymbolFlags.Alias
      ? checker.getAliasedSymbol(symbol)
      : symbol;
  const decl = resolved.valueDeclaration;
  const sig = checker
    .getTypeOfSymbolAtLocation(resolved, decl)
    .getCallSignatures()[0];
  const param = sig.parameters[0];
  if (!param) return [];
  return checker
    .getTypeOfSymbolAtLocation(param, decl)
    .getNonNullableType()
    .getProperties()
    .map((p) => ({
      name: p.name,
      type: checker
        .typeToString(
          checker.getTypeOfSymbolAtLocation(p, decl),
          decl,
          ts.TypeFormatFlags.NoTruncation,
        )
        .replace(
          /import\("[^"]*\/node_modules\/@types\/react\/index"\)/g,
          'import("react")',
        )
        .replaceAll(
          source.replaceAll("\\", "/") + "/core/src/types",
          "@companion-kit/core",
        ),
      required: !(p.flags & ts.SymbolFlags.Optional),
    }));
}
function item(row) {
  const name = symbol(row.name),
    sourceFile = origin(name),
    seen = new Map(),
    deps = new Set();
  const mod = "./" + relative(sourceFile).replace(/\.tsx?$/, "");
  const facade = registryFile(
    row.slug + ".tsx",
    `'use client'\n\nexport { ${name} } from '${mod}'\n`,
  );
  collect(sourceFile, seen, deps);
  const files = [facade, ...seen.values()];
  return {
    $schema: "https://ui.shadcn.com/schema/registry-item.json",
    name: row.slug,
    title: row.name,
    type: row.family === "Blocks" ? "registry:block" : "registry:component",
    description: row.test,
    categories: [row.family],
    dependencies: [...deps].sort(),
    files,
    meta: {
      version: manifest.version,
      license: manifest.license,
      export: name,
      descriptionEn: strings[descriptions[row.slug]] || strings[row.test] || row.name,
      props: propsOf(name),
      source: "packages/" + relative(sourceFile),
      spec:
        "recipes/" +
        ([
          "context-indicator",
          "context-inspector",
          "context-controls",
        ].includes(row.slug)
          ? "context"
          : [
                "dependency-map",
                "undo-action",
                "context-meter",
                "response-comparison",
                "message-revision",
              ].includes(row.slug)
            ? "controls"
            : ({
                Bots: "bots",
                Sidebars: "sidebars",
                Characters: "presence",
                Surfaces: "presence",
                Missions: "missions",
                Orchestration: "missions",
                Governance: "controls",
              }[row.family] ?? "react")) +
        ".md",
      sha256: Object.fromEntries(files.map((f) => [f.path, hash(f.content)])),
    },
  };
}
const items = all.map(item);
if (JSON.stringify(items.map((i) => i.meta)).includes(repo))
  throw Error("Registry contém caminhos locais.");
const originURL = new URL(
  process.env.COMPANION_ORIGIN || "http://127.0.0.1:5186",
);
if (
  !["http:", "https:"].includes(originURL.protocol) ||
  originURL.username ||
  originURL.password ||
  originURL.search || originURL.hash ||
  !/^\/(?:[A-Za-z0-9._~-]+\/)*[A-Za-z0-9._~-]*$/.test(originURL.pathname)
)
  throw Error("Use a base URL without credentials, query or fragment in COMPANION_ORIGIN.");
const registry = {
  $schema: "https://ui.shadcn.com/schema/registry.json",
  name: "companion-kit",
  homepage: originURL.href.replace(/\/$/, ""),
  items: items.map((row) => ({
    ...row,
    files: row.files.map(({ content, ...rest }) => rest),
  })),
};
if (process.argv.includes("--validate")) {
  const schema = (url) =>
    JSON.parse(
      execFileSync(
        "curl",
        ["--fail", "--silent", "--show-error", "--max-time", "20", url],
        {
          encoding: "utf8",
        },
      ),
    );
  const root = schema(registry.$schema),
    one = schema(items[0].$schema);
  root.properties.items.items = one;
  execFileSync(
    "python3",
    [
      "-c",
      `import json,sys
from jsonschema import Draft7Validator
root,one,index,items=json.load(sys.stdin)
Draft7Validator(root).validate(index)
validate=Draft7Validator(one).validate
for item in items: validate(item)`,
    ],
    {
      input: JSON.stringify([root, one, registry, items]),
      stdio: ["pipe", "inherit", "inherit"],
    },
  );
  console.log("Schemas oficiais shadcn validados.");
}
fs.mkdirSync(output, { recursive: true });
fs.copyFileSync(
  path.join(repo, "LICENSE"),
  path.join(publicDir, "LICENSE.txt"),
);
for (const row of [...items, { ...registry, name: "registry" }]) {
  const payload = row.name === "registry" ? registry : row;
  fs.writeFileSync(
    path.join(output, row.name + ".json"),
    JSON.stringify(payload, null, 2) + "\n",
  );
}
console.log(
  "Registry pronto. " +
    (catalog.length + extra.length) +
    " componentes e " +
    blocks.length +
    " blocos em " +
    output,
);

for (const file of [
  "G3.md",
  "shared/Companion.tsx",
  "shared/bridge.ts",
  "shared/offline.ts",
  "livekit/README.md",
  ...["ai-sdk", "mastra", "copilotkit", "livekit"].flatMap((folder) =>
    fs
      .readdirSync(path.join(repo, "recipes", folder))
      .filter((f) =>
        /^(adapter|server|client|integration.test|adapter.test)\.ts$/.test(f),
      )
      .map((f) => folder + "/" + f),
  ),
]) {
  const dest = path.join(output, "examples", file);
  fs.mkdirSync(path.dirname(dest), { recursive: true });
  const example = fs.readFileSync(path.join(repo, "recipes", file), "utf8")
    .replace("[Companion Core](../../packages/core/src/types.ts)", "`@companion-kit/core`")
    .replace(/\.\.\/\.\.\/packages\/(core|react)\/src\/(?:index|types)/g, "@companion-kit/$1");
  fs.writeFileSync(dest, example);
}
