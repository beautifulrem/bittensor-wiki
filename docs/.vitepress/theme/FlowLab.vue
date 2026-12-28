<script setup lang="ts">
import { computed, ref } from "vue";
import { useSpring } from "./motion";

const BUDGET = 410;
const RATES = [0.75, 0.2]; // A 在两套机制里各占的比例，余下归 B
const percent = ref(60); // 机制 0 分到的预算
const budgets = (first: number) => [(BUDGET * first) / 100, BUDGET * (1 - first / 100)];
const paid = (first: number) => {
  const [zero, one] = budgets(first);
  return [zero * RATES[0], one * RATES[1], zero * (1 - RATES[0]), one * (1 - RATES[1])]; // A0 A1 B0 B1
};

const ENDS = ["A", "B", "机制 0", "机制 1"] as const;
type End = (typeof ENDS)[number];
const lit = ref<End>();
const pinned = ref<End>("A");
const chosen = computed(() => lit.value ?? pinned.value);
const touches = (end: End, k: number) => (end === "A" ? k < 2 : end === "B" ? k > 1 : k % 2 === Number(end.slice(-1)));
const show = (n: number) => +n.toFixed(1);

const sum = computed(() => {
  const own = paid(percent.value).filter((_, k) => touches(chosen.value, k));
  const [zero, one] = budgets(percent.value).map(show);
  const total = show(own[0] + own[1]);
  const [a, b] = own.map(show);
  const how = {
    A: `${zero} × 75% + ${one} × 20% = ${a} + ${b}，占矿工预算的 ${show((total / BUDGET) * 100)}%。`,
    B: `${zero} × 25% + ${one} × 80% = ${a} + ${b}，占矿工预算的 ${show((total / BUDGET) * 100)}%。`,
    "机制 0": `A 占 75%，得 ${a}。B 占 25%，得 ${b}。`,
    "机制 1": `A 占 20%，得 ${a}。B 占 80%，得 ${b}。`,
  }[chosen.value];
  return { total, how };
});

// 横坐标是百分比，上下两排各留一条缝
const drawn = useSpring(() => [percent.value], 420);
const GAP = 2;
const wide = (amount: number) => (amount / BUDGET) * (98 - GAP);
const shape = computed(() => {
  const first = Math.min(100, Math.max(0, drawn.value[0]));
  const [a0, a1, b0, b1] = paid(first).map(wide);
  const mid = a0 + b0 + GAP;
  const right = a0 + a1 + GAP;
  // 每条带子：上端起点、下端起点、宽
  const bands = [
    [0, 0, a0],
    [mid, a0, a1],
    [a0, right, b0],
    [mid + a1, right + b0, b1],
  ];
  return {
    bands,
    slabs: [
      { end: "机制 0" as End, x: 0, w: a0 + b0, top: true },
      { end: "机制 1" as End, x: mid, w: a1 + b1, top: true },
      { end: "A" as End, x: 0, w: a0 + a1, top: false },
      { end: "B" as End, x: right, w: b0 + b1, top: false },
    ].filter(({ w }) => w > 0.01),
    knife: mid - GAP / 2,
  };
});
const path = ([from, to, w]: number[]) =>
  `M${from} 0C${from} 55 ${to} 45 ${to} 100H${to + w}C${to + w} 45 ${from + w} 55 ${from + w} 0Z`;
const order = computed(() => [0, 1, 2, 3].sort((a, b) => Number(touches(chosen.value, a)) - Number(touches(chosen.value, b))));
const value = (end: End) => {
  const own = paid(percent.value).filter((_, k) => touches(end, k));
  return show(own[0] + own[1]);
};

const field = ref<HTMLElement>();
const set = (n: number) => (percent.value = Math.min(100, Math.max(0, Math.round(n))));
function pull(event: PointerEvent) {
  if (!(event.currentTarget as Element).hasPointerCapture(event.pointerId)) return;
  const { left, width } = field.value!.getBoundingClientRect();
  set((((event.clientX - left) / width) * 100 - GAP / 2) / ((98 - GAP) / 100));
}
function key(event: KeyboardEvent) {
  const by = { ArrowRight: 1, ArrowUp: 1, ArrowLeft: -1, ArrowDown: -1, PageUp: 10, PageDown: -10, Home: -100, End: 100 }[event.key];
  if (!by) return;
  event.preventDefault();
  set(percent.value + by);
}
</script>

<template>
  <figure class="lab">
    <strong>两场比赛的 410 枚，A 和 B 各分到多少？</strong>
    <p class="result">
      {{ chosen }} {{ chosen.length > 1 ? "发出" : "拿到" }} <b>{{ sum.total }} 枚</b>
      <small>{{ sum.how }}</small>
    </p>
    <div ref="field" class="flow" @pointerleave="lit = undefined">
      <svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
        <path v-for="k in order" :key="k" :d="path(shape.bands[k])" :class="{ on: touches(chosen, k) }" />
      </svg>
      <button
        v-for="{ end, x, w, top } in shape.slabs"
        :key="end"
        type="button"
        class="slab"
        :class="{ top, on: chosen === end, slim: w < 14 }"
        :style="{ left: x + '%', width: w + '%' }"
        :aria-pressed="pinned === end"
        @pointerenter="$event.pointerType === 'mouse' && (lit = end)"
        @click="pinned = end"
      >
        <span>{{ end }} <b>{{ value(end) }}</b></span>
      </button>
      <span
        class="knife"
        role="slider"
        tabindex="0"
        aria-label="机制 0 分到矿工预算的百分之几"
        aria-valuemin="0"
        aria-valuemax="100"
        :aria-valuenow="percent"
        :aria-valuetext="`${percent}%`"
        :style="{ left: shape.knife + '%' }"
        @pointerdown.prevent="($event.currentTarget as Element).setPointerCapture($event.pointerId)"
        @pointermove="pull"
        @keydown="key"
      ></span>
    </div>
    <label class="dial">
      <span>机制 0 占预算</span>
      <input :value="percent" v-fill type="range" min="0" max="100" @input="set(+($event.target as HTMLInputElement).value)" />
      <output>{{ percent }}%</output>
    </label>
    <figcaption>带子的宽就是枚数，上下两排都是同一笔 410 枚。A、B 在每场比赛里的占比不变，只改两场的预算。</figcaption>
  </figure>
</template>

<style scoped>
.flow {
  --cut: 10px; /* 积木的厚度 */
  position: relative;
  height: 290px;
  margin: 6px 0 10px;
}
svg {
  position: absolute;
  inset: 58px 0 48px;
  width: 100%;
  height: calc(100% - 106px);
}
path {
  fill: color-mix(in srgb, var(--ink) 20%, var(--ground));
  stroke: var(--ground);
  stroke-width: 2.5px;
  vector-effect: non-scaling-stroke;
}
path.on {
  fill: var(--blue);
}
.slab {
  --face: color-mix(in srgb, var(--ink) 38%, var(--paper));
  position: absolute;
  bottom: 0;
  height: 48px;
  background: color-mix(in srgb, var(--face) 88%, var(--paper));
  color: var(--ink);
  font-size: 15px;
  white-space: nowrap;
}
.slab.top {
  top: var(--cut);
  bottom: auto;
}
.slab.on {
  --face: var(--blue);
  background: var(--face);
  color: var(--paper);
}
.slab.top::before,
.slab::after {
  content: "";
  position: absolute;
  background: color-mix(in srgb, var(--face) 70%, var(--paper));
}
.slab.top::before {
  inset: calc(-1 * var(--cut)) 0 100%;
  transform: skewX(-45deg);
  transform-origin: 0 100%;
}
.slab::after {
  inset: 0 calc(-1 * var(--cut)) 0 100%;
  transform: skewY(-45deg);
  transform-origin: 0 0;
  background: color-mix(in srgb, var(--face) 84%, var(--ink));
}
.slab.slim span {
  display: none;
}
.slab:focus-visible {
  z-index: 1;
}
.knife {
  position: absolute;
  z-index: 2;
  top: 12px;
  width: 44px;
  height: 44px;
  translate: -50% 0;
  cursor: grab;
  touch-action: none;
}
.knife:active {
  cursor: grabbing;
}
.knife::before {
  content: "";
  position: absolute;
  inset: 8px;
  background: var(--blue);
  box-shadow: 0 0 0 2px var(--paper);
  transition: scale 0.15s var(--ease-out);
}
.knife::after {
  content: "";
  position: absolute;
  inset: 15px 12px;
  background: var(--paper);
  clip-path: polygon(0 50%, 35% 0, 35% 38%, 65% 38%, 65% 0, 100% 50%, 65% 100%, 65% 62%, 35% 62%, 35% 100%);
}
.knife:active::before {
  scale: 1.15;
}
.knife:focus-visible {
  outline: none;
}
.knife:focus-visible::before {
  outline: 2px solid var(--ink);
  outline-offset: 4px;
}
@media (max-width: 720px) {
  .flow {
    height: 250px;
  }
  .slab {
    font-size: 14px;
  }
  .slab.slim span {
    display: none;
  }
}
</style>
