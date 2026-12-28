<script setup lang="ts">
import { computed, onUnmounted, ref } from "vue";
import Blocks from "./Blocks.vue";
import { useSpring } from "./motion";
import { useNarrow } from "./narrow";
import type { Handle, Mark, Solid } from "./solids";

const modes = [
  { name: "CALL", says: "合约", told: "预编译看到的调用者是合约，只能动合约自己的钱。" },
  { name: "DELEGATECALL", says: "用户", told: "调用者的名字原样带过去。预编译以为是用户本人下令，钱就被转走。" },
  { name: "452 之后", says: "用户", told: "能代发签名交易的预编译拒绝这类调用，请求停在门外。" },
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
  if (!arrived.value) return ["合约接着调用预编译，带的名字是", caller.value];
  return stolen.value ? ["预编译转走了", "用户的钱"] : ["预编译只能动", "合约的钱"];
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
const PILE = -2;
const moved = useSpring(() => [here.value, Number(stolen.value), Number(fixed.value), Number(at.value === 0 && arrived.value)], 200);
// 每人两摞钱，每摞三块
const pile = Array.from({ length: 6 }, (_, i) => ({ x: (i % 2) * 0.9 - 0.45, y: Math.floor(i / 2) * 0.46 }));
const solids = computed((): Solid[] => {
  const [step, theft, wall, own] = moved.value;
  const coin = { w: 0.84, d: 1, h: 0.42 };
  return [
    ...[0, 50, 100].map((n, i) => ({ key: "base" + i, x: road(n), z: 0.95, w: 2.1, d: 1.5, h: 0.5, tone: i === 2 ? 0 : 0.5 })),
    { key: "road", x: 0, z: 0.95, w: gap.value * 2, d: 0.3, h: 0.3, tone: 0.5 },
    ...pile.map(({ x, y }, i): Solid => {
      const late = Math.min(1, Math.max(0, theft * 1.6 - i * 0.12)); // 从顶上一块接一块搬走
      return { ...coin, key: "u" + i, x: road(50 * late) + x, y: y + 1.38 * late + Math.sin(late * Math.PI) * 0.6, z: PILE, blue: 1 };
    }),
    ...pile.map(({ x, y }, i): Solid => ({ ...coin, key: "c" + i, x, y, z: PILE, tone: 0.5 * (1 - own) })),
    { key: "call", x: road(step), z: 0.95, w: 0.8, d: 0.8, y: 0.52, h: 0.62, tone: caller.value === "用户" ? 0 : 0.5 },
    { key: "door", x: road(90), z: 0.95, w: 0.16, d: 1.7, h: 1.15 * Math.max(0, wall) },
  ];
});
const marks = computed((): Mark[] => [
  { key: "user", at: [road(0), 0, 1.75], text: "用户", side: "bottom" },
  { key: "contract", at: [0, 0, 1.75], text: "陌生合约", side: "bottom" },
  { key: "precompile", at: [road(100), 0, 1.75], text: "预编译", note: "能转账、质押", side: "bottom" },
  { key: "name", at: [road(moved.value[0]), 1.15 + 0.65 * moved.value[2], 0.95], text: `调用者：${caller.value}` },
  { key: "money", at: [road(50 * moved.value[1]), 1.4 * (1 + moved.value[1]), PILE - 0.3], text: "用户的钱", blue: true },
]);
const handles = computed((): Handle[] => [
  {
    key: "call",
    at: [road(moved.value[0]), 0.82, 1.4],
    along: [gap.value / 50, 0, 0],
    value: here.value,
    min: 0,
    max: stop.value,
    step: 1,
    name: "拖动这次调用",
    text: `${result.value.join("")}，调用者写着${caller.value}`,
  },
]);
</script>

<template>
  <figure class="lab" style="--tall: 370px; --tall-phone: 240px">
    <strong>用户只调用了合约，钱怎么会被转走？</strong>
    <p class="result">
      {{ result[0] }}<b>{{ result[1] }}</b>
      <small>{{ here < 45 ? "这时调用者确实是用户本人。" : mode.told }}</small>
    </p>
    <Blocks
      :solids="solids"
      :marks="marks"
      :handles="handles"
      :stage="[gap * 2 + 2.3, 2.2, 4.4]"
      :yaw="-0.24"
      :pitch="0.64"
      :pad="[8, 40, 40]"
      alt="用户、陌生合约和预编译依次排开。一块积木代表这次调用，从用户走到预编译。后排两堆积木是用户和合约的钱。"
      @drag="drag"
    />
    <div class="choices" role="group" aria-label="合约用哪种方式调用预编译">
      <button v-for="({ name }, i) in modes" :key="name" type="button" :aria-pressed="at === i" @click="send(i)">{{ name }}</button>
      <button type="button" class="go" @click="send()">重放这次调用</button>
    </div>
    <figcaption>蓝色是用户的钱，灰色是合约的钱，数量为示意。公告没有报告实际被利用的案例。</figcaption>
  </figure>
</template>
