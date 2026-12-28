import { readFileSync } from "node:fs";
import { relative } from "node:path";
import { fileURLToPath } from "node:url";
import { defineLoader } from "vitepress";

export interface Article {
  size: number; // 正文字数
  lead: string; // 第一段正文
  parts: [title: string, size: number][]; // 二、三级标题，和它下面的字数
}
export declare const data: Record<string, Article>; // 键是网址

const docs = fileURLToPath(new URL("../..", import.meta.url));
// 一个汉字算一个字，一串字母或数字也算一个字。
const count = (text: string) => text.match(/\p{Script=Han}|[\p{L}\p{N}][\p{L}\p{N}.,_]*/gu)?.length ?? 0;
const plain = (text: string) =>
  text
    .replace(/<[^>]+>/g, "")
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
  const lead = body.split(/\n{2,}/).find((block) => /^[\p{L}\p{N}*[`]/u.test(block.trim())) ?? "";
  return {
    size: count(plain(body)),
    lead: plain(lead.replace(/\n/g, "")),
    parts,
  };
}

export default defineLoader({
  watch: ["../../**/*.md"],
  load(files) {
    return Object.fromEntries(
      files.map((file) => [
        "/" + relative(docs, file).replace(/(index)?\.md$/, "").replace(/([^/])$/, "$1/"),
        measure(readFileSync(file, "utf8")),
      ]),
    );
  },
});
