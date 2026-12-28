<script setup lang="ts">
import { computed, ref } from "vue";
import Blocks from "./Blocks.vue";
import { useSpring } from "./motion";
import type { Handle, Mark, Solid } from "./solids";
import { consensus } from "./yuma";

const VALIDATORS = [..."甲乙丙丁"];
const MINERS = [..."ABCDE"];
const HONEST = [
  [0.3, 0.25, 0.2, 0.15, 0.1],
  [0.28, 0.27, 0.18, 0.17, 0.1],
  [0.32, 0.22, 0.21, 0.14, 0.11],
  [0.3, 0.24, 0.2, 0.16, 0.1],
];
const OTHER_STAKE = [30, 28, 24];
const MINER_BUDGET = 147.6; // 每个 tempo 发 360 枚 alpha，矿工分 41%。
const E = 4; // 出钱买票的矿工

const bribed = ref([false, false, false, true]);
const percent = ref(38); // 丁的质押，另外三人按原比例分剩下的
const bid = ref(100); // 被买通的人给 E 打多少分

function run(on: boolean[]) {
  const stake = [...OTHER_STAKE.map((n) => (n * (100 - percent.value)) / 8200), percent.value / 100];
  const share = bid.value / 100;
  const ballots = HONEST.map((row, i) =>
    on[i] ? row.map((n, j) => (j === E ? share : (n * (1 - share)) / (1 - row[E]))) : row,
  );
  const scores = MINERS.map((_, j) => ballots.map((row) => row[j]));
  return { stake, scores, ...consensus(scores, stake) };
}
const honest = computed(() => run(bribed.value.map(() => false)).incentive[E]);
const state = computed(() => run(bribed.value));
const bought = computed(() => state.value.stake.reduce((n, own, i) => n + (bribed.value[i] ? own : 0), 0));
const share = (n: number) => (n * 100).toFixed(1) + "%";
const whole = (n: number) => Math.round(n * 100) + "%";
const reason = computed(() => {
  const cap = state.value.caps[E];
  if (!bought.value) return "四个人照实打分，几乎没有分数被削掉。点一块积木或一个名字，买通他。";
  if (bid.value / 100 - cap > 0.005)
    return `被买通的人给 E 打 ${bid.value}%，共识只认 ${whole(cap)}，斜线部分作废。支持高分的质押要够到一半才算数。`;
  if (bought.value < 0.5) return `被买通的人给 E 打 ${bid.value}%，和别人差不多，没有东西可削。`;
  return `支持的质押过了一半，${bid.value}% 全部算数。一个 tempo 多拿 ${(MINER_BUDGET * (state.value.incentive[E] - honest.value)).toFixed(1)} 枚 alpha。`;
});

// 后排是 E 收到的四张票：宽是质押，高是分数。被买通的人排到右边，好直接和中线比。前排蓝色是五名矿工分到的奖励。
const W = 6;
const TALL = 3.3;
const VOTES = -0.85;
const DEEP = 1.5;
const FRONT = VOTES + DEEP / 2;
const drawn = useSpring(() => {
  const { stake, scores, caps, incentive } = state.value;
  const order = stake.map((_, i) => i).sort((a, b) => Number(bribed.value[a]) - Number(bribed.value[b]) || a - b);
  const left = stake.map((_, i) => order.slice(0, order.indexOf(i)).reduce((n, m) => n + stake[m], 0));
  return [caps[E], ...stake, ...left, ...bribed.value.map((on) => (on ? 0 : 0.5)), ...scores[E], ...incentive];
}, 420);
const shape = computed(() => {
  const [cap, ...at] = drawn.value.map((n) => Math.max(0, n));
  const votes = VALIDATORS.map((_, i) => {
    const [stake, left, tone, score] = [0, 4, 8, 12].map((from) => at[from + i]);
    return { x: (left + stake / 2 - 0.5) * W, left: (left - 0.5) * W, w: stake * W, tone, tall: score * TALL };
  });
  return { cap: cap * TALL, votes, incentive: at.slice(16) };
});
const X = (j: number) => (j - 2) * 1.22;

const solids = computed(() => {
  const { cap, votes, incentive } = shape.value;
  const vote = votes.flatMap(({ x, w, tone, tall }, i): Solid[] => {
    const over = Math.max(0, tall - cap);
    const slid = Math.min(1, over / 0.6); // 削得多的滑开得远
    const size = { w: Math.max(0.02, w - 0.05), d: DEEP };
    return [
      { key: "v" + i, x, z: VOTES, ...size, h: Math.min(tall, cap), tone },
      { key: "c" + i, x: x + 0.3 * slid, z: VOTES - 0.12 * slid, ...size, h: over, y: cap + 0.14 * slid, tone: 1 },
    ];
  });
  return [
    ...vote,
    { key: "half", x: 0, z: VOTES - DEEP / 2 - 0.2, w: 0.07, d: 0.07, h: TALL + 0.3 },
    { key: "blade", x: 0, z: FRONT + 0.05, w: W + 0.5, d: 0.1, h: 0.09, y: cap - 0.04 },
    ...incentive.flatMap((n, j): Solid[] => {
      const seat = { x: X(j), z: 1.15, w: 1.12, d: 1.05 };
      return [
        { key: "s" + j, ...seat, h: 0.05, tone: 0.5 },
        { key: "r" + j, ...seat, h: n * TALL, y: 0.05, blue: 1 },
      ];
    }),
  ];
});

const lit = ref<string>();
const marks = computed((): Mark[] => {
  const { cap, votes } = shape.value;
  const { incentive, caps, scores } = state.value;
  return [
    ...MINERS.map((name, j): Mark => ({
      key: "m" + j,
      at: [X(j), 0, 1.7],
      text: name,
      note: share(incentive[j]),
      side: "bottom",
      blue: j === E,
    })),
    ...VALIDATORS.map((name, i): Mark => ({
      key: "n" + i,
      at: [votes[i].x, Math.max(votes[i].tall, cap) + 0.05, VOTES],
      text: name,
      note: lit.value?.slice(1) === String(i) && lit.value[0] !== "r" ? `打 ${whole(scores[E][i])}` : undefined,
    })),
    { key: "half", at: [0, TALL + 0.3, VOTES - DEEP / 2 - 0.2], text: "一半质押" },
    { key: "cap", at: [-W / 2 - 0.25, cap, FRONT + 0.1], text: "共识", note: whole(caps[E]), side: "left" },
  ];
});
const handles = computed((): Handle[] => {
  const { votes } = shape.value;
  const first = votes[bribed.value.indexOf(true)];
  const list: Handle[] = [];
  if (bribed.value[3])
    list.push({
      key: "stake",
      at: [votes[3].left, votes[3].tall / 2, FRONT],
      along: [-W / 100, 0, 0],
      value: percent.value,
      min: 5,
      max: 70,
      step: 1,
      name: "丁的质押",
      text: percent.value + "%",
    });
  if (first)
    list.push({
      key: "bid",
      at: [first.x, first.tall + 0.1, FRONT],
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
        <template v-if="bought">买通 {{ whole(bought) }} 的质押，<br />E 从 {{ share(honest) }} 变成 </template>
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
      :stage="[W + 0.5, TALL + 0.3, 3.4]"
      :yaw="-0.4"
      :pitch="0.5"
      :pad="[30, 30, 44]"
      alt="后排四块是四名验证者给 E 打的分，宽是质押，高是分数。刀口停在共识高度，上面的部分作废。前排蓝色是五名矿工的奖励占比。"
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
          @pointerenter="lit = `v${i}`"
          @pointerleave="lit = undefined"
        >
          {{ name }} <small>{{ whole(state.stake[i]) }}</small>
        </button>
      </fieldset>
      <label>
        <span>丁的质押 <output>{{ percent }}%</output></span>
        <input v-model.number="percent" v-fill type="range" min="5" max="70" />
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
@media (max-width: 860px) {
  .machine {
    grid-template: none / minmax(0, 1fr);
    gap: 8px;
  }
  .scene {
    grid-area: auto;
  }
  .desk {
    gap: 4px;
  }
  fieldset button {
    flex: 1;
    padding-inline: 4px;
  }
}
</style>
