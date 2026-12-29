import { readArticles } from "./articles.ts";
import { chapterOf } from "./sections.ts";

export interface Preview {
  title: string;
  side?: string; // 标题旁的小字：英文名，或小节所在的文章
  text: string;
}
declare const data: Record<string, Preview>;
export { data };

const short = (text = "") => (text.length > 120 ? text.slice(0, 118).replace(/[，、。；：\s]+$/, "") + "……" : text);

// 链接地址到卡片内容。小节只收正文链接指到过的。
export default {
  watch: ["../**/*.md"],
  async load() {
    const { sections, leads, targets, terms } = await readArticles();
    const pages = sections
      .filter(({ link, page }) => !page || targets.has(link))
      .map(({ link, title, page }): [string, Preview] => [
        link,
        { title, side: page ?? chapterOf(link)?.text, text: short(leads[link]) },
      ]);
    const words = terms.map(({ link, names, english, text }): [string, Preview] => [
      link,
      { title: names.join("、"), side: english, text },
    ]);
    return Object.fromEntries([...pages, ...words]);
  },
};
