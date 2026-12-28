<script setup lang="ts">
import { computed, ref } from "vue";
import { dragWithin, useSpring } from "./motion";

type Curve = (x: number) => number;
const props = defineProps<{
  to: number; // 横轴从 0 画到这里
  step: number; // 方向键每次走多远
  start: number; // 读数线一开始停在哪里
  top: number; // 纵轴最大值
  solids: { f: Curve; tone: "said" | "paid" | "rest" }[]; // 从后往前叠的实心面
  line?: { f: Curve; tone: "said" | "paid" }; // 画在最前面的线
  x: [number, string][];
  y: [number, string][];
  say: (x: number) => string;
}>();

const at = ref(props.start);
const drawn = useSpring(() => [at.value], 800);
const share = computed(() => (drawn.value[0] / props.to) * 100);
function set(x: number) {
  const step = Math.round(x / props.step) * props.step;
  at.value = +Math.min(props.to, Math.max(0, step)).toFixed(4);
}
const drag = dragWithin((x) => set(x * props.to));
function hover(event: PointerEvent) {
  if (event.pointerType === "mouse" && !event.buttons) set((event.offsetX / (event.currentTarget as HTMLElement).clientWidth) * props.to);
}
function key(event: KeyboardEvent) {
  const by = { ArrowRight: 1, ArrowUp: 1, ArrowLeft: -1, ArrowDown: -1, PageUp: 10, PageDown: -10 }[event.key];
  const goal = event.key === "Home" ? 0 : event.key === "End" ? props.to : by && at.value + by * props.step;
  if (goal === undefined) return;
  event.preventDefault();
  set(goal);
}

const high = (f: Curve, x: number) => Math.round((1 - f(x) / props.top) * 1e4) / 100;
function path(f: Curve) {
  // 贴着底边的一丝不画，免得推出一片虚影
  const points = Array.from({ length: 101 }, (_, i) => high(f, (i / 100) * props.to));
  return "M" + points.map((y, i) => `${i} ${y > 99.5 ? 100 : y}`).join("L");
}
const dots = computed(() => [...props.solids, ...(props.line ? [props.line] : [])]);
</script>

<template>
  <div class="plot">
    <div class="field" v-on="drag" @pointermove="hover">
      <span v-for="[value, text] in y" :key="value" class="rung" :style="{ top: (1 - value / top) * 100 + '%' }">
        {{ text }}
      </span>
      <svg class="solid" :class="solids[0].tone" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
        <path v-for="(s, i) in solids" :key="i" :class="s.tone" :d="path(s.f) + 'V100H0Z'" />
      </svg>
      <i v-for="(s, i) in solids" :key="i" class="edge" :class="s.tone" :style="{ top: high(s.f, to) + '%' }"></i>
      <svg v-if="line" class="line" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
        <path :d="path(line.f)" />
        <path :class="line.tone" :d="path(line.f)" />
      </svg>
      <div class="reader" :style="{ left: share + '%' }">
        <i v-for="(s, i) in dots" :key="i" :class="s.tone" :style="{ top: high(s.f, drawn[0]) + '%' }"></i>
        <span
          class="grip"
          role="slider"
          tabindex="0"
          aria-label="读数位置"
          aria-valuemin="0"
          :aria-valuemax="to"
          :aria-valuenow="at"
          :aria-valuetext="say(at)"
          @keydown="key"
        ></span>
      </div>
      <output aria-hidden="true" :style="{ left: share + '%', translate: -share + '%' }">{{ say(at) }}</output>
    </div>
    <div class="axis">
      <span v-for="[value, text] in x" :key="value" :style="{ '--at': (value / to) * 100 }">{{ text }}</span>
    </div>
  </div>
</template>

<style scoped>
.plot {
  margin: 48px 52px 0 0;
}
.field {
  position: relative;
  height: 200px;
  border-bottom: 2px solid var(--ink);
  cursor: ew-resize;
  touch-action: pan-y;
  user-select: none;
}
.field > * {
  pointer-events: none;
}
/* 刻度线从实心块后面穿过去，数字写在右边 */
.rung {
  position: absolute;
  inset-inline: 0 -52px;
  border-bottom: 1px solid var(--line);
  color: var(--muted);
  font-size: 13px;
  line-height: 18px;
  text-align: right;
  translate: 0 -100%;
}
svg {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  overflow: visible;
}
/* 把整个轮廓往右上推 10 像素，补出顶面 */
.solid {
  filter: drop-shadow(1px -1px 0 var(--lid)) drop-shadow(2px -2px 0 var(--lid))
    drop-shadow(4px -4px 0 var(--lid)) drop-shadow(3px -3px 0 var(--lid));
}
.solid path {
  fill: var(--face);
}
.edge {
  position: absolute;
  bottom: 0;
  left: 100%;
  width: 10px;
  background: var(--side);
  transform: skewY(-45deg);
  transform-origin: 0 0;
}
.line path {
  fill: none;
  stroke: var(--face, var(--paper));
  stroke-width: 4;
  vector-effect: non-scaling-stroke;
}
.line path:first-child {
  stroke-width: 7;
}
.reader {
  position: absolute;
  inset-block: 0;
}
.reader::before {
  content: "";
  position: absolute;
  inset: -14px -1px 0;
  background: var(--ink);
  box-shadow: 0 0 0 1px var(--paper);
}
.reader i {
  position: absolute;
  width: 12px;
  height: 12px;
  border-radius: 50%;
  background: var(--face);
  box-shadow: 0 0 0 2px var(--paper);
  translate: -50% -50%;
}
output {
  position: absolute;
  bottom: calc(100% + 13px);
  padding: 2px 9px;
  background: var(--ink);
  color: var(--paper);
  font-size: 14px;
  font-weight: 600;
  line-height: 22px;
  white-space: nowrap;
}
/* 与立体图同一个把手 */
.grip {
  position: absolute;
  bottom: -15px;
  width: 28px;
  height: 28px;
  background: var(--blue);
  box-shadow: 0 0 0 2px var(--paper);
  translate: -50%;
  transition: scale .15s var(--ease-out);
}
.grip::after {
  content: "";
  position: absolute;
  inset: 7px 4px;
  background: var(--paper);
  clip-path: polygon(0 50%, 35% 0, 35% 38%, 65% 38%, 65% 0, 100% 50%, 65% 100%, 65% 62%, 35% 62%, 35% 100%);
}
.field:active .grip {
  scale: 1.15;
}
.grip:focus-visible {
  outline: 2px solid var(--ink);
  outline-offset: 4px;
}
.plot .axis {
  margin: 14px 0 0;
}
@media (max-width: 720px) {
  .plot {
    margin-right: 44px;
  }
  .rung {
    right: -44px;
  }
}
</style>
