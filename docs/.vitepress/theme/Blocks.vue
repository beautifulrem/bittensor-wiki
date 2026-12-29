<script setup lang="ts">
// 一张可以转动的积木图。数量由调用方算好，这里只管镜头、绘制、指认和把手。
import { computed, nextTick, onMounted, onUnmounted, ref, useId, watch } from "vue";
import { useData } from "vitepress";
import { palette, project, type Vector } from "./board";
import { useSpring } from "./motion";
import { faces, fitView, paintSolids, touch, type Handle, type Mark, type Solid } from "./solids";

const props = withDefaults(
  defineProps<{
    solids: Solid[];
    stage: Vector; // 场地的宽、高、深，镜头按它取景，数量变化时不动
    alt: string;
    marks?: Mark[];
    handles?: Handle[];
    yaw?: number;
    pitch?: number;
    pad?: Vector; // 左右、上、下留给文字的像素
    lit?: string; // 要点亮的积木，可与图例或表格联动
  }>(),
  { marks: () => [], handles: () => [], yaw: -0.42, pitch: 0.5, pad: () => [28, 36, 28] as Vector, lit: undefined },
);
const emit = defineEmits<{ "update:lit": [key?: string]; pick: [key?: string]; drag: [key: string, value: number] }>();

const clamp = (n: number, low: number, high: number) => Math.min(high, Math.max(low, n));
const box = ref<HTMLElement>();
const size = ref({ width: 688, height: 400 });
const wide = computed(() => size.value.width / size.value.height);
const turned = ref([0, 0]); // 比默认的角度多转了多少
// 扁长的场地转多了会缩成一条，字也挤在一起，越方的才能转得越多。左右两侧都看得到
const most = computed(() => {
  const [w, , d] = props.stage;
  const side = Math.max(clamp(1.35 - 0.45 * Math.max(w / d, d / w), 0.4, 0.9), Math.abs(props.yaw) + 0.15);
  return [[-side - props.yaw, side - props.yaw], [Math.max(-0.25, 0.18 - props.pitch), 0.25]];
});
const within = (n: number, i: number, over = 0) => clamp(n, most.value[i][0] - over, most.value[i][1] + over);
// 到头以后还能再拉动一点，松手就退回来
const pose = useSpring(
  () => turned.value.map((n, i) => [props.yaw, props.pitch][i] + within(n, i) + (n - within(n, i)) * 0.25),
  600,
);
const view = computed(() => {
  const { width, height } = size.value;
  const [side, top, bottom] = props.pad;
  return fitView(pose.value[0], pose.value[1], wide.value, props.stage, [side / width, top / height, bottom / height]);
});

// 滚到眼前时，积木从底板升到自己的高度。
const shown = ref(true);
const grown = useSpring(() => [Number(shown.value)], 90);
const lift = useSpring(() => props.solids.map((solid) => Number(solid.key === props.lit)), 420);
const solids = computed(() =>
  props.solids.map((solid, i) => {
    const late = (0.5 * i) / props.solids.length;
    const rise = Math.max(0.12, grown.value[0] * (1 + late) - late);
    return { ...solid, h: solid.h * rise, y: (solid.y ?? 0) * rise + 0.12 * (lift.value[i] ?? 0) };
  }),
);

const spot = (at: Vector) => {
  const { x, y } = project(view.value, wide.value, at);
  return { left: x * 100 + "%", top: y * 100 + "%" };
};
// 印在积木上的字顺着左右方向的棱倾斜
const lean = ({ at, side }: Mark) => (side === "on" ? { rotate: slope({ at, along: [1, 0, 0] }) } : undefined);
// 这一点离图的左上角多少像素
function pixels(at: Vector) {
  const { x, y } = project(view.value, wide.value, at);
  return [x * size.value.width, y * size.value.height];
}
// 把手的数值加 1 时在屏幕上走过的像素
function travel({ at, along }: Pick<Handle, "at" | "along">) {
  const [from, to] = [at, at.map((n, i) => n + along[i]) as Vector].map(pixels);
  return [to[0] - from[0], to[1] - from[1]];
}
const slope = (handle: Pick<Handle, "at" | "along">) => {
  const [dx, dy] = travel(handle);
  return Math.atan2(dy, dx) + "rad";
};
function set({ key, min, max, step }: Handle, value: number) {
  const next = clamp(Math.round((value - min) / step) * step + min, min, max);
  emit("drag", key, +next.toFixed(6));
}
// 按下后把手该在的地方，图上的把手跟着弹簧走，会慢一点。指针减去 off 就是把手的中心
let held: { at: Vector; value: number; off: number[] } | undefined;
function grab(event: PointerEvent, handle: Handle) {
  if (event.button) return;
  (event.currentTarget as Element).setPointerCapture(event.pointerId);
  const { at, value } = handle;
  const [x, y] = pixels(at);
  held = { at, value, off: [event.clientX - x, event.clientY - y] };
}
function pull(event: PointerEvent, handle: Handle) {
  if (!held) return;
  const { at, value, off } = held;
  const gap = (from: Vector) => {
    const [x, y] = pixels(from);
    return [event.clientX - off[0] - x, event.clientY - off[1] - y];
  };
  if (handle.stops) {
    const far = handle.stops.map((stop) => Math.hypot(...gap(stop)));
    set(handle, handle.min + far.indexOf(Math.min(...far)) * handle.step);
    return;
  }
  const { along, min, max } = handle;
  const [[x, y], [dx, dy]] = [gap(at), travel({ at, along })];
  const next = clamp(value + (x * dx + y * dy) / (dx * dx + dy * dy), min, max);
  held = { at: at.map((n, i) => n + along[i] * (next - value)) as Vector, value: next, off };
  set(handle, next);
}
function key(event: KeyboardEvent, handle: Handle) {
  const { value, min, max, step } = handle;
  const to = {
    ArrowRight: value + step,
    ArrowUp: value + step,
    ArrowLeft: value - step,
    ArrowDown: value - step,
    PageUp: value + step * 10,
    PageDown: value - step * 10,
    Home: min,
    End: max,
  }[event.key];
  if (to === undefined) return;
  event.preventDefault();
  set(handle, to);
}

// 没有显卡时只画三种：实心、灰、斜线
const tone = (solid: Solid) => Math.round((solid.tone ?? 0) * 2) / 2;
const hatch = useId();

const canvas = ref<HTMLCanvasElement>();
const drawn = ref(false);
const { isDark } = useData();
let colors: ReturnType<typeof palette>;
// 灯跟着指针走。没有指着图时升到高处，黑积木上就不留一团光斑。
const over = ref(false);
const near = useSpring(() => [Number(over.value)]);
let lamp = [0, 0];
let seen = false;
let frame = 0;
function paint() {
  frame = 0;
  if (!canvas.value) return;
  const stripes = Math.min(16, size.value.width / props.stage[0] / 8); // 斜线约 8 像素一条，图小了也数得清
  const light: Vector = [lamp[0], 2.4 + 16 * (1 - near.value[0]), lamp[1]];
  const high = Math.max(...lift.value);
  drawn.value = paintSolids(canvas.value, solids.value, view.value, { ...colors, lamp: light, stripes }, lift.value.indexOf(high), high);
}
function refresh() {
  if (seen) frame ||= requestAnimationFrame(paint);
}
// 纸上总是浅色，还没滚到的图也要长好
function finish() {
  shown.value = true;
  grown.value = [1];
  colors = palette(canvas.value!, false);
  paint();
}
function dress() {
  colors = palette(canvas.value!, isDark.value);
  refresh();
}

let turn: { x: number; y: number; on: boolean } | undefined;
function press(event: PointerEvent) {
  if (!event.button) turn = { x: event.clientX, y: event.clientY, on: false };
}
function move(event: PointerEvent) {
  if (turn) {
    const [dx, dy] = [event.clientX - turn.x, event.clientY - turn.y];
    const mouse = event.pointerType === "mouse"; // 手指上下划是翻页，只有鼠标能上下转
    if (turn.on) turned.value = [dx * -0.006, mouse ? dy * 0.004 : 0].map((n, i) => within(turned.value[i] + n, i, 0.3));
    else if ((mouse ? Math.hypot(dx, dy) : Math.abs(dx)) < 6) return;
    else canvas.value!.setPointerCapture(event.pointerId);
    turn = { x: event.clientX, y: event.clientY, on: true };
    return;
  }
  const { left, top, width, height } = box.value!.getBoundingClientRect();
  const at = touch(view.value, wide.value, (event.clientX - left) / width, (event.clientY - top) / height, solids.value);
  lamp = [at.x, at.z];
  over.value = true;
  const key = props.solids[at.found]?.key;
  emit("update:lit", key);
  if (event.type === "pointerup") emit("pick", key); // 点一下，没有拖动
  refresh();
}
function release(event: PointerEvent) {
  const tapped = turn && !turn.on && event.type === "pointerup";
  turn = undefined;
  turned.value = turned.value.map((n, i) => within(n, i));
  if (tapped) move(event);
}
function leave(event: PointerEvent) {
  over.value = false;
  if (event.pointerType === "mouse" && !turn) emit("update:lit", undefined);
}

let resize: ResizeObserver | undefined;
let sight: IntersectionObserver | undefined;
onMounted(() => {
  shown.value = canvas.value!.getBoundingClientRect().top < innerHeight;
  dress();
  resize = new ResizeObserver(([{ contentRect: { width, height } }]) => {
    if (!width) return;
    const ratio = Math.min(devicePixelRatio, 2);
    size.value = { width: box.value!.clientWidth, height };
    canvas.value!.width = width * ratio;
    canvas.value!.height = height * ratio;
    if (seen) paint();
  });
  resize.observe(canvas.value!);
  sight = new IntersectionObserver(([entry]) => {
    seen = entry.isIntersecting;
    if (entry.intersectionRatio > 0.3) shown.value = true;
    refresh();
  }, { threshold: [0, 0.35] });
  sight.observe(canvas.value!);
  addEventListener("beforeprint", finish);
  addEventListener("afterprint", dress);
});
onUnmounted(() => {
  resize?.disconnect();
  sight?.disconnect();
  removeEventListener("beforeprint", finish);
  removeEventListener("afterprint", dress);
  cancelAnimationFrame(frame);
});
defineExpose({ drawn });
watch([solids, view, near], refresh);
watch(isDark, () => nextTick(dress));
</script>

<template>
  <div ref="box" class="blocks" :class="{ rising: grown[0] < 0.8 }" :style="{ '--wide': wide }">
    <svg v-if="!drawn" :viewBox="`0 0 ${wide * 100} 100`" aria-hidden="true">
      <pattern :id="hatch" width="1.4" height="1.4" patternUnits="userSpaceOnUse" patternTransform="rotate(-45)">
        <path d="M0 0h1.4v1.4H0z" fill="var(--paper)" />
        <path d="M0 0h1.4v.4H0z" fill="var(--ink)" />
      </pattern>
      <polygon
        v-for="({ solid, face, points }, i) in faces(view, wide, solids)"
        :key="i"
        :points="points"
        :class="[face, { blue: solid.blue, gray: tone(solid) === 0.5, cut: tone(solid) === 1 }]"
        :style="{ '--hatch': `url(#${hatch})` }"
      />
    </svg>
    <canvas
      ref="canvas"
      role="img"
      :aria-label="alt"
      @pointerdown="press"
      @pointermove="move"
      @pointerup="release"
      @pointercancel="release"
      @pointerleave="leave"
      @dblclick="turned = [0, 0]"
    ></canvas>
    <span
      v-for="mark in marks"
      :key="mark.key"
      class="mark"
      :class="[mark.side ?? 'top', { blue: mark.blue, pale: mark.pale }]"
      :style="[spot(mark.at), lean(mark)]"
    >
      {{ mark.text }}<small v-if="mark.note">{{ mark.note }}</small>
    </span>
    <span
      v-for="handle in handles"
      :key="handle.key"
      class="handle"
      role="slider"
      tabindex="0"
      :style="{ ...spot(handle.at), '--slope': slope(handle) }"
      :aria-label="handle.name"
      :aria-valuemin="handle.min"
      :aria-valuemax="handle.max"
      :aria-valuenow="handle.value"
      :aria-valuetext="handle.text"
      @pointerdown.prevent="grab($event, handle)"
      @pointermove="pull($event, handle)"
      @pointerup="held = undefined"
      @pointercancel="held = undefined"
      @keydown="key($event, handle)"
    ></span>
  </div>
</template>

<style scoped>
.blocks {
  position: relative;
  height: var(--tall, 400px);
}
canvas,
svg {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
}
/* 画布比图宽，伸进外框两边的留白，影子在那里慢慢淡出 */
canvas {
  left: calc(var(--bleed, 0px) * -1);
  width: calc(100% + var(--bleed, 0px) * 2);
  cursor: grab;
  touch-action: pan-y;
  --edge: calc(var(--bleed, 0px) + 16px);
  mask:
    linear-gradient(90deg, #0000, #000 var(--edge) calc(100% - var(--edge)), #0000) intersect,
    linear-gradient(#0000, #000 16px calc(100% - 16px), #0000);
}
canvas:active {
  cursor: grabbing;
}
polygon {
  --face: var(--ink);
  fill: color-mix(in srgb, var(--face) 88%, var(--paper));
  stroke: var(--behind, var(--paper)); /* 同色的积木挨着时也分得开 */
  stroke-width: 0.15;
}
.blue {
  --face: var(--blue);
}
.gray {
  --face: color-mix(in srgb, var(--ink) 38%, var(--paper));
}
.top {
  fill: color-mix(in srgb, var(--face) 74%, var(--paper));
}
.side {
  fill: var(--face);
}
.dark .top {
  fill: var(--face); /* 底色深，顶面要最亮 */
}
.dark .side {
  fill: color-mix(in srgb, var(--face) 70%, var(--paper));
}
.cut:not(.blue) {
  fill: var(--hatch);
  stroke: var(--ink);
  stroke-width: 0.25;
}
.mark {
  position: absolute;
  width: max-content;
  max-width: 13em;
  font-size: 14px;
  font-weight: 600;
  line-height: 1.4;
  text-align: center;
  font-variant-numeric: tabular-nums;
  pointer-events: none;
  /* 压到积木或线上时仍看得清 */
  paint-order: stroke;
  -webkit-text-stroke: 4px var(--behind, var(--paper));
  translate: -50% calc(-100% - 8px);
  transition: opacity 0.2s;
}
.rising .mark {
  opacity: 0;
}
.mark small {
  display: block;
  color: var(--muted);
  font-size: 13px;
  font-weight: 400;
}
.mark.blue {
  color: var(--blue);
}
.mark.bottom {
  translate: -50% 8px;
}
.mark.left {
  text-align: right;
  translate: calc(-100% - 10px) -50%;
}
.mark.right {
  text-align: left;
  translate: 10px -50%;
}
.mark.on {
  translate: -50% -50%;
}
.mark.pale {
  color: var(--paper);
  -webkit-text-stroke: 0;
}
/* 把手画成一个带双向箭头的方块，按下的范围更大 */
.handle {
  position: absolute;
  width: 44px;
  height: 44px;
  cursor: grab;
  touch-action: none;
  translate: -50% -50%;
}
.handle:focus-visible {
  outline: none;
}
.handle::before {
  content: "";
  position: absolute;
  inset: 8px;
  background: var(--blue);
  box-shadow: 0 0 0 2px var(--paper);
  transition: scale 0.15s var(--ease-out);
}
.handle::after {
  content: "";
  position: absolute;
  inset: 15px 12px;
  background: var(--paper);
  clip-path: polygon(0 50%, 35% 0, 35% 38%, 65% 38%, 65% 0, 100% 50%, 65% 100%, 65% 62%, 35% 62%, 35% 100%);
  rotate: var(--slope);
}
.handle:active {
  cursor: grabbing;
}
.handle:active::before {
  scale: 1.15;
}
.handle:focus-visible::before {
  outline: 2px solid var(--ink);
  outline-offset: 4px;
}
@media (hover: hover) {
  .handle:hover::before {
    scale: 1.1;
  }
}
@media (max-width: 720px) {
  .blocks {
    height: var(--tall-phone, 300px);
  }
  .handle::before {
    inset: 10px;
  }
  .handle::after {
    inset: 16px 14px;
  }
}
/* 纸的宽度和屏幕不同，保持画好时的长宽比，积木才不会压扁 */
@media print {
  .blocks {
    height: auto;
    aspect-ratio: var(--wide);
    print-color-adjust: exact; /* 不然字的白边会被加深 */
  }
  .handle {
    display: none;
  }
}
</style>
