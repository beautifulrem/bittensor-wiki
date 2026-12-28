import assert from "node:assert/strict";
import { readdirSync } from "node:fs";
import test from "node:test";
import { createMarkdownRenderer } from "vitepress";
import config from "../docs/.vitepress/config.ts";
import { readTerms } from "../docs/.vitepress/glossary.ts";
import { sections } from "../docs/.vitepress/sections.ts";
import { createSearch, findTerms, nearest } from "../docs/.vitepress/theme/search.ts";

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

test("术语只在正文第一次出现时连到术语表，标题、链接和表格里不标", async () => {
  const md = await createMarkdownRenderer("docs", config.markdown);
  const html = md.render("# 许可\n\n[许可](x.md) 与许可，许可。质押权重高于权重。\n\n| 抽成 |\n|---|\n| 抽成 |");
  assert.deepEqual(
    [...html.matchAll(/class="term"[^>]*>(.+?)</g)].map(([, word]) => word),
    ["许可", "质押权重"],
  );
  const table = md.render("| 用词 |\n|---|\n| 慢线、快线 |", { relativePath: "reference/glossary/index.md" });
  assert.ok(table.includes('<tr id="慢线">'));
});

test("搜索先给术语释义，整句找不到时按词放宽", () => {
  const terms = readTerms("docs");
  const first = (query: string) => findTerms(query, terms)[0]?.names[0];
  assert.deepEqual(["许可", "coldkey", "Validator Permit", "免疫", "什么是 epoch", "验证者"].map(first), [
    "许可",
    "coldkey",
    "许可",
    "免疫期",
    "epoch",
    undefined,
  ]);
  const search = createSearch([
    { link: "/a/", title: "分红", text: "验证者拿到的比例" },
    { link: "/a/#b", title: "抽成", page: "分红", text: "从分红里扣" },
    { link: "/c/", title: "出块", text: "授权节点" },
  ]);
  assert.deepEqual(search("分红").hits.map(({ section }) => section.link), ["/a/", "/a/#b"]);
  assert.equal(search("分红给验证者").hits[0].section.link, "/a/");
  assert.equal(search("如何成为授权节点").hits[0].section.link, "/c/");
  assert.equal(search("量子").hits.length, 0);
  assert.deepEqual(nearest("yumma", ["tempo", "yuma", "evm"], (name) => [name]), ["yuma"]);
});
