<script setup lang="ts">
import { computed, onMounted, onUnmounted, ref, shallowRef } from "vue";
import { layout, spread, stakeAt } from "./machine";
import { dragWithin, useSpring } from "./motion";
import { consensus } from "./yuma";

const VALIDATORS = "甲乙丙丁";
const MINERS = "ABCDE";
const OTHERS = [
  [0.3, 0.25, 0.2, 0.15, 0.1],
  [0.28, 0.27, 0.18, 0.17, 0.1],
  [0.32, 0.22, 0.21, 0.14, 0.11],
];
const HONEST = [0.3, 0.24, 0.2, 0.16, 0.1];
const OTHER_STAKE = [30, 28, 24];
const MINER_BUDGET = 147.6; // 每个 tempo 发 360 枚 alpha，矿工分 41%。

const percent = ref(18);
const target = ref(4);
const rounds = ref(0);
const earned = ref(MINERS.split("").map(() => 0));
const focus = ref<{ side: "validator" | "miner"; n: number }>();

function run(ballot: number[]) {
  const rest = (100 - percent.value) / 82;
  const stake = [...OTHER_STAKE.map((n) => (n * rest) / 100), percent.value / 100];
  const scores = MINERS.split("").map((_, j) => [...OTHERS, ballot].map((row) => row[j]));
  return { stake, scores, ...consensus(scores, stake) };
}
const honest = computed(() => run(HONEST));
const state = computed(() =>
  target.value < 0 ? honest.value : run(HONEST.map((_, j) => (j === target.value ? 1 : 0))),
);
const share = (n: number) => (n * 100).toFixed(1) + "%";

// 图形用弹簧追赶真实结果，文字始终显示真实结果。
const N = VALIDATORS.length;
const M = MINERS.length;
const drawn = useSpring(() => {
  const { stake, scores, clipped, incentive } = state.value;
  const each = (value: (j: number, i: number) => number) =>
    scores.flatMap((row, j) => row.map((_, i) => value(j, i) * stake[i]));
  return [
    ...stake,
    ...incentive,
    ...each((j, i) => clipped[j][i]),
    ...each((j, i) => scores[j][i] - clipped[j][i]),
  ];
});
const counted = useSpring(() => earned.value);

const width = ref(1200);
const height = computed(() => (width.value < 700 ? 330 : 390));
const margin = computed(() => (width.value < 700 ? { left: 30, right: 62 } : { left: 70, right: 176 }));
const span = computed(() => width.value - margin.value.left - margin.value.right);
const bar = computed(() => (width.value < 700 ? 16 : 26));
const shape = computed(() => {
  const at = (n: number) => Math.max(0, drawn.value[n]);
  const grid = (from: number) =>
    Array.from({ length: M }, (_, j) => Array.from({ length: N }, (_, i) => at(from + j * N + i)));
  return layout(
    {
      stake: Array.from({ length: N }, (_, i) => at(i)),
      incentive: Array.from({ length: M }, (_, j) => at(N + j)),
      passed: grid(N + M),
      cut: grid(N + M + N * M),
    },
    span.value,
    height.value,
    bar.value,
  );
});

const labels = computed(() => spread(shape.value.right, height.value, 21));

const surface = ref<SVGSVGElement>();
let observer: ResizeObserver | undefined;
let frame = 0;
onMounted(() => {
  observer = new ResizeObserver(([entry]) => (width.value = Math.round(entry.contentRect.width)));
  observer.observe(surface.value!);
});
onUnmounted(() => {
  observer?.disconnect();
  cancelAnimationFrame(frame);
});

const stakeDrag = dragWithin((_, y) => {
  percent.value = Math.round(Math.min(70, Math.max(5, stakeAt(y, N) * 100)));
});

// 结算时，代币按奖励占比从闸口滚到各矿工名下。连按会叠加，不必等上一批走完。
const TRAVEL = 760;
const tokens = shallowRef<{ j: number; start: number }[]>([]);
const clock = ref(0);
function settle() {
  rounds.value++;
  const { incentive } = state.value;
  const now = performance.now();
  if (!matchMedia("(prefers-reduced-motion: reduce)").matches) {
    const batch = incentive.flatMap((n, j) =>
      Array.from({ length: Math.round(n * 26) }, (_, k) => ({ j, start: now + k * 38 + j * 16 })),
    );
    tokens.value = [...tokens.value, ...batch];
    cancelAnimationFrame(frame);
    frame = requestAnimationFrame(tick);
  }
  earned.value = earned.value.map((n, j) => n + MINER_BUDGET * incentive[j]);
}
function tick(now: number) {
  clock.value = now;
  tokens.value = tokens.value.filter((token) => now - token.start < TRAVEL);
  if (tokens.value.length) frame = requestAnimationFrame(tick);
}
const rolling = computed(() =>
  tokens.value
    .filter((token) => clock.value >= token.start)
    .map(({ j, start }) => {
      const t = Math.min(1, (clock.value - start) / TRAVEL);
      const eased = 1 - (1 - t) ** 3;
      const from = shape.value.slots[j];
      const kept = shape.value.cut.filter((c) => c.j === j).reduce((n, c) => n - c.h, from.h);
      const to = shape.value.right[j];
      const sway = eased * eased * (3 - 2 * eased);
      return {
        x: shape.value.gate + (span.value - bar.value - shape.value.gate) * eased,
        y: from.y + kept / 2 + (to.y + to.h / 2 - from.y - kept / 2) * sway,
      };
    }),
);

const faded = (i: number, j: number) =>
  focus.value && focus.value.n !== (focus.value.side === "miner" ? j : i);
const verdict = computed(() => {
  if (target.value < 0) return "四个人打分接近，几乎没有分数被削掉。";
  const name = MINERS[target.value];
  const limit = state.value.caps[target.value];
  const before = share(honest.value.incentive[target.value]);
  const after = share(state.value.incentive[target.value]);
  return limit === 1
    ? `丁的质押够到一半，这张满分全部算数。${name} 的奖励从 ${before} 变成 ${after}。`
    : `丁给 ${name} 打了 100%，共识只认 ${Math.round(limit * 100)}%。${name} 的奖励从 ${before} 变成 ${after}。`;
});
</script>

<template>
  <section class="machine band" aria-labelledby="machine-title">
    <header>
      <h2 id="machine-title">买通验证者丁，能多拿多少？</h2>
      <p aria-live="polite">{{ verdict }}</p>
    </header>
    <svg ref="surface" :viewBox="`0 0 ${width} ${height + 40}`" role="img" :aria-label="verdict">
      <defs>
        <pattern id="offcut" width="6" height="6" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
          <rect width="6" height="6" class="offcut-ground" />
          <rect width="2.4" height="6" class="offcut-line" />
        </pattern>
      </defs>
      <g :transform="`translate(${margin.left} 30)`">
        <g class="captions">
          <text :x="0" y="-13">质押</text>
          <text :x="shape.gate" y="-13" text-anchor="middle">共识闸</text>
          <text :x="span - bar" y="-13">奖励占比</text>
          <text v-if="width >= 700" :x="span + margin.right" y="-13" text-anchor="end">
            {{ rounds ? rounds + " 轮共得 alpha" : "累计 alpha" }}
          </text>
        </g>
        <path
          v-for="p in shape.passed"
          :key="'p' + p.i + p.j"
          :d="p.d"
          :class="['vote', { bribed: p.i === 3, faded: faded(p.i, p.j) }]"
        />
        <path
          v-for="p in shape.paid"
          :key="'r' + p.i + p.j"
          :d="p.d"
          :class="['paid', { faded: faded(p.i, p.j) }]"
        />
        <path
          v-for="p in shape.cut"
          :key="'c' + p.i + p.j"
          :d="p.d"
          :class="['cut', { faded: faded(p.i, p.j) }]"
        />
        <rect class="gate" :x="shape.gate - 3" y="-6" width="6" :height="height + 12" />
        <circle v-for="(t, n) in rolling" :key="n" class="token" :cx="t.x" :cy="t.y" r="6" />

        <g
          v-for="(box, i) in shape.left"
          :key="'v' + i"
          class="side"
          @pointerenter="focus = { side: 'validator', n: i }"
          @pointerleave="focus = undefined"
        >
          <rect :x="-margin.left" :y="box.y" :width="margin.left + bar" :height="box.h" fill="transparent" />
          <rect :class="['stake', { bribed: i === 3 }]" :y="box.y" :width="bar" :height="box.h" />
          <text x="-10" :y="box.y + box.h / 2 + 5" text-anchor="end">
            <tspan class="name">{{ VALIDATORS[i] }}</tspan>
            <tspan v-if="width >= 700" dx="6">{{ Math.round(state.stake[i] * 100) }}%</tspan>
          </text>
        </g>
        <g
          v-for="(box, j) in shape.right"
          :key="'m' + j"
          class="side"
          @pointerenter="focus = { side: 'miner', n: j }"
          @pointerleave="focus = undefined"
        >
          <rect
            :x="span - bar"
            :y="Math.min(box.y, labels[j] - 10)"
            :width="margin.right + bar"
            :height="Math.max(box.h, 20)"
            fill="transparent"
          />
          <rect class="reward" :x="span - bar" :y="box.y" :width="bar" :height="box.h" />
          <text :x="span + 10" :y="labels[j] + 5">
            <tspan class="name">{{ MINERS[j] }}</tspan>
            <tspan dx="6">{{ share(state.incentive[j]) }}</tspan>
          </text>
          <text
            v-if="width >= 700"
            :class="{ earned: rounds }"
            :x="span + margin.right"
            :y="labels[j] + 5"
            text-anchor="end"
          >
            {{ counted[j].toFixed(1) }}
          </text>
        </g>

        <g class="grip" :transform="`translate(0 ${shape.left[3].y})`" aria-hidden="true">
          <rect x="-7" y="-7" :width="bar + 14" height="14" />
          <path :d="`M${bar / 2 - 5} -2h10M${bar / 2 - 5} 2h10`" />
        </g>
        <rect
          class="handle"
          x="-14"
          y="0"
          :width="bar + 28"
          :height="height"
          fill="transparent"
          @pointerdown="stakeDrag.pointerdown"
          @pointermove="stakeDrag.pointermove"
        />
      </g>
    </svg>

    <div class="desk">
      <fieldset>
        <legend>丁把票投给</legend>
        <button type="button" :aria-pressed="target < 0" @click="target = -1">照实打分</button>
        <button
          v-for="(name, j) in MINERS"
          :key="name"
          type="button"
          :aria-pressed="target === j"
          :aria-label="'全部投给矿工 ' + name"
          @click="target = j"
        >
          {{ name }}
        </button>
      </fieldset>
      <label>
        <span>丁的质押 <output>{{ percent }}%</output></span>
        <input v-model.number="percent" v-fill type="range" min="5" max="70" />
      </label>
      <button type="button" class="lever" @click="settle">结算一轮</button>
    </div>
  </section>
</template>

<style scoped>
svg {
  display: block;
  width: 100%;
  overflow: visible;
  font-variant-numeric: tabular-nums;
}
text {
  fill: var(--ink);
  font-size: 14px;
}
.captions text {
  font-size: 13px;
  fill: var(--muted);
}
.name {
  font-weight: 650;
  font-size: 17px;
}
.vote,
.paid,
.cut {
  stroke: var(--ground);
  stroke-width: 1;
  transition: opacity 0.18s ease;
}
.vote,
.stake {
  fill: color-mix(in srgb, var(--ink) 34%, var(--ground));
}
.bribed {
  fill: var(--ink);
}
.paid {
  fill: color-mix(in srgb, var(--blue) 78%, var(--ground));
}
.cut {
  fill: url(#offcut);
}
.offcut-ground {
  fill: var(--ground);
}
.offcut-line {
  fill: var(--ink);
}
.faded {
  opacity: 0.16;
}
.gate {
  fill: var(--ink);
}
.reward {
  fill: var(--blue);
}
.earned {
  fill: var(--blue);
  font-weight: 600;
}
.token {
  fill: var(--paper);
  stroke: var(--blue);
  stroke-width: 2.5;
}
.grip rect {
  fill: var(--paper);
  stroke: var(--ink);
  stroke-width: 1.5;
}
.grip path {
  stroke: var(--ink);
  stroke-width: 1.5;
}
.handle {
  cursor: ns-resize;
  touch-action: none;
}

.desk {
  display: grid;
  grid-template-columns: auto minmax(150px, 1fr) auto;
  align-items: end;
  gap: 16px clamp(20px, 3vw, 44px);
  margin-top: 22px;
}
header {
  display: grid;
  grid-template-columns: 1fr minmax(0, 27em);
  align-items: end;
  gap: 8px 48px;
  margin-bottom: 28px;
}
.VPHome .vp-doc header h2 {
  margin: 0;
}
header p {
  margin: 0;
  min-height: 3.3em;
  line-height: 1.65;
  text-wrap: pretty;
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
  margin-bottom: 8px;
  font-size: 14px;
}
output {
  font-weight: 650;
  font-variant-numeric: tabular-nums;
}
fieldset button {
  min-width: 44px;
  height: 44px;
  padding-inline: 12px;
  margin-left: -1px;
  border: 1px solid var(--ink);
  transition: background-color 0.15s ease;
}
fieldset button:first-of-type {
  margin-left: 0;
}
fieldset button[aria-pressed="true"] {
  background: var(--ink);
  color: var(--paper);
}
.lever {
  height: 44px;
  padding-inline: 20px;
  background: var(--blue);
  color: var(--paper);
  font-weight: 650;
  transition: transform 0.14s cubic-bezier(0.23, 1, 0.32, 1);
}
.lever:active {
  transform: scale(0.97);
}
@media (hover: hover) {
  fieldset button:not([aria-pressed="true"]):hover {
    background: color-mix(in srgb, var(--ink) 10%, transparent);
  }
  .lever:hover {
    background: color-mix(in srgb, var(--blue) 82%, var(--ink));
  }
}
@media (max-width: 700px) {
  text {
    font-size: 12px;
  }
  .name {
    font-size: 16px;
  }
  .desk {
    grid-template-columns: 1fr;
    margin-top: 14px;
  }
  header {
    grid-template-columns: 1fr;
  }
  header p {
    min-height: 5em;
  }
  fieldset button {
    flex: 1;
    min-width: 0;
    padding-inline: 4px;
  }
  fieldset button:first-of-type {
    flex: 2;
  }
}
</style>
