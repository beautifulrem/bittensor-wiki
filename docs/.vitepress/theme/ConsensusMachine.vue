<script setup lang="ts">
import { computed, ref } from "vue";
import type { Vector } from "./board";
import Blocks from "./Blocks.vue";
import { useSpring } from "./motion";
import { useNarrow } from "./narrow";
import type { Handle, Mark, Solid } from "./solids";
import { consensus } from "./yuma";

const VALIDATORS = [..."甲乙丙丁"];
const MINERS = [..."ABCDE"];
const HONEST = [0.3, 0.25, 0.2, 0.15, 0.1]; // 照实打分时四个人意见一致
const OTHER_STAKE = [30, 28, 24];
const MINER_BUDGET = 147.6; // 每个 tempo 发 360 枚 alpha，矿工分 41%。
const E = 4; // 出钱买票的矿工

const narrow = useNarrow();
const bribed = ref([false, false, false, true]);
const percent = ref(38); // 丁的质押，另外三人按原比例分剩下的
const bid = ref(100); // 被买通的人给 E 打多少分

function run(on: boolean[]) {
  const stake = [...OTHER_STAKE.map((n) => (n * (100 - percent.value)) / 8200), percent.value / 100];
  const share = bid.value / 100;
  const ballots = on.map((sold) =>
    sold ? HONEST.map((n, j) => (j === E ? share : (n * (1 - share)) / (1 - HONEST[E]))) : HONEST,
  );
  const scores = MINERS.map((_, j) => ballots.map((row) => row[j]));
  return { stake, scores, ...consensus(scores, stake) };
}
const honest = computed(() => run(bribed.value.map(() => false)).incentive[E]);
const state = computed(() => run(bribed.value));
const bought = computed(() => state.value.stake.reduce((n, own, i) => n + (bribed.value[i] ? own : 0), 0));
const share = (n: number) => (n * 100).toFixed(1) + "%";
const whole = (n: number) => Math.round(n * 100) + "%";
const half = computed(() => Math.abs(bought.value - 0.5) < 1e-6);
// 49.95% 和 50.2% 都会写成 50%，结果却差很远
const amount = computed(() => {
  const text = " " + whole(bought.value);
  if (text !== " 50%" || half.value) return text;
  return (bought.value < 0.5 ? "不到" : "刚过") + text;
});
const reason = computed(() => {
  const cap = state.value.caps[E];
  if (!bought.value) return "四个人照实打分，没有分数被削掉。点一块积木或一个名字，买通他。";
  if (bid.value === 10) return "被买通的人也给 E 打 10%，和照实打分一样。";
  if (bid.value / 100 > cap)
    return `被买通的人给 E 打 ${bid.value}%，共识只认 ${whole(cap)}，斜线部分作废。支持的质押够到一半才算数。`;
  if (half.value)
    return `支持的质押刚好一半，${bid.value}% 算数，但另一半仍给 E 打 10%，所以 E 只分到 ${share(state.value.incentive[E])}。`;
  return `支持的质押过了一半，${bid.value}% 全部算数。一个 tempo 多拿 ${(MINER_BUDGET * (state.value.incentive[E] - honest.value)).toFixed(1)} 枚 alpha。`;
});

// 一张评分表：每列一名矿工，每行一名验证者。每行垫一块灰板，厚度是质押，黑块的高度是分数，被买通的行排到最后面。
// 每列一把蓝色的刀停在共识高度，前排蓝块是这名矿工分到的奖励。灰板左边空出一截，放丁的把手。
const TALL = 3.3;
const DEEP = 4.8; // 四行合起来的厚度，也就是全部质押
const BACK = -3.4;
const FRONT = BACK + DEEP;
const MID = BACK + DEEP / 2;
const PAID = FRONT + 0.95; // 前排奖励
const PLATE = 0.14; // 灰板的高度
const WIDE = 1.16;
const X = (j: number) => (j - 1.6) * 1.3;
const SIDE = X(E) + WIDE / 2;
const EDGE = X(0) - WIDE / 2 - 1.1;
const drawn = useSpring(() => {
  const { stake, scores, caps, incentive } = state.value;
  const order = [3, 2, 1, 0].sort((a, b) => Number(bribed.value[b]) - Number(bribed.value[a]));
  const start = stake.map((_, i) => order.slice(0, order.indexOf(i)).reduce((n, m) => n + stake[m], 0));
  return [...caps, ...incentive, ...stake, ...start, ...scores.flat()];
}, 420);
const shape = computed(() => {
  const at = drawn.value.map((n) => Math.max(0, n));
  return {
    caps: at.slice(0, 5).map((n) => n * TALL),
    rewards: at.slice(5, 10).map((n) => n * TALL),
    rows: VALIDATORS.map((_, i) => ({ z: BACK + (at[14 + i] + at[10 + i] / 2) * DEEP, d: at[10 + i] * DEEP })),
    tall: MINERS.map((_, j) => at.slice(18 + j * 4, 22 + j * 4).map((n) => n * TALL)),
  };
});

const solids = computed(() => {
  const { caps, rewards, rows, tall } = shape.value;
  return [
    ...rows.map(({ z, d }, i): Solid => ({ key: "p" + i, x: (EDGE + SIDE) / 2, z, w: SIDE - EDGE, d: Math.max(0.02, d - 0.06), h: PLATE, tone: 0.5 })),
    ...MINERS.flatMap((_, j) => [
      ...rows.flatMap(({ z, d }, i): Solid[] => {
        const over = Math.max(0, tall[j][i] - caps[j]);
        const slid = Math.min(1, over / 0.6); // 削得多的滑开得远
        const size = { x: X(j), w: WIDE, d: Math.max(0.02, d - 0.06) };
        return [
          { key: `v${i}-${j}`, z, ...size, h: Math.min(tall[j][i], caps[j]), y: PLATE },
          { key: `c${i}-${j}`, z: z - 0.3 * slid, ...size, h: over, y: PLATE + caps[j] + 0.16 * slid, tone: 1 },
        ];
      }),
      { key: "front" + j, x: X(j) + 0.03, z: FRONT + 0.04, w: WIDE + 0.06, d: 0.08, h: 0.08, y: PLATE + caps[j] - 0.04, blue: 1 },
      { key: "side" + j, x: X(j) + WIDE / 2 + 0.03, z: MID, w: 0.06, d: DEEP, h: 0.08, y: PLATE + caps[j] - 0.04, blue: 1 },
      { key: "e" + j, x: X(j), z: PAID, w: WIDE, d: 1.2, h: PLATE, tone: 0.5 },
      { key: "r" + j, x: X(j), z: PAID, w: WIDE, d: 1.2, h: rewards[j], y: PLATE, blue: 1 },
    ]),
    { key: "half", x: (EDGE + SIDE + 0.6) / 2, z: MID, w: SIDE + 0.6 - EDGE, d: 0.09, h: PLATE + 0.09 },
  ];
});

const lit = ref<string>();
const marks = computed((): Mark[] => {
  const { caps, rows, tall } = shape.value;
  const { incentive, stake, scores, caps: cap } = state.value;
  const [, i, j] = lit.value?.match(/^[vc](\d)-(\d)/)?.map(Number) ?? [];
  return [
    ...MINERS.map((name, j): Mark => ({
      key: "m" + j,
      at: [X(j), 0, PAID + 0.6],
      text: name,
      note: share(incentive[j]),
      side: "bottom",
      blue: j === E,
    })),
    // 太薄的行挤不下字，按钮里也有
    ...VALIDATORS.flatMap((name, i): Mark[] =>
      stake[i] < (narrow.value ? 0.22 : 0.1) ? [] : [{ key: "n" + i, at: [EDGE, 0, rows[i].z], text: `${name} ${whole(stake[i])}`, side: "left" }],
    ),
    { key: "half", at: [SIDE + 0.6, 0, MID], text: narrow.value ? "一半" : "一半质押", side: "right" },
    { key: "cap", at: [SIDE + 0.12, PLATE + caps[E], FRONT], text: "共识", note: whole(cap[E]), side: "right", blue: true },
    ...(i === undefined
      ? []
      : [{ key: "vote", at: [X(j), PLATE + tall[j][i] + (j === E ? 0.45 : 0.1), rows[i].z] as Vector, text: `${VALIDATORS[i]}给 ${MINERS[j]} 打 ${whole(scores[j][i])}` }]),
  ];
});
const handles = computed((): Handle[] => {
  const { rows, tall } = shape.value;
  const first = bribed.value.indexOf(true);
  const list: Handle[] = [];
  if (bribed.value[3])
    list.push({
      key: "stake",
      at: [EDGE + 0.6, PLATE, rows[3].z + rows[3].d / 2],
      along: [0, 0, DEEP / 100],
      value: percent.value,
      min: 5,
      max: 60,
      step: 1,
      name: "丁的质押",
      text: percent.value + "%",
    });
  if (first >= 0)
    list.push({
      key: "bid",
      at: [X(E), PLATE + tall[E][first], rows[first].z + rows[first].d / 2],
      along: [0, TALL / 100, 0],
      value: bid.value,
      min: 10,
      max: 100,
      step: 1,
      name: "给 E 打的分",
      text: bid.value + "%",
    });
  return list;
});
const pull = (key: string, value: number) => ((key === "stake" ? percent : bid).value = value);

function toggle(i: number) {
  bribed.value = bribed.value.map((on, n) => (n === i ? !on : on));
}
function pick(key?: string) {
  if (/^[vc]/.test(key ?? "")) toggle(+key![1]);
  lit.value = undefined;
}
</script>

<template>
  <section class="machine band" aria-labelledby="machine-title">
    <header>
      <h2 id="machine-title">矿工 E 想买票，要买多少才有用？</h2>
      <p class="result" aria-live="polite">
        <template v-if="bought">买通{{ amount }} 的质押，<br />E 从 {{ share(honest) }} 变成 </template>
        <template v-else>没人被买通，<br />E 分到 </template>
        <b>{{ share(state.incentive[E]) }}</b>
      </p>
      <p>{{ reason }}</p>
    </header>
    <Blocks
      v-model:lit="lit"
      class="scene"
      :solids="solids"
      :marks="marks"
      :handles="handles"
      :stage="[7.8, TALL, 6.8]"
      :yaw="0.34"
      :pitch="narrow ? 0.72 : 0.56"
      :pad="narrow ? [20, 16, 40] : [56, 16, 44]"
      alt="四行是验证者，五列是矿工。每行的厚度是质押，黑块的高度是分数，高出共识的部分被削掉。前排蓝色是五名矿工的奖励占比。"
      @drag="pull"
      @pick="pick"
    />
    <div class="desk">
      <fieldset>
        <legend>买通谁</legend>
        <button
          v-for="(name, i) in VALIDATORS"
          :key="name"
          type="button"
          :aria-pressed="bribed[i]"
          @click="toggle(i)"
          @pointerenter="lit = `v${i}-${E}`"
          @pointerleave="lit = undefined"
        >
          {{ name }} <small>{{ whole(state.stake[i]) }}</small>
        </button>
      </fieldset>
      <label>
        <span>丁的质押 <output>{{ percent }}%</output></span>
        <input v-model.number="percent" v-fill type="range" min="5" max="60" />
      </label>
      <label>
        <span>给 E 打的分 <output>{{ bid }}%</output></span>
        <input v-model.number="bid" v-fill type="range" min="10" max="100" :disabled="!bought" />
      </label>
    </div>
  </section>
</template>

<style scoped>
.machine {
  --behind: var(--ground);
  --tall: clamp(440px, 42vw, 600px);
  --tall-phone: 330px;
  display: grid;
  grid-template: 1fr 1fr / minmax(0, 0.8fr) minmax(0, 1.4fr);
  gap: 24px clamp(24px, 4vw, 64px);
  font-variant-numeric: tabular-nums;
}
header {
  align-self: end;
}
.scene {
  grid-area: 1 / 2 / 3;
  margin-right: -48px;
}
/* 影子到边上淡出，不留硬边 */
.scene :deep(canvas) {
  mask: linear-gradient(to left, transparent, #000 48px) intersect, linear-gradient(to top, transparent, #000 32px);
}
.VPHome .vp-doc header h2 {
  margin: 0 0 10px;
}
header p {
  margin: 0;
  line-height: 1.65;
  text-wrap: pretty;
}
.desk {
  display: grid;
  align-content: start;
  gap: 12px;
}
fieldset {
  display: flex;
  margin: 0;
  padding: 0;
  border: 0;
}
legend,
label > span {
  display: block;
  margin-bottom: 6px;
  font-size: 14px;
}
output {
  font-weight: 650;
}
fieldset button {
  height: 44px;
  padding-inline: 14px;
  margin-left: -1px;
  border: 1px solid var(--ink);
  font-size: 16px;
  font-weight: 600;
  transition: background-color 0.15s ease;
}
fieldset button:first-of-type {
  margin-left: 0;
}
fieldset small {
  font-size: 13px;
  font-weight: 400;
}
fieldset button[aria-pressed="true"] {
  background: var(--ink);
  color: var(--paper);
}
fieldset button[aria-pressed="true"] + button[aria-pressed="true"] {
  border-left-color: var(--paper);
}
input:disabled {
  opacity: 0.4;
}
@media (hover: hover) {
  fieldset button:not([aria-pressed="true"]):hover {
    background: color-mix(in srgb, var(--ink) 10%, transparent);
    transition-duration: 0s;
  }
}
header p:last-child {
  min-height: 5em;
}
@media (max-width: 1000px) {
  fieldset button {
    padding-inline: 4px;
  }
}
@media (max-width: 860px) {
  .machine {
    grid-template: none / minmax(0, 1fr);
    gap: 8px;
  }
  .scene {
    grid-area: auto;
    margin-inline: -24px;
  }
  header p:last-child {
    min-height: 3.3em;
  }
  .desk {
    gap: 4px;
  }
  fieldset button {
    flex: 1;
  }
}
</style>
