import { data } from "./articles.data";

const SPEED = 400; // 每分钟读多少字

export const readingTime = (size: number) => Math.max(1, Math.round(size / SPEED));

// 链接带小节时，只算那一节。
export function lengthOf(link: string) {
  const [path, part] = link.split("#");
  const { size, parts } = data[path];
  return readingTime(parts.find(([title]) => title === part)?.[1] ?? size);
}
