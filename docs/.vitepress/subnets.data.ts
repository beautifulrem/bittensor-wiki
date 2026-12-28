import { readFileSync } from "node:fs";
import { join } from "node:path";

export interface Row {
  rank: number;
  name: string;
  work: string;
  page?: string;
  daily: number; // TAO／天
  cap: number; // 千 TAO
  cuts: { keys: number; top: number; size: number }[]; // 每个有外部矿工的机制：外部 coldkey 数、头名占比、占矿工预算几成
  note: string;
}
export declare const data: Row[];

const file = join(import.meta.dirname, "../subnets/overview.md");

// 数字只写在正文的两张表里，图从表里读。
export default {
  watch: [file],
  load(): Row[] {
    const cells = readFileSync(file, "utf8")
      .split("\n")
      .filter((line) => line.startsWith("| "))
      .map((line) => line.slice(2, -1).split("|").map((cell) => cell.trim()));
    const plain = (text: string) => text.replace(/\[([^\]]+)\]\([^)]+\)/g, "$1");
    return cells
      .filter(([rank, name]) => /^\d+$/.test(rank) && /SN\d/.test(name))
      .map(([rank, title, work, daily, , cap]) => {
        const name = plain(title).replace(/^SN\d+ /, "");
        const [, counts, tops, note] = cells.find(([other]) => other === name)!;
        const keys = [...counts.matchAll(/\d+ \/ (\d+)/g)].map(([, n]) => +n);
        const share = note.match(/(\d)∶(\d)/); // 两个机制怎么分预算，没写就各半
        const cuts = tops
          .split("、")
          .map((top, i) => ({ keys: keys[i], top: parseFloat(top), size: share ? +share[i + 1] / 10 : 1 }))
          .filter(({ top }) => top); // “无”表示没有外部矿工
        for (const cut of cuts) if (!share) cut.size = 1 / cuts.length;
        return { rank: +rank, name, work, page: title.match(/\((\w+)\.md\)/)?.[1], daily: +daily, cap: parseInt(cap), cuts, note: plain(note) };
      });
  },
};
