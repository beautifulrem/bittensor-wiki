<script setup lang="ts">
import { computed, ref } from "vue";
import Blocks from "./Blocks.vue";
import { useSpring } from "./motion";
import { flowShares } from "./rules";
import { useNarrow } from "./narrow";
import type { Handle, Mark, Solid } from "./solids";

const names = ["甲", "乙", "丙"];
const ORIGIN = [-10, 6, 4];
const presets = [
  { name: "原例", flows: ORIGIN },
  { name: "丙停止回购", flows: [-10, 6, 0] },
  { name: "甲刚转正", flows: [1, 6, 4] },
];
const flows = ref([...ORIGIN]);
const shares = computed(() => flowShares(flows.value));
const same = (list: number[]) => list.every((n, i) => n === flows.value[i]);
const show = (n: number) => (100 * n).toFixed(1).replace(".0", "") + "%";
const signed = (n: number) => ["−", "", "+"][Math.sign(n) + 1] + Math.abs(n);

const lit = ref<string>();
const chosen = ref(2);
function point(key?: string) {
  lit.value = key;
  if (key && /\d/.test(key)) chosen.value = +key.slice(-1);
}
const flow = computed(() => flows.value[chosen.value]);

// 左边是净流出，右边是净流入，零线是一道矮墙。最右边一摞是分到的份额。
const narrow = useNarrow();
const ZERO = -1.1;
const UNIT = computed(() => (narrow.value ? 0.26 : 0.33)); // 每 1 TAO 的长度
const PAID = computed(() => (narrow.value ? 2.8 : 3.5));
const TALL = computed(() => (narrow.value ? 3.4 : 2.4));
const Z = (i: number) => (i - 1) * (narrow.value ? 2.2 : 1.9);
const pulled = useSpring(() => flows.value, 700);
const drawn = useSpring(() => shares.value, 300);
const below = (i: number) => drawn.value.slice(i + 1).reduce((sum, share) => sum + share, 0) * TALL.value; // 丙在最下，甲在最上
// 份额的字挨得太近时依次往上让
const heights = computed(() => {
  let floor = -1;
  return [2, 1, 0].map((i) => (floor = shares.value[i] ? Math.max(below(i) + (drawn.value[i] * TALL.value) / 2, floor + (narrow.value ? 1.35 : 0.42)) : floor)).reverse();
});
const solids = computed((): Solid[] => [
  { key: "zero", x: ZERO, z: 0, w: 0.12, d: 5.6, h: 1.1 },
  ...names.flatMap((_, i): Solid[] => {
    const wide = pulled.value[i] * UNIT.value;
    const bar = { z: Z(i), d: 1.45, h: Math.abs(wide) < 0.02 ? 0 : 0.8, w: Math.abs(wide) };
    return [
      { ...bar, key: "flow" + i, x: ZERO + wide / 2 + Math.sign(wide) * 0.06, tone: wide < 0 ? 1 : 0 },
      { key: "paid" + i, x: PAID.value, z: 0, w: 1.6, d: 1.6, y: below(i), h: Math.max(0, drawn.value[i] * TALL.value - 0.06), blue: 1 },
    ];
  }),
]);
const marks = computed((): Mark[] => [
  ...names.flatMap((name, i): Mark[] => [
    // 名字写在矮墙空着的那一边，积木多长都压不到
    { key: name, at: [ZERO + (pulled.value[i] < 0 ? 0.1 : -0.35), pulled.value[i] < 0 ? 0.8 : 0.3, Z(i)], text: `${name} ${signed(flows.value[i])}`, side: pulled.value[i] < 0 ? "right" : "left" },
    ...(shares.value[i] > 0
      ? [{ key: "paid" + i, at: [PAID.value + 1.25, heights.value[i], 0], text: `${name} ${show(shares.value[i])}`, side: "right", blue: true } as Mark]
      : []),
  ]),
]);
const handles = computed((): Handle[] =>
  names.map((name, i) => ({
    key: String(i),
    at: [ZERO + pulled.value[i] * UNIT.value, 0.8, Z(i)],
    along: [UNIT.value, 0, 0],
    value: flows.value[i],
    min: -10,
    max: 10,
    step: 1,
    name: `拖动${name}每天的净流入`,
    text: `${signed(flows.value[i])} TAO`,
  })),
);
function drag(key: string, value: number) {
  chosen.value = +key;
  flows.value = flows.value.map((n, i) => (i === chosen.value ? value : n));
}
</script>

<template>
  <figure class="lab" style="--tall: 390px; --tall-phone: 270px">
    <strong>每天净流入多少，能换来多少排放？</strong>
    <p class="result">
      {{ names[chosen] }}净{{ flow < 0 ? "流出" : "流入" }} {{ Math.abs(flow) }}，<span>分到 <b>{{ Math.round(shares[chosen] * 3600).toLocaleString() }} TAO／天</b></span>
      <small v-if="flow < 0">负数先截成零，流出多少都一样，这一轮分不到。</small>
      <small v-else-if="shares[chosen]">
        占正数合计的 {{ show(shares[chosen]) }}。每净流入 1 TAO，对应 {{ Math.round((shares[chosen] * 3600) / flow) }} TAO 的排放。
      </small>
      <small v-else>刚好为零也没有份额。</small>
    </p>
    <Blocks
      :lit="lit"
      :solids="solids"
      :marks="marks"
      :handles="handles"
      :stage="narrow ? [7.4, 1.8, 6] : [9, 2.4, 5.4]"
      :yaw="narrow ? -0.14 : -0.3"
      :pitch="narrow ? 0.95 : 0.62"
      :pad="[narrow ? 50 : 36, 8, 4]"
      alt="三个子网各占一排。矮墙左边的斜线块是净流出，右边的黑块是净流入，最右边的蓝色一摞是分到的份额。"
      @update:lit="point"
      @drag="drag"
    />
    <div class="choices" role="group" aria-label="情形">
      <button v-for="preset in presets" :key="preset.name" type="button" :aria-pressed="same(preset.flows)" @click="flows = [...preset.flows]">
        {{ preset.name }}
      </button>
    </div>
    <figcaption>
      矮墙是零线，左边净流出，右边净流入，单位 TAO／天。下限为 0，指数为 1，按全网每天 3,600 TAO 折算。假设流量已稳定足够久，平滑均值等于每天的净额。
    </figcaption>
  </figure>
</template>

<style scoped>
.result span {
  display: inline-block;
}
@media (max-width: 720px) {
  .result span {
    display: block;
  }
}
</style>
