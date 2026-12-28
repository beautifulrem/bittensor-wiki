import { readArticles, type Section } from "./articles.ts";
import type { Term } from "./glossary.ts";

export interface Library {
  sections: Section[];
  terms: Term[];
  labs: string[];
}
declare const data: Library;
export { data };

export default {
  watch: ["../**/*.md"],
  async load(): Promise<Library> {
    const { sections, terms, labs } = await readArticles();
    return { sections, terms, labs };
  },
};
