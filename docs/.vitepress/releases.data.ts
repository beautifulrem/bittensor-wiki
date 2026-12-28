import { readFileSync } from "node:fs";
import { join } from "node:path";

export interface Release {
  name: string;
  date: string;
  note?: string; // 列入“重要版本”的才有
}
export declare const data: Release[];

const file = join(import.meta.dirname, "../history/runtime-releases.md");

// 版本只写在正文的两张表里，图从表里读。
export default {
  watch: [file],
  load(): Release[] {
    const markdown = readFileSync(file, "utf8");
    const notes = new Map(
      [...markdown.matchAll(/^\| [\d-]{10} \| \[([^\]]+)\]\S+ \| (.+) \|$/gm)].map(([, name, note]) => [name, note]),
    );
    return [...markdown.matchAll(/^\| (\d{4}-\d{2}) \| (\d+) \| (.+) \|$/gm)].flatMap(([, month, count, list]) => {
      const releases = [...list.matchAll(/([\w.-]+)（(\d+)）/g)].map(([, name, day]) => ({
        name,
        date: `${month}-${day.padStart(2, "0")}`,
        note: notes.get(name),
      }));
      if (releases.length !== +count) throw new Error(`${month} 写着 ${count} 个版本，实际列了 ${releases.length} 个`);
      return releases;
    });
  },
};
