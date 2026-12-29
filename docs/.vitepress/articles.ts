// 从 Markdown 里抽出标题、导语、分节文字，供预览卡片与搜索使用。只在构建时运行。
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { createMarkdownRenderer, type SiteConfig } from "vitepress";
import { readTerms } from "./glossary.ts";

export interface Section {
  link: string; // 文章地址，小节带 #
  title: string;
  page?: string; // 小节所在的文章
  text: string; // 表格和图里的字排在段落后面，摘要先取到整句
}
type Tokens = ReturnType<Awaited<ReturnType<typeof createMarkdownRenderer>>["parse"]>;

export function directory(path: string) {
  return path.replace(/(^|\/)index\.md(?=#|$)/, "$1").replace(/\.md(?=#|$)/, "/");
}

const words = (tokens: Tokens) =>
  tokens
    .map(({ type, content }) => (/^(text|code_inline)$/.test(type) ? content : type === "softbreak" ? " " : ""))
    .join("")
    .trim();

export async function readArticles() {
  const { VITEPRESS_CONFIG } = globalThis as unknown as { VITEPRESS_CONFIG: SiteConfig };
  const { srcDir, markdown, pages } = VITEPRESS_CONFIG;
  const md = await createMarkdownRenderer(srcDir, markdown);
  const sections: Section[] = [];
  const leads: Record<string, string> = {}; // 每篇和每节的第一段
  const targets = new Set<string>(); // 正文链接指到过的小节
  const extra = new Map<Section, string>(); // 表格和图里的字
  const add = (section: Section, text: string) => extra.set(section, (extra.get(section) ?? "") + text);
  for (const file of pages) {
    const path = join(srcDir, file);
    const own = "/" + directory(file);
    const source = readFileSync(path, "utf8");
    const title = !/^# /m.test(source) && source.match(/^title: (.+)$/m)?.[1]; // 整页由组件画出的文章
    const tokens = md.parse(source.replace(/^---\n[^]*?\n---\n/, ""), { path, relativePath: file });
    let at: Section | undefined;
    let page: string | undefined;
    if (title) sections.push((at = { link: own, title, text: "" }));
    let aside = false; // 资料栏和文末脚注不算正文
    for (const [i, { type, content, children }] of tokens.entries()) {
      if (type === "footnote_block_open" || content.includes('class="article-meta"')) aside = true;
      else if (content.includes("</aside>")) aside = false;
      for (const child of children ?? []) {
        const href = child.type === "link_open" && child.attrGet("class") !== "header-anchor" && child.attrGet("href");
        if (!href || !href.includes("#") || /^[a-z]+:/i.test(href)) continue;
        const { pathname, hash } = new URL(directory(href), "http://wiki" + (href[0] === "#" ? own : "/" + file));
        targets.add(pathname + decodeURIComponent(hash));
      }
      if (aside) continue;
      const { tag, attrGet } = tokens[i - 1] ?? {};
      if (type === "inline" && /^h[1-3]$/.test(tag)) {
        const top = tag === "h1";
        const title = words(children!);
        const link = top ? own : `${own}#${attrGet.call(tokens[i - 1], "id")}`;
        sections.push((at = { link, title, page, text: "" }));
        if (top) page = title;
      } else if (type === "inline" && at) {
        const text = words(children!);
        if (/^t[dh]$/.test(tag)) {
          add(at, text + (tokens[i + 2].type === "tr_close" ? "。" : "，"));
          continue;
        }
        at.text += " " + text;
        if (tag === "p") leads[at.link] ??= text;
      } else if (/^html_/.test(type) && at && !/^\s*<(script|style)/.test(content)) {
        add(at, " " + content.replace(/<[^>]+>|\{\{.*?\}\}/g, " "));
      }
    }
  }
  for (const section of sections)
    section.text = `${section.text} ${extra.get(section) ?? ""}`
      .replace(/\s+/g, " ")
      .replace(/，(?=[，。])|(?<![^。\s])，/g, "") // 空格子不留逗号
      .trim();
  return { sections, leads, targets, terms: readTerms(srcDir) };
}
