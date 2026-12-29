<script setup lang="ts">
import { computed, ref } from "vue";
import Blocks from "./Blocks.vue";
import { useSpring } from "./motion";
import { useNarrow } from "./narrow";
import type { Mark, Solid } from "./solids";

const STEPS = 30; // 一轮里各自训练的步数，再往后一格是交换
const CARDS = 8;
const nodes = ["甲", "乙"];
// 示意数据：每张卡上那部分参数，本地训练 30 步后的改动
const change = (node: number, card: number) => 0.42 * Math.sin(card * 2.1 + node * 2.6);
const at = ref(STEPS);
const merged = computed(() => at.value > STEPS);
const model = (node: number, card: number) =>
  0.8 + (merged.value ? (change(0, card) + change(1, card)) / 2 : (change(node, card) * at.value) / STEPS);

const narrow = useNarrow();
const CELL = computed(() => (narrow.value ? 0.34 : 0.4));
const UP = computed(() => (narrow.value ? 1.5 : 1)); // 手机上拉高，填满画面
const X = (node: number) => (node - 0.5) * (narrow.value ? 3.9 : 4.9);
const drawn = useSpring(() => nodes.flatMap((_, node) => Array.from({ length: CARDS }, (_, card) => model(node, card))), 300);
const sent = useSpring(() => [Number(at.value >= STEPS)], 300);
const solids = computed((): Solid[] => [
  ...nodes.flatMap((name, node): Solid[] => [
    { key: name, x: X(node), z: 0, w: CELL.value * CARDS + 0.2, d: 2, h: 0.2, tone: 0.5 },
    ...Array.from({ length: CARDS }, (_, card): Solid[] => {
      const slab = { x: X(node) + (card - (CARDS - 1) / 2) * CELL.value, z: 0, w: CELL.value - 0.07, d: 1.6 };
      return [
        { ...slab, key: `${name}卡${card}`, y: 0.2, h: 0.95 * UP.value },
        { ...slab, key: `${name}参数${card}`, y: 0.25 + 0.95 * UP.value, h: drawn.value[node * CARDS + card] * UP.value, blue: 1 },
      ];
    }).flat(),
  ]),
  ...[-1, 0, 1].map((n) => ({ key: "改动" + n, x: n * 0.3, z: 0.4, w: 0.2, d: 0.2, h: 0.2 * sent.value[0] })),
]);
const marks = computed((): Mark[] => [
  ...nodes.map((name, node): Mark => ({ key: name, at: [X(node), 0, 1.05], text: `机房${name}`, note: "8 张显卡，一份模型", side: "bottom" })),
  ...(at.value < STEPS ? [] : [{ key: "sent", at: [0, 0.2, 0.4], text: "改动" } as Mark]),
]);
</script>

<template>
  <figure class="lab" style="--tall: 320px; --tall-phone: 240px">
    <strong>两个机房各练各的，怎样还是同一个模型？</strong>
    <p class="result">
      <template v-if="merged">交换改动后，<span>两份模型<b>重新一致</b></span></template>
      <template v-else-if="at">各自练到第 {{ at }} 步，<span>两份模型<b>已经不同</b></span></template>
      <template v-else>开始时，<span>两份模型<b>完全一样</b></span></template>
      <small>{{ merged ? "两边都从共同起点减去平均改动，再开始下一轮。" : at < STEPS ? "机房内的显卡靠高速互联协作，机房之间不通信。" : "练满 30 步，机房之间才传一次压缩过的改动。" }}</small>
    </p>
    <Blocks
      :solids="solids"
      :marks="marks"
      :stage="[narrow ? 7 : 8.5, 2.3 * UP, 2]"
      :yaw="-0.2"
      :pitch="0.34"
      :pad="[8, 8, 46]"
      alt="两个机房各有八张显卡，每张卡上压着一块蓝色的模型参数。练得越久，两边的高低差得越多，交换之后又一样高。"
    />
    <label class="dial">
      <span>这一轮走到哪里</span>
      <input v-model.number="at" v-fill type="range" min="0" :max="STEPS + 1" :aria-valuetext="merged ? '交换之后' : `第 ${at} 步`" />
      <output>{{ merged ? "交换之后" : `第 ${at} 步` }}</output>
    </label>
    <figcaption>下面的方条是显卡，上面的蓝块是它保管的那部分参数，高低是示意，不是实测。实际改动经过对象存储中转。</figcaption>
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
