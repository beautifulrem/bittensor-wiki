<script setup lang="ts">
import { useData } from "vitepress";
import { computed, ref } from "vue";
import Blocks from "./Blocks.vue";
import { minutes, sequences, type Span } from "./incidents";
import LinkedRows from "./LinkedRows.vue";
import { useSpring } from "./motion";
import { useNarrow } from "./narrow";
import { data } from "./record.data";
import type { Handle, Mark, Solid } from "./solids";

// 一件事的经过，按真实时长画。每一行经过写在页面的表格里，这里读同一份数据。
const { page } = useData();
const name = page.value.filePath.match(/([^/]+)\.md$/)![1];
const plan = sequences[name];
const year = name.slice(0, 4);
const views = plan.views.map((view) => ({ ...view, from: minutes(view.from, year)!, to: minutes(view.to, year)! }));
const zero = views[0].from; // 时间都从这里算起，免得数太大
for (const view of views) [view.from, view.to] = [view.from - zero, view.to - zero];
const time = (text: string) => minutes(text, year)! - zero;
const spans = plan.spans.map((span, i) => {
  const from = time(span.from);
  return { ...span, key: "s" + i, from, to: span.to ? time(span.to) : from, moment: !span.to };
});
const steps = data.steps[name].flatMap(({ at, time, text }, row) => (at === undefined ? [] : [{ at: at - zero, time, text, row }]));

const at = ref(time(plan.start));
// 装得下这一刻的最短一段
const closest = (t: number) =>
  views.reduce((best, { from, to }, i) => (from <= t && t <= to && to - from < views[best].to - views[best].from ? i : best), 0);
const view = ref(closest(at.value));
// 弹簧直接跟随“时间到横坐标”的换算，放大时每一块都匀着走到新位置。
const lens = useSpring(() => {
  const { from, to } = views[view.value];
  return [1 / (to - from), from / (to - from)];
}, 170);
const cursor = useSpring(() => {
  const { from, to } = views[view.value];
  return [(at.value - from) / (to - from)];
}, 500);

const covers = (span: { from: number; to: number; moment: boolean }) =>
  span.from <= at.value + 0.01 && (at.value < span.to || (span.moment && at.value - span.from < (views[view.value].to - views[view.value].from) / 60));
const under = computed(() => spans.filter(covers));
const step = computed(() => Math.max(0, steps.filter((s) => s.at <= at.value + 0.01).length - 1));
function show(n: number) {
  at.value = steps[n].at;
  view.value = closest(at.value);
}
function zoom(n: number) {
  view.value = n;
  const { from, to } = views[n];
  if (at.value < from || at.value > to) at.value = steps.find((s) => s.at >= from)?.at ?? from;
}

const DAY = 1440;
const two = (n: number) => String(n).padStart(2, "0");
function stamp(t: number, unit: "month" | "date" | "day" | "minute" | "both") {
  const date = new Date((t + zero) * 60000);
  const [month, day] = [two(date.getUTCMonth() + 1), two(date.getUTCDate())];
  const clock = `${two(date.getUTCHours())}:${two(date.getUTCMinutes())}`;
  return { month: `${date.getUTCFullYear()}-${month}`, date: `${date.getUTCFullYear()}-${month}-${day}`, day: `${month}-${day}`, minute: clock, both: `${month}-${day} ${clock}` }[unit];
}
const now = computed(() => {
  const entry = steps[step.value];
  if (Math.abs(entry.at - at.value) < 0.02) return entry.time;
  const { from, to } = views[view.value];
  const days = (to - from) / DAY;
  return stamp(at.value, days > 150 ? "date" : days > 15 ? "day" : "both");
});
const said = computed(() => under.value.map((span) => span.say).filter(Boolean).join("，") || plan.calm);

// 左右是时间，前后分道。
const narrow = useNarrow();
const wide = computed(() => (narrow.value ? 5.6 : 10));
const lanes = Math.max(...spans.map((span) => span.lane)) + 1;
const LANE = 1.5;
const DEEP = lanes > 1 ? 0.94 : 1.2; // 道与道之间留空，前面的不挡住后面的字
const APRON = 1; // 场地前面留给刻度的地方
const Z = (lane: number) => (lane - (lanes - 1) / 2) * LANE - APRON / 2;
const TALL = [1.2, 0.68, 0.64, 0.56][lanes - 1];
const PITCH = [0.36, 0.66, 0.74, 0.8][lanes - 1];
const front = Z(lanes - 1) + DEEP / 2;
const X = (part: number) => (part - 0.5) * wide.value;
const part = (t: number) => t * lens.value[0] - lens.value[1];
const lit = ref<string>();
const pieces = computed(() =>
  spans.flatMap((span) => {
    const [a, b] = [part(span.from), part(span.to)];
    const thin = (span.moment ? 0.24 : 0.07) / wide.value; // 太短的事也留一条看得见的边
    const left = Math.max(0, a);
    const right = Math.min(1, Math.max(b, a + thin));
    return right - left > 0.001 && a < 0.999 ? [{ ...span, x: X((left + right) / 2), w: (right - left) * wide.value, h: (span.size ?? 1) * TALL }] : [];
  }),
);
const solids = computed((): Solid[] => [
  ...Array.from({ length: lanes }, (_, lane) => ({ key: "lane" + lane, x: 0, z: Z(lane), w: wide.value, d: LANE - 0.08, h: 0.06, tone: 0.5 })),
  ...pieces.value.map(({ key, x, w, h, lane, look, from }) => ({
    key,
    x,
    z: Z(lane),
    w: Math.max(0.03, w - 0.05),
    d: DEEP,
    h,
    y: 0.06,
    tone: look === "recover" ? 1 : look === "calm" ? 0.5 : 0,
    blue: Number(look === "fix" || (look === "value" && under.value.some((span) => span.from === from && span.lane === lane))),
  })),
  { key: "cursor", x: X(cursor.value[0]), z: 0.25 - APRON / 2, w: 0.07, d: lanes * LANE + 0.5, h: 0.09, blue: 1 },
  // 游标像一片薄刃，切过它碰到的每一块
  ...pieces.value
    .filter(({ x, w }) => Math.abs(X(cursor.value[0]) - x) < w / 2)
    .map(({ key, lane, h }) => ({ key: "cut" + key, x: X(cursor.value[0]), z: Z(lane), w: 0.07, d: DEEP + 0.05, h: h + 0.03, y: 0.06, blue: 1 })),
]);

const EM = computed(() => (narrow.value ? 0.28 : 0.22)); // 一个汉字在图里约多宽
const letters = (text: string) => [...text].reduce((sum, char) => sum + (char > "\u2e80" ? 1 : 0.58), 0);
const span = (text: string) => letters(text) * EM.value;
// 字印在块上；放不下就用短写法，再放不下就浮在上面，撞上别的字时再往上挪。
const labels = computed(() => {
  const taken: number[][] = [];
  const named = new Set<number>(); // 每道最宽的一块写全名，其余可以只写数
  return [...pieces.value]
    .sort((a, b) => b.w - a.w)
    .flatMap((piece): Mark[] => {
      const { key, x, w, h, lane, look, text, short = text } = piece;
      const low = h <= 0.4 && lanes === 1; // 单道视角平，矮块上写不下字
      const fits = !low && [text, short].find((t) => span(t) + 0.12 + 0.05 * lanes < w);
      if (!fits && !piece.moment && w < 0.3) return []; // 太短的留到放大时再写
      const down = (y: number, z: number) => z * Math.sin(PITCH) - y * Math.cos(PITCH); // 在画面上的高低
      if (fits) {
        named.add(lane);
        const flat = h <= 0.4; // 太矮的印在顶面
        const [y, z] = flat ? [0.06 + h, Z(lane)] : [0.06 + h * (lane < lanes - 1 ? 0.8 : 0.55), Z(lane) + DEEP / 2];
        taken.push([x - span(fits) / 2, x + span(fits) / 2, down(y, z)]);
        return [{ key, at: [x, y, z], text: fits, side: "on", pale: look !== "recover" && look !== "calm" }];
      }
      if (look === "value" && lanes > 2 && named.has(lane)) return []; // 多道的参数图不浮字，数在结果行里
      const shown = (narrow.value || look === "value") && named.has(lane) ? short : text;
      named.add(lane);
      const half = span(shown) / 2 + 0.05;
      const edge = Math.max(0, wide.value / 2 - half);
      const middle = Math.min(edge, Math.max(-edge, x));
      for (let y = 0.06 + h; y < TALL + 1.2; y += 0.08) {
        const row = down(y + EM.value, Z(lane));
        if (taken.some(([a, b, other]) => a < middle + half && middle - half < b && Math.abs(other - row) < 1.5 * EM.value)) continue;
        taken.push([middle - half, middle + half, row]);
        return [{ key, at: [middle, y, Z(lane)], text: shown }];
      }
      return [];
    });
});
const ticks = computed(() => {
  const [scale, shift] = lens.value;
  const [from, to] = [shift / scale, (shift + 1) / scale];
  const most = narrow.value ? 4 : 8;
  if (to - from > 150 * DAY) {
    const start = new Date((from + zero) * 60000);
    const every = [1, 2, 3, 6, 12].find((n) => (to - from) / (n * 30.4 * DAY) <= most)!;
    return Array.from({ length: 40 }, (_, i) => Date.UTC(start.getUTCFullYear(), i * every, 1) / 60000 - zero)
      .filter((t) => t >= from && t <= to)
      .map((t) => ({ t, text: stamp(t, "month") }));
  }
  const every = [5, 10, 15, 30, 60, 120, 180, 360, 720, DAY, 2 * DAY, 5 * DAY, 7 * DAY, 14 * DAY, 30 * DAY].find((n) => (to - from) / n <= most)!;
  const first = Math.ceil((from + zero) / every) * every - zero;
  return Array.from({ length: most + 1 }, (_, i) => first + i * every)
    .filter((t) => t <= to)
    .map((t) => ({ t, text: stamp(t, every >= DAY || (t + zero) % DAY === 0 ? "day" : "minute") }));
});
const marks = computed((): Mark[] => [
  ...labels.value,
  ...ticks.value.map(({ t, text }, i): Mark => ({ key: "t" + i, at: [X(part(t)), 0, front + 0.8], text, side: "bottom" })),
]);
const handles = computed((): Handle[] => {
  const { from, to } = views[view.value];
  return [
    {
      key: "cursor",
      at: [X(cursor.value[0]), 0, front + 0.62],
      along: [wide.value / (to - from), 0, 0],
      value: at.value,
      min: from,
      max: to,
      step: Math.max(1, Math.round((to - from) / 300)),
      name: "拖动时间",
      text: `${now.value}，${said.value}`,
    },
  ];
});
function hover(row?: number) {
  const entry = steps.find((s) => s.row === row);
  lit.value = entry && [...spans].sort((a, b) => a.to - a.from - b.to + b.from).find((s) => s.from <= entry.at && entry.at <= s.to)?.key;
}
function jump(key?: string) {
  const span = spans.find((s) => s.key === key);
  if (span) at.value = Math.max(span.from, views[view.value].from);
}
// 结果行按最长的一句留好高度，拖动时下面不跳。
const longest = (texts: string[]) => Math.max(...texts.map(letters));
const head = 8 + longest(steps.map((s) => spans.filter((p) => p.from === s.at || (p.from < s.at && s.at < p.to)).map((p) => p.say ?? "").join("，")));
const room = {
  "--tall": [220, 270, 310, 340][lanes - 1] + "px",
  "--tall-phone": [175, 205, 235, 270][lanes - 1] + "px",
  "--lines": Math.ceil(head / 27),
  "--lines-phone": 1 + Math.ceil((head - 8) / 13),
};
const NAMES: Record<Span["look"], string> = { harm: "出事", recover: "恢复中", fix: "恢复", calm: "照常", value: "" };
const legend = (["harm", "recover", "fix", "calm"] as const).filter((look) => spans.some((span) => span.look === look));
</script>

<template>
  <figure class="lab sequence" :style="room">
    <strong>{{ plan.ask }}</strong>
    <p class="result">
      {{ now }}<template v-if="said">，<b>{{ said }}</b></template>
      <small>{{ steps[step].time }}　{{ plan.lead }}{{ steps[step].text }}</small>
    </p>
    <Blocks
      v-model:lit="lit"
      :solids="solids"
      :marks="marks"
      :handles="handles"
      :stage="[wide, TALL + 0.1, lanes * LANE + APRON]"
      :yaw="-0.12"
      :pitch="PITCH"
      :pad="[narrow ? 14 : 8, 20, 22]"
      :alt="`${plan.ask}按真实时长画的时间条，内容与下面的表格相同。`"
      @drag="(_, value) => (at = value)"
      @pick="jump"
    />
    <label class="dial">
      <span>逐条看</span>
      <input
        v-fill
        type="range"
        min="0"
        :max="steps.length - 1"
        :value="step"
        :aria-valuetext="`${steps[step].time}，${steps[step].text}`"
        @input="show(+($event.target as HTMLInputElement).value)"
      />
      <output>{{ step + 1 }} / {{ steps.length }}</output>
    </label>
    <div v-if="views.length > 1" class="choices" role="group" aria-label="看哪一段时间">
      <button v-for="({ name }, i) in views" :key="name" type="button" :aria-pressed="view === i" @click="zoom(i)">{{ name }}</button>
    </div>
    <figcaption v-if="legend.length || plan.caption">
      <template v-for="look in legend" :key="look"><i :class="look"></i>{{ plan.names?.[look] ?? NAMES[look] }}</template>
      <span v-if="plan.caption">{{ plan.caption }}</span>
    </figcaption>
  </figure>
  <LinkedRows :on="steps[step].row" @hover="hover" @pick="(row) => { const n = steps.findIndex((s) => s.row === row); if (n >= 0) show(n); }">
    <slot />
  </LinkedRows>
</template>

<style scoped>
.sequence :deep(.mark) {
  max-width: none;
}
.VPDoc .vp-doc .sequence .result {
  min-height: calc(var(--lines) * 1.35em + 30px);
}
/* 太长的在下面的表格里读全文 */
.vp-doc .sequence .result small {
  display: -webkit-box;
  -webkit-box-orient: vertical;
  -webkit-line-clamp: 1;
  overflow: hidden;
}
@media (max-width: 720px) {
  .VPDoc .vp-doc .sequence .result {
    min-height: calc(var(--lines-phone) * 1.35em + 56px);
  }
  .sequence .result b {
    display: block;
  }
  .vp-doc .sequence .result small {
    min-height: 0;
    -webkit-line-clamp: 2;
  }
}
figcaption i {
  display: inline-block;
  width: 12px;
  height: 12px;
  margin-right: 6px;
  background: var(--ink);
  vertical-align: -1px;
}
figcaption i:not(:first-child) {
  margin-left: 14px;
}
figcaption .fix {
  background: var(--blue);
}
figcaption .calm {
  background: color-mix(in srgb, var(--ink) 38%, var(--paper));
}
figcaption .recover {
  outline: 1px solid var(--ink);
  outline-offset: -1px;
  background: repeating-linear-gradient(135deg, var(--ink) 0 1px, transparent 0 4px);
}
figcaption span:not(:first-child) {
  margin-left: 14px;
}
</style>
