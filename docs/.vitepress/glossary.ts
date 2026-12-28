// 术语表是唯一的来源：正文里的术语标记、预览卡片和搜索都从那张表读。只在构建时运行。
import { readFileSync } from "node:fs";
import { join } from "node:path";
import type { MarkdownRenderer } from "vitepress";

export interface Term {
  link: string;
  names: string[];
  english: string; // 与中文名写法相同时为空
  text: string;
}

const PAGE = "reference/glossary";
const split = (cell: string) => cell.split(/、| \/ /);
// 太常见或一词多义，标出来只会打扰阅读
const COMMON = ["子网", "alpha", "权重", "份额", "发放", "排放", "β"];

// 第一张表的每一行：用词、英文、意思
export function readTerms(docs: string): Term[] {
  const [table] = readFileSync(join(docs, PAGE + ".md"), "utf8").split("\n## ");
  return [...table.matchAll(/^\| (.+?) \| (.*?) ?\| (.+?) \|$/gm)].slice(1).map(([, cell, english, text]) => {
    const names = split(cell);
    const other = english === cell ? "" : english;
    return { link: `/${PAGE}/#${names[0]}`, names, english: other, text: text.replace(/\[([^\]]+)\]\([^)]*\)/g, "$1") };
  });
}

// 每篇正文里第一次出现的术语连到术语表。标题、表格、链接和脚注里不标。
export function markTerms(md: MarkdownRenderer, terms: Term[]) {
  const links = new Map(terms.flatMap(({ link, names }) => names.map((name) => [name, link])));
  const names = [...links.keys()].filter((name) => !COMMON.includes(name)).sort((a, b) => b.length - a.length);
  const pattern = new RegExp(
    names.map((name) => (/^[\w ]+$/.test(name) ? `(?<![\\w-])${name}(?![\\w-])` : name)).join("|"),
    "g",
  );

  md.core.ruler.after("inline", "wiki-terms", ({ tokens, env, Token }) => {
    if (env.relativePath?.startsWith(PAGE)) {
      for (const [i, token] of tokens.entries()) {
        const name = token.type === "tr_open" && split(tokens[i + 2].content)[0];
        if (name && links.has(name)) token.attrSet("id", name);
      }
      return;
    }
    const seen = new Set<string>();
    let skip: string | undefined;
    for (const { type, tag, children } of tokens) {
      const [, kind, end] = type.match(/^(heading|table|footnote_reference|blockquote)_(open|close)$/) ?? [];
      if (end === "open" && (kind !== "blockquote" || tag === "aside")) skip ??= kind;
      if (end === "close" && kind === skip) skip = undefined;
      if (skip || !children) continue;
      let linked = 0;
      for (let i = 0; i < children.length; i++) {
        linked += +(children[i].type === "link_open") - +(children[i].type === "link_close");
        if (linked || children[i].type !== "text") continue;
        const { content } = children[i];
        const found = [...content.matchAll(pattern)].find(([name]) => !seen.has(links.get(name)!));
        if (!found) continue;
        const [name] = found;
        const link = links.get(name)!;
        seen.add(link);
        const make = (type: string, tag: string, nesting: 1 | 0 | -1, content = "") =>
          Object.assign(new Token(type, tag, nesting), { content });
        const open = make("link_open", "a", 1);
        open.attrs = [["class", "term"], ["href", link]];
        const before = make("text", "", 0, content.slice(0, found.index));
        const after = make("text", "", 0, content.slice(found.index + name.length));
        children.splice(i, 1, before, open, make("text", "", 0, name), make("link_close", "a", -1), after);
        i += 3; // 余下的文字接着找
      }
    }
  });
}
