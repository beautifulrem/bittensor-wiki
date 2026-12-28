<script setup lang="ts">
import { computed, nextTick, onMounted, onUnmounted, ref, shallowRef, watch } from "vue";
import { useData } from "vitepress";
import { createBoard, cut, LENS, pick, project, type Block, type Vector } from "./board";
import { follow } from "./live";
import { useSpring } from "./motion";
import network from "./network.json";

const subnets = network.subnets;
const last = subnets.length - 1;
const richest = Math.max(...subnets.map((s) => s.tao));
const heights = subnets.map((s) => 0.26 + 1.6 * Math.sqrt(s.tao / richest));
const percent = (share: number) => (share * 100).toFixed(share < 0.01 ? 2 : 1) + "%";
const daily = (n: number) => (subnets[n].tao ? `${subnets[n].tao} TAO` : "不足 0.01 TAO");
const nameOf = (n: number) => `SN${subnets[n].netuid} ${subnets[n].name}`.trim();
const clamp = (n: number, low: number, high: number) => Math.min(high, Math.max(low, n));

const seats = ref(subnets.map((s) => s.uids));
const cuts = shallowRef(subnets.map((s) => cut(s.paid, s.owned)));
const find = (test: (pieces: (typeof cuts.value)[number]) => boolean) => cuts.value.findIndex(test);
const most = Math.max(...cuts.value.map((pieces) => pieces.length));
const examples = [
  { label: "人人有份", row: find((pieces) => pieces.length === most) },
  { label: "一人全拿", row: find((pieces) => pieces.length === 1 && !pieces[0].owned) },
  { label: "全部销毁", row: find((pieces) => pieces.every((piece) => piece.owned)) },
].filter((example) => example.row >= 0);

const row = ref(Math.max(0, subnets.findIndex((s) => s.netuid === 64)));
const reading = computed(() => {
  const pieces = cuts.value[row.value];
  return {
    paid: pieces.length,
    top: Math.max(...pieces.map((piece) => piece.share)),
    owned: pieces.reduce((n, piece) => n + (piece.owned ? piece.share : 0), 0),
  };
});

// 沙盘按子网编号从后往前、从左到右排。窄屏改成竖着排。
const size = ref({ width: 0, height: 0 });
const wide = computed(() => size.value.width / size.value.height || 1);
const [LANDSCAPE, PORTRAIT] = [19, 12];
const columns = computed(() => (wide.value > 1.6 ? LANDSCAPE : PORTRAIT));
const lines = computed(() => Math.ceil(subnets.length / columns.value));
const homes = computed(() =>
  subnets.map((_, n) => ({
    x: (n % columns.value) - (columns.value - 1) / 2,
    z: Math.floor(n / columns.value) - (lines.value - 1) / 2,
  })),
);

const close = ref(false);
const turn = ref({ yaw: -0.4, pitch: 0.6 });
const pointer = ref<{ x: number; z: number; across: number; block?: number; piece?: number }>();
const view = useSpring(() => {
  const home = homes.value[row.value];
  const { yaw, pitch } = turn.value;
  const [sin, cos] = [Math.sin(Math.abs(yaw)), Math.cos(yaw)];
  const span = columns.value * cos + lines.value * sin;
  const deep = (columns.value * sin + lines.value * cos) * Math.sin(pitch) + 1.5;
  const { x = home.x - 3, z = home.z + 3, across = 0 } = pointer.value ?? {};
  return [
    yaw + across * 0.08,
    pitch,
    close.value ? 10 : LENS * 0.74 * Math.max(span / wide.value, deep),
    home.x * (close.value ? 1 : 0.35),
    close.value ? 1 : 0.3,
    home.z * (close.value ? 1 : 0.35),
    x,
    z,
    close.value ? 6 : 40,
  ];
}, 70);
const camera = () => {
  const [yaw, pitch, distance, x, y, z, , , reach] = view.value;
  return { yaw, pitch, distance, x, y, z, reach };
};
const picked = useSpring(() => subnets.map((_, n) => Number(n === row.value)));
// 指针经过时，附近的积木跟着鼓起来。末位是指着的那一小块。
const swell = useSpring(() => {
  const at = pointer.value;
  return [
    ...homes.value.map(({ x, z }) =>
      at ? 0.3 * Math.exp(-((x - at.x) ** 2 + (z - at.z) ** 2) / 1.8) : 0,
    ),
    Number(at?.block === row.value),
  ];
});

// 按时间走的动作：开场升起、新区块发放 TAO、结算后重切。
const events = new Map<number, number>(); // 子网序号对应的结算时刻
const SINK = 380;
const SETTLE = 3600;
const SWEEP = 2200;
let opened = 0;
let minted = -SWEEP; // 最近一个新区块到达的时刻
let still = false;

function blocks(now: number): Block[] {
  const list = homes.value.map(({ x, z }, n) => {
    const on = picked.value[n];
    let height = heights[n] + swell.value[n] + 0.4 * on;
    let tint = on;
    if (!still) {
      const delay = Math.hypot(x, z) * 55;
      const rise = clamp((now - opened - delay) / 900, 0, 1);
      height *= 1 - (1 - rise) ** 4;
      // 每个新区块都给子网发 TAO，分得越多鼓得越高
      const front = ((now - minted) / SWEEP - 0.5) * (columns.value + 6);
      height += (0.05 + 0.45 * (heights[n] - 0.26)) * Math.exp(-((x + z * 0.4 - front) ** 2) / 1.6);
      for (const [m, start] of events) {
        const t = now - start - SINK;
        if (m === n) {
          const left = t < 0 ? -t / SINK : clamp(t / 700, 0, 1);
          height *= t < 0 ? left : 1 - (1 - left) ** 3;
          tint = Math.max(tint, clamp(1.4 - t / (SETTLE - 900), 0, 1));
        } else if (t > 0) {
          const far = Math.hypot(x - homes.value[m].x, z - homes.value[m].z);
          height += 0.34 * Math.exp(-((far - t / 260) ** 2) / 1.1 - t / 1100);
        }
      }
    }
    return { x, z, height, spread: on, tint };
  });
  // 选中的积木散开时，邻居让出位置。
  picked.value.forEach((on, m) => {
    if (on < 0.001) return;
    const from = homes.value[m];
    list.forEach((block, n) => {
      if (n === m) return;
      const [dx, dz] = [homes.value[n].x - from.x, homes.value[n].z - from.z];
      const far = Math.hypot(dx, dz);
      const push = (0.3 * on * Math.exp(-((far - 1) ** 2) / 5)) / far;
      block.x += dx * push;
      block.z += dz * push;
    });
  });
  return list;
}

const canvas = ref<HTMLCanvasElement>();
const failed = ref(false);
let board: ReturnType<typeof createBoard>;
let colors: { ink: Vector; paper: Vector; blue: Vector; dark: boolean };
let shown: Block[] = [];
let frame = 0;
let seen = true;
let sharp = 1; // 画面跟不上时，活动中降低分辨率，停下来再补一帧清晰的
let pace = 16;
let painted = 0;
let rest = 0;
function fit(scale = sharp) {
  const ratio = Math.min(devicePixelRatio, 2) * scale;
  canvas.value!.width = size.value.width * ratio;
  canvas.value!.height = size.value.height * ratio;
}
const tip = shallowRef<{ text: string; x: number; y: number }>();

function paint(now: number) {
  frame = 0;
  if (!board || !size.value.width) return;
  if (now - painted < 400) pace += (now - painted - pace) * 0.1;
  painted = now;
  if (pace > 24 && sharp > 0.5) {
    sharp *= 0.8;
    pace = 16;
  }
  if (sharp < 1) {
    fit();
    clearTimeout(rest);
    rest = window.setTimeout(() => {
      fit(1);
      render(performance.now());
    }, 200);
  }
  render(now);
  for (const [n, start] of events) if (now - start > SETTLE + SINK) events.delete(n);
  if (!still && (events.size || now - opened < 1900 || now - minted < SWEEP)) refresh();
}
function render(now: number) {
  shown = blocks(now);
  const at = pointer.value;
  const ids = at?.block === row.value ? at : undefined;
  let hovered = -1;
  if (ids) {
    hovered = ids.piece!;
    for (let n = 0; n < row.value; n++) hovered += cuts.value[n].length;
  }
  const lamp: Vector = [view.value[6], 2.4, view.value[7]];
  board?.draw(shown, camera(), { ...colors, lamp }, hovered, swell.value[swell.value.length - 1]);
  label();
}
function refresh() {
  if (seen) frame ||= requestAnimationFrame(paint);
}

function label() {
  const at = pointer.value;
  const n = at?.block;
  tip.value = undefined;
  if (at === undefined || n === undefined) return;
  const { x, z, height, spread } = shown[n];
  const piece = cuts.value[n][at.piece!];
  const own = n === row.value;
  const out = own ? 0.88 * (1 + 0.34 * spread) : 0;
  const spot = project(camera(), wide.value, [
    x + (piece.x + piece.w / 2 - 0.5) * out,
    height + 0.1,
    z + (piece.z + piece.d / 2 - 0.5) * out,
  ]);
  tip.value = {
    text: own
      ? `UID ${piece.uid} 分得 ${percent(piece.share)}${piece.owned ? "，归子网主" : ""}`
      : `${nameOf(n)}，每天 ${daily(n)}`,
    x: clamp(spot.x * size.value.width, 110, size.value.width - 110),
    y: Math.max(34, spot.y * size.value.height),
  };
}

let drag: { id: number; x: number; y: number; moved: boolean; speed: number; at: number } | undefined;
function point(event: PointerEvent) {
  const box = canvas.value!.getBoundingClientRect();
  const x = (event.clientX - box.left) / box.width;
  const y = (event.clientY - box.top) / box.height;
  pointer.value = {
    ...pick(camera(), wide.value, x, y, shown, cuts.value),
    across: x * 2 - 1,
  };
}
function rotate(dx: number, dy: number) {
  turn.value = {
    yaw: clamp(turn.value.yaw - dx, -1.15, 1.15),
    pitch: clamp(turn.value.pitch + dy, 0.3, 1.3),
  };
}
function press(event: PointerEvent) {
  if (event.button) return;
  canvas.value!.setPointerCapture(event.pointerId);
  drag = { id: event.pointerId, x: event.clientX, y: event.clientY, moved: false, speed: 0, at: event.timeStamp };
  point(event);
}
function move(event: PointerEvent) {
  if (drag?.id !== event.pointerId) return point(event);
  const [dx, dy] = [event.clientX - drag.x, event.clientY - drag.y];
  if (!drag.moved && Math.hypot(dx, dy) < 5) return;
  drag.speed = dx / Math.max(1, event.timeStamp - drag.at);
  rotate(dx * 0.006, dy * 0.005);
  Object.assign(drag, { x: event.clientX, y: event.clientY, moved: true, at: event.timeStamp });
  pointer.value = undefined;
}
function release(event: PointerEvent) {
  if (!drag) return;
  if (drag.moved) {
    if (event.timeStamp - drag.at < 60) rotate(drag.speed * 0.9, 0); // 松手后顺势再转一点
  } else if (event.type === "pointerup") {
    const n = pointer.value?.block;
    if (n === undefined) close.value = false;
    else {
      close.value = n !== row.value || !close.value || event.pointerType !== "mouse";
      row.value = n;
    }
  }
  drag = undefined;
}

const live = ref({ on: false, block: 0, latest: "" });
let stop: (() => void) | undefined;
function connect() {
  stop?.();
  stop = follow(
    subnets.map((s) => s.netuid),
    {
      block(height) {
        live.value = { ...live.value, on: true, block: height };
        minted = performance.now();
        refresh();
      },
      settled(netuid, incentive) {
        const n = subnets.findIndex((s) => s.netuid === netuid);
        const paid = incentive.map((share, uid) => [uid, share]).filter(([, share]) => share);
        if (!paid.length) return;
        const swap = () => {
          if (pointer.value?.block === n) pointer.value = undefined; // 指着的切片可能已经没有了
          seats.value[n] = incentive.length;
          cuts.value = cuts.value.map((pieces, m) => (m === n ? cut(paid, subnets[n].owned) : pieces));
          board?.fill(cuts.value);
          refresh();
        };
        live.value.latest = nameOf(n);
        if (still) return swap();
        events.set(n, performance.now());
        setTimeout(swap, SINK);
        refresh();
      },
      closed: disconnect,
    },
  );
}
function disconnect() {
  stop?.();
  stop = undefined;
  live.value.on = false;
}

const { isDark } = useData();
function dress() {
  const style = getComputedStyle(canvas.value!);
  const color = (name: string) => {
    const hex = style.getPropertyValue(name).trim().slice(1);
    const digits = hex.length === 3 ? hex.replace(/./g, "$&$&") : hex;
    return [0, 2, 4].map((i) => (parseInt(digits.slice(i, i + 2), 16) / 255) ** 2.2) as Vector;
  };
  colors = { ink: color("--ink"), paper: color("--paper"), blue: color("--blue"), dark: isDark.value };
  refresh();
}
function build() {
  // 横排和竖排共用一块够大的底板
  board = createBoard(canvas.value!, LANDSCAPE, Math.ceil(subnets.length / PORTRAIT));
  failed.value = !board;
  board?.fill(cuts.value);
  dress();
}
let resize: ResizeObserver | undefined;
let sight: IntersectionObserver | undefined;
onMounted(() => {
  still = matchMedia("(prefers-reduced-motion: reduce)").matches;
  opened = performance.now();
  build();
  resize = new ResizeObserver(([entry]) => {
    size.value = { width: entry.contentRect.width, height: entry.contentRect.height };
    fit(1);
    paint(performance.now());
  });
  resize.observe(canvas.value!);
  sight = new IntersectionObserver(([entry]) => {
    seen = entry.isIntersecting;
    refresh();
  });
  sight.observe(canvas.value!);
  connect();
});
onUnmounted(() => {
  resize?.disconnect();
  sight?.disconnect();
  cancelAnimationFrame(frame);
  clearTimeout(rest);
  disconnect();
});
watch([view, picked, swell, pointer], refresh);
watch(isDark, () => nextTick(dress));

function jump(to: number) {
  pointer.value = undefined;
  row.value = to;
}
</script>

<template>
  <div class="field">
    <slot />
    <div class="readout">
      <p class="subnet">{{ nameOf(row) }}</p>
      <p aria-live="polite">
        每天分到 {{ daily(row) }}。{{ seats[row] }} 个 UID 里有 {{ reading.paid }}
        个拿到激励，最高的一个占 {{ percent(reading.top) }}。<template v-if="reading.owned >= 0.0005">
          其中 {{ percent(reading.owned) }} 归子网主名下，会被销毁或回收。</template
        >
      </p>
    </div>
    <div v-show="!failed" class="scene">
      <canvas
        ref="canvas"
        aria-hidden="true"
        :class="{ aimed: pointer?.block !== undefined }"
        @pointermove="move"
        @pointerdown="press"
        @pointerup="release"
        @pointercancel="release"
        @pointerleave="$event.pointerType === 'mouse' && (pointer = undefined)"
        @webglcontextlost.prevent
        @webglcontextrestored="build"
      />
      <span v-if="tip" class="tip" :style="{ translate: `${tip.x}px ${tip.y}px` }"><b>{{ tip.text }}</b></span>
    </div>
    <div class="controls">
      <label>
        <span>换一个子网</span>
        <input
          v-fill
          type="range"
          min="0"
          :max="last"
          :value="row"
          :aria-valuetext="nameOf(row)"
          @input="jump(+($event.target as HTMLInputElement).value)"
        />
      </label>
      <button
        v-for="example in examples"
        :key="example.label"
        type="button"
        :aria-pressed="row === example.row"
        @click="jump(example.row)"
      >
        {{ example.label }}
      </button>
      <button type="button" :aria-pressed="close" @click="close = !close">拉近看</button>
    </div>
    <p class="live">
      <template v-if="live.on">
        主网区块 {{ live.block.toLocaleString("en-US") }}<template v-if="live.latest">，最近结算的是 {{ live.latest }}，已按新激励重切</template>。
      </template>
      <template v-else-if="live.block">已停止更新，停在主网区块 {{ live.block.toLocaleString("en-US") }}。</template>
      <template v-else>未连接主网，显示区块 {{ network.block.toLocaleString("en-US") }} 的快照。</template>
      <button type="button" @click="live.on ? disconnect() : connect()">
        {{ live.on ? "停止实时更新" : "连接主网" }}
      </button>
    </p>
    <p v-if="failed" class="live">这台设备没有可用的显卡加速，积木图没有显示。</p>
    <p class="source">
      一块积木是一个子网，共 {{ subnets.length }} 个，越高表示每天分到的 TAO 越多。链按激励把它切开，切面多大，这个
      UID 就分得多少。拖动可以转着看，点一块会拉近。带斜纹的归子网主名下，其余归矿工。只看机制 0，TAO 和归属取自区块
      {{ network.block.toLocaleString("en-US") }}。
    </p>
  </div>
</template>

<style scoped>
.field {
  display: grid;
  grid-template-columns: minmax(0, 1.25fr) minmax(0, 1fr);
  gap: 0 clamp(24px, 4vw, 64px);
  margin-top: clamp(24px, 3vw, 44px);
}
.readout {
  align-self: end;
  min-height: 7.4em;
}
.readout p {
  max-width: 34em;
  margin: 0;
  line-height: 1.65;
  font-variant-numeric: tabular-nums;
  text-wrap: pretty;
}
.readout .subnet {
  margin-bottom: 4px;
  color: var(--blue);
  font-size: clamp(22px, 2.1vw, 30px);
  font-weight: 600;
  line-height: 1.3;
}
.scene {
  position: relative;
  grid-column: 1 / -1;
  margin-inline: calc(50% - 50vw);
}
canvas {
  display: block;
  width: 100%;
  height: clamp(380px, 62svh, 680px);
  cursor: grab;
  touch-action: pan-y;
  user-select: none;
  /* 积木伸出画面时逐渐隐去，不留硬边 */
  mask-image: linear-gradient(transparent, #000 56px, #000 calc(100% - 56px), transparent);
}
canvas.aimed {
  cursor: pointer;
}
canvas:active {
  cursor: grabbing;
}
.tip {
  position: absolute;
  top: -34px;
  left: -110px;
  width: 220px;
  font-size: 14px;
  font-weight: 600;
  line-height: 1.5;
  text-align: center;
  font-variant-numeric: tabular-nums;
  pointer-events: none;
}
.tip b {
  padding: 3px 8px;
  background: var(--paper);
  font-weight: inherit;
  box-decoration-break: clone;
}
.controls {
  grid-column: 1 / -1;
  display: flex;
  flex-wrap: wrap;
  align-items: end;
  gap: 8px;
  margin-top: 18px;
}
label {
  flex: 1 1 260px;
  margin-right: 24px;
  font-size: 14px;
}
.controls button {
  height: 44px;
  padding-inline: 16px;
  border: 1px solid var(--ink);
  font-size: 15px;
  transition: background-color 0.15s ease;
}
.controls button[aria-pressed="true"] {
  background: var(--ink);
  color: var(--paper);
}
@media (hover: hover) {
  .controls button:not([aria-pressed="true"]):hover {
    background: var(--ground);
  }
}
.live,
.source {
  grid-column: 1 / -1;
  max-width: 58em;
  margin: 14px 0 0;
  font-size: 14px;
  line-height: 1.7;
  font-variant-numeric: tabular-nums;
}
.live button {
  margin-left: 8px;
  color: var(--blue);
  text-decoration: underline;
  text-underline-offset: 3px;
}
.source {
  margin-top: 4px;
  color: var(--muted);
}
@media (max-width: 860px) {
  .field {
    grid-template-columns: minmax(0, 1fr);
  }
  .readout {
    margin-top: 24px;
    min-height: 8.8em;
  }
  canvas {
    height: 350px;
  }
  .controls button {
    flex: 1;
    padding-inline: 6px;
  }
  label {
    flex-basis: 100%;
    margin-right: 0;
  }
}
</style>
