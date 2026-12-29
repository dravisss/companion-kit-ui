// Mount the built files at the path recorded in the artifact itself. A request
// outside that path is a bug even when a matching file exists at the domain root.
import fs from "node:fs";
import path from "node:path";

export const root = path.resolve("site/dist");
export const registry = JSON.parse(
  fs.readFileSync(path.join(root, "r/registry.json"), "utf8"),
);
export const base = new URL(registry.homepage).pathname.replace(/\/?$/, "/");
export function staticFile(pathname) {
  if (!pathname.startsWith(base)) return null;
  const relative = decodeURIComponent(pathname.slice(base.length));
  const file = path.resolve(root, relative || "index.html");
  return file.startsWith(root + path.sep) &&
    fs.statSync(file, { throwIfNoEntry: false })?.isFile()
    ? file
    : null;
}
