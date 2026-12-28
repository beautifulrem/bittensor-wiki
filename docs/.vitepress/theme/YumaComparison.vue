<script setup lang="ts">
import { computed, onMounted, ref } from "vue";
import Blocks from "./Blocks.vue";
import { useSpring } from "./motion";
import type { Handle, Mark, Solid } from "./solids";
import { settle } from "./yuma";

// 同一张评分表从历史质押 50 / 30 / 20 移到新分布后的第一轮。
const pay = (stake: number) => {
  const { classic, modern, capA, capB } = settle(stake, true, 1, 1);
  return { stake, shares: [classic[2], modern[2]], capA, capB };
};
const MOST = 69;
const around = [49.9, 50, 50.1].map(pay);
const stake = ref(45);
const now = computed(() => pay(stake.value));
const percent = (n: number) => (n * 100).toFixed(2) + "%";
const spoken = computed(() => `质押 ${stake.value}%，Yuma 2 分 ${percent(now.value.shares[0])}，Yuma 3 分 ${percent(now.value.shares[1])}`);
const jump = (row: number) => ((around[2].shares[row] - around[0].shares[row]) * 100).toFixed(2);
const why = computed(() =>
  stake.value < 50
    ? "支持丙的质押不到一半，丙给矿工 A 的 0.9 分被削到 0.2。"
    : stake.value > 50
      ? "丙一人过半，0.9 分全数保留。甲乙给 B 的 0.8 分反被削到 0.1。"
      : "刚好一半，丙的 0.9 分和甲乙的 0.8 分都保留。",
);

// 左右是丙的质押，高度是丙的分红。前排 Yuma 2，后排 Yuma 3，最前面一条是质押本身。
const long = ref(13);
const TALL = 4.9;
const ROWS = [0.5, -1.4];
const FRONT = 2.2;
const X = (n: number) => (n / (MOST + 1) - 0.5) * long.value;
onMounted(() => innerWidth < 720 && (long.value = 7.4)); // 窄屏把墙收短，图才占得满
const drawn = useSpring(() => [stake.value, ...now.value.shares], 800);
const walls = Array.from({ length: MOST }, (_, i) => pay(i + 1));
const solids = computed((): Solid[] => {
  const [at, ...heights] = drawn.value;
  const one = long.value / (MOST + 1);
  const wide = 1.1; // 当前这一根加粗，盖住左右几根
  const strip = (key: string, from: number, to: number, look: Partial<Solid>): Solid => ({
    key, x: X((from + to) / 2), z: FRONT, w: (to - from) * one, d: 1, h: 0.42, ...look,
  });
  return [
    strip("mine", 0, at, {}),
    strip("other", at, MOST + 1, { tone: 0.5 }),
    { key: "half", x: X(50), z: FRONT, w: 0.06, d: 1.3, h: 0.7 },
    ...ROWS.flatMap((z, row) => [
      ...walls
        .filter((wall) => Math.abs(wall.stake - at) * one > wide / 2)
        .map((wall) => ({
          key: `${row}-${wall.stake}`, x: X(wall.stake), z, w: one, d: 1.4, h: wall.shares[row] * TALL, tone: 0.5,
        })),
      { key: "now" + row, x: X(at), z: z + 0.1, w: wide, d: 1.6, h: heights[row] * TALL, blue: 1 },
    ]),
  ];
});
const marks = computed((): Mark[] => {
  const [at, ...heights] = drawn.value;
  return [
    ...ROWS.map((z, row) => ({
      key: "pay" + row,
      at: [X(at) - 0.55, heights[row] * TALL + 0.2, z + 0.4] as Mark["at"],
      text: `Yuma ${row + 2}　${percent(now.value.shares[row])}`,
      side: "left" as const,
    })),
    { key: "mine", at: [X(0), 0.2, FRONT], text: "丙", side: "left" },
    { key: "rest", at: [X(MOST + 1), 0.2, FRONT], text: "甲", side: "right" },
    { key: "half", at: [X(50), 0, FRONT + 0.5], text: "50%", side: "bottom" },
  ];
});
const handles = computed((): Handle[] => [
  {
    key: "stake",
    at: [X(drawn.value[0]), 0.5, FRONT],
    along: [long.value / (MOST + 1), 0, 0],
    value: stake.value,
    min: 1,
    max: MOST,
    step: 0.1,
    name: "拖动丙的质押",
    text: spoken.value,
  },
]);
const lit = ref<string>();
</script>

<template>
  <figure class="lab">
    <strong>质押过半，分红怎么变？</strong>
    <p class="result">
      <span>丙占 {{ stake }}% 质押，</span><span>Yuma 2 分给 <b>{{ percent(now.shares[0]) }}</b>，</span
      ><span>Yuma 3 分给 <b>{{ percent(now.shares[1]) }}</b></span>
      <small>{{ why }}</small>
    </p>
    <Blocks
      v-model:lit="lit"
      :solids="solids"
      :marks="marks"
      :handles="handles"
      :stage="[long, 3, 5.6]"
      :yaw="-0.3"
      :pitch="0.42"
      :pad="[22, 0, 26]"
      alt="两道由积木组成的墙，左右是丙的质押，高度是丙的分红。两道墙都在 50% 处突然升高。"
      @drag="(_, value) => (stake = value)"
    />
    <label class="dial">
      <span>丙的质押</span>
      <input v-model.number="stake" v-fill type="range" min="1" :max="MOST" step="0.1" :aria-valuetext="spoken" />
      <output>{{ stake.toFixed(1) }}%</output>
    </label>
    <div class="choices" role="group" aria-label="半数前后">
      <button v-for="edge in around" :key="edge.stake" type="button" :aria-pressed="stake === edge.stake" @click="stake = edge.stake">
        {{ edge.stake }}%
      </button>
    </div>
    <p class="formula">
      从 49.9% 到 50.1%，Yuma 2 多分 {{ jump(0) }} 个百分点，Yuma 3 多分 {{ jump(1) }} 个。
    </p>
    <details>
      <summary>半数前后逐项对照</summary>
      <table>
        <thead>
          <tr><th>丙的质押</th><th>A 的上限</th><th>B 的上限</th><th>Yuma 2</th><th>Yuma 3</th></tr>
        </thead>
        <tbody>
          <tr v-for="{ stake: n, capA, capB, shares } in around" :key="n">
            <td>{{ n }}%</td><td>{{ capA }}</td><td>{{ capB }}</td><td>{{ percent(shares[0]) }}</td><td>{{ percent(shares[1]) }}</td>
          </tr>
        </tbody>
      </table>
    </details>
    <figcaption>
      评分不变，乙固定 30%，甲让出的质押全部归丙。原比例 50 / 30 / 20，这里是调整后的第一轮，β = 100%。<a
        href="/mechanisms/yuma-2/">Yuma 2</a> 先乘质押再记份额，<a href="/mechanisms/yuma-3/">Yuma 3</a> 先记评分再乘质押。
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
