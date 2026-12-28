<script setup lang="ts">
import { useRouter } from "vitepress";
import { computed, onMounted, ref } from "vue";
import { sections } from "../sections";
import { data } from "./articles.data";
import Blocks from "./Blocks.vue";
import { useSpring } from "./motion";
import { useNarrow } from "./narrow";
import { opened } from "./opened";
import { minutes } from "./minutes";
import type { Mark, Solid } from "./solids";
import { stories } from "./stories";

const asked = stories.flatMap(({ steps }) => steps);
const ROW = 9; // 一排最多摆几块，多的换到下一排
let deep = 0;
const shelves: { text: string; z: number }[] = [];
const pages = sections.flatMap(({ text: group, items }) => {
  const top = deep;
  shelves.push({ text: group, z: top });
  deep += Math.ceil(items.length / ROW);
  return items
    .filter(({ link }) => link !== "/directory/")
    .map(({ text, link }, i) => {
      const { size, lead, parts } = data[link];
      const asks = asked.filter(([, , href]) => href.split("#")[0] === link).map(([ask]) => ask);
      const [x, z] = [(i % ROW) - (ROW - 1) / 2, top + Math.floor(i / ROW)];
      return { link, text, group, x, z, size, lead, inside: [...asks, ...parts.map(([title]) => title)] };
    });
});
const narrow = useNarrow();
const label = computed(() => (narrow.value ? 0 : 2.4)); // 左边留给章名
const X = (n: number) => n * 0.86 + label.value / 2;
const Z = (n: number) => (n - (deep - 1) / 2) * 0.72;
type Page = (typeof pages)[number];

const query = ref("");
const words = computed(() => query.value.toLowerCase().split(/\s+/).filter(Boolean));
const has = (text: string, word: string) => text.toLowerCase().includes(word);
const found = computed(() =>
  pages
    .filter(({ text, group, lead, inside }) => words.value.every((word) => has([group, text, lead, ...inside].join("\n"), word)))
    .map((page) => {
      // 标题里没有的词，指出它在哪个小节或导语里
      const rest = words.value.filter((word) => !has(page.group + page.text, word));
      const hint = rest.length ? (page.inside.find((title) => rest.some((word) => has(title, word))) ?? around(page.lead, rest[0])) : "";
      return { ...page, hint };
    }),
);
const groups = computed(() =>
  sections
    .map(({ text }) => ({ text, items: found.value.filter(({ group }) => group === text) }))
    .filter(({ items }) => items.length),
);
function around(text: string, word: string) {
  const at = Math.max(0, text.toLowerCase().indexOf(word) - 6);
  return (at ? "…" : "") + text.slice(at, at + 16) + "…";
}
// 把一段文字按匹配的词切开，奇数段是匹配的部分。
function split(text: string) {
  if (!words.value.length) return [text];
  const any = words.value.map((word) => word.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")).join("|");
  return text.split(new RegExp(`(${any})`, "gi"));
}

const lit = ref<string>();
const shown = computed((): Page | undefined => pages.find(({ link }) => link === lit.value) ?? (words.value.length ? found.value[0] : undefined));
const seen = ref<string[]>([]);

// 一块是一篇，高度是字数。不匹配的压到底板上，选中的长高一截，露到前排上面。
const tall = useSpring(() => {
  const kept = new Set(found.value.map(({ link }) => link));
  const up = shown.value?.link;
  return pages.map(({ link, size }) => (kept.has(link) ? 0.1 + size / 3000 : 0.05) + (link === up ? 0.4 : 0));
});
const solids = computed(() =>
  pages.map(({ link, x, z }, i): Solid => ({
    key: link,
    x: X(x),
    z: Z(z),
    w: 0.76,
    d: 0.56,
    h: tall.value[i],
    tone: found.value.some((page) => page.link === link) ? 0 : 0.5,
    blue: Number(link === shown.value?.link),
  })),
);

const marks = computed(() =>
  shelves.map(({ text, z }): Mark => ({
    key: text, at: [X(-ROW / 2), 0.05, Z(z)], text, side: "left", blue: text === shown.value?.group,
  })),
);

const router = useRouter();
// 触屏先点亮，再从下面的说明进文章
function enter(link?: string) {
  if (link && matchMedia("(hover: hover)").matches) router.go(link);
}
const box = ref<HTMLInputElement>();
const index = ref<HTMLElement>();
function move(event: KeyboardEvent) {
  const links = [...index.value!.querySelectorAll("a")];
  const at = links.indexOf(document.activeElement as HTMLAnchorElement);
  if (event.isComposing) return; // 输入法还在选字
  if (event.key === "Enter" && event.target === box.value) links[0]?.click();
  if (event.key === "Escape") clear();
  if (event.key !== "ArrowDown" && event.key !== "ArrowUp") return;
  event.preventDefault();
  (links[at + (event.key === "ArrowDown" ? 1 : -1)] ?? (at < 0 ? undefined : box.value))?.focus();
}
function clear() {
  query.value = "";
  box.value!.focus();
}
// 全文搜索框打开时会读取上次的词，先把当前的词放进去。
function searchAll() {
  sessionStorage.setItem("vitepress:local-search-filter", query.value);
  document.querySelector<HTMLElement>(".DocSearch-Button")!.click();
}
onMounted(() => (seen.value = opened()));
</script>

<template>
  <div class="index" @keydown="move">
    <div class="desk">
      <h1 id="全部目录">全部目录</h1>
      <div class="box">
        <input ref="box" v-model="query" type="search" aria-label="筛选目录" placeholder="查标题和小节，如 钱包 停摆" @input="lit = undefined" />
        <span role="status">{{ found.length }} 篇</span>
        <button v-if="query" type="button" @click="clear">清除</button>
      </div>
      <Blocks
        :solids="solids"
        :marks="narrow ? [] : marks"
        :stage="[ROW * 0.86 + label, 0.6, Z(deep) * 2]"
        :yaw="-0.2"
        :pitch="0.92"
        :pad="[6, 6, 10]"
        alt="全部文章的积木图。一排是一章，一块是一篇，高度是字数。"
        @update:lit="lit = $event ?? lit"
        @pointerleave="$event.pointerType === 'mouse' && (lit = undefined)"
        @pick="enter"
      />
      <section class="about">
        <template v-if="shown">
          <h2><a :href="shown.link">{{ shown.text }}</a></h2>
          <small>{{ shown.group }}，约 {{ minutes(shown.size) }} 分钟{{ seen.includes(shown.link) ? "，打开过" : "" }}</small>
          <p>{{ shown.lead }}</p>
        </template>
        <p v-else>
          一排是一章，一块是一篇，越高越长。全部文章<a href="/mechanisms/parameters/">按 2026-12-26 的主网核对，运行时 v602</a>。
        </p>
      </section>
    </div>
    <nav ref="index" aria-label="全部目录">
      <section v-for="group in groups" :key="group.text" :id="group.text">
        <h2>{{ group.text }}</h2>
        <a
          v-for="page in group.items"
          :key="page.link"
          :href="page.link"
          :class="{ on: shown?.link === page.link }"
          @pointerenter="lit = page.link"
          @pointerleave="lit = undefined"
          @focus="lit = page.link"
          @blur="lit = undefined"
        >
          <template v-for="(part, i) in split(page.text)" :key="i"><mark v-if="i % 2">{{ part }}</mark><template v-else>{{ part }}</template></template>
          <small v-if="page.hint"><template v-for="(part, i) in split(page.hint)" :key="i"><mark v-if="i % 2">{{ part }}</mark><template v-else>{{ part }}</template></template></small>
        </a>
      </section>
      <p v-if="!found.length">
        标题、小节和导语里都没有。<button type="button" @click="searchAll">在正文里搜“{{ query }}”</button>
      </p>
    </nav>
  </div>
</template>

<style scoped>
.index {
  display: grid;
  grid-template-columns: 500px minmax(0, 1fr);
  align-items: start;
  gap: 48px;
  margin-top: 28px;
}
.desk {
  --tall: 500px;
  --tall-phone: 330px;
  position: sticky;
  top: calc(var(--vp-nav-height) + 20px);
}
.vp-doc .index h1 {
  margin: 0 0 12px;
  font-size: 40px;
}
.box {
  position: relative;
}
.box input {
  width: 100%;
  height: 48px;
  padding: 0 72px 0 14px;
  border: 2px solid var(--ink);
  font-size: 16px;
}
.box input::-webkit-search-cancel-button {
  display: none;
}
.box span,
.box button {
  position: absolute;
  top: 0;
  right: 14px;
  line-height: 48px;
  font-variant-numeric: tabular-nums;
}
.box span {
  color: var(--muted);
}
.box:has(button) span {
  right: 66px;
}
.box:has(button) input {
  padding-right: 126px;
}
.box button {
  right: 0;
  padding: 0 14px;
  color: var(--blue);
}
.about {
  min-height: 164px;
}
.vp-doc .about h2 {
  margin: 0;
  font-size: 20px;
  line-height: 1.4;
}
.about h2 a {
  color: var(--blue);
  text-decoration: none;
}
.about small,
nav small {
  color: var(--muted);
  font-size: 13px;
}
.vp-doc .about p {
  display: -webkit-box;
  overflow: hidden;
  margin: 6px 0 0;
  font-size: 15px;
  line-height: 1.65;
  -webkit-box-orient: vertical;
  -webkit-line-clamp: 4;
}
nav {
  columns: 3;
  column-gap: 28px;
}
nav section {
  margin-bottom: 14px;
}
.vp-doc nav h2 {
  margin: 0;
  font-size: 16px;
  font-weight: 700;
  line-height: 30px;
  break-after: avoid;
}
.vp-doc nav a {
  display: block;
  padding: 2px 0;
  color: var(--ink);
  font-size: 15px;
  line-height: 24px;
  text-decoration: none;
  break-inside: avoid;
}
nav small {
  display: block;
  overflow: hidden;
  line-height: 18px;
  text-overflow: ellipsis;
  white-space: nowrap;
}
nav mark {
  background: none;
  color: var(--blue);
  font-weight: 650;
}
.vp-doc nav a.on {
  box-shadow: -8px 0 var(--blue), 8px 0 var(--blue);
  background: var(--blue);
  color: var(--paper);
}
nav a.on :is(mark, small) {
  color: inherit;
}
nav p button {
  color: var(--blue);
  text-decoration: underline;
  text-underline-offset: 4px;
}
@media (max-width: 1240px) {
  .index {
    grid-template-columns: 380px minmax(0, 1fr);
    gap: 36px;
  }
  nav {
    columns: 2;
  }
}
@media (max-width: 860px) {
  .index {
    grid-template-columns: minmax(0, 1fr);
    gap: 12px;
    margin-top: 20px;
  }
  .desk {
    position: static;
  }
  .about {
    min-height: 108px;
  }
  .vp-doc .about p {
    -webkit-line-clamp: 2;
  }
  .vp-doc .index h1 {
    margin-bottom: 8px;
    font-size: 32px;
  }
  nav {
    column-gap: 18px;
  }
  .vp-doc nav h2 {
    line-height: 40px;
  }
  .vp-doc nav a {
    padding: 12px 0;
    line-height: 20px;
    text-wrap: balance;
  }
}
</style>
