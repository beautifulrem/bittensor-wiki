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
const HONEST = [0.3, 0.25, 0.2, 0.15, 0.1]; // 诚实评测时四名验证者打分一致
const OTHER_STAKE = [30, 28, 24];
const MINER_BUDGET = 147.6; // 每个 tempo 发 360 枚 alpha，矿工分 41%。
const E = 4; // 试图合谋抬分的矿工 E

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
  if (!bought.value) return "四名验证者如实提交权重，无评分超出共识上限。点击验证者按钮或图中柱体可切换合谋席位。";
  if (bid.value === 10) return "合谋验证者给矿工 E 的权重仍为 10%，与诚实评分一致，矿工份额不变。";
  if (bid.value / 100 > cap)
    return `合谋验证者给矿工 E 报 ${bid.value}%，共识上限按半数质押截断为 ${whole(cap)}，斜纹超额部分不计入结算。`;
  if (half.value)
    return `合谋质押恰好占 50%，${bid.value}% 报价进入共识，其余 50% 质押仍给 10%，加权后矿工 E 分得 ${share(state.value.incentive[E])}。`;
  return `合谋质押超过 50% 阈值，${bid.value}% 报价全额计入共识，矿工 E 单轮 tempo 较诚实评分多得 ${(MINER_BUDGET * (state.value.incentive[E] - honest.value)).toFixed(1)} 枚 alpha。`;
});

// 一张评分表：每列一名矿工，每行一名验证者。每行垫一块灰板，厚度是质押，黑块的高度是分数，被买通的行排到最后面。
// 够到共识的黑块扣一片蓝盖，盖子以上的分数作废。前排蓝条的长度是这名矿工分到的奖励，灰槽全长是 100%。
// 灰板两边各空出一截，画半数线，左边还放丁的把手。
const TALL = 3.3;
const DEEP = 4.8; // 四行合起来的厚度，也就是全部质押
const BACK = -3.4;
const FRONT = BACK + DEEP;
const MID = BACK + DEEP / 2;
const PAID = FRONT + 0.3; // 奖励从这里往前伸
const LONG = 1.7; // 全部奖励的长度
const LID = 0.07;
const PLATE = 0.14; // 灰板的高度
const WIDE = 1.16;
const X = (j: number) => (j - 1.6) * 1.3;
const EDGE = X(0) - WIDE / 2 - 1.1;
const SIDE = X(E) + WIDE / 2 + 0.5;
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
    rewards: at.slice(5, 10).map((n) => n * LONG),
    rows: VALIDATORS.map((_, i) => ({ z: BACK + (at[14 + i] + at[10 + i] / 2) * DEEP, d: at[10 + i] * DEEP })),
    tall: MINERS.map((_, j) => at.slice(18 + j * 4, 22 + j * 4).map((n) => n * TALL)),
  };
});

const solids = computed(() => {
  const { caps, rewards, rows, tall } = shape.value;
  const { scores, caps: cap } = state.value;
  const half = { z: MID, d: 0.07, h: PLATE + 0.02 };
  return [
    ...rows.map(({ z, d }, i): Solid => ({ key: "p" + i, x: (EDGE + SIDE) / 2, z, w: SIDE - EDGE, d: Math.max(0.02, d - 0.06), h: PLATE, tone: 0.5 })),
    ...MINERS.flatMap((_, j) => [
      ...rows.flatMap(({ z, d }, i): Solid[] => {
        const kept = Math.min(tall[j][i], caps[j]);
        const lid = cap[j] > 0 && scores[j][i] >= cap[j] ? LID : 0;
        // 三段同名，指着时一起抬起
        const size = { key: `v${i}-${j}`, x: X(j), z, w: WIDE, d: Math.max(0.02, d - 0.06) };
        return [
          { ...size, h: kept, y: PLATE },
          { ...size, h: lid, y: PLATE + kept, blue: 1 },
          { ...size, h: tall[j][i] - kept, y: PLATE + kept + lid, tone: 1 },
        ];
      }),
      { key: "e" + j, x: X(j), z: PAID + LONG / 2, w: WIDE, d: LONG, h: 0.06, tone: 0.5 },
      { key: "r" + j, x: X(j), z: PAID + rewards[j] / 2, w: WIDE, d: Math.max(0.01, rewards[j]), h: Math.min(0.34, rewards[j] * 4), y: 0.06, blue: 1 },
    ]),
    { key: "half", x: EDGE + 0.45, w: 0.9, ...half },
    { key: "half", x: SIDE - 0.05, w: 0.7, ...half },
  ];
});

const lit = ref<string>();
const marks = computed((): Mark[] => {
  const { caps, rows, tall } = shape.value;
  const { incentive, stake, scores, caps: cap } = state.value;
  // 标签跟着最靠前的、够到共识的那一行
  const agreed = rows.filter((_, i) => scores[E][i] >= cap[E]).map(({ z, d }) => z + d / 2);
  const [, i, j] = lit.value?.match(/^v(\d)-(\d)/)?.map(Number) ?? [];
  return [
    ...MINERS.map((name, j): Mark => ({
      key: "m" + j,
      at: [X(j), 0, PAID + LONG],
      text: name,
      note: share(incentive[j]),
      side: "bottom",
      blue: j === E,
    })),
    // 太薄的行挤不下字，按钮里也有
    ...VALIDATORS.flatMap((name, i): Mark[] =>
      stake[i] < (narrow.value ? 0.22 : 0.1) ? [] : [{ key: "n" + i, at: [EDGE, 0, rows[i].z], text: `${name} ${whole(stake[i])}`, side: "left" }],
    ),
    { key: "half", at: [SIDE + 0.3, 0, MID], text: narrow.value ? "半数线" : "50% 质押线", side: "right" },
    { key: "cap", at: [X(E) + WIDE / 2 + 0.1, PLATE + caps[E], Math.max(...agreed) - 0.3], text: "共识上限", note: whole(cap[E]), side: "right", blue: true },
    ...(i === undefined
      ? []
      : [{ key: "vote", at: [X(j), PLATE + tall[j][i] + (j === E ? 0.45 : 0.1), rows[i].z] as Vector, text: `${VALIDATORS[i]} 给矿工 ${MINERS[j]} 权重 ${whole(scores[j][i])}` }]),
  ];
});
const handles = computed((): Handle[] => {
  const { rows, tall } = shape.value;
  const first = bribed.value.indexOf(true);
  const list: Handle[] = [];
  if (bribed.value[3])
    list.push({
      key: "stake",
      at: [EDGE + 0.45, PLATE, rows[3].z + rows[3].d / 2],
      along: [0, 0, DEEP / 100],
      value: percent.value,
      min: 5,
      max: 60,
      step: 1,
      name: "丁的质押占比",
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
      name: "给矿工 E 的权重",
      text: bid.value + "%",
    });
  return list;
});
const pull = (key: string, value: number) => ((key === "stake" ? percent : bid).value = value);

function toggle(i: number) {
  bribed.value = bribed.value.map((on, n) => (n === i ? !on : on));
}
function pick(key?: string) {
  if (key?.startsWith("v")) toggle(+key[1]);
  lit.value = undefined;
}
</script>

<template>
  <section class="machine band" aria-labelledby="machine-title">
    <header>
      <h2 id="machine-title">半数质押门槛与合谋抬分截断</h2>
      <p class="result" aria-live="polite">
        <template v-if="bought">合谋质押占{{ amount }}，<br />矿工 E 份额由 {{ share(honest) }} 变为 </template>
        <template v-else>无验证者合谋，<br />矿工 E 分得 </template>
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
      :stage="[8.3, TALL, 6.8]"
      :yaw="0.34"
      :pitch="narrow ? 0.72 : 0.56"
      :pad="narrow ? [38, 16, 40] : [56, 16, 44]"
      alt="四行对应四名验证者，五列对应五名矿工。行厚代表质押权重，柱高代表提交评分，蓝盖标出共识上限，斜纹部分被截断，前排蓝条长度对应五名矿工的奖励占比。"
      @drag="pull"
      @pick="pick"
    />
    <div class="desk">
      <fieldset>
        <legend>合谋验证者</legend>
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
        <span>丁的质押占比 <output>{{ percent }}%</output></span>
        <input v-model.number="percent" v-fill type="range" min="5" max="60" />
      </label>
      <label>
        <span>给矿工 E 的权重 <output>{{ bid }}%</output></span>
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
