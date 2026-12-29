<script setup lang="ts">
// 沿一条边走的积木图：积木按数值从左往右排，拖前沿的把手走到某处。算什么、怎么上色由页面决定。
import { computed, ref } from "vue";
import Blocks from "./Blocks.vue";
import { useSpring } from "./motion";
import { useNarrow } from "./narrow";
import type { Handle, Mark, Solid } from "./solids";

interface Bar {
  from: number; // 在边上占的一段
  to: number;
  h: number; // 高度，1 是最高
  y?: number; // 底面多高
  row?: number; // 第几排，0 在最后
  tone?: number;
  blue?: boolean;
}
interface Tag {
  at: number;
  h: number;
  row?: number;
  text: string;
  note?: string;
  blue?: boolean;
  side?: Mark["side"];
  pale?: boolean;
}
const props = withDefaults(
  defineProps<{
    title: string;
    alt: string;
    from?: number;
    to: number;
    step: number;
    inset?: number; // 把手停在离两头多远的地方
    name: string;
    text: string; // 读屏时念出的当前值
    bars: Bar[]; // 块数不变，弹簧才跟得上
    tags?: Tag[];
    ticks: [number, string][];
    rows?: number;
    tall?: number; // 最高的积木有多高
    yaw?: number;
    pitch?: number;
  }>(),
  { from: 0, inset: 0, tags: () => [], rows: 1, tall: 3, pitch: 0.4 },
);
const at = defineModel<number>({ required: true });

const DEEP = 1.5;
const narrow = useNarrow();
const wide = computed(() => (narrow.value ? 7.4 : 13));
const high = computed(() => props.tall * (narrow.value ? 1.35 : 1));
const unit = computed(() => wide.value / (props.to - props.from));
const X = (value: number) => (value - (props.from + props.to) / 2) * unit.value;
const Z = (row = 0) => (row - (props.rows - 1) / 2) * DEEP;
const front = computed(() => (props.rows * DEEP) / 2 + 0.2);

const drawn = useSpring(() => [at.value, ...props.bars.flatMap(({ h, y = 0, blue }) => [h, y, Number(!!blue)])], 380);
const solids = computed((): Solid[] => [
  ...props.bars.map(({ from, to, row, tone }, i) => {
    const [h, y, blue] = drawn.value.slice(i * 3 + 1, i * 3 + 4);
    const w = Math.max(0.01, (to - from) * unit.value - 0.05);
    return { key: "b" + i, x: X((from + to) / 2), z: Z(row), w, d: DEEP - 0.35, y: y * high.value, h: Math.max(0, h * high.value), tone: blue > 0.5 ? 0 : tone, blue };
  }),
  { key: "rail", x: 0, z: front.value, w: wide.value, d: 0.16, h: 0.06 },
]);
const marks = computed((): Mark[] => [
  ...props.tags.map(({ at, h, row, ...tag }, i): Mark => ({ key: "m" + i, at: [X(at), h * high.value, Z(row) + (tag.side === "on" ? DEEP / 2 - 0.17 : 0)], ...tag })),
  ...props.ticks.map(([value, text]): Mark => ({ key: "t" + value, at: [X(value), 0, front.value + 0.3], text, side: "bottom" })),
]);
const handles = computed((): Handle[] => [
  {
    key: "at",
    at: [X(drawn.value[0]), 0.06, front.value],
    along: [unit.value, 0, 0],
    value: at.value,
    min: props.from + props.inset,
    max: props.to - props.inset,
    step: props.step,
    name: props.name,
    text: props.text,
  },
]);

const lit = ref<string>();
// 点一块就走到那里
function jump(key?: string) {
  const bar = props.bars[Number(key?.slice(1))];
  const { from, inset, step } = props;
  if (bar) at.value = +(from + inset + Math.round(((bar.from + bar.to) / 2 - from - inset) / step) * step).toFixed(6);
}
</script>

<template>
  <figure class="lab">
    <strong>{{ title }}</strong>
    <p class="result"><slot name="result" /></p>
    <Blocks
      v-model:lit="lit"
      :solids="solids"
      :marks="marks"
      :handles="handles"
      :stage="[wide, high, rows * DEEP + 0.6]"
      :yaw="-0.09"
      :pitch="pitch"
      :pad="[14, 14, 30]"
      :alt="alt"
      @drag="(_, value) => (at = value)"
      @pick="jump"
    />
    <slot name="controls" />
    <figcaption v-if="$slots.default"><slot /></figcaption>
  </figure>
</template>
