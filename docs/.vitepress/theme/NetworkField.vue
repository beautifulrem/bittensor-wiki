<script setup lang="ts">
import { computed, nextTick, onMounted, onUnmounted, ref, watch } from "vue";
import { useData } from "vitepress";
import { useSpring } from "./motion";
import network from "./network.json";

const subnets = network.subnets;
const last = subnets.length - 1;
const percent = (share: number) => (share * 100).toFixed(share < 0.01 ? 2 : 1) + "%";
const find = (test: (s: (typeof subnets)[number]) => boolean) => subnets.findIndex(test);

const most = Math.max(...subnets.map((s) => s.paid.length));
const examples = [
  { label: "人人有份", row: find((s) => s.paid.length === most) },
  { label: "一人全拿", row: find((s) => s.paid.length === 1 && !s.owner) },
  { label: "全部销毁", row: find((s) => s.owner === 1) },
].filter((example) => example.row >= 0);

const row = ref(Math.max(0, find((s) => s.netuid === 64)));
const across = ref<number>(); // 指针的横向位置，0 到 1
const chosen = computed(() => subnets[row.value]);
const title = computed(() => `SN${chosen.value.netuid} ${chosen.value.name}`);
const top = computed(() => Math.max(...chosen.value.paid.map(([, share]) => share)) / 10000);
const place = (uid: number, uids: number) => (uid + 0.5) / uids;
const pointed = computed(() => {
  const { paid, uids } = chosen.value;
  const x = across.value;
  if (x === undefined) return;
  return paid.reduce((a, b) =>
    Math.abs(place(b[0], uids) - x) < Math.abs(place(a[0], uids) - x) ? b : a,
  );
});

// 选中的行原地不动，它后面的行往上让，露出这一行的尖峰。
const lens = useSpring(() => [row.value]);
const { isDark } = useData();
const canvas = ref<HTMLCanvasElement>();
const size = ref({ width: 0, height: 0 });
let colors = { ink: "", ground: "", blue: "" };
let grown = 1;
let frame = 0;

const peak = computed(() => Math.min(84, size.value.height * 0.17));
function rowAt(n: number) {
  const t = n / last;
  const { width, height } = size.value;
  const wide = width * (0.7 + 0.3 * t);
  const first = peak.value * 1.7;
  return {
    left: (width - wide) / 2,
    wide,
    y: first + (height - first - 6) * (0.62 * t + 0.38 * t * t),
    t,
  };
}
function lift(n: number) {
  const gap = lens.value[0] - n;
  return peak.value * 1.15 * Math.min(1, Math.max(0, gap));
}

const tip = computed(() => {
  if (!pointed.value) return;
  const { left, wide, y } = rowAt(row.value);
  const [uid, share] = pointed.value;
  return {
    text: `UID ${uid} 分得 ${percent(share / 10000)}`,
    x: Math.min(size.value.width - 90, Math.max(90, left + wide * place(uid, chosen.value.uids))),
    y: y - peak.value * (share / 10000) ** 0.42,
  };
});

function draw() {
  const ctx = canvas.value?.getContext("2d");
  if (!ctx || !size.value.width) return;
  const ratio = canvas.value!.width / size.value.width;
  ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
  ctx.clearRect(0, 0, size.value.width, size.value.height);
  ctx.lineJoin = "round";
  ctx.fillStyle = colors.ground;
  subnets.forEach(({ paid, uids }, n) => {
    const { left, wide, y: base, t } = rowAt(n);
    const y = base - lift(n);
    const on = n === row.value;
    const tall = peak.value * (on ? 1 : 0.4 + 0.45 * t);
    const half = Math.min(size.value.width / 200, Math.max(wide / uids / 2, 1.4));
    ctx.beginPath();
    ctx.moveTo(left, y);
    for (const [uid, share] of paid) {
      const u = place(uid, uids);
      // 首次出现时，从 UID 0 到末位依次长出来
      const rise = Math.min(1, Math.max(0, grown * 1.7 - u * 0.7));
      const x = left + wide * u;
      ctx.lineTo(x - half, y);
      ctx.lineTo(x, y - tall * (share / 10000) ** 0.42 * (1 - (1 - rise) ** 3));
      ctx.lineTo(x + half, y);
    }
    ctx.lineTo(left + wide, y);
    ctx.fill();
    ctx.strokeStyle = on ? colors.blue : colors.ink;
    ctx.globalAlpha = on ? 1 : 0.3 + 0.6 * t;
    ctx.lineWidth = on ? 1.8 : 0.9;
    ctx.stroke();
    ctx.globalAlpha = 1;
  });
}

function paint() {
  const style = getComputedStyle(canvas.value!);
  colors = {
    ink: style.getPropertyValue("--ink"),
    ground: style.getPropertyValue("--paper"),
    blue: style.getPropertyValue("--blue"),
  };
  draw();
}

let observer: ResizeObserver | undefined;
onMounted(() => {
  observer = new ResizeObserver(([entry]) => {
    const { width, height } = entry.contentRect;
    const ratio = Math.min(devicePixelRatio, 2);
    canvas.value!.width = width * ratio;
    canvas.value!.height = height * ratio;
    size.value = { width, height };
    draw();
  });
  observer.observe(canvas.value!);
  paint();
  if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  const start = performance.now();
  const grow = (now: number) => {
    grown = Math.min(1, Math.max(0, now - start) / 1300);
    draw();
    if (grown < 1) frame = requestAnimationFrame(grow);
  };
  grown = 0;
  frame = requestAnimationFrame(grow);
});
onUnmounted(() => {
  observer?.disconnect();
  cancelAnimationFrame(frame);
});
watch([lens, row], draw, { flush: "post" });
watch(isDark, () => nextTick(paint));

function point(event: PointerEvent) {
  const box = canvas.value!.getBoundingClientRect();
  const y = event.clientY - box.top;
  let near = 0;
  for (let n = 1; n <= last; n++) {
    if (Math.abs(rowAt(n).y - y) < Math.abs(rowAt(near).y - y)) near = n;
  }
  row.value = near;
  const { left, wide } = rowAt(near);
  across.value = Math.min(1, Math.max(0, (event.clientX - box.left - left) / wide));
}
function jump(to: number) {
  across.value = undefined;
  row.value = to;
}
</script>

<template>
  <div class="field">
    <slot />
    <div class="readout">
      <p class="subnet">{{ title }}</p>
      <p aria-live="polite">
        {{ chosen.uids }} 个 UID 里有 {{ chosen.paid.length }} 个拿到激励，最高的一个占
        {{ percent(top) }}。<template v-if="chosen.owner >= 0.0005">
          其中 {{ percent(chosen.owner) }} 归子网主名下，会被销毁或回收。</template
        >
      </p>
    </div>
    <div class="scene">
      <canvas
        ref="canvas"
        aria-hidden="true"
        @pointermove="point"
        @pointerdown="point"
        @pointerleave="across = undefined"
      />
      <span v-if="tip" class="tip" :style="{ translate: `${tip.x}px ${tip.y}px` }">{{ tip.text }}</span>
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
          :aria-valuetext="title"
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
    </div>
    <p class="source">
      主网区块 {{ network.block.toLocaleString("en-US") }} 的真实激励，只看机制 0。每条线是一个子网，共
      {{ subnets.length }} 个。横向是它的 UID，尖峰越高，这个 UID 分得越多。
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
  height: clamp(340px, 56svh, 600px);
  cursor: crosshair;
  touch-action: pan-y;
}
.tip {
  position: absolute;
  top: -30px;
  left: 0;
  margin-left: -80px;
  width: 160px;
  color: var(--blue);
  font-size: 14px;
  font-weight: 600;
  line-height: 1.5;
  text-align: center;
  font-variant-numeric: tabular-nums;
  pointer-events: none;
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
.source {
  grid-column: 1 / -1;
  max-width: 58em;
  margin: 14px 0 0;
  color: var(--muted);
  font-size: 14px;
  line-height: 1.7;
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
    height: 340px;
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
