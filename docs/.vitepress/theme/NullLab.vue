<script setup lang="ts">
import { computed, ref } from "vue";
import Blocks from "./Blocks.vue";
import { useSpring } from "./motion";
import { useNarrow } from "./narrow";
import type { Handle, Mark, Solid } from "./solids";

const POT = 500_000; // 矿工预算
const stake = ref(99); // UID 1 的质押，UID 0 固定是 100
const empty = ref(false); // 当选者那一行没有有效票
const chosen = computed(() => Number(stake.value > 100)); // 相等时编号小的当选
const share = computed(() => stake.value / (100 + stake.value));
const pays = computed(() => [0, 1, 2, 3].map((uid) => (empty.value ? POT / 4 : uid === chosen.value + 2 ? POT : 0)));
const num = (n: number) => n.toLocaleString("en-US");

// 每一组从左到右：质押、分红、投出的票、收到票的矿工
const TALL = 2.3; // 一份预算有多高，两份预算画成一样
const narrow = useNarrow();
const wide = computed(() => (narrow.value ? 0.8 : 1.05));
const long = computed(() => (narrow.value ? 0.45 : 0.85));
const DEEP = 1.3;
const group = computed(() => wide.value * 3 + 0.1 + long.value);
const X = (side: number, part: number) =>
  (side ? 0.2 : -0.2 - group.value) + wide.value * (part + 0.5) + part * 0.05 + (part === 2 ? long.value : 0);
const rise = (n: number) => (n / 200) * TALL;
const moved = useSpring(() => [stake.value, share.value], 800);
const flip = useSpring(() => [chosen.value, Number(empty.value), ...pays.value.map((n) => n / POT)], 380);
const solids = computed((): Solid[] => {
  const [much, part] = moved.value;
  const [won, blank, ...paid] = flip.value;
  return [0, 1].flatMap((side): Solid[] => {
    const on = (side ? won : 1 - won) * (1 - blank);
    const dividend = (side ? part : 1 - part) * TALL;
    const base = { z: 0, w: wide.value, d: DEEP };
    return [
      { ...base, key: "stake" + side, x: X(side, 0), h: rise(side ? much : 100) },
      { ...base, key: "dividend" + side, x: X(side, 1), h: dividend, blue: 1 },
      { ...base, key: "own" + side, x: X(side, 1), h: paid[side] * TALL, y: dividend + 0.05, blue: 1 },
      { key: "vote" + side, x: X(side, 1.5) + long.value / 2, z: 0, w: long.value - 0.05, d: 0.8, h: 0.34, tone: 0.5 * (1 - on) },
      { ...base, key: "miner" + side, x: X(side, 2), h: 0.12, tone: 0.5 },
      { ...base, key: "pay" + side, x: X(side, 2), h: paid[side + 2] * TALL, y: 0.12, blue: 1 },
    ];
  });
});
const marks = computed((): Mark[] =>
  [0, 1].flatMap((side): Mark[] => {
    const [much, part] = moved.value;
    const mine = side ? part : 1 - part;
    const own = flip.value[2 + side];
    const aside = narrow.value && side ? 0.25 * flip.value[1] : 0; // 窄屏上避开左边叠高的分红
    return [
      { key: "s" + side, at: [X(side, 0), 0, DEEP / 2], text: "UID " + side, note: "质押", side: "bottom" },
      { key: "d" + side, at: [X(side, 1), 0, DEEP / 2], text: "分红", side: "bottom" },
      { key: "n" + side, at: [X(side, 1), (mine * TALL) / 2, DEEP / 2], text: (mine * 100).toFixed(1) + "%", side: "on", pale: true },
      { key: "m" + side, at: [X(side, 2), 0, DEEP / 2], text: `UID ${side + 2}`, note: "矿工", side: "bottom" },
      { key: "p" + side, at: [X(side, 2) + aside, 0.12 + flip.value[4 + side] * TALL, -DEEP / 2], text: num(pays.value[side + 2]), blue: pays.value[side + 2] > 0 },
      ...(chosen.value === side ? [{ key: "won", at: [X(side, 0), rise(side ? much : 100), -DEEP / 2] as Mark["at"], text: "当选" }] : []),
      ...(empty.value && !narrow.value ? [{ key: "o" + side, at: [X(side, 1), (mine + own) * TALL, -DEEP / 2] as Mark["at"], text: num(POT / 4), blue: true }] : []),
    ];
  }),
);
const handles = computed((): Handle[] => [
  {
    key: "stake",
    at: [X(1, 0), rise(moved.value[0]), DEEP / 2],
    along: [0, TALL / 200, 0],
    value: stake.value,
    min: 40,
    max: 160,
    step: 1,
    name: "拖动 UID 1 的质押，UID 0 是 100",
    text: `${stake.value}，UID ${chosen.value} 当选`,
  },
]);
</script>

<template>
  <figure class="lab" style="--tall: 350px; --tall-phone: 250px">
    <strong>质押多一点，矿工奖励会变多少？</strong>
    <p class="result">
      质押 100 对 {{ stake }}，UID {{ chosen }} 当选
      <small v-if="empty">当选者没有有效票，四个 UID 各得约 125,000。另一位的票不会顶上。</small>
      <small v-else>约 500,000 的矿工奖励全归它投的 <b>UID {{ chosen + 2 }}</b>{{ stake === 100 ? "。一样多时，编号小的当选。" : "。分红仍按质押比例分。" }}</small>
    </p>
    <Blocks
      :solids="solids"
      :marks="marks"
      :handles="handles"
      :stage="[group * 2 + 0.4, TALL, DEEP]"
      :yaw="-0.24"
      :pitch="0.36"
      :pad="[8, 24, 42]"
      alt="左右两组积木。每组依次是一位验证者的质押、它的分红、它投出的票和收到这张票的矿工。只有质押较高的一组，矿工才有奖励。"
      @drag="(_, value) => (stake = value)"
    />
    <div class="choices" role="group" aria-label="当选者的权重行">
      <button type="button" :aria-pressed="!empty" @click="empty = false">当选者投了票</button>
      <button type="button" :aria-pressed="empty" @click="empty = true">当选者没有有效票</button>
    </div>
    <figcaption>蓝色是链上分出来的，灰色的票没有生效。全部分红和全部矿工奖励画成一样高。金额是 v602 测试里的近似值。</figcaption>
  </figure>
</template>
