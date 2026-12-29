<script setup lang="ts">
import { computed, ref } from "vue";
import Blocks from "./Blocks.vue";
import Dial from "./Dial.vue";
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
      const [a, z] = [left / (left + 1), 1 / (left + 1)].map((n) => `${show(n)} × 通过系数 ${show(pass(n, 1 / 3))}`);
      return `甲 ${a}，乙 ${z}，再重新归一化`;
    },
  },
  { key: "v505", text: "v505", how: () => "取消烧毁扣减，同价子网均分份额" },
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
  { key: "pile", at: [LEFT, 0, 1.3], text: "矿工奖励", note: `截留 ${burned.value}%`, side: "bottom" },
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
    name: "调节甲截留的矿工奖励比例",
    text: `截留 ${burned.value}%`,
  },
]);
</script>

<template>
  <figure class="lab" style="--tall: 370px; --tall-phone: 250px">
    <strong>四代排放规则下截留矿工奖励对子网 TAO 份额的影响</strong>
    <p class="result">
      截留 {{ burned }}%，按 {{ chosen.key }}，<span>甲获配 <b>{{ show(shares[chosen.key]) }}</b></span>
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
      alt="左柱代表甲的矿工奖励（斜纹为截留销毁部分），右侧四柱对应四代排放公式的分配比例，蓝色为甲的份额，灰色为乙的份额。"
      @update:lit="lit = $event"
      @pick="pick"
      @drag="(_, value) => (burned = value)"
    />
    <div class="choices" role="group" aria-label="适用规则版本">
      <button v-for="{ key, text } in versions" :key="key" type="button" :aria-pressed="picked === key" @click="pick(key)">{{ text }}</button>
    </div>
    <Dial v-model="burned" name="甲截留的矿工奖励" :max="100" :text="burned + '%'" />
    <figcaption>
      设甲、乙平滑价格相等且乙未截留矿工奖励，每根柱体总高为 100%（灰色归乙）。v421 中甲、乙根比例分别取 1/4 与 1/2；v440 价格门槛取 1/3（指数 3）；v505 取消烧毁扣减后两网适用相同门槛并平分份额。
    </figcaption>
  </figure>
</template>
