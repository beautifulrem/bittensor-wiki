<script setup lang="ts">
import { computed, ref } from "vue";
import Blocks from "./Blocks.vue";
import { useSpring } from "./motion";
import { useNarrow } from "./narrow";
import type { Mark, Solid } from "./solids";
import { consensus } from "./yuma";

// 正文里的四名验证者：左边缘在哪、质押占比、用了哪份评测、给甲乙打的分
const VOTERS = [
  { name: "A", from: 0, stake: 30, report: "评测一", scores: [0.8, 0.2] },
  { name: "B", from: 30, stake: 25, report: "评测一", scores: [0.8, 0.2] },
  { name: "C", from: 55, stake: 25, report: "评测二", scores: [0.2, 0.8] },
  { name: "D", from: 80, stake: 20, report: "评测三", scores: [0.2, 0.8] },
];
const MINERS = ["甲", "乙"];

const narrow = useNarrow();
const stopped = ref<string[]>([]);
const lit = ref<string>();
const pct = (n: number) => +(n * 100).toFixed(2) + "%";
function count(stopped: string[]) {
  const there = VOTERS.filter(({ name }) => !stopped.includes(name));
  const total = there.reduce((sum, { stake }) => sum + stake, 0);
  if (!total) return { total, half: 50, caps: [0, 0], incentive: [0, 0], high: [0, 0] };
  // 算数的质押从左数到一半，停在哪里
  let left = total / 2;
  const middle = there.find(({ stake }) => (left -= stake) <= 0)!;
  const half = middle.from + middle.stake + left;
  const high = MINERS.map((_, m) => there.reduce((sum, { stake, scores }) => sum + (scores[m] > 0.5 ? stake : 0), 0));
  const votes = MINERS.map((_, m) => there.map(({ scores }) => scores[m]));
  return { total, half, high, ...consensus(votes, there.map(({ stake }) => stake / total)) };
}
const start = count([]).incentive[0];
const now = computed(() => count(stopped.value));
function toggle(name?: string) {
  if (!name) return;
  stopped.value = VOTERS.map((voter) => voter.name).filter((n) => stopped.value.includes(n) !== (n === name));
  lit.value = undefined; // 触屏点过的积木不会自己放下
}

const LONG = 5.7;
const TALL = 1.3; // 1 分的高度，也是 100% 的高度
const X = (stake: number) => (stake / 100) * LONG - 3.1;
const ROW = [0.95, -1.1]; // 甲在前，乙在后
const PRIZE = 3.25;
const drawn = useSpring(() => [now.value.half, ...now.value.caps, ...now.value.incentive, ...VOTERS.map(({ name }) => Number(!stopped.value.includes(name)))], 420);
const solids = computed((): Solid[] => {
  const [half, ...rest] = drawn.value.map((n) => Math.max(0, n));
  const [caps, shares, on] = [rest.slice(0, 2), rest.slice(2, 4), rest.slice(4)];
  return [
    ...ROW.flatMap((z, m) =>
      VOTERS.flatMap(({ name, from, stake, scores }, i): Solid[] => {
        const place = { x: X(from + stake / 2), z, w: (stake / 100) * LONG - 0.06, d: 1.15 };
        const kept = Math.max(0.05, Math.min(scores[m], caps[m]) * on[i] * TALL);
        return [
          { key: `${name} ${m}`, ...place, h: kept, tone: stopped.value.includes(name) ? 0.5 : 0 },
          { key: `${name} ${m} cut`, ...place, y: kept, h: Math.max(0, scores[m] * on[i] * TALL - kept), tone: 1 },
        ];
      }),
    ),
    ...ROW.map((z, m): Solid => ({ key: MINERS[m], x: PRIZE, z, w: 0.75, d: 1.15, h: Math.max(0.05, shares[m] * TALL), tone: 0.5, blue: Number(now.value.total > 0) })),
    ...ROW.map((z, m): Solid => ({ key: "half" + m, x: X(half), z, w: 0.05, d: 1.45, h: now.value.total && 0.92 * TALL, blue: 1 })),
  ];
});
const pointed = computed(() => VOTERS.find(({ name }) => name === lit.value?.[0]));
// 没有票算数时只写名字
const split = (m: number) => (now.value.total ? { text: pct(now.value.incentive[m]), note: MINERS[m] } : { text: MINERS[m] });
const marks = computed((): Mark[] => [
  ...VOTERS.map(({ name, from, stake, report }): Mark => ({
    key: name, at: [X(from + stake / 2), 0, ROW[0] + 0.58], text: narrow.value ? name : `${name} ${stake}%`, note: stopped.value.includes(name) ? "停更" : narrow.value ? stake + "%" : report, side: "bottom",
  })),
  ...ROW.map((z, m): Mark => ({ key: "row" + m, at: [X(0), 0.2, z], text: "给" + MINERS[m], side: "left" })),
  { key: "甲", at: [PRIZE, 0, ROW[0] + 0.58], ...split(0), side: "bottom", blue: true },
  { key: "乙", at: [PRIZE, drawn.value[4] * TALL, ROW[1] - 0.5], ...split(1), blue: true },
  { key: "half", at: [X(drawn.value[0]), 0.92 * TALL, ROW[1] - 0.7], text: now.value.total ? "一半" : "", blue: true },
]);
</script>

<template>
  <figure class="lab">
    <strong>有人停更，甲还能拿到多少矿工预算？</strong>
    <p class="result" aria-live="polite">
      <template v-if="!stopped.length"><span>四人都在，</span>甲分到 <b>{{ pct(start) }}</b></template>
      <template v-else-if="!now.total"><span>四人都停更，</span>没有一张票算数</template>
      <template v-else><span>{{ stopped.join("、") }} 停更，</span>甲从 {{ pct(start) }} {{ now.incentive[0] < start ? "掉到" : "升到" }} <b>{{ pct(now.incentive[0]) }}</b></template>
      <small v-if="pointed">{{ pointed.name }} 用的是{{ pointed.report }}，给甲 {{ pointed.scores[0] }}，给乙 {{ pointed.scores[1] }}。点一下让它{{ stopped.includes(pointed.name) ? "恢复" : "停更" }}。</small>
      <small v-else-if="now.total">
        算数的质押有 {{ now.total }} 份，{{ now.high[0] }} 份给甲 0.8，{{ now.high[1] }} 份给乙 0.8。上限是甲 {{ now.caps[0] }}、乙 {{ now.caps[1] }}。
      </small>
      <small v-else>点一块积木，让它恢复。</small>
    </p>
    <Blocks
      v-model:lit="lit"
      :solids="solids"
      :marks="marks"
      :stage="[7.4, 1.1, 3.4]"
      :yaw="-0.2"
      :pitch="0.62"
      :pad="[12, 26, 40]"
      alt="前排是四名验证者给甲的分，后排是给乙的分，宽度是质押，高度是分数。蓝线立在质押的一半处，超过上限的分画成斜线。右边两根蓝柱是甲和乙分到的矿工预算。"
      @pick="toggle($event?.[0])"
    />
    <div class="choices" role="group" aria-label="让谁停更">
      <button v-for="{ name } in VOTERS" :key="name" type="button" :aria-pressed="stopped.includes(name)" @click="toggle(name)">{{ name }} 停更</button>
    </div>
    <figcaption>宽度是质押，高度是分数。蓝线立在一半处，压着谁，谁的分就是上限，斜线是削掉的。</figcaption>
  </figure>
</template>

<style scoped>
.vp-doc figure.lab {
  --tall: 370px;
  --tall-phone: 225px;
}
@media (max-width: 720px) {
  .result span {
    display: block;
  }
}
</style>
