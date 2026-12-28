import { readFileSync } from "node:fs";
import { join } from "node:path";

export interface Lesson {
  role: string;
  text: string;
  from: string[]; // 出自哪些事件或机制
}
export declare const data: Lesson[];

const file = join(import.meta.dirname, "../lessons/index.md");

// 教训只写在正文里，图从正文读。句末括号里是来源，没有括号的看句中的链接。
function readLessons(markdown: string) {
  const lessons: Lesson[] = [];
  let role = "";
  for (const line of markdown.split("\n")) {
    if (line.startsWith("## ")) role = line.slice(3);
    if (!line.startsWith("- ")) continue;
    const links = [...line.matchAll(/\[([^\]]+)\]\(/g)].map(([, name]) => name.split(" ")[0]);
    const plain = line.slice(2).replace(/\[([^\]]+)\]\([^)]+\)/g, "$1");
    const source = plain.match(/（([^（）]+)）$/);
    lessons.push({ role, text: source ? plain.slice(0, source.index) : plain, from: source ? source[1].split("、") : links });
  }
  return lessons;
}

export default { watch: [file], load: () => readLessons(readFileSync(file, "utf8")) };
