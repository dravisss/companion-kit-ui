import fs from "node:fs";
import path from "node:path";
import { chromium } from "playwright";
import assert from "node:assert/strict";
const hashes = fs
  .readFileSync("archives/SHA256SUMS", "utf8")
  .trim()
  .split("\n");
const report = new URL("../research/g25/isolation.json", import.meta.url);
fs.mkdirSync(new URL(".", report), { recursive: true });
const browser = await chromium.launch(
  process.env.CI ? {} : { channel: "chrome" },
);
const results = [],
  issues = [],
  interactions = [];
try {
  const p = await browser.newPage({
    viewport: { width: 980, height: 760 },
    reducedMotion: "reduce",
    permissions: [],
  });
  let active = "bootstrap";
  p.on("pageerror", (e) => issues.push([active, e.message]));
  p.on("console", (msg) => {
    if (msg.type() === "error") issues.push([active, msg.text().slice(0, 240)]);
  });
  await p.route("**/*", (route) => {
    const url = new URL(route.request().url());
    const file = path.resolve("dist", "." + decodeURIComponent(url.pathname));
    if (
      active !== "bootstrap" ||
      url.origin !== "https://consumer.invalid" ||
      !file.startsWith(path.resolve("dist") + path.sep) ||
      !fs.existsSync(file)
    ) {
      issues.push([active, "network " + url.pathname]);
      return route.abort();
    }
    return route.fulfill({ path: file });
  });
  await p.addInitScript(() => {
    window.effects = [];
    for (const method of ["setItem", "removeItem", "clear"]) {
      const fn = Storage.prototype[method];
      Storage.prototype[method] = function (...args) {
        window.effects.push([method, args[0]]);
        return fn.apply(this, args);
      };
    }
    for (const method of ["getUserMedia", "getDisplayMedia"]) {
      if (navigator.mediaDevices)
        navigator.mediaDevices[method] = async () => {
          window.effects.push([method]);
          throw Error("No permission");
        };
    }
  });
  await p.goto("https://consumer.invalid/index.html");
  const inventory = await p.evaluate(() => window.inventory);
  assert.equal(new Set(inventory.map((i) => i.slug)).size, 138);
  assert.equal(new Set(inventory.map((i) => i.name)).size, 135);
  for (const item of inventory) {
    const row = { ...item };
    for (const mode of ["empty", "host", "cleared", "afterDemo"]) {
      active = item.slug + "/" + mode;
      const sample = await p.evaluate(
        async ({ item, mode }) => ({
          ...(await window.probe(item, mode)),
          effects: window.effects.splice(0),
        }),
        { item, mode },
      );
      row[mode] = sample;
      const host = mode === "host" || mode === "afterDemo";
      const content = sample.text + " " + sample.labels;
      // The playground is a picker for the native cast. A custom host must replace it.
      const inspected =
        item.name === "MascotPlayground" && !host
          ? content.replace(/Nadir|Vulto|Relé/g, "")
          : content;
      const leak = inspected.match(
        /simula(?:ção|do|da|r)\b|demonstração|como as equipes|entrevistas analisadas|parecer do conselho|Mapa da equipe|Pesquisa · Produto|Rascunho salvo neste navegador|fechamento|versão-2-4|Nadir|Vulto|Relé\b|pesquisa\.md|localizar referências|revisar a abertura|gerar o relatório final|Iniciar pesquisa|Abrir HUD|ditado simulado/i,
      );
      if (leak) sample.errors.push("fixture: " + leak[0]);
      if (sample.effects.length) sample.errors.push("side effect");
      if (host && !sample.dom) sample.errors.push("host rendered nothing");
      if (host && item.name === "HTMLPreview" && !sample.documentContent)
        sample.errors.push("missing host HTML");
      if (
        host &&
        sample.text === row.empty.text &&
        sample.labels === row.empty.labels &&
        sample.controls === row.empty.controls &&
        !sample.documentContent
      )
        sample.errors.push("indistinguishable from empty");
      if (
        mode === "cleared" &&
        /Boreal|Jade 25|Cobalto 25|Cais 28|frota-25|Inspeção 25|boias|Faroleira|Estuário 27|do cais|da enseada|Sonar 25|Garagem 25|Rádio da cabine|Leme → Proa|Cais sul|Traçar percurso|Medir profundidade|Rádio Boreal|O barco já chegou/i.test(
          content,
        )
      )
        sample.errors.push("host content retained");
      const cold =
        mode === "cleared" ? row.empty : mode === "afterDemo" ? row.host : null;
      if (cold)
        for (const key of ["text", "labels", "controls", "documentContent"]) {
          if (sample[key] !== cold[key]) sample.errors.push("stale " + key);
        }
      if (sample.errors.length) issues.push([active, ...sample.errors]);
    }
    results.push(row);
  }
  active = "interactions";
  try {
    interactions.push(...(await p.evaluate(() => window.exercise())));
    assert.deepEqual(interactions, [
      "memory reset",
      "draft reset",
      "create",
      "approve",
      "Renovar cartas do canal",
      "open",
    ]);
    assert.deepEqual(await p.evaluate(() => window.effects), []);
  } catch (error) {
    issues.push([active, error.message]);
  }
} finally {
  await browser.close();
  fs.writeFileSync(
    report,
    JSON.stringify({ hashes, interactions, results, issues }, null, 2) + "\n",
  );
  console.log(
    results.length,
    "entries",
    issues.length,
    "issues",
    issues.slice(0, 24),
  );
}
assert.equal(issues.length, 0);
