import { shallowRef } from "vue";
import type { Section } from "../articles.ts";
import type { Term } from "../glossary.ts";

export const query = shallowRef(""); // 关掉再打开时还在，404 页也会预先填好
export const openSearch = () => dispatchEvent(new KeyboardEvent("keydown", { key: "k", ctrlKey: true }));

const fold = (text: string) => text.normalize("NFKC").toLowerCase();

const ASKING = /^(怎么|怎样|如何|什么|为什么|哪些|多少|没有|可以|这种|这个)$/; // 问句里的虚词不参与查找

// 查的词正好是术语、只差一两个字，或问句里提到术语时，先给释义。
export function findTerms(query: string, terms: Term[]) {
  const word = fold(query.trim());
  const names = ({ names, english }: Term) => [...names, ...english.split(" / ").filter(Boolean)].map(fold);
  const exact = terms.filter((term) => names(term).includes(word));
  if (exact.length || !word) return exact;
  const close = terms.filter((term) => names(term).some((name) => name.startsWith(word) && word.length * 2 > name.length));
  if (close.length) return close.slice(0, 2);
  const said = ` ${word.replace(/[^\w-]+/g, " ")} `;
  const asked = (name: string) => (/^[\w -]+$/.test(name) ? said.includes(` ${name} `) : name.length > 1 && word.includes(name));
  return terms.filter((term) => names(term).some(asked)).slice(0, 2);
}

const pairs = (text: string) => new Set(Array.from({ length: text.length - 1 }, (_, i) => text.slice(i, i + 2)));
// 两串字有多像，0 到 1，按相邻两字的重合算，打错一个字母也认得出
function alike(a: string, b: string) {
  const [mine, theirs] = [pairs(fold(a)), pairs(fold(b))];
  return (2 * [...mine].filter((pair) => theirs.has(pair)).length) / (mine.size + theirs.size || 1);
}
// 最像的三篇，names 给出每篇拿来比较的几个名字
export function nearest<T>(query: string, list: T[], names: (item: T) => string[]) {
  return list
    .map((item) => ({ item, score: Math.max(...names(item).map((name) => alike(query, name))) }))
    .filter(({ score }) => score > 0.45)
    .sort((a, b) => b.score - a.score)
    .slice(0, 3)
    .map(({ item }) => item);
}

// 没有结果时，找有相同字的术语。
export function nearTerms(query: string, terms: Term[]) {
  const letters = new Set(fold(query).replace(/[\s\w]/g, ""));
  const shared = ({ names }: Term) => new Set([...names.join("")].filter((letter) => letters.has(letter))).size;
  return terms.filter(shared).sort((a, b) => shared(b) - shared(a)).slice(0, 4);
}

// 把整句拆成词。分词器不认识“子网”这类词，会拆成单字，相邻的单字就两两相连。
function split(text: string) {
  const words = new Set<string>();
  let single = "";
  for (const { segment, isWordLike } of new Intl.Segmenter("zh", { granularity: "word" }).segment(text)) {
    const whole = segment.length > 1 || /\w/.test(segment);
    if (isWordLike && (whole || single)) words.add(whole ? segment : single + segment);
    single = whole || !isWordLike ? "" : segment;
  }
  return [...words].filter((word) => !ASKING.test(word));
}

const escape = (word: string) => word.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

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
    // 英文从词头算起，Liquid 里的 uid 只算提到，不加分
    const heads = words.map((word) => new RegExp((/^\w/.test(word) ? "(?<![a-z\\d])" : "") + escape(word), "g"));
    return pages
      .flatMap(({ section, title, page, text }): Hit[] => {
        let score = section.page ? 0 : 1;
        let found = 0;
        for (const [i, word] of words.entries()) {
          if (![title, text, page].some((part) => part.includes(word))) continue;
          const at = title.search(heads[i]);
          found++;
          if (at >= 0) score += (title === word ? 60 : at ? 20 : 30) + (section.page ? 0 : 15);
          else if (page.includes(word)) score += 6;
          score += Math.min(8, text.match(heads[i])?.length ?? 0);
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
    // 整句找不到时拆成词，先要多半的词，再放宽到一个。
    const words = split(typed.join(" "));
    const most = rank(words, Math.ceil(words.length * 0.6) || 1);
    return { words, hits: most.length ? most : rank(words, 1) };
  };
}

// 把文字切成命中与未命中的小段，命中的在奇数位。
export function cut(text: string, words: string[]) {
  if (!words.length) return [text];
  return text.split(new RegExp(`(${words.map(escape).join("|")})`, "gi"));
}

// 命中处的一行字。这句话的开头不远就从开头起，太远就从命中前十来个字里的停顿处起。
export function excerpt(text: string, words: string[]) {
  const spots = words.map((word) => fold(text).indexOf(word)).filter((at) => at >= 0);
  if (!spots.length) return text.slice(0, 90);
  const at = Math.min(...spots);
  const start = text.slice(0, at).search(/[^。！？]*$/);
  const before =
    at - start < 20
      ? text.slice(start, at).replace(/^([”）\s]|（[^）]*） )+/, "") // 上一句的出处写在句号后面
      : "……" + text.slice(at - 14, at).replace(/^[^，、；：）]*[，、；：）]+\s*|^[\w.,]*\s*/, "");
  return before + text.slice(at, at + 90 - before.length);
}

// 最近读过的几篇，最新的在前
export const recent = (): string[] => JSON.parse(localStorage.getItem("wiki:recent") ?? "[]");
export function remember(link: string) {
  localStorage.setItem("wiki:recent", JSON.stringify([link, ...recent().filter((other) => other !== link)].slice(0, 6)));
}
