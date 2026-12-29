import { readFileSync } from "node:fs";
import { join } from "node:path";
import { readArticles, type Section } from "./articles.ts";
import type { Term } from "./glossary.ts";

export interface Library {
  sections: Section[];
  terms: Term[];
  labs: { id: string; name: string; ask: string }[];
}
declare const data: Library;
export { data };

const bench = join(import.meta.dirname, "theme/LabBench.vue"); // 计算器的名字和问题只写在那里

export default {
  watch: ["../**/*.md", bench],
  async load(): Promise<Library> {
    const { sections, terms } = await readArticles();
    const found = readFileSync(bench, "utf8").matchAll(/id: "(.+)",\s+name: "(.+)",\s+ask: "(.+)"/g);
    const labs = [...found].map(([, id, name, ask]) => ({ id, name, ask }));
    return { sections, terms, labs };
  },
};
