import { shallowRef } from "vue";
import type { Section } from "../articles.ts";
import type { Term } from "../glossary.ts";

export const query = shallowRef(""); // 关掉再打开时还在，404 页也会预先填好

const fold = (text: string) => text.normalize("NFKC").toLowerCase();

// 查的词正好是术语，或只差一两个字时，先给释义。
export function findTerms(query: string, terms: Term[]) {
  const word = fold(query.trim());
  const names = ({ names, english }: Term) => [...names, ...english.split(" / ").filter(Boolean)].map(fold);
  const exact = terms.filter((term) => names(term).includes(word));
  if (exact.length || !word) return exact;
  return terms.filter((term) => names(term).some((name) => name.startsWith(word) && word.length * 2 > name.length)).slice(0, 2);
}

// 没有结果时，找有相同字的术语。
export function nearTerms(query: string, terms: Term[]) {
  const letters = new Set(fold(query).replace(/[\s\w]/g, ""));
  const shared = ({ names }: Term) => new Set([...names.join("")].filter((letter) => letters.has(letter))).size;
  return terms.filter(shared).sort((a, b) => shared(b) - shared(a)).slice(0, 4);
}

export interface Hit {
  section: Section;
  score: number;
}

export function createSearch(sections: Section[]) {
  const pages = sections.map((section) => {
    const { title, page = "", text } = section;
    return { section, title: fold(title), page: fold(page), text: fold(text) };
  });

  function rank(words: string[], needed: number) {
    const perPage = new Map<string, number>();
    return pages
      .flatMap(({ section, title, page, text }): Hit[] => {
        let score = section.page ? 0 : 1;
        let found = 0;
        for (const word of words) {
          const at = title.indexOf(word);
          const times = text.split(word, 9).length - 1;
          if (at < 0 && !times && !page.includes(word)) continue;
          found++;
          if (at >= 0) score += (title === word ? 60 : at ? 20 : 30) + (section.page ? 0 : 15);
          else if (page.includes(word)) score += 6;
          score += times;
        }
        return found >= needed ? [{ section, score: score + found * 100 }] : [];
      })
      .sort((a, b) => b.score - a.score)
      .filter(({ section }) => {
        const own = section.link.split("#")[0]; // 一篇文章最多占三行
        perPage.set(own, (perPage.get(own) ?? 0) + 1);
        return perPage.get(own)! <= 3;
      })
      .slice(0, 24);
  }

  return (query: string) => {
    const typed = fold(query).split(/\s+/).filter(Boolean);
    if (!typed.length) return { words: typed, hits: [] };
    const hits = rank(typed, typed.length);
    if (hits.length) return { words: typed, hits };
    // 整句找不到时拆成词，再放宽到多半的词。
    const words = [...new Intl.Segmenter("zh", { granularity: "word" }).segment(typed.join(" "))]
      .filter(({ isWordLike, segment }) => isWordLike && (segment.length > 1 || /\w/.test(segment)))
      .map(({ segment }) => segment);
    if (words.length < 2) return { words, hits: words.length ? rank(words, 1) : [] };
    return { words, hits: rank(words, Math.ceil(words.length * 0.6)) };
  };
}

// 把文字切成命中与未命中的小段，命中的在奇数位。
export function cut(text: string, words: string[]) {
  if (!words.length) return [text];
  const escaped = words.map((word) => word.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"));
  return text.split(new RegExp(`(${escaped.join("|")})`, "gi"));
}

// 命中处前后的一行字
export function excerpt(text: string, words: string[]) {
  const spots = words.map((word) => fold(text).indexOf(word)).filter((at) => at >= 0);
  const from = Math.max(0, Math.min(...spots, text.length) - 14);
  return spots.length && from ? "……" + text.slice(from, from + 90) : text.slice(0, 90);
}

// 最近读过的几篇，最新的在前
export const recent = (): string[] => JSON.parse(localStorage.getItem("wiki:recent") ?? "[]");
export function remember(link: string) {
  localStorage.setItem("wiki:recent", JSON.stringify([link, ...recent().filter((other) => other !== link)].slice(0, 6)));
}
