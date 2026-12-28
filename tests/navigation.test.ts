import assert from "node:assert/strict";
import { readdirSync } from "node:fs";
import test from "node:test";
import { createMarkdownRenderer } from "vitepress";
import config from "../docs/.vitepress/config.ts";
import { sections } from "../docs/.vitepress/sections.ts";

test("目录与侧栏恰好收录每篇文章一次", () => {
  const pages = readdirSync("docs", { recursive: true, encoding: "utf8" })
    .filter((path) => path.endsWith(".md") && path !== "index.md" && !path.startsWith("."))
    .map(
      (path) =>
        "/" +
        path
          .replaceAll("\\", "/")
          .replace(/\/index\.md$/, "/")
          .replace(/\.md$/, "/"),
    );
  const links = sections.flatMap((group) => group.items.map((item) => item.link));
  assert.deepEqual(links.sort(), pages.sort());
});

test("匿名脚注与同名数字标签各有独立的往返链接", async () => {
  const md = await createMarkdownRenderer("docs", config.markdown);
  const html = md.render("甲^[第一条]，乙^[第二条]，丙[^1]。\n\n[^1]: 第三条");
  for (const id of ["1", "2", ":1"]) {
    assert.ok(html.includes(`id="fn${id}"`));
    assert.ok(html.includes(`href="#fn${id}"`));
    assert.ok(html.includes(`href="#fnref${id}"`));
  }
});
