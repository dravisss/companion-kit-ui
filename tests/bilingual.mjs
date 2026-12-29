import { chromium } from "playwright";
import assert from "node:assert/strict";
import { base, staticFile } from "./dist-site.mjs";
const origin = "https://preview.invalid" + base;
const browser = await chromium.launch(
  process.env.CI ? {} : { channel: "chrome" },
);
try {
  for (const width of [1280, 320]) {
    const page = await browser.newPage({
      viewport: { width, height: 860 },
      reducedMotion: "reduce",
      hasTouch: width === 320,
    });
    page.setDefaultTimeout(6000);
    const errors = [];
    page.on("pageerror", (e) => errors.push(e.message));
    await page.route("**/*", (route) => {
      const url = new URL(route.request().url());
      const file = staticFile(url.pathname);
      if (url.origin + base !== origin || !file) {
        errors.push(url.pathname);
        return route.abort();
      }
      return route.fulfill({ path: file });
    });
    await page.goto(origin + "?ai=mock");
    const button = (label) =>
      page.getByRole("button", { name: label, exact: true });
    const toggle = async (lang) => {
      await page.locator(".ck-language:visible").first().click();
      await page.waitForFunction(
        (l) => document.documentElement.lang === l,
        lang,
      );
      assert.equal(new URL(page.url()).searchParams.get("ai"), "mock");
    };
    await button("Aplicar").click();
    await toggle("en");
    await page.getByText("Opening revised · v2", { exact: true }).waitFor();
    await page
      .getByText("Browse components", { exact: true })
      .first()
      .waitFor();
    await page.goto(origin + "?ai=mock#guia");
    await page.getByRole("heading", { name: "Getting started" }).waitFor();
    assert.equal(
      await page.locator(`.guide-sources a[href^="${base}en/"]`).count(),
      9,
    );
    const verifyInstall = async () => {
      const command = await page.locator(".guide .snippet pre").first().innerText();
      assert.match(command, /^npm install @companion-kit\/core@(\S+) @companion-kit\/react@\1$/);
      assert.equal(await page.locator('.guide a[href^="https://www.npmjs.com/package/"]').count(), 2);
    };
    await verifyInstall();
    assert.ok((await page.locator(".guide").innerText()).includes('language="en"'));
    await toggle("pt-BR");
    await verifyInstall();
    assert.ok(!(await page.locator(".guide").innerText()).includes('language="en"'));
    await toggle("en");
    await button("shadcn").click();
    await toggle("pt-BR");
    await page
      .getByRole("heading", { name: "Copie o código para o seu projeto" })
      .waitFor();
    await toggle("en");
    for (const [slug, en, pt] of [
      ["redacao", "Draft article", "Preparar matéria"],
      ["lancamento", "Investigate failures", "Investigar falhas"],
    ]) {
      const hash = "#demos/" + slug + "/coordenar";
      await page.goto(origin + "?ai=mock&lang=en" + hash);
      await button(en).first().waitFor();
      const draft = page.locator(".ck-bd-writer textarea").first();
      await draft.fill("Conversa");
      await toggle("pt-BR");
      assert.equal(await draft.inputValue(), "Conversa");
      assert.equal(new URL(page.url()).hash, hash);
      await draft.fill("");
      await button(pt).first().waitFor();
      await toggle("en");
      await button(en).first().click();
      await page.waitForFunction(
        () => !document.querySelector(".team-round-action button"),
      );
      assert(
        await page.evaluate(
          () => document.documentElement.scrollWidth <= innerWidth + 1,
        ),
      );
    }
    await page.goto(origin + "?ai=mock&lang=en#demos/document");
    const paragraph = page.locator("textarea.gh-copy-0");
    await paragraph.waitFor();
    await button("View app").click();
    assert.match(await paragraph.inputValue(), /April/);
    await paragraph.fill("A line I wrote. Não traduzir.");
    await toggle("pt-BR");
    assert.equal(await paragraph.inputValue(), "A line I wrote. Não traduzir.");
    await toggle("en");
    assert.equal(await paragraph.inputValue(), "A line I wrote. Não traduzir.");
    assert.deepEqual(errors, []);
    console.log(
      "Language, links, saved choice, approval, draft and bot team actions OK",
      width,
    );
    await page.close();
  }
} finally {
  await browser.close();
}
