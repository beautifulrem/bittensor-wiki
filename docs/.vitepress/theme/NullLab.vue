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
    <strong>Null 共识下最高质押单票决选与空权重回退均分</strong>
    <p class="result">
      质押 100 对 {{ stake }}，UID {{ chosen }} 当选
      <small v-if="empty">当选席位未提交有效权重，四个注册 UID 各均分约 125,000 rao；另一席验证者的权重不会替补生效。</small>
      <small v-else>约 500,000 rao 矿工激励全额划归当选席位指向的 <b>UID {{ chosen + 2 }}</b>{{ stake === 100 ? "；质押相等时编号较小者当选。" : "；验证者分红仍按精细质押比例切分。" }}</small>
    </p>
    <Blocks
      :solids="solids"
      :marks="marks"
      :handles="handles"
      :stage="[group * 2 + 0.4, TALL, DEEP]"
      :yaw="-0.24"
      :pitch="0.36"
      :pad="[8, 24, 42]"
      alt="左右两组柱体分别对应两席验证者，每组依次展示其质押额、分红占比、所投权重与对应矿工所得激励；仅质押更高一席的权重生效。"
      @drag="(_, value) => (stake = value)"
    />
    <div class="choices" role="group" aria-label="当选者的权重行">
      <button type="button" :aria-pressed="!empty" @click="empty = false">当选席位含有效权重</button>
      <button type="button" :aria-pressed="empty" @click="empty = true">当选席位无有效权重</button>
    </div>
    <figcaption>蓝色表示链上实际生效的结算结果，灰色表示未采纳的权重。图示将分红总额与矿工预算等高对齐，数值取自 v602 单元测试近似值（单位 rao）。</figcaption>
  </figure>
</template>
