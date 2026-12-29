/** Emit local ESM, types, and styles without publishing or editing workspace manifests. */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import ts from "typescript";

const repo = fileURLToPath(new URL("../", import.meta.url));
const source = path.join(repo, "packages");
const prepare = process.argv[2] === "--prepare-release";
const isolation = process.argv[2] === "--isolation";
if (process.argv.length > (prepare || isolation ? 3 : 2))
  throw Error("Uso: node scripts/package.mjs [--prepare-release|--isolation]");
// The isolation runner owns this fresh directory and removes it on exit.
const output = isolation ? path.resolve(process.env.TMPDIR || "/tmp", "companion-kit-isolation-25", "archives") : path.join(
  repo,
  prepare ? "node_modules/.companion-release" : "site/public/downloads",
);
const stage = isolation ? path.join(output, "..", "stage") : path.join(repo, "node_modules/.companion-distribution");
const read = (file) => fs.readFileSync(file, "utf8");
const json = (file) => JSON.parse(read(file));
const destination = (name) => path.join(stage, name);
const hash = (file) =>
  createHash("sha256").update(fs.readFileSync(file)).digest("hex");
const core = json(path.join(source, "core/package.json"));
const libs = ["core", "react"];
// The workspace remains private. A future, explicitly licensed pack is isolated from site downloads.
const manifests = libs.map((name) =>
  json(path.join(source, name, "package.json")),
);
if (manifests.some((m) => m.version !== core.version || m.private !== true))
  throw Error(
    "Os dois pacotes de origem precisam ser privados e da mesma versão.",
  );
const license = path.join(repo, "LICENSE");
if (
  !fs.existsSync(license) ||
  !read(license).trim() ||
  manifests.some((m) => m.license !== "0BSD") ||
  /licença [^.\n]{0,140}(pendente|não foi definida|em aberto)|does not grant redistribution rights/i.test(
    ["THIRD_PARTY_NOTICES.txt", "recipes/react.md", "recipes/core.md"]
      .map((file) => read(path.join(repo, "site/public", file)))
      .join("\n"),
  )
)
  throw Error(
    "Preparação bloqueada. Defina a licença aprovada em LICENSE e nos manifestos, revise avisos e receitas.",
  );
const config = ts.readConfigFile(
  path.join(repo, "tsconfig.json"),
  ts.sys.readFile,
);
const parsed = ts.parseJsonConfigFileContent(
  { ...config.config, include: ["packages/core/src", "packages/react/src"] },
  ts.sys,
  repo,
  {
    declaration: true,
    noEmitOnError: true,
    rootDir: source,
    outDir: stage,
    sourceMap: false,
    module: ts.ModuleKind.ESNext,
    moduleResolution: ts.ModuleResolutionKind.Bundler,
  },
);
function validate(diagnostics) {
  if (diagnostics.some((d) => d.category === ts.DiagnosticCategory.Error)) {
    throw new Error(
      ts.formatDiagnosticsWithColorAndContext(diagnostics, {
        getCurrentDirectory: () => repo,
        getCanonicalFileName: String,
        getNewLine: () => String.fromCharCode(10),
      }),
    );
  }
}
validate(config.error ? [config.error] : parsed.errors);
fs.mkdirSync(stage);
try {
  const program = ts.createProgram(parsed.fileNames, parsed.options);
  const emitted = program.emit();
  validate(emitted.diagnostics);
  if (emitted.emitSkipped) throw Error("TypeScript não gerou a distribuição.");
  // Next's server compiler needs explicit names at every React client boundary.
  // Ask the type checker for runtime exports, so declarations stay type-only.
  const checker = program.getTypeChecker();
  function clientExports(file, code) {
    if (!code.includes("export * from")) return code;
    const stem = path.join(source, "react", "src", file.slice(0, -3));
    const src =
      program.getSourceFile(stem + ".ts") ??
      program.getSourceFile(stem + ".tsx");
    const seen = new Set();
    return code.replace(
      /export \* from (['"])([^'"]+)\1;/g,
      (_, quote, spec) => {
        const node = src?.statements.find(
          (s) =>
            ts.isExportDeclaration(s) &&
            !s.exportClause &&
            s.moduleSpecifier?.text === spec,
        );
        const mod = node && checker.getSymbolAtLocation(node.moduleSpecifier);
        if (!mod) throw Error("Reexportação não resolvida: " + spec);
        const names = checker
          .getExportsOfModule(mod)
          .filter((symbol) => {
            if (symbol.name === "default" || seen.has(symbol.name))
              return false;
            const target =
              symbol.flags & ts.SymbolFlags.Alias
                ? checker.getAliasedSymbol(symbol)
                : symbol;
            if (!(target.flags & ts.SymbolFlags.Value)) return false;
            seen.add(symbol.name);
            return true;
          })
          .map((symbol) => symbol.name);
        return names.length
          ? "export { " +
              names.join(", ") +
              " } from " +
              JSON.stringify(spec) +
              ";"
          : "";
      },
    );
  }
  const releases = [];
  for (const name of libs) {
    const root = destination(name);
    const manifest = json(path.join(source, name, "package.json"));
    if (manifest.dependencies?.[core.name])
      manifest.dependencies[core.name] = core.version;
    if (JSON.stringify(manifest).includes("workspace:"))
      throw Error("Dependência local sem versão em " + name);
    const css = [];
    const cssSources = new Set();
    for (const file of fs.readdirSync(path.join(root, "src"), {
      recursive: true,
    })) {
      if (!file.endsWith(".js") && !file.endsWith(".d.ts")) continue;
      const dest = path.join(root, "src", file);
      const raw = read(dest);
      const code = (
        name === "react" && file.endsWith(".js")
          ? clientExports(file, raw)
          : raw
      )
        .replace(/^\s*import\s*['"]([^'"]+\.css)['"];?\s*$/gm, (_, spec) => {
          const original = path.resolve(
            source,
            name,
            "src",
            path.dirname(file),
            spec,
          );
          if (!original.startsWith(path.join(source, name, "src") + path.sep))
            throw Error("CSS fora do pacote");
          if (!cssSources.has(original)) {
            cssSources.add(original);
            css.push(read(original));
          }
          return "";
        })
        .replace(
          /\b(from\s*|import\s*\(\s*|import\s*)(['"])(\.\.?\/[^'"]+)\2/g,
          (_, op, q, spec) => {
            if (path.extname(spec)) return op + q + spec + q;
            const js = fs.existsSync(
              path.resolve(path.dirname(dest), spec + ".js"),
            )
              ? spec + ".js"
              : spec + "/index.js";
            if (!fs.existsSync(path.resolve(path.dirname(dest), js)))
              throw Error("Import não resolvido " + spec + " em " + file);
            return op + q + js + q;
          },
        );
      fs.writeFileSync(dest, code);
    }
    const exports = {
      ".": {
        types: "./src/index.d.ts",
        import: "./src/index.js",
        default: "./src/index.js",
      },
    };
    if (name === "react") {
      if (!css.length) throw Error("Pacote React sem estilos");
      fs.writeFileSync(path.join(root, "styles.css"), css.join("\n"));
      fs.writeFileSync(path.join(root, "styles.d.css.ts"), "export {}\n");
      fs.copyFileSync(
        path.join(source, name, "src/characters.css"),
        path.join(root, "characters.css"),
      );
      exports["./characters"] = {
        types: "./src/characters.d.ts",
        import: "./src/characters.js",
        default: "./src/characters.js",
      };
      exports["./characters.css"] = {
        types: "./styles.d.css.ts",
        default: "./characters.css",
      };
      exports["./styles.css"] = {
        types: "./styles.d.css.ts",
        default: "./styles.css",
      };
    }
    for (const file of ["src/index.js", "src/index.d.ts"])
      fs.accessSync(path.join(root, file));
    const pkg = {
      ...manifest,
      private: !prepare,
      ...(prepare
        ? {
            publishConfig: {
              access: "public",
              tag: manifest.version.includes("-") ? "beta" : "latest",
            },
          }
        : {}),
      files: [
        "src/**/*.js",
        "src/**/*.d.ts",
        "LICENSE",
        "THIRD_PARTY_NOTICES.txt",
        ...(name === "react"
          ? ["styles.css", "characters.css", "styles.d.css.ts"]
          : []),
      ],
      main: "./src/index.js",
      types: "./src/index.d.ts",
      sideEffects: ["**/*.css"],
      exports,
    };
    fs.writeFileSync(
      path.join(root, "package.json"),
      JSON.stringify(pkg, null, 2) + "\n",
    );
    fs.copyFileSync(license, path.join(root, "LICENSE"));
    fs.copyFileSync(
      path.join(repo, "site/public/THIRD_PARTY_NOTICES.txt"),
      path.join(root, "THIRD_PARTY_NOTICES.txt"),
    );
    fs.copyFileSync(
      path.join(repo, "site/public/recipes", name + ".md"),
      path.join(root, "README.md"),
    );
    const readme=path.join(root,"README.md");
    fs.writeFileSync(readme,read(path.join(repo,"site/public/en/recipes",name+".md"))+"\n\n---\n\n"+read(readme));
    execFileSync(
      "npm",
      ["pack", "--ignore-scripts", "--silent", "--pack-destination", stage],
      { cwd: root },
    );
    const filename =
      manifest.name.replace(/^@/, "").replace("/", "-") +
      "-" +
      manifest.version +
      ".tgz";
    const packed = {
      filename,
      size: fs.statSync(path.join(stage, filename)).size,
    };
    releases.push({
      file: packed.filename,
      bytes: packed.size,
      sha256: hash(path.join(stage, packed.filename)),
    });
  }
  fs.mkdirSync(output, { recursive: true });
  for (const item of releases)
    fs.renameSync(path.join(stage, item.file), path.join(output, item.file));
  // Remove only obsolete bundles previously generated by this script.
  for (const file of fs.readdirSync(output)) {
    if (
      /^companion-kit-(core|react)-\d+\.\d+\.\d+(?:-[a-zA-Z0-9.-]+)?\.tgz$/.test(
        file,
      ) &&
      !releases.some((r) => r.file === file)
    )
      fs.unlinkSync(path.join(output, file));
  }
  fs.writeFileSync(
    path.join(output, "SHA256SUMS"),
    releases.map((r) => r.sha256 + "  " + r.file + "\n").join(""),
  );
  console.log(releases);
} finally {
  fs.rmSync(stage, { recursive: true, force: true });
}
