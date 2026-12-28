<script setup lang="ts">
// 找不到页面时，把十二章画成十二摞积木，高度是篇数。指着一摞，下面换成那一章的文章。
import { useRoute } from "vitepress";
import { computed, ref, watch } from "vue";
import { sections } from "../sections";
import Blocks from "./Blocks.vue";
import { articles } from "./place";
import { query } from "./search";
import type { Mark, Solid } from "./solids";

const route = useRoute();
const asked = computed(() => decodeURIComponent(route.path).replace(/\.html$/, ""));
const word = computed(() => asked.value.split("/").filter(Boolean).at(-1)?.replace(/[-_]+/g, " ") ?? "");

const pairs = (text: string) => new Set(Array.from({ length: text.length - 1 }, (_, i) => text.slice(i, i + 2)));
const near = computed(() => {
  const mine = pairs(asked.value.toLowerCase());
  return articles
    .map((article) => {
      const theirs = pairs(article.link);
      return { ...article, alike: (2 * [...mine].filter((pair) => theirs.has(pair)).length) / (mine.size + theirs.size) };
    })
    .filter(({ alike }) => alike > 0.45)
    .sort((a, b) => b.alike - a.alike)
    .slice(0, 3);
});

const chosen = ref("");
watch(
  near,
  ([best]) => {
    chosen.value = (sections.find(({ items }) => items.some(({ link }) => link === best?.link)) ?? sections[0]).text;
  },
  { immediate: true },
);
const chapter = computed(() => sections.find(({ text }) => text === chosen.value)!);

const lit = ref<string>();
const EMPTY = "这一页";
function point(key?: string) {
  lit.value = key;
  if (key && key !== EMPTY) chosen.value = key;
}
const TALL = 0.24; // 每篇的高度
const solids = computed((): Solid[] => [
  ...sections.map(({ text, items }, i) => {
    return { key: text, x: i - 6, z: 0, w: 0.84, d: 1.5, h: items.length * TALL, blue: Number(text === chosen.value) };
  }),
  { key: EMPTY, x: 6, z: 0, w: 0.84, d: 1.5, h: 0.06, tone: 1 },
]);
const marks = computed((): Mark[] => {
  const i = sections.indexOf(chapter.value);
  const { text, items } = chapter.value;
  return [
    { key: "chosen", at: [i - 6, items.length * TALL, -0.75], text, note: `${items.length} 篇`, blue: true },
    { key: "empty", at: [6, 0, 0.75], text: "空位", side: "bottom" },
  ];
});

function search() {
  query.value = word.value;
  dispatchEvent(new KeyboardEvent("keydown", { key: "k", ctrlKey: true }));
}
</script>

<template>
  <main class="missing">
    <header>
      <h1>没有这一页</h1>
      <p><code>{{ asked }}</code> 不在目录里。</p>
      <template v-if="near.length">
        <p>地址相近的文章：</p>
        <ul>
          <li v-for="{ link, text } in near" :key="link"><a :href="link">{{ text }}</a></li>
        </ul>
      </template>
      <p class="ways">
        <button type="button" @click="search">{{ word ? `搜索“${word}”` : "搜索全站" }}</button>
        <a href="/directory/">全部目录</a>
        <a href="/">首页</a>
      </p>
    </header>
    <Blocks
      :solids="solids"
      :marks="marks"
      :stage="[13, 3.84, 1.6]"
      :lit="lit"
      :yaw="0.24"
      :pitch="0.36"
      :pad="[14, 30, 26]"
      :alt="`十二章各有多少篇文章，当前选中${chosen}`"
      @update:lit="point"
    />
    <section>
      <div class="chapters" role="group" aria-label="选一章">
        <button
          v-for="{ text } in sections"
          :key="text"
          type="button"
          :aria-pressed="text === chosen"
          @click="chosen = text"
          @pointerenter="lit = text"
          @pointerleave="lit = undefined"
        >
          {{ text }}
        </button>
      </div>
      <ul class="articles">
        <li v-for="{ link, text } in chapter.items" :key="link"><a :href="link">{{ text }}</a></li>
      </ul>
    </section>
  </main>
</template>

<style scoped>
.missing {
  --tall: 380px;
  --tall-phone: 230px;
  display: grid;
  grid-template-columns: minmax(280px, 1fr) minmax(0, 2.6fr);
  gap: 12px 40px;
  max-width: 1376px;
  margin: 0 auto;
  padding: 40px 0 16px;
}
h1 {
  margin-bottom: 12px;
  font-size: clamp(32px, 3.2vw, 44px);
  font-weight: 650;
  line-height: 1.2;
}
p {
  line-height: 28px;
}
code {
  padding: 2px 5px;
  background: var(--wash);
  font-size: 14px;
  overflow-wrap: anywhere;
}
header ul {
  margin-top: 4px;
  border-top: 2px solid var(--ink);
}
header li a {
  display: flex;
  align-items: center;
  min-height: 44px;
  border-bottom: 1px solid var(--line);
  font-size: 17px;
  font-weight: 600;
}
.ways {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 8px 20px;
  margin-top: 16px;
}
.ways button {
  min-height: 44px;
  padding: 0 16px;
  background: var(--ink);
  color: var(--paper);
  font-weight: 650;
  transition: scale 0.12s var(--ease-out);
}
.ways button:active {
  scale: 0.97;
}
.ways a {
  line-height: 44px;
  text-decoration: underline;
  text-underline-offset: 0.24em;
}
section {
  grid-column: 1 / -1;
}
.chapters {
  display: grid;
  grid-template-columns: repeat(12, auto);
  border-bottom: 2px solid var(--ink);
}
.chapters button {
  min-height: 44px;
  padding: 0 4px;
  font-size: 14px;
  font-weight: 600;
  transition: background 0.15s;
}
.chapters button[aria-pressed="true"] {
  background: var(--blue);
  color: var(--paper);
}
.articles {
  display: grid;
  grid-template-columns: repeat(6, minmax(0, 1fr));
  align-content: start;
  gap: 0 20px;
  min-height: 108px; /* 篇数最多的一章占三行 */
  margin-top: 8px;
}
.articles a {
  display: flex;
  align-items: center;
  min-height: 36px;
  font-size: 14px;
  line-height: 20px;
}
@media (hover: hover) {
  .ways button:hover {
    background: var(--blue);
  }
  .chapters button[aria-pressed="false"]:hover {
    background: var(--wash);
    transition-duration: 0s;
  }
  li a:hover,
  .ways a:hover {
    color: var(--blue);
  }
}
@media (max-width: 1439px) {
  .missing {
    padding-inline: 32px;
  }
}
@media (max-width: 959px) {
  .missing {
    display: block;
    padding: 24px 24px 32px;
  }
  .chapters {
    grid-template-columns: repeat(4, 1fr);
  }
  .articles {
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 0 16px;
    min-height: 352px;
  }
  .articles a {
    min-height: 44px;
  }
}
@media (max-width: 480px) {
  .chapters {
    grid-template-columns: repeat(3, 1fr);
  }
}
</style>
