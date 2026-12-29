<script lang="ts">
// 路由在 window 的捕获阶段接管链接。触屏的第一下要先打开卡片，所以赶在路由之前登记。
let tap: ((event: MouseEvent) => void) | undefined;
if (!import.meta.env.SSR) addEventListener("click", (event) => tap?.(event), true);
</script>

<script setup lang="ts">
// 全站共用的一张预览卡：指着、聚焦或轻点脚注、术语和站内链接时，在词的旁边打开。
import { useRoute } from "vitepress";
import { computed, nextTick, onMounted, onUnmounted, ref, shallowRef, watch } from "vue";
import type { Preview } from "../previews.data";

const card = ref<HTMLElement>();
const content = shallowRef<{ note?: string; preview?: Preview; link: string }>();
const place = ref({});
const byTouch = ref(false);
const more = computed(() => {
  const link = decodeURIComponent(content.value?.link ?? "");
  return link.includes("/reference/glossary/#") ? "查术语表" : link.includes("#") ? "读这一节" : "读这一篇";
});
let source: HTMLAnchorElement | undefined;
let timer = 0;

let previews: Promise<Record<string, Preview>> | undefined;
const load = () => (previews ??= import("../previews.data").then(({ data }) => data));

function find(target: EventTarget | null) {
  const link = (target as Element | null)?.closest?.<HTMLAnchorElement>(".VPDoc .vp-doc a[href]");
  if (!link || link.origin !== location.origin) return;
  if (!link.matches(".header-anchor, .footnote-backref")) return link;
}

async function read(link: HTMLAnchorElement) {
  const hash = decodeURIComponent(link.hash);
  if (link.closest(".footnote-ref")) {
    const note = document.getElementById(hash.slice(1))?.cloneNode(true) as Element | undefined;
    note?.querySelectorAll(".footnote-backref").forEach((back) => back.remove());
    return note && { note: note.innerHTML, link: link.href };
  }
  const known = await load();
  const preview = known[link.pathname + hash];
  return preview && { preview, link: link.href };
}

async function show(link: HTMLAnchorElement, x?: number) {
  clearTimeout(timer);
  if (link === source) return;
  hide();
  source = link;
  const found = await read(link);
  if (source !== link) return; // 等数据时已经移开
  if (!found) return hide();
  content.value = found;
  link.setAttribute("aria-describedby", "preview");
  await nextTick();
  if (!card.value || source !== link) return;
  // 链接可能折成几行。卡片放在整个链接的下面或上面，不盖住它。
  const lines = [...link.getClientRects()];
  const line = lines.find(({ left, right }) => x !== undefined && x >= left && x <= right) ?? lines[0];
  const [top, bottom] = [Math.min(...lines.map((l) => l.top)), Math.max(...lines.map((l) => l.bottom))];
  const { clientWidth: width, clientHeight: height } = document.documentElement;
  const above = top - document.querySelector(".landing")!.getBoundingClientRect().bottom - 18;
  const below = height - bottom - 24;
  const { offsetWidth, offsetHeight } = card.value;
  const up = offsetHeight > below && above > below;
  const tall = Math.min(offsetHeight, up ? above : below);
  place.value = {
    left: Math.max(16, Math.min(line.left, width - offsetWidth - 22)) + "px",
    top: (up ? top - tall - 14 : bottom + 8) + scrollY + "px",
    maxHeight: tall + "px",
    visibility: "visible",
  };
}

function hide() {
  clearTimeout(timer);
  source?.removeAttribute("aria-describedby");
  source = undefined;
  content.value = undefined;
  place.value = {};
}
const later = (run: () => void, wait: number) => {
  clearTimeout(timer);
  timer = window.setTimeout(run, wait);
};

function over(event: PointerEvent) {
  if (event.pointerType === "touch") return;
  const link = find(event.target);
  if (link && link !== source) {
    if (!link.closest(".footnote-ref")) load();
    later(() => show(link, event.clientX), 120);
  } else if (link || card.value?.contains(event.target as Node)) clearTimeout(timer);
  else if (source) later(hide, 160);
  else clearTimeout(timer);
}
function press(event: PointerEvent) {
  byTouch.value = event.pointerType === "touch";
  if (!card.value?.contains(event.target as Node) && find(event.target) !== source) hide();
}
function focus(event: FocusEvent) {
  const link = find(event.target);
  if (link?.matches(":focus-visible")) show(link);
}
function blur(event: FocusEvent) {
  if (event.target === source && !card.value?.contains(event.relatedTarget as Node)) hide();
}
function key(event: KeyboardEvent) {
  if (event.key === "Escape" && content.value) hide();
}

const route = useRoute();
watch(() => route.path, hide);
onMounted(() => {
  document.addEventListener("pointerover", over);
  document.addEventListener("pointerdown", press);
  document.addEventListener("focusin", focus);
  document.addEventListener("focusout", blur);
  document.addEventListener("keydown", key);
  tap = async (event) => {
    const link = byTouch.value && !event.defaultPrevented ? find(event.target) : undefined;
    if (!link || link === source) return;
    event.preventDefault();
    await show(link);
    if (content.value) return;
    byTouch.value = false; // 没有可预览的内容，照常打开
    link.click();
  };
});
onUnmounted(() => {
  document.removeEventListener("pointerover", over);
  document.removeEventListener("pointerdown", press);
  document.removeEventListener("focusin", focus);
  document.removeEventListener("focusout", blur);
  document.removeEventListener("keydown", key);
  tap = undefined;
});
</script>

<template>
  <div v-if="content" id="preview" ref="card" :key="content.link" class="preview" role="tooltip" :style="place">
    <div v-if="content.note" class="note" v-html="content.note" />
    <template v-else-if="content.preview">
      <strong>{{ content.preview.title }}</strong>
      <small v-if="content.preview.side">{{ content.preview.side }}</small>
      <p v-if="content.preview.text">{{ content.preview.text }}</p>
      <a v-if="byTouch" :href="content.link" @click="hide">{{ more }}</a>
    </template>
  </div>
</template>

<style scoped>
/* 一块平放的厚板：实边由六层错开的墨色叠成 */
.preview {
  --side: var(--ink);
  position: absolute;
  z-index: 24;
  visibility: hidden;
  box-sizing: border-box;
  width: max-content;
  max-width: min(360px, 100vw - 38px);
  overflow: auto;
  padding: 11px 14px 13px;
  border: 2px solid var(--side);
  background: var(--paper);
  color: var(--ink);
  box-shadow: 1px 1px var(--side), 2px 2px var(--side), 3px 3px var(--side), 4px 4px var(--side),
    5px 5px var(--side), 6px 6px var(--side);
  font-size: 14px;
  line-height: 22px;
  overflow-wrap: anywhere;
  overscroll-behavior: contain;
  animation: rise 0.16s var(--ease-out);
}
@keyframes rise {
  from {
    opacity: 0;
    translate: 0 6px;
  }
}
strong {
  margin-right: 8px;
  font-size: 17px;
  font-weight: 650;
  line-height: 24px;
}
small {
  color: var(--muted);
  font-size: 13px;
}
p {
  margin-top: 4px;
}
.note :deep(p + p) {
  margin-top: 6px;
}
a,
.note :deep(a) {
  color: var(--blue);
  text-decoration: underline;
  text-underline-offset: 0.24em;
}
.note :deep(code) {
  font-size: 13px;
}
.preview > a {
  display: flex;
  align-items: center;
  min-height: 44px;
  margin: 8px 0 -8px;
  font-size: 16px;
  font-weight: 650;
}
@media print {
  .preview {
    display: none;
  }
}
</style>
