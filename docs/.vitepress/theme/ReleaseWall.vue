<script setup lang="ts">
import { computed, onMounted, ref, shallowRef, watch } from "vue";
import { data as releases } from "../releases.data";
import Blocks from "./Blocks.vue";
import Dial from "./Dial.vue";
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
  if (narrow.value) span.value = spans[3];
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
    <strong>subtensor 运行时 {{ releases.length }} 次发布与主网激活记录</strong>
    <p class="result">
      <b>{{ chosen.name }}</b> {{ chosen.date }}&nbsp;发布
      <small>
        <span aria-live="polite">{{ missed ? "未找到匹配项；可输入版本号（如 v452）或日期（如 2026-09-01）。" : "" }}</span>
        <template v-if="!missed">
          {{ chosen.note ?? "常规补丁或维护发布" }}{{ idle.has(chosen.name) && !/仅发布|未在主网/.test(chosen.note ?? "") ? "（未在主网激活）" : "" }}；当月第 {{ nth }} 次发布。<a
            :href="`https://github.com/RaoFoundation/subtensor/releases/tag/${chosen.name}`"
            >GitHub 发布页</a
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
      alt="每列对应一个月，单格代表一次版本发布并按日期自下而上堆叠。向前凸出的为重要版本，斜线表示未在主网激活，蓝色为当前选中版本。"
      @update:lit="point"
    />
    <Dial v-model="at" name="版本序号" :max="releases.length - 1" :text="`${at + 1} / ${releases.length}`" :spoken="`${chosen.name}，${chosen.date}`" />
    <div class="choices" role="group" aria-label="时间范围">
      <button v-for="item in spans" :key="item.name" type="button" :aria-pressed="span === item" @click="view(item)">{{ item.name }}</button>
      <input v-model="asked" type="search" placeholder="版本号或 2026-09-01" aria-label="按版本号或截止日期检索发布记录" @input="find(false)" @change="find(true)" />
    </div>
    <figcaption>
      每列对应一个月，按发布日期自下而上堆叠；向前凸出块为重要版本，斜纹块表示发布后未在主网激活。标注日期为 GitHub 发布日而非主网生效日（统计截至 2026-12-27）。
    </figcaption>
  </figure>
  <div ref="body" @pointerover="hover"><slot /></div>
</template>

<style scoped>
.result a {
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
