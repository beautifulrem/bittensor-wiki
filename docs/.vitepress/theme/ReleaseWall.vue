<script setup lang="ts">
import { computed, onMounted, ref, shallowRef, watch } from "vue";
import { data as releases } from "../releases.data";
import Blocks from "./Blocks.vue";
import { useSpring } from "./motion";
import { useNarrow } from "./narrow";
import type { Mark, Solid } from "./solids";

const idle = new Set(["v430", "v431", "v471", "v476", "v489", "v496", "v500"]); // 发布了但没在主网运行
const FIRST = 2024 * 12 + 4; // 第一列是 2024 年 5 月
const column = (date: string) => +date.slice(0, 4) * 12 + +date.slice(5, 7) - 1 - FIRST;
const COLUMNS = column(releases[releases.length - 1].date) + 1;
const tops: number[] = Array(COLUMNS).fill(0);
const place = releases.map(({ date }) => [column(date), tops[column(date)]++]); // 每个版本在第几列、第几层

const at = ref(releases.length - 1);
const chosen = computed(() => releases[at.value]);
const nth = computed(() => place[at.value][1] + 1);

const spans = [
  { name: "全部", from: 0, to: COLUMNS },
  { name: "2024", from: 0, to: 8 },
  { name: "2025", from: 8, to: 20 },
  { name: "2026", from: 20, to: COLUMNS },
];
const span = shallowRef(spans[0]);
const inside = (i: number) => place[i][0] >= span.value.from && place[i][0] < span.value.to;
function view(item: (typeof spans)[number]) {
  span.value = item;
  if (!inside(at.value)) at.value = place.map((_, i) => i).filter(inside).pop()!; // 选中的要留在画面里
}
watch(at, (i) => {
  missed.value = false;
  if (!inside(i)) span.value = spans.slice(1).find(({ from, to }) => place[i][0] >= from && place[i][0] < to)!;
});

const CELL = 0.4;
const narrow = useNarrow();
const camera = useSpring(() => {
  const { from, to } = span.value;
  const [year, all] = narrow.value ? [0.29, 0.5] : [0.22, 0.38]; // 每层的高度，看全部时拉高一些
  const rise = span.value === spans[0] ? all : year;
  return [((from + to) / 2) * CELL, (to - from) * CELL, rise, Math.max(...tops.slice(from, to))];
}, 200);
const X = (column: number) => (column + 0.5) * CELL - camera.value[0];
const solids = computed(() =>
  releases
    .map(({ name, note }, i): Solid => {
      const [month, level] = place[i];
      const on = i === at.value;
      const tone = idle.has(name) ? 1 : note || on ? 0 : 0.5;
      const z = on ? 0.3 : note ? 0.12 : 0; // 重要版本往前突，选中的再抽出来一截
      return { key: String(i), x: X(month), z, w: CELL - 0.05, d: 0.7, y: level * camera.value[2], h: camera.value[2] - 0.04, tone, blue: Number(on), loose: z > 0 };
    })
    .filter(({ x }) => Math.abs(x) < camera.value[1] / 2), // 别的年份不画
);
const marks = computed((): Mark[] => {
  const { from, to } = span.value;
  const all = span.value === spans[0];
  // 看全部时标年份，看一年时标月份
  const ticks = all ? spans.slice(1).map((year) => [year.from + 1, year.name]) : Array.from({ length: to - from }, (_, k) => [from + k, ((from + k + FIRST) % 12) + 1]);
  return ticks.map(([n, text]) => ({ key: "m" + n, at: [X(+n), 0, 0.5], text: String(text), side: "bottom" }));
});
const point = (key?: string) => key && (at.value = +key);

// 输入版本号，或输入日期查那天为止最新的一个
const asked = ref("");
const missed = ref(false); // 打到一半不算找不到，按回车或离开输入框时才说
function find(done: boolean) {
  const text = asked.value.trim().toLowerCase().replace(/^v/, "");
  missed.value = false;
  if (!text) return;
  let i = releases.findIndex(({ name }) => name.toLowerCase().replace(/^v/, "") === text || name.endsWith("-" + text));
  if (i < 0 && /^\d{4}-\d{2}(-\d{2})?$/.test(text)) i = releases.filter(({ date }) => date.slice(0, text.length) <= text).length - 1;
  if (i >= 0) at.value = i;
  else missed.value = done;
}

const body = ref<HTMLElement>();
function hover(event: PointerEvent) {
  const name = (event.target as Element).closest("tr")?.cells[1]?.textContent;
  const i = releases.findIndex((release) => release.name === name);
  if (i >= 0) at.value = i;
}
onMounted(() => {
  if (matchMedia("(max-width: 720px)").matches) span.value = spans[3];
  const rows = new Map([...body.value!.querySelectorAll("tr")].map((row) => [row.cells[1]?.textContent, row]));
  watch(
    chosen,
    ({ name }, old) => {
      if (old) rows.get(old.name)?.classList.remove("on");
      rows.get(name)?.classList.add("on");
    },
    { immediate: true },
  );
});
</script>

<template>
  <figure class="lab" style="--tall: 300px; --tall-phone: 240px">
    <strong>{{ releases.length }} 次发布，哪一天发了哪一版？</strong>
    <p class="result">
      <b>{{ chosen.name }}</b> <span>{{ chosen.date }} 发布</span>
      <small>
        <span aria-live="polite">{{ missed ? "没有这个版本。日期写成 2026-09-01，版本号写成 v452。" : "" }}</span>
        <template v-if="!missed">
          {{ chosen.note ?? "没有列入重要版本" }}{{ idle.has(chosen.name) && !/仅发布|未在主网/.test(chosen.note ?? "") ? "，没有在主网运行" : "" }}。当月第 {{ nth }} 个。<a
            :href="`https://github.com/RaoFoundation/subtensor/releases/tag/${chosen.name}`"
            >看发布页</a
          >
        </template>
      </small>
    </p>
    <Blocks
      :solids="solids"
      :marks="marks"
      :stage="[camera[1], camera[3] * camera[2], 1.3]"
      :yaw="-0.16"
      :pitch="0.26"
      :pad="[14, 8, 28]"
      alt="每一列是一个月，每块积木是一次发布，按日期从下往上叠。突出来的是重要版本，斜线没有在主网运行，蓝色是选中的。"
      @update:lit="point"
    />
    <label class="dial">
      <span>逐个翻看</span>
      <input v-model.number="at" v-fill type="range" min="0" :max="releases.length - 1" step="1" :aria-valuetext="`${chosen.name}，${chosen.date}`" />
      <output>{{ at + 1 }} / {{ releases.length }}</output>
    </label>
    <div class="choices" role="group" aria-label="看哪几个月">
      <button v-for="item in spans" :key="item.name" type="button" :aria-pressed="span === item" @click="view(item)">{{ item.name }}</button>
      <input v-model="asked" type="search" placeholder="版本号或 2026-09-01" aria-label="输入版本号，或输入日期查那天为止最新的版本" @input="find(false)" @change="find(true)" />
    </div>
    <figcaption>
      每列一个月，按日期从下往上叠。突出来的是重要版本，斜线发布后没有在主网运行。日期是发布日，不是主网生效日。截至 2026-12-22，只计 GitHub
      发布条目。
    </figcaption>
  </figure>
  <div ref="body" @pointerover="hover"><slot /></div>
</template>

<style scoped>
.result :is(b, span) {
  display: inline-block;
}
.result a {
  color: var(--blue);
  text-decoration: underline;
  text-underline-offset: 3px;
  white-space: nowrap;
}
input[type="search"] {
  flex: 1 1 11em;
  min-width: 0;
  min-height: 44px;
  margin-left: auto;
  max-width: 17em;
  padding: 6px 12px;
  border: 1px solid var(--ink);
  background: var(--paper);
  color: var(--ink);
  font: inherit;
}
:deep(tr.on) {
  background: var(--wash);
  box-shadow: -4px 0 var(--blue);
}
@media (max-width: 720px) {
  input[type="search"] {
    max-width: none;
    font-size: 16px;
  }
}
</style>
