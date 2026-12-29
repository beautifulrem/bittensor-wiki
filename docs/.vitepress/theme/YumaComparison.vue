<script setup lang="ts">
import { computed, ref } from "vue";
import Blocks from "./Blocks.vue";
import Dial from "./Dial.vue";
import { useSpring } from "./motion";
import { useNarrow } from "./narrow";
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
    ? "丙持有的质押未满半数，给矿工 A 的 0.9 分被截断至 0.2。"
    : stake.value > 50
      ? "丙单方质押过半，0.9 分全额保留；甲、乙给矿工 B 的 0.8 分反被截断至 0.1。"
      : "丙恰好占 50%，丙的 0.9 分与甲、乙的 0.8 分同时保留。",
);

// 左右是丙的质押，高度是丙的分红。前排 Yuma 2，后排 Yuma 3，最前面一条是质押本身。
const narrow = useNarrow(); // 窄屏把墙收短，图才占得满
const long = computed(() => (narrow.value ? 5.6 : 13));
const TALL = 4.6;
const ROWS = [0.45, -1.75];
const FRONT = 2.4;
const FULL = MOST + 1; // 甲和丙合计
const bin = computed(() => (narrow.value ? 5 : 2.5)); // 墙上每块管这么多质押，50 正好落在两块的缝上
const HALF = 2; // 当前这根柱子左右各占多少质押
const X = (n: number) => (n / FULL - 0.5) * long.value;
const drawn = useSpring(() => [stake.value, ...now.value.shares], 800);
const walls = computed(() =>
  Array.from({ length: FULL / bin.value }, (_, i) => ({ from: i * bin.value, ...pay((i + 0.5) * bin.value) })),
);
const solids = computed((): Solid[] => {
  const [at, ...heights] = drawn.value;
  const block = (key: string, from: number, to: number, look: Pick<Solid, "z" | "d" | "h"> & Partial<Solid>): Solid => ({
    key, x: X((from + to) / 2), w: X(to) - X(from) - 0.03, ...look,
  });
  const strip = { z: FRONT, d: 1, h: 0.42 };
  return [
    block("mine", 0, at, strip),
    block("other", at, FULL, { ...strip, tone: 0.5 }),
    { key: "half", x: X(50), z: FRONT, w: 0.08, d: 1.3, h: 0.75 },
    ...ROWS.flatMap((z, row) => [
      // 柱子站到哪里，墙就在哪里让开
      ...walls.value.flatMap(({ from, shares }) => {
        const look = { z, d: 1.5, h: shares[row] * TALL, tone: 0.5 };
        return [
          block(`${row}-${from}`, from, Math.min(from + bin.value, at - HALF), look),
          block(`${row}+${from}`, Math.max(from, at + HALF), from + bin.value, look),
        ].filter(({ w }) => w > 0.02);
      }),
      block("now" + row, at - HALF, at + HALF, { z: z + 0.05, d: 1.7, h: heights[row] * TALL, blue: 1 }),
    ]),
  ];
});
const marks = computed((): Mark[] => {
  const [at, ...heights] = drawn.value;
  const apart = stake.value < (narrow.value ? 38 : 47) || stake.value > 58; // 柱子走近时，崖边的字让开
  return [
    ...ROWS.flatMap((z, row): Mark[] => [
      { key: "name" + row, at: [X(0), walls.value[0].shares[row] * TALL, z], text: `Yuma ${row + 2}`, side: "left" },
      { key: "pay" + row, at: [X(at), heights[row] * TALL, z], text: percent(now.value.shares[row]), blue: true },
    ]),
    ...(apart
      ? [{ key: "cliff", at: [X(50), around[2].shares[1] * TALL + 0.1, ROWS[1]] as Mark["at"], text: "跨过半数", note: `增 ${jump(1)} 个百分点`, side: "left" as const }]
      : []),
    // 不到 5% 时把手盖住了这一头，不写名字
    { key: "mine", at: [X(0), 0.2, FRONT], text: stake.value < 5 ? "" : "丙", side: "left" },
    { key: "rest", at: [X(FULL), 0.2, FRONT], text: stake.value > FULL - 5 ? "" : narrow.value ? "甲" : `甲 ${(FULL - stake.value).toFixed(1)}%`, side: "right" },
    { key: "half", at: [X(50), 0, FRONT + 0.5], text: "50%", side: "bottom" },
  ];
});
const handles = computed((): Handle[] => [
  {
    key: "stake",
    at: [X(drawn.value[0]), 0.5, FRONT],
    along: [long.value / FULL, 0, 0],
    value: stake.value,
    min: 1,
    max: MOST,
    step: 0.1,
    name: "拖动丙的质押",
    text: spoken.value,
  },
]);
const lit = ref<string>();
// 点墙上的一块，柱子就走到那里
function walk(key = "") {
  const from = key.match(/^\d[-+](.+)/)?.[1];
  if (from) stake.value = +(+from + bin.value / 2).toFixed(1);
}
</script>

<template>
  <figure class="lab" style="--tall-phone: 250px">
    <strong>验证者质押跨过 50% 阈值时的两代 Yuma 首轮分红差异</strong>
    <p class="result">
      <span>丙占 {{ stake }}% 质押，</span><span @pointerenter="lit = 'now0'" @pointerleave="lit = undefined">Yuma 2 分得 <b>{{ percent(now.shares[0]) }}</b>，</span
      ><span @pointerenter="lit = 'now1'" @pointerleave="lit = undefined">Yuma 3 分得 <b>{{ percent(now.shares[1]) }}</b></span>
      <small>{{ why }}</small>
    </p>
    <Blocks
      v-model:lit="lit"
      :solids="solids"
      :marks="marks"
      :handles="handles"
      :stage="[long, 3.3, 6]"
      :yaw="-0.55"
      :pitch="0.42"
      :pad="[narrow ? 34 : 60, 20, 24]"
      alt="两排按质押比例排列的分红柱体，横轴为丙的质押占比，柱高为丙的首轮分红占比，两排均在 50% 处阶跃上升。"
      @drag="(_, value) => (stake = value)"
      @pick="walk"
    />
    <Dial v-model="stake" name="丙的质押" :min="1" :max="MOST" :step="0.1" :text="stake.toFixed(1) + '%'" :spoken="spoken" />
    <div class="choices" role="group" aria-label="半数前后">
      <button v-for="edge in around" :key="edge.stake" type="button" :aria-pressed="stake === edge.stake" @click="stake = edge.stake">
        {{ edge.stake }}%
      </button>
    </div>
    <p class="formula">
      质押由 49.9% 升至 50.1% 时，Yuma 2 首轮分红增加 {{ jump(0) }} 个百分点，Yuma 3 增加 {{ jump(1) }} 个百分点。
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
      保持评分矩阵不变，乙固定占 30% 质押，甲让出的份额全部转归丙（自稳态历史 50 / 30 / 20 迁移后的首个结算轮，β = 100%）。<a
        href="/mechanisms/yuma-2/">Yuma 2</a> 先乘质押再平滑历史份额，<a href="/mechanisms/yuma-3/">Yuma 3</a> 先平滑评分再乘当轮质押。
    </figcaption>
  </figure>
</template>
