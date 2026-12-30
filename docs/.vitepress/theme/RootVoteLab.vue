<script setup lang="ts">
import { computed, ref } from "vue";
import Blocks from "./Blocks.vue";
import { useSpring } from "./motion";
import { useNarrow } from "./narrow";
import { rootVote } from "./rules";
import type { Handle, Mark, Solid } from "./solids";

// 验证者甲的质押占比可拖动，其余归验证者乙（全票投丙）。左组甲给 0%，右组甲给 0.1%。
const first = ref(60);
const groups = [
  { key: "none", vote: 0, title: "验证者甲给 0%" },
  { key: "tiny", vote: 0.001, title: "验证者甲给 0.1%" },
];
const results = computed(() => groups.map(({ vote }) => rootVote([first.value / 100, 1 - first.value / 100], [vote, 1])));
const times = computed(() => results.value[1].weight / results.value[0].weight);
const show = (n: number, digits = 1) => (100 * n).toFixed(digits) + "%";
const sum = (i: number) => {
  const { score, support, weight } = results.value[i];
  return `${show(score, 2)} ÷ (1 + e^(−10 × (${support.toFixed(2)} − 0.5))) = ${show(weight, 2)}`;
};

const TALL = 3.5; // 100% 的高度
const narrow = useNarrow();
const size = computed(() => (narrow.value ? 0.83 : 1)); // 手机上柱子收窄，好让整张图放大
const X = (i: number) => (i - 0.5) * 4.4 * size.value; // 每组的中点
const SUPPORT = computed(() => -0.98 * size.value); // 组里左柱是支持度，右柱是折算权重
const WEIGHT = computed(() => 0.98 * size.value);
const stake = useSpring(() => [first.value / 100], 800);
const drawn = useSpring(() => results.value.flatMap(({ score, weight }) => [score, weight]), 340);
const solids = computed(() =>
  groups.flatMap(({ key, vote }, i): Solid[] => {
    const second = (1 - stake.value[0]) * TALL;
    const [score, weight] = [drawn.value[i * 2] * TALL, drawn.value[i * 2 + 1] * TALL];
    const slab = { z: 0, w: 1.6 * size.value, d: 1.4 };
    const post = { key: key + "half", z: 0.78, d: 0.1, blue: 1 };
    return [
      { ...slab, key: key + "second", x: X(i) + SUPPORT.value, h: second },
      { ...slab, key: key + "first", x: X(i) + SUPPORT.value, y: second + 0.05, h: TALL - second - 0.05, tone: vote ? 0 : 0.5 },
      { ...slab, key: key + "weight", x: X(i) + WEIGHT.value, h: weight, blue: 1 },
      { ...slab, key: key + "lost", x: X(i) + WEIGHT.value, y: weight + 0.05, h: Math.max(0, score - weight - 0.05), tone: 1 },
      // 半数线是立在柱子前的门框，支持度过了它，共识系数才会高
      { ...post, x: X(i) + SUPPORT.value, w: 1.9 * size.value, y: TALL / 2 - 0.05, h: 0.1, loose: true },
      ...[-0.9, 0.9].map((x) => ({ ...post, x: X(i) + SUPPORT.value + x * size.value, w: 0.1 * size.value, h: TALL / 2 - 0.05 })),
    ];
  }),
);
const marks = computed(() =>
  groups.flatMap(({ key, title }, i): Mark[] => [
    { key, at: [X(i), TALL, 0], text: title },
    { key: key + "support", at: [X(i) + SUPPORT.value, 0, 0.8], text: show(results.value[i].support, 0), note: "支持度", side: "bottom" },
    { key: key + "weight", at: [X(i) + WEIGHT.value, 0, 0.8], text: show(results.value[i].weight), note: "折算权重", side: "bottom", blue: true },
  ]),
);
const handles = computed((): Handle[] => [
  {
    key: "first",
    at: [X(0) + SUPPORT.value, (1 - stake.value[0]) * TALL, 0.85],
    along: [0, -TALL / 100, 0],
    value: first.value,
    min: 10,
    max: 90,
    step: 1,
    name: "拖动验证者甲的质押占比",
    text: `验证者甲 ${first.value}%，验证者乙 ${100 - first.value}%`,
  },
]);
</script>

<template>
  <figure class="lab" style="--tall: 370px; --tall-phone: 270px">
    <strong>根网投票中 0.1% 小票对支持度的拉动</strong>
    <p class="result">
      验证者甲占 {{ first }}% 质押，<span>给子网丙 0.1% 正票后折算权重变为 <b>{{ times.toFixed(times < 1.05 ? 2 : times < 10 ? 1 : 0) }} 倍</b></span>
      <small v-if="first > 50">验证者乙只占 {{ 100 - first }}%（不到一半），甲多给 0.1% 虽然只把原始分提高 {{ show(results[1].score - results[0].score, 2) }}，却把支持度从 {{ show(results[0].support, 0) }} 拉满到 100%。</small>
      <small v-else-if="first === 50">验证者乙恰好占 50%（压在半数线上，原共识系数仅 0.5），甲多给 0.1% 把支持度拉满到 100%，折算权重从 {{ show(results[0].weight, 1) }} 升至 {{ show(results[1].weight, 1) }}。</small>
      <small v-else>验证者乙已占 {{ 100 - first }}%（超过半数线），甲再给 0.1% 把支持度从 {{ show(results[0].support, 0) }} 拉到 100%，折算权重从 {{ show(results[0].weight, 1) }} 升至 {{ show(results[1].weight, 1) }}。</small>
    </p>
    <Blocks
      :solids="solids"
      :marks="marks"
      :handles="handles"
      :stage="[8.4 * size, TALL, 1.6]"
      :yaw="-0.18"
      :pitch="0.28"
      :pad="[10, 30, 52]"
      alt="左右两组对照，每组左柱为支持度，右柱为子网丙的折算权重。左组验证者甲给 0%，右组给 0.1%；蓝框为 50% 半数线，斜线为共识系数扣减部分。"
      @drag="(_, value) => (first = value)"
    />
    <p class="formula"><span v-for="(group, i) in groups" :key="group.key">{{ sum(i) }}</span></p>
    <figcaption>
      支持度柱下段为全票投丙的验证者乙质押，上段为验证者甲质押（给 0% 时为灰色，不计入支持度）。蓝框横杆为 50% 线（κ = 0.5，ρ = 10），斜纹为乘共识系数扣掉的部分；折算权重还要与其他子网一起归一化。
    </figcaption>
  </figure>
</template>

<style scoped>
.formula {
  display: flex;
  flex-wrap: wrap;
  justify-content: space-between;
  gap: 0 24px;
}
</style>
