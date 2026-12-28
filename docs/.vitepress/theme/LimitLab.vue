<script setup lang="ts">
import { computed, ref } from "vue";
import Blocks from "./Blocks.vue";
import { useSpring } from "./motion";
import { pass } from "./rules";
import { useNarrow } from "./narrow";
import type { Handle, Mark, Solid } from "./solids";

const wider = ref(false); // 第一笔，名额 128 改到 160
const rank = ref(32); // 第二笔，门槛名次 32 改到 48
const bar = computed(() => (rank.value === 32 ? 2 : 1)); // 那一名的占比，百分之几
const passed = computed(() => pass(1, bar.value));
const show = (n: number) => (100 * n).toFixed(1).replace(".0", "") + "%";
const told = computed(() => {
  if (rank.value === 32) return wider.value ? "多出 32 个空位。门槛没动，它的结果一点没变。" : "128 个席位坐满，门槛是第 32 名的占比 2%。";
  return wider.value ? "两笔都生效。改变它的是门槛，空位没有起作用。" : "只移门槛，名额还是 128。它自己的占比没变，通过得更多。";
});

const narrow = useNarrow();
const CELL = 0.56;
const TALL = 2.6;
const EDGE = 8 * CELL + 0.4;
const X = (n: number) => ((n % 16) - 7.5) * CELL;
const Z = (n: number) => (Math.floor(n / 16) - 4.5) * CELL;
const EXAMPLE = 47; // 第 48 名，这一排的最右端
const drawn = useSpring(() => [Number(wider.value), rank.value / 16, passed.value], 300);
const solids = computed((): Solid[] => {
  const [open, row, share] = drawn.value.map((n) => Math.max(0, n));
  const size = CELL - 0.08;
  return [
    ...Array.from({ length: 128 }, (_, n): Solid => {
      const seat = { x: X(n), z: Z(n), w: size, d: size };
      if (n === EXAMPLE) return { ...seat, key: "share", h: share * TALL, blue: 1 };
      const above = Math.min(1, Math.max(0, row - Math.floor(n / 16)));
      return { ...seat, key: "s" + n, h: 0.22 + 0.3 * above, tone: n < rank.value ? 0 : 0.5 };
    }),
    { key: "cut", x: X(EXAMPLE), z: Z(EXAMPLE), w: size, d: size, y: share * TALL + 0.04, h: (1 - share) * TALL - 0.04, tone: 1 },
    // 空席位只有一圈边框
    ...Array.from({ length: 32 }, (_, k) => 128 + k).flatMap((n): Solid[] =>
      [-1, 1].flatMap((side) => [
        { key: `e${n}x${side}`, x: X(n), z: Z(n) + (side * size) / 2, w: size, d: 0.05, h: 0.07 * open },
        { key: `e${n}z${side}`, x: X(n) + (side * size) / 2, z: Z(n), w: 0.05, d: size, h: 0.07 * open },
      ]),
    ),
    { key: "gate", x: 0, z: (row - 5) * CELL, w: EDGE * 2, d: 0.08, h: 0.7 },
  ];
});
const marks = computed((): Mark[] => [
  { key: "share", at: [X(EXAMPLE), TALL, Z(EXAMPLE)], text: `通过 ${show(passed.value)}`, blue: true },
  { key: "rank", at: [-EDGE - 0.1, narrow.value ? 1.7 : 1.2, (drawn.value[1] - 5) * CELL], text: `第 ${rank.value} 名` },
  ...(wider.value ? [{ key: "empty", at: [0, 0, 5 * CELL] as Mark["at"], text: "32 个空位", side: "bottom" as const }] : []),
]);
const handles = computed((): Handle[] => [
  {
    key: "gate",
    at: [-EDGE, 0.7, (drawn.value[1] - 5) * CELL],
    along: [0, 0, CELL / 16],
    value: rank.value,
    min: 32,
    max: 48,
    step: 16,
    name: "拖动价格门槛的名次",
    text: `第 ${rank.value} 名`,
  },
]);
</script>

<template>
  <figure class="lab" style="--tall: 380px; --tall-phone: 250px">
    <strong>两笔改动，哪一笔影响占 1% 的子网？</strong>
    <p class="result">
      过门槛后，它留下 <b>{{ show(passed) }}</b>
      <small>{{ told }}</small>
    </p>
    <Blocks
      :solids="solids"
      :marks="marks"
      :handles="handles"
      :stage="[EDGE * 2, 1.7, CELL * 10]"
      :yaw="-0.26"
      :pitch="narrow ? 1 : 0.78"
      :pad="[14, 22, 8]"
      alt="每排 16 个席位，从后往前按占比排名。竖板是价格门槛，板后的黑色席位在门槛之上，前面的灰色席位在门槛之下。蓝柱是示例子网留下的部分。"
      @drag="(_, value) => (rank = value)"
    />
    <div class="choices">
      <button type="button" :aria-pressed="wider" @click="wider = !wider">15:52 名额 128 改 160</button>
      <button type="button" :aria-pressed="rank === 48" @click="rank = rank === 32 ? 48 : 32">18:54 门槛第 32 改第 48 名</button>
    </div>
    <p class="formula">1 ÷（1 +（{{ bar }}% ÷ 1%）³）= {{ show(passed) }}</p>
    <figcaption>
      每排 16 席，从后往前按占比排名，竖板后的黑色席位在门槛之上。假设第 32 名占 2%，第 48 名占 1%，蓝柱就是第 48 名。通过系数还要全网归一化才是最终份额。
    </figcaption>
  </figure>
</template>
