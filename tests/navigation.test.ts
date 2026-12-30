import assert from "node:assert/strict";
import { existsSync, readdirSync, readFileSync } from "node:fs";
import test from "node:test";
import { createMarkdownRenderer } from "vitepress";
import config from "../docs/.vitepress/config.ts";
import { readTerms } from "../docs/.vitepress/glossary.ts";
import { sections } from "../docs/.vitepress/sections.ts";
import { measure } from "../docs/.vitepress/theme/articles.data.ts";
import { createSearch, excerpt, findTerms, nearest } from "../docs/.vitepress/theme/search.ts";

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

function webpSize(path: string): [width: number, height: number] {
  const buf = readFileSync(path);
  assert.equal(buf.toString("ascii", 0, 4), "RIFF", `${path} 非 RIFF 容器`);
  assert.equal(buf.toString("ascii", 8, 12), "WEBP", `${path} 非 WebP 图像`);
  const chunk = buf.toString("ascii", 12, 16);
  if (chunk === "VP8X") return [1 + buf.readUIntLE(24, 3), 1 + buf.readUIntLE(27, 3)];
  if (chunk === "VP8L") {
    const bits = buf.readUInt32LE(21);
    return [1 + (bits & 0x3fff), 1 + ((bits >> 14) & 0x3fff)];
  }
  assert.equal(chunk, "VP8 ", `${path} 未知的 WebP 块类型：${chunk}`);
  return [buf.readUInt16LE(26) & 0x3fff, buf.readUInt16LE(28) & 0x3fff];
}

test("正文示意图文件齐全且尺寸与二进制一致，单篇交互组件不超过一个", () => {
  const pages = readdirSync("docs", { recursive: true, encoding: "utf8" }).filter(
    (path) => path.endsWith(".md") && !path.startsWith("."),
  );
  let images = 0;
  for (const path of pages) {
    const source = readFileSync("docs/" + path, "utf8")
      .replace(/```[\s\S]*?```/g, "")
      .replace(/`[^`\n]+`/g, "");
    const widgets = source.match(/<(?:[A-Z][A-Za-z]*Lab|CaseSwitch|Sequence)\b/g) ?? [];
    assert.ok(widgets.length <= 1, `${path} 嵌入了多个三维试算器或时间轴：${widgets.join(", ")}`);
    for (const tag of source.match(/<img\b[^>]*>/g) ?? []) {
      const src = tag.match(/\bsrc="([^"]+)"/)?.[1];
      const alt = tag.match(/\balt="([^"]+)"/)?.[1]?.trim();
      const width = Number(tag.match(/\bwidth="(\d+)"/)?.[1]);
      const height = Number(tag.match(/\bheight="(\d+)"/)?.[1]);
      assert.ok(src?.startsWith("/images/") && src.endsWith(".webp"), `${path} 图片路径异常：${tag}`);
      const file = "docs/public" + src;
      assert.ok(existsSync(file), `${path} 缺少图片文件：${src}`);
      assert.ok(alt && alt.length >= 10, `${path} 图片缺少完整 alt：${src}`);
      const [actualWidth, actualHeight] = webpSize(file);
      assert.deepEqual([width, height], [actualWidth, actualHeight], `${path} 图片宽高与文件头不符：${src}`);
      images++;
    }
  }
  assert.ok(images >= 35, `全站正文示意图数量不足：${images}`);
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

test("文章导语先于资料栏，逐项列出，保留内部链接和普通引文", async () => {
  const md = await createMarkdownRenderer("docs", config.markdown);
  const html = md.render(
    "# 标题\n\n> **状态**：现行<br>\n> **核对**：v602\n> **相关**：[角色](roles.md)\n\n导语。\n\n> 引文",
  );
  assert.match(html, /<p class="article-lead">导语。<\/p>\s*<aside class="article-meta"/);
  assert.deepEqual(
    [...html.matchAll(/<dt>(.*?)<\/dt><dd>(.*?)<\/dd>/g)].map(([, name, value]) => [name, value]),
    [
      ["状态", "现行"],
      ["核对", "v602"],
      ["相关", '<a href="./roles/">角色</a>'],
    ],
  );
  assert.match(html, /<blockquote>\s*<p>引文<\/p>/);
  assert.doesNotMatch(md.render("# 标题\n\n> 普通引文\n\n正文"), /article-meta|article-lead/);
  assert.doesNotMatch(md.render("# 标题\n\n> **核对**：v602\n\n## 标签"), /article-lead/);
});

test("数量不当代码排，长标识符在词界断开，日期和带单位的数不折行", async () => {
  const md = await createMarkdownRenderer("docs", config.markdown);
  const html = md.render("`1 × 13.17% = 0.1317` `v602` `NetworkRegistrationAllowed` 2026-12-26");
  assert.ok(html.includes('<span class="amount tight">1 × 13.17% =\u00a00.1317</span>'));
  // 更长的算式，以及表格里的，仍然可以折行。
  assert.ok(md.render("`0.5 × 41% × 7,200 = 1,476`").includes('<span class="amount">'));
  assert.ok(md.render("|甲|\n|---|\n|`1 × 13.17% = 0.1317`|").includes('<span class="amount">'));
  assert.ok(html.includes('<code class="tight">v602</code>'));
  assert.ok(
    md.render("`btcli query subnets --netuid 1`").includes('<span class="tight">--netuid</span>'),
  );
  assert.ok(html.includes("<code>Network<wbr>Registration<wbr>Allowed</code>"));
  assert.ok(html.includes('<span class="tight">2026-12-26</span>'));
  assert.ok(md.render("保护 60 天").includes('<span class="tight">60 天</span>'));
});

test("宽表在手机上按内容堆叠、提首列或滚动", async () => {
  const md = await createMarkdownRenderer("docs", config.markdown);
  const long = "先乘质押再记份额，再按列归一，最后按列求和";
  const wordy = md.render(`|名|甲|乙|丙|\n|---|---|---|---|\n|一|${long}|${long}|1|`);
  assert.ok(wordy.includes('<div class="table stack">'));
  assert.ok(wordy.includes(`<td data-label="甲">${long}</td>`));
  const named = md.render("|存储项|主网|测试网|\n|---|---|---|\n|EmissionGateExponent|10,499,999.689133872|10,499,999.689133872|");
  assert.ok(named.includes('<div class="table lift">'));
  const numbers = md.render(
    `|名${"|未成熟比例".repeat(5)}|\n|---${"|---".repeat(5)}|\n|一${"|0.08".repeat(5)}|`,
  );
  assert.ok(numbers.includes('<div class="table wide">'));
  assert.ok(numbers.includes('<td class="tight">0.08</td>'));
});

test("术语只在正文第一次出现时连到术语表，标题、链接、资料栏和表格里不标", async () => {
  const md = await createMarkdownRenderer("docs", config.markdown);
  const html = md.render("# 许可\n\n[许可](x.md) 与许可，许可。质押权重高于权重。\n\n| 抽成 |\n|---|\n| 抽成 |");
  assert.deepEqual(
    [...html.matchAll(/class="term"[^>]*>(.+?)</g)].map(([, word]) => word),
    ["许可", "质押权重"],
  );
  assert.doesNotMatch(md.render("# 标题\n\n> **状态**：许可\n\n导语"), /class="term"/);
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
  const latin = createSearch([
    { link: "/liquid/", title: "Liquid Alpha", text: "liquid liquid" },
    { link: "/seat/", title: "席位", text: "一个 UID 是一个席位" },
  ]);
  assert.deepEqual(latin("UID").hits.map(({ section }) => section.link), ["/seat/", "/liquid/"]);
  assert.deepEqual(nearest("yumma", ["tempo", "yuma", "evm"], (name) => [name]), ["yuma"]);
});

test("搜索摘要从整句开头起，离得太远才截断", () => {
  assert.equal(excerpt("预算不变。奖励减半后，矿工收入下降。", ["减半"]), "奖励减半后，矿工收入下降。");
  assert.equal(excerpt("只有标题命中。", ["减半"]), "只有标题命中。");
  assert.equal(excerpt("先看公告。（甲） 奖励减半了。", ["减半"]), "奖励减半了。");
  const far = "从这里开始有一句很长很长的话，没有停下来，直到最后才说到减半。";
  assert.equal(excerpt(far, ["减半"]), "……没有停下来，直到最后才说到减半。");
  assert.equal(excerpt("这一句先说别的事情说了很久也没有停，它按需求浮动，约 72 分钟减半。", ["减半"]), "……约 72 分钟减半。");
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

test("目录里的说明跳过半句和指路的句子，保留占位符，过长时停在句号", () => {
  assert.equal(measure("来源带以下标签：\n\n用 `btcli --netuid <n>` 查。见 [源码](a.md)。下图可拖动。").lead, "用 btcli --netuid <n> 查。");
  assert.equal(measure(`${"长".repeat(60)}。${"长".repeat(60)}。`).lead, "长".repeat(60) + "。");
  assert.equal(measure("---\ndescription: 八个计算器。\n---\n\n正文。").lead, "八个计算器。");
});
