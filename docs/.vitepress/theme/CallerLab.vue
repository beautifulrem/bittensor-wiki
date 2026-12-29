<script setup lang="ts">
import { computed, onUnmounted, ref } from "vue";
import Blocks from "./Blocks.vue";
import { useSpring } from "./motion";
import { useNarrow } from "./narrow";
import type { Handle, Mark, Solid } from "./solids";

const modes = [
  { name: "CALL", says: "合约", told: "预编译读取到的调用者为合约地址，仅能动用合约自身资产。" },
  { name: "DELEGATECALL", says: "用户", told: "外层调用者地址被原样透传，预编译将其视作用户本人签名并划转用户资产。" },
  { name: "452 之后", says: "用户", told: "可代发签名交易的预编译直接拦截委托调用上下文，请求在入口处被拒绝。" },
];
const at = ref(1);
const mode = computed(() => modes[at.value]);
const fixed = computed(() => at.value === 2);
const END = 100;
const way = ref(END); // 这次调用走到哪里：0 在用户，50 在合约，100 在预编译
const stop = computed(() => (fixed.value ? 82 : END));
const here = computed(() => Math.min(way.value, stop.value));
const arrived = computed(() => here.value > 95);
const stolen = computed(() => at.value === 1 && arrived.value);
const caller = computed(() => (here.value < 50 ? "用户" : mode.value.says));
const result = computed(() => {
  if (here.value < 45) return ["用户调用了一份陌生合约", ""];
  if (fixed.value) return ["预编译", "拒绝执行"];
  if (!arrived.value) return ["合约调用预编译，透传身份：", caller.value];
  return stolen.value ? ["预编译划走了", "用户资产"] : ["预编译仅能动用", "合约资产"];
});

let timer: ReturnType<typeof setTimeout> | undefined;
function send(i = at.value) {
  at.value = i;
  way.value = 0;
  clearTimeout(timer);
  timer = setTimeout(() => (way.value = END), 420);
}
onUnmounted(() => clearTimeout(timer));
function drag(_: string, value: number) {
  clearTimeout(timer);
  way.value = value;
}

const narrow = useNarrow();
const gap = computed(() => (narrow.value ? 2.6 : 3.2)); // 三处相隔多远
const road = (n: number) => gap.value * (n / 50 - 1); // 用户在左，合约在正中，预编译在右
const PILE = -1.15;
const moved = useSpring(() => [here.value, Number(stolen.value), Number(fixed.value), Number(at.value === 0 && arrived.value)], 200);
// 每人两摞钱，每摞三块。合约的钱让出右边，好放转来的
const COIN = { w: 0.8, d: 1, h: 0.42 };
const pile = Array.from({ length: 6 }, (_, i) => ({ x: (i % 2) * 0.86 - 0.43, y: Math.floor(i / 2) * 0.46 }));
const ASIDE = 0.9;
const solids = computed((): Solid[] => {
  const [step, theft, wall, own] = moved.value;
  return [
    ...[0, 50, 100].map((n, i) => ({ key: "base" + i, x: road(n), z: 0.75, w: 2.1, d: 1.5, h: 0.4, tone: 0.5 })),
    { key: "road", x: 0, z: 0.75, w: gap.value * 2, d: 0.4, h: 0.24, tone: 0.5 },
    ...pile.map(({ x, y }, i): Solid => {
      const late = Math.min(1, Math.max(0, theft * 1.6 - i * 0.12)); // 从顶上一块接一块搬走
      return { ...COIN, key: "u" + i, x: road(50 * late) + ASIDE * late + x, y: y + Math.sin(late * Math.PI) * 0.5, z: PILE, blue: 1 };
    }),
    // 预编译能动哪一堆，哪一堆就离地
    ...pile.map(({ x, y }, i): Solid => ({ ...COIN, key: "c" + i, x: x - ASIDE, y: y + 0.25 * Math.max(0, own), z: PILE, tone: 0.5 })),
    { key: "call", x: road(step), z: 0.75, w: 0.8, d: 0.9, y: 0.42, h: 0.62, tone: caller.value === "用户" ? 0 : 0.5 },
    { key: "door", x: road(90), z: 0.75, w: 0.24, d: 1.7, h: 1.2 * Math.max(0, wall), tone: 1 },
  ];
});
const marks = computed((): Mark[] => [
  { key: "user", at: [road(0), 0, 1.5], text: "用户", side: "bottom" },
  { key: "contract", at: [0, 0, 1.5], text: "陌生合约", side: "bottom" },
  { key: "precompile", at: [road(100), 0, 1.5], text: "预编译", note: "能转账、质押", side: "bottom" },
  { key: "name", at: [road(moved.value[0]), 1.04 + 0.2 * moved.value[2], 0.55], text: `调用者：${caller.value}` },
  { key: "money", at: [road(50 * moved.value[1]) + ASIDE * moved.value[1], 1.36, PILE - 0.4], text: "用户资产", blue: true },
  { key: "own", at: [-ASIDE, 1.36 + 0.25 * moved.value[3], PILE - 0.4], text: "合约资产" },
]);
const handles = computed((): Handle[] => [
  {
    key: "call",
    at: [road(moved.value[0]), 0.7, 1.2],
    along: [gap.value / 50, 0, 0],
    value: here.value,
    min: 0,
    max: stop.value,
    step: 1,
    name: "拖动调用进度",
    text: `${result.value.join("")}，当前调用者为${caller.value}`,
  },
]);
</script>

<template>
  <figure class="lab" style="--tall: 340px; --tall-phone: 230px">
    <strong>EVM 委托调用（DELEGATECALL）上下文透传与预编译拦截</strong>
    <p class="result">
      {{ result[0] }}<b>{{ result[1] }}</b>
      <small>{{ here < 45 ? "此阶段位于外部合约入口，调用者即发起交易的用户本人。" : mode.told }}</small>
    </p>
    <Blocks
      :solids="solids"
      :marks="marks"
      :handles="handles"
      :stage="[gap * 2 + 2.2, 1.5, 3.3]"
      :yaw="-0.16"
      :pitch="0.6"
      :pad="[8, 24, 46]"
      alt="用户、陌生合约与预编译依次排开。移动方块表示本次调用的上下文传递过程，后排两组立方体分别代表用户资产与合约资产。"
      @drag="drag"
    />
    <div class="choices" role="group" aria-label="预编译调用模式">
      <button v-for="({ name }, i) in modes" :key="name" type="button" :aria-pressed="at === i" @click="send(i)">{{ name }}</button>
      <button type="button" class="go" @click="send()">重放调用过程</button>
    </div>
    <figcaption>资产柱体数量仅作示意；官方安全公告未报告主网实际被利用的案例。</figcaption>
  </figure>
</template>
