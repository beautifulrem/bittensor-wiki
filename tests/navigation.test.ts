import assert from "node:assert/strict";
import { readdirSync } from "node:fs";
import test from "node:test";
import { createMarkdownRenderer } from "vitepress";
import config from "../docs/.vitepress/config.ts";
import { sections } from "../docs/.vitepress/sections.ts";
import { measure } from "../docs/.vitepress/theme/articles.data.ts";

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

test("文章导语先于资料栏，保留换行、内部链接和普通引文", async () => {
  const md = await createMarkdownRenderer("docs", config.markdown);
  const html = md.render(
    "# 标题\n\n> **状态**：现行<br>\n> **核对**：v602\n> **相关**：[角色](roles.md)\n\n导语。\n\n> 引文",
  );
  assert.match(html, /<p class="article-lead">导语。<\/p>\s*<aside class="article-meta"/);
  assert.equal(html.match(/<br\s*\/?>/g)?.length, 2);
  assert.ok(html.includes('href="./roles/"'));
  assert.match(html, /<blockquote>\s*<p>引文<\/p>/);
  assert.doesNotMatch(md.render("# 标题\n\n> 普通引文\n\n正文"), /article-meta|article-lead/);
  assert.doesNotMatch(md.render("# 标题\n\n> **核对**：v602\n\n## 标签"), /article-lead/);
});

test("字数不含脚注和标记，二级标题包括它下面的小节", () => {
  const { size, lead, parts } = measure(
    "---\ntitle: 甲\n---\n\n# 标题\n\n> **状态**：现行\n\n第一段有 [链接](a.md)。[^1]\n\n## 二级\n\n三个字\n\n### 三级\n\nv602 两词\n\n## 末节\n\n字\n\n[^1]: 很长的来源",
  );
  assert.equal(lead, "第一段有 链接。");
  assert.deepEqual(parts, [
    ["二级", 8],
    ["三级", 3],
    ["末节", 1],
  ]);
  assert.equal(size, 2 + 4 + 6 + 2 + 3 + 2 + 3 + 2 + 1);
});
