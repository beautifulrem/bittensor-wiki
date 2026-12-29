<script setup lang="ts">
import { computed, ref } from "vue";
import { dragWithin, keyTo, useSpring } from "./motion";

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
  const { left, width } = (event.currentTarget as Element).getBoundingClientRect();
  if (event.pointerType === "mouse" && !event.buttons) set(((event.clientX - left) / width) * props.to);
}
function key(event: KeyboardEvent) {
  const to = keyTo(event, { value: at.value, min: 0, max: props.to, step: props.step });
  if (to !== undefined) set(to);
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
          class="handle"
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
.handle {
  bottom: -38px;
  pointer-events: auto; /* 挂在底边外面，要自己接住指针 */
  translate: -50%;
}
.field:active .handle::before {
  scale: 1.15;
}
.plot .axis {
  margin: 32px 0 0;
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
