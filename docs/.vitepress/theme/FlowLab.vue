<script setup lang="ts">
import { computed, ref } from "vue";
import Blocks from "./Blocks.vue";
import { useSpring } from "./motion";
import type { Handle, Mark, Solid } from "./solids";

const BUDGET = 410;
const RATES = [0.75, 0.2]; // A 在两套机制里各占的比例，余下归 B
const percent = ref(60); // 机制 0 分到的预算
const budgets = (first: number) => [(BUDGET * first) / 100, BUDGET * (1 - first / 100)];
// 四块的顺序是 A 在机制 0、A 在机制 1、B 在机制 0、B 在机制 1
const paid = (first: number) => {
  const [zero, one] = budgets(first);
  return [zero * RATES[0], one * RATES[1], zero * (1 - RATES[0]), one * (1 - RATES[1])];
};
const show = (n: number) => +n.toFixed(1);

const who = ref(0); // 看哪位矿工
const byMiner = ref(true); // 一摞是一位矿工，还是一套机制
const amounts = computed(() => paid(percent.value));
const totals = computed(() => {
  const [a0, a1, b0, b1] = amounts.value;
  return byMiner.value ? [a0 + a1, b0 + b1] : [a0 + b0, a1 + b1];
});
const result = computed(() => {
  const [zero, one] = budgets(percent.value).map(show);
  const rates = RATES.map((rate) => Math.round((who.value ? 1 - rate : rate) * 100));
  const [a, b] = amounts.value.slice(who.value * 2);
  return {
    total: show(a + b),
    how: `${zero} × ${rates[0]}% + ${one} × ${rates[1]}% = ${show(a)} + ${show(b)}，占矿工预算的 ${show(((a + b) / BUDGET) * 100)}%。`,
  };
});

const UNIT = 0.0098; // 一枚有多高
const WIDE = 3;
const DEEP = 2.2;
const X = (tower: number) => -2.2 + tower * 4.4;
const height = useSpring(() => [percent.value], 420);
const swapped = useSpring(() => [Number(byMiner.value)], 110);
const pieces = computed(() => {
  const [a0, a1, b0, b1] = paid(height.value[0]);
  const t = swapped.value[0];
  const hop = Math.max(0, t * (1 - t));
  // 换排法时底下两块不动，上面两块互换位置，一高一低跳过去
  return [
    { amount: a0, tower: 0, from: 0 },
    { amount: a1, tower: 1 - t, from: b1 + (a0 - b1) * t + hop * 440 },
    { amount: b0, tower: t, from: a0 + (b1 - a0) * t + hop * 80 },
    { amount: b1, tower: 1, from: 0 },
  ];
});
const solids = computed(() =>
  pieces.value.map(({ amount, tower, from }, i): Solid => ({
    key: String(i),
    x: X(tower),
    z: 0,
    w: WIDE,
    d: DEEP,
    h: amount * UNIT - 0.05,
    y: from * UNIT,
    loose: tower % 1 > 0,
    ...(i >> 1 === who.value ? { blue: 1 } : { tone: 0.5 }),
  })),
);
const marks = computed((): Mark[] => [
  ...pieces.value.flatMap(({ amount, tower, from }, i): Mark[] => {
    if (tower % 1 > 0.02 && tower % 1 < 0.98) return []; // 还在换位置，落定了再写
    const blue = i >> 1 === who.value;
    // 底下那块够高，字印在正面；上面那块可能很薄，印在顶上
    const at: Mark["at"] = i % 3 ? [X(tower), (from + amount) * UNIT, 0] : [X(tower), (from + amount / 2) * UNIT, DEEP / 2];
    const text = `${byMiner.value ? "机制 " + (i % 2) : "矿工 " + "AB"[i >> 1]}：${show(amounts.value[i])}`;
    return [{ key: "m" + i, at, text, side: "on", pale: blue }];
  }),
  ...totals.value.map((total, tower): Mark => ({
    key: "t" + tower,
    at: [X(tower), 0, DEEP / 2],
    text: `${byMiner.value ? "矿工 " + "AB"[tower] : "机制 " + tower}　${show(total)}`,
    side: "bottom",
    blue: byMiner.value && tower === who.value,
  })),
]);
const handles = computed((): Handle[] => {
  const tall = (first: number) => {
    const [a0, a1, b0] = paid(first);
    return (a0 + b0 + (a1 - b0) * swapped.value[0]) * UNIT;
  };
  return [
    {
      key: "budget",
      at: [X(0) - WIDE / 2, tall(height.value[0]), DEEP / 2],
      along: [0, tall(1) - tall(0), 0],
      value: percent.value,
      min: 25,
      max: 75,
      step: 1,
      name: "机制 0 分到矿工预算的百分之几",
      text: `${percent.value}%`,
    },
  ];
});
const lit = ref<string>();
function point(key?: string) {
  lit.value = key;
  if (key) who.value = +key >> 1;
}
</script>

<template>
  <figure class="lab" style="--tall: 360px; --tall-phone: 215px">
    <strong>两场比赛的 410 枚，A 和 B 各分到多少？</strong>
    <p class="result">
      {{ "AB"[who] }} 拿到 <b>{{ result.total }} 枚</b>
      <small>{{ result.how }}</small>
    </p>
    <Blocks
      :lit="lit"
      :solids="solids"
      :marks="marks"
      :handles="handles"
      :stage="[7.4, 3.05, 2.2]"
      :yaw="0.3"
      :pitch="0.52"
      :pad="[18, 6, 30]"
      alt="四块积木是 A、B 在两套机制里各拿到的 alpha，高度就是枚数。可以按矿工摞成两摞，也可以按机制摞成两摞。"
      @update:lit="point"
      @drag="(_, value) => (percent = value)"
    />
    <label class="dial">
      <span>机制 0 占预算</span>
      <input v-model.number="percent" v-fill type="range" min="25" max="75" :aria-valuetext="`${percent}%`" />
      <output>{{ percent }}%</output>
    </label>
    <div class="choices">
      <button v-for="(name, i) in 'AB'" :key="name" type="button" :aria-pressed="who === i" @click="who = i">矿工 {{ name }}</button>
      <button type="button" class="go" @click="byMiner = !byMiner">{{ byMiner ? "按机制排开" : "合到矿工名下" }}</button>
    </div>
    <figcaption>高度就是枚数，换一种摞法，四块都不变。A、B 在每场比赛里的占比固定，只改两场的预算。</figcaption>
  </figure>
</template>
