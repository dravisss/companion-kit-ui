import { chromium } from "playwright";
import axe from "axe-core";
import fs from "node:fs";
const b = await chromium.launch({ channel: "chrome" });
const errors = {};
try {
  const p = await b.newPage({
    viewport: { width: 1360, height: 1000 },
    reducedMotion: "reduce",
  });
  await p.goto(process.env.CK_ORIGIN || "http://127.0.0.1:5186/");
  await p.locator(".hero").waitFor();
  await p.addScriptTag({ content: axe.source });
  for (const key of [
    "",
    "builder",
    "comparar",
    ...[
      "strategy",
      "knowledge",
      "canvas",
      "document",
      "ide",
      "projects",
      "studio",
      "mobile",
    ].map((k) => "experiencias/" + k),
    "guia",
    "biblioteca",
    ...JSON.parse(
      fs.readFileSync("site/public/r/registry.json", "utf8"),
    ).items.map((x) => x.name),
  ]) {
    await p.evaluate((key) => {
      location.hash = key;
    }, key);
    await p
      .locator(
        {
          "": ".hero",
          builder: ".options",
          comparar: ".cmp-sheet",
          guia: ".snippet",
          biblioteca: ".entries",
        }[key] ??
          (key.startsWith("experiencias/")
            ? '.xp-room:not([hidden]) [data-kind="' + key.split("/")[1] + '"]'
            : ".prop-list"),
      )
      .first()
      .waitFor({ timeout: 4000 });
    const violations = await p.evaluate(async () => {
      const data = await window.axe.run(document, {
        runOnly: {
          type: "tag",
          values: ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"],
        },
      });
      return data.violations.map((x) => [
        x.id,
        x.nodes.map((n) => [n.target.join(" "), n.failureSummary]),
      ]);
    });
    for (const [id, nodes] of violations)
      for (const [target, summary] of nodes)
        errors[id + " " + target] = { summary, key };
  }
  console.log(JSON.stringify(errors, null, 2));
  if (Object.keys(errors).length) process.exitCode = 1;
} finally {
  await b.close();
}
