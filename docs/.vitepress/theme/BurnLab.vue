<script setup lang="ts">
import { computed, ref } from "vue";
import Blocks from "./Blocks.vue";
import { useSpring } from "./motion";
import { burnShares, pass } from "./rules";
import { useNarrow } from "./narrow";
import type { Handle, Mark, Solid } from "./solids";

const burned = ref(50); // 甲扣下的矿工奖励，百分比
const shares = computed(() => burnShares(burned.value / 100));
// how 写出算式，left 是甲没扣的那一份
const versions = [
  { key: "v421", text: "v421", how: (left: number) => `¼ × ${left} ÷ (¼ × ${left} + ½)` },
  { key: "v432", text: "v432", how: (left: number) => `${left} ÷ (${left} + 1)` },
  {
    key: "v440",
    text: "v440 起",
    how: (left: number) => {
      const [a, z] = [left / (left + 1), 1 / (left + 1)].map((n) => `${show(n)} × 通过 ${show(pass(n, 1 / 3))}`);
      return `甲 ${a}，乙 ${z}，再归一`;
    },
  },
  { key: "v505", text: "v505", how: () => "不看扣了多少，两网同价各拿一半" },
] as const;
const show = (n: number) => (100 * n).toFixed(1) + "%";
const picked = ref("v440"); // 点过的版本，指着别的柱子时先看那一根
const lit = ref<string>();
const find = (name?: string) => versions.find(({ key }) => name?.startsWith(key));
const chosen = computed(() => find(lit.value) ?? find(picked.value)!);
function pick(name?: string) {
  picked.value = find(name)?.key ?? picked.value;
  lit.value = undefined;
}

const narrow = useNarrow();
const TALL = computed(() => (narrow.value ? 4.6 : 3.5));
const X = (i: number) => -1.2 + i * 1.6;
const LEFT = -3.55; // 甲的矿工奖励
const cut = useSpring(() => [burned.value / 100], 800);
const drawn = useSpring(() => versions.map(({ key }) => shares.value[key]), 340);
const front = useSpring(() => versions.map((version) => Number(version === chosen.value)), 420);
const solids = computed((): Solid[] => {
  const b = cut.value[0];
  const pile = { x: LEFT, z: 0, w: 1.4, d: 1.4 };
  return [
    { ...pile, key: "kept", h: (1 - b) * TALL.value },
    { ...pile, key: "burned", y: (1 - b) * TALL.value + 0.05, h: b * TALL.value - 0.05, tone: 1 },
    ...versions.flatMap(({ key }, i): Solid[] => {
      const h = Math.max(0.02, drawn.value[i] * TALL.value);
      const slab = { x: X(i), z: 0.4 * front.value[i], w: 1.25, d: 1.4 }; // 看的那一根往前站
      return [
        { ...slab, key: key + "甲", h, blue: 1 },
        { ...slab, key: key + "乙", y: h + 0.05, h: TALL.value - h - 0.05, tone: 0.5 },
      ];
    }),
  ];
});
const marks = computed((): Mark[] => [
  { key: "pile", at: [LEFT, 0, 1.3], text: "矿工奖励", note: `扣下 ${burned.value}%`, side: "bottom" },
  ...versions.map(({ key, text }, i): Mark => ({
    key,
    at: [X(i), 0, 1.3],
    blue: key === chosen.value.key,
    text: show(shares.value[key]),
    note: text,
    side: "bottom",
  })),
]);
const handles = computed((): Handle[] => [
  {
    key: "burned",
    at: [LEFT, (1 - cut.value[0]) * TALL.value, 0.78],
    along: [0, -TALL.value / 100, 0],
    value: burned.value,
    min: 0,
    max: 100,
    step: 1,
    name: "拖动甲扣下多少矿工奖励",
    text: `扣下 ${burned.value}%`,
  },
]);
</script>

<template>
  <figure class="lab" style="--tall: 370px; --tall-phone: 250px">
    <strong>扣下矿工奖励，分到的 TAO 会少多少？</strong>
    <p class="result">
      扣下 {{ burned }}%，按 {{ chosen.key }}，<span>甲分到 <b>{{ show(shares[chosen.key]) }}</b></span>
      <small>{{ chosen.how((100 - burned) / 100) }}。</small>
    </p>
    <Blocks
      :solids="solids"
      :marks="marks"
      :handles="handles"
      :stage="[8.7, TALL, 1.5]"
      :yaw="-0.2"
      :pitch="0.3"
      :pad="[10, 12, 60]"
      alt="左边是甲的矿工奖励，斜线是被扣下的部分。右边四根柱子是四个版本的分配结果，蓝色是甲，灰色是乙。"
      @update:lit="lit = $event"
      @pick="pick"
      @drag="(_, value) => (burned = value)"
    />
    <div class="choices" role="group" aria-label="按哪个版本算">
      <button v-for="{ key, text } in versions" :key="key" type="button" :aria-pressed="picked === key" @click="pick(key)">{{ text }}</button>
    </div>
    <label class="dial">
      <span>甲扣下的矿工奖励</span>
      <input v-model.number="burned" v-fill type="range" min="0" max="100" :aria-valuetext="`${burned}%`" />
      <output>{{ burned }}%</output>
    </label>
    <figcaption>
      甲乙平滑价格相同，乙没有扣款。每根柱子合计 100%，灰色归乙。v421 里甲的根比例为 1/4，乙为 1/2。v440 的门槛按 1/3、指数 3
      计算。v505 两网仍要过同一道门槛，结果相同。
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
