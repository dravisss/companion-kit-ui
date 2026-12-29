import { defineConfig } from "vite";
import { readFileSync, readdirSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";
import { localAiPlugin } from "./ollama";
const publicURL = process.env.COMPANION_ORIGIN
  ? new URL(process.env.COMPANION_ORIGIN)
  : undefined;
const base = publicURL?.pathname.replace(/\/?$/, "/") ?? "/";
export default defineConfig({
  base,
  plugins: [
    localAiPlugin(),
    {
      name: "public-metadata",
      apply: "build",
      transformIndexHtml(html) {
        if (!publicURL) return html;
        const site = publicURL.origin + base;
        return html
          .replace(
            /content="[^"]*\/companion-kit\.jpg"/g,
            'content="' + site + 'companion-kit.jpg"',
          )
          .replace(
            /href="\/(recipes\/react\.md|llms\.txt)"/g,
            'href="' + base + '$1"',
          )
          .replace(
            "</head>",
            '<meta property="og:url" content="' + site + '"></head>',
          );
      },
      writeBundle(options) {
        if (!options.dir) return;
        // Vite copies public Markdown and llms.txt verbatim. Only rewrite the
        // output so local development and future builds retain clean sources.
        const dir = options.dir;
        if (publicURL?.hostname.endsWith(".github.io"))
          writeFileSync(resolve(dir, ".nojekyll"), "");
        for (const file of readdirSync(dir, {
          recursive: true,
          encoding: "utf8",
        })) {
          if (!/\.md$|(^|\/)llms(-full)?\.txt$/.test(file)) continue;
          const target = resolve(dir, file);
          const source = readFileSync(target, "utf8");
          let text = source;
          if (file.endsWith("llms-full.txt")) {
            // A recipe embedded one directory higher must resolve from there.
            text = text.replaceAll("](../", "](");
          }
          if (base !== "/") {
            text = text.replace(
              /(\]\(|[ `])\/(?=(?:r|recipes|downloads|en)\/|(?:SKILL|privacy|CHANGELOG)\.md|(?:LICENSE|THIRD_PARTY_NOTICES|llms-full|llms)\.txt)/g,
              "$1" + base,
            );
          }
          if (text !== source) writeFileSync(target, text);
        }
      },
    },
  ],
  build: {
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (id.endsWith("/english.ts")) return "kit-en";
          if (id.endsWith("/demo-english.ts")) return "demo-en";
          if (id.includes("/packages/core/src/")) return "session";
          if (id.endsWith("/character-art.tsx")) return "mascots";
          if (/\/packages\/(react|core)\/src\//.test(id)) return "kit";
          if (id.includes("/node_modules/")) {
            if (id.includes("/zod/")) return "schemas";
            // Keep React and its consumers together to avoid an initialization cycle.
            return "ui";
          }
        },
      },
    },
  },
});
