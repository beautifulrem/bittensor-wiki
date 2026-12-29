<script setup lang="ts">
import { computed, ref } from "vue";
import Blocks from "./Blocks.vue";
import Dial from "./Dial.vue";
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
  ...(at.value < STEPS ? [] : [{ key: "sent", at: [0, 0.2, 0.4], text: "伪梯度" } as Mark]),
]);
</script>

<template>
  <figure class="lab" style="--tall: 320px; --tall-phone: 240px">
    <strong>分布式训练节点的本地多步更新与跨机房伪梯度同步</strong>
    <p class="result">
      <template v-if="merged">伪梯度聚合后，<span>两份模型权重<b>重新对齐</b></span></template>
      <template v-else-if="at">本地更新第 {{ at }} 步，<span>两份模型权重<b>各自偏离起点</b></span></template>
      <template v-else>轮次起点，<span>两份模型权重<b>完全一致</b></span></template>
      <small>{{ merged ? "两侧节点从共同起点减去聚合后的平均伪梯度，进入下一轮本地训练。" : at < STEPS ? "机房内部多卡通过高速互联并行计算，跨机房节点间暂不通信。" : "满 30 步本地更新后，各机房上传一次稀疏压缩伪梯度。" }}</small>
    </p>
    <Blocks
      :solids="solids"
      :marks="marks"
      :stage="[narrow ? 7 : 8.5, 2.3 * UP, 2]"
      :yaw="-0.2"
      :pitch="0.34"
      :pad="[8, 8, 46]"
      alt="两侧机房各设八张显卡，上方蓝色柱高代表各卡分片的参数偏移幅值；本地步数越多两侧偏差越大，伪梯度聚合同步后重新恢复一致。"
    />
    <Dial v-model="at" name="本轮训练步数" :max="STEPS + 1" :text="merged ? '聚合同步后' : `第 ${at} 步`" />
    <figcaption>基座横条代表 GPU 卡，顶部蓝块代表该卡分片持有的参数偏移幅值（高度为示意）；跨机房伪梯度实际经对象存储中转。</figcaption>
  </figure>
</template>
