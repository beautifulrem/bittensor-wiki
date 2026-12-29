import { useData } from "vitepress";
import { computed } from "vue";
import { sections } from "../sections";

export const articles = sections.flatMap(({ items }) => items);
export const total = articles.length - 1; // 目录页自己不算一篇

// 当前文章在目录里的位置
export function usePlace() {
  const { page } = useData();
  const path = computed(() => "/" + page.value.relativePath.replace(/index\.md$/, ""));
  const chapter = computed(() => sections.find(({ items }) => items.some(({ link }) => link === path.value)));
  const at = computed(() => chapter.value?.items.findIndex(({ link }) => link === path.value) ?? -1);
  return { path, chapter, at };
}
