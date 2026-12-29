/** Assemble the AI-readable guide from the same recipes and registry as the site. */
import { readFileSync, readdirSync, writeFileSync } from "node:fs";
import { deepStrictEqual, ok } from "node:assert/strict";

const root = new URL("../site/public/", import.meta.url);
const read = (path) => readFileSync(new URL(path, root), "utf8");
const intro = read("llms.txt");
const recipes = [...intro.matchAll(/\]\(\/(recipes\/[\w-]+\.md)\)/g)].map(
  ([, path]) => path,
);
deepStrictEqual(
  [...recipes].sort(),
  readdirSync(new URL("recipes/", root))
    .filter((x) => x.endsWith(".md"))
    .map((x) => "recipes/" + x)
    .sort(),
  "Add every recipe to llms.txt exactly once.",
);
const { items } = JSON.parse(read("r/registry.json"));
const groups = new Map();
for (const item of items) {
  const family = item.categories[0];
  ok(
    family && item.meta.export && item.title && item.name,
    "Missing registry metadata",
  );
  if (!groups.has(family)) groups.set(family, []);
  groups
    .get(family)
    .push(
      `- [${item.title}](/r/${item.name}.json) · \`${item.meta.export}\` — ${item.description}`,
    );
}
const parts = [
  intro,
  ...recipes.map(read),
  "# Componentes e blocos",
  ...Array.from(
    groups,
    ([name, links]) => "## " + name + "\n\n" + links.join("\n"),
  ),
];
const englishIntro=read("en/llms.txt");
const englishParts=[englishIntro,...recipes.map(file=>read("en/"+file)),"# Components and blocks",...items.map(item=>`- [${item.title}](/r/${item.name}.json) · ${item.meta.export} — ${item.meta.descriptionEn}`)];
const englishFull=englishParts.map(s=>s.trim()).join("\n\n")+"\n";
if(process.argv.includes("--check")) ok(englishFull===read("en/llms-full.txt"),"Stale English guide");
else writeFileSync(new URL("en/llms-full.txt",root),englishFull);
const full = parts.map((s) => s.trim()).join("\n\n") + "\n";
if (process.argv.includes("--check")) {
  ok(
    full === read("llms-full.txt"),
    "Stale llms-full.txt. Run node scripts/docs.mjs.",
  );
} else {
  writeFileSync(new URL("llms-full.txt", root), full);
}
console.log(
  `Docs · ${recipes.length} recipes · ${items.length} registry items`,
);
