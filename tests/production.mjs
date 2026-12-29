import { chromium } from "playwright";
import assert from "node:assert/strict";
import fs from "node:fs";
import { base, root, staticFile } from "./dist-site.mjs";
const origin = "https://ck.invalid" + base;
const browser = await chromium.launch(
  process.env.CI ? {} : { channel: "chrome" },
);
try {
  const page = await browser.newPage({ reducedMotion: "reduce" });
  const errors = [];
  page.on("console", (m) => {
    if (m.type() === "error") console.error(m.text().slice(0, 200));
  });
  page.on("pageerror", (e) => console.error(e.message.slice(0, 230)));
  page.on("pageerror", (e) => errors.push(e.message));
  page.setDefaultTimeout(5000);
  await page.route("**/*", async (route) => {
    const url = new URL(route.request().url());
    const file = staticFile(url.pathname);
    if (url.origin + base !== origin || !file) {
      errors.push(url.pathname);
      return route.abort();
    }
    return route.fulfill({ path: file });
  });
  await page.goto(origin);
  await page.locator(".hero").waitFor();
  await page.goto(origin + "#bloco-agent-workspace");
  await page.locator(".prop-list").waitFor();
  await page.getByRole("button", { name: "Midnight" }).click();
  await page.getByRole("button", { name: /Modelo ·/ }).click();
  await page.locator("[cmdk-input]").waitFor();
  assert.equal(
    await page
      .locator(".ck-p-menu")
      .evaluate((el) => getComputedStyle(el).backgroundColor),
    "rgb(30, 38, 50)",
  );
  await page.keyboard.press("Escape");
  await page.getByRole("button", { name: "Iniciar pesquisa" }).click();
  await page
    .getByRole("button", { name: "Aprovar", exact: true })
    .first()
    .waitFor();
  await page.goto(origin + "#guia");
  await page.locator(".snippet").first().waitFor();
  const links = await page
    .locator('.actions a[href^="/"]')
    .evaluateAll((nodes) => nodes.map((n) => n.getAttribute("href")));
  for (const link of links) assert(staticFile(link), link);
  await page.goto(origin + "#demos");
  await page.locator(".team-paths a").first().waitFor();
  assert.equal(await page.locator(".team-paths a").count(), 8);
  await page.locator('.team-paths a[href$="/plantao"]').first().click();
  await page.locator(".team-shift").waitFor();
  await page.goto(origin + "#bot-admin");
  await page.locator(".ck-adm").first().waitFor();
  await page.goto(origin + "#bot-coordination");
  await page.locator(".ck-coord").first().waitFor();
  await page.goto(origin + "#demos/redacao/coordenar");
  await page
    .getByRole("button", { name: "Preparar matéria", exact: true })
    .waitFor();
  await page.goto(origin + "#demos");
  await page.locator('.team-lab-links a[href$="/lancamento/comparar"]').click();
  await page.frameLocator("iframe").nth(1).locator(".ck-coord").waitFor();
  for (const [slug, selector] of [
    ["workspace-sidebar", ".ck-ws-demo"],
    ["workspace-actions", ".ck-workspace-actions"],
    ["workspace-panel", ".ck-workspace-files"],
    ["bot-decision", ".ck-decision"],
    ["artifact-diff", ".ck-artdiff"],
  ]) {
    await page.goto(origin + "#" + slug);
    await page
      .locator(".sample " + selector)
      .first()
      .waitFor();
    assert(fs.statSync(root + "/r/" + slug + ".json").size > 0);
  }
  assert.deepEqual(errors, []);
  console.log("Build offline, tema no menu, missão e links do guia OK.");
} finally {
  await browser.close();
}
