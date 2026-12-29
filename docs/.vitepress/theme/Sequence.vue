<script setup lang="ts">
import { useData } from "vitepress";
import { computed, ref } from "vue";
import Blocks from "./Blocks.vue";
import { coarse, unfold, type Span } from "./incidents";
import LinkedRows from "./LinkedRows.vue";
import { useSpring } from "./motion";
import { useNarrow } from "./narrow";
import { data } from "./record.data";
import type { Handle, Mark, Solid } from "./solids";

// 一件事的经过，按真实时长画。每一行经过写在页面的表格里，这里读同一份数据。
const { page } = useData();
const name = page.value.filePath.match(/([^/]+)\.md$/)![1];
const { plan, zero, time, views, spans, end, under, say } = unfold(name);
const steps = data.steps[name].flatMap(({ at, time, text }, row) => (at === undefined ? [] : [{ at: at - zero, time, text, row }]));

const at = ref(time(plan.start));
const long = (n: number) => views[n].to - views[n].from;
// 装得下这一刻的最短一段
const closest = (t: number) =>
  views.reduce((best, { from, to }, i) => (from <= t && t <= to && long(i) < long(best) ? i : best), 0);
const picked = ref(plan.open ?? closest(at.value));
const view = computed(() => views[picked.value]);
// 镜头只有一个弹簧，走的是时长的对数，所以从几分钟放到几天也是匀速。
// 换段时总有一个时刻在画面上不动，其余时刻围着它张开或收拢。
const zoomed = useSpring(() => [Math.log(long(picked.value))], 600);
const still = ref({ at: view.value.from, part: 0 });
const lens = computed(() => {
  const long = Math.exp(zoomed.value[0]);
  return { long, from: still.value.at - still.value.part * long };
});
// 游标记的是在目标画面里的位置，再经同一个镜头换算，积木、刻度和把手一起动。
const cursor = useSpring(() => [(at.value - view.value.from) / long(picked.value)], 800);
function look(n: number) {
  if (n === picked.value) return;
  const [old, next, now] = [view.value, views[n], lens.value];
  const t = old.from + cursor.value[0] * (old.to - old.from);
  const part = (next.from - now.from) / (now.long - long(n));
  still.value = { at: now.from + part * now.long, part };
  picked.value = n;
  cursor.value = [Math.min(1, Math.max(0, (t - next.from) / long(n)))];
}

const step = computed(() => steps.filter((s) => s.at <= at.value + 0.01).length - 1); // 第一行之前是 -1
function show(n: number) {
  at.value = steps[n].at;
  look(closest(at.value));
}
function zoom(n: number) {
  const { from, to } = views[n];
  if (at.value < from || at.value > to) at.value = steps.find((s) => s.at >= from)?.at ?? from;
  look(n);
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
  if (entry && Math.abs(entry.at - at.value) < 0.02) return entry.time;
  return stamp(at.value, long(picked.value) > 150 * DAY ? "date" : coarse(view.value) ? "day" : "both");
});
const words = computed(() => say(at.value, view.value).replaceAll(" ", "\u00a0").split("*")); // 只在标点处换行
const said = computed(() => words.value.join("").replaceAll("\u00a0", " "));
const entry = computed(() => {
  if (step.value < 0) return `第一条记录在 ${steps[0].time}`;
  const { time, text } = steps[step.value];
  return said.value.includes(text) ? "" : `${time}　${plan.lead ?? ""}${text.replaceAll(" → ", "\u00a0→\u00a0")}`; // 大字已经说过的不重复
});

// 左右是时间，前后分道。只有一道时字印在正面，多道时印在顶面，前面的积木挡不住。
const narrow = useNarrow();
const wide = computed(() => (narrow.value ? 5.6 : 10));
const lanes = Math.max(...spans.map((span) => span.lane)) + 1;
const LANE = 1.36;
const DEEP = lanes > 1 ? 1.12 : 1.2;
const Z = (lane: number) => (lane - (lanes - 1) / 2) * LANE;
const TALL = [1.2, 0.86, 0.72, 0.6][lanes - 1];
const PITCH = [0.36, 0.66, 0.74, 0.8][lanes - 1];
const front = Z(lanes - 1) + LANE / 2 - 0.04;
const RULER = front + 0.28 / Math.sin(PITCH); // 刻度和把手排成一行，离场地前沿这么远
const X = (part: number) => (part - 0.5) * wide.value;
const part = (t: number) => (t - lens.value.from) / lens.value.long;
const here = computed(() => X(part(view.value.from + cursor.value[0] * long(picked.value))));
const lit = ref<string>();
const pieces = computed(() =>
  spans.flatMap((span) => {
    const { from, long } = lens.value;
    const [a, b] = [part(span.from), part(end(span, { from, to: from + long }))];
    const [left, right] = [Math.max(0, a), Math.min(1, b)];
    if (right - left < 0.001) return [];
    return [{ ...span, x: X((left + right) / 2), w: (right - left) * wide.value, h: (span.size ?? 1) * TALL, clipped: a < 0 || b > 1 }];
  }),
);
const active = computed(() => under(at.value, view.value).map(({ key }) => key));
const solids = computed((): Solid[] => [
  ...Array.from({ length: lanes }, (_, lane) => ({ key: "lane" + lane, x: 0, z: Z(lane), w: wide.value, d: LANE - 0.08, h: 0.06, tone: 0.5 })),
  ...pieces.value.flatMap(({ key, x, w: wide, h, lane, look }): Solid[] => {
    const w = Math.max(0.03, wide - 0.05);
    const block = { x, z: Z(lane), w, d: DEEP, h, y: 0.06 };
    if (look !== "wait")
      return [{ ...block, key, tone: look === "calm" ? 0.5 : 0, blue: Number(look === "fix" || (look === "value" && active.value.includes(key))) }];
    // 还没完成的描一圈黑边
    const rim = { ...block, y: h, h: 0.08 };
    const thick = Math.min(0.06, w / 3);
    return [
      { ...block, key, h: h - 0.06, tone: 0.5 }, // 顶面让给黑边，两者不重叠
      ...[-1, 1].flatMap((side): Solid[] => [
        { ...rim, key: `${key} x${side}`, x: x + (side * (w - thick)) / 2, w: thick },
        { ...rim, key: `${key} z${side}`, z: Z(lane) + (side * (DEEP - thick)) / 2, d: thick, w: w - 2 * thick },
      ]),
    ];
  }),
  ...ticks.value.map(({ t }) => ({ key: "tick" + t, x: X(part(t)), z: front + 0.08, w: 0.05, d: 0.16, h: 0.05 })),
  { key: "cursor", x: here.value, z: (RULER - Z(0) - LANE / 2) / 2 + Z(0) - LANE / 4, w: 0.07, d: RULER - Z(0) + LANE / 2, h: 0.09, blue: 1 },
  // 游标像一片薄刃，切过它碰到的每一块
  ...pieces.value
    .filter(({ x, w }) => Math.abs(here.value - x) < w / 2)
    .map(({ key, lane, h }) => ({ key: "cut" + key, x: here.value, z: Z(lane), w: 0.07, d: DEEP + 0.05, h: h + 0.03, y: 0.06, blue: 1 })),
]);

const EM = (lane: number) => (narrow.value ? 0.29 : 0.235) * (1 + 0.08 * (lanes - 1 - lane)); // 一个汉字在图里约多宽，远处的道要宽些
const letters = (text: string) => [...text].reduce((sum, char) => sum + (char > "\u2e80" ? 1 : char === " " ? 0.3 : 0.6), 0);
// 字印在块上；放不下就写在旁边的空地上，再放不下就浮在上面，躲开别的字和积木。
const labels = computed(() => {
  const down = (y: number, z: number) => z * Math.sin(PITCH) - y * Math.cos(PITCH); // 在画面上的高低
  const taken: { key: string; left: number; right: number; high: number; low: number }[] = pieces.value.map(({ key, x, w, h, lane }) => ({
    key,
    left: x - w / 2,
    right: x + w / 2,
    high: down(0.06 + h, Z(lane) - DEEP / 2),
    low: down(0.06, Z(lane) + DEEP / 2),
  }));
  function claim(key: string, left: number, right: number, row: number, em: number, own = false) {
    const [high, low] = [row - 0.6 * em, row + 0.6 * em];
    const free = taken.every((it) => (own && it.key === key) || right < it.left || it.right < left || low < it.high || it.low < high);
    if (free) taken.push({ key: key + " text", left, right, high, low });
    return free;
  }
  return [...pieces.value]
    .sort((a, b) => Math.round((b.w - a.w) * 100) || b.h - a.h)
    .flatMap((piece): Mark[] => {
      const { key, x, w, h, lane, look, clipped, text, short = text } = piece;
      const em = EM(lane);
      const low = h <= 0.4 && lanes === 1; // 单道视角平，矮块上写不下字
      const inside = low ? undefined : [text, short].find((t) => letters(t) * em + 0.16 < w);
      if (inside) {
        const [y, z] = lanes > 1 ? [0.06 + h, Z(lane)] : [0.06 + h * 0.5, Z(lane) + DEEP / 2];
        const half = (letters(inside) * em) / 2;
        claim(key, x - half, x + half, down(y, z), em, true);
        return [{ key, at: [x, y, z], text: inside, side: "on", pale: look !== "wait" && look !== "calm" }];
      }
      if (w < 0.2 || (look === "value" && lanes > 2)) return []; // 太短的留到放大时再写；多道的参数图不浮字，数在结果行里
      const shown = narrow.value || clipped ? short : text; // 只露出一截的不写全长
      const long = letters(shown) * em + 0.2;
      const edge = wide.value / 2;
      for (const side of lanes > 1 ? (["right", "left"] as const) : []) {
        const from = side === "right" ? x + w / 2 : x - w / 2 - long;
        if (from < -edge || from + long > edge || !claim(key, from, from + long, down(0.06, Z(lane)), em, true)) continue;
        return [{ key, at: [side === "right" ? from : from + long, 0.06, Z(lane)], text: shown, side }];
      }
      // 浮得太高就看不出说的是谁，不如不写
      for (const y of [0.06 + h, 0.2 + h, 0.34 + h])
        for (const text of new Set([shown, short])) {
          const half = (letters(text) * em) / 2 + 0.05;
          const middle = Math.min(edge - half, Math.max(half - edge, x));
          if (claim(key, middle - half, middle + half, down(y + em, Z(lane)), em, true)) return [{ key, at: [middle, y, Z(lane)], text }];
        }
      return [];
    });
});
const ticks = computed(() => {
  const { from, long } = lens.value;
  const to = from + long;
  const most = narrow.value ? 5 : 8;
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
// 把手旁边写着此刻，挨得太近的刻度让开
const beside = computed(() => {
  const wide = letters(now.value) * EM(lanes - 1) + 0.5;
  return { wide, left: here.value + wide > X(1) + 0.2 };
});
const marks = computed((): Mark[] => {
  const { wide, left } = beside.value;
  const [from, to] = left ? [here.value - wide, here.value + 0.2] : [here.value - 0.2, here.value + wide];
  return [
    ...labels.value,
    { key: "now", at: [here.value + (left ? -0.18 : 0.18), 0, RULER], text: now.value, side: left ? "left" : "right", blue: true },
    ...ticks.value
      .map(({ t, text }) => ({ text, t, x: X(part(t)), half: (letters(text) * EM(lanes - 1)) / 2 + 0.1 }))
      .filter(({ x, half }) => x + half < from || to < x - half)
      .map(({ t, text, x }): Mark => ({ key: "t" + t, at: [x, 0, front + 0.14], text, side: "bottom" })),
  ];
});
const handles = computed((): Handle[] => [
  {
    key: "cursor",
    at: [here.value, 0, RULER],
    along: [wide.value / long(picked.value), 0, 0],
    value: at.value,
    min: view.value.from,
    max: view.value.to,
    step: Math.max(1, Math.round(long(picked.value) / 300)),
    name: "拖动时间",
    text: `${now.value}，${said.value}`,
  },
]);
function hover(row?: number) {
  const entry = steps.find((s) => s.row === row);
  lit.value = entry && [...spans].reverse().find((s) => s.from <= entry.at && entry.at < end(s, view.value))?.key;
}
function jump(key?: string) {
  const span = spans.find((s) => s.key === key?.split(" ")[0]);
  if (span) at.value = Math.max(span.from, view.value.from);
}
// 结果行按最长的一句留好高度，拖动时下面不跳。
const edges = spans.flatMap(({ from, to }) => (to ? [from, to - 0.1] : [from]));
const longest = Math.max(...views.flatMap((view) => edges.filter((t) => view.from <= t && t <= view.to).map((t) => letters(say(t, view).replaceAll("*", "")))));
const room = {
  "--tall": [220, 262, 318, 348][lanes - 1] + "px",
  "--tall-phone": [165, 188, 228, 262][lanes - 1] + "px",
  "--lines": Math.ceil(longest / 24.6),
  "--lines-phone": Math.ceil(longest / 13),
};
const NAMES: Record<Span["look"], string> = { harm: "出事", wait: "恢复中", fix: "恢复", calm: "照常", value: "" };
const legend = (["harm", "wait", "fix", "calm"] as const).filter((look) => spans.some((span) => span.look === look));
</script>

<template>
  <figure class="lab sequence" :style="room">
    <strong>{{ plan.ask }}</strong>
    <p class="result">
      <template v-for="(word, i) in words" :key="i"><b v-if="i % 2">{{ word }}</b><template v-else>{{ word }}</template></template>
      <small>{{ entry }}</small>
    </p>
    <Blocks
      v-model:lit="lit"
      :solids="solids"
      :marks="marks"
      :handles="handles"
      :stage="[wide, TALL + 0.1, lanes * LANE]"
      :yaw="-0.09"
      :pitch="PITCH"
      :pad="[narrow ? 14 : 8, 14, 34]"
      :alt="`${plan.ask}按真实时长画的时间条，内容与下面的表格相同。`"
      @drag="(_, value) => (at = value)"
      @pick="jump"
    />
    <label v-if="steps.length > 2" class="dial">
      <span>逐条看</span>
      <input
        v-fill
        type="range"
        min="0"
        :max="steps.length - 1"
        :value="Math.max(0, step)"
        :aria-valuetext="entry || said"
        @input="show(+($event.target as HTMLInputElement).value)"
      />
      <output>{{ step + 1 }} / {{ steps.length }}</output>
    </label>
    <div v-if="views.length > 1" class="choices" role="group" aria-label="看哪一段时间">
      <button v-for="({ name }, i) in views" :key="name" type="button" :aria-pressed="picked === i" @click="zoom(i)">{{ name }}</button>
    </div>
    <figcaption v-if="legend.length || plan.caption">
      <span v-for="look in legend" :key="look" class="key"><i :class="look"></i>{{ plan.names?.[look] ?? NAMES[look] }}</span>
      <span v-if="plan.caption">{{ plan.caption }}</span>
    </figcaption>
  </figure>
  <LinkedRows :on="steps[step]?.row ?? -1" @hover="hover" @pick="(row) => { const n = steps.findIndex((s) => s.row === row); if (n >= 0) show(n); }">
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
.key {
  display: inline-block;
  margin-right: 14px;
}
figcaption .fix {
  background: var(--blue);
}
figcaption .calm {
  background: color-mix(in srgb, var(--ink) 38%, var(--paper));
}
figcaption .wait {
  border: 2px solid var(--ink);
  background: none;
}
</style>
