<script setup lang="ts">
import { computed, ref } from "vue";
import Blocks from "./Blocks.vue";
import { useSpring } from "./motion";
import { useNarrow } from "./narrow";
import type { Handle, Mark, Solid } from "./solids";

// 两人一直给同一名矿工满分，原来质押各半。固定更新率 10%。
const stake = ref(75); // 移动后甲的质押占比
const shares = computed(() => [stake.value, 0.9 * 50 + 0.1 * stake.value, stake.value]);
const names = ["甲的质押", "Yuma 2", "Yuma 3"];
const show = (n: number) => +n.toFixed(1) + "%";

const TALL = 2.7;
const DEEP = 1.7;
const narrow = useNarrow();
const wide = computed(() => (narrow.value ? 1.35 : 2));
const X = (i: number) => [-1.375, 0.175, 1.375][i] * wide.value;
const high = useSpring(() => shares.value.map((n) => (n / 100) * TALL), 800);
const solids = computed((): Solid[] => [
  ...high.value.flatMap((h, i): Solid[] => [
    { key: "a" + i, x: X(i), z: 0, w: wide.value, d: DEEP, h: h - 0.02, blue: i ? 1 : 0 },
    { key: "b" + i, x: X(i), z: 0, w: wide.value, d: DEEP, h: TALL - h - 0.02, y: h + 0.02, tone: 0.5 },
  ]),
  // 甲现在的质押，在两份分红上各刻一圈
  ...[1, 2].map((i): Solid => ({ key: "line" + i, x: X(i), z: 0, w: wide.value + 0.03, d: DEEP + 0.03, h: 0.06, y: high.value[0] - 0.03, loose: true })),
]);
const marks = computed((): Mark[] => [
  ...names.map((text, i): Mark => ({ key: text, at: [X(i), 0, DEEP / 2], text, side: "bottom" })),
  ...shares.value.map((n, i): Mark => ({ key: "n" + i, at: [X(i), high.value[i] / 2, DEEP / 2], text: show(n), side: "on", pale: true })),
]);
const handles = computed((): Handle[] => [
  {
    key: "stake",
    at: [X(0) + wide.value / 2, high.value[0], DEEP / 2],
    along: [0, TALL / 100, 0],
    value: stake.value,
    min: 50,
    max: 95,
    step: 1,
    name: "拖动甲移动后的质押占比",
    text: `甲占 ${stake.value}%，Yuma 2 分到 ${show(shares.value[1])}，Yuma 3 分到 ${show(shares.value[2])}`,
  },
]);
</script>

<template>
  <figure class="lab" style="--tall: 330px; --tall-phone: 230px">
    <strong>质押突增首轮的 Yuma 2 与 Yuma 3 分红</strong>
    <p class="result">
      甲占 {{ stake }}% 质押，Yuma&nbsp;2 首轮分到 <b>{{ show(shares[1]) }}</b>
      <small>Yuma 3 在质押变动当轮直接变为 {{ show(shares[2]) }}。</small>
    </p>
    <Blocks
      :solids="solids"
      :marks="marks"
      :handles="handles"
      :stage="[wide * 3.8, TALL, DEEP]"
      :yaw="-0.2"
      :pitch="0.36"
      :pad="[10, 12, 34]"
      alt="三根等高柱子：左柱黑段为甲变动后的质押占比，中柱与右柱蓝段为甲在 Yuma 2 与 Yuma 3 首轮的分红占比，横线对齐甲的当轮质押。"
      @drag="(_, value) => (stake = value)"
    />
    <figcaption>设甲、乙两名验证者过往评分始终相同，只改当轮质押占比。灰色为乙的份额，横线标出甲变动后的质押比例；若过往评分不同，Yuma 3 首轮分红也不直接等于质押占比。</figcaption>
  </figure>
</template>
