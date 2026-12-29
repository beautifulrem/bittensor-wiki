<script setup lang="ts">
import { computed, ref } from "vue";
import Blocks from "./Blocks.vue";
import { useSpring } from "./motion";
import { settle } from "./yuma";
import { useNarrow } from "./narrow";
import type { Handle, Mark, Solid } from "./solids";

const percent = ref(20); // 丙的质押占比，乙固定 30%，甲拿剩下的
const result = computed(() => settle(percent.value, false, 1, 1));
// 每名矿工一排，按评分从高到低站。评分固定，所以次序也固定。
const rows = [
  { miner: "A", votes: [["丙", 0.9], ["甲", 0.2], ["乙", 0.2]] },
  { miner: "B", votes: [["甲", 0.8], ["乙", 0.8], ["丙", 0.1]] },
] as { miner: string; votes: ["甲" | "乙" | "丙", number][] }[];

// 宽是质押，高是评分，削下来的部分抬起来往后推。
const narrow = useNarrow();
const wide = computed(() => (narrow.value ? 2.9 : 4));
const TALL = 3.1;
const DEEP = 1.5;
const LIFT = 0.2;
const left = computed(() => [-0.35 - wide.value, 0.35]);
const edge = useSpring(() => [percent.value / 100], 800);
const caps = useSpring(() => [result.value.capA, result.value.capB], 380);
const blocks = computed(() =>
  rows.flatMap(({ miner, votes }, row) => {
    const c = edge.value[0];
    const stake = { 甲: 0.7 - c, 乙: 0.3, 丙: c };
    let from = 0;
    return votes.map(([who, score]) => {
      const x = left.value[row] + (from + stake[who] / 2) * wide.value;
      from += stake[who];
      const kept = Math.min(score, caps.value[row]);
      return { key: miner + who, who, miner, row, score, x, w: stake[who] * wide.value - 0.05, kept, cut: score - kept };
    });
  }),
);
const solids = computed((): Solid[] => [
  ...blocks.value.flatMap(({ key, x, w, kept, cut }) => [
    { key, x, z: 0, w, d: DEEP, h: kept * TALL, blue: 1 },
    { key: key + "cut", x, z: -Math.min(0.35, cut * 3), w, d: DEEP, h: cut * TALL, y: kept * TALL + Math.min(LIFT, cut * 2), tone: 1 },
  ]),
  // 立在质押一半处的柱子
  ...left.value.map((x, row) => ({ key: "post" + row, x: x + wide.value / 2, z: 0, w: 0.07, d: DEEP + 0.36, h: TALL * 0.98 })),
]);

const lit = ref<string>();
const said = computed(() => {
  const at = blocks.value.find(({ key }) => lit.value?.startsWith(key)) ;
  if (!at) return "指着一块积木，看它计入多少分。";
  const cap = [result.value.capA, result.value.capB][at.row];
  const mine = { 甲: 70 - percent.value, 乙: 30, 丙: percent.value }[at.who];
  return `${at.who}给 ${at.miner} 打 ${at.score}，${at.score > cap ? `削到 ${cap}` : "不用削"}，计入 ${mine}% × ${Math.min(at.score, cap)}`;
});
const reason = computed(() => {
  const c = percent.value;
  if (c < 50) return `给 A 打 0.9 的只有丙，占 ${c}%，不到一半。按第二高的 0.2 算。`;
  if (c === 50) return "丙正好一半，撑得住 A 的 0.9。甲乙也正好一半，撑得住 B 的 0.8。";
  return `A 按 0.9 算。给 B 打 0.8 的甲乙只剩 ${100 - c}%，B 降到 0.1。`;
});
const pay = computed(() => result.value.incentive.map((n) => (100 * n).toFixed(2) + "%"));
const marks = computed((): Mark[] => [
  ...blocks.value.map(({ key, who, x, score }): Mark => ({ key, at: [x, 0, DEEP / 2], text: who, note: String(score), side: "bottom" })),
  ...rows.map(({ miner }, row): Mark => ({
    key: "post" + row,
    at: [left.value[row] + wide.value / 2, TALL * 0.98, -DEEP / 2],
    text: `矿工 ${miner} ${pay.value[row]}`,
    note: `过半处，按 ${[result.value.capA, result.value.capB][row]} 算`,
    blue: true,
  })),
]);
const handles = computed((): Handle[] => [
  {
    key: "stake",
    at: [left.value[0] + edge.value[0] * wide.value, 0.9 * TALL + LIFT, DEEP / 2],
    along: [wide.value / 100, 0, 0],
    value: percent.value,
    min: 5,
    max: 65,
    step: 1,
    name: "拖动丙的质押占比",
    text: `丙占 ${percent.value}%，矿工 A 得 ${pay.value[0]}，矿工 B 得 ${pay.value[1]}`,
  },
]);
</script>

<template>
  <figure class="lab yuma">
    <strong>多少质押支持，分数才算数？</strong>
    <p class="result">
      丙占 {{ percent }}%，矿工 A 得 <b>{{ pay[0] }}</b>
      <small>{{ reason }}</small>
    </p>
    <Blocks
      v-model:lit="lit"
      :solids="solids"
      :marks="marks"
      :handles="handles"
      :stage="[wide * 2 + 0.7, TALL, DEEP]"
      :yaw="-0.3"
      :pitch="0.42"
      :pad="[8, 40, 46]"
      alt="两排积木，左边是矿工 A，右边是矿工 B。宽是验证者的质押，高是评分，蓝色计入奖励，斜线被削去。"
      @drag="(_, value) => (percent = value)"
    />
    <label class="dial">
      <span>丙的质押占比</span>
      <input v-model.number="percent" v-fill type="range" min="5" max="65" :aria-valuetext="handles[0].text" />
      <output>{{ percent }}%</output>
    </label>
    <div class="choices" role="group" aria-label="丙的质押占比">
      <button v-for="n in [20, 49, 50, 51]" :key="n" type="button" :aria-pressed="percent === n" @click="percent = n">
        {{ n }}%
      </button>
    </div>
    <p class="formula">{{ said }}</p>
    <figcaption>教学试算，忽略定点取整。名字下面是评分。乙固定占 30%，甲和丙合计 70%。蓝色正面的面积之比就是两名矿工的奖励之比。</figcaption>
  </figure>
</template>

<style scoped>
figure.lab.yuma {
  --tall: 370px;
  --tall-phone: 270px;
}
</style>
