import { readFileSync } from "node:fs";
import { basename } from "node:path";
import { minutes } from "./incidents.ts";

// 事件总表和各事件页的经过只写在 Markdown 表格里，图从那里读取。
export interface Entry {
  time: string; // 表里写的日期或时刻
  at?: number; // 换算成分钟；写不出具体日期的行没有
  text: string;
  type: string;
  link?: string; // 有单独一页时
}

const plain = (cell: string) =>
  cell
    .replace(/\[\^[^\]]+\]/g, "")
    .replace(/\[([^\]]+)\]\([^)]*\)/g, "$1")
    .replaceAll("`", "")
    .trim();

function entries(source: string, year: string): Entry[] {
  let head: string[] | undefined;
  return source.split("\n").flatMap((line) => {
    year = line.match(/^## (\d{4})$/)?.[1] ?? year;
    if (!line.startsWith("|")) {
      head = undefined;
      return [];
    }
    const cells = line.split("|").slice(1, -1);
    if (!head) {
      head = cells.map(plain);
      return [];
    }
    if (/^\|[\s:|-]+\|$/.test(line)) return [];
    const cell = (name: RegExp) => cells[head!.findIndex((title) => name.test(title))] ?? "";
    const time = plain(cell(/时间|日期/));
    const text = cell(/事件|改动|记录|合计/);
    const page = text.match(/^\s*\[[^\]]+\]\((\d{4}-\d{2}-[\w-]+)\.md\)/)?.[1];
    return [{ time, at: minutes(time, year), text: plain(text), type: plain(cell(/类型/)), link: page && `/events/${page}/` }];
  });
}

declare const data: { events: (Entry & { year: string })[]; steps: Record<string, Entry[]> };
export { data };

export default {
  watch: ["../../events/*.md"],
  load(files: string[]): typeof data {
    const steps: typeof data.steps = {};
    let events: typeof data.events = [];
    for (const file of files) {
      const source = readFileSync(file, "utf8");
      const name = basename(file, ".md");
      if (name === "index")
        events = source.split(/^(?=## )/m).flatMap((part) => {
          const year = part.match(/^## (\d{4})$/m)?.[1];
          return year ? entries(part, year).map((entry) => ({ ...entry, year })) : [];
        });
      const table = source.match(/<Sequence[^>]*>([^]*?)<\/Sequence>/)?.[1];
      if (table) steps[name] = entries(table, name.slice(0, 4));
    }
    return { events, steps };
  },
};
