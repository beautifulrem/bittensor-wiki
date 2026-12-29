<script setup lang="ts">
import { computed, ref } from "vue";
import Blocks from "./Blocks.vue";
import PlayBar from "./PlayBar.vue";
import { useSpring } from "./motion";
import { usePlay } from "./play";
import type { Handle, Mark, Solid } from "./solids";

const TEMPO = 360;
const SECONDS = 10;
const chain = (TEMPO * 12) / 60; // 一轮的分钟数
// 每块铸 1 枚，按默认比例记入四个待发账户。矿工的 147.6 枚到结算时才按评分切开。
const MINERS = { 甲: 57.4, 乙: 90.2 };
const accounts = [
  { key: "miner", name: "矿工", rate: 0.41, x: -2.475 },
  { key: "local", name: "本地", rate: 0.41 - 0.054, x: 0 },
  { key: "root", name: "根网", rate: 0.054, x: 1.65 },
  { key: "owner", name: "子网主", rate: 0.18, x: 3.3, tone: 1 },
];
const BALLOTS = [40, 120, 210, 300]; // 两位验证者给两套机制各交一张，时刻是示意

const root = ref<HTMLElement>();
const { at, playing, seek, toggle } = usePlay(root, () => TEMPO, SECONDS, () => 240);
const block = computed(() => Math.floor(at.value));
const paid = computed(() => block.value >= TEMPO);
const settled = useSpring(() => [Number(paid.value)], 150);

const TALL = 0.0215; // 一枚 alpha 有多高
const LAYERS = 12; // 一层是 30 块攒下的，结算时压成一整块
const LONG = 8.2;
const TILE = LONG / 36;
const APART = 0.825; // 甲乙分开后各离中线多远
const X = (n: number) => (n / TEMPO - 0.5) * LONG;
const column = { z: -0.7, w: 1.4, d: 1.4 };

const solids = computed((): Solid[] => {
  const s = Math.max(0, settled.value[0]);
  const done = paid.value ? { blue: 1 } : { tone: 0.5 };
  const track = Array.from({ length: 36 }, (_, i): Solid => {
    const passed = Math.min(1, Math.max(0, at.value / 10 - i));
    return { key: "t" + i, x: X(i * 10 + 5), z: 1.55, w: TILE - 0.05, d: 0.62, h: 0.06 + 0.24 * passed, ...(passed > 0 && passed < 1 ? { blue: 1 } : { tone: 0.5 }) };
  });
  const piles = accounts.flatMap(({ key, x, rate, tone }): Solid[] => {
    const tall = rate * at.value * TALL;
    if (s > 0.01) {
      if (key !== "miner") return [{ key, x, ...column, h: tall, ...(tone ? { tone } : done) }];
      // 乙那一段从甲的上面挪到旁边，高度不变
      const low = (tall * MINERS.甲) / (MINERS.甲 + MINERS.乙);
      const high = tall - low;
      return [
        { key: "甲", x: x - APART * s, ...column, h: low, ...done },
        { key: "乙", x: x + APART * s, ...column, h: high, y: low * Math.max(0, 1 - s), loose: s < 0.99, ...done },
      ];
    }
    return Array.from({ length: LAYERS }, (_, k) => {
      const thick = (rate * TEMPO * TALL) / LAYERS;
      const h = Math.min(thick - 0.02, tall - k * thick);
      return { key: key + k, x, ...column, h: Math.max(0, h), y: k * thick, tone: tone ?? 0.5 };
    });
  });
  const pads = accounts.map(({ key, x }): Solid => ({ key: "pad" + key, x, z: column.z, w: 1.5, d: 1.5, h: 0.03, tone: 0.5 }));
  const ballots = BALLOTS.map((when, i): Solid => {
    const p = Math.min(1, Math.max(0, (at.value - when) / 24));
    return { key: "b" + i, x: -3.5 + i * 0.68, z: 0.6 + 1.2 * (1 - p), w: 0.56, d: 0.56, h: p && 0.16, y: 1.4 * p * (1 - p) * 2 };
  });
  // 每过 30 块，从时间轴往四个账户各送一小块
  const p = ((at.value * LAYERS) / TEMPO) % 1;
  const parcels = accounts.map(({ key, x, rate, tone }): Solid => {
    const size = 0.55 * Math.cbrt(rate);
    const top = Math.max(0, rate * at.value * TALL - size); // 落在前沿、顶面以下，不挡名字
    return {
      key: "p" + key,
      x: X(at.value) + (x - X(at.value)) * p,
      z: 1.55 + (column.z + 0.75 - 1.55) * p,
      w: size,
      d: size,
      h: p && !paid.value ? size : 0,
      y: 0.4 + (top - 0.4) * p + 1.6 * p * (1 - p),
      tone: tone ?? 0.5,
      loose: true,
    };
  });
  return [...track, ...pads, ...piles, ...ballots, ...parcels];
});
const marks = computed((): Mark[] => {
  const s = settled.value[0];
  const above = (x: number, amount: number, name: string, blue = paid.value): Mark => ({
    key: name,
    at: [x - 0.2, amount * TALL, column.z - 0.7],
    text: block.value ? amount.toFixed(1) : name,
    note: block.value ? name : undefined,
    blue,
  });
  return [
    ...accounts.flatMap(({ key, name, rate, x }) => {
      if (key === "miner" && paid.value)
        return [above(x - APART * s, MINERS.甲, "矿工甲"), above(x + APART * s, MINERS.乙, "矿工乙")];
      return [above(x, rate * block.value, name, paid.value && key !== "owner")];
    }),
    { key: "from", at: [X(0) + 0.5, 0, 1.9], text: "第 1 块", side: "bottom" },
    { key: "to", at: [X(TEMPO) - 0.5, 0, 1.9], text: "第 360 块", side: "bottom" },
  ];
});
const handles = computed((): Handle[] => [
  {
    key: "now",
    at: [X(at.value), 0.34, 1.55],
    along: [LONG / TEMPO, 0, 0],
    value: block.value,
    min: 0,
    max: TEMPO,
    step: 1,
    name: "拖动时间",
    text: `第 ${block.value} 块`,
  },
]);
const arrived = computed(() => BALLOTS.filter((when) => block.value >= when + 24).length);
</script>

<template>
  <figure ref="root" class="lab" style="--tall-phone: 260px">
    <strong>奖励攒了一轮，什么时候到手？</strong>
    <p class="result">
      <template v-if="paid">第 360 块结算，<b>360 枚分到各方名下</b></template>
      <template v-else><span>第 {{ block }} 块，</span><span>攒了 {{ block }} 枚，</span><span>谁也没拿到</span></template>
      <small v-if="paid">矿工的 147.6 枚按评分切开，甲得 57.4，乙得 90.2。</small>
      <small v-else>链上过了 {{ Math.floor((block * 12) / 60) }} 分钟，评分到了 {{ arrived }} 张。</small>
    </p>
    <Blocks
      :solids="solids"
      :marks="marks"
      :handles="handles"
      :stage="[LONG, 3.2, 3.8]"
      :yaw="0.3"
      :pitch="0.42"
      :pad="[16, 40, 26]"
      alt="前排 36 格是一轮的 360 块。后排四摞是待发的 alpha，一层是 30 块攒下的，走到第 360 块才变蓝并分开。矮板是验证者交来的评分。"
      @drag="(_, value) => seek(value)"
    />
    <PlayBar :at="block" :end="TEMPO" :playing="playing" name="走到第几块" :text="`${Math.floor((block * 12) / 60)} 分钟`" @seek="seek" @toggle="toggle" />
    <figcaption>
      播放 {{ SECONDS }} 秒走完链上 {{ chain }} 分钟，快 {{ (chain * 60) / SECONDS }} 倍。一格是 10 块，矮板是验证者交来的评分，到达时刻为示意。排队可能让结算稍晚。金额的算法见下文。
    </figcaption>
  </figure>
</template>

<style scoped>
.result span {
  white-space: nowrap;
}
/* 手机上固定从这里换行，播放时不跳 */
@media (max-width: 720px) {
  .result span:first-child {
    display: block;
  }
}
</style>
