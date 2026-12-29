// Exercise the static artifact in a browser with no external network or dev server.
import fs from "node:fs";
import path from "node:path";
import { chromium } from "playwright";
import axe from "axe-core";
import assert from "node:assert/strict";
import { base, registry, staticFile } from "./dist-site.mjs";
const { items } = registry;
const host = "https://candidate.invalid" + base;
const browser = await chromium.launch(
  process.env.CI ? {} : { channel: "chrome" },
);
const failure = [],
  results = [];
const evidence =
  process.env.CK_EVIDENCE &&
  path.join(
    process.env.CK_EVIDENCE,
    process.env.CK_LANG === "en" ? "en" : "pt",
  );
if (evidence) fs.mkdirSync(evidence, { recursive: true });
try {
  for (const width of [1280, 320]) {
    const p = await browser.newPage({
      viewport: { width, height: 900 },
      hasTouch: width === 320,
      reducedMotion: "reduce",
    });
    p.setDefaultTimeout(5500);
    let active = "";
    p.on("pageerror", (e) => failure.push([width, active, e.message]));
    await p.route("**/*", (route) => {
      const url = new URL(route.request().url());
      const file = staticFile(url.pathname);
      if (
        url.origin + base !== host ||
        !file ||
        route.request().method() !== "GET"
      ) {
        failure.push([width, active, "unexpected request", url.pathname]);
        return route.abort();
      }
      return route.fulfill({ path: file });
    });
    await p.goto(host + (process.env.CK_LANG === "en" ? "?lang=en" : ""));
    await p.locator(".hero").first().waitFor();
    assert.equal(
      await p.locator("html").getAttribute("lang"),
      process.env.CK_LANG === "en" ? "en" : "pt-BR",
    );
    await p.locator(".hero").first().waitFor();
    await p.addScriptTag({ content: axe.source });
    const apps = [
      "strategy",
      "knowledge",
      "canvas",
      "document",
      "ide",
      "projects",
      "studio",
      "mobile",
    ];
    const other = [
      ["", ".hero"],
      ["guia", ".snippet"],
      ["biblioteca", ".entries"],
      ["builder", ".options"],
      ["comparar", ".cmp-sheet"],
      ["demos", ".dm-directory"],
      ...apps.map((x) => [
        "experiencias/" + x,
        '.xp-room:not([hidden]) [data-kind="' + x + '"]',
      ]),
      ...apps.map((x) => ["demos/" + x, ".play-session"]),
      ...["lancamento", "redacao"].flatMap((x) => [
        ["demos/" + x + "/coordenar/100", ".team-round-source"],
        ["demos/" + x + "/plantao", ".team-shift"],
        ["demos/" + x + "/visita", ".team-guide"],
      ]),
    ];
    const cases = [
      ...items
        .filter(
          (i) =>
            !process.env.CK_APPS_ONLY ||
            [
              "bloco-floating-companion",
              "mascot-playground",
              "agent-composer",
              "bot-coordination",
            ].includes(i.name),
        )
        .map((i) => [i.name, ".prop-list", i.title]),
      ...other,
    ];
    for (const [name, selector, title] of cases) {
      active = name;
      try {
        await p.evaluate((hash) => {
          location.hash = hash;
        }, name);
        if (title)
          await p
            .getByRole("heading", { name: title, level: 1, exact: true })
            .waitFor();
        await p.locator(selector).first().waitFor();
        await p.evaluate(async () => {
          await document.fonts.ready;
          await new Promise((r) =>
            requestAnimationFrame(() => requestAnimationFrame(r)),
          );
        });
        const checks = await p.evaluate(
          async ({ component, scan }) => {
            const el = document.querySelector(".sample,.ck-study-preview");
            const issues = [];
            if (
              component &&
              (!el?.children.length || el.textContent.includes("em preparação"))
            )
              issues.push("empty preview");
            if (document.documentElement.scrollWidth > innerWidth + 1)
              issues.push(
                "page overflow " + document.documentElement.scrollWidth,
              );
            const buttons = [
              ...document.querySelectorAll("button,[role=tab]"),
            ].filter((e) => e.getClientRects().length);
            for (const e of buttons) {
              const css = getComputedStyle(e);
              if (
                parseFloat(css.borderBottomWidth) >
                  parseFloat(css.borderTopWidth) &&
                parseFloat(css.borderBottomLeftRadius) > 0 &&
                css.borderBottomColor !== "rgba(0, 0, 0, 0)"
              )
                issues.push("curved tab " + e.className);
            }
            if (scan) {
              const result = await window.axe.run(document, {
                runOnly: {
                  type: "tag",
                  values: ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"],
                },
              });
              for (const v of result.violations)
                issues.push([
                  v.id,
                  v.nodes
                    .slice(0, 3)
                    .map((n) => [n.target.join(" "), n.failureSummary]),
                ]);
            }
            return { issues, buttons: buttons.length };
          },
          { component: !!title, scan: width === 1280 || !title },
        );
        if (process.env.CK_LANG === "en") {
          const leftovers = await p.evaluate(() => {
            const values = [document.title, ...document.body.innerText.split("\n")];
            for (const el of document.querySelectorAll("[aria-label],[title],[placeholder]")) {
              if (!el.getClientRects().length || el.closest('[lang="pt-BR"]')) continue;
              for (const key of ["aria-label", "title", "placeholder"]) values.push(el.getAttribute(key) || "");
            }
            return [...new Set(values.filter(x => /\b(?:adicionar|arquivos|aguardando|selecionar|conversa|responder|próxima|falhas|mensagem|revisão|editar|enviar|escolher|equipes?|tarefas?|simular|selecionadas|aprovar|decisão|visualizar|personagem|justificativa|desafixar|comparar|remover|perguntar|intervir|trecho|trilha|concluídas|prévia|fonte)\b|\d de \d|\b(?:ção|ções)\b/iu.test(x)))].slice(0, 6);
          });
          if (leftovers.length) failure.push([width, name, "Portuguese UI", leftovers]);
        }
        for (const issue of checks.issues) failure.push([width, name, issue]);
        if (title) {
          const theme = p
            .locator('.live-stage [aria-label="Midnight"]')
            .first();
          if (await theme.count()) {
            await theme.click();
            await p
              .locator('.live-stage .canvas[data-palette="Midnight"]')
              .first()
              .waitFor();
            await p
              .locator('.live-stage [aria-label="Minimal"]')
              .first()
              .click();
          }
        }
        results.push({ width, name, controls: checks.buttons });
        if (evidence && (!title || checks.issues.length))
          await p.screenshot({
            path: path.join(
              evidence,
              (name || "home").replaceAll("/", "-") + "-" + width + ".jpg",
            ),
            quality: 78,
          });
      } catch (e) {
        failure.push([width, name, e.message.slice(0, 180)]);
      }
      if (results.length % 30 === 0)
        console.log(width, results.length, failure.length);
    }
    await p.close();
  }
} finally {
  await browser.close();
  if (evidence)
    fs.writeFileSync(
      path.join(evidence, "audit.json"),
      JSON.stringify({ results, failure }, null, 2),
    );
}
console.log(
  results.length + " page checks, " + failure.length + " issues",
  JSON.stringify(failure.slice(0, 15)),
);
assert.equal(failure.length, 0);
