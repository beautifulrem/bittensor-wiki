import { readFileSync } from "node:fs";
import { relative } from "node:path";
import { fileURLToPath } from "node:url";
import { defineLoader } from "vitepress";
import { directory } from "../articles.ts";

export interface Article {
  size: number; // 正文字数
  lead: string; // 目录里的两三句说明
  parts: [title: string, size: number][]; // 二、三级标题，和它下面的字数
}
export declare const data: Record<string, Article>; // 键是网址

const docs = fileURLToPath(new URL("../..", import.meta.url));
// 一个汉字算一个字，一串字母或数字也算一个字。
const count = (text: string) => text.match(/\p{Script=Han}|[\p{L}\p{N}][\p{L}\p{N}.,_]*/gu)?.length ?? 0;
const plain = (text: string) =>
  text
    .replace(/`[^`]*`|<[^>]+>/g, (part) => (part[0] === "`" ? part : "")) // 代码里的尖括号是占位符
    .replace(/\[([^\]]*)\]\([^)]*\)/g, "$1")
    .replace(/[*`]/g, "")
    .trim();

export function measure(source: string): Article {
  const body = source
    .replace(/^---\n[\s\S]*?\n---\n/, "")
    .replace(/<(script|style)[\s\S]*?<\/\1>/g, "")
    .replace(/^\[\^[^\]]+\]:.*(\n(?: {2,}|\t).*)*/gm, "")
    .replace(/\[\^[^\]]+\]/g, "");
  const heads = [...body.matchAll(/^(##|###) (.+)$/gm)];
  const parts = heads.map(({ index, 0: line, 1: { length: level }, 2: title }, i): [string, number] => {
    const next = heads.slice(i + 1).find((head) => head[1].length <= level);
    return [plain(title.replace(/ *\{#.*\}/, "")), count(plain(body.slice(index + line.length, next?.index)))];
  });
  // 开头几句，约 110 字以内，不要指向图、表和别的页面的句子。计算器这类页没有导语，写在 description 里。
  let lead = source.match(/^description: (.+)$/m)?.[1] ?? "";
  for (const block of lead ? [] : body.split(/\n{2,}/)) {
    if (!/^(?!\d+\. )[\p{L}\p{N}*[`]/u.test(block.trim())) continue;
    for (const said of block.replace(/\n/g, "").match(/[^。？]+[。？]/g) ?? []) {
      if (/下图|下表|以下|[见看] ?\[/.test(said)) continue;
      if (lead.length > 39 && (lead + plain(said)).length > 110) break;
      lead += plain(said);
    }
    if (lead) break;
  }
  return {
    size: count(plain(body)),
    lead,
    parts,
  };
}

export default defineLoader({
  watch: ["../../**/*.md"],
  load(files) {
    return Object.fromEntries(
      files.map((file) => [
        "/" + directory(relative(docs, file).replaceAll("\\", "/")),
        measure(readFileSync(file, "utf8")),
      ]),
    );
  },
});
