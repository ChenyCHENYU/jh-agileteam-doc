/** 校验构建后的站内锚点，包括 Markdown 重写后的链接和 Vue 组件生成的链接。 */
import { readFileSync } from "node:fs";
import { posix, relative } from "node:path";
import { fileURLToPath } from "node:url";
import { walkFiles } from "./lib/walk-files.mjs";

const distDir = fileURLToPath(new URL("../docs/.vitepress/dist/", import.meta.url));
const site = "https://www.jhat.tech";
const pages = new Map();

for (const file of walkFiles(distDir, { test: (name) => name.endsWith(".html") })) {
  const html = readFileSync(file, "utf8");
  const path = relative(distDir, file).replaceAll("\\", "/");
  const ids = new Set([...html.matchAll(/\sid="([^"]+)"/g)].map((match) => match[1]));
  const links = new Set([...html.matchAll(/<a(?=\s)[^>]*?\shref="([^"#]*#[^"]+)"/g)]
    .map((match) => match[1]));
  pages.set(path, { ids, links });
}

const broken = [];
let checked = 0;
for (const [path, { links }] of pages) {
  const source = path === "index.html" || path.endsWith("/index.html")
    ? path.slice(0, -"index.html".length)
    : path.replace(/\.html$/, "");

  for (const link of links) {
    const url = new URL(link.replaceAll("&amp;", "&"), `${site}/${source}`);
    if (url.origin !== site) continue;
    const fragment = url.hash.slice(1).split(":~:", 1)[0];
    if (!fragment) continue;
    const anchor = decodeURIComponent(fragment);
    const target = decodeURIComponent(url.pathname.slice(1));
    const page = pages.get(target) ?? pages.get(`${target}.html`) ?? pages.get(posix.join(target, "index.html"));
    if (!page) continue; // 页面级死链由 check:links 与 VitePress 检查。
    checked++;
    if (!page.ids.has(anchor)) broken.push(`${path} -> ${link}`);
  }
}

console.log(`锚点检查：${checked} 个站内页面锚点链接（按页去重）`);
if (broken.length) {
  console.error(`断锚 ${broken.length} 处：`);
  broken.forEach((link) => console.error("  ✗", link));
  process.exit(1);
}
console.log("全部有效 ✓");
