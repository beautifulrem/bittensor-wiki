<script setup lang="ts">
import { inBrowser, useRouter } from "vitepress";
import { computed, nextTick, onMounted, onUnmounted, ref, shallowRef, watch } from "vue";
import type { Library } from "../search.data";
import type { Section } from "../articles.ts";
import { articles, usePlace } from "./place";
import { createSearch, cut, excerpt, findTerms, nearest, nearTerms, query, recent } from "./search";

const emit = defineEmits<{ close: [] }>();

interface Row {
  link: string;
  title: string;
  side?: string;
  text?: string;
  term?: boolean;
}

const dialog = ref<HTMLDialogElement>();
const input = ref<HTMLInputElement>();
const list = ref<HTMLElement>();
const library = shallowRef<Library>();
const search = computed(() => library.value && createSearch(library.value.sections));
const { path, chapter } = usePlace();

const asked = computed(() => query.value.trim());
const found = computed(() => search.value?.(asked.value) ?? { words: [], hits: [] });
const definitions = computed(() => (library.value ? findTerms(asked.value, library.value.terms) : []));
const missing = computed(() => !!asked.value && !!library.value && !found.value.hits.length && !definitions.value.length);

// 还没输入时，列出最近读过的、同一章的和所有计算器。
const suggestions = computed((): Row[] => {
  const pages = (links: string[], side: string) =>
    articles.filter(({ link }) => links.includes(link)).map(({ link, text }) => ({ link, title: text, side }));
  const read = recent().filter((link) => link !== path.value).slice(0, 4);
  const near = chapter.value?.items.map(({ link }) => link).filter((link) => link !== path.value && !read.includes(link));
  const labs = (library.value?.labs ?? []).filter((link) => !read.includes(link)).map((link) => {
    const { title, page } = library.value!.sections.find((section) => section.link === link)!;
    return { link, title: page ?? title, side: "计算器", text: page && title };
  });
  return [...pages(read, "最近读过"), ...pages(near?.slice(0, 5) ?? [], chapter.value?.text ?? ""), ...labs];
});
const rows = computed((): Row[] => {
  if (!asked.value) return suggestions.value;
  const word = (term: Library["terms"][number]) => ({
    link: term.link,
    title: term.names.join("、"),
    side: term.english,
    text: term.text,
    term: true,
  });
  if (missing.value) {
    const near = nearTerms(asked.value, library.value!.terms).map(word);
    const pages = nearest(asked.value, articles, ({ link, text }) => [text, ...text.split(" "), ...link.split("/").at(-2)!.split("-")]);
    return [...pages.map(({ link, text }) => ({ link, title: text })), ...near, { link: "/directory/", title: "全部目录", side: `${articles.length} 篇` }];
  }
  const { words, hits } = found.value;
  const hit = ({ link, title, page, text }: Section) => ({ link, title, side: page, text: excerpt(text, words) });
  // 已经给出释义时，不再列出术语表里的同一行
  const known = new Set(definitions.value.flatMap(({ link }) => [link, link.split("#")[0]]));
  return [...definitions.value.map(word), ...hits.filter(({ section }) => !known.has(section.link)).map(({ section }) => hit(section))];
});

const at = ref(0);
watch(asked, () => {
  at.value = 0;
  if (list.value) list.value.scrollTop = 0;
});
function move(event: KeyboardEvent, step: number) {
  if (event.isComposing || !rows.value.length) return;
  event.preventDefault();
  at.value = (at.value + step + rows.value.length) % rows.value.length;
  nextTick(() => list.value?.querySelector("[aria-selected=true]")?.scrollIntoView({ block: "nearest" }));
}
const router = useRouter();
function choose(event: KeyboardEvent) {
  const row = rows.value[at.value];
  if (event.isComposing || !row) return;
  close();
  router.go(row.link);
}
const close = () => dialog.value?.close(); // 浏览器会把焦点还给打开它的按钮

const page = inBrowser ? document.documentElement : undefined;
onMounted(async () => {
  if (innerWidth > page!.clientWidth) page!.style.scrollbarGutter = "stable"; // 锁住滚动时页面不左右跳
  page!.style.overflow = "hidden";
  dialog.value!.showModal();
  input.value!.select();
  library.value = (await import("../search.data")).data;
});
onUnmounted(() => (page!.style.overflow = page!.style.scrollbarGutter = ""));
</script>

<template>
  <Teleport to="body">
    <dialog ref="dialog" class="search-box" aria-label="搜索" @close="emit('close')" @click.self="close">
      <form role="search" @submit.prevent>
        <input
          ref="input"
          v-model="query"
          type="text"
          inputmode="search"
          role="combobox"
          aria-label="搜索术语、文章和小节"
          aria-controls="search-rows"
          aria-expanded="true"
          :aria-activedescendant="rows.length ? 'search-' + at : undefined"
          placeholder="搜索术语、文章和小节"
          autocomplete="off"
          autocapitalize="off"
          spellcheck="false"
          enterkeyhint="go"
          maxlength="64"
          @keydown.down="move($event, 1)"
          @keydown.up="move($event, -1)"
          @keydown.enter="choose"
        />
        <button v-if="query" type="button" @click="(query = ''), input!.focus()">清空</button>
        <button type="button" @click="close">关闭</button>
      </form>
      <p v-if="missing" class="none" role="status">没有找到“{{ asked }}”。{{ rows.length > 1 ? "字面相近的有：" : "" }}</p>
      <p v-else-if="!library && asked" class="none" role="status">正在载入索引</p>
      <ul id="search-rows" ref="list" role="listbox" aria-label="搜索结果">
        <li
          v-for="(row, i) in rows"
          :id="'search-' + i"
          :key="row.link + row.side"
          role="option"
          :aria-selected="i === at"
          @pointermove="at = i"
        >
          <a :href="row.link" tabindex="-1" :class="{ term: row.term }" @click="close">
            <strong><component :is="n % 2 ? 'mark' : 'span'" v-for="(part, n) in cut(row.title, found.words)" :key="n">{{ part }}</component></strong>
            <small>{{ row.side }}</small>
            <span v-if="row.text" class="text"><component :is="n % 2 ? 'mark' : 'span'" v-for="(part, n) in cut(row.text, row.term ? [] : found.words)" :key="n">{{ part }}</component></span>
          </a>
        </li>
      </ul>
      <p class="keys" aria-hidden="true"><kbd>↑</kbd><kbd>↓</kbd>选择 <kbd>↵</kbd>打开 <kbd>esc</kbd>关闭</p>
    </dialog>
  </Teleport>
</template>

<style scoped>
.search-box {
  --side: var(--ink);
  flex-direction: column;
  width: min(100vw - 48px, 720px);
  max-width: none;
  max-height: min(76dvh, 720px);
  margin: 10dvh auto 0;
  padding: 0;
  overflow: visible;
  border: 2px solid var(--side);
  background: var(--paper);
  color: var(--ink);
  box-shadow: 1px 1px var(--side), 2px 2px var(--side), 3px 3px var(--side), 4px 4px var(--side),
    5px 5px var(--side), 6px 6px var(--side), 7px 7px var(--side), 8px 8px var(--side);
}
.search-box[open] {
  display: flex;
}
.search-box::backdrop {
  background: color-mix(in srgb, #0b0d12 55%, transparent);
}
form {
  display: flex;
  border-bottom: 2px solid var(--ink);
}
input {
  flex: 1;
  min-width: 0;
  height: 60px;
  padding: 0 16px;
  font-size: 22px;
  font-weight: 650;
  outline: none;
}
input::placeholder {
  color: var(--gray);
  font-weight: 400;
}
button {
  min-width: 60px;
  color: var(--muted);
  font-size: 14px;
}
button:focus-visible {
  outline-offset: -4px;
}
.none {
  padding: 14px 16px 10px;
  color: var(--muted);
  font-size: 14px;
}
ul {
  flex: 1;
  min-height: 0;
  overflow: auto;
  overscroll-behavior: contain;
}
li + li {
  border-top: 1px solid var(--line);
}
li a {
  display: grid;
  grid-template-columns: minmax(0, 1fr) auto;
  align-items: baseline;
  gap: 0 20px;
  padding: 8px 16px;
  line-height: 22px;
}
strong {
  font-size: 15px;
  font-weight: 600;
}
small {
  max-width: 17em;
  overflow: hidden;
  color: var(--muted);
  font-size: 13px;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.text {
  grid-column: 1 / -1;
  overflow: hidden;
  color: var(--muted);
  font-size: 13px;
  text-overflow: ellipsis;
  white-space: nowrap;
}
mark {
  background: none;
  color: inherit;
  text-decoration: underline 2px var(--blue);
  text-underline-offset: 3px;
}
.text mark {
  color: var(--ink);
  font-weight: 600;
}
/* 术语先给释义，字大一号，整句显示 */
.term {
  grid-template-columns: auto minmax(0, 1fr);
  gap: 2px 12px;
  padding-block: 12px;
}
.term strong {
  font-size: 20px;
  font-weight: 650;
  line-height: 28px;
}
.term .text {
  font-size: 15px;
  color: var(--ink);
  white-space: normal;
}
[aria-selected="true"] a {
  background: var(--blue);
}
[aria-selected="true"] a :is(strong, small, .text, mark) {
  color: var(--paper);
  text-decoration-color: currentColor;
}
.keys {
  padding: 8px 16px;
  border-top: 2px solid var(--ink);
  color: var(--muted);
  font-size: 13px;
  line-height: 24px;
}
kbd {
  display: inline-block;
  min-width: 22px;
  margin-right: 4px;
  padding: 0 5px;
  background: var(--wash);
  color: var(--ink);
  font: inherit;
  line-height: 20px;
  text-align: center;
}
@media (max-width: 767px) {
  .search-box {
    width: 100vw;
    height: 100dvh;
    max-height: none;
    margin: 0;
    border: 0;
    box-shadow: none;
  }
  input {
    font-size: 20px;
  }
  li a {
    padding-block: 11px;
  }
  .keys {
    display: none;
  }
}
</style>
