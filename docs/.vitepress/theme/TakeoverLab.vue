<script setup lang="ts">
import { computed, ref } from "vue";
import Blocks from "./Blocks.vue";
import { useSpring } from "./motion";
import { useNarrow } from "./narrow";
import type { Handle, Mark, Solid } from "./solids";
import { rules, TOTAL } from "./takeover";

const at = ref(0);
const rule = computed(() => rules[at.value]);
const notch = ref(20); // 每格是 10 的二十分之一次方，从 100 到 100,000 TAO
const budget = computed(() => Number((10 ** (2 + notch.value / 20)).toPrecision(2)));
const within = (costs: number[]) => costs.filter((cost) => cost <= budget.value).length;
const short = computed(() => TOTAL - rule.value.costs.length);
const comma = (n: number) => n.toLocaleString("en-US");
const tao = (n: number) => comma(n) + " TAO";

const TALL = 3.4;
const narrow = useNarrow();
const deep = computed(() => (narrow.value ? 8 : 4)); // 一列站几个
const size = computed(() => (narrow.value ? 0.62 : 0.5));
const rise = (cost: number) => ((Math.log10(cost) - 2) / 3) * TALL;
const across = computed(() => TOTAL / deep.value + 1); // 买不到的另起一列，最多多占一列
// 每根柱子的左右、前后和高低。买不到的隔开一点，单独站一组
const spots = useSpring(() => {
  const { costs } = rule.value;
  return Array.from({ length: TOTAL }, (_, i) => {
    const [n, before] = i < costs.length ? [i, 0] : [i - costs.length, Math.ceil(costs.length / deep.value) + 0.5];
    return [
      (Math.floor(n / deep.value) + before - across.value / 2 + 0.25) * size.value,
      ((deep.value - 1) / 2 - (n % deep.value)) * size.value,
      costs[i] ? rise(costs[i]) : TALL,
    ];
  }).flat();
}, 260);
const level = useSpring(() => [rise(budget.value)], 700);
const edge = computed(() => (across.value * size.value) / 2 + (narrow.value ? 0.6 : 0.45));
const solids = computed((): Solid[] => [
  ...Array.from({ length: TOTAL }, (_, i): Solid => {
    const [x, z, h] = spots.value.slice(i * 3, i * 3 + 3);
    const cost = rule.value.costs[i];
    return { key: "s" + i, x, z, w: size.value - 0.05, d: size.value - 0.05, h, tone: cost ? 0 : 1, blue: cost <= budget.value ? 1 : 0 };
  }),
  // 横杆是手里的钱，从积木中间穿过，比它矮的都买得起
  { key: "level", x: 0, z: 0, w: edge.value * 2, d: 0.1, y: level.value[0], h: 0.08, loose: true },
  { key: "post", x: -edge.value, z: 0, w: 0.1, d: 0.1, h: TALL },
  ...[1, 2, 3].map((n) => ({ key: "notch" + n, x: -edge.value, z: 0, w: 0.3, d: 0.14, y: (n / 3) * TALL - 0.06, h: 0.06 })),
]);
const front = computed(() => (deep.value * size.value) / 2);
const lit = ref<string>();
const told = computed(() => {
  const i = lit.value?.startsWith("s") ? +lit.value.slice(1) : undefined;
  if (i === undefined) return `规则：${rule.value.how}。`;
  const cost = rule.value.costs[i];
  return cost ? `成本由低到高第 ${i + 1} 位，约 ${tao(cost)}。` : "该子网池内流通 alpha 不足，无论投入多少 TAO 均无法达到信念门槛。";
});
const middle = computed(() => {
  const i = rule.value.costs.findIndex((cost) => cost >= rule.value.median);
  const [x, z] = spots.value.slice(i * 3);
  return [x, rise(rule.value.median), z] as Mark["at"];
});
const marks = computed((): Mark[] => [
  ...[1, 2, 3].flatMap((n): Mark[] =>
    Math.abs(level.value[0] - (n / 3) * TALL) < 0.3 ? [] : [{ key: "n" + n, at: [0.1 - edge.value, (n / 3) * TALL, 0], text: ["1,000", "1 万", "10 万"][n - 1], side: "right" }],
  ),
  { key: "median", at: middle.value, text: `中位 ${comma(rule.value.median)}` },
  { key: "never", at: [spots.value[TOTAL * 3 - 3] - (short.value / deep.value / 2) * size.value + 0.2, TALL, 0], text: "池内不足" },
  { key: "cheap", at: [0.8 - edge.value, 0, front.value], text: "低成本", side: "bottom" },
  { key: "dear", at: [spots.value[rule.value.costs.length * 3 - 3], 0, front.value], text: "高成本", side: "bottom" },
]);
const handles = computed((): Handle[] => [
  {
    key: "budget",
    at: [-edge.value, level.value[0], 0],
    along: [0, TALL / 60, 0],
    value: notch.value,
    min: 6,
    max: 58,
    step: 1,
    name: "接管预算（TAO）",
    text: tao(budget.value),
  },
]);
</script>

<template>
  <figure class="lab" style="--tall: 350px; --tall-phone: 280px">
    <strong>三版信念锁分母与门槛规则下的全网子网接管成本分布</strong>
    <p class="result">
      按 {{ rule.name }}，<span>{{ tao(budget) }} 能接管 <b>{{ within(rule.costs) }} 个</b></span>
      <small>{{ TOTAL }} 个样本子网中有 {{ short }} 个因池内 alpha 不足无法接管，其余子网接管成本中位数为 {{ tao(rule.median) }}。</small>
    </p>
    <Blocks
      v-model:lit="lit"
      :solids="solids"
      :marks="marks"
      :handles="handles"
      :stage="[edge * 2, TALL, deep * size]"
      :yaw="-0.22"
      :pitch="0.42"
      :pad="[8, 24, 26]"
      alt="88 根柱体对应 88 个子网按由低到高排列的接管成本。低于预算横杆的标蓝，右侧斜纹柱表示池内 alpha 不足以凑满门槛。"
      @drag="(_, value) => (notch = value)"
    />
    <div class="choices" role="group" aria-label="易主规则">
      <button v-for="({ name }, i) in rules" :key="name" type="button" :aria-pressed="at === i" @click="at = i">{{ name }}</button>
    </div>
    <p class="formula">{{ told }}</p>
    <figcaption>
      柱高采用对数刻度，每升高三分之一代表成本放大十倍；数据取自区块 8,844,344 的官方成本曲线。各规则分别独立按成本升序重排，同一序号未必对应同一子网。
    </figcaption>
  </figure>
</template>

<style scoped>
.formula {
  min-height: 1.6em;
}
@media (max-width: 720px) {
  .formula {
    min-height: 3.2em;
  }
}
</style>
