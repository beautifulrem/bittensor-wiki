<script setup lang="ts">
import { computed, ref } from "vue";
import Blocks from "./Blocks.vue";
import { useSpring } from "./motion";
import { useNarrow } from "./narrow";
import { flowShares } from "./rules";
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

const chosen = ref(2);
const point = (key?: string) => key && /\d/.test(key) && (chosen.value = +key.slice(-1));
const flow = computed(() => flows.value[chosen.value]);

// 板子是零线：净流入立在上面，净流出挂在下面。最右边一摞是分到的份额，合计 100%。
const UNIT = 0.19; // 每 1 TAO 的高度
const ZERO = 10 * UNIT;
const TALL = 20 * UNIT;
const narrow = useNarrow();
const wide = computed(() => (narrow.value ? 1.1 : 1.4)); // 柱子的宽，手机上收窄，好让整张图放大
const STEP = computed(() => wide.value + (narrow.value ? 0.2 : 0.35));
const PAID = computed(() => (narrow.value ? 2.35 : 3.3));
const LEFT = computed(() => (narrow.value ? -2.5 : -3.55));
const X = (i: number) => LEFT.value + i * STEP.value;
const pulled = useSpring(() => flows.value, 700);
const drawn = useSpring(() => shares.value, 300);
const none = useSpring(() => [Number(shares.value.every((share) => !share))], 300);
const below = (i: number) => drawn.value.slice(i + 1).reduce((sum, share) => sum + share, 0) * TALL; // 丙在最下，甲在最上
const solids = computed((): Solid[] => [
  { key: "zero", x: X(1), z: 0, w: STEP.value * 2 + wide.value + 0.4, d: 1.6, y: ZERO - 0.08, h: 0.16, tone: 0.5, loose: true },
  ...names.flatMap((_, i): Solid[] => {
    const h = Math.max(0, Math.abs(pulled.value[i]) * UNIT - 0.08);
    const out = pulled.value[i] < 0;
    return [
      { key: "flow" + i, x: X(i), z: 0, w: wide.value, d: 1.4, y: out ? ZERO - 0.08 - h : ZERO + 0.08, h, tone: Number(out), loose: !out },
      { key: "paid" + i, x: PAID.value, z: 0, w: 1.7, d: 1.5, y: below(i), h: Math.max(0, drawn.value[i] * TALL - 0.05), blue: 1 },
    ];
  }),
  // 没有人合格时，只剩一个空框
  ...[-0.8, 0.8].map((x) => ({ key: "post" + x, x: PAID.value + x, z: 0, w: 0.1, d: 0.1, h: none.value[0] * TALL })),
  { key: "beam", x: PAID.value, z: 0, w: 1.7, d: 0.1, y: TALL - 0.1, h: 0.1 * none.value[0] },
]);
const marks = computed((): Mark[] => [
  ...names.flatMap((name, i): Mark[] => {
    const out = flows.value[i] < 0;
    const middle = below(i) + (drawn.value[i] * TALL) / 2;
    return [
      // 名字写在板子空着的那一面
      { key: name, at: [X(i), out ? ZERO + 0.08 : ZERO - 0.08, out ? -0.8 : 0.8], text: `${name} ${signed(flows.value[i])}`, side: out ? "top" : "bottom" },
      ...(shares.value[i] > 0
        ? [{ key: "paid" + i, at: [PAID.value, middle, 0.75], text: `${name} ${show(shares.value[i])}`, side: "on", pale: true } as Mark]
        : []),
    ];
  }),
  ...(none.value[0] > 0.5 ? [{ key: "none", at: [PAID.value, TALL / 2, 0], text: "没人分到", side: "on" } as Mark] : []),
]);
const handles = computed((): Handle[] =>
  names.map((name, i) => ({
    key: String(i),
    at: [X(i), ZERO + pulled.value[i] * UNIT, 0.7],
    along: [0, UNIT, 0],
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
  <figure class="lab" style="--tall: 380px; --tall-phone: 270px">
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
      :solids="solids"
      :marks="marks"
      :handles="handles"
      :stage="[narrow ? 6.6 : 8.6, TALL, 1.6]"
      :yaw="-0.16"
      :pitch="0.24"
      :pad="[8, 6, 8]"
      alt="三个子网各有一根柱子。板子是零线，立在上面的是净流入，挂在下面的斜线柱是净流出。最右边的蓝色一摞是各网分到的份额。"
      @update:lit="point"
      @drag="drag"
    />
    <div class="choices" role="group" aria-label="情形">
      <button v-for="preset in presets" :key="preset.name" type="button" :aria-pressed="same(preset.flows)" @click="flows = [...preset.flows]">
        {{ preset.name }}
      </button>
    </div>
    <figcaption>
      板子是零线，净流入在上，净流出挂在下面，单位 TAO／天。右边一摞合计 100%。下限为 0，指数为 1，按全网每天 3,600 TAO 折算。假设流量已稳定足够久，平滑均值等于每天的净额。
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
