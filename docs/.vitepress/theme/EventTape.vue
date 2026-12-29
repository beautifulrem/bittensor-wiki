<script setup lang="ts">
import { computed, ref } from "vue";
import { project, type Vector } from "./board";
import Blocks from "./Blocks.vue";
import { events } from "./events";
import { useSpring } from "./motion";
import { useNarrow } from "./narrow";
import { fitView, type Mark, type Solid } from "./solids";

const STEP = 3.3; // 相邻两件事的距离
const ROOM = 2.5; // 一件事的柱子最多排多宽
const TALL = 2.2;
const BASE = 0.14; // 纸带的厚度
const DEEP = 1.1;
const PITCH = 0.36;
const narrow = useNarrow();
const stage = computed((): Vector => [narrow.value ? 3.9 : 6, TALL + BASE, 1.5]);
const pad: Vector = [8, 34, 58];

const last = events.length - 1;
const at = ref(4); // 停在两件事之间时是小数
const reel = useSpring(() => [at.value], 380);
const active = computed(() => Math.min(last, Math.max(0, Math.round(at.value))));
const current = computed(() => events[active.value]);

const X = (n: number) => (n - reel.value[0]) * STEP;
const VIEW = Math.floor(9.5 / STEP);
// 两头接着空白的纸带，免得停在最早和最晚的一件时露出半边空页
const tape = computed(() => Array.from({ length: VIEW * 2 + 1 }, (_, i) => Math.round(reel.value[0]) - VIEW + i));
const seen = computed(() => tape.value.filter((n) => events[n]));
const over = ref(-1); // 鼠标指着的一件，稍微长高、变深
const peek = useSpring(() => events.map((_, n) => Number(n === over.value)), 420);
const near = (n: number) => Math.max(0, 1 - Math.abs(n - reel.value[0]) * 1.8); // 走到正中时上色、长高
const grow = (n: number) => 0.72 + 0.28 * Math.max(near(n), 0.35 * peek.value[n]);
// 每根柱子的位置和高度。写了 row 的一件事按个数摆小方块，每排 row 块，其余画成整根。
function lay(n: number) {
  const { bars, cube = 0 } = events[n];
  const wide = bars.map(({ row }) => (row ? row * cube + 0.2 : Math.min(1.15, ROOM / bars.length)));
  const most = Math.max(...bars.map(({ value, lost = 0 }) => value + lost));
  let x = X(n) - wide.reduce((a, b) => a + b) / 2;
  return bars.map((bar, i) => {
    const { value, lost = 0, row } = bar;
    x += wide[i];
    return { ...bar, x: x - wide[i] / 2, w: wide[i], h: (row ? Math.ceil(value / row) * cube : ((value + lost) / most) * TALL) * grow(n) };
  });
}
const solids = computed(() => [
  ...tape.value.map((n): Solid => ({ key: "tape" + n, x: X(n), z: 0, w: STEP - 0.06, d: 1.6, h: BASE, tone: 0.5 })),
  ...seen.value.flatMap((n) => {
    const on = near(n);
    const { cube = 0 } = events[n];
    return lay(n).flatMap(({ value, lost = 0, look, row, x, w, h }, i) => {
      const piece = (key: string, at: Pick<Solid, "x" | "w" | "h" | "y">, cut: boolean): Solid => ({
        key: `${n}-${i}${key}`,
        z: 0,
        d: DEEP,
        ...at,
        tone: cut ? 0.5 + 0.35 * on : 0.5 - Math.max(0.5 * on, 0.15 * peek.value[n]),
        blue: look === "settled" ? on : 0,
      });
      if (!row) {
        const own = (h * value) / (value + lost);
        const bar = { x, w: w - 0.1 };
        return [
          piece("", { ...bar, h: own, y: BASE }, look === "lost"),
          ...(lost ? [piece("lost", { ...bar, h: h - own, y: BASE + own }, true)] : []),
        ];
      }
      return Array.from({ length: Math.ceil(value) }, (_, k) => {
        const level = Math.floor(k / row);
        const across = Math.min(row, Math.ceil(value) - level * row); // 最上面一排不满时居中
        const at = { x: x + ((k % row) - (across - 1) / 2) * cube, w: cube - 0.05, y: BASE + level * cube * grow(n) };
        return piece("c" + k, { ...at, h: (Math.min(1, value - k) * cube - 0.04) * grow(n) }, look === "lost");
      });
    });
  }),
]);
const marks = computed(() =>
  seen.value.flatMap((n): Mark[] => {
    const { title, date, month } = events[n];
    const silent = n ? month - events[n - 1].month : 0;
    const gap: Mark[] = silent > 5 ? [{ key: "gap" + n, at: [X(n - 0.5), 0, 0.8], text: "", note: `隔 ${silent} 个月`, side: "bottom" }] : [];
    if (n !== active.value) return [...gap, { key: "title" + n, at: [X(n), 0, 0.8], text: title, note: date, side: "bottom" }];
    return [
      ...gap,
      ...lay(n).flatMap(({ x, h, top = "", foot = "", look }, i): Mark[] => [
        { key: "top" + i, at: [x, BASE + h, -DEEP / 2], text: top, blue: look === "settled" },
        { key: "foot" + i, at: [x, 0, 0.8], text: foot, side: "bottom" },
      ]),
    ];
  }),
);

// 拖着走，松手后按速度滑到最近的一件，轻点旁边的一件就过去。
let held: { x: number; at: number; step: number; moved: boolean; speed: number; last: number; time: number } | undefined;
// 相邻两件事在屏幕上隔多少像素
function pace(event: PointerEvent) {
  const { width, height } = (event.currentTarget as Element).getBoundingClientRect();
  const wide = width / height;
  const view = fitView(0, PITCH, wide, stage.value, [pad[0] / width, pad[1] / height, pad[2] / height]);
  const [a, b] = [0, STEP].map((x) => project(view, wide, [x, 1, DEEP / 2]).x * width);
  return b - a;
}
function under(event: PointerEvent) {
  const { left, width } = (event.currentTarget as Element).getBoundingClientRect();
  return Math.round(at.value + (event.clientX - left - width / 2) / pace(event));
}
function grab(event: PointerEvent) {
  if (event.button) return;
  held = { x: event.clientX, at: at.value, step: pace(event), moved: false, speed: 0, last: event.clientX, time: event.timeStamp };
}
function pull(event: PointerEvent) {
  if (!held) {
    over.value = event.pointerType === "mouse" ? under(event) : -1;
    return;
  }
  const far = event.clientX - held.x;
  if (!held.moved) {
    if (Math.abs(far) < 6) return;
    held.moved = true;
    over.value = -1;
    (event.currentTarget as Element).setPointerCapture(event.pointerId);
  }
  const now = (event.clientX - held.last) / Math.max(1, event.timeStamp - held.time);
  held.speed += (now - held.speed) * 0.6;
  held.last = event.clientX;
  held.time = event.timeStamp;
  at.value = Math.min(last + 0.4, Math.max(-0.4, held.at - far / held.step));
}
function drop(event: PointerEvent) {
  if (!held) return;
  const { step, moved, speed, time } = held;
  held = undefined;
  if (moved) go(at.value - (event.timeStamp - time < 80 ? (speed * 260) / step : 0));
  else if (event.type === "pointerup") go(under(event));
}
const go = (to: number) => (at.value = Math.min(last, Math.max(0, Math.round(to))));
</script>

<template>
  <section class="events">
    <h2>主网重大事件与升级记录</h2>
    <div class="now" aria-live="polite">
      <time>{{ current.date }}</time>
      <h3><a :href="current.link">{{ current.title }}</a></h3>
      <p>{{ current.fact }}</p>
    </div>
    <div class="tape">
      <Blocks :solids="solids" :marks="marks" :stage="stage" :yaw="0" :pitch="PITCH" :pad="pad" :alt="`${current.title}。${current.fact}`" />
      <div class="grab" @pointerdown="grab" @pointermove="pull" @pointerup="drop" @pointercancel="drop" @pointerleave="over = -1"></div>
    </div>
    <div class="steps">
      <button type="button" :disabled="active === 0" @click="go(active - 1)">上一件</button>
      <input
        v-fill
        type="range"
        min="0"
        :max="last"
        :value="active"
        aria-label="按时间选一件事"
        :aria-valuetext="current.date + '，' + current.title"
        @input="go(+($event.target as HTMLInputElement).value)"
      />
      <button type="button" :disabled="active === last" @click="go(active + 1)">下一件</button>
    </div>
    <p class="more">未单独建页的其余链上记录见 <a href="/events/">事件总表</a>。</p>
  </section>
</template>

<style scoped>
.events {
  text-align: center;
}
.VPHome .vp-doc .events h2 {
  margin: 0 0 18px;
}
time {
  color: var(--muted);
  font-size: 15px;
  font-variant-numeric: tabular-nums;
}
.vp-doc .now h3 {
  margin: 0;
  font: 650 clamp(22px, 2.1vw, 30px) / 1.35 var(--vp-font-family-base);
  letter-spacing: 0;
}
.vp-doc .now a {
  color: var(--blue);
  text-decoration-color: color-mix(in srgb, var(--blue) 40%, transparent);
  text-decoration-thickness: 2px;
}
.vp-doc .now p {
  max-width: 36em;
  min-height: 3.3em;
  margin: 6px auto 0;
  line-height: 1.65;
  text-wrap: balance;
}
.tape {
  --tall: 380px;
  --tall-phone: 320px;
  position: relative;
  margin-inline: calc(50% - 50vw);
  overflow: clip;
}
/* 影子到边上淡出，不留硬边 */
.tape :deep(canvas) {
  mask-image: linear-gradient(#000 calc(100% - 40px), transparent);
}
.grab {
  position: absolute;
  inset: 0;
  cursor: grab;
  touch-action: pan-y;
  user-select: none;
}
.grab:active {
  cursor: grabbing;
}
.steps {
  display: grid;
  grid-template-columns: auto 1fr auto;
  align-items: center;
  gap: 20px;
  max-width: 720px;
  margin-inline: auto;
}
.steps button {
  height: 44px;
  padding-inline: 18px;
  border: 1px solid var(--ink);
  font-size: 15px;
  transition: background-color 0.15s ease, scale 0.12s var(--ease-out);
}
.steps button:active {
  scale: 0.97;
}
.steps button:disabled {
  opacity: 0.35;
}
@media (hover: hover) {
  .steps button:not(:disabled):hover {
    background: var(--wash);
    transition-duration: 0s;
  }
}
.vp-doc .more {
  margin: 10px 0 0;
  font-size: 14px;
}
@media (max-width: 720px) {
  .steps {
    gap: 14px;
  }
  .steps button {
    padding-inline: 12px;
  }
  .vp-doc .now p {
    min-height: 5em;
  }
}
</style>
