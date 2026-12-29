<script setup lang="ts">
import { computed, ref } from "vue";
import Blocks from "./Blocks.vue";
import Dial from "./Dial.vue";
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
  if (!at) return "悬停单根评分柱体可查看其截断后计入的权重乘积。";
  const cap = [result.value.capA, result.value.capB][at.row];
  const mine = { 甲: 70 - percent.value, 乙: 30, 丙: percent.value }[at.who];
  return `${at.who}给 ${at.miner} 评分 ${at.score}，${at.score > cap ? `截断至 ${cap}` : "全额保留"}，计入 ${mine}% × ${Math.min(at.score, cap)}`;
});
const reason = computed(() => {
  const c = percent.value;
  if (c < 50) return `给 A 打 0.9 的仅丙一席（占 ${c}%，未满半数），上限按次高分 0.2 截断。`;
  if (c === 50) return "丙恰好占 50%，维持 A 的 0.9 上限；甲、乙合计亦占 50%，维持 B 的 0.8 上限。";
  return `A 的上限维持 0.9；给 B 打 0.8 的甲、乙合计降至 ${100 - c}%，B 的上限落至 0.1。`;
});
const pay = computed(() => result.value.incentive.map((n) => (100 * n).toFixed(2) + "%"));
const marks = computed((): Mark[] => [
  ...blocks.value.map(({ key, who, x, score }): Mark => ({ key, at: [x, 0, DEEP / 2], text: who, note: String(score), side: "bottom" })),
  ...rows.map(({ miner }, row): Mark => ({
    key: "post" + row,
    at: [left.value[row] + wide.value / 2, TALL * 0.98, -DEEP / 2],
    text: `矿工 ${miner} ${pay.value[row]}`,
    note: `中位数上限 ${[result.value.capA, result.value.capB][row]}`,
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
    <strong>Yuma 共识按半数质押加权中位数截断超额高分</strong>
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
      alt="左右两组柱体分别对应矿工 A 与矿工 B。柱宽代表验证者质押占比，柱高代表提交评分，蓝色部分计入激励，上方斜纹部分被共识上限截断。"
      @drag="(_, value) => (percent = value)"
    />
    <Dial v-model="percent" name="丙的质押占比" :min="5" :max="65" :text="percent + '%'" :spoken="handles[0].text" />
    <div class="choices" role="group" aria-label="丙的质押占比">
      <button v-for="n in [20, 49, 50, 51]" :key="n" type="button" :aria-pressed="percent === n" @click="percent = n">
        {{ n }}%
      </button>
    </div>
    <p class="formula">{{ said }}</p>
    <figcaption>忽略定点取整；标签下方为提交评分。乙固定占 30% 质押，甲与丙合计占 70%，两组蓝色正面面积之比即两名矿工的当轮激励之比。</figcaption>
  </figure>
</template>

<style scoped>
figure.lab.yuma {
  --tall: 370px;
  --tall-phone: 270px;
}
</style>
