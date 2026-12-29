<script setup lang="ts">
import { nextTick, onMounted, ref, watch } from "vue";
import { usePlace } from "./place";
import { EASE } from "./travel";

const { items } = defineProps<{ items: { text: string; items: { text: string; link: string }[] }[] }>();
const { path, chapter } = usePlace();
const open = ref(new Set([chapter.value?.text]));
const tree = ref<HTMLElement>();
const bar = () => tree.value?.querySelector(".bar");
const top = () => bar()?.getBoundingClientRect().top || undefined;
const still = () => matchMedia("(prefers-reduced-motion: reduce)").matches;
const reveal = () => bar()?.parentElement!.scrollIntoView({ block: "nearest" });

async function toggle(text: string, event: Event) {
  if (open.value.delete(text)) return;
  open.value.add(text);
  await nextTick();
  // 章名留在手指下面。只有露出不到四行时才往上让，差多少让多少。
  const section = (event.target as Element).closest("section")!;
  const side = section.closest(".VPSidebar")!;
  const row = [...section.querySelectorAll("li")].slice(0, 4).at(-1)!;
  const hidden = row.getBoundingClientRect().bottom + 12 - side.getBoundingClientRect().bottom;
  if (hidden > 0) side.scrollBy({ top: hidden, behavior: still() ? "auto" : "smooth" });
}
// 点正在读的这一篇，路由会回到开头。窄屏上顺手收起目录。
const shut = () => document.querySelector<HTMLElement>(".VPBackdrop")?.click();

// 换页后蓝条从旧的一行滑到新的一行。滑到一半再点，就从半路接着滑。
watch(path, async () => {
  const from = top();
  const text = chapter.value?.text;
  if (!open.value.has(text)) open.value = new Set([text]);
  await nextTick();
  reveal();
  const to = top();
  if (!from || !to || still()) return;
  bar()!.animate([{ translate: `0 ${from - to}px` }, { translate: 0 }], { duration: 220, easing: EASE });
});
onMounted(reveal);
</script>

<template>
  <div ref="tree" class="tree">
    <section v-for="(group, i) in items" :key="group.text">
      <h2>
        <button
          type="button"
          :aria-expanded="open.has(group.text)"
          :aria-controls="'chapter-' + i"
          :class="{ here: group.text === chapter?.text }"
          @click="toggle(group.text, $event)"
        >
          {{ group.text }}
          <small>{{ group.items.length }}</small>
        </button>
      </h2>
      <ul v-show="open.has(group.text)" :id="'chapter-' + i">
        <li v-for="{ text, link } in group.items" :key="link">
          <a :href="link" :aria-current="link === path ? 'page' : undefined" @click="link === path && shut()">
            <i v-if="link === path" class="bar" />{{ text }}
          </a>
        </li>
      </ul>
    </section>
  </div>
</template>

<style scoped>
.tree {
  --row: 28px;
  --chapter: 36px;
  position: relative;
  isolation: isolate;
  margin-inline: -10px;
  font-size: 14px;
}
button {
  position: relative;
  display: flex;
  align-items: center;
  justify-content: space-between;
  width: 100%;
  min-height: var(--chapter);
  padding: 0 34px 0 10px;
  font-size: inherit;
  font-weight: 650;
  text-align: left;
}
small {
  color: var(--muted);
  font-size: 13px;
  font-weight: 400;
  font-variant-numeric: tabular-nums;
}
button::before,
button::after {
  content: "";
  position: absolute;
  right: 10px;
  width: 12px;
  height: 2px;
  background: currentColor;
  transition: rotate 0.2s var(--ease-out);
}
button::after {
  rotate: 90deg;
}
button[aria-expanded="true"]::after {
  rotate: 0deg;
}
/* 当前文章所在的一章收起来时，在章名前留一块蓝 */
.here[aria-expanded="false"] {
  box-shadow: inset 4px 0 var(--blue);
}
ul {
  padding-bottom: 8px;
}
a {
  position: relative;
  display: flex;
  align-items: center;
  min-height: var(--row);
  padding: 2px 10px;
  color: var(--muted);
  line-height: 20px;
  scroll-margin-block: 110px 24px;
  transition: color 0.15s;
}
a[aria-current] {
  color: var(--paper);
  font-weight: 600;
  transition: color 0s 0.08s; /* 等蓝条滑到再变白 */
}
.bar {
  position: absolute;
  z-index: -1;
  inset: 0;
  background: var(--blue);
}
button:focus-visible,
a:focus-visible {
  outline-offset: -2px;
}
a[aria-current]:focus-visible {
  outline-color: var(--ink);
}
@media (hover: hover) {
  button:hover,
  a:not([aria-current]):hover {
    background: var(--ground);
    color: var(--ink);
  }
}
@media (max-width: 959px) {
  .tree {
    --row: 44px;
    --chapter: 48px;
    font-size: 16px;
  }
  button {
    font-size: 17px;
  }
}
@media (prefers-reduced-motion: reduce) {
  a[aria-current] {
    transition-delay: 0s;
  }
}
</style>
