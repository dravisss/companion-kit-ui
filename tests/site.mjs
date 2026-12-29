import { chromium } from "playwright";
import assert from "node:assert/strict";
import fs from "node:fs";
const browser = await chromium.launch({ channel: "chrome" });
const errors = [];
try {
  for (const width of [1280, 320]) {
    const page = await browser.newPage({
      viewport: { width, height: 850 },
      reducedMotion: "reduce",
    });
    page.on("pageerror", (e) => errors.push(e.message));
    page.setDefaultTimeout(4500);
    await page.goto(process.env.CK_ORIGIN || "http://127.0.0.1:5186/");
    const reg = JSON.parse(
      fs.readFileSync("site/public/r/registry.json", "utf8"),
    );
    for (const { name, title } of reg.items) {
      await page.evaluate((n) => {
        location.hash = n;
      }, name);
      await page
        .getByRole("heading", { name: title, exact: true, level: 1 })
        .waitFor();
      await page.locator(".prop-list").waitFor();
      await page.evaluate(
        () =>
          new Promise((r) =>
            requestAnimationFrame(() => requestAnimationFrame(r)),
          ),
      );
      const fault = await page.evaluate(() => {
        const e = document.querySelector(".sample,.ck-study-preview");
        for (const button of document.querySelectorAll('button,[role="tab"]')) {
          const css = getComputedStyle(button);
          if (
            button.getClientRects().length &&
            parseFloat(css.borderBottomWidth) >
              parseFloat(css.borderTopWidth) &&
            parseFloat(css.borderBottomLeftRadius) > 0 &&
            css.borderBottomColor !== "rgba(0, 0, 0, 0)"
          )
            return "Borda inferior curva em " + button.outerHTML.slice(0, 130);
        }
        return !e ||
          !e.children.length ||
          e.textContent.includes("em preparação")
          ? "missing"
          : document.body.scrollWidth > innerWidth + 1
            ? "overflow " + document.body.scrollWidth
            : "";
      });
      if (fault) errors.push([name, width, fault]);
    }
    console.log(width, reg.items.length, "rotas", errors);
    await page.close();
  }
  assert.deepEqual(errors, []);
} finally {
  await browser.close();
}
