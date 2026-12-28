<script setup lang="ts">
import { computed, ref } from "vue";
import Blocks from "./Blocks.vue";
import { useSpring } from "./motion";
import { useNarrow } from "./narrow";
import type { Handle, Mark, Solid } from "./solids";

const LINE = 10_500_000;
// 块末的 TotalIssuance，和这一块的发行预算
const blocks = [
  { id: "7,103,974", time: "13:31:12", after: 10_499_999.689133872, budget: 1 },
  { id: "7,103,975", time: "13:31:24", after: 10_500_000.687756743, budget: 1 },
  { id: "7,103,976", time: "13:31:36", after: 10_500_001.18631101, budget: 0.5 },
];
const at = ref(1);
const now = computed(() => blocks[at.value]);
const before = computed(() => blocks[at.value - 1]?.after);
const show = (n: number) => n.toLocaleString("en-US", { minimumFractionDigits: 3, maximumFractionDigits: 3 });
const told = computed(() => {
  if (before.value === undefined) return `块末计数 ${show(now.value.after)}，还没到 1,050 万。`;
  const gap = LINE - before.value;
  return gap > 0
    ? `开始时读到 ${show(before.value)}，还差 ${gap.toFixed(3)}，仍按 1 TAO 发。这一块发完才越线。`
    : `开始时读到 ${show(before.value)}，已经越线，从这一块起减半。`;
});

const narrow = useNarrow();
const unit = computed(() => (narrow.value ? 1.45 : 1.15)); // 1 TAO 的高度
const FLOOR = LINE - 2.1; // 图从这里画起
const Y = (n: number) => (n - FLOOR) * unit.value;
const X = (i: number) => (i - 1) * 2.7;
const drawn = useSpring(() => [at.value, ...blocks.map((_, i) => Number(i <= at.value))], 260);
const solids = computed((): Solid[] => [
  ...blocks.flatMap(({ after, budget }, i): Solid[] => {
    const shown = Math.max(0, drawn.value[i + 1]);
    const slab = { x: X(i), z: 0, w: 2, d: 1.7 };
    const base = Y(after - budget);
    return [
      { ...slab, key: "base" + i, h: Math.max(0.04, base * shown), tone: 0.5 },
      { ...slab, key: "new" + i, y: base * shown + 0.04, h: (budget * unit.value - 0.04) * shown, blue: 1 },
    ];
  }),
  { key: "line", x: 0, z: 0, w: 8.6, d: 0.12, y: Y(LINE) - 0.05, h: 0.1 },
  ...[-4.3, 4.3].map((x) => ({ key: "post" + x, x, z: 0, w: 0.12, d: 0.12, h: Y(LINE) })),
]);
const marks = computed((): Mark[] => [
  ...blocks.map(({ id, after, budget }, i): Mark => ({
    key: id,
    at: [X(i), i <= at.value ? Math.max(Y(after), Y(LINE) + 0.35) + 0.1 : 0.1, i <= at.value ? -0.6 : 0],
    text: i <= at.value ? `发 ${budget}` : "还没出",
    blue: i <= at.value,
  })),
  { key: "line", at: [-3.9, Y(LINE), 0], text: "1,050 万" },
]);
const handles = computed((): Handle[] => [
  {
    key: "block",
    at: [X(drawn.value[0]), 0, 1.35],
    along: [2.7, 0, 0],
    value: at.value,
    min: 0,
    max: 2,
    step: 1,
    name: "拖到第几个区块",
    text: `第 ${now.value.id} 块，发 ${now.value.budget} TAO`,
  },
]);
</script>

<template>
  <figure class="lab" style="--tall: 350px; --tall-phone: 240px">
    <strong>越过 1,050 万的那一块，发 1 还是 0.5？</strong>
    <p class="result">
      第 {{ now.id }} 块，发 <b>{{ now.budget }} TAO</b>
      <small>{{ told }}</small>
    </p>
    <Blocks
      :solids="solids"
      :marks="marks"
      :handles="handles"
      :stage="[8.7, unit * 3.15, 2.6]"
      :yaw="-0.26"
      :pitch="0.3"
      :pad="[8, 36, 8]"
      alt="三根柱子是相邻三个区块的发行计数，顶上蓝色的一段是这一块新发的 TAO。横杆是 1,050 万。"
      @drag="(_, value) => (at = value)"
    />
    <div class="choices" role="group" aria-label="区块">
      <button v-for="({ id }, i) in blocks" :key="id" type="button" :aria-pressed="at === i" @click="at = i">{{ id }}</button>
    </div>
    <figcaption>
      柱高是块末的发行计数，从 10,499,997.9 画起，横杆是 1,050 万。蓝色一段是这一块的发行预算，计数的净增还受回收等操作影响。{{ now.time }}
      UTC。
    </figcaption>
  </figure>
</template>
