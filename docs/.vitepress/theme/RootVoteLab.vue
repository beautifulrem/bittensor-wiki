<script setup lang="ts">
import { computed, ref } from "vue";
import Blocks from "./Blocks.vue";
import { useSpring } from "./motion";
import { rootVote } from "./rules";
import { useNarrow } from "./narrow";
import type { Handle, Mark, Solid } from "./solids";

const MOST = 10; // 第一人最多给 1%，每格 0.1%
const tenths = ref(0);
const settle = (tenths: number) => rootVote([0.6, 0.4], [tenths / 1000, 1]);
const now = computed(() => settle(tenths.value));
const times = computed(() => now.value.weight / settle(0).weight);
const show = (n: number, digits = 1) => (100 * n).toFixed(digits) + "%";
const vote = computed(() => (tenths.value / 10).toFixed(1) + "%");

const [SCORE, SUPPORT, WEIGHT] = [-2.9, 0, 2.9];
const WIDE = 1.9;
const RAIL = 6.4;
const narrow = useNarrow();
const TALL = computed(() => (narrow.value ? 4 : 3.3));
const slot = (n: number) => (n / MOST - 0.5) * RAIL;
const pushed = useSpring(() => [tenths.value], 800);
const drawn = useSpring(() => [now.value.score - 0.4, now.value.support - 0.4, now.value.weight, now.value.agreed], 260);
const solids = computed((): Solid[] => {
  const [tiny, borrowed, weight, agreed] = drawn.value.map((n) => Math.max(0, n));
  const slab = { z: -0.3, w: WIDE, d: 1.5 };
  return [
    { ...slab, key: "score2", x: SCORE, h: 0.4 * TALL.value },
    { ...slab, key: "score1", x: SCORE, y: 0.4 * TALL.value + 0.03, h: Math.max(tiny * TALL.value, tenths.value ? 0.05 : 0) },
    { ...slab, key: "support2", x: SUPPORT, h: 0.4 * TALL.value },
    { ...slab, key: "support1", x: SUPPORT, y: 0.4 * TALL.value + 0.05, h: borrowed * TALL.value - 0.05 },
    { ...slab, key: "weight", x: WEIGHT, h: weight * TALL.value, blue: 1 },
    { ...slab, key: "lost", x: WEIGHT, y: weight * TALL.value + 0.05, h: weight * (1 / agreed - 1) * TALL.value - 0.05, tone: 1 },
    // 半数线是一道门框，支持度过了它，共识系数才会高
    { key: "half", x: SUPPORT, z: -0.3, w: WIDE + 0.7, d: 0.12, y: TALL.value / 2 - 0.05, h: 0.1 },
    ...[-1, 1].map((side) => ({ key: "post" + side, x: SUPPORT + (side * (WIDE + 0.6)) / 2, z: -0.3, w: 0.12, d: 0.12, h: TALL.value / 2 })),
    // 第一人给丙的票：推着一块积木沿轨道走
    { key: "rail", x: 0, z: 1.75, w: RAIL + 0.6, d: 0.1, h: 0.05 },
    ...Array.from({ length: MOST + 1 }, (_, i) => ({ key: "t" + i, x: slot(i), z: 1.75, w: 0.07, d: 0.4, h: 0.07 })),
  ];
});
const marks = computed((): Mark[] => {
  const [tiny, borrowed, weight, agreed] = drawn.value;
  return [
    { key: "score", at: [SCORE, (0.4 + tiny) * TALL.value, -1.05], text: `加权分 ${show(now.value.score, 2)}` },
    { key: "support", at: [SUPPORT, Math.max(0.55, 0.4 + borrowed) * TALL.value, -1.05], text: `支持度 ${show(now.value.support, 0)}` },
    { key: "weight", at: [WEIGHT, (weight / agreed) * TALL.value, -1.05], text: `折算权重 ${show(now.value.weight)}`, blue: true },
    ...(narrow.value ? [] : [{ key: "half", at: [SUPPORT - WIDE / 2 - 0.3, TALL.value / 2, -0.3], text: "半数", side: "left" } as Mark]),
    { key: "from", at: [slot(0), 0, 2.2], text: "不投", side: "bottom" },
    { key: "to", at: [slot(MOST), 0, 2.2], text: "投 1%", side: "bottom" },
  ];
});
const handles = computed((): Handle[] => [
  {
    key: "vote",
    at: [slot(pushed.value[0]), 0.1, 1.75],
    along: [RAIL / MOST, 0, 0],
    value: tenths.value,
    min: 0,
    max: MOST,
    step: 1,
    name: "拖动第一人给丙的票",
    text: vote.value,
  },
]);
</script>

<template>
  <figure class="lab" style="--tall: 380px; --tall-phone: 280px">
    <strong>占六成质押的人，只给丙一点点票，会怎样？</strong>
    <p class="result">
      <template v-if="tenths">给丙 {{ vote }}，<span>折算权重变成 <b>{{ times.toFixed(1) }} 倍</b></span></template>
      <template v-else>他一票不给，<span>丙的折算权重是 <b>{{ show(now.weight) }}</b></span></template>
      <small v-if="tenths">加权分只多了 {{ show(now.score - 0.4, 2) }}，他名下 60% 的质押却全部算进支持度。</small>
      <small v-else>只有占 40% 质押的第二人支持，没到半数，共识系数 {{ now.agreed.toFixed(4) }}。</small>
    </p>
    <Blocks
      :solids="solids"
      :marks="marks"
      :handles="handles"
      :stage="[7.8, TALL, 3.6]"
      :yaw="-0.2"
      :pitch="0.42"
      :pad="[8, 26, 32]"
      alt="三根柱子依次是丙的加权分、支持度和折算权重。门框是半数线，斜线是被共识系数扣掉的部分。前面的轨道是第一人给丙的票。"
      @drag="(_, value) => (tenths = value)"
    />
    <p class="formula">
      {{ show(now.score, 2) }} × 1 ÷ (1 + e^(−10 × ({{ now.support.toFixed(1) }} − 0.5))) = {{ show(now.weight, 2) }}
    </p>
    <figcaption>第二人占 40% 质押，全票投丙。门框是半数线（κ 为 0.5），ρ 为 10。斜线是乘共识系数时丢掉的部分。折算权重还要和其他子网一起归一化。</figcaption>
  </figure>
</template>

<style scoped>
.result span {
  display: inline-block;
}
</style>
